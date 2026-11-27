import HazelCafeGame from "./hazelcafe/HazelCafe";
import type { ActivityProps } from "./types";

/** Hazel's Cafe: a written menu, dollars and cents, a register she types the total into, and change she counts out. Code in `hazelcafe/`. */
export default function HazelCafe({ profile }: ActivityProps) {
  return <HazelCafeGame profile={profile} />;
}
