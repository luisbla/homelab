import { create } from 'zustand';
import { deviceById, partById } from './data/catalog';
import { rackById } from './data/racks';
import { SCENARIOS, scenarioById, type Scenario } from './data/scenarios';
import type { Device } from './data/types';
import { fitOf, shelfUnits, shelfWidthMm, unitsForMm, type FanMode } from './sim/model';

export interface PlacedPart {
  partId: string;
  included: boolean;
}

export interface Placed {
  uid: string;
  deviceId: string;
  overrideW: number | null;
  plugged: boolean;
  parts: PlacedPart[];
}

export type Slot = { uid: string; kind: 'shelf'; items: Placed[] } | { uid: string; kind: 'floor'; item: Placed } | { uid: string; kind: 'gap' };

interface Build {
  rackId: string;
  /** De abajo arriba. */
  slots: Slot[];
  on: boolean;
  load: number;
  ambientC: number;
  fanCount: number;
  fanMode: FanMode;
  fanPwm: number;
  hoursPerDay: number;
  pricePerKwh: number | null;
  /** Enchufes de la regleta. */
  outlets: number;
  /** Escenario cargado; null en cuanto se toca el montaje. */
  scenario: string | null;
}

/** Qué está eligiendo el usuario en el catálogo. */
export type Picker = { slotUid: string } | { floor: true } | null;

interface State extends Build {
  selected: string | null;
  notice: string | null;
  picker: Picker;
  tab: 'montaje' | 'retos';
  heat: boolean;
  cables: boolean;
  stars: Record<string, number>;
  set: (patch: Partial<Build>) => void;
  ui: (patch: Partial<Pick<State, 'picker' | 'tab' | 'heat' | 'cables' | 'notice'>>) => void;
  setRack: (rackId: string) => void;
  addShelf: () => void;
  addGap: () => void;
  removeSlot: (uid: string) => void;
  moveSlot: (uid: string, dir: 1 | -1) => void;
  addDevice: (deviceId: string, slotUid?: string) => void;
  removeDevice: (uid: string) => void;
  togglePlug: (uid: string) => void;
  addPart: (uid: string, partId: string) => void;
  removePart: (uid: string, index: number) => void;
  setOverride: (uid: string, w: number | null) => void;
  select: (uid: string | null) => void;
  recordStars: (id: string, stars: number) => void;
  loadScenario: (id: string) => void;
  reset: () => void;
}

const KEY = 'minirack-lab:v4';
const STARS_KEY = 'minirack-lab:estrellas';
let seq = 0;
const uid = () => `x${Date.now().toString(36)}${(seq++).toString(36)}`;

const place = (deviceId: string, plugged = true): Placed => ({
  uid: uid(),
  deviceId,
  overrideW: null,
  // Lo que se alimenta por USB no ocupa enchufe.
  plugged: plugged && !deviceById(deviceId)?.busPowered,
  parts: (deviceById(deviceId)?.defaultParts ?? []).map((p) => ({ ...p })),
});

const slotsOf = (sc: Scenario): Slot[] =>
  sc.slots.map((s): Slot => ('floor' in s ? { uid: uid(), kind: 'floor', item: place(s.floor) } : 'gap' in s ? { uid: uid(), kind: 'gap' } : { uid: uid(), kind: 'shelf', items: s.shelf.map((id) => place(id)) }));

/** Montaje de ejemplo: el rack del homelab tal como está atornillado (U7 vacía), sin ningún dato de red. */
const example = (): Build => ({
  rackId: 'tecmojo-9u',
  slots: slotsOf(SCENARIOS[0]),
  scenario: SCENARIOS[0].id,
  on: true,
  load: 0,
  ambientC: 24,
  fanCount: 0,
  fanMode: 'auto',
  fanPwm: 50,
  hoursPerDay: 24,
  pricePerKwh: null,
  outlets: 6,
});

const placedIn = (s: Slot): Placed[] => (s.kind === 'gap' ? [] : s.kind === 'floor' ? [s.item] : s.items);
const devicesOf = (s: Slot): Device[] => placedIn(s).map((p) => deviceById(p.deviceId)!).filter(Boolean);
const unitsOf = (s: Slot) => (s.kind === 'gap' ? 1 : s.kind === 'floor' ? unitsForMm(devicesOf(s)[0].dims.h) : shelfUnits(devicesOf(s)));
const usedU = (slots: Slot[]) => slots.reduce((a, s) => a + unitsOf(s), 0);
const allPlaced = (slots: Slot[]) => slots.flatMap(placedIn);

