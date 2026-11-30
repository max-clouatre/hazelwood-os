import type { CSSProperties } from "react";
import { usePaintedArt } from "../lib/art";

/**
 * A painted picture when one exists for `art` (see lib/art.ts), else the emoji.
 * `size` is the picture's box (any CSS length); `emojiClass` styles the emoji fallback only.
 */
export function Pic({ art, emoji, size, className = "", emojiClass = "", style }:
  { art: string; emoji: string; size: string; className?: string; emojiClass?: string; style?: CSSProperties }) {
  const url = usePaintedArt(art);
  if (!url) return <span className={`emoji ${emojiClass} ${className}`} style={style}>{emoji}</span>;
  return (
    <img src={url} alt="" draggable={false} data-art={art}
      className={`pointer-events-none select-none object-contain ${className}`}
      style={{ width: size, height: size, ...style }} />
  );
}
