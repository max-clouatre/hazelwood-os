import { useEffect, useRef, useState } from "react";
import { Burst } from "../components/Burst";
import { addStar } from "../lib/store";
import { say } from "../lib/speech";
import { AbilityIcon, BerryIcon, BookIcon, BudIcon, CritterArt, DiceIcon, DrawerIcon, GoIcon, LockIcon, MirrorIcon, MoveIcon, SeedEgg, ShuffleIcon, SpeakerIcon, UndoIcon } from "./hollowhatch/Art";
import { ABILITY_NAME, ABILITY_SAY, abilitiesOf, addPart, COLORS, critterById, CRITTERS, danceFor, DRAWERS, FLOWERS, freshCreature, grow, growthReady, gather, HANDLES, HOLLOWHATCH_TUNING, howFor, kidName, loadSave, MOVES, NAMES, PARTS, PATTERNS, sisterOf, surprise, tuneFor, unlockedDrawers, writeSave } from "./hollowhatch/data";
import type { Ability, CreatureSpec, CritterId, Drawer, Handle, HollowhatchSave, Move } from "./hollowhatch/data";
import type { Game, Spot } from "./hollowhatch/scene";
import { berrySound, crackSound, flowerNote, friendSound, growSound, lullNote, moveSound, pop, squishSound } from "./hollowhatch/sound";
import type { ActivityProps } from "./types";

type Screen = "egg" | "hatchery" | "world";
type Tab = "shape" | "colors" | "parts";
type Play = { id: CritterId; kind: "dance" | "song"; seq: (Move | number)[]; step: number; phase: "watch" | "turn"; show: number; misses: number };
const randName = () => NAMES[Math.floor(Math.random() * NAMES.length)];
const btn = "rounded-2xl border-[3px] border-ink font-bold text-ink shadow-[3px_3px_0_#2b2540] active:translate-y-[2px] active:shadow-none";

