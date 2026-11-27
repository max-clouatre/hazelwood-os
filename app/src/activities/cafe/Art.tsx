// Violet's Cafe art: everything is flat SVG drawn in code with ink outlines (no emoji, no images).
import type { ReactNode } from "react";
import { flavorOf } from "./data";
import type { AnimalId, DrinkSpec, ItemId, MoneyKind } from "./data";

const INK = "#2b2540";
const S = { stroke: INK, strokeWidth: 3.5, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };

function Svg({ children, className, label }: { children: ReactNode; className?: string; label?: string }) {
  return (
    <svg viewBox="0 0 100 100" className={className} role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true}
      preserveAspectRatio="xMidYMid meet" style={{ display: "block", width: "100%", height: "100%" }}>
      {children}
    </svg>
  );
}

const Steam = () => (
  <g fill="none" stroke="#ffffff" strokeWidth={3.5} strokeLinecap="round" opacity={0.9}>
    <path d="M38 22 q-5 -6 0 -12 q5 -6 0 -12" />
    <path d="M52 22 q-5 -6 0 -12 q5 -6 0 -12" />
  </g>
);

/** A made-up drink: cup, flavor color and toppings. */
export function Drink({ d }: { d: DrinkSpec }) {
  const c = flavorOf(d.flavor).color;
  const has = (t: string) => d.tops.indexOf(t as never) >= 0;
  const glass = d.cup === "glass";
  const topY = glass ? 34 : 40; // where the drink's surface is
  const sprinkleColors = ["#e5736b", "#6fb4d6", "#f2b84b", "#7fd1a7", "#c4476f", "#ffffff"];
  return (
    <>
      {has("straw") && <g><rect x={58} y={4} width={7} height={46} rx={3} transform="rotate(16 61 27)" fill="#ffffff" {...S} /><rect x={58} y={12} width={7} height={6} transform="rotate(16 61 27)" fill="#e5736b" /><rect x={58} y={26} width={7} height={6} transform="rotate(16 61 27)" fill="#e5736b" /></g>}
      {glass ? (
        <>
          <path d="M26 30 L74 30 L67 92 L33 92 Z" fill="#eaf6fb" {...S} />
          <path d={`M27.5 ${topY} L72.5 ${topY} L67 90 L33 90 Z`} fill={c} />
          <path d="M26 30 L74 30 L67 92 L33 92 Z" fill="none" {...S} />
          <path d="M33 40 L36 84" stroke="#ffffff" strokeWidth={4} strokeLinecap="round" opacity={0.6} />
        </>
      ) : (
        <>
          <path d="M72 50 q16 0 16 14 q0 14 -16 14" fill="none" {...S} strokeWidth={7} />
          <path d="M72 50 q16 0 16 14 q0 14 -16 14" fill="none" stroke="#f4a0bd" strokeWidth={3} />
          <rect x={20} y={36} width={54} height={56} rx={10} fill="#f4a0bd" {...S} />
          <ellipse cx={47} cy={40} rx={25} ry={6} fill={c} {...S} />
          <circle cx={36} cy={70} r={5} fill="#ffffff" opacity={0.8} /><circle cx={54} cy={74} r={4} fill="#ffffff" opacity={0.8} />
          {!has("whip") && <Steam />}
        </>
      )}
      {has("whip") && (
        <g fill="#ffffff" {...S}>
          <path d={`M${glass ? 28 : 23} ${topY + 2} q-4 -10 8 -12 q2 -10 14 -8 q12 -6 18 4 q12 2 8 16 Z`} />
        </g>
      )}
      {has("marsh") && (
        <g fill="#ffffff" {...S} strokeWidth={2.5}>
          <rect x={glass ? 32 : 30} y={topY - (has("whip") ? 16 : 7)} width={10} height={8} rx={2} />
          <rect x={glass ? 46 : 45} y={topY - (has("whip") ? 20 : 9)} width={10} height={8} rx={2} transform={`rotate(12 50 ${topY - 14})`} />
        </g>
      )}
      {has("sprinkles") && (
        <g>
          {[[36, -8], [44, -13], [52, -9], [60, -12], [40, -3], [56, -4], [48, -6]].map(([x, dy], i) => (
            <rect key={i} x={x} y={topY + dy - (has("whip") ? 6 : -2)} width={6} height={2.6} rx={1.3} fill={sprinkleColors[i % sprinkleColors.length]}
              transform={`rotate(${(i * 47) % 180} ${x + 3} ${topY + dy})`} />
          ))}
        </g>
      )}
      {has("cherry") && (
        <g>
          <path d={`M51 ${topY - (has("whip") ? 18 : 6)} q2 -10 10 -14`} fill="none" stroke={INK} strokeWidth={3} strokeLinecap="round" />
          <circle cx={50} cy={topY - (has("whip") ? 14 : 2)} r={7} fill="#d93b45" {...S} />
          <circle cx={48} cy={topY - (has("whip") ? 16 : 4)} r={2} fill="#ffffff" />
        </g>
      )}
    </>
  );
}

