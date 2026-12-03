import type { Device, Part, Price, Source } from './types';

/** Día en que se miraron los precios. Caducan: son una foto, no una promesa. */
export const PRICE_DATE = '2026-12-03';

const amazon = (eur: number, asin: string, note?: string): Price => ({ eur, where: 'Amazon.es', url: `https://www.amazon.es/dp/${asin}`, note });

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
  covers: 'Consumo en operación y en reposo, ruido en reposo y en búsqueda, máx. 65 °C en el disco',
};

export const PARTS: Part[] = [
  {
    id: 'ironwolf-3tb',
    name: 'Seagate IronWolf 3 TB (ST3000VN007)',
    kind: 'storage',
    form: '3.5',
    gb: 3000,
    power: { idleW: 4.8, activeW: 4.8 },
    noise: { idleDb: 23, activeDb: 25 },
    price: null,
    note: 'Modelo antiguo: no hay precio de tienda comprobado.',
    sources: [IRONWOLF],
  },
  {
    id: 'ironwolf-4tb',
    name: 'Seagate IronWolf 4 TB (ST4000VN006)',
    kind: 'storage',
    form: '3.5',
    gb: 4000,
    power: { idleW: 3.96, activeW: 4.8 },
    noise: { idleDb: 23, activeDb: 27 },
    price: { eur: 219.95, where: 'PcComponentes', url: 'https://www.pccomponentes.com/disco-duro-seagate-ironwolf-nas-4tb-disco-interno-hdd-3-5-sata-3' },
    sources: [IRONWOLF],
  },
  {
    id: 'bx500-1tb',
    name: 'Crucial BX500 1 TB SATA 2,5″',
    kind: 'storage',
    form: '2.5',
    gb: 1000,
    price: amazon(159.99, 'B0CCN9NHTC'),
    note: 'Sin consumo verificado: no suma vatios.',
    sources: [{ label: 'Amazon.es — Crucial BX500 1 TB', url: 'https://www.amazon.es/dp/B0CCN9NHTC', covers: 'Capacidad y formato' }],
  },
  {
    id: 'sodimm-8',
    name: 'SO-DIMM DDR4 8 GB (Crucial CT8G4SFRA32A)',
    kind: 'ram',
    form: 'sodimm',
    gb: 8,
    price: amazon(88.0, 'B08C4Z69LN'),
    sources: [{ label: 'Amazon.es — Crucial CT8G4SFRA32A', url: 'https://www.amazon.es/dp/B08C4Z69LN', covers: 'Capacidad y formato' }],
  },
  {
    id: 'sodimm-16',
    name: 'SO-DIMM DDR4 16 GB (Crucial CT16G4SFRA32A)',
    kind: 'ram',
    form: 'sodimm',
    gb: 16,
    price: amazon(154.96, 'B08C511GQH'),
    sources: [{ label: 'Amazon.es — Crucial CT16G4SFRA32A', url: 'https://www.amazon.es/dp/B08C511GQH', covers: 'Capacidad y formato' }],
  },
  {
    id: 'dimm-8',
    name: 'DIMM DDR4 8 GB (Crucial CT8G4DFRA32A)',
    kind: 'ram',
    form: 'dimm',
    gb: 8,
    price: amazon(89.87, 'B08C4VHQV2'),
    sources: [{ label: 'Amazon.es — Crucial CT8G4DFRA32A', url: 'https://www.amazon.es/dp/B08C4VHQV2', covers: 'Capacidad y formato' }],
  },
  {
    id: 'dimm-16',
    name: 'DIMM DDR4 16 GB (Crucial CT16G4DFRA32A)',
    kind: 'ram',
    form: 'dimm',
    gb: 16,
    price: amazon(155.0, 'B08C56GZGK'),
    sources: [{ label: 'Amazon.es — Crucial CT16G4DFRA32A', url: 'https://www.amazon.es/dp/B08C56GZGK', covers: 'Capacidad y formato' }],
  },
];

export const partById = (id: string): Part | undefined => PARTS.find((p) => p.id === id);

