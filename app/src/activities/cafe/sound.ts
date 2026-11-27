// Cafe sounds, synthesized live (no audio files): a bell ding, coin clinks, the register's cha-ching and its drawer.
import { audioCtx, tone } from "../../lib/audio";
import { getState } from "../../lib/store";

/** A short ding when an item goes on the ticket. */
export const ding = () => { tone(1046.5, 0, 0.25, "sine", 0.18); tone(1568, 0.06, 0.3, "sine", 0.1); };
/** A coin or bill landing in a tray. Bills get a softer, lower "swish". */
export const clink = (bill = false) => bill
  ? tone(420, 0, 0.12, "triangle", 0.12)
  : (tone(2093, 0, 0.12, "square", 0.05), tone(2637, 0.04, 0.14, "square", 0.04));

function noise(when: number, dur: number, vol: number) {
  const a = audioCtx();
  if (!a || !getState().sound) return;
  try {
    const len = Math.floor(a.sampleRate * dur);
    const buf = a.createBuffer(1, len, a.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = a.createBufferSource(); src.buffer = buf;
    const hp = a.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 2500;
    const g = a.createGain(); g.gain.value = vol;
    src.connect(hp); hp.connect(g); g.connect(a.destination);
    src.start(a.currentTime + when);
  } catch { /* old browsers: the bell alone is fine */ }
}

/** The register: "ka" (a key and the drawer) then "ching" (a bright bell). */
export function chaChing() {
  noise(0, 0.09, 0.25);
  tone(180, 0, 0.12, "triangle", 0.2);
  tone(2637, 0.16, 0.9, "sine", 0.16);
  tone(3136, 0.16, 0.8, "sine", 0.1);
  tone(3951, 0.18, 0.6, "triangle", 0.05);
  noise(0.16, 0.05, 0.12);
}

/** The drawer sliding open. */
export const drawer = () => { tone(140, 0, 0.18, "triangle", 0.18); tone(110, 0.08, 0.2, "triangle", 0.14); };

/** The receipt printer: a little brrrt. */
export const printer = () => { for (let i = 0; i < 6; i++) tone(900 + (i % 2) * 120, i * 0.05, 0.05, "square", 0.035); };
