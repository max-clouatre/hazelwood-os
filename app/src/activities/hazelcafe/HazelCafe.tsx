import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { Burst } from "../../components/Burst";
import { chime, oops } from "../../lib/audio";
import { say } from "../../lib/speech";
import { addStar, update, useStore } from "../../lib/store";
import type { ProfileId } from "../../lib/store";
import { DrinkBuilder } from "../cafe/Cafe";
import { AnimalFace, Awning, ItemArt } from "../cafe/Art";
import { ANIMALS, DEFAULT_DRINK, FLAVORS, TOPPINGS } from "../cafe/data";
import type { AnimalId, Cup, DrinkSpec, ItemId, Topping } from "../cafe/data";
import { chaChing, clink, ding, drawer as drawerSound, printer } from "../cafe/sound";
import { MoneyPiece, TipJar, isCoin, pieceSize } from "./Coins";
import {
  HAZEL_CAFE_TUNING, LEVELS, MONEY, WORDS,
  checkTicket, dayPrices, dayStars, drinkHint, fmt, fmtShort, levelById, makeOrder, menuIds, nextPiece,
  pickSpecial, rows, spoken, sumMoney, ticketTotal, unlocked,
} from "./data";
import type { DayResult, Level, Line, Money, Order } from "./data";

type Phase = "order" | "total" | "change" | "thanks" | "closed";
type Prices = Partial<Record<ItemId, number>>;

const NAMES: Record<ProfileId, string> = { hazel: "Hazel", violet: "Violet" };
const animalName = (id: AnimalId) => ANIMALS.find((a) => a.id === id)?.name ?? "Friend";
const EMPTY_DAY: DayResult = { served: 0, perfect: 0, sales: 0, tips: 0 };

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

const panel = "rounded-3xl bg-cream p-2 text-ink shadow-lg";
const greenBtn = "rounded-3xl bg-[#5aa84a] px-4 py-2 text-2xl font-bold text-white shadow-lg active:scale-95";
const whiteBtn = "rounded-2xl bg-white px-3 py-1 text-lg font-bold text-ink shadow active:scale-95";

/**
 * Hazel's Cafe: a step up from Violet's. She reads a written menu and a written order, builds the ticket,
 * types the total into the register herself (hints and an optional adding helper), and counts out change
 * from the drawer without the register telling her how much. Days of 5 or 6 customers earn cafe stars that
 * unlock harder levels (quarters, then dimes and nickels with specials and made drinks, then pennies).
 */
