import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { Burst } from "../../components/Burst";
import { chime, oops } from "../../lib/audio";
import { say } from "../../lib/speech";
import { addStar } from "../../lib/store";
import type { ProfileId } from "../../lib/store";
import { AnimalFace, Awning, Drink, GrownUpFace, ItemArt, MoneyArt, RegisterIcon, ToppingIcon } from "./Art";
import {
  ANIMALS, CAFE_TUNING, DEFAULT_DRINK, FLAVORS, MENU, MONEY, TOPPINGS,
  dollars, drinkName, groupLines, itemById, makeOrder, missing, sumMoney, ticketTotal,
} from "./data";
import type { AnimalOrder, Cup, DrinkSpec, ItemId, Line, MoneyKind, Topping } from "./data";
import { chaChing, clink, ding, drawer, printer } from "./sound";

type Mode = "grownup" | "animals";
type Phase = "order" | "pay" | "change" | "receipt";

const NAMES: Record<ProfileId, string> = { violet: "Violet", hazel: "Hazel" };

function useScreen() {
  const get = () => ({ wide: window.innerWidth >= window.innerHeight, short: window.innerHeight < 560 });
  const [s, set] = useState(get);
  useEffect(() => {
    const f = () => set(get());
    window.addEventListener("resize", f);
    return () => window.removeEventListener("resize", f);
  }, []);
  return s;
}

const animalName = (id: string) => ANIMALS.find((a) => a.id === id)?.name ?? "Friend";
const listNames = (ids: ItemId[]) => {
  const w = ids.map((id) => `a ${itemById(id).name}`).map((s) => s.replace(/^a ([aeiou])/, "an $1"));
  return w.length < 2 ? w.join("") : `${w.slice(0, -1).join(", ")} and ${w[w.length - 1]}`;
};

/** Gold dots under a number, so a total can be counted, not only read. */
function Dots({ n, size = "h-4 w-4", max = 20 }: { n: number; size?: string; max?: number }) {
  return (
    <div className="flex flex-wrap justify-center" aria-hidden>
      {Array.from({ length: Math.min(n, max) }, (_, i) => (
        <span key={i} className={`m-0.5 inline-block rounded-full border-2 border-ink bg-mustard ${size}`} />
      ))}
    </div>
  );
}

function PriceTag({ n }: { n: number }) {
  return (
    <span className="absolute right-1 top-1 flex h-9 w-9 items-center justify-center rounded-full border-[3px] border-ink bg-mustard text-xl font-bold text-ink">{n}</span>
  );
}

