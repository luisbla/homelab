import { create } from 'zustand';
import { deviceById } from './data/catalog';
import { rackById } from './data/racks';
import { unitsFor, type FanMode } from './sim/model';

export interface Placed {
  uid: string;
  deviceId: string;
  overrideW: number | null;
}

interface Build {
  rackId: string;
  /** De abajo arriba. */
  placed: Placed[];
  on: boolean;
  load: number;
  ambientC: number;
  fanCount: number;
  fanMode: FanMode;
  fanPwm: number;
  hoursPerDay: number;
  pricePerKwh: number | null;
}

interface State extends Build {
  selected: string | null;
  notice: string | null;
  set: (patch: Partial<Build>) => void;
  setRack: (rackId: string) => void;
  add: (deviceId: string) => void;
  remove: (uid: string) => void;
  move: (uid: string, dir: 1 | -1) => void;
  setOverride: (uid: string, w: number | null) => void;
  select: (uid: string | null) => void;
  reset: () => void;
}

const KEY = 'minirack-lab:v2';
let seq = 0;
const uid = () => `d${Date.now().toString(36)}${(seq++).toString(36)}`;

/** Montaje de ejemplo: los equipos del homelab, sin ningún dato de red. */
const example = (): Build => ({
  rackId: 'tecmojo-9u',
  placed: [
    { uid: uid(), deviceId: 'nas-n2-3x-ironwolf', overrideW: null },
    { uid: uid(), deviceId: 'dell-3050-micro', overrideW: null },
    { uid: uid(), deviceId: 'rpi-3b-plus', overrideW: null },
    { uid: uid(), deviceId: 'tl-sg105s', overrideW: null },
  ],
  on: true,
  load: 0,
  ambientC: 24,
  fanCount: 0,
  fanMode: 'auto',
  fanPwm: 50,
  hoursPerDay: 24,
  pricePerKwh: null,
});

function load(): Build {
  const fallback = example();
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return fallback;
    const saved = JSON.parse(raw) as Partial<Build>;
    const placed = Array.isArray(saved.placed) ? saved.placed.filter((p) => p && deviceById(p.deviceId)) : fallback.placed;
    return { ...fallback, ...saved, placed, rackId: rackById(saved.rackId ?? '').id };
  } catch {
    return fallback;
  }
}

const usedU = (placed: Placed[]) => placed.reduce((a, p) => a + unitsFor(deviceById(p.deviceId)!), 0);

export const useStore = create<State>((set, get) => ({
  ...load(),
  selected: null,
  notice: null,
  set: (patch) => set(patch),
  setRack: (rackId) => {
    const rack = rackById(rackId);
    const need = usedU(get().placed);
    if (need > rack.u) {
      set({ notice: `El montaje ocupa ${need}U y ${rack.name} solo tiene ${rack.u}U. Quita equipos antes de cambiar.` });
      return;
    }
    set({ rackId: rack.id, notice: null });
  },
  add: (deviceId) => {
    const d = deviceById(deviceId);
    if (!d) return;
    const { placed, rackId } = get();
    const rack = rackById(rackId);
    const free = rack.u - usedU(placed);
    if (unitsFor(d) > free) {
      set({ notice: `${d.name} ocupa ${unitsFor(d)}U y quedan ${free}U libres.` });
      return;
    }
    const p = { uid: uid(), deviceId, overrideW: null };
    set({ placed: [...placed, p], selected: p.uid, notice: null });
  },
  remove: (id) => set((s) => ({ placed: s.placed.filter((p) => p.uid !== id), selected: s.selected === id ? null : s.selected, notice: null })),
  move: (id, dir) =>
    set((s) => {
      const i = s.placed.findIndex((p) => p.uid === id);
      const j = i + dir;
      if (i < 0 || j < 0 || j >= s.placed.length) return s;
      const placed = [...s.placed];
      [placed[i], placed[j]] = [placed[j], placed[i]];
      return { placed };
    }),
  setOverride: (id, w) => set((s) => ({ placed: s.placed.map((p) => (p.uid === id ? { ...p, overrideW: w } : p)) })),
  select: (id) => set({ selected: id }),
  reset: () => set({ ...example(), selected: null, notice: null }),
}));

useStore.subscribe((s) => {
  const { rackId, placed, on, load, ambientC, fanCount, fanMode, fanPwm, hoursPerDay, pricePerKwh } = s;
  try {
    localStorage.setItem(KEY, JSON.stringify({ rackId, placed, on, load, ambientC, fanCount, fanMode, fanPwm, hoursPerDay, pricePerKwh }));
  } catch {
    /* sin almacenamiento: el simulador funciona igual, solo no recuerda el montaje */
  }
});
