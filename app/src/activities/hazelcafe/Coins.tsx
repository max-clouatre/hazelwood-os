// Hazel's Cafe money art: flat play coins and bills drawn in code (original designs, no real currency images).
// Coins keep their real size order (dime smallest, quarter biggest) so she learns that size is not value.
import type { Money } from "./data";

const INK = "#2b2540";
const S = { stroke: INK, strokeWidth: 3, strokeLinejoin: "round" as const };
const FONT = "Fredoka, system-ui, sans-serif";

const COIN: Record<string, { r: number; fill: string; rim: string; label: string }> = {
  p1: { r: 21, fill: "#d98a55", rim: "#a85a2c", label: "1¢" },
  n5: { r: 24, fill: "#d9dde3", rim: "#9aa3ad", label: "5¢" },
  d10: { r: 19, fill: "#e6e9ee", rim: "#9aa3ad", label: "10¢" },
  q25: { r: 27, fill: "#eef0f4", rim: "#8d96a1", label: "25¢" },
};
const BILL: Record<string, { fill: string; label: string }> = {
  b100: { fill: "#bfe3a8", label: "1" },
  b500: { fill: "#9fd98f", label: "5" },
  b1000: { fill: "#8cc7e8", label: "10" },
  b2000: { fill: "#f4c28a", label: "20" },
};

export const isCoin = (m: Money) => m in COIN;

/** One coin or bill. Coins draw in a 60x60 box, bills in 110x60. */
export function MoneyPiece({ m, className }: { m: Money; className?: string }) {
  const style = { display: "block", width: "100%", height: "100%" };
  if (isCoin(m)) {
    const c = COIN[m];
    return (
      <svg viewBox="0 0 60 60" className={className} style={style} aria-hidden>
        <circle cx={30} cy={30} r={c.r} fill={c.fill} {...S} />
        <circle cx={30} cy={30} r={c.r - 5} fill="none" stroke={c.rim} strokeWidth={2} strokeDasharray="2 3" />
        <text x={30} y={30 + c.r * 0.28} textAnchor="middle" fontSize={c.r * (c.label.length > 2 ? 0.62 : 0.78)} fontWeight={700} fill={INK} fontFamily={FONT}>{c.label}</text>
      </svg>
    );
  }
  const b = BILL[m];
  return (
    <svg viewBox="0 0 110 60" className={className} style={style} aria-hidden>
      <rect x={3} y={4} width={104} height={52} rx={6} fill={b.fill} {...S} />
      <rect x={11} y={11} width={88} height={38} rx={4} fill="none" stroke={INK} strokeWidth={1.5} opacity={0.45} />
      <path d="M55 18 c-8 0 -11 10 -4 14 c-6 4 -2 12 4 10 c6 2 10 -6 4 -10 c7 -4 4 -14 -4 -14 Z" fill="#ffffff" opacity={0.7} stroke={INK} strokeWidth={1.2} />
      <path d="M55 22 l0 18 M49 30 l12 0" stroke="#5aa84a" strokeWidth={2.2} strokeLinecap="round" />
      <text x={23} y={38} textAnchor="middle" fontSize={20} fontWeight={700} fill={INK} fontFamily={FONT}>${b.label}</text>
      <text x={87} y={38} textAnchor="middle" fontSize={20} fontWeight={700} fill={INK} fontFamily={FONT}>${b.label}</text>
    </svg>
  );
}

/** Tailwind size classes so coins and bills sit together in a row. */
export const pieceSize = (m: Money, small?: boolean) =>
  isCoin(m) ? (small ? "h-9 w-9" : "h-12 w-12") : (small ? "h-9 w-16" : "h-12 w-[5.5rem]");

/** A glass tip jar with a few coins in it (more coins as tips grow). */
export function TipJar({ cents, className }: { cents: number; className?: string }) {
  const n = Math.min(8, Math.ceil(cents / 50));
  const spots = [[42, 82], [58, 84], [50, 76], [38, 72], [62, 74], [46, 66], [56, 64], [50, 56]];
  return (
    <svg viewBox="0 0 100 100" className={className} style={{ display: "block", width: "100%", height: "100%" }} aria-hidden>
      <rect x={30} y={14} width={40} height={10} rx={3} fill="#c4476f" {...S} />
      <path d="M26 26 L74 26 L72 90 Q50 96 28 90 Z" fill="#eaf6fb" {...S} />
      {spots.slice(0, n).map(([x, y], i) => <circle key={i} cx={x} cy={y} r={7} fill={i % 3 === 0 ? "#d98a55" : "#e6e9ee"} stroke={INK} strokeWidth={2} />)}
      <path d="M34 34 L35 82" stroke="#ffffff" strokeWidth={4} strokeLinecap="round" opacity={0.7} />
      <rect x={36} y={40} width={28} height={14} rx={3} fill="#fbf3df" stroke={INK} strokeWidth={2} />
      <text x={50} y={51} textAnchor="middle" fontSize={10} fontWeight={700} fill={INK} fontFamily={FONT}>TIPS</text>
    </svg>
  );
}
