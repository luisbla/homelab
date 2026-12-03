import type { Device, Part, PowerKind, Rack } from '../data/types';
import { RACK_FAN, SHELF } from '../data/catalog';

/** 1U = 1,75 pulgadas. */
export const U_MM = 44.45;

/**
 * Supuestos del modelo. NO son datos de fabricante: son parámetros de una
 * aproximación de primer orden y se enseñan tal cual en la página.
 */
export const MODEL = {
  /** Capacidad calorífica volumétrica del aire a ~20 °C, J/(m³·K). */
  rhoCp: 1206,
  /** Renovación de aire por convección natural en un rack abierto, W/K por cada U de altura. */
  naturalWPerKPerU: 1.5,
  /** Fracción del caudal libre del ventilador que de verdad atraviesa el rack. */
  fanDerate: 0.5,
  /** Ley de ventiladores para el ruido: ΔL = k · log10(rpm / rpm_máx). */
  fanNoiseK: 50,
  /** Curva automática: PWM mínimo hasta autoMinC, 100 % a partir de autoMaxC (aire de salida). */
  autoMinC: 28,
  autoMaxC: 40,
  /** Margen bajo el límite del fabricante a partir del cual se avisa, K. */
  warnMarginK: 5,
  /** Exceso de ancho o de alto que todavía entra forzando, mm. */
  pressFitMm: 1,
  /** Grosor de la chapa de la bandeja, mm. */
  shelfMm: 2,
  /** Hueco entre equipos que comparten bandeja, mm. */
  shelfGapMm: 5,
  /** Inercia térmica con la que la gráfica se acerca al régimen, s. */
  thermalTauS: 12,
};

/** Niveles de carga. Los porcentajes son un supuesto: interpolan entre reposo y máximo. */
export const LOADS = [
  { id: 'idle', label: 'Reposo', hint: 'Arrancado y sin hacer nada', v: 0 },
  { id: 'light', label: 'Ligero', hint: 'DNS, contenedores pequeños', v: 0.25 },
  { id: 'heavy', label: 'Intenso', hint: 'Transcodificar, copias, compilar', v: 0.6 },
  { id: 'stress', label: 'Al límite', hint: 'Todo al 100 %', v: 1 },
] as const;

export type FanMode = 'auto' | 'manual';

export interface PartInput {
  part: Part;
  /** true = ya va en el precio del equipo. */
  included: boolean;
}

export interface PlacedInput {
  uid: string;
  device: Device;
  /** Consumo medido por el usuario, W. Sustituye al dato de catálogo. */
  overrideW: number | null;
  plugged: boolean;
  parts: PartInput[];
}

export type SlotInput = { uid: string; kind: 'shelf'; items: PlacedInput[] } | { uid: string; kind: 'floor'; item: PlacedInput } | { uid: string; kind: 'gap' };

export interface SimInput {
  rack: Rack;
  /** De abajo arriba. */
  slots: SlotInput[];
  on: boolean;
  /** 0 = reposo, 1 = plena carga. */
  load: number;
  ambientC: number;
  fanCount: number;
  fanMode: FanMode;
  fanPwm: number;
}

export type ThermalStatus = 'ok' | 'justo' | 'fuera' | 'sin-limite';
export type ShownPowerKind = PowerKind | 'tuyo';
export type Fit = 'ok' | 'presion' | 'no' | 'desconocido';

export interface Warning {
  level: 'warn' | 'bad';
  text: string;
  uid?: string;
}

export interface DeviceResult {
  uid: string;
  device: Device;
  slotUid: string;
  /** Encendido de verdad: rack encendido y equipo enchufado. */
  live: boolean;
  plugged: boolean;
  powerW: number;
  powerKind: ShownPowerKind;
  inletC: number;
  thermal: ThermalStatus;
  noiseDb: number | null;
  overhangMm: number;
  ramGb: number;
  storageGb: number;
  /** Centro del equipo respecto al eje del rack, mm. */
  xMm: number;
  parts: PartInput[];
}

export interface SlotResult {
  uid: string;
  kind: 'shelf' | 'floor' | 'gap';
  uStart: number;
  u: number;
  widthMm: number;
  fit: Fit;
  inletC: number;
  devices: DeviceResult[];
}

