import { useEffect } from 'react';
import { DEVICES, PRICE_DATE, deviceById } from '../data/catalog';
import type { Device, Rack } from '../data/types';
import { DEVICE_KIND, dmy, nf, priceText } from '../format';
import { fitOf, shelfUnits, shelfWidthMm, unitsForMm, type SimResult } from '../sim/model';
import { useStore } from '../store';

/** Por qué no se puede añadir un equipo; null si se puede. */
function blocked(d: Device, rack: Rack, result: SimResult, slotUid: string | null): string | null {
  const free = rack.u - result.usedU;
  if (d.mount === 'floor') {
    if (result.slots.some((s) => s.kind === 'floor')) return 'En la base solo cabe un equipo.';
    const u = unitsForMm(d.dims.h);
    return u > free ? `Ocupa ${u}U y quedan ${free}U libres.` : null;
  }
  const slot = result.slots.find((s) => s.uid === slotUid);
  if (!slot || slot.kind !== 'shelf') return 'Elige una bandeja.';
  const after = [...slot.devices.map((x) => x.device), d];
  if (fitOf(shelfWidthMm(after), rack) === 'no') return `No cabe de ancho: ${nf(shelfWidthMm(after), 0)} mm en ${rack.innerW} mm.`;
  const grow = shelfUnits(after) - slot.u;
  return grow > free ? `La bandeja pasaría a ${shelfUnits(after)}U y quedan ${free}U libres.` : null;
}

export function Picker({ rack, result }: { rack: Rack; result: SimResult }) {
  const picker = useStore((s) => s.picker);
  const ui = useStore((s) => s.ui);
  const addDevice = useStore((s) => s.addDevice);
  useEffect(() => {
    if (!picker) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && ui({ picker: null });
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [picker, ui]);
  if (!picker) return null;
  const floor = 'floor' in picker;
  const slotUid = floor ? null : picker.slotUid;
  const list = DEVICES.filter((d) => (floor ? d.mount === 'floor' : d.mount === 'shelf'));
  return (
    <div className="modal-wrap" onClick={() => ui({ picker: null })}>
      <div className="modal" role="dialog" aria-modal="true" aria-label="Catálogo de equipos" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h2>{floor ? 'Equipo apoyado en la base' : 'Añadir a la bandeja'}</h2>
          <button className="icon" aria-label="Cerrar" onClick={() => ui({ picker: null })}>
            ✕
          </button>
        </div>
        <p className="modal-sub">Precios vistos en tienda el {dmy(PRICE_DATE)}, salvo los que indican otra fecha. Cambian: compruébalos antes de comprar.</p>
        <ul className="cards">
          {list.map((d) => {
            const why = blocked(deviceById(d.id)!, rack, result, slotUid);
            return (
              <li key={d.id}>
                <button className="card" disabled={!!why} onClick={() => addDevice(d.id, slotUid ?? undefined)}>
                  <span className="card-kind">{DEVICE_KIND[d.kind]}</span>
                  <b>{d.name}</b>
                  <span className="card-specs">
                    {nf(d.dims.w, 0)} × {nf(d.dims.d, 0)} mm · {d.power.idleKind === 'parcial' ? 'consumo parcial' : `${nf(d.power.idleW)}${d.power.maxW !== d.power.idleW ? `–${nf(d.power.maxW)}` : ''} W`}
                  </span>
                  <span className="card-price">
                    {priceText(d.price)}
                    {d.price && <small> · {d.price.where}{d.price.seen ? `, visto el ${dmy(d.price.seen)}` : ''}</small>}
                  </span>
                  {why && <span className="card-why">{why}</span>}
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