const ART: Record<Exclude<ItemId, "mydrink">, () => JSX.Element> = {
  cocoa: () => (
    <>
      <Steam />
      <path d="M70 46 q16 0 16 14 q0 14 -16 14" fill="none" {...S} strokeWidth={7} />
      <path d="M70 46 q16 0 16 14 q0 14 -16 14" fill="none" stroke="#e5736b" strokeWidth={3} />
      <rect x={18} y={32} width={54} height={58} rx={10} fill="#e5736b" {...S} />
      <ellipse cx={45} cy={36} rx={25} ry={6} fill="#7a4a2e" {...S} />
      <rect x={34} y={28} width={9} height={8} rx={2} fill="#fff" {...S} strokeWidth={2.5} />
      <rect x={47} y={27} width={9} height={8} rx={2} fill="#fff" {...S} strokeWidth={2.5} transform="rotate(14 51 31)" />
      <path d="M30 60 q8 8 16 0 q8 -8 16 0" fill="none" stroke="#fff" strokeWidth={3.5} strokeLinecap="round" />
    </>
  ),
  juice: () => (
    <>
      <rect x={56} y={4} width={7} height={40} rx={3} transform="rotate(14 60 24)" fill="#6fb4d6" {...S} />
      <path d="M26 26 L74 26 L67 92 L33 92 Z" fill="#f5a142" {...S} />
      <circle cx={72} cy={28} r={13} fill="#ffd27a" {...S} />
      <path d="M72 18 L72 38 M62 28 L82 28 M65 21 L79 35 M79 21 L65 35" stroke="#f5a142" strokeWidth={2.5} />
      <path d="M34 36 L37 82" stroke="#fff" strokeWidth={4} strokeLinecap="round" opacity={0.6} />
    </>
  ),
  milk: () => (
    <>
      <path d="M28 34 L50 14 L72 34 Z" fill="#ffffff" {...S} />
      <rect x={28} y={34} width={44} height={58} rx={3} fill="#ffffff" {...S} />
      <rect x={28} y={50} width={44} height={22} fill="#6fb4d6" {...S} />
      <path d="M50 54 q-7 9 0 14 q7 -5 0 -14 Z" fill="#ffffff" {...S} strokeWidth={2.5} />
      <rect x={44} y={8} width={12} height={8} rx={2} fill="#6fb4d6" {...S} />
    </>
  ),
  lemonade: () => (
    <>
      <path d="M28 14 L72 14 L68 92 L32 92 Z" fill="#fff2a8" {...S} />
      <path d="M29.5 26 L70.5 26 L68 90 L32 90 Z" fill="#ffe14d" />
      <path d="M28 14 L72 14 L68 92 L32 92 Z" fill="none" {...S} />
      <rect x={36} y={34} width={12} height={12} rx={2} fill="#ffffff" opacity={0.85} {...S} strokeWidth={2} />
      <rect x={50} y={50} width={12} height={12} rx={2} fill="#ffffff" opacity={0.85} {...S} strokeWidth={2} transform="rotate(18 56 56)" />
      <path d="M58 20 a16 16 0 0 1 30 0 Z" fill="#ffe14d" {...S} transform="rotate(20 73 20)" />
      <path d="M61 18 a12 12 0 0 1 24 0" fill="none" stroke="#fff" strokeWidth={2.5} transform="rotate(20 73 20)" />
    </>
  ),
  cookie: () => (
    <>
      <circle cx={50} cy={52} r={38} fill="#e0a96a" {...S} />
      {[[36, 38], [58, 34], [64, 56], [42, 62], [52, 50], [30, 54], [54, 72]].map(([x, y], i) => (
        <ellipse key={i} cx={x} cy={y} rx={5} ry={4} fill="#5b3a26" transform={`rotate(${i * 30} ${x} ${y})`} />
      ))}
    </>
  ),
  donut: () => (
    <>
      <circle cx={50} cy={52} r={38} fill="#e0a96a" {...S} />
      <path d="M50 18 q16 0 26 10 q12 12 8 24 q-4 10 -12 10 q-6 8 -16 6 q-10 6 -20 -2 q-12 0 -14 -12 q-6 -14 6 -26 q10 -10 22 -10 Z" fill="#f08fb0" {...S} />
      <circle cx={50} cy={50} r={11} fill="#fbd3e0" {...S} />
      {[[34, 34, "#6fb4d6"], [62, 30, "#f2b84b"], [70, 48, "#7fd1a7"], [30, 54, "#ffffff"], [44, 26, "#e5736b"], [58, 64, "#6fb4d6"], [38, 66, "#f2b84b"]].map(([x, y, c], i) => (
        <rect key={i} x={x as number} y={y as number} width={7} height={3} rx={1.5} fill={c as string} transform={`rotate(${i * 55} ${x} ${y})`} />
      ))}
    </>
  ),
  cupcake: () => (
    <>
      <path d="M24 56 L76 56 L68 92 L32 92 Z" fill="#6fb4d6" {...S} />
      <path d="M38 58 L41 90 M50 58 L50 90 M62 58 L59 90" stroke={INK} strokeWidth={2.5} />
      <path d="M20 58 q-4 -14 12 -16 q0 -14 18 -14 q18 0 18 14 q16 2 12 16 Z" fill="#f4a0bd" {...S} />
      <path d="M34 42 q16 -6 32 0" fill="none" stroke="#fff" strokeWidth={3} strokeLinecap="round" />
      <path d="M50 20 q2 -8 9 -12" fill="none" stroke={INK} strokeWidth={3} strokeLinecap="round" />
      <circle cx={50} cy={24} r={7} fill="#d93b45" {...S} />
    </>
  ),
  croissant: () => (
    <>
      <path d="M12 64 q4 -30 38 -34 q34 4 38 34 q-8 6 -14 0 q-2 -18 -24 -20 q-22 2 -24 20 q-6 6 -14 0 Z" fill="#e8a64e" {...S} />
      <path d="M30 40 q6 10 4 24 M50 30 l0 18 M70 40 q-6 10 -4 24" fill="none" stroke={INK} strokeWidth={3} strokeLinecap="round" />
      <path d="M22 54 q6 -14 18 -18" fill="none" stroke="#fbd99a" strokeWidth={3} strokeLinecap="round" />
    </>
  ),
  muffin: () => (
    <>
      <path d="M26 56 L74 56 L68 92 L32 92 Z" fill="#f2b84b" {...S} />
      <path d="M40 58 L42 90 M50 58 L50 90 M60 58 L58 90" stroke={INK} strokeWidth={2.5} />
      <path d="M18 58 q-2 -36 32 -38 q34 2 32 38 Z" fill="#e8b878" {...S} />
      {[[34, 42], [50, 34], [64, 44], [42, 52], [58, 54], [28, 52]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={4.5} fill="#5866c8" {...S} strokeWidth={2} />)}
    </>
  ),
  pancakes: () => (
    <>
      <ellipse cx={50} cy={84} rx={42} ry={10} fill="#ffffff" {...S} />
      <ellipse cx={50} cy={74} rx={34} ry={9} fill="#e8a64e" {...S} />
      <ellipse cx={50} cy={62} rx={34} ry={9} fill="#e8a64e" {...S} />
      <ellipse cx={50} cy={50} rx={34} ry={9} fill="#e8a64e" {...S} />
      <path d="M22 48 q28 -12 56 0 q0 6 -8 8 l0 12 q-3 4 -6 0 l0 -10 q-20 4 -36 -2 q-6 -2 -6 -8 Z" fill="#a35b1f" {...S} strokeWidth={2.5} />
      <rect x={42} y={36} width={16} height={10} rx={2} fill="#fff2a8" {...S} strokeWidth={2.5} />
    </>
  ),
  icecream: () => (
    <>
      <path d="M30 50 L70 50 L50 94 Z" fill="#e8a64e" {...S} />
      <path d="M36 58 L60 70 M42 52 L66 62 M64 58 L40 70 M58 52 L34 62" stroke={INK} strokeWidth={2} opacity={0.6} />
      <circle cx={50} cy={46} r={20} fill="#86d6ac" {...S} />
      <circle cx={50} cy={24} r={16} fill="#f4a0bd" {...S} />
      <circle cx={44} cy={18} r={4} fill="#fff" opacity={0.8} />
      <circle cx={52} cy={6} r={5} fill="#d93b45" {...S} />
    </>
  ),
};

