// Mounts Hollowhatch in jsdom for tests/tools/hollowhatch-sim.js.
import { createRoot } from "react-dom/client";
import { act } from "react";
import Hollowhatch from "../../../app/src/activities/Hollowhatch";
import * as data from "../../../app/src/activities/hollowhatch/data";
import * as creature from "../../../app/src/activities/hollowhatch/creature";
import * as toon from "../../../app/src/activities/hollowhatch/toon";
import * as story from "./fake-story";
import * as THREE from "three";
import { getState } from "../../../app/src/lib/store";
(globalThis as any).HH = {
  data, creature, toon, story, THREE, getState, act,
  mount(profile: "hazel" | "violet") { const el = document.createElement("div"); el.style.width = "960px"; el.style.height = "600px"; document.body.appendChild(el); const root = createRoot(el); act(() => root.render(<Hollowhatch profile={profile} />)); return { el, unmount: () => { act(() => root.unmount()); el.remove(); } }; },
};