function validPlaced(p: Placed | undefined): p is Placed {
  return !!p && !!deviceById(p.deviceId) && Array.isArray(p.parts) && p.parts.every((x) => partById(x.partId));
}

function load(): Build {
  const fallback = example();
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return fallback;
    const saved = JSON.parse(raw) as Partial<Build>;
    if (!Array.isArray(saved.slots)) return fallback;
    const slots = saved.slots.filter((s) => s.kind === 'gap' || (s.kind === 'floor' ? validPlaced(s.item) : s.kind === 'shelf' && Array.isArray(s.items) && s.items.every(validPlaced)));
    // Montajes guardados antes de que hubiera escenarios: no se sabe de cuál vienen.
    return { ...fallback, ...saved, slots, rackId: rackById(saved.rackId ?? '').id, scenario: saved.scenario ?? null };
  } catch {
    return fallback;
  }
}

function loadStars(): Record<string, number> {
  try {
    return JSON.parse(localStorage.getItem(STARS_KEY) ?? '{}') as Record<string, number>;
  } catch {
    return {};
  }
}

const mapPlaced = (slots: Slot[], id: string, fn: (p: Placed) => Placed): Slot[] =>
  slots.map((s) => (s.kind === 'gap' ? s : s.kind === 'floor' ? (s.item.uid === id ? { ...s, item: fn(s.item) } : s) : { ...s, items: s.items.map((p) => (p.uid === id ? fn(p) : p)) }));