/** Picture for a menu item. The "make a drink" tile shows the drink being made (or a sample one). */
export function ItemArt({ id, drink, className, label }: { id: ItemId; drink?: DrinkSpec; className?: string; label?: string }) {
  if (id === "mydrink") {
    return (
      <Svg className={className} label={label}>
        <Drink d={drink ?? { cup: "glass", flavor: "blue", tops: ["whip", "sprinkles", "cherry", "straw"] }} />
        {!drink && <g fill="#f2b84b" {...S} strokeWidth={2}><path d="M14 30 l3 7 7 3 -7 3 -3 7 -3 -7 -7 -3 7 -3 Z" /><path d="M84 54 l2.5 5.5 5.5 2.5 -5.5 2.5 -2.5 5.5 -2.5 -5.5 -5.5 -2.5 5.5 -2.5 Z" /></g>}
      </Svg>
    );
  }
  const A = ART[id];
  return <Svg className={className} label={label}><A /></Svg>;
}

// ---- Money ----
export function MoneyArt({ kind, className }: { kind: MoneyKind; className?: string }) {
  if (kind === "c1") {
    return (
      <svg viewBox="0 0 60 60" className={className} aria-hidden style={{ display: "block", width: "100%", height: "100%" }}>
        <circle cx={30} cy={30} r={26} fill="#f2b84b" {...S} />
        <circle cx={30} cy={30} r={18} fill="none" stroke="#c98a12" strokeWidth={3} />
        <text x={30} y={40} textAnchor="middle" fontSize={28} fontWeight={700} fill={INK} fontFamily="Fredoka, system-ui, sans-serif">1</text>
      </svg>
    );
  }
  const n = kind === "b5" ? "5" : "10";
  const fill = kind === "b5" ? "#9fd98f" : "#8cc7e8";
  return (
    <svg viewBox="0 0 110 60" className={className} aria-hidden style={{ display: "block", width: "100%", height: "100%" }}>
      <rect x={3} y={4} width={104} height={52} rx={6} fill={fill} {...S} />
      <rect x={12} y={12} width={86} height={36} rx={4} fill="none" stroke={INK} strokeWidth={2} opacity={0.5} />
      <circle cx={55} cy={30} r={13} fill="#ffffff" opacity={0.75} />
      <path d="M55 21 l2.6 5.6 6 .7 -4.5 4.1 1.2 6 -5.3 -3 -5.3 3 1.2 -6 -4.5 -4.1 6 -.7 Z" fill="#f2b84b" stroke={INK} strokeWidth={1.5} />
      <text x={24} y={39} textAnchor="middle" fontSize={24} fontWeight={700} fill={INK} fontFamily="Fredoka, system-ui, sans-serif">{n}</text>
      <text x={86} y={39} textAnchor="middle" fontSize={24} fontWeight={700} fill={INK} fontFamily="Fredoka, system-ui, sans-serif">{n}</text>
    </svg>
  );
}