/** Violet's Cafe: she is the cashier. A grown-up (or a pretend animal friend) orders, pays with play money, and gets change and a receipt. */
export default function Cafe({ profile }: { profile: ProfileId }) {
  const kid = NAMES[profile];
  const { wide, short } = useScreen();
  const [mode, setMode] = useState<Mode | null>(null);
  const [phase, setPhase] = useState<Phase>("order");
  const [ticket, setTicket] = useState<Line[]>([]);
  const [tray, setTray] = useState<MoneyKind[]>([]);
  const [given, setGiven] = useState<MoneyKind[]>([]);
  const [order, setOrder] = useState<AnimalOrder | null>(null);
  const [served, setServed] = useState(0);
  const [builder, setBuilder] = useState<DrinkSpec | null>(null);
  const [shake, setShake] = useState<string | null>(null);
  const [party, setParty] = useState(0);
  const keyRef = useRef(1);
  const timers = useRef<number[]>([]);
  const later = (fn: () => void, ms: number) => { timers.current.push(window.setTimeout(fn, ms)); };
  const clearTimers = () => { timers.current.forEach((t) => window.clearTimeout(t)); timers.current = []; };
  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);

  const total = ticketTotal(ticket);
  const paid = sumMoney(tray);
  const changeDue = Math.max(0, paid - total);
  const changeGiven = sumMoney(given);

  const wiggle = (id: string) => { setShake(id); later(() => setShake(null), 400); };

  const newCustomer = (n = served, last?: AnimalOrder["animal"]) => {
    const o = makeOrder(n, last);
    setOrder(o);
    later(() => say(`Hello! Can I have ${listNames(o.want)}, please?`), 350);
  };

  const reset = () => { setTicket([]); setTray([]); setGiven([]); setPhase("order"); };

  const open = (m: Mode) => {
    clearTimers(); chime(); reset(); setMode(m);
    if (m === "animals") newCustomer(served);
    else say(`${kid}'s Cafe is open! What would you like?`);
  };

  // ---------- taking the order ----------
  const addLine = (id: ItemId, drink?: DrinkSpec) => {
    const line: Line = { key: keyRef.current++, id, drink };
    setTicket((t) => [...t, line]);
    return line;
  };

  const tapItem = (id: ItemId) => {
    if (phase !== "order") return;
    if (mode === "animals" && order) {
      const need = missing(order.want, ticket);
      if (need.indexOf(id) < 0) { oops(); wiggle(id); say(need.length ? `${animalName(order.animal)} wants ${listNames(need)}.` : "That's everything! Tap pay."); return; }
      ding(); addLine(id);
      const left = need.filter((_, i) => i !== need.indexOf(id));
      if (left.length) say(`${itemById(id).name}!`);
      else { chime(); say(`That's everything! ${dollars(total + itemById(id).price)}, please.`); }
      return;
    }
    if (ticket.length >= CAFE_TUNING.maxTicket) { oops(); wiggle(id); say("The order is full!"); return; }
    if (id === "mydrink") { setBuilder({ ...DEFAULT_DRINK, tops: [...DEFAULT_DRINK.tops] }); say("Make a drink! Pick a cup."); return; }
    ding(); addLine(id);
    const it = itemById(id);
    say(`${it.name}! ${dollars(it.price)}.`);
  };

  const removeOne = (keys: number[], id: ItemId) => {
    const k = keys[keys.length - 1];
    setTicket((t) => t.filter((l) => l.key !== k));
    say(`No more ${itemById(id).name}.`);
  };

  const toPay = () => {
    if (!ticket.length) { oops(); say("Tap the yummy things to make an order!"); return; }
    if (mode === "animals" && order && missing(order.want, ticket).length) {
      oops(); say(`${animalName(order.animal)} still wants ${listNames(missing(order.want, ticket))}.`); return;
    }
    setPhase("pay"); setTray([]); setGiven([]);
    if (mode === "animals" && order) {
      say(`That's ${dollars(total)}. Here you go!`);
      let run = 0;
      order.pay.forEach((m, i) => {
        run += MONEY[m].value; const sum = run;
        later(() => { setTray((t) => [...t, m]); clink(m !== "c1"); say(`${sum}`, 1); }, 1900 + i * 750);
      });
    } else {
      say(`That's ${dollars(total)}, please!`);
    }
  };

  // ---------- paying ----------
  const putMoney = (m: MoneyKind) => {
    if (phase !== "pay" || mode !== "grownup") return;
    if (tray.length >= 30) return;
    clink(m !== "c1");
    setTray((t) => [...t, m]);
    say(`${paid + MONEY[m].value}`, 1);
  };
  const takeMoney = (i: number) => {
    if (phase !== "pay" || mode !== "grownup") return;
    setTray((t) => t.filter((_, j) => j !== i));
  };

  const ringUp = () => {
    if (phase !== "pay") return;
    if (paid < total) { oops(); say(`We need ${dollars(total - paid)} more.`); return; }
    chaChing(); later(drawer, 350);
    if (paid > total) {
      setPhase("change");
      later(() => say(`Cha-ching! Now give back ${dollars(paid - total)} change.`), 700);
    } else {
      later(() => say("Cha-ching!"), 450);
      later(finish, 1300);
    }
  };

  // ---------- change ----------
  const giveChange = (m: MoneyKind) => {
    if (phase !== "change") return;
    const now = changeGiven + MONEY[m].value;
    if (now > changeDue) { oops(); wiggle(m); say(`Too much! Just ${dollars(changeDue - changeGiven)} more.`); return; }
    clink(m !== "c1");
    setGiven((g) => [...g, m]);
    if (now === changeDue) { chime(); say(`${now}! Here's your change.`); later(finish, 1300); }
    else say(`${now}`, 1);
  };

  // ---------- receipt ----------
  const finish = () => {
    setPhase("receipt");
    printer();
    addStar(profile);
    setParty((p) => p + 1);
    later(() => say(mode === "animals" && order ? `Yum! Thank you, ${kid}!` : `Thank you! Come again!`), 500);
  };

  const next = () => {
    reset();
    if (mode === "animals") { const n = served + 1; setServed(n); newCustomer(n, order?.animal); }
    else say("Next order! What would you like?");
  };

  // ---------- make-a-drink ----------
  const setCup = (cup: Cup) => { if (builder) { setBuilder({ ...builder, cup }); say(cup === "mug" ? "A warm mug!" : "A cold glass!"); } };
  const setFlavor = (id: string) => { if (builder) { setBuilder({ ...builder, flavor: id }); say(FLAVORS.find((f) => f.id === id)?.name ?? ""); } };
  const toggleTop = (t: Topping) => {
    if (!builder) return;
    const on = builder.tops.indexOf(t) >= 0;
    setBuilder({ ...builder, tops: on ? builder.tops.filter((x) => x !== t) : [...builder.tops, t] });
    const n = TOPPINGS.find((x) => x.id === t)?.name ?? "";
    say(on ? `No ${n.replace(/^an? /, "")}.` : `${n.replace(/^an? /, "")}!`);
  };
  const addDrink = () => {
    if (!builder) return;
    ding(); addLine("mydrink", builder);
    say(`${drinkName(builder)}! 3 dollars.`);
    setBuilder(null);
  };

  // ================= screens =================
  if (!mode) return <Door kid={kid} onPick={open} short={short} />;

  const bar = (
    <div className="flex items-center justify-between gap-2 px-1 pb-2">
      <button onClick={() => { clearTimers(); setMode(null); setBuilder(null); }} aria-label="Cafe door"
        className="rounded-full bg-white px-4 py-1 text-lg font-bold text-ink shadow active:scale-95">
        <span className="emoji">🚪</span> Door
      </button>
      <span className="rounded-full bg-black/30 px-3 py-1 text-lg font-bold" aria-label="Friends served">
        {mode === "animals" ? `${served} served` : "Grown-up orders"}
      </span>
    </div>
  );

  let body: ReactNode;
  if (phase === "order") {
    const grid = <MenuGrid wide={wide} onTap={tapItem} shake={shake} />;
    const side = mode === "animals" && order
      ? <Customer order={order} ticket={ticket} total={total} wide={wide} short={short} onPay={toPay} />
      : <Ticket ticket={ticket} total={total} wide={wide} short={short} onRemove={removeOne} onClear={() => { setTicket([]); say("All clear!"); }} onPay={toPay} />;
    body = wide
      ? <div className="flex min-h-0 flex-1 gap-3"><div className="min-h-0 min-w-0 flex-1">{grid}</div><div className="flex w-60 shrink-0 flex-col">{side}</div></div>
      : <div className="flex min-h-0 flex-1 flex-col gap-3"><div className="min-h-0 flex-1">{grid}</div><div className="shrink-0">{side}</div></div>;
  } else if (phase === "receipt") {
    body = <Receipt ticket={ticket} total={total} paid={paid} change={changeDue} kid={kid} who={mode === "animals" && order ? order.animal : null} wide={wide} onNext={next} />;
  } else {
    const reg = <Register total={total} open={phase === "change"} onRing={ringUp} onGive={giveChange} shake={shake} short={short} ready={paid >= total} />;
    const side = (
      <PayPanel phase={phase} mode={mode} order={order} tray={tray} paid={paid} total={total} given={given} changeDue={changeDue} changeGiven={changeGiven}
        onPut={putMoney} onTake={takeMoney} wide={wide} short={short} />
    );
    body = wide
      ? <div className="flex min-h-0 flex-1 gap-3"><div className="flex min-h-0 min-w-0 flex-1 items-center justify-center">{reg}</div><div className="flex w-72 shrink-0 flex-col">{side}</div></div>
      : <div className="flex min-h-0 flex-1 flex-col gap-3"><div className="flex min-h-0 flex-1 items-center justify-center">{reg}</div><div className="shrink-0">{side}</div></div>;
  }

  return (
    <div className="relative flex h-full flex-col px-3 pb-3" data-testid="cafe" data-phase={phase}>
      {bar}
      {body}
      {builder && <DrinkBuilder d={builder} wide={wide} onCup={setCup} onFlavor={setFlavor} onTop={toggleTop} onAdd={addDrink} onClose={() => setBuilder(null)} />}
      {party > 0 && phase === "receipt" && <Burst key={party} emojis={["⭐", "💖", "✨"]} />}
    </div>
  );
}

