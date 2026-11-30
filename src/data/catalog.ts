import type { Device, Source } from './types';

const PIDRAMBLE: Source = {
  label: 'Pi Dramble — Power consumption benchmarks (Jeff Geerling)',
  url: 'https://pidramble.com/wiki/benchmarks/power-consumption',
  covers: 'Consumo medido en reposo y a plena carga',
};
const RPI_THERMAL: Source = {
  label: 'Raspberry Pi — Whitepaper RP-010139, rendimiento térmico',
  url: 'https://pip-assets.raspberrypi.com/categories/685-app-notes-guides-whitepapers/documents/RP-010139-WP-1-Use-case-specific%20thermal%20performance%20of%20Raspberry%20Pi%20SBCs.pdf',
  covers: 'Umbrales de throttling de la CPU (80 °C suave, 85 °C duro)',
};
const IRONWOLF: Source = {
  label: 'Seagate — Datasheet IronWolf DS1904.22-2404',
  url: 'https://www.seagate.com/content/dam/seagate/en/content-fragments/products/datasheets/ironwolf-12tb/ironwolf-16tb-DS1904-22-2404US-en_US.pdf',
  covers: 'ST3000VN007: 4,8 W en operación y en reposo, 23/25 dB(A), máx. 65 °C en el disco',
};

/** Suma de N fuentes iguales de L dB: L + 10·log10(N). */
const nSources = (db: number, n: number) => Math.round((db + 10 * Math.log10(n)) * 10) / 10;

