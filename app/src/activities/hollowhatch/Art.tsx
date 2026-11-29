// Hollowhatch's drawn icons and friend portraits (inline SVG, so they look the same on every tablet; no emoji fonts).
import type { CSSProperties } from "react";
import type { Ability, CritterId, Drawer, Move } from "./data";

const INK = "#2b2540";
const S = { stroke: INK, strokeWidth: 3, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
interface P { className?: string; style?: CSSProperties }
const Svg = ({ className, style, children, vb = "0 0 64 64" }: P & { children: React.ReactNode; vb?: string }) => <svg viewBox={vb} className={className} style={style} aria-hidden="true">{children}</svg>;

export const BerryIcon = (p: P) => <Svg {...p}><path d="M32 14c4-6 10-8 16-6-2 6-8 9-14 9" fill="#6cc24a" {...S} /><circle cx={24} cy={38} r={13} fill="#e5334b" {...S} /><circle cx={40} cy={40} r={12} fill="#e5334b" {...S} /><circle cx={20} cy={33} r={3} fill="#ffb3c0" /><circle cx={37} cy={35} r={3} fill="#ffb3c0" /></Svg>;
export const BudIcon = (p: P) => <Svg {...p}><path d="M32 58V34" fill="none" {...S} /><path d="M32 40c-10 0-16-6-16-14 8 0 16 4 16 14Z" fill="#6cc24a" {...S} /><path d="M32 34c0-12 6-22 14-24 2 10-4 22-14 24Z" fill="#58b048" {...S} /><circle cx={32} cy={20} r={8} fill="#f59ac0" {...S} /></Svg>;
export const BookIcon = (p: P) => <Svg {...p}><rect x={10} y={10} width={44} height={46} rx={6} fill="#c4476f" {...S} /><rect x={18} y={18} width={28} height={16} rx={3} fill="#fff3d6" {...S} /><path d="M18 44h28M18 50h18" {...S} fill="none" /></Svg>;
export const MirrorIcon = (p: P) => <Svg {...p}><ellipse cx={32} cy={36} rx={24} ry={16} fill="#a39cb8" {...S} /><ellipse cx={32} cy={34} rx={17} ry={10} fill="#cfe8ff" {...S} /><path d="M24 31l6-3M36 37l6-3" stroke="#ffffff" strokeWidth={3} strokeLinecap="round" /></Svg>;
export const SpeakerIcon = (p: P) => <Svg {...p}><path d="M12 26h10l12-10v32L22 38H12Z" fill="#fff3d6" {...S} /><path d="M42 24c4 4 4 12 0 16M48 18c8 8 8 20 0 28" fill="none" {...S} /></Svg>;
export const ShuffleIcon = (p: P) => <Svg {...p}><path d="M10 20h12c10 0 14 24 24 24h8M10 44h12c4 0 7-4 9-8M38 24c2-2 5-4 8-4h8" fill="none" {...S} strokeWidth={5} /><path d="M48 12l8 8-8 8M48 36l8 8-8 8" fill="none" {...S} strokeWidth={5} /></Svg>;
export const DiceIcon = (p: P) => <Svg {...p}><rect x={10} y={10} width={44} height={44} rx={10} fill="#fff3d6" {...S} /><circle cx={22} cy={22} r={4} fill={INK} /><circle cx={42} cy={42} r={4} fill={INK} /><circle cx={32} cy={32} r={4} fill={INK} /><circle cx={42} cy={22} r={4} fill={INK} /><circle cx={22} cy={42} r={4} fill={INK} /></Svg>;
export const UndoIcon = (p: P) => <Svg {...p}><path d="M18 28h22c8 0 14 6 14 13s-6 13-14 13H26" fill="none" {...S} strokeWidth={6} /><path d="M26 16L14 28l12 12" fill="none" {...S} strokeWidth={6} /></Svg>;
export const LockIcon = (p: P) => <Svg {...p}><path d="M20 30v-8a12 12 0 0 1 24 0v8" fill="none" {...S} strokeWidth={5} /><rect x={14} y={30} width={36} height={26} rx={6} fill="#f2b84b" {...S} /></Svg>;
export const GoIcon = (p: P) => <Svg {...p}><path d="M14 32h32M34 18l14 14-14 14" fill="none" {...S} strokeWidth={7} /></Svg>;

/** A dance move as a little drawing of a hatchling doing it. */
export function MoveIcon({ move, ...p }: P & { move: Move }) {
  return <Svg {...p}>
    {move === "hop" && <><path d="M32 6v10M24 10l4 6M40 10l-4 6" {...S} fill="none" /><ellipse cx={32} cy={32} rx={14} ry={12} fill="#6cc24a" {...S} /><path d="M20 58h24" {...S} fill="none" /><path d="M26 48l-2 6M38 48l2 6" {...S} fill="none" /></>}
    {move === "spin" && <><ellipse cx={32} cy={34} rx={14} ry={12} fill="#6fb4e6" {...S} /><path d="M10 34a22 22 0 0 0 44 0" fill="none" {...S} /><path d="M50 26l4 8-8 2" fill="none" {...S} /></>}
    {move === "wiggle" && <><ellipse cx={32} cy={34} rx={13} ry={13} fill="#f08fb3" {...S} transform="rotate(-14 32 34)" /><path d="M8 24c4-4 4 4 8 0M48 24c4-4 4 4 8 0M8 44c4-4 4 4 8 0M48 44c4-4 4 4 8 0" fill="none" {...S} /></>}
    <circle cx={28} cy={move === "hop" ? 30 : 32} r={2.4} fill={INK} /><circle cx={36} cy={move === "hop" ? 30 : 32} r={2.4} fill={INK} />
  </Svg>;
}

export function AbilityIcon({ ability, ...p }: P & { ability: Ability }) {
  return <Svg {...p}>
    {ability === "swim" && <><path d="M8 44c6-6 10 6 16 0s10 6 16 0 10 6 16 0" fill="none" {...S} stroke="#2f5fa8" /><path d="M14 30c8-10 22-10 30 0-8 8-22 8-30 0Z" fill="#6fb4e6" {...S} /><path d="M44 30l10-8v16Z" fill="#6fb4e6" {...S} /><circle cx={22} cy={28} r={2.4} fill={INK} /></>}
    {ability === "hop" && <><rect x={8} y={44} width={48} height={10} rx={5} fill="#8a5a2e" {...S} /><path d="M12 40c6-26 34-26 40 0" fill="none" {...S} strokeDasharray="4 6" /><ellipse cx={32} cy={20} rx={9} ry={8} fill="#6cc24a" {...S} /></>}
    {ability === "listen" && <><ellipse cx={26} cy={34} rx={10} ry={18} fill="#f08fb3" {...S} /><ellipse cx={26} cy={34} rx={5} ry={11} fill="#ffc2d4" /><path d="M42 24c4 4 4 16 0 20M50 18c8 8 8 24 0 32" fill="none" {...S} /></>}
    {ability === "wade" && <><path d="M8 40h48" fill="none" {...S} stroke="#2f5fa8" /><ellipse cx={32} cy={16} rx={12} ry={9} fill="#9b6fd0" {...S} /><path d="M26 24v32M38 24v32" fill="none" {...S} strokeWidth={4} /><path d="M10 48c4-3 6 3 10 0s6 3 10 0 6 3 10 0 6 3 10 0" fill="none" stroke="#6fb4e6" strokeWidth={3} /></>}
  </Svg>;
}

export function DrawerIcon({ drawer, ...p }: P & { drawer: Drawer }) {
  return <Svg {...p}>
    {drawer === "eyes" && <><circle cx={22} cy={32} r={12} fill="#ffffff" {...S} /><circle cx={42} cy={32} r={12} fill="#ffffff" {...S} /><circle cx={24} cy={34} r={5} fill={INK} /><circle cx={44} cy={34} r={5} fill={INK} /></>}
    {drawer === "mouths" && <path d="M14 28c6 16 30 16 36 0Z" fill="#e5534b" {...S} />}
    {drawer === "ears" && <><path d="M14 54L20 10l12 44Z" fill="#f08fb3" {...S} /><path d="M50 54L44 10 32 54Z" fill="#f08fb3" {...S} /></>}
    {drawer === "feet" && <><ellipse cx={20} cy={42} rx={12} ry={8} fill="#8a5a2e" {...S} /><ellipse cx={44} cy={42} rx={12} ry={8} fill="#8a5a2e" {...S} /></>}
    {drawer === "fins" && <path d="M10 46L54 18 40 50Z" fill="#6fb4e6" {...S} />}
    {drawer === "legs" && <><path d="M22 10v40h-8M42 10v40h8" fill="none" {...S} strokeWidth={6} /></>}
  </Svg>;
}

/** Friend portraits for the Field Journal. A friend not met yet shows as a shadow with a question mark. */
export function CritterArt({ id, met = true, ...p }: P & { id: CritterId; met?: boolean }) {
  const sh = met ? undefined : "#4b4466";
  return <Svg {...p} vb="0 0 96 96">
    {id === "pip" && <><circle cx={48} cy={56} r={30} fill={sh ?? "#ffb3c7"} {...S} /><circle cx={40} cy={26} r={6} fill={sh ?? "#ffffff"} {...S} /><circle cx={52} cy={24} r={7} fill={sh ?? "#ffffff"} {...S} />{met && <><circle cx={38} cy={52} r={4} fill={INK} /><circle cx={58} cy={52} r={4} fill={INK} /><circle cx={30} cy={62} r={4} fill="#ff6f91" /><circle cx={66} cy={62} r={4} fill="#ff6f91" /><path d="M42 64c3 4 9 4 12 0" fill="none" {...S} /></>}</>}
    {id === "bramble" && <><path d="M16 56c0-22 64-22 64 0" fill={sh ?? "#4f9a5f"} {...S} /><path d="M20 40l6-14 8 10 8-14 8 12 8-12 6 14 8-8" fill={sh ?? "#6cc24a"} {...S} /><ellipse cx={48} cy={60} rx={30} ry={22} fill={sh ?? "#c98a4b"} {...S} />{met && <><circle cx={40} cy={56} r={4} fill={INK} /><circle cx={58} cy={56} r={4} fill={INK} /><circle cx={49} cy={66} r={4} fill={INK} /><path d="M30 82h10M56 82h10" {...S} /></>}</>}
    {id === "lull" && <><ellipse cx={26} cy={44} rx={20} ry={14} fill={sh ?? "#e8f6ff"} {...S} /><ellipse cx={70} cy={44} rx={20} ry={14} fill={sh ?? "#e8f6ff"} {...S} /><circle cx={48} cy={50} r={18} fill={sh ?? "#a8d8ff"} {...S} />{met && <><circle cx={42} cy={48} r={3.5} fill={INK} /><circle cx={54} cy={48} r={3.5} fill={INK} /><path d="M44 58c2 2 6 2 8 0" fill="none" {...S} /><circle cx={40} cy={28} r={4} fill="#fff3a6" {...S} /><circle cx={56} cy={28} r={4} fill="#fff3a6" {...S} /></>}</>}
    {!met && <text x={48} y={62} textAnchor="middle" fontSize={34} fontWeight={700} fill="#fbf3df" fontFamily="Fredoka, system-ui, sans-serif">?</text>}
  </Svg>;
}

/** The seed-egg in its nest, cracking a little more with each tap. */
export function SeedEgg({ cracks, ...p }: P & { cracks: number }) {
  return <Svg {...p} vb="0 0 120 140">
    <ellipse cx={60} cy={122} rx={46} ry={12} fill="#8a5a2e" {...S} />
    <path d="M60 14c24 0 38 36 38 62s-16 44-38 44-38-18-38-44 14-62 38-62Z" fill="#f7e6b8" {...S} />
    <circle cx={46} cy={56} r={6} fill="#6cc24a" /><circle cx={72} cy={76} r={7} fill="#f59ac0" /><circle cx={52} cy={94} r={5} fill="#6fb4e6" /><circle cx={74} cy={44} r={4} fill="#ffd23f" />
    <path d="M60 18c-2 6-8 8-6 14" fill="none" stroke="#6cc24a" strokeWidth={4} strokeLinecap="round" />
    {cracks >= 1 && <path d="M38 70l8-6 6 8 8-8" fill="none" {...S} />}
    {cracks >= 2 && <path d="M60 64l8 8 8-6 8 6" fill="none" {...S} />}
    {cracks >= 3 && <path d="M30 82l10-4 8 6 12-6 10 6 12-4 8 4" fill="none" {...S} />}
    <ellipse cx={60} cy={126} rx={50} ry={8} fill="#6b4322" opacity={0.5} />
  </Svg>;
}