// ---- Animal friends ----
const ANIMAL_LOOK: Record<AnimalId, { fur: string; inner: string; muzzle?: string }> = {
  bunny: { fur: "#ffffff", inner: "#f4a0bd" },
  bear: { fur: "#b07a4f", inner: "#e8c39e", muzzle: "#e8c39e" },
  kitty: { fur: "#f5a142", inner: "#f4a0bd" },
  puppy: { fur: "#e8c39e", inner: "#a8774f", muzzle: "#ffffff" },
  fox: { fur: "#e8743b", inner: "#ffffff", muzzle: "#ffffff" },
  panda: { fur: "#ffffff", inner: "#2b2540" },
};

/** A friendly animal face. `happy` closes the eyes in a smile. */
export function AnimalFace({ id, happy, className }: { id: AnimalId; happy?: boolean; className?: string }) {
  const L = ANIMAL_LOOK[id];
  const ears: Record<AnimalId, JSX.Element> = {
    bunny: <g><ellipse cx={34} cy={22} rx={9} ry={22} fill={L.fur} {...S} /><ellipse cx={66} cy={22} rx={9} ry={22} fill={L.fur} {...S} /><ellipse cx={34} cy={24} rx={4} ry={14} fill={L.inner} /><ellipse cx={66} cy={24} rx={4} ry={14} fill={L.inner} /></g>,
    bear: <g><circle cx={24} cy={30} r={12} fill={L.fur} {...S} /><circle cx={76} cy={30} r={12} fill={L.fur} {...S} /><circle cx={24} cy={30} r={6} fill={L.inner} /><circle cx={76} cy={30} r={6} fill={L.inner} /></g>,
    kitty: <g><path d="M18 46 L22 14 L44 32 Z" fill={L.fur} {...S} /><path d="M82 46 L78 14 L56 32 Z" fill={L.fur} {...S} /><path d="M24 36 L26 22 L36 31 Z" fill={L.inner} /><path d="M76 36 L74 22 L64 31 Z" fill={L.inner} /></g>,
    puppy: <g><ellipse cx={18} cy={52} rx={10} ry={20} fill={L.inner} {...S} transform="rotate(18 18 52)" /><ellipse cx={82} cy={52} rx={10} ry={20} fill={L.inner} {...S} transform="rotate(-18 82 52)" /></g>,
    fox: <g><path d="M16 50 L20 10 L46 34 Z" fill={L.fur} {...S} /><path d="M84 50 L80 10 L54 34 Z" fill={L.fur} {...S} /><path d="M24 38 L26 22 L36 32 Z" fill={L.inner} /><path d="M76 38 L74 22 L64 32 Z" fill={L.inner} /></g>,
    panda: <g><circle cx={24} cy={30} r={12} fill={INK} {...S} /><circle cx={76} cy={30} r={12} fill={INK} {...S} /></g>,
  };
  const eye = (x: number) => happy
    ? <path d={`M${x - 6} 56 q6 -7 12 0`} fill="none" stroke={id === "panda" ? "#ffffff" : INK} strokeWidth={4} strokeLinecap="round" />
    : <g><circle cx={x} cy={55} r={5} fill={id === "panda" ? "#ffffff" : INK} /><circle cx={x + 1.5} cy={53} r={1.8} fill={id === "panda" ? INK : "#ffffff"} /></g>;
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden style={{ display: "block", width: "100%", height: "100%" }}>
      {ears[id]}
      <ellipse cx={50} cy={60} rx={34} ry={31} fill={L.fur} {...S} />
      {id === "fox" && <path d="M22 62 q14 4 28 22 q14 -18 28 -22 q-6 26 -28 28 q-22 -2 -28 -28 Z" fill={L.muzzle} />}
      {id === "panda" && <g fill={INK}><ellipse cx={37} cy={55} rx={9} ry={11} transform="rotate(-20 37 55)" /><ellipse cx={63} cy={55} rx={9} ry={11} transform="rotate(20 63 55)" /></g>}
      {(id === "bear" || id === "puppy") && <ellipse cx={50} cy={72} rx={14} ry={10} fill={L.muzzle} />}
      {eye(37)}{eye(63)}
      <path d="M45 66 q5 5 10 0 q-5 -3 -10 0 Z" fill={id === "bunny" || id === "kitty" ? "#e5736b" : INK} stroke={INK} strokeWidth={2} />
      <path d="M44 73 q6 6 12 0" fill="none" stroke={INK} strokeWidth={3} strokeLinecap="round" />
      <circle cx={27} cy={70} r={5} fill="#f4a0bd" opacity={0.7} /><circle cx={73} cy={70} r={5} fill="#f4a0bd" opacity={0.7} />
      {happy && <path d="M45 76 q5 8 10 0 Z" fill="#e5736b" stroke={INK} strokeWidth={2} />}
    </svg>
  );
}