// ---------------------------------------------------------------------------------------------

function Door({ kid, onPick, short }: { kid: string; onPick: (m: Mode) => void; short: boolean }) {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-4 px-4 pb-4">
      <div className="w-full max-w-xl">
        <div className={short ? "h-12" : "h-20"}><Awning /></div>
        <div className="rounded-b-3xl border-[3px] border-t-0 border-ink bg-cream px-4 py-3 text-center text-ink">
          <p className={`${short ? "text-3xl" : "text-5xl"} font-bold`}>{kid}'s Cafe</p>
          <p className="text-xl font-bold text-berry">Open!</p>
        </div>
      </div>
      <div className="flex w-full max-w-xl gap-4">
        <button onClick={() => onPick("grownup")} data-testid="mode-grownup"
          className="anim-pop flex flex-1 flex-col items-center rounded-[2rem] bg-[#6fb4d6] p-3 text-ink shadow-xl active:scale-95">
          <span className={`block ${short ? "h-16 w-16" : "h-24 w-24"}`}><GrownUpFace /></span>
          <span className="text-2xl font-bold">A grown-up orders</span>
        </button>
        <button onClick={() => onPick("animals")} data-testid="mode-animals" style={{ animationDelay: "80ms" }}
          className="anim-pop flex flex-1 flex-col items-center rounded-[2rem] bg-[#f4a0bd] p-3 text-ink shadow-xl active:scale-95">
          <span className="flex">
            <span className={`block ${short ? "h-16 w-16" : "h-24 w-24"}`}><AnimalFace id="bunny" /></span>
            <span className={`-ml-4 block ${short ? "h-16 w-16" : "h-24 w-24"}`}><AnimalFace id="bear" /></span>
          </span>
          <span className="text-2xl font-bold">Animal friends</span>
        </button>
      </div>
    </div>
  );
}

