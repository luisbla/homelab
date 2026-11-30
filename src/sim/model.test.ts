import { describe, expect, it } from 'vitest';
import { DEVICES, deviceById } from '../data/catalog';
import { rackById } from '../data/racks';
import { autoPwmFor, conductance, devicePower, fanAt, kwhPerYear, simulate, sumDb, unitsFor, type SimInput } from './model';

const dev = (id: string) => deviceById(id)!;
const base = (over: Partial<SimInput> = {}): SimInput => ({
  rack: rackById('rackmate-tl1'),
  placed: [
    { uid: 'a', device: dev('mac-mini-m4'), overrideW: null },
    { uid: 'b', device: dev('tl-sg105s'), overrideW: null },
  ],
  on: true,
  load: 0,
  ambientC: 22,
  fanCount: 0,
  fanMode: 'manual',
  fanPwm: 100,
  ...over,
});

describe('catálogo', () => {
  it('todo equipo tiene al menos una fuente con URL https', () => {
    for (const d of DEVICES) {
      expect(d.sources.length).toBeGreaterThan(0);
      for (const s of d.sources) expect(s.url).toMatch(/^https:\/\//);
    }
  });
  it('unidades de rack', () => {
    expect(unitsFor(dev('tl-sg105s'))).toBe(1);
    expect(unitsFor(dev('mac-mini-m4'))).toBe(2); // 50 mm > 44,45 mm
    expect(unitsFor(dev('nas-n2-3x-ironwolf'))).toBe(6); // 222,5 mm > 5U = 222,25 mm
  });
});

describe('consumo', () => {
  it('interpola entre reposo y máximo', () => {
    const m = dev('mac-mini-m4');
    expect(devicePower(m, 0, true, null).w).toBe(4);
    expect(devicePower(m, 1, true, null).w).toBe(65);
    expect(devicePower(m, 0.5, true, null).w).toBeCloseTo(34.5);
    expect(devicePower(m, 1, false, null).w).toBe(0);
  });
  it('la medición del usuario manda', () => {
    expect(devicePower(dev('nas-n2-3x-ironwolf'), 1, true, 48)).toEqual({ w: 48, kind: 'tuyo' });
  });
  it('marca la cota del adaptador del Dell solo con carga', () => {
    expect(devicePower(dev('dell-3050-micro'), 0, true, null).kind).toBe('medido');
    expect(devicePower(dev('dell-3050-micro'), 0.5, true, null).kind).toBe('cota');
  });
  it('kWh al año', () => {
    expect(kwhPerYear(100, 24)).toBeCloseTo(876);
    expect(kwhPerYear(100, 6)).toBeCloseTo(219);
  });
});

describe('ruido', () => {
  it('dos fuentes iguales suman 3 dB', () => {
    expect(sumDb([30, 30])).toBeCloseTo(33.01, 2);
    expect(sumDb([])).toBe(0);
  });
  it('ventilador al 100 % da la cifra de ficha', () => {
    const f = fanAt(100, 1);
    expect(f.rpm).toBe(2000);
    expect(f.flowM3h).toBeCloseTo(102.1);
    expect(f.noiseDb).toBeCloseTo(22.6);
    expect(f.powerW).toBeCloseTo(1.68);
    expect(fanAt(20, 1).rpm).toBe(460);
  });
});

describe('térmica', () => {
  it('sin consumo, todo está a temperatura ambiente', () => {
    const r = simulate(base({ on: false }));
    expect(r.exhaustC).toBe(22);
    expect(r.totalW).toBe(0);
  });
  it('balance de energía: ΔT = P / G', () => {
    const r = simulate(base());
    expect(r.totalW).toBeCloseTo(7.1);
    expect(r.exhaustC).toBeCloseTo(22 + 7.1 / conductance(10, 0));
  });
  it('lo de arriba respira aire más caliente', () => {
    const r = simulate(base({ load: 1 }));
    expect(r.devices[0].inletC).toBe(22);
    expect(r.devices[1].inletC).toBeGreaterThan(22);
  });
  it('más ventilación baja la temperatura', () => {
    const sin = simulate(base({ load: 1 }));
    const con = simulate(base({ load: 1, fanCount: 2 }));
    expect(con.exhaustC).toBeLessThan(sin.exhaustC);
  });
  it('el modo automático converge a su propia curva', () => {
    const r = simulate(base({ load: 1, ambientC: 30, fanCount: 1, fanMode: 'auto' }));
    expect(autoPwmFor(r.exhaustC)).toBeCloseTo(r.fan.pwm, 1);
  });
  it('avisa cuando el aire supera el límite del fabricante', () => {
    const r = simulate(base({ ambientC: 41 }));
    expect(r.devices[0].thermal).toBe('fuera'); // Mac mini: 35 °C
  });
  it('encaje: el N2 entra a presión en 222 mm y no pasa en 212 mm', () => {
    const nas = [{ uid: 'n', device: dev('nas-n2-3x-ironwolf'), overrideW: null }];
    expect(simulate(base({ placed: nas, rack: rackById('rackmate-t2') })).devices[0].widthFit).toBe('no');
    const r = simulate(base({ placed: nas }));
    expect(r.devices[0].widthFit).toBe('presion');
    expect(r.devices[0].overhangMm).toBe(0); // 224 mm de fondo en un rack de 272
    expect(r.totalIsPartial).toBe(true);
  });
});
