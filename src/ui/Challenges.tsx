import { useEffect } from 'react';
import { CHALLENGES, score, type ChallengeCtx } from '../data/challenges';
import type { Rack } from '../data/types';
import { eur } from '../format';
import type { SimResult } from '../sim/model';
import { useStore } from '../store';

const Stars = ({ n }: { n: number }) => (
  <span className="stars" aria-label={`${n} de 3 estrellas`}>
    {[0, 1, 2].map((i) => (
      <i key={i} className={i < n ? 'full' : ''} aria-hidden="true">
        ★
      </i>
    ))}
  </span>
);

const Check = ({ ok, text }: { ok: boolean; text: string }) => (
  <li className={ok ? 'ok' : ''}>
    <i aria-hidden="true">{ok ? '✓' : '·'}</i>
    <span>{text}</span>
  </li>
);

export function Challenges({ rack, result }: { rack: Rack; result: SimResult }) {
  const { on, load, ambientC, stars, recordStars } = useStore();
  const ctx: ChallengeCtx = { r: result, on, load, ambientC, rackU: rack.u };
  const scores = CHALLENGES.map((c) => score(c, ctx));
  useEffect(() => {
    CHALLENGES.forEach((c, i) => scores[i].stars > 0 && recordStars(c.id, scores[i].stars));
  });
  return (
    <>
      <p className="hint">Cada reto se comprueba contra el montaje que tienes ahora mismo. Cumple todos los objetivos dentro del presupuesto para la primera estrella; cada extra suma otra.</p>
      <ul className="challenges">
        {CHALLENGES.map((c, i) => {
          const sc = scores[i];
          return (
            <li key={c.id} className={sc.stars > 0 ? 'passed' : ''}>
              <div className="ch-head">
                <b>{c.title}</b>
                <Stars n={Math.max(sc.stars, stars[c.id] ?? 0)} />
              </div>
              <p>{c.brief}</p>
              <ul className="checks">
                {c.goals.map((g, k) => (
                  <Check key={g.text} ok={sc.goals[k]} text={g.text} />
                ))}
                <Check ok={sc.inBudget} text={`Presupuesto de ${eur(c.budget)}${sc.priced ? ` (llevas ${eur(result.cost.eur)})` : ' — hay piezas sin precio'}`} />
              </ul>
              <ul className="checks extra">
                {c.stretch.map((g, k) => (
                  <Check key={g.text} ok={sc.stretch[k]} text={`Extra: ${g.text}`} />
                ))}
              </ul>
            </li>
          );
        })}
      </ul>
    </>
  );
}
