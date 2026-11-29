// Hollowhatch: a seed-egg hatches in the hollow under the old hazel tree. You shape your hatchling, explore, make friends and grow.
// Original game (creature-maker mechanics, no names, art or sounds from any other game). Everything here is data and pure logic,
// so it can be checked by a script without a browser.
import type { ProfileId } from "../../lib/store";

/** Knobs to tune from real play. */
export const HOLLOWHATCH_TUNING = {
  growBerries: 10,      // berries gathered (since the last growth) for a growth spurt
  growFriends: 1,       // friends needed for the first growth spurt
  berryRegrowSec: 25,   // a picked berry grows back on its bush after this long (berries never run out)
  maxParts: 12,         // parts on one hatchling
  talkDist: 1.7,        // how close the hatchling must be to talk to a friend
  pickDist: 0.9,        // how close to pick a berry
  walkSpeed: 2.3,       // world units per second
  maxSize: 3,           // the biggest a hatchling grows in Dewdrop Hollow (later areas let it grow to 5)
  sizeScale: [1, 1, 1.35, 1.6, 1.85, 2.1] as number[], // scale for size 1..5 (index 0 unused)
};

// ---- the hatchling
/** Six squish handles on the body: how far the body reaches up, down, forward, back, and out to each side (both sides together). */
export type Handle = "top" | "bottom" | "front" | "back" | "side" | "belly";
export const HANDLES: Handle[] = ["top", "bottom", "front", "back", "side", "belly"];
export const HANDLE_RANGE = { min: 0.45, max: 1.6 };
export type Pattern = "none" | "spots" | "stripes" | "stars";
export const PATTERNS: { id: Pattern; name: string }[] = [
  { id: "none", name: "Plain" }, { id: "spots", name: "Spots" }, { id: "stripes", name: "Stripes" }, { id: "stars", name: "Stars" },
];
/** Eight body colours, each with a pattern colour that reads well on it. */
export const COLORS: { id: string; name: string; hex: string; accent: string }[] = [
  { id: "moss", name: "Moss", hex: "#6cc24a", accent: "#2f7d3a" },
  { id: "sky", name: "Sky", hex: "#6fb4e6", accent: "#2f5fa8" },
  { id: "plum", name: "Plum", hex: "#9b6fd0", accent: "#ffd23f" },
  { id: "rose", name: "Rose", hex: "#f08fb3", accent: "#b8376a" },
  { id: "sun", name: "Sun", hex: "#f7c948", accent: "#e0662f" },
  { id: "ember", name: "Ember", hex: "#ee7b4f", accent: "#fff1c9" },
  { id: "snow", name: "Snow", hex: "#f2eee6", accent: "#7a8cc8" },
  { id: "pebble", name: "Pebble", hex: "#8d8a9e", accent: "#f2eee6" },
];
export const colorOf = (id: string) => COLORS.find((c) => c.id === id) ?? COLORS[0];