export const DEVICES: Device[] = [
  {
    id: 'mac-mini-m4',
    name: 'Apple Mac mini (M4)',
    kind: 'minipc',
    dims: { w: 127, h: 50, d: 127 },
    power: {
      idleW: 4,
      maxW: 65,
      idleKind: 'medido',
      maxKind: 'medido',
      note: 'Medido en pared por Apple: 4 W en reposo, 65 W máximo (M4, 16 GB / 256 GB).',
    },
    noise: { idleDb: 5, loadDb: null, fanless: false, note: '5 dB(A) en reposo según Apple. Sin cifra publicada a plena carga.' },
    maxAmbientC: 35,
    sources: [
      { label: 'Apple — Consumo y potencia térmica del Mac mini', url: 'https://support.apple.com/103253', covers: 'Consumo en reposo y máximo' },
      { label: 'Apple — Especificaciones del Mac mini', url: 'https://www.apple.com/lae/mac-mini/specs/', covers: 'Medidas 127 × 127 × 50 mm, ruido en reposo, temperatura de operación 10–35 °C' },
    ],
  },
  {
    id: 'dell-3050-micro',
    name: 'Dell OptiPlex 3050 Micro',
    kind: 'minipc',
    dims: { w: 182, h: 36, d: 178 },
    power: {
      idleW: 12.5,
      maxW: 65,
      idleKind: 'medido',
      maxKind: 'cota',
      note: 'Reposo medido entre 11 y 14 W (se usa 12,5 W). No hay medición verificada a plena carga: 65 W es la potencia del adaptador, un límite superior.',
    },
    noise: { idleDb: null, loadDb: null, fanless: false, note: 'Sin cifra de ruido verificada.' },
    maxAmbientC: null,
    sources: [
      { label: 'Dell — Datasheet OptiPlex 3050', url: 'https://cdn.shopify.com/s/files/1/0103/2368/9529/files/Dell_Optiplex-3050_Datasheet.pdf', covers: 'Medidas 182 × 36 × 178 mm, adaptador de 65 W' },
      { label: 'ServeTheHome — Dell OptiPlex 3050 Micro (Project TinyMiniMicro)', url: 'https://www.servethehome.com/dell-optiplex-3050-micro-project-tinyminimicro-guide-review/3/', covers: 'Consumo en reposo medido: 11–14 W' },
    ],
  },
  {
    id: 'tl-sg105s',
    name: 'TP-Link TL-SG105S',
    kind: 'switch',
    dims: { w: 100, h: 25, d: 98 },
    power: {
      idleW: 3.1,
      maxW: 3.1,
      idleKind: 'ficha',
      maxKind: 'ficha',
      note: 'La ficha solo da el máximo (3,1 W, revisión v5.0). Se usa ese valor siempre.',
    },
    noise: { idleDb: 0, loadDb: 0, fanless: true, note: 'Sin ventilador.' },
    maxAmbientC: 40,
    sources: [
      { label: 'TP-Link — TL-SG105S', url: 'https://www.tp-link.com/en/products/details/TL-SG105S.html', covers: 'Medidas 100 × 98 × 25 mm, sin ventilador, consumo máximo, operación 0–40 °C' },
    ],
  },
  {
    id: 'rpi-3b-plus',
    name: 'Raspberry Pi 3 B+',
    kind: 'sbc',
    dims: { w: 85, h: 20, d: 56 },
    dimsNote: 'Placa de 85 × 56 mm. La altura dibujada (20 mm) es aproximada; no interviene en ningún cálculo salvo ocupar 1U.',
    power: { idleW: 1.9, maxW: 5.1, idleKind: 'medido', maxKind: 'medido', note: 'Medido: 1,9 W en reposo, 5,1 W con las cuatro CPU al 100 %.' },
    noise: { idleDb: 0, loadDb: 0, fanless: true, note: 'Sin ventilador (placa sola).' },
    maxAmbientC: null,
    sources: [PIDRAMBLE, RPI_THERMAL],
  },
  {
    id: 'rpi-4b',
    name: 'Raspberry Pi 4 B',
    kind: 'sbc',
    dims: { w: 85, h: 20, d: 56 },
    dimsNote: 'Placa de 85 × 56 mm. La altura dibujada (20 mm) es aproximada; no interviene en ningún cálculo salvo ocupar 1U.',
    power: { idleW: 2.7, maxW: 6.4, idleKind: 'medido', maxKind: 'medido', note: 'Medido: 2,7 W en reposo, 6,4 W con las cuatro CPU al 100 %.' },
    noise: { idleDb: 0, loadDb: 0, fanless: true, note: 'Sin ventilador (placa sola).' },
    maxAmbientC: null,
    sources: [PIDRAMBLE, RPI_THERMAL],
  },
  {
    id: 'nas-n2-3x-ironwolf',
    name: 'NAS Jonsbo N2 + 3× IronWolf 3 TB',
    kind: 'nas',
    dims: { w: 222.5, h: 222.5, d: 224 },
    power: {
      idleW: 14.4,
      maxW: 14.4,
      idleKind: 'parcial',
      maxKind: 'parcial',
      note: 'Solo cuentan los tres discos (3 × 4,8 W). Placa, CPU, RAM y fuente no tienen consumo verificado: mide el NAS con un enchufe medidor y escribe el valor.',
    },
    noise: {
      idleDb: nSources(23, 3),
      loadDb: nSources(25, 3),
      fanless: false,
      note: 'Solo los tres discos (23 dB(A) en reposo y 25 dB(A) en búsqueda cada uno). Los ventiladores de la caja y de la CPU no están incluidos.',
    },
    maxAmbientC: null,
    sources: [
      { label: 'Caseking — Jonsbo N2', url: 'https://www.caseking.de/en/jonsbo-n2-mini-itx-nas-case-black/GEJB-119.html', covers: 'Medidas 222,5 × 222,5 × 224 mm (ancho × alto × fondo)' },
      IRONWOLF,
    ],
  },
];

export const deviceById = (id: string): Device | undefined => DEVICES.find((d) => d.id === id);

/** Ventilador de rack usado por el simulador. */
export const RACK_FAN = {
  name: 'Noctua NF-A12x25 PWM',
  maxRpm: 2000,
  minRpm: 460, // al 20 % de PWM
  minPwm: 20,
  maxFlowM3h: 102.1,
  maxNoiseDb: 22.6,
  maxPowerW: 1.68,
  source: {
    label: 'Noctua — NF-A12x25 PWM, especificaciones',
    url: 'https://www.noctua.at/en/products/nf-a12x25-pwm/specifications',
    covers: '2000 rpm (460 rpm al 20 % PWM), 102,1 m³/h, 22,6 dB(A), 1,68 W máx.',
  } satisfies Source,
};
