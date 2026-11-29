// Hollowhatch's little sounds, synthesized (no audio files). They follow the app's Sound switch.
import { chime, tone } from "../../lib/audio";
import { pop } from "../../lib/petsound";
import { FLOWERS } from "./data";

export const berrySound = () => { tone(784, 0, 0.12, "sine", 0.16); tone(1046.5, 0.07, 0.16, "sine", 0.14); };
export const flowerNote = (i: number) => tone(FLOWERS[i % FLOWERS.length].freq, 0, 0.5, "triangle", 0.22);
export const lullNote = (i: number) => { tone(FLOWERS[i % FLOWERS.length].freq * 2, 0, 0.55, "sine", 0.16); tone(FLOWERS[i % FLOWERS.length].freq, 0, 0.55, "sine", 0.1); };
export const moveSound = (m: string) => (m === "hop" ? tone(330, 0, 0.18, "square", 0.08) : m === "spin" ? [440, 554, 659].forEach((f, i) => tone(f, i * 0.07, 0.12, "triangle", 0.12)) : [523, 494, 523, 494].forEach((f, i) => tone(f, i * 0.08, 0.08, "triangle", 0.1)));
export const friendSound = () => chime();
export const growSound = () => [392, 523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, i * 0.12, 0.5, "triangle", 0.18));
export const crackSound = () => { tone(220, 0, 0.08, "square", 0.1); tone(180, 0.05, 0.1, "square", 0.08); };
export const squishSound = () => tone(300 + Math.random() * 200, 0, 0.1, "sine", 0.12);
export { pop };