/** Parts. `pair` parts are placed twice, mirrored across the middle. `ability` is what the part lets the hatchling do. */
export type Drawer = "eyes" | "mouths" | "ears" | "feet" | "fins" | "legs";
export type Ability = "swim" | "hop" | "listen" | "wade";
export interface PartDef { id: string; name: string; drawer: Drawer; pair: boolean; dir: [number, number, number]; ability?: Ability; scale?: number }
export const DRAWERS: { id: Drawer; name: string; locked?: boolean }[] = [
  { id: "eyes", name: "Eyes" }, { id: "mouths", name: "Mouths" }, { id: "ears", name: "Ears" }, { id: "feet", name: "Feet" }, { id: "fins", name: "Fins" },
  { id: "legs", name: "Legs", locked: true },
];
export const PARTS: PartDef[] = [
  { id: "eye-round", name: "Round eyes", drawer: "eyes", pair: true, dir: [0.38, 0.45, 0.8] },
  { id: "eye-sleepy", name: "Sleepy eyes", drawer: "eyes", pair: true, dir: [0.38, 0.4, 0.83] },
  { id: "eye-sparkle", name: "Sparkle eyes", drawer: "eyes", pair: true, dir: [0.4, 0.5, 0.77], scale: 1.25 },
  { id: "mouth-smile", name: "Smile", drawer: "mouths", pair: false, dir: [0, 0.02, 1] },
  { id: "mouth-beak", name: "Beak", drawer: "mouths", pair: false, dir: [0, 0.08, 1] },
  { id: "mouth-teeth", name: "Bunny teeth", drawer: "mouths", pair: false, dir: [0, 0, 1] },
  { id: "ear-round", name: "Round ears", drawer: "ears", pair: true, dir: [0.55, 0.8, 0], ability: "listen" },
  { id: "ear-long", name: "Long ears", drawer: "ears", pair: true, dir: [0.35, 0.93, -0.05], ability: "listen" },
  { id: "ear-feeler", name: "Feelers", drawer: "ears", pair: true, dir: [0.25, 0.95, 0.15] },
  { id: "feet-stubby", name: "Stubby feet", drawer: "feet", pair: true, dir: [0.45, -0.88, 0.2], ability: "hop" },
  { id: "feet-hoppy", name: "Hoppy feet", drawer: "feet", pair: true, dir: [0.4, -0.9, -0.2], ability: "hop", scale: 1.2 },
  { id: "fin-side", name: "Side fins", drawer: "fins", pair: true, dir: [1, -0.1, -0.1], ability: "swim" },
  { id: "fin-back", name: "Back fin", drawer: "fins", pair: false, dir: [0, 0.75, -0.66], ability: "swim" },
  { id: "fin-tail", name: "Tail fin", drawer: "fins", pair: false, dir: [0, 0.1, -1], ability: "swim" },
  { id: "legs-long", name: "Long legs", drawer: "legs", pair: true, dir: [0.42, -0.9, 0], ability: "wade" },
];
export const partById = (id: string) => PARTS.find((p) => p.id === id);
export const ABILITY_NAME: Record<Ability, string> = { swim: "Swim", hop: "Hop", listen: "Listen", wade: "Wade" };
export const ABILITY_SAY: Record<Ability, string> = {
  swim: "Fins! Now you can swim across the pond.",
  hop: "Feet! Now you can hop over logs.",
  listen: "Big ears! Now you can hear where friends are hiding.",
  wade: "Long legs! Now you can wade through tall grass.",
};

export interface PlacedPart { id: string; dir: [number, number, number]; scale: number }
export interface CreatureSpec {
  name: string;
  body: { radii: Record<Handle, number>; color: string; pattern: Pattern };
  parts: PlacedPart[];
  size: 1 | 2 | 3 | 4 | 5;
}
export const abilitiesOf = (c: CreatureSpec | null): Ability[] => {
  if (!c) return [];
  const out: Ability[] = [];
  for (const p of c.parts) { const a = partById(p.id)?.ability; if (a && !out.includes(a)) out.push(a); }
  return out;
};
const unit = (v: [number, number, number]): [number, number, number] => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
export const placeDefault = (def: PartDef): PlacedPart => ({ id: def.id, dir: unit(def.dir), scale: def.scale ?? 1 });
export const freshCreature = (name: string): CreatureSpec => ({
  name, size: 1,
  body: { radii: { top: 1, bottom: 0.85, front: 1, back: 1, side: 0.95, belly: 1 }, color: "moss", pattern: "none" },
  parts: [placeDefault(partById("eye-round")!), placeDefault(partById("mouth-smile")!)],
});

export const NAMES = ["Mimi", "Bun", "Pocket", "Twig", "Puddle", "Sprout", "Button", "Mochi", "Pebble", "Fern", "Bubbles", "Acorn", "Wiggles", "Dot", "Clover", "Sunny"];

