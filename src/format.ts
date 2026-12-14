import type { Price } from './data/types';

export const nf = (x: number, digits = 1) => x.toLocaleString('es-ES', { minimumFractionDigits: digits, maximumFractionDigits: digits });

// 'de-DE' da el mismo formato que el español pero agrupa también los miles de cuatro cifras (1.600,00).
export const eur = (x: number) => `${x.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €`;

export const priceText = (p: Price | null) => (p ? eur(p.eur) : 'sin precio');

export const KIND_LABEL: Record<string, string> = {
  medido: 'medido',
  ficha: 'máx. de ficha',
  cota: 'cota superior',
  parcial: 'dato parcial',
  tuyo: 'tu medición',
};

export const DEVICE_KIND: Record<string, string> = { minipc: 'Mini PC', switch: 'Switch', sbc: 'Placa (SBC)', nas: 'NAS', usb: 'Accesorio USB', kvm: 'KVM por IP' };

/** "2026-12-08" → "08/12/2026". */
export const dmy = (iso: string) => iso.split('-').reverse().join('/');

export const capacity = (gb: number) => (gb >= 1000 ? `${nf(gb / 1000, gb % 1000 ? 1 : 0)} TB` : `${gb} GB`);