export default function HazelCafe({ profile }: { profile: ProfileId }) {
  const kid = NAMES[profile];
  const save = useStore().hazelCafe;
  const { wide, short } = useScreen();

  const [level, setLevel] = useState<Level | null>(null);
  const [prices, setPrices] = useState<Prices>({});
  const [special, setSpecial] = useState<ItemId | null>(null);
  const [phase, setPhase] = useState<Phase>("order");
  const [n, setN] = useState(0); // customers served today
  const [order, setOrder] = useState<Order | null>(null);
  const [ticket, setTicket] = useState<Line[]>([]);
  const [typed, setTyped] = useState("");
  const [given, setGiven] = useState<Money[]>([]);
  const [hints, setHints] = useState(0); // hints on this step (adding up, then change)
  const [helped, setHelped] = useState(false); // any hint or helper on this customer
  const [slips, setSlips] = useState(0); // wrong tries on this customer
  const [said, setSaid] = useState<string | null>(null); // the customer's latest reply
  const [builder, setBuilder] = useState<DrinkSpec | null>(null);
  const [day, setDay] = useState<DayResult>(EMPTY_DAY);
  const [tip, setTip] = useState(0);
  const [party, setParty] = useState(0);
  const [lastStars, setLastStars] = useState(0);
  const [newLevel, setNewLevel] = useState<Level | null>(null);
  const keyRef = useRef(1);
  const soldRef = useRef(false); // one finished sale per customer, even if a timer and a tap both try
  const timers = useRef<number[]>([]);
  const later = (fn: () => void, ms: number) => { timers.current.push(window.setTimeout(fn, ms)); };
  const clearTimers = () => { timers.current.forEach((t) => window.clearTimeout(t)); timers.current = []; };
  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);

  const total = ticketTotal(ticket, prices);
  const paid = order ? sumMoney(order.pay) : 0;
  const changeDue = Math.max(0, paid - total);
  const givenSum = sumMoney(given);
  const typedCents = parseInt(typed || "0", 10);

  const reply = (text: string, speak = true) => { setSaid(text); if (speak) say(text); };
  const slip = () => { oops(); setSlips((s) => s + 1); };

  // ---------- the day ----------
  const newCustomer = (lv: Level, pr: Prices, served: number, last?: AnimalId) => {
    const o = makeOrder(lv, pr, served, last);
    soldRef.current = false;
    setOrder(o); setTicket([]); setTyped(""); setGiven([]); setHints(0); setHelped(false); setSlips(0); setSaid(null); setTip(0);
    setPhase("order");
    if (lv.autoSpeak) later(() => say(o.text), 500);
  };

  const openDay = (lv: Level) => {
    clearTimers(); chime();
    const sp = pickSpecial(lv);
    const pr = dayPrices(lv, sp);
    setLevel(lv); setSpecial(sp); setPrices(pr); setN(0); setDay(EMPTY_DAY); setNewLevel(null);
    update((s) => ({ hazelCafe: { ...s.hazelCafe, level: lv.id } }));
    say(`${kid}'s Cafe is open!${sp ? ` Today's special: ${WORDS[sp].menu}, ${spoken(pr[sp] as number)}.` : ""}`);
    newCustomer(lv, pr, 0);
  };

  const toDoor = () => { clearTimers(); setLevel(null); setBuilder(null); };

  // ---------- order ----------
  const tapItem = (id: ItemId) => {
    if (phase !== "order" || !order) return;
    if (ticket.length >= 14) { oops(); return; }
    if (id === "mydrink") {
      const want = order.wants.find((w) => w.drink);
      if (!want) { slip(); reply("I didn't order a drink."); return; }
      setSaid(null); setBuilder({ ...DEFAULT_DRINK, tops: [...DEFAULT_DRINK.tops] });
      say("Make the drink just how they asked.");
      return;
    }
    ding();
    setTicket((t) => [...t, { key: keyRef.current++, id }]);
  };

  const removeOne = (keys: number[]) => {
    const k = keys[keys.length - 1];
    setTicket((t) => t.filter((l) => l.key !== k));
  };

  const ringUp = () => {
    if (!order) return;
    if (!ticket.length) { oops(); reply("Tap the menu to write my order on the ticket.", false); return; }
    const wrong = checkTicket(order.wants, ticket);
    if (wrong) { slip(); reply(wrong); return; }
    ding(); setSaid(null); setPhase("total"); setTyped("");
    say("Add it up and type the total.");
  };

  // ---------- make-a-drink ----------
  const setCup = (cup: Cup) => { if (builder) setBuilder({ ...builder, cup }); };
  const setFlavor = (id: string) => { if (builder) { setBuilder({ ...builder, flavor: id }); say(FLAVORS.find((f) => f.id === id)?.name ?? ""); } };
  const toggleTop = (t: Topping) => {
    if (!builder) return;
    const on = builder.tops.indexOf(t) >= 0;
    setBuilder({ ...builder, tops: on ? builder.tops.filter((x) => x !== t) : [...builder.tops, t] });
    const nm = (TOPPINGS.find((x) => x.id === t)?.name ?? "").replace(/^an? /, "");
    say(on ? `No ${nm}.` : `${nm}!`);
  };
  const addDrink = () => {
    if (!builder || !order) return;
    const want = order.wants.find((w) => w.drink);
    const hint = want?.drink ? drinkHint(want.drink, builder) : "I didn't order a drink.";
    if (hint) { slip(); setSaid(hint); say(hint); return; }
    ding(); chime();
    setTicket((t) => [...t.filter((l) => l.id !== "mydrink"), { key: keyRef.current++, id: "mydrink", drink: builder }]);
    setBuilder(null);
    reply("Perfect drink!");
  };

  // ---------- total ----------
  const press = (k: string) => {
    if (phase !== "total") return;
    clink();
    if (k === "back") setTyped((t) => t.slice(0, -1));
    else if (k === "clear") setTyped("");
    else setTyped((t) => (t.length >= 5 ? t : (t + k).replace(/^0+/, "")));
  };
  const helperAdd = () => { setHelped(true); setHints((h) => Math.max(h, 1)); setTyped(String(total)); say(`The register adds it: ${spoken(total)}.`); };
  const enterTotal = () => {
    if (phase !== "total" || !order) return;
    if (!typed) { oops(); return; }
    if (typedCents !== total) {
      slip();
      reply(typedCents < total ? "Hmm, I think it's a bit more than that." : "Hmm, I think it's a bit less than that.");
      return;
    }
    chaChing(); later(drawerSound, 350);
    setSaid(null); setPhase("change"); setGiven([]);
    if (hints > 0) setHelped(true);
    setHints(0); // change gets its own two hints
    const change = paid - total;
    later(() => say(change ? `That's ${spoken(total)}. Here's ${spoken(paid)}.` : `That's ${spoken(total)}. Here's exactly ${spoken(paid)}!`), 600);
    if (!change) later(() => finishSale(), 2600);
  };

  // ---------- change ----------
  const give = (m: Money) => {
    if (phase !== "change" || given.length >= 25) return;
    clink(!isCoin(m));
    setGiven((g) => [...g, m]);
  };
  const takeBack = (i: number) => { if (phase === "change") setGiven((g) => g.filter((_, j) => j !== i)); };
  const handOver = () => {
    if (phase !== "change") return;
    if (givenSum > changeDue) { slip(); reply("Oops, that's too much change. Take some back."); return; }
    if (givenSum < changeDue) { slip(); reply(givenSum ? "I think I need a little more change." : "Count out my change from the drawer, please."); return; }
    finishSale();
  };
  const changeHint = () => { setHints((h) => h + 1); };

  // ---------- thanks ----------
  const finishSale = () => {
    if (!order || !level || soldRef.current) return;
    soldRef.current = true;
    const smooth = !helped && hints === 0 && slips === 0;
    const T = HAZEL_CAFE_TUNING;
    const tipNow = level.tips && Math.random() < (smooth ? T.tipChance : T.tipChanceHelped)
      ? T.tips[Math.floor(Math.random() * (level.id >= 3 ? T.tips.length : 2))] : 0;
    setTip(tipNow);
    setDay((d) => ({ served: d.served + 1, perfect: d.perfect + (smooth ? 1 : 0), sales: d.sales + total, tips: d.tips + tipNow }));
    setPhase("thanks"); setSaid(null);
    printer(); addStar(profile); setParty((p) => p + 1);
    later(() => say(tipNow ? `Thank you, ${kid}! This tip is for you.` : `Thank you, ${kid}!`), 400);
  };

  const nextCustomer = () => {
    if (!level || !order) return;
    const served = n + 1;
    setN(served);
    if (served >= level.customers) { closeDay(); return; }
    newCustomer(level, prices, served, order.who);
  };

  const closeDay = () => {
    if (!level) return;
    const stars = dayStars(day, level.customers);
    const before = unlocked(save.stars);
    const after = unlocked(save.stars + stars);
    const fresh = after.filter((id) => before.indexOf(id) < 0).map(levelById);
    const earned = day.sales + day.tips;
    update((s) => ({ hazelCafe: { ...s.hazelCafe, stars: s.hazelCafe.stars + stars, days: s.hazelCafe.days + 1, savings: s.hazelCafe.savings + earned, bestDay: Math.max(s.hazelCafe.bestDay, earned), level: fresh.length ? fresh[fresh.length - 1].id : level.id } }));
    setLastStars(stars); setNewLevel(fresh.length ? fresh[fresh.length - 1] : null);
    setPhase("closed"); chime(); setParty((p) => p + 1);
    later(() => say(`Closing time! You made ${spoken(earned)} today.${fresh.length ? ` You unlocked the ${fresh[fresh.length - 1].name}!` : ""}`), 500);
  };

  // ================= screens =================
  if (!level || !order) {
    return <Door kid={kid} stars={save.stars} days={save.days} savings={save.savings} best={save.bestDay} last={save.level}
      helper={save.helper} onHelper={() => update((s) => ({ hazelCafe: { ...s.hazelCafe, helper: !s.hazelCafe.helper } }))}
      onOpen={openDay} short={short} wide={wide} />;
  }

  const bar = (
    <div className="flex items-center justify-between gap-2 px-1 pb-2">
      <button onClick={toDoor} aria-label="Cafe door" className={whiteBtn}><span className="emoji">🚪</span> Door</button>
      <span className="truncate rounded-full bg-black/30 px-3 py-1 text-lg font-bold">{level.name}</span>
      <span className="flex shrink-0 items-center gap-2 rounded-full bg-black/30 px-3 py-1 text-lg font-bold" data-testid="progress">
        {phase === "closed" ? "Closed" : `Customer ${Math.min(n + 1, level.customers)} of ${level.customers}`}
        <span className="block h-7 w-7"><TipJar cents={day.tips} /></span>
        <span data-testid="day-money">{fmt(day.sales + day.tips)}</span>
      </span>
    </div>
  );

  const customer = (
    <CustomerCard order={order} said={said} happy={phase === "thanks"} wide={wide} short={short} />
  );

  let body: ReactNode;
  if (phase === "order") {
    const board = <MenuBoard level={level} prices={prices} special={special} onTap={tapItem} wide={wide} />;
    const tk = <TicketPanel level={level} prices={prices} ticket={ticket} onRemove={removeOne} onRing={ringUp} wide={wide} />;
    body = wide
      ? <div className="flex min-h-0 flex-1 gap-3"><div className={`flex shrink-0 flex-col ${short ? "w-52" : "w-60"}`}>{customer}</div><div className="min-h-0 min-w-0 flex-1">{board}</div><div className={`flex shrink-0 flex-col ${short ? "w-52" : "w-60"}`}>{tk}</div></div>
      : <div className="flex min-h-0 flex-1 flex-col gap-2">{customer}<div className="min-h-0 flex-1">{board}</div>{tk}</div>;
  } else if (phase === "total") {
    const left = (
      <div className="flex min-h-0 flex-col gap-2">
        {customer}
        <AddUp level={level} prices={prices} ticket={ticket} hints={hints} total={total} />
      </div>
    );
    const reg = (
      <Register typed={typedCents} onKey={press} onEnter={enterTotal} short={short}
        extra={
          <div className="flex flex-wrap justify-center gap-2">
            {hints < 2 && <button onClick={() => setHints((h) => h + 1)} className={whiteBtn} data-testid="hint"><span className="emoji">💡</span> Hint</button>}
            {(save.helper || hints >= 2) && <button onClick={helperAdd} className={whiteBtn} data-testid="helper"><span className="emoji">🧮</span> Adding helper</button>}
          </div>
        } />
    );
    body = wide
      ? <div className="flex min-h-0 flex-1 gap-3"><div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-y-auto">{left}</div><div className="flex w-80 shrink-0 flex-col justify-center">{reg}</div></div>
      : <div className="flex min-h-0 flex-1 flex-col gap-2"><div className="min-h-0 flex-1 overflow-y-auto">{left}</div>{reg}</div>;
  } else if (phase === "change") {
    const counted = total + givenSum;
    const next = hints >= 2 ? nextPiece(counted, paid, level.drawer) : null;
    const counter = (
      <div className={`${panel} flex flex-col gap-1`} data-testid="counter">
        <div className="flex items-center justify-between text-xl font-bold"><span>Total</span><span data-testid="due-total">{fmt(total)}</span></div>
        <div className="flex items-center justify-between text-xl font-bold"><span>{animalName(order.who)} paid</span><span data-testid="paid">{fmt(paid)}</span></div>
        <div className="flex flex-wrap items-center justify-center gap-1">
          {order.pay.map((m, i) => <span key={i} className={`anim-pop block ${pieceSize(m, true)}`}><MoneyPiece m={m} /></span>)}
        </div>
      </div>
    );
    const tray = changeDue === 0 ? (
      <div className={`${panel} flex flex-col items-center gap-1`} data-testid="change">
        <p className="text-center text-2xl font-bold" data-testid="exact">Exact money! No change needed.</p>
        <span className="emoji text-4xl" aria-hidden>🙌</span>
      </div>
    ) : (
      <div className={`${panel} flex flex-col gap-1`} data-testid="change">
        <p className="text-center text-xl font-bold">Change for {animalName(order.who)}</p>
        <div className="flex min-h-[3.25rem] flex-wrap items-center justify-center gap-1" data-testid="given">
          {given.length === 0 && <span className="text-lg text-ink/60">Tap the drawer to count out change</span>}
          {given.map((m, i) => (
            <button key={i} onClick={() => takeBack(i)} aria-label={`Take back ${MONEY[m].name}`} className="anim-pop active:scale-90">
              <span className={`block ${pieceSize(m, short || !wide)}`}><MoneyPiece m={m} /></span>
            </button>
          ))}
        </div>
        {hints >= 1 && (
          <p className="text-center text-lg font-bold text-plum" data-testid="countup">
            Count up: {fmt(total)} <span aria-hidden>→</span> <span className="text-2xl">{fmt(counted)}</span> <span className="text-ink/60">(goal {fmt(paid)})</span>
          </p>
        )}
        {next && <p className="text-center text-lg font-bold text-berry" data-testid="next-piece">Try a {MONEY[next].name} next.</p>}
        <div className="flex justify-center gap-2">
          {hints < 2 && <button onClick={changeHint} className={whiteBtn} data-testid="hint"><span className="emoji">💡</span> Hint</button>}
          <button onClick={handOver} data-testid="hand-over" className={greenBtn}>Give change</button>
        </div>
      </div>
    );
    const drawer = changeDue === 0 ? null : <Drawer level={level} onGive={give} glow={next} wide={wide} short={short} />;
    body = wide
      ? <div className="flex min-h-0 flex-1 gap-3"><div className="flex w-64 shrink-0 flex-col gap-2 overflow-y-auto">{customer}{counter}</div><div className="flex min-h-0 min-w-0 flex-1 flex-col gap-2 overflow-y-auto">{tray}</div><div className="flex w-64 shrink-0 flex-col">{drawer}</div></div>
      : <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto">{customer}{counter}{tray}{drawer}</div>;
  } else if (phase === "thanks") {
    body = <Receipt kid={kid} level={level} prices={prices} ticket={ticket} total={total} paid={paid} change={changeDue} tip={tip}
      who={order.who} wide={wide} last={n + 1 >= level.customers} onNext={nextCustomer} />;
  } else {
    body = <Closed kid={kid} level={level} day={day} stars={lastStars} totalStars={save.stars} savings={save.savings} newLevel={newLevel}
      onAgain={() => openDay(newLevel ?? level)} onDoor={toDoor} wide={wide} />;
  }

  return (
    <div className="relative flex h-full flex-col px-3 pb-3" data-testid="hazel-cafe" data-phase={phase} data-level={level.id}>
      {bar}
      {body}
      {builder && (
        <DrinkBuilder d={builder} wide={wide} onCup={setCup} onFlavor={setFlavor} onTop={toggleTop} onAdd={addDrink} onClose={() => setBuilder(null)}
          note={`${animalName(order.who)}: ${said ?? order.text}`} price={fmtShort(prices.mydrink ?? 0)} />
      )}
      {party > 0 && (phase === "thanks" || phase === "closed") && <Burst key={party} emojis={["⭐", "🪙", "✨"]} />}
    </div>
  );
}