function MenuGrid({ wide, onTap, shake }: { wide: boolean; onTap: (id: ItemId) => void; shake: string | null }) {
  const cols = wide ? 4 : 3;
  const rows = Math.ceil(MENU.length / cols);
  return (
    <div className="grid h-full w-full gap-2" data-testid="menu"
      style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`, gridTemplateRows: `repeat(${rows}, minmax(0, 1fr))` }}>
      {MENU.map((m, i) => (
        <button key={m.id} onClick={() => onTap(m.id)} aria-label={m.name} data-item={m.id}
          style={{ backgroundColor: m.tile, animationDelay: `${i * 30}ms` }}
          className={`anim-pop relative min-h-0 min-w-0 overflow-hidden rounded-3xl p-2 shadow-lg active:scale-95 ${shake === m.id ? "anim-shake" : ""}`}>
          <div style={{ position: "absolute", top: 8, left: 8, right: 8, bottom: 8 }}><ItemArt id={m.id} /></div>
          <PriceTag n={m.price} />
        </button>
      ))}
    </div>
  );
}

function Ticket({ ticket, total, wide, short, onRemove, onClear, onPay }: {
  ticket: Line[]; total: number; wide: boolean; short: boolean;
  onRemove: (keys: number[], id: ItemId) => void; onClear: () => void; onPay: () => void;
}) {
  const rows = groupLines(ticket);
  const lines = (
    <div className={wide ? "flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto" : "flex min-w-0 flex-1 gap-1 overflow-x-auto"} data-testid="ticket">
      {rows.length === 0 && <p className="m-auto px-2 text-center text-lg text-ink/60">Tap the food to take an order</p>}
      {rows.map((r) => (
        <button key={r.keys[0]} onClick={() => onRemove(r.keys, r.id)} aria-label={`Remove ${itemById(r.id).name}`}
          className={`anim-pop flex shrink-0 items-center gap-1 rounded-2xl bg-white px-1 text-ink active:scale-95 ${wide ? "" : "flex-col py-1"}`}>
          <span className={`block shrink-0 ${short ? "h-10 w-10" : "h-12 w-12"}`}><ItemArt id={r.id} drink={r.drink} /></span>
          <span className="text-2xl font-bold">{r.n > 1 ? `x${r.n}` : ""}</span>
          {wide && <span className="ml-auto pr-2 text-xl font-bold text-plum">{itemById(r.id).price * r.n}</span>}
        </button>
      ))}
    </div>
  );
  const totalBox = (
    <div className="flex flex-col items-center">
      <span className="text-lg font-bold text-ink/70">Total</span>
      <span className="text-5xl font-bold leading-none text-ink" data-testid="total">{total}</span>
      <div className="mt-1 max-w-[11rem]"><Dots n={total} size="h-3.5 w-3.5" /></div>
    </div>
  );
  const pay = (
    <button onClick={onPay} data-testid="pay" aria-label="Pay"
      className={`flex items-center justify-center gap-2 rounded-3xl bg-[#5aa84a] px-3 py-2 text-2xl font-bold text-white shadow-lg active:scale-95 ${ticket.length ? "anim-bob" : ""}`}>
      <span className="block h-10 w-10"><RegisterIcon /></span> Pay
    </button>
  );
  const clear = (
    <button onClick={onClear} aria-label="Clear order" className="rounded-2xl bg-white px-3 py-1 text-lg font-bold text-ink shadow active:scale-95">
      <span className="emoji">🧽</span> Clear
    </button>
  );
  return wide ? (
    <div className="flex h-full min-h-0 flex-col gap-2 rounded-3xl bg-cream p-2 text-ink shadow-lg">
      {!short && <p className="text-center text-2xl font-bold">Order</p>}
      {lines}
      {totalBox}
      {pay}
      {ticket.length > 0 && clear}
    </div>
  ) : (
    <div className="flex items-center gap-2 rounded-3xl bg-cream p-2 text-ink shadow-lg">
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        {lines}
        {ticket.length > 0 && <div className="self-start">{clear}</div>}
      </div>
      <div className="flex shrink-0 flex-col items-center gap-1">{totalBox}{pay}</div>
    </div>
  );
}

function Customer({ order, ticket, total, wide, short, onPay }: { order: AnimalOrder; ticket: Line[]; total: number; wide: boolean; short: boolean; onPay: () => void }) {
  const need = missing(order.want, ticket);
  // which wanted items are already on the tray (each counts once)
  const needLeft = [...need];
  const done = order.want.map((w) => { const i = needLeft.indexOf(w); if (i >= 0) { needLeft.splice(i, 1); return false; } return true; });
  const complete = need.length === 0;
  const face = <span className={`block shrink-0 ${wide ? (short ? "h-20 w-20" : "h-28 w-28") : "h-20 w-20"}`}><AnimalFace id={order.animal} happy={complete} /></span>;
  const bubble = (
    <div className="relative flex flex-wrap items-center justify-center gap-1 rounded-3xl border-[3px] border-ink bg-white p-2" data-testid="bubble">
      {order.want.map((w, i) => (
        <span key={i} data-want={w} className={`relative block ${short ? "h-12 w-12" : "h-16 w-16"} ${done[i] ? "" : "opacity-50"}`}>
          <ItemArt id={w} />
          {done[i] && <span className="anim-pop absolute -right-1 -top-1 flex h-6 w-6 items-center justify-center rounded-full border-2 border-ink bg-[#5aa84a] text-sm font-bold text-white">✓</span>}
        </span>
      ))}
    </div>
  );
  const pay = (
    <button onClick={onPay} data-testid="pay" aria-label="Pay"
      className={`flex items-center justify-center gap-2 rounded-3xl bg-[#5aa84a] px-3 py-2 text-2xl font-bold text-white shadow-lg active:scale-95 ${complete ? "anim-bob" : "opacity-60"}`}>
      <span className="block h-10 w-10"><RegisterIcon /></span> Pay {complete ? total : ""}
    </button>
  );
  return wide ? (
    <div className="flex h-full min-h-0 flex-col items-center justify-center gap-2 rounded-3xl bg-cream p-2 text-ink shadow-lg">
      <p className="text-xl font-bold">{animalName(order.animal)} wants</p>
      {face}{bubble}
      {complete && <Dots n={total} size="h-4 w-4" />}
      {pay}
    </div>
  ) : (
    <div className="flex items-center gap-2 rounded-3xl bg-cream p-2 text-ink shadow-lg">
      {face}
      <div className="min-w-0 flex-1">{bubble}</div>
      <div className="shrink-0">{pay}</div>
    </div>
  );
}

function Register({ total, open, onRing, onGive, shake, short, ready }: {
  total: number; open: boolean; onRing: () => void; onGive: (m: MoneyKind) => void; shake: string | null; short: boolean; ready: boolean;
}) {
  return (
    <div className="flex w-full max-w-md flex-col items-center" data-testid="register">
      <div className={`rounded-2xl border-[3px] border-ink bg-pine px-6 font-bold text-[#b8f5c8] ${short ? "py-0 text-4xl" : "py-1 text-6xl"}`} data-testid="display">
        <span className="opacity-70">$</span>{total}
      </div>
      <div className={`-mt-1 w-full rounded-3xl bg-berry shadow-lg ${short ? "p-2" : "p-3"}`}>
        <div className="mx-auto mb-2 grid max-w-[14rem] grid-cols-6 gap-1" aria-hidden>
          {Array.from({ length: short ? 6 : 12 }, (_, i) => <span key={i} className="h-4 rounded-md border-2 border-ink bg-cream" />)}
        </div>
        <button onClick={onRing} data-testid="ring" disabled={open}
          className={`flex w-full items-center justify-center gap-2 rounded-2xl bg-[#5aa84a] font-bold text-white shadow-lg active:scale-95 ${short ? "py-1 text-2xl" : "py-3 text-3xl"} ${ready && !open ? "anim-bob" : ""}`}>
          <span className="emoji">🔔</span> Ring it up!
        </button>
      </div>
      <div className="w-[94%] overflow-hidden rounded-b-3xl border-[3px] border-t-0 border-ink bg-mustard"
        style={{ maxHeight: open ? 200 : 26, transition: "max-height .45s ease-out" }} data-testid="drawer">
        {open ? (
          <div className="flex items-stretch justify-center gap-2 p-2">
            {(["c1", "b5", "b10"] as MoneyKind[]).map((m) => (
              <button key={m} onClick={() => onGive(m)} data-give={m} aria-label={`Give ${MONEY[m].name}`}
                className={`anim-pop flex flex-1 items-center justify-center rounded-2xl bg-[#fbe7b4] p-2 shadow active:scale-90 ${shake === m ? "anim-shake" : ""}`}>
                <span className={`block ${m === "c1" ? (short ? "h-10 w-10" : "h-14 w-14") : (short ? "h-10 w-16" : "h-14 w-24")}`}><MoneyArt kind={m} /></span>
              </button>
            ))}
          </div>
        ) : (
          <div className="mx-auto mt-1 h-3 w-16 rounded-full border-2 border-ink bg-[#c98a12]" />
        )}
      </div>
    </div>
  );
}

function MoneyRow({ items, onTap, small }: { items: MoneyKind[]; onTap?: (i: number) => void; small?: boolean }) {
  return (
    <div className="flex flex-wrap items-center justify-center gap-1">
      {items.map((m, i) => {
        const cls = m === "c1" ? (small ? "h-8 w-8" : "h-11 w-11") : (small ? "h-8 w-14" : "h-11 w-20");
        const inner = <span className={`block ${cls}`}><MoneyArt kind={m} /></span>;
        return onTap
          ? <button key={i} onClick={() => onTap(i)} aria-label={`Take back ${MONEY[m].name}`} className="anim-pop active:scale-90">{inner}</button>
          : <span key={i} className="anim-pop">{inner}</span>;
      })}
    </div>
  );
}

function PayPanel({ phase, mode, order, tray, paid, total, given, changeDue, changeGiven, onPut, onTake, wide, short }: {
  phase: Phase; mode: Mode; order: AnimalOrder | null; tray: MoneyKind[]; paid: number; total: number; given: MoneyKind[];
  changeDue: number; changeGiven: number; onPut: (m: MoneyKind) => void; onTake: (i: number) => void; wide: boolean; short: boolean;
}) {
  const small = short || !wide;
  const paidBox = (
    <div className="rounded-3xl bg-cream p-2 text-ink shadow-lg" data-testid="tray">
      <p className="text-center text-lg font-bold">Paid <span className="text-3xl" data-testid="paid">{paid}</span></p>
      <div className="min-h-[2.5rem]"><MoneyRow items={tray} onTap={mode === "grownup" && phase === "pay" ? onTake : undefined} small={small} /></div>
    </div>
  );
  if (phase === "change") {
    return (
      <div className="flex flex-col gap-2">
        {paidBox}
        <div className="rounded-3xl bg-cream p-2 text-ink shadow-lg" data-testid="change">
          <p className="text-center text-lg font-bold">Change <span className="text-3xl">{changeGiven}</span> of <span className="text-3xl" data-testid="change-due">{changeDue}</span></p>
          <Dots n={changeDue - changeGiven} size="h-4 w-4" />
          <div className="min-h-[2.5rem]"><MoneyRow items={given} small={small} /></div>
          <p className="text-center text-base font-bold text-plum">Tap the drawer to give change</p>
        </div>
      </div>
    );
  }
  const who = mode === "animals" && order
    ? (
      <div className="flex items-center justify-center gap-2 rounded-3xl bg-cream p-2 text-ink shadow-lg">
        <span className={`block ${small ? "h-14 w-14" : "h-20 w-20"}`}><AnimalFace id={order.animal} /></span>
        <span className="text-xl font-bold">{paid >= total ? "Ring it up!" : "Paying..."}</span>
      </div>
    ) : (
      <div className="rounded-3xl bg-[#6fb4d6] p-2 text-ink shadow-lg" data-testid="wallet">
        <p className="text-center text-lg font-bold">Grown-up's wallet</p>
        <div className="flex items-center justify-center gap-2">
          {(["c1", "b5", "b10"] as MoneyKind[]).map((m) => (
            <button key={m} onClick={() => onPut(m)} data-pay={m} aria-label={`Pay ${MONEY[m].name}`} className="rounded-2xl bg-white p-1 shadow active:scale-90">
              <span className={`block ${m === "c1" ? (small ? "h-11 w-11" : "h-14 w-14") : (small ? "h-11 w-20" : "h-14 w-24")}`}><MoneyArt kind={m} /></span>
            </button>
          ))}
        </div>
      </div>
    );
  return <div className="flex flex-col gap-2">{paidBox}{who}</div>;
}

function Receipt({ ticket, total, paid, change, kid, who, wide, onNext }: {
  ticket: Line[]; total: number; paid: number; change: number; kid: string; who: AnimalOrder["animal"] | null; wide: boolean; onNext: () => void;
}) {
  const rows = groupLines(ticket);
  const slip = (
    <div className="w-64 max-w-full" data-testid="receipt" style={{ animation: "pop .5s ease-out backwards" }}>
      <div className="max-h-[52vh] overflow-y-auto rounded-t-xl border-[3px] border-b-0 border-ink bg-white px-3 py-2 text-ink">
        <p className="text-center text-xl font-bold">{kid}'s Cafe</p>
        <div className="my-1 border-t-2 border-dashed border-ink/50" />
        {rows.map((r) => (
          <div key={r.keys[0]} className="flex items-center gap-2">
            <span className="block h-8 w-8 shrink-0"><ItemArt id={r.id} drink={r.drink} /></span>
            <span className="text-lg font-bold">{r.n > 1 ? `x${r.n}` : ""}</span>
            <span className="ml-auto text-lg font-bold">{itemById(r.id).price * r.n}</span>
          </div>
        ))}
        <div className="my-1 border-t-2 border-dashed border-ink/50" />
        <div className="flex justify-between text-lg font-bold"><span>Total</span><span>{total}</span></div>
        <div className="flex justify-between text-lg"><span>Paid</span><span>{paid}</span></div>
        {change > 0 && <div className="flex justify-between text-lg"><span>Change</span><span>{change}</span></div>}
        <p className="mt-1 text-center text-xl font-bold text-berry">Thank you! <span className="emoji">💖</span></p>
      </div>
      <svg viewBox="0 0 100 6" preserveAspectRatio="none" className="block h-3 w-full" aria-hidden>
        <path d={`M0 0 ${Array.from({ length: 10 }, (_, i) => `L${i * 10 + 5} 6 L${i * 10 + 10} 0`).join(" ")} Z`} fill="#ffffff" stroke="#2b2540" strokeWidth={1.2} />
      </svg>
    </div>
  );
  const face = <span className="block h-28 w-28 shrink-0">{who ? <AnimalFace id={who} happy /> : <GrownUpFace />}</span>;
  return (
    <div className={`flex min-h-0 flex-1 items-center justify-center gap-4 ${wide ? "flex-row" : "flex-col"}`}>
      {slip}
      <div className="flex flex-col items-center gap-3">
        {face}
        <button onClick={onNext} data-testid="next"
          className="anim-bob rounded-3xl bg-[#5aa84a] px-6 py-3 text-3xl font-bold text-white shadow-xl active:scale-95">
          {who ? "Next friend" : "Next order"} <span className="emoji">▶️</span>
        </button>
      </div>
    </div>
  );
}

/** Also used by Hazel's Cafe, which passes the order to copy (`note`) and its own price label. */
export function DrinkBuilder({ d, wide, onCup, onFlavor, onTop, onAdd, onClose, note, price = "3" }: {
  d: DrinkSpec; wide: boolean; onCup: (c: Cup) => void; onFlavor: (id: string) => void; onTop: (t: Topping) => void; onAdd: () => void; onClose: () => void;
  note?: string; price?: string;
}) {
  const preview = (
    <div className={`shrink-0 rounded-3xl bg-cream p-2 shadow-lg ${wide ? "h-64 w-64" : "h-44 w-44"}`} data-testid="drink-preview">
      <svg viewBox="0 0 100 100" className="block h-full w-full" aria-hidden><Drink d={d} /></svg>
    </div>
  );
  // index.css owns borders and shadows on buttons, so a picked option shows with an inline gold border
  const picked = (on: boolean) => (on ? { borderColor: "#f2b84b", borderWidth: 6 } : undefined);
  return (
    <div className="absolute inset-0 z-30 flex flex-col bg-plum p-3" data-testid="builder">
      <div className="flex items-center justify-between pb-2">
        <span className="min-w-0 text-2xl font-bold drop-shadow">Make a drink{note ? <span className="block text-lg font-semibold leading-tight" data-testid="drink-note">{note}</span> : null}</span>
        <button onClick={onClose} aria-label="Close" className="h-12 w-12 rounded-full bg-white text-2xl font-bold text-ink shadow active:scale-95">✕</button>
      </div>
      <div className={`flex min-h-0 flex-1 items-center justify-center gap-3 ${wide ? "flex-row" : "flex-col"}`}>
        {preview}
        <div className="flex min-w-0 flex-col gap-2">
          <div className="flex justify-center gap-2">
            {(["glass", "mug"] as Cup[]).map((c) => (
              <button key={c} onClick={() => onCup(c)} aria-label={c === "glass" ? "Cold glass" : "Warm mug"} data-cup={c}
                style={picked(d.cup === c)} className="h-16 w-16 rounded-2xl bg-white p-1 shadow active:scale-95">
                <svg viewBox="0 0 100 100" className="block h-full w-full" aria-hidden><Drink d={{ cup: c, flavor: d.flavor, tops: [] }} /></svg>
              </button>
            ))}
          </div>
          <div className="flex flex-wrap justify-center gap-2">
            {FLAVORS.map((f) => (
              <button key={f.id} onClick={() => onFlavor(f.id)} aria-label={f.name} data-flavor={f.id}
                style={{ backgroundColor: f.color, ...picked(d.flavor === f.id) }} className="h-14 w-14 rounded-full shadow active:scale-95" />
            ))}
          </div>
          <div className="flex flex-wrap justify-center gap-2">
            {TOPPINGS.map((t) => (
              <button key={t.id} onClick={() => onTop(t.id)} aria-label={t.name} data-top={t.id}
                className={`h-14 w-14 rounded-2xl p-1 shadow active:scale-95 ${d.tops.indexOf(t.id) >= 0 ? "bg-mustard" : "bg-white opacity-70"}`}>
                <ToppingIcon id={t.id} />
              </button>
            ))}
          </div>
          <button onClick={onAdd} data-testid="add-drink"
            className="mt-1 flex items-center justify-center gap-2 rounded-3xl bg-[#5aa84a] px-4 py-2 text-2xl font-bold text-white shadow-lg active:scale-95">
            ✓ Add <span className="flex h-9 min-w-[2.25rem] items-center justify-center rounded-full border-[3px] border-ink bg-mustard px-1 text-xl text-ink">{price}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
