// Painted art (Storybook Grove look), made on Max's PC with the local Qwen-Image lab.
// Plan, prompts and how to regenerate: project/PLAN-ART.md. Files live in app/src/art/<group>/<name>.webp.
//
// Vite picks up whatever .webp files exist at build time. A missing file is fine: the screen
// falls back to its emoji, so the app builds and works before any art has been generated.
import { useStore } from "./store";

const files = import.meta.glob("../art/**/*.webp", { eager: true, query: "?url", import: "default" }) as Record<string, string>;

const ART: Record<string, string> = {};
for (const path in files) {
  const key = path.replace("../art/", "").replace(/\.webp$/, ""); // "cards/piano"
  ART[key] = files[path];
}

/** URL of a painted picture, e.g. artUrl("cards/piano"), or undefined if it has not been made yet. */
export const artUrl = (key: string): string | undefined => ART[key];

/** How many painted pictures this build carries (shown in the Grown-up area). */
export const artCount = () => Object.keys(ART).length;

/** Thing names ("nut and bolt") to art keys ("things/nut-and-bolt"). */
export const thingKey = (name: string) => "things/" + name.toLowerCase().split(" ").join("-");

/** The painted picture for a key, or undefined when it is missing or the grown-ups switched painted art off. */
export function usePaintedArt(key: string): string | undefined {
  const { paintedArt } = useStore();
  return paintedArt === false ? undefined : ART[key];
}