// ---------------------------------------------------------------------------------------------

function Door({ kid, stars, days, savings, best, last, helper, onHelper, onOpen, short, wide }: {
  kid: string; stars: number; days: number; savings: number; best: number; last: number; helper: boolean;
  onHelper: () => void; onOpen: (l: Level) => void; short: boolean; wide: boolean;
}) {
  const open = unlocked(stars);
  return (
    <div className="flex h-full flex-col items-center gap-3 overflow-y-auto px-3 pb-3" data-testid="door">
      <div className="w-full max-w-2xl shrink-0">
        <div className={short ? "h-10" : "h-16"}><Awning /></div>
        <div className="flex items-center justify-between gap-2 rounded-b-3xl border-[3px] border-t-0 border-ink bg-cream px-4 py-2 text-ink">
          <div className="min-w-0">
            <p className={`${short ? "text-3xl" : "text-4xl"} font-bold leading-tight`}>{kid}'s Cafe</p>
            <p className="text-lg font-bold text-berry">{days ? `${days} ${days === 1 ? "day" : "days"} open` : "Grand opening!"}</p>
          </div>
          <div className="flex shrink-0 items-center gap-2 text-right">
            <div>
              <p className="text-lg font-bold"><span className="emoji">⭐</span> <span data-testid="cafe-stars">{stars}</span> cafe stars</p>
              <p className="text-lg font-bold">Savings <span data-testid="savings">{fmt(savings)}</span></p>
              {best > 0 && <p className="text-base text-ink/70">Best day {fmt(best)}</p>}
            </div>
            <span className={`block ${short ? "h-12 w-12" : "h-16 w-16"}`}><TipJar cents={savings} /></span>
          </div>
        </div>
      </div>
      <div className={`grid w-full max-w-2xl shrink-0 gap-3 ${wide ? "grid-cols-2" : "grid-cols-1"}`}>
        {LEVELS.map((l, i) => {
          const ok = open.indexOf(l.id) >= 0;
          return (
            <button key={l.id} onClick={() => ok && onOpen(l)} data-level={l.id} disabled={!ok} aria-label={ok ? `Open the ${l.name}` : `${l.name}, locked`}
              style={{ animationDelay: `${i * 60}ms`, ...(l.id === last && ok ? { borderColor: "#f2b84b", borderWidth: 5 } : {}) }}
              className={`anim-pop flex items-center gap-3 rounded-[1.75rem] p-3 text-left text-ink shadow-xl active:scale-95 ${ok ? "bg-[#9bd17f]" : "bg-white/60"}`}>
              <span className={`flex shrink-0 items-center justify-center rounded-full border-[3px] border-ink bg-mustard font-bold ${short ? "h-12 w-12 text-2xl" : "h-14 w-14 text-3xl"}`}>{ok ? l.id : <span className="emoji text-2xl">🔒</span>}</span>
              <span className="min-w-0">
                <span className="block text-2xl font-bold leading-tight">{l.name}</span>
                <span className="block text-base font-semibold leading-tight">{ok ? l.blurb : `Earn ${l.need} cafe stars to open`}</span>
              </span>
            </button>
          );
        })}
      </div>
      <button onClick={onHelper} data-testid="helper-switch" className={`${whiteBtn} shrink-0`}>
        <span className="emoji">🧮</span> Adding helper: <b>{helper ? "on" : "off"}</b>
      </button>
    </div>
  );
}