/** Surprise me: a random but always cute hatchling (eyes and a mouth guaranteed). */
export function surprise(name: string, size: CreatureSpec["size"], unlocked: Drawer[], rnd = Math.random): CreatureSpec {
  const pick = <T,>(a: T[]) => a[Math.floor(rnd() * a.length)];
  const r = (lo: number, hi: number) => Math.round((lo + rnd() * (hi - lo)) * 100) / 100;
  const parts: PlacedPart[] = [placeDefault(pick(PARTS.filter((p) => p.drawer === "eyes"))), placeDefault(pick(PARTS.filter((p) => p.drawer === "mouths")))];
  for (const d of ["ears", "feet", "fins", "legs"] as Drawer[]) if (unlocked.includes(d) && rnd() < 0.65) parts.push(placeDefault(pick(PARTS.filter((p) => p.drawer === d))));
  return {
    name, size,
    body: { radii: { top: r(0.8, 1.3), bottom: r(0.65, 1.0), front: r(0.8, 1.25), back: r(0.8, 1.35), side: r(0.75, 1.2), belly: r(0.8, 1.2) }, color: pick(COLORS).id, pattern: pick(PATTERNS).id },
    parts,
  };
}
export const clampRadius = (v: number) => Math.max(HANDLE_RANGE.min, Math.min(HANDLE_RANGE.max, v));
/** Add a part (both sides for a pair). Returns the same spec if the hatchling has no room for more parts. */
export function addPart(c: CreatureSpec, id: string): CreatureSpec {
  const def = partById(id); if (!def || c.parts.length >= HOLLOWHATCH_TUNING.maxParts) return c;
  return { ...c, parts: [...c.parts, placeDefault(def)] };
}

// ---- Dewdrop Hollow: the first area
export type CritterId = "pip" | "bramble" | "lull";
export type Befriend = "snack" | "dance" | "song";
export type Move = "hop" | "spin" | "wiggle";
export interface CritterDef { id: CritterId; name: string; how: Befriend; x: number; z: number; color: string; ask: string; askViolet: string; thanks: string; fact: string }
export const CRITTERS: CritterDef[] = [
  { id: "pip", name: "Pip", how: "snack", x: 5, z: -0.6, color: "#ffb3c7", ask: "Pip is hungry. Give Pip a dewberry!", askViolet: "Pip is hungry! Give Pip a berry.", thanks: "Pip loves dewberries! You made a friend.", fact: "Pip is a puffball who rolls downhill for fun." },
  { id: "bramble", name: "Bramble", how: "dance", x: 13, z: 0.6, color: "#c98a4b", ask: "Bramble wants to dance. Copy the moves!", askViolet: "Bramble wants to dance! Copy Bramble.", thanks: "What a dance! Bramble is your friend.", fact: "Bramble wears leaves as a coat and dances when it rains." },
  { id: "lull", name: "Lull", how: "song", x: 21, z: -0.4, color: "#a8d8ff", ask: "Lull sings a little tune. Sing it back on the flowers!", askViolet: "Lull wants to dance! Copy Lull.", thanks: "Lull hums happily. You made a friend!", fact: "Lull glows softly so the hollow is never too dark." },
];
export const critterById = (id: CritterId) => CRITTERS.find((c) => c.id === id)!;
/** The five flower notes of the song keyboard (a pentatonic scale, so any tune sounds nice). */
export const FLOWERS: { color: string; freq: number }[] = [
  { color: "#ff6b8a", freq: 392 }, { color: "#ffb347", freq: 440 }, { color: "#ffe066", freq: 523.25 }, { color: "#7ad67a", freq: 587.33 }, { color: "#6fb4ff", freq: 659.25 },
];
export const MOVES: Move[] = ["hop", "spin", "wiggle"];
/** A dance (3 moves) or a tune (3 notes, 0..4). Seeded so the same friend asks the same thing on a visit. */
export const danceFor = (rnd = Math.random): Move[] => [0, 1, 2].map(() => MOVES[Math.floor(rnd() * 3)]);
export const tuneFor = (rnd = Math.random): number[] => { const t = [Math.floor(rnd() * 5)]; while (t.length < 3) { const n = Math.floor(rnd() * 5); if (n !== t[t.length - 1]) t.push(n); } return t; };
/** How a girl befriends a critter: Violet (3) never needs the song keyboard; a song friend asks her for a dance instead. */
export const howFor = (c: CritterDef, profile: ProfileId): Befriend => (profile === "violet" && c.how === "song" ? "dance" : c.how);