/** Hollowhatch: hatch a seed-egg, shape your own hatchling, explore Dewdrop Hollow, make friends and grow. Each girl raises her own; her sister's lives next door. */
export default function Hollowhatch({ profile }: ActivityProps) {
  const violet = profile === "violet";
  const [save, setSave] = useState<HollowhatchSave>(() => loadSave(profile)); const saveRef = useRef(save); saveRef.current = save;
  const commit = (s: HollowhatchSave) => { saveRef.current = s; writeSave(profile, s); setSave(s); };
  const sister = loadSave(sisterOf(profile)).creature;
  const [screen, setScreen] = useState<Screen>(save.creature ? "world" : "egg");
  const [cracks, setCracks] = useState(0);
  const [tab, setTab] = useState<Tab>("shape"); const [drawer, setDrawer] = useState<Drawer>("eyes");
  const [msg, setMsg] = useState(""); const [burst, setBurst] = useState(0); const [journal, setJournal] = useState(false);
  const [near, setNear] = useState<CritterId | null>(null); const [spot, setSpot] = useState<Spot>(null);
  const [play, setPlay] = useState<Play | null>(null); const playRef = useRef(play); playRef.current = play;
  const [grewNote, setGrewNote] = useState(""); const [fps, setFps] = useState(0);
  const [ready, setReady] = useState(false); const [failed, setFailed] = useState(false);
  const box = useRef<HTMLDivElement>(null); const game = useRef<Game | null>(null); const tag = useRef<HTMLDivElement>(null);
  const knobs = useRef<Partial<Record<Handle, HTMLDivElement | null>>>({});
  const timers = useRef<number[]>([]); const clearTimers = () => { timers.current.forEach((t) => window.clearTimeout(t)); timers.current = []; };
  const later = (ms: number, fn: () => void) => { timers.current.push(window.setTimeout(fn, ms)); };
  const flash = (t: string, speak = true) => { setMsg(t); if (speak) say(t); window.setTimeout(() => setMsg((m) => (m === t ? "" : m)), 3400); };
  const creature = save.creature;
  const abilities = abilitiesOf(creature);

  // ---- the 3D scene (three.js loads only when the game opens)
  useEffect(() => {
    let dead = false; let ro: ResizeObserver | null = null; let canvas: HTMLCanvasElement | null = null; let poll = 0;
    (async () => {
      try {
        const THREE = await import("three"); const { createGame } = await import("./hollowhatch/scene");
        if (dead || !box.current) return; const el = box.current;
        canvas = document.createElement("canvas"); canvas.style.cssText = "position:absolute;left:0;top:0;width:100%;height:100%;image-rendering:pixelated;image-rendering:crisp-edges;display:block";
        el.insertBefore(canvas, el.firstChild);
        const dims = () => { const r = el.getBoundingClientRect(); const ps = Math.max(2, Math.round(Math.max(r.width, r.height) / 330)); return [Math.floor(r.width / ps), Math.floor(r.height / ps)]; };
        const [w0, h0] = dims();
        const g = createGame(THREE, canvas, w0, h0, {
          spec: saveRef.current.creature ?? freshCreature("Mimi"), sister,
          abilities: () => abilitiesOf(saveRef.current.creature), grown: () => saveRef.current.grown, friends: () => saveRef.current.friends,
          onBerry: () => { berrySound(); commit(gather(saveRef.current)); },
          onNear: (id) => { setNear(id); if (!id) { clearTimers(); setPlay(null); } else if (!saveRef.current.friends.includes(id)) { const c = critterById(id); say(violet ? c.askViolet : c.ask); } },
          onSpot: (s) => setSpot(s),
          onHint: (k) => flash(k === "pond" ? (violet ? "Splash! You need fins to swim. Try the Mirror Pond!" : "The pond is too deep. Fins would let you swim! Add some at the Mirror Pond.") : (violet ? "A big log! Feet help you hop. Try the Mirror Pond!" : "A log is in the way. Feet would let you hop over it! Add some at the Mirror Pond.")),
          onSpec: (s) => { commit({ ...saveRef.current, creature: s }); },
          onPartOff: () => { pop(); flash("Popped off!", false); },
        });
        game.current = g; if (tag.current) g.setTagEl(tag.current); g.setHandleEls(knobs.current);
        if (!saveRef.current.creature) g.setMode("hatchery");
        setReady(true);
        poll = window.setInterval(() => setFps(g.stats().fps), 1000);
        const refit = () => { const [w, h] = dims(); g.resize(w, h); };
        if (typeof ResizeObserver !== "undefined") { ro = new ResizeObserver(refit); ro.observe(el); } else window.addEventListener("resize", refit);
        (window as unknown as { __hollow?: unknown }).__hollow = { stats: () => g.stats(), walkTo: g.walkTo, save: () => saveRef.current, screenOf: g.screenOf, play: () => playRef.current };
      } catch { if (!dead) setFailed(true); }
    })();
    return () => { dead = true; ro?.disconnect(); window.clearInterval(poll); clearTimers(); game.current?.dispose(); game.current = null; canvas?.remove(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => { game.current?.setMode(screen === "world" ? "world" : "hatchery"); if (screen !== "world") { setNear(null); setPlay(null); clearTimers(); } }, [screen, ready]);

  // ---- hatching
  const tapEgg = () => {
    crackSound(); const n = cracks + 1; setCracks(n);
    if (n === 1) say(violet ? "Tap tap! Something is wiggling inside!" : "Something is wiggling inside. Keep tapping!");
    if (n >= 4) {
      const c = freshCreature(randName()); commit({ ...saveRef.current, creature: c }); game.current?.setSpec(c); addStar(profile, 1); setBurst((b) => b + 1); friendSound();
      setScreen("hatchery"); setTab("shape");
      say(violet ? `It hatched! Hello, ${c.name}! Squish and color your hatchling.` : `It hatched! Meet ${c.name}. Squish the body, pick colors and add parts. Then go explore!`);
    }
  };

  // ---- the Hatchery: every change saves right away
  const edit = (c: CreatureSpec) => { commit({ ...saveRef.current, creature: c }); game.current?.setSpec(c); };
  const doneHatchery = () => {
    const s = saveRef.current; const fresh = abilitiesOf(s.creature).filter((a) => !s.seenAbility.includes(a));
    commit({ ...s, seenAbility: [...s.seenAbility, ...fresh] }); setScreen("world");
    if (fresh.length) flash(ABILITY_SAY[fresh[0]]); else say(violet ? "Let's explore!" : "Off to explore Dewdrop Hollow!");
  };

  // ---- making friends
  const befriend = (id: CritterId) => {
    clearTimers(); setPlay(null); const c = critterById(id); const s = saveRef.current; if (s.friends.includes(id)) return;
    commit({ ...s, friends: [...s.friends, id] }); friendSound(); game.current?.critterAct(id, "happy"); game.current?.celebrate(); addStar(profile, 1); setBurst((b) => b + 1);
    flash(violet ? `Yay! ${c.name} is your friend!` : `${c.thanks}${violet ? "" : " Name your friend in the Journal."}`);
  };
  const giveBerry = (id: CritterId) => {
    const s = saveRef.current; if (s.berries < 1) { flash(violet ? "Find a red berry first!" : "Find a dewberry first! They grow on the bushes."); return; }
    commit({ ...s, berries: s.berries - 1 }); pop(); game.current?.hatchlingAct("hop"); later(500, () => befriend(id));
  };
  const watch = (p: Play) => {
    clearTimers(); setPlay({ ...p, phase: "watch", show: -1, step: 0 });
    p.seq.forEach((m, i) => later(700 + i * 950, () => { setPlay((cur) => (cur ? { ...cur, show: i } : cur)); if (p.kind === "song") { game.current?.critterAct(p.id, "note"); lullNote(m as number); } else { game.current?.critterAct(p.id, m as Move); moveSound(m as string); } }));
    later(700 + p.seq.length * 950 + 200, () => { setPlay((cur) => (cur ? { ...cur, phase: "turn", show: -1 } : cur)); say(violet ? "Your turn!" : "Your turn!"); });
  };
  const startPlay = (id: CritterId) => {
    const c = critterById(id); const how = howFor(c, profile);
    const p: Play = { id, kind: how === "song" ? "song" : "dance", seq: how === "song" ? tuneFor() : danceFor(), step: 0, phase: "watch", show: -1, misses: 0 };
    say(how === "song" ? "Listen to Lull's tune." : `Watch ${c.name} dance!`); watch(p);
  };
  const answer = (v: Move | number) => {
    const p = playRef.current; if (!p || p.phase !== "turn") return;
    if (p.kind === "song") flowerNote(v as number); else { game.current?.hatchlingAct(v as Move); moveSound(v as string); }
    if (p.seq[p.step] === v) { const step = p.step + 1; if (step >= p.seq.length) { setPlay({ ...p, step }); later(700, () => befriend(p.id)); } else setPlay({ ...p, step }); }
    else { const np = { ...p, misses: p.misses + 1 }; say(violet ? "Oops! Watch again." : "Almost! Watch again."); later(600, () => watch(np)); setPlay({ ...np, phase: "watch" }); }
  };

  // ---- growing
  const doGrow = () => {
    const s = saveRef.current; if (!growthReady(s)) return; const n = grow(s); commit(n); if (n.creature) game.current?.setSpec(n.creature);
    growSound(); game.current?.celebrate(); addStar(profile, 2); setBurst((b) => b + 1);
    const note = n.grown === 1 ? (violet ? "You grew bigger! Now you can add long legs. And look, the gate is full of flowers!" : "Growth spurt! You're bigger now. New at the Mirror Pond: long legs. And the gate to Clover Meadow is blooming!") : (violet ? "You grew even bigger!" : "Another growth spurt! You're getting so big.");
    setGrewNote(note); say(note);
  };

  // ---- pointer input on the 3D view
  const ptr = useRef<{ id: number; x: number; y: number; moved: boolean } | null>(null);
  const onDown = (e: React.PointerEvent) => {
    const g = game.current; if (!g || journal) return; ptr.current = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false };
    try { (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); } catch { /* old browser */ }
    if (screen === "world") g.tap(e.clientX, e.clientY); else if (screen === "hatchery") g.hatchDown(e.clientX, e.clientY);
  };
  const onMove = (e: React.PointerEvent) => {
    const g = game.current; const p = ptr.current; if (!g || !p || p.id !== e.pointerId) return; if (Math.hypot(e.clientX - p.x, e.clientY - p.y) > 8) p.moved = true;
    if (screen === "world") { if (p.moved) g.hold(e.clientX, e.clientY); } else if (screen === "hatchery") g.hatchMove(e.clientX, e.clientY);
  };
  const onUp = (e: React.PointerEvent) => {
    const g = game.current; const p = ptr.current; if (!g || !p || p.id !== e.pointerId) return; ptr.current = null;
    if (screen === "hatchery") { g.hatchUp(); if (!p.moved) { g.hatchlingAct("wiggle"); squishSound(); } }
  };
  const knobDown = (h: Handle) => (e: React.PointerEvent) => { e.stopPropagation(); const g = game.current; if (!g) return; ptr.current = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: true }; try { (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); } catch { /* old browser */ } g.handleDown(h, e.clientX, e.clientY); squishSound(); };
  const knobMove = (e: React.PointerEvent) => { e.stopPropagation(); const p = ptr.current; if (p && p.id === e.pointerId) game.current?.hatchMove(e.clientX, e.clientY); };
  const knobUp = (e: React.PointerEvent) => { e.stopPropagation(); const p = ptr.current; if (p && p.id === e.pointerId) { ptr.current = null; game.current?.hatchUp(); squishSound(); } };

  const nearC = near ? critterById(near) : null; const nearFriend = !!near && save.friends.includes(near);
  const canGrow = growthReady(save); const budMax = HOLLOWHATCH_TUNING.growBerries;
  const unlocked = unlockedDrawers(save);
  const friendName = (id: CritterId) => save.names[id] || critterById(id).name;
  const sisterLabel = sister ? `${kidName(sisterOf(profile))}'s ${sister.name}` : "";
  const spotLine = spot === "mirror" ? "" : spot === "gate" ? (save.grown ? "Clover Meadow is waking up. Coming soon!" : "The gate is tangled shut. Grow bigger to open it!") : spot === "nest" ? `${sisterLabel} lives next door!` : "";
  useEffect(() => { if (spotLine && screen === "world") say(spotLine); }, [spot]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="relative flex h-full flex-col overflow-hidden bg-[#2f5140] text-ink" data-testid="hollowhatch">
      <div ref={box} className="relative min-h-0 flex-1" style={{ touchAction: "none" }} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp} data-testid="hh-view">
        {!ready && !failed && <p className="absolute inset-0 flex items-center justify-center text-xl font-bold text-cream">Waking up the hollow…</p>}
        {failed && <div className="absolute inset-0 z-30 flex flex-col items-center justify-center gap-3 bg-[#2f5140] p-6 text-center text-cream" data-testid="hh-flat"><SeedEgg cracks={0} className="h-40 w-36" /><p className="text-2xl font-bold">The hollow is asleep on this screen.</p><p className="text-lg">Ask a grown-up to check for updates.</p></div>}
        <div ref={tag} className="pointer-events-none absolute left-0 top-0 whitespace-nowrap rounded-xl border-[3px] border-ink bg-cream px-2 text-base font-bold" style={{ display: "none" }} data-testid="hh-sister-tag">{sisterLabel}</div>
        {screen === "hatchery" && tab === "shape" && HANDLES.map((h) => (
          <div key={h} ref={(el) => { knobs.current[h] = el; game.current?.setHandleEls(knobs.current); }} onPointerDown={knobDown(h)} onPointerMove={knobMove} onPointerUp={knobUp} onPointerCancel={knobUp}
            className="absolute left-0 top-0 flex h-12 w-12 items-center justify-center rounded-full border-[3px] border-ink bg-mustard shadow-[2px_2px_0_#2b2540]" style={{ touchAction: "none" }} aria-label={`Squish ${h}`} data-testid={`hh-knob-${h}`}>
            <span className="h-3 w-3 rounded-full bg-ink" />
          </div>))}
      </div>

      {/* ---- egg */}
      {screen === "egg" && !failed && (
        <button onClick={tapEgg} className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-3 bg-[#2f5140] text-cream" aria-label="Tap the seed-egg" data-testid="hh-egg">
          <p className="text-3xl font-bold">A seed-egg in the hollow!</p>
          <SeedEgg cracks={cracks} className={`h-56 w-48 ${cracks ? "anim-pop" : ""}`} key={cracks} />
          <p className="text-2xl font-bold">{cracks === 0 ? "Tap it!" : cracks < 3 ? "Tap again!" : "One more tap!"}</p>
        </button>
      )}

      {/* ---- top bar */}
      {screen !== "egg" && (
        <div className="pointer-events-none absolute inset-x-0 top-1 z-10 flex flex-wrap items-start justify-between gap-2 px-2">
          {screen === "world" ? (
            <div className="pointer-events-auto flex flex-wrap items-center gap-2">
              <span className="flex items-center gap-1 rounded-2xl border-[3px] border-ink bg-cream px-2 py-0.5 text-2xl font-bold" data-testid="hh-berries"><BerryIcon className="h-8 w-8" />{save.berries}</span>
              <span className="flex items-center gap-1 rounded-2xl border-[3px] border-ink bg-cream px-2 py-1" data-testid="hh-bud" aria-label={`Growing: ${save.bud} of ${budMax}`}>
                <BudIcon className="h-7 w-7" />
                <span className="flex gap-0.5">{Array.from({ length: budMax }, (_, i) => <span key={i} className={`h-4 w-2.5 rounded-sm border-2 border-ink ${i < save.bud ? "bg-[#6cc24a]" : "bg-white"}`} />)}</span>
              </span>
            </div>
          ) : (
            <div className="pointer-events-auto flex items-center gap-2 rounded-2xl border-[3px] border-ink bg-cream px-2 py-1">
              {violet || !creature ? <span className="text-2xl font-bold" data-testid="hh-name">{creature?.name}</span>
                : <input value={creature.name} maxLength={14} onChange={(e) => edit({ ...creature, name: e.target.value })} className="w-36 rounded-lg border-2 border-ink bg-white px-2 text-2xl font-bold" aria-label="Your hatchling's name" data-testid="hh-name" />}
              {creature && <button onClick={() => { const nm = randName(); edit({ ...creature, name: nm }); say(`${nm}!`); }} className="h-9 w-9" aria-label="New name"><ShuffleIcon className="h-9 w-9" /></button>}
              {creature && <button onClick={() => say(`My hatchling is ${creature.name}`)} className="h-9 w-9" aria-label="Say the name"><SpeakerIcon className="h-9 w-9" /></button>}
            </div>
          )}
          <div className="pointer-events-auto flex items-center gap-2">
            <span className="rounded-lg bg-ink/60 px-1.5 text-xs font-bold text-cream" data-testid="hh-fps">{fps} fps</span>
            {screen === "world" && <button onClick={() => setScreen("hatchery")} className={`${btn} flex items-center gap-1 bg-[#cfe8ff] px-2 py-1 text-lg`} aria-label="Mirror Pond"><MirrorIcon className="h-8 w-8" />{violet ? "" : "Mirror Pond"}</button>}
            {screen === "world" && <button onClick={() => { setJournal(true); say(violet ? "Your friends!" : "Your Field Journal."); }} className={`${btn} flex items-center gap-1 bg-[#ffd9e4] px-2 py-1 text-lg`} aria-label="Journal"><BookIcon className="h-8 w-8" />{violet ? "" : "Journal"}</button>}
          </div>
        </div>
      )}

      {/* ---- world: messages, friends, growing */}
      {screen === "world" && (
        <>
          {canGrow && !play && <button onClick={doGrow} className={`${btn} anim-pop absolute left-1/2 top-[18%] z-20 flex -translate-x-1/2 items-center gap-2 bg-[#6cc24a] px-5 py-3 text-3xl`} data-testid="hh-grow"><BudIcon className="h-12 w-12" />Grow!</button>}
          {grewNote && <div className="absolute inset-x-3 top-[20%] z-30 mx-auto flex max-w-md flex-col items-center gap-2 rounded-3xl border-[3px] border-ink bg-cream p-4 text-center shadow-[4px_4px_0_#2b2540]" data-testid="hh-grew"><BudIcon className="h-16 w-16" /><p className="text-xl font-bold">{grewNote}</p><button onClick={() => setGrewNote("")} className={`${btn} bg-mustard px-6 py-2 text-2xl`}>Yay!</button></div>}
          <div className="absolute inset-x-0 bottom-0 z-10 flex flex-col items-center gap-2 px-2 pb-2">
            {spot === "mirror" && <button onClick={() => setScreen("hatchery")} className={`${btn} flex items-center gap-2 bg-[#cfe8ff] px-4 py-2 text-2xl`} data-testid="hh-mirror-go"><MirrorIcon className="h-10 w-10" />Change my hatchling</button>}
            {spotLine && <p className="rounded-2xl border-[3px] border-ink bg-cream px-3 py-1 text-xl font-bold" data-testid="hh-spot">{spotLine}</p>}
            {nearC && nearFriend && <p className="flex items-center gap-2 rounded-2xl border-[3px] border-ink bg-[#ffd9e4] px-3 py-1 text-xl font-bold"><CritterArt id={nearC.id} className="h-10 w-10" />{friendName(nearC.id)} is your friend!</p>}
            {nearC && !nearFriend && (
              <div className="w-full max-w-xl rounded-3xl border-[3px] border-ink bg-cream p-3 shadow-[4px_4px_0_#2b2540]" data-testid="hh-friend-panel">
                <div className="flex items-center gap-2">
                  <CritterArt id={nearC.id} className="h-14 w-14 shrink-0" />
                  <p className="flex-1 text-xl font-bold leading-tight">{play ? (play.phase === "watch" ? (play.kind === "song" ? "Listen…" : "Watch…") : "Your turn!") : violet ? nearC.askViolet : nearC.ask}</p>
                  <button onClick={() => say(violet ? nearC.askViolet : nearC.ask)} className="h-10 w-10 shrink-0" aria-label="Say it again"><SpeakerIcon className="h-10 w-10" /></button>
                </div>
                {howFor(nearC, profile) === "snack" && <div className="mt-2 flex justify-center"><button onClick={() => giveBerry(nearC.id)} className={`${btn} flex items-center gap-2 bg-[#ffb3c0] px-5 py-2 text-2xl`} data-testid="hh-give"><BerryIcon className="h-10 w-10" />Give a berry</button></div>}
                {howFor(nearC, profile) !== "snack" && !play && <div className="mt-2 flex justify-center"><button onClick={() => startPlay(nearC.id)} className={`${btn} bg-mustard px-6 py-2 text-2xl`} data-testid="hh-start">{howFor(nearC, profile) === "song" ? "Listen!" : "Let's dance!"}</button></div>}
                {play && (
                  <>
                    <div className="mt-2 flex justify-center gap-2" data-testid="hh-seq">{play.seq.map((_, i) => <span key={i} className={`h-5 w-5 rounded-full border-[3px] border-ink ${i < play.step ? "bg-[#6cc24a]" : play.show === i ? "bg-mustard" : "bg-white"}`} />)}</div>
                    {play.kind === "dance" ? (
                      <div className="mt-2 flex justify-center gap-2" data-testid="hh-moves">
                        {MOVES.map((m) => { const hint = play.phase === "turn" && (violet || play.misses > 0) && play.seq[play.step] === m; const showing = play.phase === "watch" && play.show >= 0 && play.seq[play.show] === m;
                          return <button key={m} disabled={play.phase !== "turn"} onClick={() => answer(m)} aria-label={m} className={`${btn} flex w-24 flex-col items-center bg-white p-1 text-lg ${hint || showing ? "ring-4 ring-mustard" : ""} ${play.phase !== "turn" ? "opacity-80" : ""}`}><MoveIcon move={m} className="h-14 w-14" />{m === "hop" ? "Hop" : m === "spin" ? "Spin" : "Wiggle"}</button>; })}
                      </div>
                    ) : (
                      <div className="mt-2 flex justify-center gap-2" data-testid="hh-flowers">
                        {FLOWERS.map((f, i) => { const hint = play.phase === "turn" && play.misses > 0 && play.seq[play.step] === i; const showing = play.phase === "watch" && play.show >= 0 && play.seq[play.show] === i;
                          return <button key={i} disabled={play.phase !== "turn"} onClick={() => answer(i)} aria-label={`Flower ${i + 1}`} className={`h-16 w-14 rounded-t-full rounded-b-2xl border-[3px] border-ink shadow-[3px_3px_0_#2b2540] active:translate-y-[2px] ${hint || showing ? "ring-4 ring-white -translate-y-2" : ""}`} style={{ background: f.color }} />; })}
                      </div>
                    )}
                  </>
                )}
              </div>
            )}
          </div>
          {!nearC && !spot && !msg && <p className="pointer-events-none absolute inset-x-0 bottom-2 z-10 mx-auto w-fit rounded-2xl bg-ink/70 px-3 py-1 text-center text-lg font-bold text-cream" data-testid="hh-hint">{save.friends.length < CRITTERS.length ? (violet ? "Tap the grass to walk!" : "Tap the grass to walk. Find berries and friends!") : "You made every friend in Dewdrop Hollow!"}</p>}
        </>
      )}

      {/* ---- Hatchery panel */}
      {screen === "hatchery" && creature && !failed && (
        <div className="z-10 flex flex-col gap-2 border-t-[3px] border-ink bg-[#fbf3df] p-2" data-testid="hh-hatchery">
          <div className="flex flex-wrap items-center justify-center gap-2">
            {(["shape", "colors", "parts"] as Tab[]).map((t) => <button key={t} onClick={() => { setTab(t); pop(); if (violet) say(t === "shape" ? "Squish!" : t === "colors" ? "Colors!" : "Parts!"); }} aria-pressed={tab === t} className={`${btn} px-4 py-1 text-xl ${tab === t ? "bg-mustard" : "bg-white"}`}>{t === "shape" ? "Squish" : t === "colors" ? "Colors" : "Parts"}</button>)}
          </div>
          {tab === "shape" && <p className="text-center text-lg font-bold">{violet ? "Drag the yellow dots!" : "Drag the yellow dots to squish and stretch. Drag the hatchling to turn it."}</p>}
          {tab === "colors" && (
            <div className="flex flex-col items-center gap-2">
              <div className="flex flex-wrap justify-center gap-2" data-testid="hh-colors">{COLORS.map((c) => <button key={c.id} onClick={() => { edit({ ...creature, body: { ...creature.body, color: c.id } }); pop(); if (violet) say(c.name); }} aria-label={c.name} aria-pressed={creature.body.color === c.id} className={`h-12 w-12 rounded-full border-[3px] border-ink ${creature.body.color === c.id ? "ring-4 ring-ink ring-offset-2" : ""}`} style={{ background: c.hex }} />)}</div>
              <div className="flex flex-wrap justify-center gap-2">{PATTERNS.map((p) => <button key={p.id} onClick={() => { edit({ ...creature, body: { ...creature.body, pattern: p.id } }); pop(); if (violet) say(p.name); }} aria-pressed={creature.body.pattern === p.id} className={`${btn} px-3 py-1 text-lg ${creature.body.pattern === p.id ? "bg-mustard" : "bg-white"}`}>{p.name}</button>)}</div>
            </div>
          )}
          {tab === "parts" && (
            <div className="flex flex-col items-center gap-2">
              <div className="flex flex-wrap justify-center gap-1.5">{DRAWERS.map((d) => { const open = unlocked.includes(d.id); return <button key={d.id} onClick={() => { if (!open) { flash(violet ? "Grow bigger to open this!" : "Grow bigger to open the legs drawer!"); return; } setDrawer(d.id); pop(); if (violet) say(d.name); }} aria-pressed={drawer === d.id} aria-label={`${d.name} drawer`} className={`${btn} flex items-center gap-1 px-2 py-1 text-base ${drawer === d.id ? "bg-mustard" : open ? "bg-white" : "bg-gray-300"}`}>{open ? <DrawerIcon drawer={d.id} className="h-7 w-7" /> : <LockIcon className="h-7 w-7" />}{violet ? "" : d.name}</button>; })}</div>
              <div className="flex flex-wrap justify-center gap-2" data-testid="hh-parts">{PARTS.filter((p) => p.drawer === drawer && unlocked.includes(p.drawer)).map((p) => <button key={p.id} onClick={() => { const n = addPart(creature, p.id); if (n === creature) { flash("That's a lot of parts! Drag one off first."); return; } edit(n); pop(); say(p.name); }} aria-label={`Add ${p.name}`} className={`${btn} flex w-28 flex-col items-center bg-white p-1 text-base leading-tight`}><DrawerIcon drawer={p.drawer} className="h-9 w-9" />{p.name}{p.ability && <span className="text-xs font-bold text-[#2f5fa8]">{ABILITY_NAME[p.ability]}</span>}</button>)}</div>
              {!violet && <p className="text-center text-sm font-bold">Drag a part to move it. Drag it off the body to take it off.</p>}
            </div>
          )}
          <div className="flex flex-wrap items-center justify-center gap-2">
            <button onClick={() => { const c = surprise(creature.name, creature.size, unlocked); edit(c); squishSound(); say("Surprise!"); }} className={`${btn} flex items-center gap-1 bg-[#d8c6ff] px-3 py-1 text-xl`} data-testid="hh-surprise"><DiceIcon className="h-8 w-8" />Surprise me</button>
            <button onClick={() => { if (creature.parts.length) { edit({ ...creature, parts: creature.parts.slice(0, -1) }); pop(); } }} className={`${btn} flex items-center gap-1 bg-white px-3 py-1 text-xl`} aria-label="Take off the last part"><UndoIcon className="h-8 w-8" />{violet ? "" : "Undo part"}</button>
            <button onClick={doneHatchery} className={`${btn} flex items-center gap-1 bg-[#6cc24a] px-4 py-1 text-2xl`} data-testid="hh-done">Go explore!<GoIcon className="h-8 w-8" /></button>
          </div>
        </div>
      )}

      {/* ---- Field Journal */}
      {journal && creature && (
        <div className="absolute inset-0 z-30 flex flex-col gap-3 overflow-y-auto bg-[#2f5140] p-3 text-ink" data-testid="hh-journal">
          <div className="flex items-center justify-between"><p className="text-2xl font-bold text-cream">{violet ? "My friends" : "Field Journal"}</p><button onClick={() => setJournal(false)} className={`${btn} bg-white px-4 py-1 text-xl`}>Done</button></div>
          <div className="flex flex-wrap items-center gap-3 rounded-3xl border-[3px] border-ink bg-cream p-3" data-testid="hh-my-card">
            <span className="h-14 w-14 rounded-full border-[3px] border-ink" style={{ background: COLORS.find((c) => c.id === creature.body.color)?.hex }} />
            <div className="min-w-0 flex-1"><p className="text-2xl font-bold">{creature.name}</p><p className="text-base font-bold">{kidName(profile)}'s hatchling · size {creature.size}</p></div>
            <div className="flex flex-wrap gap-2">{abilities.length ? abilities.map((a: Ability) => <span key={a} className="flex flex-col items-center rounded-2xl border-[3px] border-ink bg-white px-2 text-sm font-bold"><AbilityIcon ability={a} className="h-10 w-10" />{ABILITY_NAME[a]}</span>) : <span className="text-base font-bold">Add fins or feet to learn new tricks!</span>}</div>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {CRITTERS.map((c) => { const met = save.friends.includes(c.id); return (
              <div key={c.id} className="flex flex-col items-center gap-1 rounded-3xl border-[3px] border-ink bg-cream p-3 text-center" data-testid={`hh-card-${c.id}`}>
                <CritterArt id={c.id} met={met} className="h-24 w-24" />
                {met ? (violet ? <p className="text-2xl font-bold">{friendName(c.id)}</p>
                  : <input value={save.names[c.id] ?? c.name} maxLength={14} onChange={(e) => commit({ ...saveRef.current, names: { ...saveRef.current.names, [c.id]: e.target.value } })} className="w-40 rounded-lg border-2 border-ink bg-white px-2 text-center text-xl font-bold" aria-label={`Name for ${c.name}`} />) : <p className="text-xl font-bold">Not met yet</p>}
                {met && <p className="text-base">{c.fact}</p>}
                {met && <button onClick={() => say(`${friendName(c.id)}. ${c.fact}`)} className="h-9 w-9" aria-label={`Hear about ${c.name}`}><SpeakerIcon className="h-9 w-9" /></button>}
              </div>); })}
          </div>
          <p className="text-center text-base font-bold text-cream">Berries gathered: {save.gathered} · Growth spurts: {save.grown}</p>
        </div>
      )}

      {msg && <p className="anim-pop pointer-events-none absolute inset-x-3 top-[38%] z-40 mx-auto w-fit max-w-md rounded-2xl border-[3px] border-ink bg-[#fff7d6] px-4 py-2 text-center text-xl font-bold shadow-[4px_4px_0_#2b2540]" data-testid="hh-msg">{msg}</p>}
      {burst > 0 && <Burst key={burst} emojis={["⭐", "✨", "💚", "🌱"]} />}
    </div>
  );
}
