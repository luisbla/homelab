import { describe, expect, it } from 'vitest';
import { DEVICES, PARTS, deviceById, partById } from '../data/catalog';
import { CHALLENGES, score } from '../data/challenges';
import { RACKS, rackById } from '../data/racks';
import { SCENARIOS } from '../data/scenarios';
import {
  autoPwmFor,
  conductance,
  devicePower,
  fanAt,
  kwhPerYear,
  shelfUnits,
  simulate,
  sumDb,
  unitsForMm,
  type PlacedInput,
  type SimInput,
  type SlotInput,
} from './model';

const dev = (id: string) => deviceById(id)!;
let n = 0;
const put = (id: string, over: Partial<PlacedInput> = {}): PlacedInput => ({
  uid: `p${n++}`,
  device: dev(id),
  overrideW: null,
  plugged: true,
  parts: (dev(id).defaultParts ?? []).map((p) => ({ part: partById(p.partId)!, included: p.included })),
  ...over,
});
const shelf = (...items: PlacedInput[]): SlotInput => ({ uid: `s${n++}`, kind: 'shelf', items });
const floor = (item: PlacedInput): SlotInput => ({ uid: `s${n++}`, kind: 'floor', item });
const base = (over: Partial<SimInput> = {}): SimInput => ({
  rack: rackById('rackmate-tl1'),
  slots: [shelf(put('mac-mini-m6')), shelf(put('tl-sg105s'))],
  on: true,
  load: 0,
  ambientC: 22,
  fanCount: 0,
  fanMode: 'manual',
  fanPwm: 100,
  ...over,
});