/** A simple grown-up face for the "a grown-up orders" button. */
export function GrownUpFace({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden style={{ display: "block", width: "100%", height: "100%" }}>
      <circle cx={50} cy={54} r={32} fill="#f3c9a0" {...S} />
      <path d="M18 50 q0 -34 32 -34 q32 0 32 34 q-10 -16 -32 -18 q-22 2 -32 18 Z" fill="#6b4a33" {...S} />
      <circle cx={39} cy={56} r={4.5} fill={INK} /><circle cx={61} cy={56} r={4.5} fill={INK} />
      <path d="M40 68 q10 9 20 0" fill="none" stroke={INK} strokeWidth={3.5} strokeLinecap="round" />
      <circle cx={30} cy={66} r={5} fill="#f4a0bd" opacity={0.7} /><circle cx={70} cy={66} r={5} fill="#f4a0bd" opacity={0.7} />
    </svg>
  );
}

/** The cafe's striped awning, for the front door screen. */
export function Awning({ className }: { className?: string }) {
  const stripes = Array.from({ length: 8 }, (_, i) => i);
  return (
    <svg viewBox="0 0 320 70" className={className} aria-hidden preserveAspectRatio="none" style={{ display: "block", width: "100%", height: "100%" }}>
      {stripes.map((i) => <rect key={i} x={i * 40} y={4} width={40} height={44} fill={i % 2 ? "#ffffff" : "#e5736b"} />)}
      {stripes.map((i) => <path key={`s${i}`} d={`M${i * 40} 48 q20 22 40 0 Z`} fill={i % 2 ? "#ffffff" : "#e5736b"} {...S} />)}
      <rect x={2} y={4} width={316} height={44} fill="none" {...S} />
    </svg>
  );
}