export interface FanResult {
  count: number;
  pwm: number;
  rpm: number;
  flowM3h: number;
  noiseDb: number;
  powerW: number;
}

export interface SimResult {
  slots: SlotResult[];
  devices: DeviceResult[];
  usedU: number;
  totalW: number;
  totalIsPartial: boolean;
  totalHasBound: boolean;
  fan: FanResult;
  conductanceWK: number;
  exhaustC: number;
  noiseDb: number;
  noiseMissing: string[];
  warnings: Warning[];
  cost: { eur: number; missing: string[] };
  outletsUsed: number;
}

const es = (x: number, digits = 0) => x.toLocaleString('es-ES', { minimumFractionDigits: digits, maximumFractionDigits: digits });

export const clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x));

/** U necesarias para una altura, dando por bueno un exceso de pressFitMm. */
export const unitsForMm = (mm: number) => Math.max(1, Math.ceil((mm - MODEL.pressFitMm) / U_MM - 1e-9));

export const shelfUnits = (devices: Device[]) => (devices.length ? unitsForMm(Math.max(...devices.map((d) => d.dims.h)) + MODEL.shelfMm) : 1);

export const shelfWidthMm = (devices: Device[]) => devices.reduce((a, d) => a + d.dims.w, 0) + MODEL.shelfGapMm * Math.max(0, devices.length - 1);

export const slotUnits = (s: SlotInput) => (s.kind === 'gap' ? 1 : s.kind === 'floor' ? unitsForMm(s.item.device.dims.h) : shelfUnits(s.items.map((i) => i.device)));

/** Encendido de verdad: rack encendido y con corriente (enchufado, o alimentado por USB). */
export const isLive = (p: PlacedInput, on: boolean) => on && (p.plugged || !!p.device.busPowered);

export const usedUnits = (slots: SlotInput[]) => slots.reduce((a, s) => a + slotUnits(s), 0);

export function fitOf(widthMm: number, rack: Rack): Fit {
  if (rack.innerW == null) return 'desconocido';
  if (widthMm <= rack.innerW) return 'ok';
  return widthMm <= rack.innerW + MODEL.pressFitMm ? 'presion' : 'no';
}

export function devicePower(p: PlacedInput, load: number, on: boolean): { w: number; kind: ShownPowerKind } {
  const d = p.device;
  if (!isLive(p, on)) return { w: 0, kind: p.overrideW != null ? 'tuyo' : d.power.idleKind };
  if (p.overrideW != null) return { w: p.overrideW, kind: 'tuyo' };
  const l = clamp(load, 0, 1);
  let w = d.power.idleW + (d.power.maxW - d.power.idleW) * l;
  if (d.bays?.partsAddPower) for (const { part } of p.parts) if (part.power) w += part.power.idleW + (part.power.activeW - part.power.idleW) * l;
  const kind = l > 0 && d.power.maxKind === 'cota' ? 'cota' : d.power.idleKind;
  return { w, kind };
}

/** Suma de fuentes incoherentes: 10·log10(Σ 10^(L/10)). Las fuentes de 0 dB o menos se ignoran. */
export function sumDb(levels: number[]): number {
  const s = levels.filter((l) => l > 0).reduce((acc, l) => acc + 10 ** (l / 10), 0);
  return s > 0 ? 10 * Math.log10(s) : 0;
}

export function deviceNoise(p: PlacedInput, load: number, on: boolean): number | null {
  if (!isLive(p, on)) return 0;
  const { noise } = p.device;
  const l = clamp(load, 0, 1);
  let base: number | null;
  if (noise.fanless || noise.partsOnly) base = 0;
  else if (noise.idleDb == null) base = null;
  else if (noise.loadDb == null) base = l > 0 ? null : noise.idleDb;
  else base = noise.idleDb + (noise.loadDb - noise.idleDb) * l;
  if (base == null) return null;
  const parts = p.parts.filter((x) => x.part.noise).map((x) => x.part.noise!.idleDb + (x.part.noise!.activeDb - x.part.noise!.idleDb) * l);
  return sumDb([base, ...parts]);
}