describe('catálogo', () => {
  it('todo equipo y componente tiene fuente; las URL son https', () => {
    for (const x of [...DEVICES, ...PARTS]) {
      expect(x.sources.length).toBeGreaterThan(0);
      for (const s of x.sources) if (s.url) expect(s.url).toMatch(/^https:\/\//);
    }
  });
  it('los componentes por defecto existen y caben en sus ranuras', () => {
    for (const d of DEVICES)
      for (const p of d.defaultParts ?? []) {
        const part = partById(p.partId);
        expect(part).toBeDefined();
        expect(part!.kind === 'ram' ? d.bays?.ram?.form === part!.form : d.bays?.storage.some((b) => b.form === part!.form)).toBe(true);
      }
  });
  it('unidades de rack', () => {
    expect(unitsForMm(222.5)).toBe(5); // 0,25 mm sobre 5U: se da por bueno
    expect(unitsForMm(224)).toBe(6);
    expect(shelfUnits([])).toBe(1);
    expect(shelfUnits([dev('dell-3050-micro')])).toBe(1);
    expect(shelfUnits([dev('mac-mini-m6'), dev('rpi-3b-plus')])).toBe(2);
  });
});

describe('consumo', () => {
  it('interpola entre reposo y máximo', () => {
    expect(devicePower(put('mac-mini-m6'), 0, true).w).toBe(4);
    expect(devicePower(put('mac-mini-m6'), 1, true).w).toBe(70);
    expect(devicePower(put('mac-mini-m6'), 0.5, true).w).toBeCloseTo(37);
  });
  it('apagado o sin enchufar no consume', () => {
    expect(devicePower(put('mac-mini-m6'), 1, false).w).toBe(0);
    expect(devicePower(put('mac-mini-m6', { plugged: false }), 1, true).w).toBe(0);
  });
  it('el NAS suma solo sus discos, y la medición del usuario manda', () => {
    expect(devicePower(put('nas-n2'), 0, true)).toEqual({ w: 3 * 4.8, kind: 'parcial' });
    expect(devicePower(put('nas-n2', { overrideW: 48 }), 1, true)).toEqual({ w: 48, kind: 'tuyo' });
  });
  it('en el Dell los componentes no suman: la medición ya los incluye', () => {
    expect(devicePower(put('dell-3050-micro'), 0, true).w).toBe(12.5);
    expect(devicePower(put('dell-3050-micro'), 0.5, true).kind).toBe('cota');
  });
  it('kWh al año', () => {
    expect(kwhPerYear(100, 24)).toBeCloseTo(876);
    expect(kwhPerYear(100, 6)).toBeCloseTo(219);
  });
});

describe('ruido y ventiladores', () => {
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
  it('el NAS suena lo que suenan sus tres discos', () => {
    const r = simulate(base({ slots: [floor(put('nas-n2'))] }));
    expect(r.noiseDb).toBeCloseTo(23 + 10 * Math.log10(3), 1);
    expect(r.noiseMissing).toEqual([]);
  });
});

describe('térmica', () => {
  it('balance de energía: ΔT = P / G', () => {
    const r = simulate(base());
    expect(r.totalW).toBeCloseTo(7.1);
    expect(r.exhaustC).toBeCloseTo(22 + 7.1 / conductance(10, 0));
  });
  it('lo de arriba respira aire más caliente; lo que comparte bandeja, el mismo', () => {
    const r = simulate(base({ load: 1, slots: [shelf(put('mac-mini-m6'), put('rpi-3b-plus')), shelf(put('tl-sg105s'))] }));
    expect(r.slots[0].devices[0].inletC).toBe(22);
    expect(r.slots[0].devices[1].inletC).toBe(22);
    expect(r.slots[1].inletC).toBeGreaterThan(22);
  });
  it('más ventilación baja la temperatura y el automático converge', () => {
    expect(simulate(base({ load: 1, fanCount: 2 })).exhaustC).toBeLessThan(simulate(base({ load: 1 })).exhaustC);
    const r = simulate(base({ load: 1, ambientC: 30, fanCount: 1, fanMode: 'auto' }));
    expect(autoPwmFor(r.exhaustC)).toBeCloseTo(r.fan.pwm, 1);
  });
  it('avisa cuando el aire supera el límite del fabricante', () => {
    const r = simulate(base({ ambientC: 41 }));
    expect(r.devices[0].thermal).toBe('fuera'); // Mac mini: 35 °C
    expect(r.warnings.some((w) => w.level === 'bad')).toBe(true);
  });
});

describe('montaje', () => {
  it('Mac mini y Pi comparten bandeja; Dell y switch no caben juntos', () => {
    const ok = simulate(base({ rack: rackById('tecmojo-9u'), slots: [shelf(put('mac-mini-m6'), put('rpi-3b-plus'))] }));
    expect(ok.slots[0].widthMm).toBe(127 + 85 + 5);
    expect(ok.slots[0].fit).toBe('ok');
    expect(ok.slots[0].devices[0].xMm).toBeLessThan(ok.slots[0].devices[1].xMm);
    const no = simulate(base({ rack: rackById('tecmojo-9u'), slots: [shelf(put('dell-3050-micro'), put('tl-sg105s'))] }));
    expect(no.slots[0].fit).toBe('no');
  });
  it('el N2 entra a presión en 222 mm y no pasa en 212 mm', () => {
    expect(simulate(base({ slots: [floor(put('nas-n2'))], rack: rackById('rackmate-t2') })).slots[0].fit).toBe('no');
    const r = simulate(base({ slots: [floor(put('nas-n2'))], rack: rackById('tecmojo-9u') }));
    expect(r.slots[0].fit).toBe('presion');
    expect(r.slots[0].u).toBe(5);
    expect(r.devices[0].overhangMm).toBe(24);
    expect(r.totalIsPartial).toBe(true);
  });
  it('el rack de ejemplo: NAS en 1–5U, Dell en la 6, la 7 vacía, tres cosas en la 8 y el switch en la 9', () => {
    const r = simulate(
      base({
        rack: rackById('tecmojo-9u'),
        slots: [floor(put('nas-n2')), shelf(put('dell-3050-micro')), { uid: 'g', kind: 'gap' }, shelf(put('rpi-3b-plus-caja'), put('intenso-1tb', { plugged: false }), put('vemont-hub-4')), shelf(put('tl-sg105s'))],
      }),
    );
    expect(r.slots.map((s) => [s.uStart + 1, s.u])).toEqual([[1, 5], [6, 1], [7, 1], [8, 1], [9, 1]]);
    expect(r.usedU).toBe(9);
    expect(r.slots[3].widthMm).toBe(62 + 78 + 43 + 10);
    expect(r.slots[3].fit).toBe('ok');
    expect(r.outletsUsed).toBe(5); // el disco va por USB, no ocupa enchufe
    expect(r.devices.find((d) => d.device.id === 'intenso-1tb')!.live).toBe(true);
    expect(r.warnings.some((w) => /no está enchufado/.test(w.text))).toBe(false);
  });
  it('cada opción del homelab cabe en el Tecmojo 9U y no deja nada fuera de ancho', () => {
    for (const sc of SCENARIOS) {
      const slots: SlotInput[] = sc.slots.map((s) => ('floor' in s ? floor(put(s.floor)) : 'gap' in s ? { uid: `g${n++}`, kind: 'gap' } : shelf(...s.shelf.map((id) => put(id)))));
      const r = simulate(base({ rack: rackById('tecmojo-9u'), slots }));
      expect(r.usedU, sc.id).toBeLessThanOrEqual(9);
      expect(r.slots.every((x) => x.fit !== 'no'), sc.id).toBe(true);
      for (const id of sc.adds) expect(deviceById(id), `${sc.id}: ${id}`).toBeDefined();
    }
  });
  it('switch de 5 bocas y Comet caben juntos en una bandeja; el de 8 y el Comet no', () => {
    const rack = rackById('tecmojo-9u');
    expect(simulate(base({ rack, slots: [shelf(put('tl-sg105e'), put('gl-comet-poe'))] })).slots[0].fit).toBe('ok');
    expect(simulate(base({ rack, slots: [shelf(put('tl-sg608e'), put('gl-comet-poe'))] })).slots[0].fit).toBe('no');
  });
  it('el Mac mini ocupa 2U: no entra en la U7 libre del rack real', () => {
    expect(shelfUnits([dev('mac-mini-m4')])).toBe(2);
  });
  it('un equipo sin enchufar avisa y no cuenta como encendido', () => {
    const r = simulate(base({ slots: [shelf(put('tl-sg105s', { plugged: false }))] }));
    expect(r.devices[0].live).toBe(false);
    expect(r.outletsUsed).toBe(0);
    expect(r.warnings[0].text).toMatch(/no está enchufado/);
  });
  it('más de tres discos en el NAS pide tarjeta SATA', () => {
    const p = put('nas-n2');
    p.parts.push({ part: partById('ironwolf-4tb')!, included: false });
    expect(simulate(base({ slots: [floor(p)] })).warnings.some((w) => /SATA/.test(w.text))).toBe(true);
  });
});

describe('coste y retos', () => {
  it('suma rack, bandejas, equipos y componentes no incluidos', () => {
    const r = simulate(base({ rack: rackById('rackmate-t0'), slots: [shelf(put('rpi-3b-plus'))] }));
    expect(r.cost.eur).toBeCloseTo(99.99 + 23.9 + 57);
    expect(r.cost.missing).toEqual([]);
  });
  it('lo que no tiene precio se lista aparte', () => {
    const r = simulate(base({ rack: rackById('tecmojo-9u'), slots: [floor(put('nas-n2'))] }));
    expect(r.cost.eur).toBeCloseTo(115.9 + 479);
    expect(r.cost.missing).toEqual(['Seagate IronWolf 3 TB (ST3000VN007)']);
  });
  it('todo rack con precio lo trae en euros', () => {
    for (const r of RACKS) if (r.price) expect(r.price.eur).toBeGreaterThan(0);
  });
  it('cada reto se puede aprobar con el catálogo actual', () => {
    const ctx = (i: SimInput) => ({ r: simulate(i), on: i.on, load: i.load, ambientC: i.ambientC, rackU: i.rack.u });
    const t0 = rackById('rackmate-t0');
    const by = (id: string) => CHALLENGES.find((c) => c.id === id)!;
    expect(score(by('minimo'), ctx(base({ rack: t0, load: 1, slots: [shelf(put('rpi-3b-plus'))] }))).stars).toBe(3);
    expect(score(by('dormitorio'), ctx(base({ rack: t0, slots: [shelf(put('rpi-3b-plus'), put('tl-sg105s'))] }))).stars).toBe(3);
    expect(score(by('cuatro-u'), ctx(base({ rack: t0, load: 1, fanCount: 1, slots: [shelf(put('dell-3050-micro')), shelf(put('rpi-3b-plus'), put('tl-sg105s'))] }))).stars).toBeGreaterThanOrEqual(2);
    expect(score(by('verano'), ctx(base({ rack: t0, ambientC: 35, load: 0.6, slots: [shelf(put('tl-sg105s')), shelf(put('dell-3050-micro'))] }))).stars).toBeGreaterThanOrEqual(1);
    const nas = put('nas-n2');
    nas.parts = [...nas.parts.filter((p) => p.part.kind === 'ram'), ...[0, 1, 2].map(() => ({ part: partById('ironwolf-4tb')!, included: false }))];
    expect(score(by('nas-vecinos'), ctx(base({ rack: rackById('tecmojo-9u'), slots: [floor(nas), shelf(put('dell-3050-micro')), shelf(put('tl-sg105s'))] }))).stars).toBe(3);
  });
});
