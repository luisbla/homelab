/** Cómo se obtuvo una cifra de consumo. */
export type PowerKind =
  | 'medido' // medición en pared publicada por el fabricante o por un tercero identificado
  | 'ficha' // valor máximo de la ficha técnica
  | 'cota' // límite superior (p. ej. potencia del adaptador), no una medición
  | 'parcial'; // solo una parte del equipo tiene dato verificado

export interface Source {
  label: string;
  /** Sin URL = dato aportado por el propietario, no publicado por el fabricante. */
  url?: string;
  /** Qué datos salen de esta fuente. */
  covers: string;
}

/** Precio visto en tienda el día PRICE_DATE, o el día `seen` si se miró en otra fecha. */
export interface Price {
  eur: number;
  where: string;
  url?: string;
  note?: string;
  /** AAAA-MM-DD. */
  seen?: string;
}

export type DeviceKind = 'minipc' | 'switch' | 'sbc' | 'nas' | 'usb' | 'kvm';
export type PartForm = 'sodimm' | 'dimm' | '3.5' | '2.5';

export interface Part {
  id: string;
  name: string;
  kind: 'ram' | 'storage';
  form: PartForm;
  /** GB de memoria o de almacenamiento. */
  gb: number;
  /** Solo para discos con consumo publicado. */
  power?: { idleW: number; activeW: number };
  noise?: { idleDb: number; activeDb: number };
  price: Price | null;
  note?: string;
  sources: Source[];
}

export interface Bays {
  ram?: { slots: number; form: 'sodimm' | 'dimm'; maxGb: number };
  storage: { form: '3.5' | '2.5'; slots: number }[];
  /** Puertos SATA libres para discos de datos. */
  sataFree?: number;
  sataNote?: string;
  /** false cuando el consumo medido del equipo ya incluye sus componentes. */
  partsAddPower: boolean;
}

export interface Device {
  id: string;
  name: string;
  kind: DeviceKind;
  /** shelf = va sobre una bandeja; floor = apoya en la base del rack. */
  mount: 'shelf' | 'floor';
  /** Medidas en mm tal como va montado (ancho × alto × fondo). */
  dims: { w: number; h: number; d: number };
  dimsNote?: string;
  power: { idleW: number; maxW: number; idleKind: PowerKind; maxKind: PowerKind; note: string };
  /** dB(A) publicados. null = sin dato verificado. partsOnly = solo suenan los componentes con cifra. */
  noise: { idleDb: number | null; loadDb: number | null; fanless: boolean; partsOnly?: boolean; note: string };
  /** Temperatura ambiente máxima de operación publicada (°C). */
  maxAmbientC: number | null;
  /** true = se alimenta por USB de otro equipo: no ocupa enchufe en la regleta. */
  busPowered?: boolean;
  /** Solo switches: bocas RJ45 y acabado de la carcasa. */
  ports?: number;
  finish?: 'dark' | 'silver';
  price: Price | null;
  bays?: Bays;
  /** Componentes con los que llega; van incluidos en el precio del equipo salvo que se indique. */
  defaultParts?: { partId: string; included: boolean }[];
  sources: Source[];
}

export interface Rack {
  id: string;
  name: string;
  u: number;
  /** Medidas exteriores en mm (ancho × fondo × alto). */
  ext: { w: number; d: number; h: number };
  /** Ancho libre entre raíles en mm. null = no publicado en la fuente consultada. */
  innerW: number | null;
  note?: string;
  price: Price | null;
  sources: Source[];
}
