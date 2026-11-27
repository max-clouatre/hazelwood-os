// Hazel's Cafe: levels, prices, money and customers. Every number for this cafe lives here (one table per system).
// Money is always whole cents (375 = $3.75) so the maths never meets floating point.
import { ANIMALS, FLAVORS, TOPPINGS } from "../cafe/data";
import type { AnimalId, Cup, DrinkSpec, ItemId, Topping } from "../cafe/data";
import { pick, rand, shuffle } from "../../lib/util";

// ---------------------------------------------------------------- money
export type Money = "p1" | "n5" | "d10" | "q25" | "b100" | "b500" | "b1000" | "b2000";
export const MONEY: Record<Money, { cents: number; name: string; coin: boolean }> = {
  p1: { cents: 1, name: "penny", coin: true },
  n5: { cents: 5, name: "nickel", coin: true },
  d10: { cents: 10, name: "dime", coin: true },
  q25: { cents: 25, name: "quarter", coin: true },
  b100: { cents: 100, name: "one dollar bill", coin: false },
  b500: { cents: 500, name: "five dollar bill", coin: false },
  b1000: { cents: 1000, name: "ten dollar bill", coin: false },
  b2000: { cents: 2000, name: "twenty dollar bill", coin: false },
};
/** Largest first: the order a cashier reaches for them. */
export const ALL_MONEY: Money[] = ["b2000", "b1000", "b500", "b100", "q25", "d10", "n5", "p1"];
export const sumMoney = (m: Money[]) => m.reduce((s, k) => s + MONEY[k].cents, 0);

/** $3.75 */
export const fmt = (c: number) => `$${Math.floor(c / 100)}.${String(c % 100).padStart(2, "0")}`;
/** 75¢ for small amounts, $3.75 otherwise (how a menu board writes it). */
export const fmtShort = (c: number) => (c < 100 ? `${c}¢` : fmt(c));
/** "3 dollars and 75 cents", for the voice. */
export function spoken(c: number) {
  const d = Math.floor(c / 100), ct = c % 100;
  const ds = d === 1 ? "1 dollar" : `${d} dollars`, cs = ct === 1 ? "1 cent" : `${ct} cents`;
  if (!d) return cs;
  return ct ? `${ds} and ${cs}` : ds;
}

/** Fewest pieces that make `c` from the drawer's kinds (the drawer always holds pennies at the top level, so this is exact). */
export function makeChange(c: number, drawer: Money[]): Money[] {
  const out: Money[] = [];
  let left = c;
  for (const m of ALL_MONEY) {
    if (drawer.indexOf(m) < 0) continue;
    while (left >= MONEY[m].cents) { out.push(m); left -= MONEY[m].cents; }
  }
  return left === 0 ? out : [];
}

// ---------------------------------------------------------------- the menu
/** Words for each item: what the menu board says, and how a customer asks for one or more. */
export const WORDS: Record<ItemId, { menu: string; one: string; many: string }> = {
  cocoa: { menu: "hot cocoa", one: "a hot cocoa", many: "hot cocoas" },
  juice: { menu: "orange juice", one: "an orange juice", many: "orange juices" },
  milk: { menu: "glass of milk", one: "a glass of milk", many: "glasses of milk" },
  lemonade: { menu: "lemonade", one: "a lemonade", many: "lemonades" },
  cookie: { menu: "cookie", one: "a cookie", many: "cookies" },
  donut: { menu: "donut", one: "a donut", many: "donuts" },
  cupcake: { menu: "cupcake", one: "a cupcake", many: "cupcakes" },
  croissant: { menu: "croissant", one: "a croissant", many: "croissants" },
  muffin: { menu: "blueberry muffin", one: "a blueberry muffin", many: "blueberry muffins" },
  pancakes: { menu: "stack of pancakes", one: "a stack of pancakes", many: "stacks of pancakes" },
  icecream: { menu: "ice cream cone", one: "an ice cream cone", many: "ice cream cones" },
  mydrink: { menu: "make-a-drink", one: "a drink", many: "drinks" },
};

const NUM = ["zero", "one", "two", "three", "four", "five"];

