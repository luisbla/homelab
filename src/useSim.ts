import { useEffect, useMemo, useRef, useState } from 'react';
import { deviceById, partById } from './data/catalog';
import { rackById } from './data/racks';
import { MODEL, simulate, type PlacedInput, type SimResult, type SlotInput } from './sim/model';
import { useStore, type Placed } from './store';

const toInput = (p: Placed): PlacedInput => ({
  uid: p.uid,
  device: deviceById(p.deviceId)!,
  overrideW: p.overrideW,
  plugged: p.plugged,
  parts: p.parts.map((x) => ({ part: partById(x.partId)!, included: x.included })),
});

export function useSim() {
  const s = useStore();
  return useMemo(() => {
    const rack = rackById(s.rackId);
    const slots: SlotInput[] = s.slots.map((x) => (x.kind === 'gap' ? { uid: x.uid, kind: 'gap' } : x.kind === 'floor' ? { uid: x.uid, kind: 'floor', item: toInput(x.item) } : { uid: x.uid, kind: 'shelf', items: x.items.map(toInput) }));
    const result = simulate({ rack, slots, on: s.on, load: s.load, ambientC: s.ambientC, fanCount: s.fanCount, fanMode: s.fanMode, fanPwm: s.fanPwm });
    return { rack, result };
  }, [s.rackId, s.slots, s.on, s.load, s.ambientC, s.fanCount, s.fanMode, s.fanPwm]);
}

export interface Sample {
  w: number;
  c: number;
  db: number;
}

const WINDOW = 60;

/**
 * Serie de los últimos 60 s. El consumo y el ruido cambian al instante; el aire
 * se acerca al valor de régimen con una inercia de primer orden (supuesto del modelo).
 */
export function useTelemetry(result: SimResult, ambientC: number): Sample[] {
  const latest = useRef({ result, ambientC });
  latest.current = { result, ambientC };
  const [samples, setSamples] = useState<Sample[]>(() => [{ w: result.totalW, c: result.exhaustC, db: result.noiseDb }]);
  useEffect(() => {
    const id = setInterval(() => {
      setSamples((prev) => {
        const { result: r } = latest.current;
        const last = prev[prev.length - 1];
        const c = last.c + (r.exhaustC - last.c) * (1 - Math.exp(-1 / MODEL.thermalTauS));
        return [...prev.slice(-(WINDOW - 1)), { w: r.totalW, c, db: r.noiseDb }];
      });
    }, 1000);
    return () => clearInterval(id);
  }, []);
  return samples;
}
