import { RACKS } from './data/racks';
import { RackScene } from './scene/RackScene';
import { useStore } from './store';
import { Controls } from './ui/Controls';
import { Elevation } from './ui/Elevation';
import { Readouts } from './ui/Readouts';
import { Sources } from './ui/Sources';
import { useSim } from './useSim';

export function App() {
  const { rack, result } = useSim();
  const s = useStore();
  return (
    <div className="app">
      <header className="top">
        <div className="brand">
          <h1>Minirack Lab</h1>
          <p>Monta un rack de 10″ con piezas reales y mira qué consume, cuánto se calienta y cuánto suena.</p>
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
        </p>
      )}

      <main className="grid">
        <section className="panel" aria-label="Montaje">
          <Elevation rack={rack} result={result} />
        </section>

        <section className="stage" aria-label="Rack en 3D">
          <RackScene rack={rack} result={result} on={s.on} ambientC={s.ambientC} />
          <p className="stage-hint">Arrastra para girar · rueda para acercar · toca un equipo para seleccionarlo</p>
          <div className="legend" aria-hidden="true">
            <span>aire de entrada</span>
            <i />
            <span>+0 K</span>
            <span>+15 K</span>
          </div>
        </section>

        <section className="panel" aria-label="Lecturas y ajustes">
          <Readouts rack={rack} result={result} />
          <Controls result={result} />
        </section>
      </main>

      <Sources />
    </div>
  );
}