// ---------------------------------------------------------------- levels
export interface Level {
  id: number;
  name: string;
  blurb: string; // one line for the door
  need: number; // cafe stars to unlock
  prices: Partial<Record<ItemId, number>>; // cents; an item is on the menu only if it has a price
  customers: number; // per day
  maxLines: number; // different things in one order
  maxQty: number; // "two of", "three of"
  drinks: boolean; // custom drink orders (the make-a-drink step)
  tips: boolean;
  special: number; // cents off today's special, 0 = no specials
  pictures: boolean; // little pictures beside the words on the menu board
  lineTotals: boolean; // the ticket shows each line's price times quantity (helps with "two of")
  autoSpeak: boolean; // read every order aloud (she can always tap the speaker)
  drawer: Money[]; // what she can give change with
  payWith: Money[]; // bills customers pay with
  maxTotal: number; // keeps orders under the biggest bill
  smartPay: number; // chance a customer adds coins so the change comes out round (3.62 paid with 5.12)
}

export const LEVELS: Level[] = [
  {
    id: 1, name: "Lemonade Stand", blurb: "Whole dollars. Change in dollar bills.", need: 0,
    prices: { lemonade: 200, cookie: 100, juice: 200, donut: 100, muffin: 300, icecream: 300 },
    customers: 5, maxLines: 2, maxQty: 2, drinks: false, tips: false, special: 0,
    pictures: true, lineTotals: true, autoSpeak: true,
    drawer: ["b100", "b500"], payWith: ["b500", "b1000"], maxTotal: 1000, smartPay: 0,
  },
  {
    id: 2, name: "Bake Shop", blurb: "Quarters! Prices like $1.75.", need: 3,
    prices: { lemonade: 150, cookie: 75, juice: 125, donut: 100, muffin: 175, icecream: 250, cupcake: 225, croissant: 200 },
    customers: 5, maxLines: 2, maxQty: 2, drinks: false, tips: true, special: 0,
    pictures: true, lineTotals: true, autoSpeak: false,
    drawer: ["q25", "b100", "b500"], payWith: ["b500", "b1000"], maxTotal: 1000, smartPay: 0,
  },
  {
    id: 3, name: "Corner Cafe", blurb: "Dimes and nickels, specials, and drinks to make.", need: 8,
    prices: { lemonade: 135, cookie: 60, juice: 120, donut: 95, muffin: 185, icecream: 145, cupcake: 215, croissant: 170, cocoa: 240, milk: 90, pancakes: 325, mydrink: 275 },
    customers: 5, maxLines: 3, maxQty: 3, drinks: true, tips: true, special: 25,
    pictures: true, lineTotals: false, autoSpeak: false,
    drawer: ["n5", "d10", "q25", "b100", "b500", "b1000"], payWith: ["b500", "b1000", "b2000"], maxTotal: 2000, smartPay: 0,
  },
  {
    id: 4, name: "Grand Cafe", blurb: "Pennies, words-only menu, tricky payers.", need: 15,
    prices: { lemonade: 139, cookie: 62, juice: 124, donut: 97, muffin: 188, icecream: 147, cupcake: 219, croissant: 173, cocoa: 245, milk: 89, pancakes: 329, mydrink: 299 },
    customers: 6, maxLines: 4, maxQty: 3, drinks: true, tips: true, special: 15,
    pictures: false, lineTotals: false, autoSpeak: false,
    drawer: ["p1", "n5", "d10", "q25", "b100", "b500", "b1000"], payWith: ["b500", "b1000", "b2000"], maxTotal: 2000, smartPay: 0.3,
  },
];
export const levelById = (id: number) => LEVELS.find((l) => l.id === id) ?? LEVELS[0];

export const HAZEL_CAFE_TUNING = {
  twoOfChance: 0.35, // a line asks for two or more of the same thing
  drinkChance: 0.35, // an order includes a made-up drink (levels with drinks)
  exactPayChance: 0.15, // the customer pays exactly (no change)
  tipChance: 0.55, // chance of a tip after a smooth sale
  tipChanceHelped: 0.3, // chance of a tip when hints were used (still a chance: nothing is punished)
  tips: [25, 50, 100], // cents
  firstCustomerLines: 1, // the first customer of a day keeps it simple
  perfectForTwoStars: 3, // customers served with no hints and no slips, for the 2nd cafe star
};

/** Today's prices: the level's prices with the special taken off one item. */
export function dayPrices(level: Level, special: ItemId | null): Partial<Record<ItemId, number>> {
  const p = { ...level.prices };
  if (special && p[special] !== undefined) p[special] = Math.max(5, (p[special] as number) - level.special);
  return p;
}
export const menuIds = (level: Level) => (Object.keys(level.prices) as ItemId[]);
export function pickSpecial(level: Level): ItemId | null {
  if (!level.special) return null;
  return pick(menuIds(level).filter((id) => id !== "mydrink" && (level.prices[id] as number) > level.special + 20));
}

