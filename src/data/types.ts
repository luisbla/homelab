/** Cómo se obtuvo una cifra de consumo. */
export type PowerKind =
  | 'medido' // medición en pared publicada por el fabricante o por un tercero identificado
  | 'ficha' // valor máximo de la ficha técnica
  | 'cota' // límite superior (p. ej. potencia del adaptador), no una medición
  | 'parcial'; // solo una parte del equipo tiene dato verificado

export interface Source {
  label: string;
  /** Sin URL = medida aportada por el propietario, no publicada por el fabricante. */
  url?: string;
  /** Qué datos del equipo salen de esta fuente. */
  covers: string;
}

export type DeviceKind = 'minipc' | 'switch' | 'sbc' | 'nas';

export interface Device {
  id: string;
  name: string;
  kind: DeviceKind;
  /** Medidas en mm tal como va montado en el rack (ancho × alto × fondo). */
  dims: { w: number; h: number; d: number };
  /** true si alguna medida de la geometría 3D es aproximada (no afecta a los cálculos de encaje salvo que se indique). */
  dimsNote?: string;
  power: {
    idleW: number;
    maxW: number;
    idleKind: PowerKind;
    maxKind: PowerKind;
    note: string;
  };
  /** dB(A) publicados. null = sin dato verificado; 0 con fanless = sin partes móviles. */
  noise: { idleDb: number | null; loadDb: number | null; fanless: boolean; note: string };
  /** Temperatura ambiente máxima de operación publicada (°C). */
  maxAmbientC: number | null;
  sources: Source[];
}

export interface Rack {
  id: string;
  name: string;
  u: number;
  /** Medidas exteriores en mm (ancho × fondo × alto). */
  ext: { w: number; d: number; h: number };
  /** Ancho libre entre raíles en mm. null = el fabricante no lo publica en la fuente consultada. */
  innerW: number | null;
  /** Aviso que se enseña junto al rack cuando algún dato no es de fabricante. */
  note?: string;
  sources: Source[];
}
