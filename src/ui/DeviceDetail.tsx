import { PARTS } from '../data/catalog';
import type { Bays, PartForm } from '../data/types';
import { KIND_LABEL, capacity, nf, priceText } from '../format';
import type { DeviceResult } from '../sim/model';
import { useStore } from '../store';

const FORM_LABEL: Record<PartForm, string> = { sodimm: 'Memoria SO-DIMM', dimm: 'Memoria DIMM', '3.5': 'Discos de 3,5″', '2.5': 'Discos de 2,5″' };
const THERMAL_TEXT: Record<DeviceResult['thermal'], string> = { ok: 'dentro de límite', justo: 'cerca del límite', fuera: 'fuera de límite', 'sin-limite': 'sin límite publicado' };

function PartsEditor({ r, bays }: { r: DeviceResult; bays: Bays }) {
  const addPart = useStore((s) => s.addPart);
  const removePart = useStore((s) => s.removePart);
  const groups: { form: PartForm; slots: number }[] = [...(bays.ram ? [{ form: bays.ram.form as PartForm, slots: bays.ram.slots }] : []), ...bays.storage];
  return (
    <div className="parts">
      {groups.map((g) => {
        const mine = r.parts.map((p, i) => ({ ...p, i })).filter((p) => p.part.form === g.form);
        const options = PARTS.filter((p) => p.form === g.form);
        return (
          <div key={g.form} className="parts-group">
            <div className="parts-head">
              <span>{FORM_LABEL[g.form]}</span>
              <span>
                {mine.length} de {g.slots}
              </span>
            </div>
            <ul>
              {mine.map((p) => (
                <li key={p.i}>
                  <span>
                    {p.part.name}
                    <small>{p.included ? 'incluido en el equipo' : priceText(p.part.price)}</small>
                  </span>
                  <button className="icon" aria-label={`Quitar ${p.part.name}`} onClick={() => removePart(r.uid, p.i)}>
                    ✕
                  </button>
                </li>
              ))}
            </ul>
            {mine.length < g.slots && options.length > 0 && (
              <select
                id={`add-${r.uid}-${g.form}`}
                value=""
                aria-label={`Añadir a ${FORM_LABEL[g.form]}`}
                onChange={(e) => e.target.value && addPart(r.uid, e.target.value)}
              >
                <option value="">Añadir…</option>
                {options.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.name} · {priceText(o.price)}
                  </option>
                ))}
              </select>
            )}
          </div>
        );
      })}
      <p className="parts-total">
        {bays.ram && `${r.ramGb} GB de RAM (máx. ${bays.ram.maxGb} GB)`}
        {r.storageGb > 0 && ` · ${capacity(r.storageGb)} en bruto`}
        {!bays.partsAddPower && '. El consumo medido ya incluye los componentes.'}
      </p>
    </div>
  );
}

export function DeviceDetail({ r }: { r: DeviceResult }) {
  const s = useStore();
  const placed = s.slots.flatMap((x) => (x.kind === 'gap' ? [] : x.kind === 'floor' ? [x.item] : x.items)).find((p) => p.uid === r.uid);
  const d = r.device;
  return (
    <div className="detail">
      <div className="detail-head">
        <h3>{d.name}</h3>
        <span className="detail-price">{priceText(d.price)}</span>
      </div>
      <div className="slot-meta">
        <span>
          {nf(r.powerW)} W · {KIND_LABEL[r.powerKind]}
        </span>
        <span>entra a {nf(r.inletC)} °C</span>
        <span className={`chip chip-${r.thermal}`}>{THERMAL_TEXT[r.thermal]}</span>
        {d.busPowered ? <span className="chip chip-sin-limite">se alimenta por USB</span> : !r.plugged && <span className="chip chip-justo">sin enchufar</span>}
      </div>
      <p>
        {nf(d.dims.w)} × {nf(d.dims.h)} × {nf(d.dims.d)} mm (ancho × alto × fondo).{d.maxAmbientC != null && ` Ambiente máximo: ${d.maxAmbientC} °C.`}
      </p>
      <p>{d.power.note}</p>
      <p>{d.noise.note}</p>
      {d.price?.note && <p>{d.price.note}</p>}
      {d.dimsNote && <p>{d.dimsNote}</p>}
      {d.bays && <PartsEditor r={r} bays={d.bays} />}
      {r.parts.some((p) => p.part.note) && <p>{[...new Set(r.parts.map((p) => p.part.note).filter(Boolean))].join(' ')}</p>}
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
        {!d.busPowered && <button onClick={() => s.togglePlug(r.uid)}>{r.plugged ? 'Desenchufar' : 'Enchufar'}</button>}
        <button className="danger" onClick={() => s.removeDevice(r.uid)}>
          Quitar equipo
        </button>
      </div>
    </div>
  );
}

