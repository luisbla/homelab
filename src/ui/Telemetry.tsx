import { PRICE_DATE } from '../data/catalog';
import { eur, nf } from '../format';
import { LOADS, kwhPerYear, type SimResult } from '../sim/model';
import { useStore } from '../store';
import { useTelemetry } from '../useSim';

function Spark({ values, unit, digits = 1 }: { values: number[]; unit: string; digits?: number }) {
  const lo = Math.min(...values);
  const hi = Math.max(...values);
  const span = hi - lo || 1;
  const n = Math.max(values.length - 1, 1);
  const pts = values.map((v, i) => `${(i / n) * 240},${40 - ((v - lo) / span) * 32}`);
  const last = values[values.length - 1];
  const lx = ((values.length - 1) / n) * 240;
  const ly = 40 - ((last - lo) / span) * 32;
  return (
    <div className="spark">
      <svg viewBox="0 0 240 48" preserveAspectRatio="none" role="img" aria-label={`Últimos 60 segundos, de ${nf(lo, digits)} a ${nf(hi, digits)} ${unit}`}>
        <line x1="0" y1="8" x2="240" y2="8" className="spark-grid" />
        <line x1="0" y1="40" x2="240" y2="40" className="spark-grid" />
        {values.length > 1 && <polygon points={`0,48 ${pts.join(' ')} ${lx},48`} className="spark-area" />}
        {values.length > 1 && <polyline points={pts.join(' ')} className="spark-line" fill="none" vectorEffect="non-scaling-stroke" />}
        <circle cx={lx} cy={ly} r="3" className="spark-dot" />
      </svg>
      <span>
        {nf(lo, digits)}–{nf(hi, digits)} {unit}
      </span>
    </div>
  );
}

