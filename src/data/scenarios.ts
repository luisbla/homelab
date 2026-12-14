/**
 * Montajes ya preparados del rack del homelab: cómo está hoy y las opciones de compra
 * que se han barajado. Solo llevan identificadores del catálogo, de abajo arriba.
 */
export type ScenarioSlot = { floor: string } | { gap: true } | { shelf: string[] };

export interface Scenario {
  id: string;
  name: string;
  /** Qué cambia respecto a cómo está hoy y qué hay que tener en cuenta. */
  note: string;
  /** Equipos que habría que comprar (para sumar lo que cuesta la opción). */
  adds: string[];
  slots: ScenarioSlot[];
}

const NAS = { floor: 'nas-n2' };
const DELL = { shelf: ['dell-3050-micro'] };
const U8 = { shelf: ['rpi-3b-plus-caja', 'intenso-1tb', 'vemont-hub-4'] };

export const SCENARIOS: Scenario[] = [
  {
    id: 'actual',
    name: 'Así está hoy',
    note: 'NAS en 1–5U, Dell en la 6, la 7 vacía, Pi con disco y hub en la 8 y el TL-SG105 en la 9. El switch usa 4 de sus 5 bocas.',
    adds: [],
    slots: [NAS, DELL, { gap: true }, U8, { shelf: ['tl-sg105s'] }],
  },
  {
    id: 'recomendada',
    name: 'Compra recomendada',
    note: 'Comet PoE solo en la U7 y TL-SG608E en la 9. Con el Comet se usan 5 de las 8 bocas: quedan 3 libres. El Comet va con cargador USB-C porque el switch no da PoE.',
    adds: ['gl-comet-poe', 'tl-sg608e'],
    slots: [NAS, DELL, { shelf: ['gl-comet-poe'] }, U8, { shelf: ['tl-sg608e'] }],
  },
  {
    id: 'sg105e-comet',
    name: 'Switch de 5 bocas con VLAN y Comet al lado',
    note: 'TL-SG105E y Comet comparten la U9 (100 + 70 mm) y la 7 sigue libre. Pero el switch se queda sin bocas: Dell, NAS, Pi, router y Comet las ocupan todas.',
    adds: ['gl-comet-poe', 'tl-sg105e'],
    slots: [NAS, DELL, { gap: true }, U8, { shelf: ['tl-sg105e', 'gl-comet-poe'] }],
  },
  {
    id: 'optiplex',
    name: 'Con nodo de laboratorio (OptiPlex 7060)',
    note: 'OptiPlex en la U7 y TL-SG608E en la 9 (6 de 8 bocas con el Comet). El Comet ya no cabe en ninguna bandeja: tendría que ir encima del rack.',
    adds: ['optiplex-7060-micro', 'tl-sg608e', 'gl-comet-poe'],
    slots: [NAS, DELL, { shelf: ['optiplex-7060-micro'] }, U8, { shelf: ['tl-sg608e'] }],
  },
];

export const scenarioById = (id: string): Scenario | undefined => SCENARIOS.find((s) => s.id === id);
