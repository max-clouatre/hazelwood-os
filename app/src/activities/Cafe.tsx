import CafeGame from "./cafe/Cafe";
import type { ActivityProps } from "./types";

/** Violet's Cafe: pretend cafe with a picture menu, an order ticket and a cash register with play money. Code in `cafe/`. */
export default function Cafe({ profile }: ActivityProps) {
  return <CafeGame profile={profile} />;
}