export function fanAt(pwm: number, count: number): FanResult {
  if (count <= 0) return { count: 0, pwm: 0, rpm: 0, flowM3h: 0, noiseDb: 0, powerW: 0 };
  const p = clamp(pwm, RACK_FAN.minPwm, 100);
  const rpm = RACK_FAN.minRpm + ((p - RACK_FAN.minPwm) / (100 - RACK_FAN.minPwm)) * (RACK_FAN.maxRpm - RACK_FAN.minRpm);
  const ratio = rpm / RACK_FAN.maxRpm;
  const one = Math.max(0, RACK_FAN.maxNoiseDb + MODEL.fanNoiseK * Math.log10(ratio));
  return {
    count,
    pwm: p,
    rpm,
    flowM3h: RACK_FAN.maxFlowM3h * ratio * count, // caudal ∝ rpm
    noiseDb: sumDb(Array(count).fill(one)),
    powerW: RACK_FAN.maxPowerW * ratio ** 3 * count, // potencia ∝ rpm³
  };
}

/** Conductancia térmica rack → habitación, W/K. */
export function conductance(rackU: number, flowM3h: number): number {
  return MODEL.naturalWPerKPerU * rackU + MODEL.rhoCp * (flowM3h / 3600) * MODEL.fanDerate;
}

export const autoPwmFor = (exhaustC: number) =>
  RACK_FAN.minPwm + (100 - RACK_FAN.minPwm) * clamp((exhaustC - MODEL.autoMinC) / (MODEL.autoMaxC - MODEL.autoMinC), 0, 1);

const placedOf = (s: SlotInput) => (s.kind === 'gap' ? [] : s.kind === 'floor' ? [s.item] : s.items);