/** Register: a small icon for buttons. */
export function RegisterIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden style={{ display: "block", width: "100%", height: "100%" }}>
      <rect x={30} y={10} width={40} height={20} rx={4} fill="#2a5c45" {...S} />
      <text x={50} y={26} textAnchor="middle" fontSize={14} fontWeight={700} fill="#b8f5c8" fontFamily="Fredoka, system-ui, sans-serif">$</text>
      <path d="M16 30 L84 30 L92 76 L8 76 Z" fill="#c4476f" {...S} />
      {[0, 1, 2].map((r) => [0, 1, 2, 3].map((c) => <rect key={`${r}${c}`} x={26 + c * 13} y={38 + r * 11} width={9} height={7} rx={2} fill="#fbf3df" stroke={INK} strokeWidth={1.5} />))}
      <rect x={6} y={76} width={88} height={16} rx={3} fill="#f2b84b" {...S} />
      <circle cx={50} cy={84} r={3} fill={INK} />
    </svg>
  );
}

/** Little pictures for the make-a-drink topping buttons. */
export function ToppingIcon({ id, className }: { id: string; className?: string }) {
  const body: Record<string, JSX.Element> = {
    whip: <path d="M18 70 q-8 -20 14 -24 q4 -20 26 -16 q22 -10 32 8 q18 6 8 32 Z" fill="#ffffff" {...S} />,
    sprinkles: <g>{[[26, 34, "#e5736b"], [52, 26, "#6fb4d6"], [70, 44, "#f2b84b"], [34, 58, "#7fd1a7"], [58, 66, "#c4476f"], [44, 44, "#6fb4d6"], [74, 70, "#7fd1a7"], [22, 76, "#f2b84b"]].map(([x, y, c], i) => <rect key={i} x={x as number} y={y as number} width={16} height={6} rx={3} fill={c as string} stroke={INK} strokeWidth={2} transform={`rotate(${i * 50} ${(x as number) + 8} ${(y as number) + 3})`} />)}</g>,
    marsh: <g fill="#ffffff" {...S}><rect x={18} y={40} width={30} height={26} rx={6} /><rect x={52} y={30} width={30} height={26} rx={6} transform="rotate(14 67 43)" /></g>,
    cherry: <g><path d="M50 50 q4 -26 24 -36" fill="none" stroke={INK} strokeWidth={4} strokeLinecap="round" /><circle cx={48} cy={64} r={22} fill="#d93b45" {...S} /><circle cx={40} cy={56} r={6} fill="#ffffff" /></g>,
    straw: <g><rect x={42} y={6} width={16} height={88} rx={6} transform="rotate(20 50 50)" fill="#ffffff" {...S} />{[18, 42, 66].map((y) => <rect key={y} x={44} y={y} width={12} height={10} transform="rotate(20 50 50)" fill="#e5736b" />)}</g>,
  };
  return <Svg className={className}>{body[id]}</Svg>;
}
