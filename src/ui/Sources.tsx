import { DEVICES, RACK_FAN } from '../data/catalog';
import { RACKS } from '../data/racks';
import type { Source } from '../data/types';
import { MODEL } from '../sim/model';

function Links({ sources }: { sources: Source[] }) {
  return (
    <ul className="src-links">
      {sources.map((x) => (
        <li key={x.label + x.covers}>
          {x.url ? (
            <a href={x.url} target="_blank" rel="noreferrer">
              {x.label}
            </a>
          ) : (
            <b>{x.label}</b>
          )}
          <span>{x.covers}</span>
        </li>
      ))}
    </ul>
  );
}

export function Sources() {
  return (
    <footer className="docs">
      <section>
        <h2>De dónde sale cada dato</h2>
        <p className="lede">Cada cifra del catálogo viene de una ficha o de una medición publicada. Lo que no se pudo verificar no está, y en la página aparece como dato parcial o sin cifra.</p>
        <div className="src-grid">
          {DEVICES.map((d) => (
            <article key={d.id}>
              <h3>{d.name}</h3>
              <Links sources={d.sources} />
            </article>
          ))}
          <article>
            <h3>{RACK_FAN.name}</h3>
            <Links sources={[RACK_FAN.source]} />
          </article>
          <article>
            <h3>Racks DeskPi ({RACKS.length - 1})</h3>
            <Links sources={RACKS[1].sources} />
          </article>
          <article>
            <h3>{RACKS[0].name}</h3>
            <Links sources={RACKS[0].sources} />
          </article>
        </div>
      </section>
      <section>
        <h2>Qué es simulación y qué no</h2>
        <p className="lede">Consumo y ruido salen de sumar datos publicados. La temperatura es un modelo de primer orden con parámetros supuestos: sirve para comparar montajes, no para predecir grados exactos.</p>
        <ul className="model">
          <li>
            <b>Balance de energía.</b> Aire de salida = habitación + potencia total ÷ conductancia. La conductancia suma convección natural ({MODEL.naturalWPerKPerU} W/K por cada U, supuesto) y el caudal de los ventiladores × {MODEL.rhoCp} J/(m³·K) × {MODEL.fanDerate} (se supone que la mitad del caudal libre atraviesa el rack).
          </li>
          <li>
            <b>Estratificación.</b> Cada equipo respira aire calentado por todo lo que tiene debajo. Esa temperatura se compara con la ambiente máxima que publica su fabricante; no se estima la temperatura interna de ningún chip.
          </li>
          <li>
            <b>Ventiladores.</b> Las rpm son lineales con el PWM entre 460 y 2000 rpm. El caudal escala con las rpm, la potencia con su cubo y el ruido con {MODEL.fanNoiseK}·log₁₀ de la relación de rpm (leyes de afinidad). En automático van del mínimo a {MODEL.autoMinC} °C de aire de salida al 100 % a {MODEL.autoMaxC} °C.
          </li>
          <li>
            <b>Ruido.</b> Suma logarítmica de las cifras publicadas. Cada fabricante mide a su manera, así que el total es orientativo y no equivale a lo que marcaría un sonómetro a un metro.
          </li>
          <li>
            <b>Encaje.</b> El ancho se compara con el hueco entre raíles; hasta {MODEL.pressFitMm} mm de exceso se da por bueno forzando (supuesto); el fondo, con el fondo exterior del rack. Las U ocupadas son la altura del equipo redondeada hacia arriba (1U = 44,45 mm).
          </li>
        </ul>
      </section>
    </footer>
  );
}