export const DEVICES: Device[] = [
  {
    id: 'mac-mini-m6',
    name: 'Apple Mac mini (M6)',
    kind: 'minipc',
    mount: 'shelf',
    dims: { w: 127, h: 50, d: 127 },
    power: { idleW: 4, maxW: 70, idleKind: 'medido', maxKind: 'medido', note: 'Medido en pared por Apple: 4 W en reposo, 70 W máximo.' },
    noise: { idleDb: 5, loadDb: null, fanless: false, note: '5 dB(A) en reposo según Apple. Sin cifra publicada a plena carga.' },
    maxAmbientC: 35,
    price: { eur: 1069, where: 'Apple (ES)', url: 'https://www.apple.com/es/shop/buy-mac/mac-mini', note: 'Configuración base con chip M6.' },
    sources: [
      { label: 'Apple — Consumo y potencia térmica del Mac mini', url: 'https://support.apple.com/103253', covers: 'Consumo en reposo y máximo' },
      { label: 'Apple — Especificaciones del Mac mini', url: 'https://www.apple.com/lae/mac-mini/specs/', covers: 'Medidas 127 × 127 × 50 mm, ruido en reposo, temperatura de operación 10–35 °C' },
    ],
  },
  {
    id: 'dell-3050-micro',
    name: 'Dell OptiPlex 3050 Micro',
    kind: 'minipc',
    mount: 'shelf',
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
    price: amazon(199.9, 'B0H666DTNN', 'Reacondicionado de un vendedor: i5-7500T, 8 GB, SSD de 256 GB.'),
    bays: { ram: { slots: 2, form: 'sodimm', maxGb: 32 }, storage: [{ form: '2.5', slots: 1 }], partsAddPower: false },
    defaultParts: [{ partId: 'sodimm-8', included: true }],
    sources: [
      { label: 'Dell — Datasheet OptiPlex 3050', url: 'https://cdn.shopify.com/s/files/1/0103/2368/9529/files/Dell_Optiplex-3050_Datasheet.pdf', covers: 'Medidas 182 × 36 × 178 mm, adaptador de 65 W, 2 SO-DIMM (máx. 32 GB), una bahía de 2,5″' },
      { label: 'ServeTheHome — Dell OptiPlex 3050 Micro (Project TinyMiniMicro)', url: 'https://www.servethehome.com/dell-optiplex-3050-micro-project-tinyminimicro-guide-review/3/', covers: 'Consumo en reposo medido: 11–14 W' },
    ],
  },
  {
    id: 'tl-sg105s',
    name: 'TP-Link TL-SG105S',
    kind: 'switch',
    mount: 'shelf',
    dims: { w: 100, h: 25, d: 98 },
    power: { idleW: 3.1, maxW: 3.1, idleKind: 'ficha', maxKind: 'ficha', note: 'La ficha solo da el máximo (3,1 W, revisión v5.0). Se usa ese valor siempre.' },
    noise: { idleDb: 0, loadDb: 0, fanless: true, note: 'Sin ventilador.' },
    maxAmbientC: 40,
    price: { eur: 19.99, where: 'PcComponentes', url: 'https://www.pccomponentes.com/tp-link-tl-sg105s-switch-5-puertos-gigabit-10-100-1000-mbps-metalico' },
    sources: [{ label: 'TP-Link — TL-SG105S', url: 'https://www.tp-link.com/en/products/details/TL-SG105S.html', covers: 'Medidas 100 × 98 × 25 mm, sin ventilador, consumo máximo, operación 0–40 °C' }],
  },
  {
    id: 'rpi-3b-plus',
    name: 'Raspberry Pi 3 B+',
    kind: 'sbc',
    mount: 'shelf',
    dims: { w: 85, h: 20, d: 56 },
    dimsNote: 'Placa de 85 × 56 mm. La altura dibujada (20 mm) es aproximada.',
    power: { idleW: 1.9, maxW: 5.1, idleKind: 'medido', maxKind: 'medido', note: 'Medido: 1,9 W en reposo, 5,1 W con las cuatro CPU al 100 %.' },
    noise: { idleDb: 0, loadDb: 0, fanless: true, note: 'Sin ventilador (placa sola).' },
    maxAmbientC: null,
    price: amazon(57.0, 'B07BFH96M3'),
    sources: [PIDRAMBLE, RPI_THERMAL],
  },
  {
    id: 'rpi-3b-plus-caja',
    name: 'Raspberry Pi 3 B+ en caja GeeekPi',
    kind: 'sbc',
    mount: 'shelf',
    dims: { w: 62, h: 30, d: 92 },
    dimsNote: 'Medidas de la caja aproximadas: el fabricante no las publica. Va con el lado corto hacia delante.',
    power: { idleW: 1.9, maxW: 5.1, idleKind: 'medido', maxKind: 'medido', note: 'Medido en la placa: 1,9 W en reposo, 5,1 W al 100 %. El ventilador de la caja no está incluido.' },
    noise: { idleDb: null, loadDb: null, fanless: false, note: 'La caja lleva un ventilador de 30 mm sin cifra de ruido publicada.' },
    maxAmbientC: null,
    price: { eur: 67.99, where: 'Amazon.es', url: 'https://www.amazon.es/dp/B07BBFRLNJ', note: 'Placa (57,00 €) más caja con ventilador (10,99 €).' },
    sources: [PIDRAMBLE, RPI_THERMAL, { label: 'Amazon.es — GeeekPi, caja para Pi 3 B+ con ventilador', url: 'https://www.amazon.es/dp/B07BBFRLNJ', covers: 'Caja de ABS con ventilador de 30 mm' }],
  },
  {
    id: 'rpi-4b',
    name: 'Raspberry Pi 4 B (4 GB)',
    kind: 'sbc',
    mount: 'shelf',
    dims: { w: 85, h: 20, d: 56 },
    dimsNote: 'Placa de 85 × 56 mm. La altura dibujada (20 mm) es aproximada.',
    power: { idleW: 2.7, maxW: 6.4, idleKind: 'medido', maxKind: 'medido', note: 'Medido: 2,7 W en reposo, 6,4 W con las cuatro CPU al 100 %.' },
    noise: { idleDb: 0, loadDb: 0, fanless: true, note: 'Sin ventilador (placa sola).' },
    maxAmbientC: null,
    price: { eur: 124.8, where: 'Kubii', url: 'https://www.kubii.com/es/las-tarjetas-raspberry-pi/2772-raspberry-pi-4-modelo-b-4gb-3272496309333.html' },
    sources: [PIDRAMBLE, RPI_THERMAL],
  },
  {
    id: 'intenso-1tb',
    name: 'Disco externo Intenso 1 TB (2,5″, USB)',
    kind: 'usb',
    mount: 'shelf',
    dims: { w: 78, h: 13, d: 127 },
    dimsNote: 'Medidas del Intenso Memory Case de 1 TB; otros modelos de la marca varían unos milímetros.',
    power: { idleW: 0, maxW: 0, idleKind: 'parcial', maxKind: 'parcial', note: 'Se alimenta por USB y no tiene consumo verificado: no suma vatios.' },
    noise: { idleDb: null, loadDb: null, fanless: false, note: 'Disco mecánico sin cifra de ruido publicada.' },
    maxAmbientC: null,
    busPowered: true,
    price: null,
    sources: [{ label: 'Amazon.es — Intenso Memory Case 1 TB (6021560)', url: 'https://www.amazon.es/dp/B005S452WY', covers: 'Medidas 127 × 78 × 13 mm' }],
  },
  {
    id: 'vemont-hub-4',
    name: 'Hub USB 3.0 VEMONT de 4 puertos, alimentado',
    kind: 'usb',
    mount: 'shelf',
    dims: { w: 43, h: 20, d: 100 },
    power: { idleW: 0, maxW: 0, idleKind: 'parcial', maxKind: 'parcial', note: 'Sin consumo verificado: no suma vatios. Su adaptador es de 5 V / 3 A, así que como mucho son 15 W, incluido lo que alimenta por USB.' },
    noise: { idleDb: 0, loadDb: 0, fanless: true, note: 'Sin ventilador.' },
    maxAmbientC: null,
    price: amazon(23.99, 'B0BCPB7HQX'),
    sources: [{ label: 'Amazon.es — VEMONT, hub USB 3.0 de 4 puertos con alimentación', url: 'https://www.amazon.es/dp/B0BCPB7HQX', covers: 'Medidas 100 × 43 × 20 mm, adaptador de 5 V / 3 A' }],
  },
  {
    id: 'nas-n2',
    name: 'NAS Jonsbo N2 (Ryzen 5 3600)',
    kind: 'nas',
    mount: 'floor',
    dims: { w: 222.5, h: 222.5, d: 224 },
    power: {
      idleW: 0,
      maxW: 0,
      idleKind: 'parcial',
      maxKind: 'parcial',
      note: 'Solo cuentan los discos. Placa, CPU, gráfica y fuente no tienen consumo verificado: mide el NAS con un enchufe medidor y escribe el valor.',
    },
    noise: { idleDb: null, loadDb: null, fanless: false, partsOnly: true, note: 'Solo suenan los discos con cifra publicada. Los ventiladores de la caja y de la CPU no están incluidos.' },
    maxAmbientC: null,
    price: { eur: 479, where: 'Coste real del montaje, sin discos', note: 'No es un precio de hoy: es lo que costó montarlo. La caja sola está a 166,08 € en Amazon.es.' },
    bays: {
      ram: { slots: 2, form: 'dimm', maxGb: 64 },
      storage: [
        { form: '3.5', slots: 5 },
        { form: '2.5', slots: 1 },
      ],
      sataFree: 3,
      sataNote: 'La placa tiene 4 SATA y uno lo ocupa el SSD de arranque: a partir del cuarto disco hace falta una tarjeta SATA.',
      partsAddPower: true,
    },
    defaultParts: [
      { partId: 'dimm-8', included: true },
      { partId: 'dimm-8', included: true },
      { partId: 'ironwolf-3tb', included: false },
      { partId: 'ironwolf-3tb', included: false },
      { partId: 'ironwolf-3tb', included: false },
    ],
    sources: [
      { label: 'Caseking — Jonsbo N2', url: 'https://www.caseking.de/en/jonsbo-n2-mini-itx-nas-case-black/GEJB-119.html', covers: 'Medidas 222,5 × 222,5 × 224 mm (ancho × alto × fondo), 5 bahías de 3,5″ y una de 2,5″' },
      { label: 'ASRock — B550M-ITX/ac', url: 'https://www.asrock.com/MB/AMD/B550M-ITXac/index.us.asp', covers: '2 ranuras DIMM DDR4 (máx. 64 GB), 4 puertos SATA' },
      { label: 'Amazon.es — Jonsbo N2', url: 'https://www.amazon.es/dp/B0CB6GCM96', covers: 'Precio de la caja sola' },
    ],
  },
];