// ---------------------------------------------------------------- customers
export interface Want { id: ItemId; qty: number; drink?: DrinkSpec }
export interface Order { who: AnimalId; wants: Want[]; text: string; pay: Money[] }

const CUPS: Cup[] = ["glass", "mug"];
export function randomDrink(): DrinkSpec {
  const n = rand(3); // 0 to 2 toppings
  return { cup: pick(CUPS), flavor: pick(FLAVORS).id, tops: shuffle(TOPPINGS.map((t) => t.id)).slice(0, n) as Topping[] };
}
/** "a warm chocolate drink with marshmallows and a cherry" */
export function drinkWords(d: DrinkSpec) {
  const flavor = FLAVORS.find((f) => f.id === d.flavor)?.name ?? "";
  const base = `a ${d.cup === "mug" ? "warm" : "cold"} ${flavor} drink`;
  const tops = TOPPINGS.filter((t) => d.tops.indexOf(t.id) >= 0).map((t) => t.name);
  if (!tops.length) return `${base} with nothing on top`;
  return `${base} with ${tops.length < 2 ? tops[0] : `${tops.slice(0, -1).join(", ")} and ${tops[tops.length - 1]}`}`;
}
export const sameDrink = (a: DrinkSpec, b: DrinkSpec) =>
  a.cup === b.cup && a.flavor === b.flavor && a.tops.length === b.tops.length && a.tops.every((t) => b.tops.indexOf(t) >= 0);

export function wantWords(w: Want) {
  if (w.drink) return drinkWords(w.drink);
  return w.qty === 1 ? WORDS[w.id].one : `${NUM[w.qty]} ${WORDS[w.id].many}`;
}
const joinAnd = (parts: string[]) => (parts.length < 2 ? parts.join("") : `${parts.slice(0, -1).join(", ")} and ${parts[parts.length - 1]}`);

const HELLOS = ["Hi Hazel!", "Hello!", "Good morning!", "Hi there!", "Hello, Hazel!"];
const ASKS: [string, string][] = [["Can I have", "please?"], ["May I have", "please?"], ["I would like", "please."], ["Could I get", "please?"]];
export function orderText(wants: Want[]) {
  const [ask, end] = pick(ASKS);
  return `${pick(HELLOS)} ${ask} ${joinAnd(wants.map(wantWords))}, ${end}`;
}

export const orderTotal = (wants: Want[], prices: Partial<Record<ItemId, number>>) =>
  wants.reduce((s, w) => s + (prices[w.id] ?? 0) * w.qty, 0);

/** How the customer pays: usually the smallest bill that covers it; sometimes exact; at the top level sometimes extra coins for round change. */
export function payFor(total: number, level: Level): Money[] {
  const T = HAZEL_CAFE_TUNING;
  const exact = makeChange(total, ALL_MONEY);
  if (Math.random() < T.exactPayChance && exact.length && exact.length <= 7) return exact;
  const bills = [...level.payWith].sort((a, b) => MONEY[a].cents - MONEY[b].cents);
  const bill = bills.find((b) => MONEY[b].cents > total) ?? bills[bills.length - 1];
  const pay: Money[] = [bill];
  if (MONEY[bill].cents <= total) { // bigger than the biggest bill: add another bill
    pay.push(bills.find((b) => MONEY[b].cents + MONEY[bill].cents > total) ?? bill);
  }
  if (level.smartPay && Math.random() < level.smartPay) {
    const extra = total % 25; // pay those cents too, so the change is quarters and up
    if (extra) pay.push(...makeChange(extra, ALL_MONEY));
  }
  return pay;
}

/** A new customer for this level. `n` is how many she has served today (the first one is simple). */
export function makeOrder(level: Level, prices: Partial<Record<ItemId, number>>, n: number, last?: AnimalId): Order {
  const T = HAZEL_CAFE_TUNING;
  const who = pick(ANIMALS.filter((a) => a.id !== last)).id;
  const foods = menuIds(level).filter((id) => id !== "mydrink");
  let wants: Want[] = [];
  for (let tries = 0; tries < 40; tries++) {
    const lines = n === 0 ? T.firstCustomerLines : 1 + rand(level.maxLines);
    const withDrink = level.drinks && n > 0 && Math.random() < T.drinkChance;
    const ids = shuffle(foods).slice(0, withDrink ? Math.max(0, lines - 1) : lines);
    wants = ids.map((id) => ({ id, qty: Math.random() < T.twoOfChance ? 2 + rand(level.maxQty - 1) : 1 }));
    if (withDrink) wants.push({ id: "mydrink", qty: 1, drink: randomDrink() });
    if (orderTotal(wants, prices) < level.maxTotal) break;
  }
  const total = orderTotal(wants, prices);
  return { who, wants, text: orderText(wants), pay: payFor(total, level) };
}

