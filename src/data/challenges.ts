import type { SimResult } from '../sim/model';

export interface ChallengeCtx {
  r: SimResult;
  on: boolean;
  load: number;
  ambientC: number;
  rackU: number;
}

export interface Goal {
  text: string;
  test: (c: ChallengeCtx) => boolean;
}

export interface Challenge {
  id: string;
  title: string;
  brief: string;
  /** Presupuesto en euros, con los precios del catálogo. */
  budget: number;
  goals: Goal[];
  /** Cada objetivo extra cumplido suma una estrella. */
  stretch: [Goal, Goal];
}

const live = (c: ChallengeCtx, kind?: string) => c.r.devices.filter((d) => d.live && (!kind || d.device.kind === kind));
const noFitProblems = (c: ChallengeCtx) => c.r.usedU <= c.rackU && c.r.slots.every((s) => s.fit !== 'no');

export const CHALLENGES: Challenge[] = [
  {
    id: 'minimo',
    title: 'Lo mínimo que funciona',
    brief: 'Una placa, una bandeja y un rack. Encendido y dándolo todo.',
    budget: 200,
    goals: [
      { text: 'Una placa (SBC) encendida y enchufada', test: (c) => live(c, 'sbc').length >= 1 },
      { text: 'Carga «Al límite»', test: (c) => c.load >= 1 },
      { text: 'Todo cabe en el rack', test: noFitProblems },
    ],
    stretch: [
      { text: 'Menos de 6 W en pared', test: (c) => c.on && c.r.totalW > 0 && c.r.totalW < 6 },
      { text: 'Coste por debajo de 185 €', test: (c) => c.r.cost.missing.length === 0 && c.r.cost.eur < 185 },
    ],
  },
  {
    id: 'dormitorio',
    title: 'Para tenerlo en el dormitorio',
    brief: 'Dos equipos trabajando sin que se oiga nada.',
    budget: 350,
    goals: [
      { text: 'Dos equipos encendidos', test: (c) => live(c).length >= 2 },
      { text: 'Ruido de 20 dB(A) o menos, con cifra para todos', test: (c) => c.on && c.r.noiseMissing.length === 0 && c.r.noiseDb <= 20 },
      { text: 'Todo cabe en el rack', test: noFitProblems },
    ],
    stretch: [
      { text: 'Dos equipos compartiendo una bandeja', test: (c) => c.r.slots.some((s) => s.kind === 'shelf' && s.devices.length >= 2) },
      { text: 'Menos de 10 W en reposo', test: (c) => c.on && c.load === 0 && c.r.totalW > 0 && c.r.totalW < 10 },
    ],
  },
  {
    id: 'cuatro-u',
    title: 'Cuatro unidades',
    brief: 'Mini PC, placa y switch en un rack de 4U.',
    budget: 475,
    goals: [
      { text: 'Rack de 4U', test: (c) => c.rackU <= 4 },
      { text: 'Un mini PC, una placa y un switch encendidos', test: (c) => live(c, 'minipc').length >= 1 && live(c, 'sbc').length >= 1 && live(c, 'switch').length >= 1 },
      { text: 'Todo cabe en el rack', test: noFitProblems },
    ],
    stretch: [
      { text: 'Ocupa 2U o menos', test: (c) => c.r.usedU <= 2 },
      { text: 'Aire de salida a menos de +3 K con carga «Al límite»', test: (c) => c.on && c.load >= 1 && c.r.exhaustC - c.ambientC < 3 },
    ],
  },
  {
    id: 'verano',
    title: 'Agosto sin aire acondicionado',
    brief: 'Habitación a 35 °C y carga intensa. Que nada se salga de su límite.',
    budget: 500,
    goals: [
      { text: 'Habitación a 35 °C o más', test: (c) => c.ambientC >= 35 },
      { text: 'Carga «Intenso» o superior', test: (c) => c.load >= 0.6 },
      { text: 'Un mini PC y un switch encendidos', test: (c) => live(c, 'minipc').length >= 1 && live(c, 'switch').length >= 1 },
      { text: 'Ningún equipo fuera de su límite térmico', test: (c) => live(c).every((d) => d.thermal !== 'fuera') },
    ],
    stretch: [
      { text: 'Ninguno cerca del límite', test: (c) => live(c).length > 0 && live(c).every((d) => d.thermal !== 'fuera' && d.thermal !== 'justo') },
      { text: 'Ruido de 25 dB(A) o menos, con cifra para todos', test: (c) => c.on && c.r.noiseMissing.length === 0 && c.r.noiseDb <= 25 },
    ],
  },
  {
    id: 'nas-vecinos',
    title: 'Un NAS con vecinos',
    brief: 'NAS con tres discos, un mini PC y un switch en 9U o menos.',
    budget: 1600,
    goals: [
      { text: 'Rack de 9U o menos', test: (c) => c.rackU <= 9 },
      { text: 'NAS encendido con tres discos o más', test: (c) => live(c, 'nas').some((d) => d.parts.filter((p) => p.part.kind === 'storage').length >= 3) },
      { text: 'Un mini PC y un switch encendidos', test: (c) => live(c, 'minipc').length >= 1 && live(c, 'switch').length >= 1 },
      { text: 'Todo cabe en el rack', test: noFitProblems },
    ],
    stretch: [
      { text: '12 TB o más en bruto', test: (c) => live(c, 'nas').some((d) => d.storageGb >= 12000) },
      { text: 'Coste por debajo de 1.550 €', test: (c) => c.r.cost.missing.length === 0 && c.r.cost.eur < 1550 },
    ],
  },
];

export interface ChallengeScore {
  goals: boolean[];
  stretch: boolean[];
  inBudget: boolean;
  priced: boolean;
  stars: 0 | 1 | 2 | 3;
}

export function score(ch: Challenge, c: ChallengeCtx): ChallengeScore {
  const goals = ch.goals.map((g) => g.test(c));
  const stretch = ch.stretch.map((g) => g.test(c));
  const priced = c.r.cost.missing.length === 0;
  const inBudget = priced && c.r.cost.eur <= ch.budget;
  const passed = goals.every(Boolean) && inBudget;
  return { goals, stretch, inBudget, priced, stars: (passed ? 1 + stretch.filter(Boolean).length : 0) as 0 | 1 | 2 | 3 };
}
