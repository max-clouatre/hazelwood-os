// Mounts the screens with painted art in jsdom for tests/tools/painted-art-sim.js.
import { createRoot } from "react-dom/client";
import { act } from "react";
import { Home } from "../../../app/src/screens/Home";
import { ProfilePicker } from "../../../app/src/screens/ProfilePicker";
import SinkFloat from "../../../app/src/activities/SinkFloat";
import MagnetMystery from "../../../app/src/activities/MagnetMystery";
import { artCount } from "../../../app/src/lib/art";
import { update, getState } from "../../../app/src/lib/store";
const screens: Record<string, (p: any) => JSX.Element> = {
  "home-hazel": () => <Home profile="hazel" onOpen={() => {}} onHome={() => {}} />,
  "home-violet": () => <Home profile="violet" onOpen={() => {}} onHome={() => {}} />,
  picker: () => <ProfilePicker onPick={() => {}} />,
  sink: () => <SinkFloat profile="hazel" />,
  magnet: () => <MagnetMystery profile="hazel" />,
};
(globalThis as any).PA = {
  artCount, update, getState, act,
  mount(name: string) { const el = document.createElement("div"); document.body.appendChild(el); const root = createRoot(el); const S = screens[name]; act(() => root.render(<S />)); return { el, unmount: () => { act(() => root.unmount()); el.remove(); } }; },
};
