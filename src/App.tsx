import { RACKS } from './data/racks';
import { RackScene } from './scene/RackScene';
import { useStore } from './store';
import { BuildPanel } from './ui/BuildPanel';
import { Challenges } from './ui/Challenges';
import { Picker } from './ui/Picker';
import { Sources } from './ui/Sources';
import { Telemetry } from './ui/Telemetry';
import { useSim } from './useSim';

export function App() {
  const { rack, result } = useSim();
  const s = useStore();
  return (
    <div className="app">
      <header className="top">
        <div className="brand">
          <h1>Minirack Lab</h1>
          <p>Monta un rack de 10″ con piezas reales, enchúfalo y mira qué consume, cuánto se calienta, cuánto suena y cuánto cuesta.</p>
        </div>
        <div className="top-actions">
          <label className="field">
            <span>Rack</span>
            <select id="rack" value={s.rackId} onChange={(e) => s.setRack(e.target.value)}>
              {RACKS.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
          </label>
          <button id="power" className={`power ${s.on ? 'is-on' : ''}`} aria-pressed={s.on} onClick={() => s.set({ on: !s.on })}>
            <span className="power-dot" aria-hidden="true" />
            {s.on ? 'Encendido' : 'Apagado'}
          </button>
        </div>
      </header>

      {rack.note && <p className="rack-note">{rack.note}</p>}
      {s.notice && (
        <p className="notice" role="status">
          {s.notice}
          <button className="icon" aria-label="Cerrar aviso" onClick={() => s.ui({ notice: null })}>
            ✕
          </button>
        </p>
      )}

      <main className="grid">
        <section className="panel" aria-label="Montaje y retos">
          <div className="tabs" role="tablist">
            <button role="tab" aria-selected={s.tab === 'montaje'} className={s.tab === 'montaje' ? 'is-active' : ''} onClick={() => s.ui({ tab: 'montaje' })}>
              Montaje
            </button>
            <button role="tab" aria-selected={s.tab === 'retos'} className={s.tab === 'retos' ? 'is-active' : ''} onClick={() => s.ui({ tab: 'retos' })}>
              Retos
            </button>
          </div>
          {s.tab === 'montaje' ? <BuildPanel rack={rack} result={result} /> : <Challenges rack={rack} result={result} />}
        </section>

        <section className="stage" aria-label="Rack en 3D">
          <RackScene rack={rack} result={result} on={s.on} ambientC={s.ambientC} />
          <div className="stage-tools">
            <button aria-pressed={s.heat} className={s.heat ? 'is-active' : ''} onClick={() => s.ui({ heat: !s.heat })}>
              Vista de calor
            </button>
            <button aria-pressed={s.cables} className={s.cables ? 'is-active' : ''} onClick={() => s.ui({ cables: !s.cables })}>
              Cables
            </button>
          </div>
          <p className="stage-hint">Arrastra para girar · rueda para acercar · toca un equipo para seleccionarlo</p>
          <div className="legend" aria-hidden="true">
            <span>aire de entrada</span>
            <i />
            <span>+0 K</span>
            <span>+15 K</span>
          </div>
        </section>

        <section className="panel" aria-label="Telemetría y ajustes">
          <Telemetry result={result} />
        </section>
      </main>

      <Picker rack={rack} result={result} />
      <Sources />
    </div>
  );
}