export function simulate(input: SimInput): SimResult {
  const { rack, slots, on, load, ambientC } = input;
  const all = slots.flatMap(placedOf);
  const powers = new Map(all.map((p) => [p.uid, devicePower(p, load, on)]));
  const devicesW = [...powers.values()].reduce((a, p) => a + p.w, 0);
  const fanCount = on ? input.fanCount : 0;

  const exhaustAt = (pwm: number) => {
    const f = fanAt(pwm, fanCount);
    return ambientC + (devicesW + f.powerW) / conductance(rack.u, f.flowM3h);
  };

  // En automático el PWM depende de la temperatura de salida y viceversa:
  // se resuelve el punto fijo por bisección (la función es monótona).
  let pwm = input.fanPwm;
  if (fanCount > 0 && input.fanMode === 'auto') {
    let lo: number = RACK_FAN.minPwm;
    let hi = 100;
    for (let i = 0; i < 30; i++) {
      const mid = (lo + hi) / 2;
      if (autoPwmFor(exhaustAt(mid)) > mid) lo = mid;
      else hi = mid;
    }
    pwm = (lo + hi) / 2;
  }
  const fan = fanAt(pwm, fanCount);
  const G = conductance(rack.u, fan.flowM3h);

  const warnings: Warning[] = [];
  const missing: string[] = [];
  let eur = 0;
  const price = (name: string, p: { eur: number } | null) => {
    if (p) eur += p.eur;
    else if (!missing.includes(name)) missing.push(name);
  };
  price(rack.name, rack.price);
  for (let i = 0; i < input.fanCount; i++) price(RACK_FAN.name, RACK_FAN.price);

  let uCursor = 0;
  let below = 0;
  const slotResults: SlotResult[] = slots.map((s) => {
    const placed = placedOf(s);
    const u = slotUnits(s);
    const inletC = ambientC + below / G; // el aire llega ya calentado por lo que hay debajo
    const widthMm = shelfWidthMm(placed.map((p) => p.device));
    const fit = placed.length ? fitOf(widthMm, rack) : 'ok';
    if (s.kind === 'shelf') price(SHELF.name, SHELF.price);
    let x = -widthMm / 2;
    const devices: DeviceResult[] = placed.map((p) => {
      const d = p.device;
      const pw = powers.get(p.uid)!;
      const xMm = x + d.dims.w / 2;
      x += d.dims.w + MODEL.shelfGapMm;
      let thermal: ThermalStatus = 'sin-limite';
      if (d.maxAmbientC != null) thermal = inletC > d.maxAmbientC ? 'fuera' : inletC > d.maxAmbientC - MODEL.warnMarginK ? 'justo' : 'ok';
      const ramGb = p.parts.filter((x) => x.part.kind === 'ram').reduce((a, x) => a + x.part.gb, 0);
      const storage = p.parts.filter((x) => x.part.kind === 'storage');
      const overhangMm = Math.max(0, d.dims.d - rack.ext.d);

      price(d.name, d.price);
      for (const x of p.parts) if (!x.included) price(x.part.name, x.part.price);

      const live = isLive(p, on);
      if (!p.plugged && !d.busPowered) warnings.push({ level: 'warn', uid: p.uid, text: `${d.name} no está enchufado.` });
      if (live && thermal === 'fuera') warnings.push({ level: 'bad', uid: p.uid, text: `${d.name} respira aire a ${es(inletC, 1)} °C y su límite es ${d.maxAmbientC} °C.` });
      if (live && thermal === 'justo') warnings.push({ level: 'warn', uid: p.uid, text: `${d.name} está a menos de ${MODEL.warnMarginK} K de su límite de ${d.maxAmbientC} °C.` });
      if (overhangMm > 0) warnings.push({ level: 'warn', uid: p.uid, text: `${d.name} sobresale ${es(overhangMm)} mm por detrás.` });
      if (d.bays?.ram && ramGb > d.bays.ram.maxGb) warnings.push({ level: 'bad', uid: p.uid, text: `${d.name} admite ${d.bays.ram.maxGb} GB de RAM y lleva ${ramGb} GB.` });
      if (d.bays?.sataFree != null && storage.length > d.bays.sataFree) warnings.push({ level: 'warn', uid: p.uid, text: d.bays.sataNote ?? `${d.name} no tiene SATA para tantos discos.` });

      below += pw.w;
      return {
        uid: p.uid,
        device: d,
        slotUid: s.uid,
        live,
        plugged: p.plugged,
        powerW: pw.w,
        powerKind: pw.kind,
        inletC,
        thermal,
        noiseDb: deviceNoise(p, load, on),
        overhangMm,
        ramGb,
        storageGb: storage.reduce((a, x) => a + x.part.gb, 0),
        xMm,
        parts: p.parts,
      };
    });
    const names = placed.map((p) => p.device.name).join(' + ');
    if (fit === 'no') warnings.push({ level: 'bad', uid: placed[0]?.uid, text: `${names}: ${es(widthMm, 1)} mm de ancho no caben en los ${rack.innerW} mm entre raíles.` });
    if (fit === 'presion') warnings.push({ level: 'warn', uid: placed[0]?.uid, text: `${names}: ${es(widthMm, 1)} mm en ${rack.innerW} mm, entra a presión.` });
    const r: SlotResult = { uid: s.uid, kind: s.kind, uStart: uCursor, u, widthMm, fit, inletC, devices };
    uCursor += u;
    return r;
  });
  if (uCursor > rack.u) warnings.unshift({ level: 'bad', text: `El montaje ocupa ${uCursor}U y el rack tiene ${rack.u}U.` });

  const devices = slotResults.flatMap((s) => s.devices);
  const totalW = devicesW + fan.powerW;
  return {
    slots: slotResults,
    devices,
    usedU: uCursor,
    totalW,
    totalIsPartial: devices.some((d) => d.live && d.powerKind === 'parcial'),
    totalHasBound: devices.some((d) => d.live && d.powerKind === 'cota'),
    fan,
    conductanceWK: G,
    exhaustC: ambientC + totalW / G,
    noiseDb: sumDb([...devices.map((d) => d.noiseDb ?? 0), fan.noiseDb]),
    noiseMissing: devices.filter((d) => d.live && d.noiseDb == null).map((d) => d.device.name),
    warnings,
    cost: { eur, missing },
    outletsUsed: all.filter((p) => p.plugged && !p.device.busPowered).length,
  };
}

export const kwhPerYear = (watts: number, hoursPerDay: number) => (watts * clamp(hoursPerDay, 0, 24) * 365) / 1000;