function CustomerCard({ order, said, happy, wide, short }: { order: Order; said: string | null; happy: boolean; wide: boolean; short: boolean }) {
  const face = <span className={`block shrink-0 ${wide ? (short ? "h-16 w-16" : "h-24 w-24") : "h-16 w-16"}`}><AnimalFace id={order.who} happy={happy} /></span>;
  const bubble = (
    <div className="min-h-0 overflow-y-auto rounded-3xl border-[3px] border-ink bg-white px-3 py-2" data-testid="order-text">
      <p className={`${short ? "text-lg" : "text-xl"} font-semibold leading-snug`}>{order.text}</p>
    </div>
  );
  const speak = (
    <button onClick={() => say(order.text)} aria-label="Hear the order" data-testid="hear" className="emoji h-11 w-11 shrink-0 rounded-full bg-sky text-2xl shadow active:scale-95">🔊</button>
  );
  const reply = said && (
    <p key={said} className="anim-pop rounded-2xl bg-berry px-3 py-1 text-lg font-bold leading-snug text-white" data-testid="said">{said}</p>
  );
  return wide ? (
    <div className={`${panel} flex min-h-0 flex-1 flex-col items-center gap-2`} data-testid="customer" data-wants={JSON.stringify(order.wants)}>
      <div className="flex items-center gap-2">{face}<span className="text-2xl font-bold">{animalName(order.who)}</span>{speak}</div>
      {bubble}
      {reply}
    </div>
  ) : (
    <div className={`${panel} flex shrink-0 flex-col gap-1`} data-testid="customer" data-wants={JSON.stringify(order.wants)}>
      <div className="flex items-center gap-2">{face}<div className="min-w-0 flex-1">{bubble}</div>{speak}</div>
      {reply}
    </div>
  );
}

