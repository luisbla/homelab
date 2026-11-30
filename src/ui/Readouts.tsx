import type { Rack } from '../data/types';
import { nf } from '../format';
import { kwhPerYear, type SimResult } from '../sim/model';
import { useStore } from '../store';

export function Readouts({ rack, result }: { rack: Rack; result: SimResult }) {
  const { ambientC, hoursPerDay, pricePerKwh, on } = useStore();
  const kwh = kwhPerYear(result.totalW, hoursPerDay);
  const worst = result.devices.some((d) => d.thermal === 'fuera') ? 'fuera' : result.devices.some((d) => d.thermal === 'justo') ? 'justo' : 'ok';
  const widthFail = result.devices.filter((d) => d.widthFit === 'no');
  return (
    <>
      <div className="panel-head">
        <h2>Lecturas</h2>
        <span className={`chip chip-${on ? worst : 'sin-limite'}`}>{!on ? 'apagado' : worst === 'ok' ? 'sin avisos térmicos' : worst === 'justo' ? 'cerca de un límite' : 'límite superado'}</span>
      </div>
      <dl className="meters">
        <div>
          <dt>Consumo</dt>
          <dd>
            {result.totalIsPartial && <small>≥ </small>}
            {nf(result.totalW)} <small>W</small>
          </dd>
          <p>
            {result.totalIsPartial && 'Falta consumo sin verificar. '}
            {result.totalHasBound && 'Incluye una cota superior. '}
            {nf(kwh, 0)} kWh al año
            {pricePerKwh != null && pricePerKwh > 0 ? ` · ${nf(kwh * pricePerKwh, 2)} € al año` : ''}
          </p>
        </div>
        <div>
          <dt>Aire a la salida</dt>
          <dd>
            {nf(result.exhaustC)} <small>°C</small>
          </dd>
          <p>
            +{nf(result.exhaustC - ambientC)} K sobre la habitación · {nf(result.conductanceWK)} W/K
          </p>
        </div>
        <div>
          <dt>Ruido</dt>
          <dd>
            {result.noiseMissing.length > 0 && <small>≥ </small>}
            {nf(result.noiseDb)} <small>dB(A)</small>
          </dd>
          <p>{result.noiseMissing.length > 0 ? `Sin cifra para: ${result.noiseMissing.join(', ')}.` : 'Suma de las cifras publicadas.'}</p>
        </div>
        <div>
          <dt>Ventilación</dt>
          <dd>
            {nf(result.fan.rpm, 0)} <small>rpm</small>
          </dd>
          <p>{result.fan.count === 0 ? 'Solo convección natural.' : `${result.fan.count} × 120 mm al ${nf(result.fan.pwm, 0)} % · ${nf(result.fan.flowM3h, 0)} m³/h libres`}</p>
        </div>
      </dl>
      {widthFail.length > 0 && (
        <p className="alert">
          {widthFail.map((d) => d.device.name).join(', ')} no pasa entre los raíles de {rack.name} ({rack.innerW} mm). Tendría que ir encima o al lado del rack.
        </p>
      )}
    </>
  );
}
