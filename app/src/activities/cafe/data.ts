// Violet's Cafe: menu, money and customers. All numbers for the cafe live here (one table per system).
import { pick, rand, shuffle } from "../../lib/util";

export type ItemId =
  | "cocoa" | "juice" | "milk" | "lemonade"
  | "cookie" | "donut" | "cupcake" | "croissant" | "muffin" | "pancakes" | "icecream"
  | "mydrink";

export interface MenuItem { id: ItemId; name: string; price: number; tile: string }

/** Prices are whole dollars, 1 to 3, so totals stay small enough to count on fingers and coins. */
export const MENU: MenuItem[] = [
  { id: "cocoa", name: "hot cocoa", price: 2, tile: "#f7d9c4" },
  { id: "juice", name: "orange juice", price: 1, tile: "#ffe0b0" },
  { id: "milk", name: "milk", price: 1, tile: "#d8ecf7" },
  { id: "lemonade", name: "lemonade", price: 2, tile: "#fff2a8" },
  { id: "cookie", name: "cookie", price: 1, tile: "#f3e2c4" },
  { id: "donut", name: "donut", price: 2, tile: "#fbd3e0" },
  { id: "cupcake", name: "cupcake", price: 3, tile: "#f6d0ec" },
  { id: "croissant", name: "croissant", price: 2, tile: "#fae6b8" },
  { id: "muffin", name: "blueberry muffin", price: 2, tile: "#dcd8f5" },
  { id: "pancakes", name: "pancakes", price: 3, tile: "#f8e1b5" },
  { id: "icecream", name: "ice cream", price: 2, tile: "#d6f0e4" },
  { id: "mydrink", name: "make a drink", price: 3, tile: "#e9dcf7" },
];
export const itemById = (id: ItemId) => MENU.find((m) => m.id === id)!;

export const CAFE_TUNING = {
  maxTicket: 8, // items on one order, keeps totals at or under 20
  changeFrom: 4, // animal friends start paying with a 5 bill (and want change) after this many served
  twoItemsFrom: 2, // animal friends order two things after this many served
  threeItemsFrom: 6,
  maxAnimalTotal: 6,
};

// ---- Make-a-drink ----
export type Cup = "glass" | "mug";
export interface Flavor { id: string; name: string; color: string }
export const FLAVORS: Flavor[] = [
  { id: "choc", name: "chocolate", color: "#8a5436" },
  { id: "straw", name: "strawberry", color: "#f08fb0" },
  { id: "blue", name: "blueberry", color: "#7d95e6" },
  { id: "mint", name: "mint", color: "#86d6ac" },
  { id: "orange", name: "orange", color: "#f5a142" },
  { id: "vanilla", name: "vanilla", color: "#f7e3b0" },
];
export type Topping = "whip" | "sprinkles" | "marsh" | "cherry" | "straw";
export const TOPPINGS: { id: Topping; name: string }[] = [
  { id: "whip", name: "whipped cream" },
  { id: "sprinkles", name: "sprinkles" },
  { id: "marsh", name: "marshmallows" },
  { id: "cherry", name: "a cherry" },
  { id: "straw", name: "a straw" },
];
export interface DrinkSpec { cup: Cup; flavor: string; tops: Topping[] }
export const DEFAULT_DRINK: DrinkSpec = { cup: "glass", flavor: "straw", tops: ["whip", "cherry"] };
export const flavorOf = (id: string) => FLAVORS.find((f) => f.id === id) ?? FLAVORS[0];

const joinWords = (w: string[]) => (w.length < 2 ? w.join("") : `${w.slice(0, -1).join(", ")} and ${w[w.length - 1]}`);
export function drinkName(d: DrinkSpec) {
  const base = `${flavorOf(d.flavor).name} ${d.cup === "mug" ? "warm drink" : "cold drink"}`;
  const tops = TOPPINGS.filter((t) => d.tops.includes(t.id)).map((t) => t.name);
  return tops.length ? `${base} with ${joinWords(tops)}` : base;
}

// ---- Money ----
export type MoneyKind = "c1" | "b5" | "b10";
export const MONEY: Record<MoneyKind, { value: number; name: string }> = {
  c1: { value: 1, name: "one dollar" },
  b5: { value: 5, name: "five dollars" },
  b10: { value: 10, name: "ten dollars" },
};
export const sumMoney = (m: MoneyKind[]) => m.reduce((s, k) => s + MONEY[k].value, 0);
export const dollars = (n: number) => `${n} ${n === 1 ? "dollar" : "dollars"}`;

// ---- Ticket ----
export interface Line { key: number; id: ItemId; drink?: DrinkSpec }
export const ticketTotal = (t: Line[]) => t.reduce((s, l) => s + itemById(l.id).price, 0);
/** Group the same item into one row (made drinks stay one row each). */
export function groupLines(t: Line[]) {
  const rows: { id: ItemId; n: number; drink?: DrinkSpec; keys: number[] }[] = [];
  for (const l of t) {
    const r = l.id !== "mydrink" ? rows.find((x) => x.id === l.id) : undefined;
    if (r) { r.n++; r.keys.push(l.key); } else rows.push({ id: l.id, n: 1, drink: l.drink, keys: [l.key] });
  }
  return rows;
}

// ---- Animal friends (pretend customers when no grown-up is playing) ----
export type AnimalId = "bunny" | "bear" | "kitty" | "puppy" | "fox" | "panda";
export const ANIMALS: { id: AnimalId; name: string }[] = [
  { id: "bunny", name: "Bunny" }, { id: "bear", name: "Bear" }, { id: "kitty", name: "Kitty" },
  { id: "puppy", name: "Puppy" }, { id: "fox", name: "Fox" }, { id: "panda", name: "Panda" },
];

export interface AnimalOrder { animal: AnimalId; want: ItemId[]; pay: MoneyKind[] }

/** A new pretend customer. Orders grow from one item to three as she serves more friends; later some pay with a 5 bill. */
export function makeOrder(served: number, last?: AnimalId): AnimalOrder {
  const T = CAFE_TUNING;
  const animal = pick(ANIMALS.filter((a) => a.id !== last)).id;
  const n = served < T.twoItemsFrom ? 1 : served < T.threeItemsFrom ? 2 : 1 + rand(3);
  const pool = MENU.filter((m) => m.id !== "mydrink");
  let want: ItemId[] = [];
  for (let tries = 0; tries < 30; tries++) {
    want = shuffle(pool).slice(0, n).map((m) => m.id);
    if (want.reduce((s, id) => s + itemById(id).price, 0) <= T.maxAnimalTotal) break;
  }
  const total = want.reduce((s, id) => s + itemById(id).price, 0);
  const withChange = served >= T.changeFrom && total < 5 && Math.random() < 0.5;
  const pay: MoneyKind[] = withChange ? ["b5"] : total >= 5 && Math.random() < 0.5 ? ["b5", ...Array<MoneyKind>(total - 5).fill("c1")] : Array<MoneyKind>(total).fill("c1");
  return { animal, want, pay };
}

/** Which of the wanted items are not on the ticket yet (each wanted item counts once). */
export function missing(want: ItemId[], t: Line[]) {
  const have = t.map((l) => l.id);
  const out: ItemId[] = [];
  for (const w of want) { const i = have.indexOf(w); if (i >= 0) have.splice(i, 1); else out.push(w); }
  return out;
}
