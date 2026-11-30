export const nf = (x: number, digits = 1) => x.toLocaleString('es-ES', { minimumFractionDigits: digits, maximumFractionDigits: digits });

export const KIND_LABEL: Record<string, string> = {
  medido: 'medido',
  ficha: 'máx. de ficha',
  cota: 'cota superior',
  parcial: 'dato parcial',
  tuyo: 'tu medición',
};
