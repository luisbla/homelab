import { DEVICES, PARTS, PRICE_DATE, RACK_FAN, SHELF } from '../data/catalog';
import { RACKS } from '../data/racks';
import type { Price, Source } from '../data/types';
import { eur } from '../format';
import { LOADS, MODEL } from '../sim/model';

function Links({ sources, price }: { sources: Source[]; price?: Price | null }) {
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
      {price !== undefined && (
        <li>
          {price?.url ? (
            <a href={price.url} target="_blank" rel="noreferrer">
              Precio: {eur(price.eur)} en {price.where}
            </a>
          ) : (
            <b>{price ? `Precio: ${eur(price.eur)} · ${price.where}` : 'Sin precio comprobado'}</b>
          )}
          {price?.seen && <span>Visto el {price.seen.split('-').reverse().join('/')}.</span>}
          {price?.note && <span>{price.note}</span>}
        </li>
      )}
    </ul>
  );
}

export function Sources() {
  const date = PRICE_DATE.split('-').reverse().join('/');
  return (
    <footer className="docs">
      <section>
        <h2>De dónde sale cada dato</h2>
        <p className="lede">
          Medidas, consumo y ruido vienen de una ficha o de una medición publicada; lo que no se pudo verificar aparece como dato parcial o sin cifra. Los precios son los que marcaba cada tienda el {date}: sirven de referencia y hay que volver a mirarlos antes de comprar.
        </p>
        <div className="src-grid">
          {DEVICES.map((d) => (
            <article key={d.id}>
              <h3>{d.name}</h3>
              <Links sources={d.sources} price={d.price} />
            </article>
          ))}
          {PARTS.map((p) => (
            <article key={p.id}>
              <h3>{p.name}</h3>
              <Links sources={p.sources} price={p.price} />
            </article>
          ))}
          <article>
            <h3>{RACK_FAN.name}</h3>
            <Links sources={[RACK_FAN.source]} price={RACK_FAN.price} />
          </article>
          <article>
            <h3>{SHELF.name}</h3>
            <Links sources={[SHELF.source]} price={SHELF.price} />
          </article>
          {RACKS.map((r) => (
            <article key={r.id}>
              <h3>{r.name}</h3>
              <Links sources={r.sources} price={r.price} />
            </article>
          ))}
        </div>
      </section>
      <section>
        <h2>Qué es simulación y qué no</h2>
        <p className="lede">Consumo, ruido y coste salen de sumar datos publicados. La temperatura es un modelo de primer orden con parámetros supuestos: sirve para comparar montajes, no para predecir grados exactos.</p>
        <ul className="model">
          <li>
            <b>Balance de energía.</b> Aire de salida = habitación + potencia total ÷ conductancia. La conductancia suma convección natural ({MODEL.naturalWPerKPerU} W/K por cada U, supuesto) y el caudal de los ventiladores × {MODEL.rhoCp} J/(m³·K) × {MODEL.fanDerate} (se supone que la mitad del caudal libre atraviesa el rack).
          </li>
          <li>
            <b>Estratificación.</b> Cada bandeja respira aire calentado por todo lo que tiene debajo. Esa temperatura se compara con la ambiente máxima que publica el fabricante; no se estima la temperatura interna de ningún chip.
          </li>
          <li>
            <b>Carga.</b> Los niveles interpolan entre reposo y máximo: {LOADS.map((l) => `${l.label} ${Math.round(l.v * 100)} %`).join(', ')}. Los porcentajes son un supuesto.
          </li>
          <li>
            <b>Gráficas.</b> Consumo y ruido cambian al instante. El aire se acerca a su valor de régimen con una inercia de {MODEL.thermalTauS} s, elegida para que el cambio se vea; la real depende de la masa de los equipos.
          </li>
          <li>
            <b>Ventiladores.</b> Las rpm son lineales con el PWM entre 460 y 2000 rpm. El caudal escala con las rpm, la potencia con su cubo y el ruido con {MODEL.fanNoiseK}·log₁₀ de la relación de rpm (leyes de afinidad). En automático van del mínimo a {MODEL.autoMinC} °C de aire de salida al 100 % a {MODEL.autoMaxC} °C.
          </li>
          <li>
            <b>Ruido.</b> Suma logarítmica de las cifras publicadas. Cada fabricante mide a su manera, así que el total es orientativo y no equivale a lo que marcaría un sonómetro a un metro.
          </li>
          <li>
            <b>Encaje.</b> Los equipos de una bandeja se colocan lado a lado con {MODEL.shelfGapMm} mm de hueco y su ancho total se compara con el hueco entre raíles. Una bandeja ocupa las U que pida su equipo más alto más {MODEL.shelfMm} mm de chapa. Hasta {MODEL.pressFitMm} mm de exceso, en ancho o en alto, se da por bueno forzando (supuesto).
          </li>
          <li>
            <b>Regleta.</b> Es genérica: solo cuenta enchufes. Un equipo sin enchufar no consume, no suena y no calienta. No tiene precio, así que no entra en el coste.
          </li>
        </ul>
      </section>
    </footer>
  );
}