function MenuBoard({ level, prices, special, onTap, wide }: { level: Level; prices: Prices; special: ItemId | null; onTap: (id: ItemId) => void; wide: boolean }) {
  const ids = menuIds(level);
  return (
    <div className="flex h-full min-h-0 flex-col rounded-3xl border-[5px] border-[#8a5a36] bg-pine p-2 shadow-lg" data-testid="menu">
      <div className="flex shrink-0 items-center justify-between gap-2 px-1">
        <p className="text-2xl font-bold text-cream">Menu</p>
        {special && (
          <p className="truncate rounded-full bg-mustard px-3 text-lg font-bold text-ink" data-testid="special">
            Special: {WORDS[special].menu} {fmtShort(level.special)} off
          </p>
        )}
      </div>
      <div className="grid min-h-0 flex-1 grid-cols-2 gap-1 overflow-y-auto" style={{ gridAutoRows: "minmax(3rem, 1fr)" }}>
        {ids.map((id, i) => {
          const was = level.prices[id] as number, now = prices[id] as number;
          return (
            <button key={id} onClick={() => onTap(id)} data-item={id} aria-label={WORDS[id].menu} style={{ animationDelay: `${i * 25}ms` }}
              className={`anim-pop flex min-w-0 items-center gap-2 rounded-2xl px-2 text-left text-cream active:scale-95 ${id === special ? "bg-[#2f6b52]" : "bg-[#28553f]"}`}>
              {level.pictures && <span className={`block shrink-0 ${wide ? "h-10 w-10" : "h-8 w-8"}`}><ItemArt id={id} /></span>}
              <span className={`min-w-0 flex-1 font-semibold leading-tight ${wide ? "text-xl" : "text-lg"}`}>{id === "mydrink" ? "Make a drink" : WORDS[id].menu}</span>
              <span className="shrink-0 text-right font-bold leading-tight">
                {was !== now && <span className="block text-sm text-cream/60 line-through">{fmtShort(was)}</span>}
                <span className={`block ${wide ? "text-xl" : "text-lg"} ${was !== now ? "text-mustard" : ""}`} data-price={now}>{fmtShort(now)}</span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function rowName(r: { id: ItemId; qty: number }) {
  if (r.id === "mydrink") return "made drink";
  return r.qty > 1 ? WORDS[r.id].many : WORDS[r.id].menu;
}

function TicketPanel({ level, prices, ticket, onRemove, onRing, wide }: {
  level: Level; prices: Prices; ticket: Line[]; onRemove: (keys: number[]) => void; onRing: () => void; wide: boolean;
}) {
  const rs = rows(ticket);
  return (
    <div className={`${panel} flex min-h-0 flex-col gap-1 ${wide ? "h-full" : "shrink-0"}`}>
      <p className="text-center text-xl font-bold">Ticket</p>
      <div className={`flex min-h-0 flex-col gap-1 overflow-y-auto ${wide ? "flex-1" : "max-h-32"}`} data-testid="ticket">
        {rs.length === 0 && <p className="m-auto px-2 text-center text-lg text-ink/60">Tap the menu to write the order</p>}
        {rs.map((r) => {
          const each = prices[r.id] ?? 0;
          return (
            <button key={r.keys[0]} onClick={() => onRemove(r.keys)} aria-label={`Take off one ${WORDS[r.id].menu}`} data-row={r.id}
              className="anim-pop flex shrink-0 items-center gap-1 rounded-2xl bg-white px-2 py-1 text-left active:scale-95">
              {r.drink ? <span className="block h-8 w-8 shrink-0"><ItemArt id="mydrink" drink={r.drink} /></span> : null}
              <span className="min-w-0 flex-1 text-lg font-bold leading-tight">{r.qty} {rowName(r)}</span>
              <span className="shrink-0 text-lg font-bold text-plum">
                {level.lineTotals || r.qty === 1 ? fmtShort(each * r.qty) : `${r.qty} × ${fmtShort(each)}`}
              </span>
            </button>
          );
        })}
      </div>
      {rs.length > 0 && <p className="text-center text-sm text-ink/60">Tap a line to take one off</p>}
      <button onClick={onRing} data-testid="ring" className={`${greenBtn} ${ticket.length ? "anim-bob" : ""}`}>Ring it up</button>
    </div>
  );
}

/** The ticket with prices lined up for adding, plus the hints. */
function AddUp({ level, prices, ticket, hints, total }: { level: Level; prices: Prices; ticket: Line[]; hints: number; total: number }) {
  const rs = rows(ticket);
  const lines = rs.map((r) => ({ label: `${r.qty} ${rowName(r)}`, each: prices[r.id] ?? 0, qty: r.qty, cents: (prices[r.id] ?? 0) * r.qty }));
  const cents = lines.reduce((s, l) => s + (l.cents % 100), 0), dollars = lines.reduce((s, l) => s + Math.floor(l.cents / 100), 0);
  return (
    <div className={`${panel} flex flex-col gap-1`} data-testid="addup">
      <p className="text-center text-xl font-bold">What's the total?</p>
      {lines.map((l, i) => (
        <div key={i} className="flex items-baseline justify-between gap-2 text-lg font-bold">
          <span className="min-w-0">{l.label}</span>
          <span className="shrink-0 font-mono">{level.lineTotals || l.qty === 1 || hints >= 1 ? fmt(l.cents) : `${l.qty} × ${fmt(l.each)}`}</span>
        </div>
      ))}
      {hints >= 1 && (
        <p className="border-t-2 border-dashed border-ink/50 pt-1 text-base font-semibold text-plum" data-testid="hint1">Line the prices up by the dot. Add the cents, then the dollars.</p>
      )}
      {hints >= 1 && lines.some((l) => l.qty > 1) && !level.lineTotals && (
        <p className="text-base text-plum">{lines.filter((l) => l.qty > 1).map((l) => `${l.qty} × ${fmt(l.each)} = ${fmt(l.cents)}`).join(", ")}</p>
      )}
      {hints >= 2 && (
        <p className="rounded-2xl bg-mustard/40 px-2 py-1 text-lg font-bold leading-snug" data-testid="hint2">
          {cents > 0 ? <>Cents first: {cents}¢{cents >= 100 ? <> = {fmt(cents)}</> : null}. </> : null}Dollars: ${dollars}. {cents > 0 ? "Now put them together!" : ""}
        </p>
      )}
      <span className="hidden" data-testid="answer">{total}</span>
    </div>
  );
}

function Register({ typed, onKey, onEnter, extra, short }: { typed: number; onKey: (k: string) => void; onEnter: () => void; extra: ReactNode; short: boolean }) {
  const keys = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "clear", "0", "back"];
  return (
    <div className="flex w-full flex-col items-center gap-2" data-testid="register">
      <div className={`w-full rounded-2xl border-[3px] border-ink bg-pine px-4 text-right font-bold text-[#b8f5c8] ${short ? "py-0 text-4xl" : "py-1 text-5xl"}`} data-testid="display">{fmt(typed)}</div>
      <div className="grid w-full grid-cols-3 gap-2 rounded-3xl bg-berry p-2 shadow-lg">
        {keys.map((k) => (
          <button key={k} onClick={() => onKey(k)} data-key={k} aria-label={k === "back" ? "Delete" : k === "clear" ? "Clear" : k}
            className={`rounded-2xl bg-cream font-bold text-ink shadow active:scale-95 ${short ? "h-11 text-2xl" : "h-14 text-3xl"}`}>
            {k === "back" ? "⌫" : k === "clear" ? "C" : k}
          </button>
        ))}
        <button onClick={onEnter} data-testid="enter" className={`col-span-3 rounded-2xl bg-[#5aa84a] font-bold text-white shadow active:scale-95 ${short ? "h-11 text-2xl" : "h-14 text-3xl"}`}>Enter</button>
      </div>
      {extra}
    </div>
  );
}

function Drawer({ level, onGive, glow, wide, short }: { level: Level; onGive: (m: Money) => void; glow: Money | null; wide: boolean; short: boolean }) {
  return (
    <div className="flex h-full min-h-0 flex-col rounded-3xl border-[3px] border-ink bg-mustard p-2 shadow-lg" data-testid="drawer">
      <p className="pb-1 text-center text-xl font-bold text-ink">Drawer</p>
      <div className={`grid min-h-0 flex-1 gap-2 ${wide ? "grid-cols-2" : "grid-cols-4"}`} style={{ gridAutoRows: "minmax(3.5rem, 1fr)" }}>
        {level.drawer.slice().sort((a, b) => MONEY[b].cents - MONEY[a].cents).map((m) => (
          <button key={m} onClick={() => onGive(m)} data-give={m} aria-label={`Give a ${MONEY[m].name}`}
            style={glow === m ? { borderColor: "#c4476f", borderWidth: 5 } : undefined}
            className={`flex min-w-0 items-center justify-center rounded-2xl bg-[#fbe7b4] p-1 shadow active:scale-90 ${glow === m ? "anim-bob" : ""}`}>
            <span className={`block ${pieceSize(m, short)}`}><MoneyPiece m={m} /></span>
          </button>
        ))}
      </div>
    </div>
  );
}

function Receipt({ kid, level, prices, ticket, total, paid, change, tip, who, wide, last, onNext }: {
  kid: string; level: Level; prices: Prices; ticket: Line[]; total: number; paid: number; change: number; tip: number;
  who: AnimalId; wide: boolean; last: boolean; onNext: () => void;
}) {
  const rs = rows(ticket);
  return (
    <div className={`flex min-h-0 flex-1 items-center justify-center gap-4 overflow-y-auto ${wide ? "flex-row" : "flex-col"}`}>
      <div className="w-72 max-w-full shrink-0" data-testid="receipt" style={{ animation: "pop .5s ease-out backwards" }}>
        <div className="rounded-t-xl border-[3px] border-b-0 border-ink bg-white px-3 py-2 font-mono text-ink">
          <p className="text-center font-sans text-xl font-bold">{kid}'s Cafe</p>
          <p className="text-center font-sans text-sm">{level.name}</p>
          <div className="my-1 border-t-2 border-dashed border-ink/50" />
          {rs.map((r) => (
            <div key={r.keys[0]} className="flex justify-between gap-2 text-base font-bold">
              <span className="min-w-0 font-sans">{r.qty} {rowName(r)}</span><span>{fmt((prices[r.id] ?? 0) * r.qty)}</span>
            </div>
          ))}
          <div className="my-1 border-t-2 border-dashed border-ink/50" />
          <div className="flex justify-between text-lg font-bold"><span className="font-sans">Total</span><span>{fmt(total)}</span></div>
          <div className="flex justify-between text-base"><span className="font-sans">Paid</span><span>{fmt(paid)}</span></div>
          <div className="flex justify-between text-base"><span className="font-sans">Change</span><span data-testid="receipt-change">{fmt(change)}</span></div>
          {tip > 0 && <div className="flex justify-between text-base font-bold text-berry"><span className="font-sans">Tip</span><span data-testid="tip">{fmt(tip)}</span></div>}
          <p className="mt-1 text-center font-sans text-lg font-bold text-berry">Thank you! Come again!</p>
        </div>
        <svg viewBox="0 0 100 6" preserveAspectRatio="none" className="block h-3 w-full" aria-hidden>
          <path d={`M0 0 ${Array.from({ length: 10 }, (_, i) => `L${i * 10 + 5} 6 L${i * 10 + 10} 0`).join(" ")} Z`} fill="#ffffff" stroke="#2b2540" strokeWidth={1.2} />
        </svg>
      </div>
      <div className="flex flex-col items-center gap-2">
        <span className="block h-24 w-24"><AnimalFace id={who} happy /></span>
        {tip > 0 && <p className="anim-pop flex items-center gap-1 rounded-full bg-cream px-3 py-1 text-xl font-bold text-ink"><span className="block h-8 w-8"><TipJar cents={tip} /></span> +{fmtShort(tip)} tip!</p>}
        <button onClick={onNext} data-testid="next" className={`anim-bob ${greenBtn} text-3xl`}>{last ? "Close the cafe" : "Next customer"} <span className="emoji">▶️</span></button>
      </div>
    </div>
  );
}

function Closed({ kid, level, day, stars, totalStars, savings, newLevel, onAgain, onDoor, wide }: {
  kid: string; level: Level; day: DayResult; stars: number; totalStars: number; savings: number; newLevel: Level | null;
  onAgain: () => void; onDoor: () => void; wide: boolean;
}) {
  const next = LEVELS.find((l) => l.need > totalStars);
  return (
    <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-3 overflow-y-auto" data-testid="closed">
      <div className={`${panel} w-full max-w-lg px-4 py-3`}>
        <p className="text-center text-3xl font-bold">Closing time!</p>
        <p className="text-center text-lg font-semibold">{kid}'s {level.name} served {day.served} customers.</p>
        <div className="my-2 flex justify-center gap-1 text-4xl" data-testid="day-stars" data-stars={stars}>
          {[1, 2, 3].map((i) => <span key={i} className="emoji" style={i > stars ? { opacity: 0.25 } : undefined}>⭐</span>)}
        </div>
        <div className={`grid gap-1 text-xl font-bold ${wide ? "grid-cols-2" : "grid-cols-1"}`}>
          <p>Sales <span className="float-right font-mono">{fmt(day.sales)}</span></p>
          <p>Tips <span className="float-right font-mono">{fmt(day.tips)}</span></p>
          <p>Today <span className="float-right font-mono" data-testid="day-total">{fmt(day.sales + day.tips)}</span></p>
          <p>Savings <span className="float-right font-mono">{fmt(savings)}</span></p>
        </div>
        <p className="mt-2 text-center text-lg font-semibold">
          {newLevel ? <span className="font-bold text-berry">New! The {newLevel.name} is open.</span>
            : next ? `${next.need - totalStars} more cafe ${next.need - totalStars === 1 ? "star" : "stars"} opens the ${next.name}.` : "Every level is open. Go for three stars!"}
        </p>
        <p className="text-center text-base text-ink/70">Stars: one for opening, one for {HAZEL_CAFE_TUNING.perfectForTwoStars} smooth sales, one for a whole smooth day.</p>
      </div>
      <div className="flex gap-3">
        <button onClick={onDoor} className={whiteBtn}><span className="emoji">🚪</span> Door</button>
        <button onClick={onAgain} data-testid="again" className={greenBtn}>{newLevel ? `Open the ${newLevel.name}` : "Open again"}</button>
      </div>
    </div>
  );
}