export const useStore = create<State>((set, get) => ({
  ...load(),
  selected: null,
  notice: null,
  picker: null,
  tab: 'montaje',
  heat: false,
  cables: true,
  stars: loadStars(),
  set: (patch) => set(patch),
  ui: (patch) => set(patch),
  setRack: (rackId) => {
    const rack = rackById(rackId);
    const need = usedU(get().slots);
    if (need > rack.u) return set({ notice: `El montaje ocupa ${need}U y ${rack.name} solo tiene ${rack.u}U. Quita algo antes de cambiar.` });
    set({ rackId: rack.id, notice: null });
  },
  addShelf: () => {
    const { slots, rackId } = get();
    const rack = rackById(rackId);
    if (usedU(slots) + 1 > rack.u) return set({ notice: 'No queda ninguna U libre para otra bandeja.' });
    set({ slots: [...slots, { uid: uid(), kind: 'shelf', items: [] }], notice: null, scenario: null });
  },
  addGap: () => {
    const { slots, rackId } = get();
    if (usedU(slots) + 1 > rackById(rackId).u) return set({ notice: 'No queda ninguna U libre.' });
    set({ slots: [...slots, { uid: uid(), kind: 'gap' }], notice: null, scenario: null });
  },
  removeSlot: (id) => set((s) => ({ slots: s.slots.filter((x) => x.uid !== id), selected: null, notice: null, scenario: null })),
  moveSlot: (id, dir) =>
    set((s) => {
      const i = s.slots.findIndex((x) => x.uid === id);
      const j = i + dir;
      // Lo que apoya en la base no se mueve ni deja que nada pase por debajo.
      if (i < 0 || j < 0 || j >= s.slots.length || s.slots[i].kind === 'floor' || s.slots[j].kind === 'floor') return s;
      const slots = [...s.slots];
      [slots[i], slots[j]] = [slots[j], slots[i]];
      return { slots, scenario: null };
    }),
  addDevice: (deviceId, slotUid) => {
    const d = deviceById(deviceId);
    if (!d) return;
    const { slots, rackId, outlets } = get();
    const rack = rackById(rackId);
    const plugged = allPlaced(slots).filter((p) => p.plugged).length < outlets;
    const p = place(deviceId, plugged);
    const plugNote = plugged || d.busPowered ? null : `${d.name} queda sin enchufar: la regleta no tiene más enchufes.`;
    if (d.mount === 'floor') {
      if (slots.some((s) => s.kind === 'floor')) return set({ notice: 'En la base del rack solo cabe un equipo.' });
      if (usedU(slots) + unitsForMm(d.dims.h) > rack.u) return set({ notice: `${d.name} ocupa ${unitsForMm(d.dims.h)}U y quedan ${rack.u - usedU(slots)}U libres.` });
      return set({ slots: [{ uid: uid(), kind: 'floor', item: p }, ...slots], selected: p.uid, picker: null, notice: plugNote, scenario: null });
    }
    const shelf = slots.find((s) => s.uid === slotUid);
    if (!shelf || shelf.kind !== 'shelf') return;
    const after = [...devicesOf(shelf), d];
    if (fitOf(shelfWidthMm(after), rack) === 'no') return set({ notice: `${d.name} no cabe en esa bandeja: harían falta ${shelfWidthMm(after)} mm y hay ${rack.innerW} mm.` });
    const grow = shelfUnits(after) - unitsOf(shelf);
    if (usedU(slots) + grow > rack.u) return set({ notice: `Con ${d.name} la bandeja pasa a ocupar ${shelfUnits(after)}U y no queda sitio.` });
    set({ slots: slots.map((s) => (s.uid === slotUid && s.kind === 'shelf' ? { ...s, items: [...s.items, p] } : s)), selected: p.uid, picker: null, notice: plugNote, scenario: null });
  },
  removeDevice: (id) =>
    set((s) => ({
      slots: s.slots.filter((x) => !(x.kind === 'floor' && x.item.uid === id)).map((x) => (x.kind === 'shelf' ? { ...x, items: x.items.filter((p) => p.uid !== id) } : x)),
      selected: s.selected === id ? null : s.selected,
      notice: null,
      scenario: null,
    })),
  togglePlug: (id) => {
    const { slots, outlets } = get();
    const p = allPlaced(slots).find((x) => x.uid === id);
    if (!p || deviceById(p.deviceId)?.busPowered) return;
    if (!p.plugged && allPlaced(slots).filter((x) => x.plugged).length >= outlets) return set({ notice: `La regleta tiene ${outlets} enchufes y están todos ocupados.` });
    set({ slots: mapPlaced(slots, id, (x) => ({ ...x, plugged: !x.plugged })), notice: null });
  },
  addPart: (id, partId) => {
    const { slots } = get();
    const p = allPlaced(slots).find((x) => x.uid === id);
    const part = partById(partId);
    const bays = p && deviceById(p.deviceId)?.bays;
    if (!p || !part || !bays) return;
    const same = p.parts.filter((x) => partById(x.partId)?.form === part.form).length;
    const cap = part.kind === 'ram' ? (bays.ram?.form === part.form ? bays.ram.slots : 0) : (bays.storage.find((b) => b.form === part.form)?.slots ?? 0);
    if (same >= cap) return set({ notice: cap === 0 ? `${part.name} no es del formato de este equipo.` : `No quedan ranuras libres para ${part.name}.` });
    set({ slots: mapPlaced(slots, id, (x) => ({ ...x, parts: [...x.parts, { partId, included: false }] })), notice: null });
  },
  removePart: (id, index) => set((s) => ({ slots: mapPlaced(s.slots, id, (x) => ({ ...x, parts: x.parts.filter((_, i) => i !== index) })) })),
  setOverride: (id, w) => set((s) => ({ slots: mapPlaced(s.slots, id, (x) => ({ ...x, overrideW: w })) })),
  select: (id) => set({ selected: id }),
  recordStars: (id, stars) => {
    const prev = get().stars;
    if ((prev[id] ?? 0) >= stars) return;
    const next = { ...prev, [id]: stars };
    set({ stars: next });
    try {
      localStorage.setItem(STARS_KEY, JSON.stringify(next));
    } catch {
      /* sin almacenamiento: las estrellas duran lo que dure la página */
    }
  },
  loadScenario: (id) => {
    const sc = scenarioById(id);
    if (!sc) return;
    // Los escenarios son del rack del homelab: se cargan siempre sobre el Tecmojo 9U.
    set({ rackId: 'tecmojo-9u', slots: slotsOf(sc), scenario: sc.id, selected: null, picker: null, notice: null });
  },
  reset: () => set({ ...example(), selected: null, notice: null, picker: null }),
}));

useStore.subscribe((s) => {
  const { rackId, slots, on, load, ambientC, fanCount, fanMode, fanPwm, hoursPerDay, pricePerKwh, outlets, scenario } = s;
  try {
    localStorage.setItem(KEY, JSON.stringify({ rackId, slots, on, load, ambientC, fanCount, fanMode, fanPwm, hoursPerDay, pricePerKwh, outlets, scenario }));
  } catch {
    /* sin almacenamiento: el simulador funciona igual, solo no recuerda el montaje */
  }
});