// ---------------------------------------------------------------- the ticket
export interface Line { key: number; id: ItemId; drink?: DrinkSpec }
export interface Row { id: ItemId; qty: number; drink?: DrinkSpec; keys: number[] }
/** Same item on one row; made drinks stay a row each. */
export function rows(t: Line[]): Row[] {
  const out: Row[] = [];
  for (const l of t) {
    const r = l.id !== "mydrink" ? out.find((x) => x.id === l.id) : undefined;
    if (r) { r.qty++; r.keys.push(l.key); } else out.push({ id: l.id, qty: 1, drink: l.drink, keys: [l.key] });
  }
  return out;
}
export const ticketTotal = (t: Line[], prices: Partial<Record<ItemId, number>>) => t.reduce((s, l) => s + (prices[l.id] ?? 0), 0);

/** The first way the ticket differs from what the customer asked for, in the customer's words; null when it matches. */
export function checkTicket(wants: Want[], t: Line[]): string | null {
  for (const w of wants) {
    if (w.drink) continue;
    const have = t.filter((l) => l.id === w.id).length;
    if (have !== w.qty) {
      if (!have) return `I asked for ${wantWords(w)}.`;
      return `I asked for ${wantWords(w)}, and I see ${have === 1 ? WORDS[w.id].one.replace(/^an? /, "one ") : `${NUM[have] ?? have} ${WORDS[w.id].many}`}.`;
    }
  }
  const extra = t.find((l) => l.id !== "mydrink" && !wants.some((w) => w.id === l.id));
  if (extra) return `I didn't ask for ${WORDS[extra.id].one}.`;
  const wantDrinks = wants.filter((w) => w.drink);
  const madeDrinks = t.filter((l) => l.id === "mydrink");
  if (madeDrinks.length > wantDrinks.length) return wantDrinks.length ? "I only asked for one drink." : "I didn't ask for a drink.";
  for (const w of wantDrinks) {
    if (!madeDrinks.some((l) => l.drink && sameDrink(l.drink, w.drink!))) return `My drink should be ${drinkWords(w.drink!)}.`;
  }
  return null;
}

/** What is wrong with a made drink, as a short hint (null = perfect). */
export function drinkHint(want: DrinkSpec, made: DrinkSpec): string | null {
  if (want.cup !== made.cup) return want.cup === "mug" ? "I'd like it warm, in a mug." : "I'd like it cold, in a glass.";
  if (want.flavor !== made.flavor) return `The flavor should be ${FLAVORS.find((f) => f.id === want.flavor)?.name}.`;
  const name = (id: Topping) => TOPPINGS.find((t) => t.id === id)?.name ?? "";
  const missingTop = want.tops.find((t) => made.tops.indexOf(t) < 0);
  if (missingTop) return `Can it have ${name(missingTop)} on top?`;
  const extraTop = made.tops.find((t) => want.tops.indexOf(t) < 0);
  if (extraTop) return `No ${name(extraTop).replace(/^an? /, "")}, please.`;
  return null;
}

// ---------------------------------------------------------------- the day
export interface DayResult { served: number; perfect: number; sales: number; tips: number }
/** Cafe stars for a day: one for opening, one for a few smooth sales, one for a whole smooth day. Never zero. */
export function dayStars(r: DayResult, customers: number) {
  return 1 + (r.perfect >= HAZEL_CAFE_TUNING.perfectForTwoStars ? 1 : 0) + (r.perfect >= customers ? 1 : 0);
}
export const unlocked = (cafeStars: number) => LEVELS.filter((l) => cafeStars >= l.need).map((l) => l.id);

/** Next denomination a cashier would hand over, counting up from `counted` to `paid`. */
export function nextPiece(counted: number, paid: number, drawer: Money[]): Money | null {
  const left = paid - counted;
  if (left <= 0) return null;
  for (const m of ALL_MONEY) if (drawer.indexOf(m) >= 0 && MONEY[m].cents <= left) return m;
  return null;
}