export const deviceById = (id: string): Device | undefined => DEVICES.find((d) => d.id === id);

/** Bandeja de 1U sobre la que van los equipos. */
export const SHELF = {
  name: 'Bandeja ventilada 1U de 10″ (GeeekPi, fondo 200 mm)',
  price: amazon(23.9, 'B0D5MBS32T'),
  source: { label: 'Amazon.es — GeeekPi, bandeja 1U de 10″', url: 'https://www.amazon.es/dp/B0D5MBS32T', covers: 'Precio. El ancho útil se toma del hueco entre raíles del rack.' } satisfies Source,
};

/** Ventilador de rack usado por el simulador. */
export const RACK_FAN = {
  name: 'Noctua NF-A12x25 PWM',
  maxRpm: 2000,
  minRpm: 460, // al 20 % de PWM
  minPwm: 20,
  maxFlowM3h: 102.1,
  maxNoiseDb: 22.6,
  maxPowerW: 1.68,
  price: amazon(32.9, 'B07C5VG64V'),
  source: {
    label: 'Noctua — NF-A12x25 PWM, especificaciones',
    url: 'https://www.noctua.at/en/products/nf-a12x25-pwm/specifications',
    covers: '2000 rpm (460 rpm al 20 % PWM), 102,1 m³/h, 22,6 dB(A), 1,68 W máx.',
  } satisfies Source,
};
