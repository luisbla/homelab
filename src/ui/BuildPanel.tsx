import { deviceById } from '../data/catalog';
import { SCENARIOS, scenarioById } from '../data/scenarios';
import type { Rack } from '../data/types';
import { eur, nf, priceText } from '../format';
import type { SimResult, SlotResult } from '../sim/model';
import { useStore } from '../store';
import { DeviceDetail } from './DeviceDetail';

function SlotRow({ slot, rack, isTop, isBottom, aboveFloor }: { slot: SlotResult; rack: Rack; isTop: boolean; isBottom: boolean; aboveFloor: boolean }) {
  const s = useStore();
  const uTo = slot.uStart + slot.u;
  return (
    <li className="slot" style={{ ['--u' as string]: slot.u }}>
      <span className="slot-u">{slot.u === 1 ? `${uTo}U` : `${slot.uStart + 1}–${uTo}U`}</span>
      <div className="slot-body">
        <div className="slot-top">
          <span className="slot-kind">{slot.kind === 'shelf' ? 'Bandeja' : slot.kind === 'gap' ? 'U vacía' : 'En la base'}</span>
          {slot.kind !== 'floor' && (
            <span className="slot-tools">
              <button className="icon" aria-label="Subir" disabled={isTop} onClick={() => s.moveSlot(slot.uid, 1)}>
                ↑
              </button>
              <button className="icon" aria-label="Bajar" disabled={isBottom || aboveFloor} onClick={() => s.moveSlot(slot.uid, -1)}>
                ↓
              </button>
              <button className="icon danger" aria-label={slot.kind === 'gap' ? 'Quitar U vacía' : 'Quitar bandeja'} onClick={() => s.removeSlot(slot.uid)}>
                ✕
              </button>
            </span>
          )}
        </div>
        <div className="chips">
          {slot.devices.map((d) => (
            <button key={d.uid} className={`dev ${s.selected === d.uid ? 'is-sel' : ''}`} aria-pressed={s.selected === d.uid} onClick={() => s.select(s.selected === d.uid ? null : d.uid)}>
              <i className={d.live ? 'on' : d.plugged || d.device.busPowered ? 'off' : 'unplugged'} aria-hidden="true" />
              {d.device.name}
              <small>{nf(d.powerW)} W</small>
            </button>
          ))}
          {slot.kind === 'shelf' && (
            <button className="add" onClick={() => s.ui({ picker: { slotUid: slot.uid } })}>
              + Equipo
            </button>
          )}
        </div>
        <div className="slot-meta">
          {slot.devices.length > 0 && <span>aire a {nf(slot.inletC)} °C</span>}
          {slot.kind === 'shelf' && slot.devices.length > 0 && rack.innerW != null && (
            <span>
              {nf(slot.widthMm, 0)} de {rack.innerW} mm
            </span>
          )}
          {slot.fit === 'presion' && <span className="chip chip-justo">entra a presión</span>}
          {slot.fit === 'no' && <span className="chip chip-fuera">no cabe de ancho</span>}
          {slot.fit === 'desconocido' && slot.devices.length > 0 && <span className="chip chip-sin-limite">ancho entre raíles sin publicar</span>}
        </div>
      </div>
    </li>
  );
}

/** Opciones del rack del homelab ya montadas: cargar una sustituye el montaje actual. */
function Scenarios() {
  const current = useStore((s) => s.scenario);
  const loadScenario = useStore((s) => s.loadScenario);
  const sc = current ? scenarioById(current) : undefined;
  const adds = sc ? sc.adds.map((id) => deviceById(id)!) : [];
  const priced = adds.filter((d) => d.price);
  const unpriced = adds.filter((d) => !d.price);
  return (
    <section className="scenarios" aria-label="Opciones del rack">
      <div className="scenario-pick" role="radiogroup" aria-label="Opciones del rack del homelab">
        {SCENARIOS.map((x) => (
          <button key={x.id} role="radio" aria-checked={current === x.id} className={current === x.id ? 'is-on' : ''} onClick={() => loadScenario(x.id)}>
            {x.name}
          </button>
        ))}
      </div>
      {sc ? (
        <div className="scenario-note">
          <p>{sc.note}</p>
          {adds.length > 0 && (
            <p className="scenario-cost">
              Habría que comprar: {priced.map((d) => `${d.name.split(' (')[0].split(',')[0]} ${eur(d.price!.eur)}`).join(' + ')}
              {priced.length > 0 && <b> = {eur(priced.reduce((a, d) => a + d.price!.eur, 0))}</b>}
              {unpriced.length > 0 && <span> · sin precio: {unpriced.map((d) => d.name.split(' (')[0]).join(', ')}</span>}
            </p>
          )}
        </div>
      ) : (
        <p className="scenario-note">Montaje cambiado a mano. Elige una opción para volver a una de las del homelab.</p>
      )}
    </section>
  );
}

export function BuildPanel({ rack, result }: { rack: Rack; result: SimResult }) {
  const s = useStore();
  const free = rack.u - result.usedU;
  const rows = [...result.slots].reverse();
  const selected = result.devices.find((d) => d.uid === s.selected);
  const hasFloor = result.slots.some((x) => x.kind === 'floor');
  return (
    <>
      <Scenarios />
      <div className="rackcard">
        <div>
          <b>{rack.name}</b>
          <span>
            {result.usedU} de {rack.u}U · fondo {rack.ext.d} mm{rack.innerW != null ? ` · ${rack.innerW} mm entre raíles` : ''}
          </span>
        </div>
        <span className="detail-price">{priceText(rack.price)}</span>
      </div>

      <ol className="slots">
        {free > 0 && (
          <li className="slot slot-free" style={{ ['--u' as string]: Math.min(free, 3) }}>
            <span className="slot-u">{free}U</span>
            <div className="slot-body">libres</div>
          </li>
        )}
        {rows.map((slot, i) => (
          <SlotRow key={slot.uid} slot={slot} rack={rack} isTop={i === 0} isBottom={i === rows.length - 1} aboveFloor={rows[i + 1]?.kind === 'floor'} />
        ))}
      </ol>

      <div className="build-actions">
        <button disabled={free < 1} onClick={s.addShelf}>
          + Bandeja
        </button>
        <button disabled={free < 1} onClick={s.addGap}>
          + U vacía
        </button>
        <button disabled={hasFloor} onClick={() => s.ui({ picker: { floor: true } })}>
          + NAS en la base
        </button>
        <button className="link" onClick={s.reset}>
          Volver al ejemplo
        </button>
      </div>

      {selected ? <DeviceDetail r={selected} /> : <p className="hint">Toca un equipo, aquí o en el rack, para ver su ficha, sus componentes y enchufarlo.</p>}
    </>
  );
}
