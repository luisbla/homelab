import type { Rack, Source } from './types';

const CFG: Source = {
  label: 'ComputingForGeeks — Best 10-inch racks (datos del wiki de DeskPi)',
  url: 'https://computingforgeeks.com/best-10-inch-rack/',
  covers: 'Unidades, medidas exteriores y ancho entre raíles',
};
const amazon = (eur: number, asin: string) => ({ eur, where: 'Amazon.es', url: `https://www.amazon.es/dp/${asin}` });

export const RACKS: Rack[] = [
  {
    id: 'tecmojo-9u',
    name: 'Tecmojo 9U 10″ (fondo 200 mm)',
    u: 9,
    // El fabricante solo publica el fondo. El ancho exterior dibujado es aproximado.
    ext: { w: 281, d: 200, h: 450 },
    innerW: 222,
    note: 'Tecmojo no publica ficha de este rack. El fondo (200 mm) sale del listado de venta; los 222 mm entre raíles los aporta su propietario (igual que un DeskPi; un Jonsbo N2 de 222,5 mm entra a presión). El ancho exterior del dibujo es aproximado.',
    price: amazon(115.9, 'B0GDNP6WX6'),
    sources: [{ label: 'Medida del propietario, no publicada por el fabricante', covers: '222 mm entre raíles; fondo de 200 mm según el listado de venta' }],
  },
  { id: 'rackmate-t0', name: 'DeskPi RackMate T0 · 4U', u: 4, ext: { w: 281, d: 200, h: 274 }, innerW: 222, price: amazon(99.99, 'B0DPGZPTPP'), sources: [CFG] },
  { id: 'rackmate-t1', name: 'DeskPi RackMate T1 · 8U', u: 8, ext: { w: 281, d: 200, h: 451 }, innerW: null, price: amazon(129.99, 'B0CS6MHCY8'), sources: [CFG] },
  { id: 'rackmate-t1-plus', name: 'DeskPi RackMate T1 Plus · 8U', u: 8, ext: { w: 281, d: 260, h: 418 }, innerW: 212, price: amazon(159.99, 'B0FWJWDM5L'), sources: [CFG] },
  { id: 'rackmate-tl1', name: 'DeskPi RackMate TL1 · 10U', u: 10, ext: { w: 272, d: 272, h: 465 }, innerW: 222, price: null, sources: [CFG] },
  { id: 'rackmate-t2', name: 'DeskPi RackMate T2 · 12U', u: 12, ext: { w: 281, d: 260, h: 596 }, innerW: 212, price: amazon(169.99, 'B0DT2XM22G'), sources: [CFG] },
];

export const rackById = (id: string): Rack => RACKS.find((r) => r.id === id) ?? RACKS[0];
