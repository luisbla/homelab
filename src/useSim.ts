import { useMemo } from 'react';
import { deviceById } from './data/catalog';
import { rackById } from './data/racks';
import { simulate } from './sim/model';
import { useStore } from './store';

export function useSim() {
  const s = useStore();
  return useMemo(() => {
    const rack = rackById(s.rackId);
    const result = simulate({
      rack,
      placed: s.placed.map((p) => ({ uid: p.uid, device: deviceById(p.deviceId)!, overrideW: p.overrideW })),
      on: s.on,
      load: s.load,
      ambientC: s.ambientC,
      fanCount: s.fanCount,
      fanMode: s.fanMode,
      fanPwm: s.fanPwm,
    });
    return { rack, result };
  }, [s.rackId, s.placed, s.on, s.load, s.ambientC, s.fanCount, s.fanMode, s.fanPwm]);
}
