import { DEVICES } from '../data/catalog';
import type { Rack } from '../data/types';
import { KIND_LABEL, nf } from '../format';
import { unitsFor, type DeviceResult, type SimResult } from '../sim/model';
import { useStore } from '../store';

const THERMAL_TEXT: Record<DeviceResult['thermal'], string> = {
  ok: 'dentro de límite',
  justo: 'cerca del límite',
  fuera: 'fuera de límite',
  'sin-limite': 'sin límite publicado',
};

function Row({ r, rack, isTop, isBottom }: { r: DeviceResult; rack: Rack; isTop: boolean; isBottom: boolean }) {
  const s = useStore();
  const open = s.selected === r.uid;
  const placed = s.placed.find((p) => p.uid === r.uid);
  const d = r.device;
  const uTo = r.uStart + r.u;
  return (
    <li className={`slot ${open ? 'is-open' : ''}`} style={{ ['--u' as string]: r.u }}>
      <span className="slot-u">{r.u === 1 ? `${uTo}U` : `${r.uStart + 1}–${uTo}U`}</span>
      <div className="slot-body">
        <button className="slot-name" aria-expanded={open} onClick={() => s.select(open ? null : r.uid)}>
          {d.name}
        </button>
        <div className="slot-meta">
          <span>{nf(r.powerW)} W</span>
          <span>entra a {nf(r.inletC)} °C</span>
          <span className={`chip chip-${r.thermal}`}>{THERMAL_TEXT[r.thermal]}</span>
          {r.widthFit === 'no' && (
            <span className="chip chip-fuera">
              no pasa: {nf(d.dims.w)} mm en {rack.innerW} mm
            </span>
          )}
          {r.widthFit === 'presion' && (
            <span className="chip chip-justo">
              entra a presión: {nf(d.dims.w)} mm en {rack.innerW} mm
            </span>
          )}
          {r.widthFit === 'desconocido' && <span className="chip chip-sin-limite">ancho entre raíles sin publicar</span>}
          {r.overhangMm > 0 && <span className="chip chip-justo">sobresale {nf(r.overhangMm, 0)} mm por detrás</span>}
        </div>
        {open && (
          <div className="slot-detail">
            <p>
              {nf(d.dims.w)} × {nf(d.dims.h)} × {nf(d.dims.d)} mm (ancho × alto × fondo). Consumo: <b>{KIND_LABEL[r.powerKind]}</b>.
            </p>
            <p>{d.power.note}</p>
            <p>{d.noise.note}</p>
            {d.maxAmbientC != null && <p>Temperatura ambiente máxima de operación: {d.maxAmbientC} °C.</p>}
            {d.dimsNote && <p>{d.dimsNote}</p>}
            <label className="field field-inline">
              <span>Tu medición en pared (W)</span>
              <input
                id={`ov-${r.uid}`}
                type="number"
                min={0}
                step={0.1}
                inputMode="decimal"
                placeholder="sin medir"
                value={placed?.overrideW ?? ''}
                onChange={(e) => {
                  const v = e.target.value === '' ? null : Number(e.target.value);
                  s.setOverride(r.uid, v != null && Number.isFinite(v) && v >= 0 ? v : null);
                }}
              />
            </label>
            <div className="slot-actions">
              <button disabled={isTop} onClick={() => s.move(r.uid, 1)}>
                Subir
              </button>
              <button disabled={isBottom} onClick={() => s.move(r.uid, -1)}>
                Bajar
              </button>
              <button className="danger" onClick={() => s.remove(r.uid)}>
                Quitar
              </button>
            </div>
          </div>
        )}
      </div>
    </li>
  );
}

export function Elevation({ rack, result }: { rack: Rack; result: SimResult }) {
  const add = useStore((s) => s.add);
  const reset = useStore((s) => s.reset);
  const free = rack.u - result.usedU;
  const rows = [...result.devices].reverse();
  return (
    <>
      <div className="panel-head">
        <h2>Montaje</h2>
        <span className="count">
          {result.usedU} de {rack.u}U
        </span>
      </div>
      <ol className="slots">
        {free > 0 && (
          <li className="slot slot-free" style={{ ['--u' as string]: Math.min(free, 3) }}>
            <span className="slot-u">{free}U</span>
            <div className="slot-body">libres</div>
          </li>
        )}
        {rows.map((r, i) => (
          <Row key={r.uid} r={r} rack={rack} isTop={i === 0} isBottom={i === rows.length - 1} />
        ))}
      </ol>

      <div className="panel-head">
        <h2>Catálogo</h2>
        <button className="link" onClick={reset}>
          Volver al ejemplo
        </button>
      </div>
      <ul className="catalog">
        {DEVICES.map((d) => (
          <li key={d.id}>
            <div>
              <b>{d.name}</b>
              <span>
                {unitsFor(d)}U · {nf(d.power.idleW)}
                {d.power.maxW !== d.power.idleW ? `–${nf(d.power.maxW)}` : ''} W
                {d.power.idleKind === 'parcial' ? ' (parcial)' : d.power.maxKind === 'cota' ? ' (máx. = cota)' : ''}
              </span>
              {unitsFor(d) > free && (
                <span className="no-room">
                  No cabe: ocupa {unitsFor(d)}U y {free === 0 ? 'el rack está lleno' : `quedan ${free}U`}. Quita algo o cambia de rack.
                </span>
              )}
            </div>
            <button disabled={unitsFor(d) > free} onClick={() => add(d.id)} aria-label={`Añadir ${d.name}`}>
              Añadir
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}
