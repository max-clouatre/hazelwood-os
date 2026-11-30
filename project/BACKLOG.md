# Backlog

Priority: **P0** blocks play or loses data · **P1** Max asked for it · **P2** idea. Status: ⏳ open · 🔧 in progress · 👀 shipped, awaiting Max's check on the tablet · ✅ done.
Each item has an acceptance test. Add items from `FEEDBACK.md`; keep this list short and ordered.

## Verify on the real tablet (Max)
- **B-01 👀 P0: check the recent fixes on the tablet.** Gray boxes gone (Home Meadow, capture icons); mystery shadow in the catch screen; update button works (first update must be manual); music plays; Camp tab works. *Accept:* Max says so, or sends a photo.

## Requested 2026-11-02 evening
- **B-35 👀 P1: painted art from the image lab** (`PLAN-ART.md`). Batch 1 shipped 2026-11-30 (17 home cards, 2 mascots, 28 Sink or Float and Magnet things). Still to do: run the `painted-art` browser test and decide on batch 2. *Accept:* the paintings show on the tablet, nothing overflows, the off switch brings back the emoji, and Max likes the look.
- **B-21 ✅ fixed, awaiting Max's ear (test `music-switching`) P0: music from different screens plays at once.** Landing/menu music keeps playing when a zone's song starts. *Accept:* switching screens leaves exactly one song audible (test measures the song scheduler and real output level).
- **B-22 ✅ built, awaiting Max's play-test P1: Camp shows its workers moving around and animates each Glow they produce.** *Accept:* workers visible and moving in Camp; a visible sparkle when Glow is produced; basket reacts when Glow arrives.
- **B-23 ✅ built, awaiting Max's play-test P1: workers also show on the map** (their zone's scene and the zone card on the map). *Accept:* assigned workers visible in that zone's Explore scene and on its map card.
- **B-34 👀 built, awaiting Max's play-test P1: Hollowhatch.** 3D creature maker for both girls (hatch, shape, parts, Dewdrop Hollow, three friends, growth). Max's first try (2026-11-29): about 30 fps and fun, but tired of low-poly; restyled to Storybook Grove the same day. Next: Max reads the fps label in the new look. *Accept:* each girl makes a hatchling she names and asks to keep playing; the fps holds near 30.
- **B-33 ✅ built, awaiting Max's play-test P1: Hazel's Cafe.** A harder cafe for Hazel (written menu, dollars and cents, typing the total, counting change, tips, specials, levels). Next ideas once Hazel has played: a card reader and receipts to check, catering orders ("twelve cookies"), a till that must balance at closing, menu prices she sets herself, coupons (percent off at the Grand Cafe), saving cafe money for upgrades (a bigger awning, new menu items). *Accept:* Hazel plays a whole day without help at the Bake Shop; Max says the maths is pitched right.
- **B-32 ✅ built, awaiting Max's play-test P1: Violet's Cafe.** Next ideas once Violet has played: more menu items or seasonal treats, a tip jar, a pretend card reader, a drive-through window, customers who want two of one thing, cooking the food. *Accept:* Violet asks to play it; Max says the money and change parts are pitched right.
- **B-31 💡 P2: Decide on splat graphics for Cloheart Pets** after Max reads the fps in the Pets preview lab on the tablet (plan: `PLAN-PETS.md`, hero moments first, not a full switch).
- **B-30 💡 P1: Cloheart Pets next.** Done: real pets, play/bath/nap/tricks, accessories, rooms. Next ideas: more tricks and mini-games (find the treat, hide and seek), pet outfits for each season, (yard scene: DONE 2026-11-21), two pets playing together, daily surprises (a gift from the pet), a photo album of memories, pets roaming the landing meadow and joining Cuddle Run, pet needs shown on the home screen (`PLAN-PETS.md`). *Accept:* the girls recognise their own pets; they ask to visit them.
- **B-29 💡 P2: Cuddle Run next.** Tune from Hazel's real play (energy, spawn rates in `cuddle/data.ts`); more content: spelling-list word wishes, reading name tags, counting groups, habitat matching; grand visitors (a giant that needs the whole team); helper levels that persist across runs; per-region arenas, art and music; daily challenge; pixel skin using the pixel engine; show field notes in the Wilddex detail. *Accept:* decided after Hazel plays it.
- **B-28 💡 P2: Piano ideas.** Record yourself in Free Play and save it as a My Song; two-hand songs; sheet music view; more lessons (chords, rhythm); chord/backing track for Play along; MIDI keyboard input (Web MIDI is Chrome 43+, check the tablet). *Accept:* decided with Max after he plays it.
- **B-27 💡 P2: Worlds phase 1.** Pixel Isles content (3 regions, species, pixel Explore scene), per-world progression (`PLAN-WORLDS.md`). *Accept:* a second world is playable end to end with its own unlocks and the world bar switches between them.
- **B-26 ✅ phase 0 built (awaiting Max's play-test). P2: Village mode POC (Camp as a village builder).** Plan in `PLAN-VILLAGE.md`: build and design a camp village with buildings that make resources that convert to Glow. *Accept:* see the plan's POC acceptance. Needs Max's answers to the open questions.
- **B-25 🔧 P2: Pixel meadow polish and reach.** Built first pass (mode, engine, sprites, camp tent). Ideas: day/dusk/night with lamps, per-zone pixel scenes in Explore, walk-cycle frames, pixel Catch screen, sound for taps. *Done in code (2026-11-02): lighter palette, speed pass, auto pixel size. Open: confirm steady 30 fps on the tablet.* 
- **B-24 ✅ built, awaiting Max's play-test P1: merge Home meadow and landing page; Hazel chooses 5 or more friends who wander at home; rethink the flow** (Home as the landing screen, Map for zones, a "Today" panel for daily things). *Accept:* landing screen is the living meadow with her chosen crew; she can change the crew; all old features still reachable.

## Next up
- **B-02 ⏳ P1: staging channel.** Publish a second build to `/hazelwood-os/next/` (same Pages site) so experiments can be tried on Max's phone without reaching the kids' tablet. *Accept:* `next/` loads, has its own service worker scope and save key, and `main` build is unaffected; documented in `CLAUDE.md`.
- **B-10 ⏳ P1: performance probe page** (`#perf`): small 3D scene that reports frames per second, GPU string, memory; used on the tablet and phone to decide whether 3D is feasible. *Accept:* a number from the tablet; decision recorded in `DECISIONS.md`.
- **B-03 ⏳ P1: a different catch loop per zone** (e.g. forest ring is faster, shore creature drifts side to side, cave light flickers, peak creature hops). *Accept:* each zone's catch feels different; all still use the same ring rules; test per zone.
- **B-05 ⏳ P1: tune Camp from real play** (`wilds/camp.ts` `CAMP_TUNING`). *Accept:* Max reports Glow pacing feels right.
- **B-04 ⏳ P1: richer zone art** (distinct scenery per zone beyond the spot icon and colors).

## Incremental phases (see `PLAN-INCREMENTAL.md`)
- **B-06 ⏳ P2:** Phase 2, food chains: camp buildings that make the four foods; feeding spends stock.
- **B-07 ⏳ P2:** Phase 3, expeditions (timed team trips for rare finds and eggs).
- **B-08 ⏳ P2:** Phase 4, zone research sheets, weekly events, achievements.
- **B-09 ⏳ P2:** Phase 5, gentle "Grand Camp" reset loop (only if she loves Camp).

## Quality of life and polish
- **B-11 ⏳ P2: voices.** Voice picker with preview, speed and pitch; later, record lines in Max's or Victoria's voice (falls back to text-to-speech).
- **B-12 ⏳ P2: Violet's creature game** (a gentle pet park using the same creature art).
- **B-13 ⏳ P2: CI** (GitHub Actions: typecheck, build, fast suite). Needs a token with workflow scope.
- **B-14 ⏳ P2:** more spelling tools; **B-15** color-by-sums for Hazel; **B-16** more activities (clocks, shapes for Violet; sums, solar system for Hazel).
- **B-17 ⏳ P2:** play log per child in the Grown-up area (where time goes, where she quits).
- **B-18 ⏳ P2:** voice for the key labels on screens the 3-year-old uses.
- **B-19 ⏳ P2:** more mystery (silhouette tiles with clues, "who's that" events).
- **B-20 ⏳ P2:** launcher/kiosk wrapper (Capacitor) so the tablet boots straight into the app (levels in `PLAN` / earlier chat: pinned PWA, then home-launcher APK, then device-owner kiosk; the last needs a Google-account-free device setup).

## Watch list (risks, not tasks)
- Zone unlock thresholds were raised (4/8/12/16): a save that unlocked a zone earlier may re-lock. Fix with a grandfather rule if Max reports it.
- Old Chrome: any new CSS or JS feature must be checked against Chrome 87. See `CLAUDE.md` section 4.
- Saves: every new field needs a default and, if needed, a migration in `rollDay()`.
