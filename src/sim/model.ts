import type { Device, PowerKind, Rack } from '../data/types';
import { RACK_FAN } from '../data/catalog';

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
  /** Exceso de ancho que todavía entra forzando los raíles, mm. */
  pressFitMm: 1,
};

export type FanMode = 'auto' | 'manual';

export interface PlacedInput {
  uid: string;
  device: Device;
  /** Consumo medido por el usuario, W. Sustituye al dato de catálogo. */
  overrideW: number | null;
}

export interface SimInput {
  rack: Rack;
  /** De abajo arriba. */
  placed: PlacedInput[];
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

export interface DeviceResult {
  uid: string;
  device: Device;
  uStart: number;
  u: number;
  powerW: number;
  powerKind: ShownPowerKind;
  inletC: number;
  thermal: ThermalStatus;
  noiseDb: number | null;
  widthFit: 'ok' | 'presion' | 'no' | 'desconocido';
  overhangMm: number;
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
  devices: DeviceResult[];
  usedU: number;
  totalW: number;
  /** true si algún equipo solo aporta un consumo parcial o una cota. */
  totalIsPartial: boolean;
  totalHasBound: boolean;
  fan: FanResult;
  conductanceWK: number;
  exhaustC: number;
  noiseDb: number;
  /** Equipos sin cifra de ruido: el total no los incluye. */
  noiseMissing: string[];
}

export const clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x));

export const unitsFor = (d: Device) => Math.max(1, Math.ceil(d.dims.h / U_MM - 1e-9));

export function devicePower(d: Device, load: number, on: boolean, overrideW: number | null): { w: number; kind: ShownPowerKind } {
  if (!on) return { w: 0, kind: overrideW != null ? 'tuyo' : d.power.idleKind };
  if (overrideW != null) return { w: overrideW, kind: 'tuyo' };
  const l = clamp(load, 0, 1);
  const w = d.power.idleW + (d.power.maxW - d.power.idleW) * l;
  const kind = l > 0 && d.power.maxKind === 'cota' ? 'cota' : d.power.idleKind;
  return { w, kind };
}

export function deviceNoise(d: Device, load: number, on: boolean): number | null {
  if (!on || d.noise.fanless) return 0;
  const { idleDb, loadDb } = d.noise;
  if (idleDb == null) return null;
  if (loadDb == null) return load > 0 ? null : idleDb;
  return idleDb + (loadDb - idleDb) * clamp(load, 0, 1);
}

/** Suma de fuentes incoherentes: 10·log10(Σ 10^(L/10)). Las fuentes de 0 dB o menos se ignoran. */
export function sumDb(levels: number[]): number {
  const s = levels.filter((l) => l > 0).reduce((acc, l) => acc + 10 ** (l / 10), 0);
  return s > 0 ? 10 * Math.log10(s) : 0;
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

export function simulate(input: SimInput): SimResult {
  const { rack, placed, on, load, ambientC } = input;
  const powers = placed.map((p) => devicePower(p.device, load, on, p.overrideW));
  const devicesW = powers.reduce((a, p) => a + p.w, 0);
  const fanCount = on ? input.fanCount : 0;

  const exhaustAt = (pwm: number) => {
    const f = fanAt(pwm, fanCount);
    return ambientC + (devicesW + f.powerW) / conductance(rack.u, f.flowM3h);
  };

  // En automático el PWM depende de la temperatura de salida y viceversa:
  // se resuelve el punto fijo por bisección (la función es monótona).
  let pwm = input.fanPwm;
  if (fanCount > 0 && input.fanMode === 'auto') {
    let lo = RACK_FAN.minPwm;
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

  let uCursor = 0;
  let below = 0;
  const devices: DeviceResult[] = placed.map((p, i) => {
    const d = p.device;
    const u = unitsFor(d);
    const inletC = ambientC + below / G; // el aire llega ya calentado por lo que hay debajo
    below += powers[i].w;
    let thermal: ThermalStatus = 'sin-limite';
    if (d.maxAmbientC != null) {
      thermal = inletC > d.maxAmbientC ? 'fuera' : inletC > d.maxAmbientC - MODEL.warnMarginK ? 'justo' : 'ok';
    }
    const r: DeviceResult = {
      uid: p.uid,
      device: d,
      uStart: uCursor,
      u,
      powerW: powers[i].w,
      powerKind: powers[i].kind,
      inletC,
      thermal,
      noiseDb: deviceNoise(d, load, on),
      widthFit: rack.innerW == null ? 'desconocido' : d.dims.w <= rack.innerW ? 'ok' : d.dims.w <= rack.innerW + MODEL.pressFitMm ? 'presion' : 'no',
      overhangMm: Math.max(0, d.dims.d - rack.ext.d),
    };
    uCursor += u;
    return r;
  });

  const totalW = devicesW + fan.powerW;
  const noiseMissing = devices.filter((d) => on && d.noiseDb == null).map((d) => d.device.name);
  const levels = devices.map((d) => d.noiseDb ?? 0);
  return {
    devices,
    usedU: uCursor,
    totalW,
    totalIsPartial: on && devices.some((d) => d.powerKind === 'parcial'),
    totalHasBound: on && devices.some((d) => d.powerKind === 'cota'),
    fan,
    conductanceWK: G,
    exhaustC: ambientC + totalW / G,
    noiseDb: sumDb([...levels, fan.noiseDb]),
    noiseMissing,
  };
}

export const kwhPerYear = (watts: number, hoursPerDay: number) => (watts * clamp(hoursPerDay, 0, 24) * 365) / 1000;