export function Telemetry({ result }: { result: SimResult }) {
  const s = useStore();
  const samples = useTelemetry(result, s.ambientC);
  const kwh = kwhPerYear(result.totalW, s.hoursPerDay);
  const bad = result.warnings.some((w) => w.level === 'bad');
  const warn = result.warnings.length > 0;
  const limited = result.devices.filter((d) => d.device.maxAmbientC != null);
  return (
    <>
      <div className="panel-head">
        <h2>Telemetría</h2>
        <span className={`chip chip-${!s.on ? 'sin-limite' : bad ? 'fuera' : warn ? 'justo' : 'ok'}`}>{!s.on ? 'apagado' : bad ? 'hay problemas' : warn ? `${result.warnings.length} ${result.warnings.length === 1 ? 'aviso' : 'avisos'}` : 'todo en orden'}</span>
      </div>
      <dl className="meters">
        <div>
          <dt>Consumo en pared</dt>
          <dd>
            {result.totalIsPartial && <small>≥ </small>}
            {nf(result.totalW)} <small>W</small>
          </dd>
          <p>
            {result.totalIsPartial && 'Falta consumo sin verificar. '}
            {result.totalHasBound && 'Incluye una cota superior. '}
            {nf(kwh, 0)} kWh al año
            {s.pricePerKwh != null && s.pricePerKwh > 0 ? ` · ${eur(kwh * s.pricePerKwh)} al año` : ''}
          </p>
        </div>
        <div>
          <dt>Coste del montaje</dt>
          <dd>
            {result.cost.missing.length > 0 && <small>≥ </small>}
            {Math.round(result.cost.eur).toLocaleString('de-DE')} <small>€</small>
          </dd>
          <p>{result.cost.missing.length > 0 ? `Sin precio: ${result.cost.missing.join(', ')}.` : `Precios del ${PRICE_DATE.split('-').reverse().join('/')}; los equipos añadidos después llevan su fecha en el catálogo.`}</p>
        </div>
        <div>
          <dt>Aire a la salida</dt>
          <dd>
            {nf(result.exhaustC)} <small>°C</small>
          </dd>
          <p>
            +{nf(result.exhaustC - s.ambientC)} K en régimen · {nf(result.conductanceWK)} W/K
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
      </dl>

      <div className="sparks">
        <div>
          <h3>Consumo · últimos 60 s</h3>
          <Spark values={samples.map((x) => x.w)} unit="W" />
        </div>
        <div>
          <h3>Aire de salida · últimos 60 s</h3>
          <Spark values={samples.map((x) => x.c)} unit="°C" />
        </div>
      </div>

      {limited.length > 0 && (
        <div className="limits">
          <h3>Aire de entrada frente al límite del fabricante</h3>
          {limited.map((d) => {
            const max = d.device.maxAmbientC!;
            const pct = Math.min(100, Math.max(4, ((d.inletC - 10) / (max - 10)) * 100));
            return (
              <div key={d.uid} className="limit">
                <span>{d.device.name}</span>
                <div className="bar" aria-hidden="true">
                  <i className={`bar-${d.thermal}`} style={{ width: `${pct}%` }} />
                </div>
                <b>
                  {nf(d.inletC)} / {max} °C
                </b>
              </div>
            );
          })}
        </div>
      )}

      {result.warnings.length > 0 && (
        <ul className="warnings">
          {result.warnings.map((w, i) => (
            <li key={i} className={w.level}>
              {w.uid ? (
                <button className="link" onClick={() => s.select(w.uid!)}>
                  {w.text}
                </button>
              ) : (
                w.text
              )}
            </li>
          ))}
        </ul>
      )}

      <div className="panel-head">
        <h2>Ajustes</h2>
      </div>
      <div className="controls">
        <fieldset className="seg seg-4">
          <legend>Carga de los equipos</legend>
          {LOADS.map((l) => (
            <button key={l.id} title={l.hint} className={s.load === l.v ? 'is-active' : ''} aria-pressed={s.load === l.v} onClick={() => s.set({ load: l.v })}>
              {l.label}
            </button>
          ))}
        </fieldset>
        <label className="range">
          <span>
            Temperatura de la habitación <b>{nf(s.ambientC, 0)} °C</b>
          </span>
          <input id="ambient" type="range" min={10} max={40} step={1} value={s.ambientC} onChange={(e) => s.set({ ambientC: Number(e.target.value) })} />
        </label>
        <fieldset className="seg">
          <legend>
            Ventiladores de rack (120 mm) · {result.fan.count ? `${nf(result.fan.rpm, 0)} rpm` : 'parados'}
          </legend>
          {[0, 1, 2].map((n) => (
            <button key={n} className={s.fanCount === n ? 'is-active' : ''} aria-pressed={s.fanCount === n} onClick={() => s.set({ fanCount: n })}>
              {n === 0 ? 'Ninguno' : n}
            </button>
          ))}
        </fieldset>
        {s.fanCount > 0 && (
          <>
            <fieldset className="seg">
              <legend>Control</legend>
              <button className={s.fanMode === 'auto' ? 'is-active' : ''} aria-pressed={s.fanMode === 'auto'} onClick={() => s.set({ fanMode: 'auto' })}>
                Automático
              </button>
              <button className={s.fanMode === 'manual' ? 'is-active' : ''} aria-pressed={s.fanMode === 'manual'} onClick={() => s.set({ fanMode: 'manual' })}>
                Manual
              </button>
            </fieldset>
            <label className="range">
              <span>
                PWM <b>{nf(s.fanMode === 'auto' ? result.fan.pwm || 20 : s.fanPwm, 0)} %</b>
              </span>
              <input id="pwm" type="range" min={20} max={100} step={1} disabled={s.fanMode === 'auto'} value={s.fanMode === 'auto' ? Math.round(result.fan.pwm || 20) : s.fanPwm} onChange={(e) => s.set({ fanPwm: Number(e.target.value) })} />
            </label>
          </>
        )}
        <fieldset className="seg">
          <legend>
            Regleta · {result.outletsUsed} de {s.outlets} enchufes en uso
          </legend>
          {[4, 6, 8].map((n) => (
            <button key={n} className={s.outlets === n ? 'is-active' : ''} aria-pressed={s.outlets === n} disabled={n < result.outletsUsed} onClick={() => s.set({ outlets: n })}>
              {n}
            </button>
          ))}
        </fieldset>
        <div className="pair">
          <label className="field">
            <span>Horas al día</span>
            <input id="hours" type="number" min={0} max={24} step={1} value={s.hoursPerDay} onChange={(e) => s.set({ hoursPerDay: Math.min(24, Math.max(0, Number(e.target.value) || 0)) })} />
          </label>
          <label className="field">
            <span>Tu precio (€/kWh)</span>
            <input id="price" type="number" min={0} step={0.01} inputMode="decimal" placeholder="de tu factura" value={s.pricePerKwh ?? ''} onChange={(e) => s.set({ pricePerKwh: e.target.value === '' ? null : Math.max(0, Number(e.target.value) || 0) })} />
          </label>
        </div>
      </div>
    </>
  );
}