/** Berry bushes along the hollow. `needs` marks the bonus spots past the pond (swim) or the log (hop); everyone else's berries are open. */
export interface BerrySpot { id: number; x: number; z: number; needs?: Ability }
export const BERRIES: BerrySpot[] = [
  { id: 0, x: 1.5, z: 1.2 }, { id: 1, x: 3, z: -1.4 }, { id: 2, x: 7, z: 1.4 }, { id: 3, x: 8.6, z: -1.2 }, { id: 4, x: 10.5, z: 1.5 },
  { id: 5, x: 15.5, z: -1.3 }, { id: 6, x: 17, z: 1.2 }, { id: 7, x: 19, z: -1.5 }, { id: 8, x: 23, z: 1.3 }, { id: 9, x: 24.5, z: -1.2 },
  { id: 10, x: 11.2, z: -2.6, needs: "swim" }, { id: 11, x: 18, z: -2.8, needs: "hop" },
];
export const WORLD = { minX: -3, maxX: 28, minZ: -2, maxZ: 2, pond: { x: 11, z: -1.9, r: 1.4 }, log: { x: 18, z: -2.0 }, gateX: 27, mirror: { x: -1.6, z: -1.2 }, nest: { x: 1.2, z: -1.6 } };

// ---- saves: their own key, one save per girl, so the main save is never touched
export interface HollowhatchSave {
  creature: CreatureSpec | null;
  berries: number;      // in her pouch (snacks use them)
  gathered: number;     // all berries ever gathered
  bud: number;          // berries since the last growth spurt (the bud meter)
  friends: CritterId[];
  names: Partial<Record<CritterId, string>>; // names Hazel gives her friends
  grown: number;        // growth spurts so far
  seenAbility: Ability[]; // abilities already announced
}
export const initialSave = (): HollowhatchSave => ({ creature: null, berries: 0, gathered: 0, bud: 0, friends: [], names: {}, grown: 0, seenAbility: [] });
export const KEY = "hwos:hollow";
type All = Partial<Record<ProfileId, Partial<HollowhatchSave>>>;
const loadAll = (): All => { try { const j = JSON.parse(localStorage.getItem(KEY) || "{}"); return j && typeof j === "object" ? j : {}; } catch { return {}; } };
/** Older or partial saves fill in missing fields with defaults. */
export const loadSave = (p: ProfileId): HollowhatchSave => {
  const s = { ...initialSave(), ...(loadAll()[p] ?? {}) };
  if (s.creature) s.creature = { ...freshCreature(s.creature.name || "Mimi"), ...s.creature, body: { ...freshCreature("x").body, ...s.creature.body, radii: { ...freshCreature("x").body.radii, ...(s.creature.body?.radii ?? {}) } } };
  return s;
};
export const writeSave = (p: ProfileId, s: HollowhatchSave) => { const all = loadAll(); all[p] = s; try { localStorage.setItem(KEY, JSON.stringify(all)); } catch { /* storage unavailable: play in memory */ } };
export const sisterOf = (p: ProfileId): ProfileId => (p === "hazel" ? "violet" : "hazel");
export const kidName = (p: ProfileId) => (p === "hazel" ? "Hazel" : "Violet");

/** Growth: progress only goes up. Returns the new save and whether a growth spurt happened. */
export const growthReady = (s: HollowhatchSave) => !!s.creature && s.creature.size < HOLLOWHATCH_TUNING.maxSize && s.bud >= HOLLOWHATCH_TUNING.growBerries && s.friends.length >= Math.min(CRITTERS.length, HOLLOWHATCH_TUNING.growFriends + s.grown);
export function gather(s: HollowhatchSave): HollowhatchSave { return { ...s, berries: s.berries + 1, gathered: s.gathered + 1, bud: Math.min(HOLLOWHATCH_TUNING.growBerries, s.bud + 1) }; }
export function grow(s: HollowhatchSave): HollowhatchSave {
  if (!growthReady(s) || !s.creature) return s;
  return { ...s, bud: 0, grown: s.grown + 1, creature: { ...s.creature, size: Math.min(5, s.creature.size + 1) as CreatureSpec["size"] } };
}
export const unlockedDrawers = (s: HollowhatchSave): Drawer[] => DRAWERS.filter((d) => !d.locked || s.grown >= 1).map((d) => d.id);
