import { nf } from '../format';
import type { SimResult } from '../sim/model';
import { useStore } from '../store';

export function Controls({ result }: { result: SimResult }) {
  const s = useStore();
  return (
    <>
      <div className="panel-head">
        <h2>Ajustes</h2>
      </div>
      <div className="controls">
        <label className="range">
          <span>
            Carga de los equipos <b>{s.load === 0 ? 'reposo' : `${nf(s.load * 100, 0)} %`}</b>
          </span>
          <input id="load" type="range" min={0} max={100} step={5} value={s.load * 100} onChange={(e) => s.set({ load: Number(e.target.value) / 100 })} />
        </label>
        <label className="range">
          <span>
            Temperatura de la habitación <b>{nf(s.ambientC, 0)} °C</b>
          </span>
          <input id="ambient" type="range" min={10} max={40} step={1} value={s.ambientC} onChange={(e) => s.set({ ambientC: Number(e.target.value) })} />
        </label>

        <fieldset className="seg">
          <legend>Ventiladores de rack (120 mm)</legend>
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
              <input
                id="pwm"
                type="range"
                min={20}
                max={100}
                step={1}
                disabled={s.fanMode === 'auto'}
                value={s.fanMode === 'auto' ? Math.round(result.fan.pwm || 20) : s.fanPwm}
                onChange={(e) => s.set({ fanPwm: Number(e.target.value) })}
              />
            </label>
          </>
        )}

        <div className="pair">
          <label className="field">
            <span>Horas al día</span>
            <input id="hours" type="number" min={0} max={24} step={1} value={s.hoursPerDay} onChange={(e) => s.set({ hoursPerDay: Math.min(24, Math.max(0, Number(e.target.value) || 0)) })} />
          </label>
          <label className="field">
            <span>Tu precio (€/kWh)</span>
            <input
              id="price"
              type="number"
              min={0}
              step={0.01}
              inputMode="decimal"
              placeholder="de tu factura"
              value={s.pricePerKwh ?? ''}
              onChange={(e) => s.set({ pricePerKwh: e.target.value === '' ? null : Math.max(0, Number(e.target.value) || 0) })}
            />
          </label>
        </div>
      </div>
    </>
  );
}
