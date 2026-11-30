# Changelog (newest first)

Verification column: **F** = fast e2e suite passed, **S** = slow suite passed, **B** = built only, **-** = not run.

## 2026-11-30: painted art is live (batch 1)
- 47 paintings from the Qwen-Image lab on Max's PC are now in the app: all 17 home cards, a unicorn for Hazel and a kitten for Violet on "Who is playing?", and every thing in Sink or Float and Magnet Mystery. Max said yes to publishing them in this public repo. The model's licence is research and non-commercial, which fits a family app nobody sells (D-30).
- Art adds about 0.9 MB to the offline download (precache now 2.3 MB).
- New `tests/tools/painted-art-sim.js` checks the art without a browser. It mounts the real screens in jsdom with the real list of paintings and checks that both girls' homes, the mascots, Sink or Float and Magnet Mystery show paintings, that the Grown-up switch brings the emojis back, and that React logs no errors.
- Verification: **B** plus the jsdom check (all pass). The browser e2e test `painted-art` and its screenshots were **not run**: this sandbox has no Chromium. Layout (no sideways overflow on the cards) still needs a look on the tablet.

## 2026-11-30: painted art, wiring and batch 1 plan (branch)
- The app can now show **painted pictures** from the PC's image lab on the home cards, the "Who is playing?" mascots, Sink or Float and Magnet Mystery. Each one falls back to the emoji until its painting exists. Grown-up area > Pictures switches them off (saved; old saves default to on).
- Batch 1 is 47 paintings × 2 seeds in one Storybook Grove sticker style. `tools/art/build_prompts.py` writes the lab's prompt file. `tools/art/make_kids_art.py` picks a seed, cleans, trims and shrinks each painting into `app/src/art/` and makes a contact sheet. Plan and licence note: `project/PLAN-ART.md`, D-30.
- Code: `lib/art.ts`, `components/Pic.tsx`, `paintedArt` in the store, webp added to the offline precache, new test `tests/e2e/painted-art.js` (works with any number of paintings, from 0 to all).
- Verification: **B** (typechecked and built with 47 placeholder paintings). The new e2e test was **not run**: this sandbox has no Chromium and couldn't download one. No paintings are committed yet.

## 2026-11-29: Hollowhatch in the Storybook look
- Max played Hollowhatch on the Tab A (about 30 fps, fun) but was tired of the low-poly look, tried the looks in the Grove Render Garden and picked **Storybook Grove**. Hollowhatch is now drawn that way; gameplay and saves are unchanged.
- **Look:** three-band toon light (shadow, mid, lit) from a sky-and-ground light plus a warm sun, and a dark ink outline round every shape (the "inverted hull" trick: a back-face twin of each mesh pushed out along smoothed normals, so boxes get unbroken lines). The lawn tiles have no ink between them. Warm paper sky in the hollow. The hatchling body is rounder (more faces, smooth normals worked out from its shape) and small spheres have more faces. No pixel snapping or palette dither any more.
- **Speed:** the game now draws at the screen's own size instead of a pixel-art size, with smooth edges. It watches its own frame rate: when the average drops below 24 fps it steps the render size down (Sharp 100%, Standard 80%, Light 65%, Featherweight 50% of the screen) and keeps the ink lines the same width on screen. Large screens start at Standard. The fps label stays in the corner.
- Code: `activities/hollowhatch/toon.ts` (toon gradient, outline normals and the ink material) and `activities/hollowhatch/story.ts` (the stage with automatic quality steps) are new; `scene.ts`, `creature.ts` and `Hollowhatch.tsx` switched over. The shared pixel engine is untouched, so Cloheart Pets and the Pixel meadow look the same.
- Verification: **B** (built and typechecked). The jsdom playthrough now adds checks that box outline normals have no gaps, that 200 random hatchlings get one clean outline per shape with smooth body normals, and that the stage keeps full quality at a steady 30 fps and steps down at 20 fps to a 50% floor; all checks pass. The e2e test was not run (no browser in the build session). Not verified: how the new look reads and what fps it holds on the real tablet.

## 2026-11-29: Hollowhatch
- New activity for both girls, **Hollowhatch 🥚**: an original low-poly 3D creature maker (three.js, the same PS1-style engine as the Pixel meadow and Cloheart Pets, loaded only when the card opens). Each girl raises her own hatchling; her sister's lives next door.
- **Hatch:** tap a seed-egg four times to crack it open (+1 star).
- **Make:** the Hatchery has three tabs. **Squish** puts six knobs on the body (top, bottom, front, back, sides, tummy) to stretch and squash it. **Colors** gives 8 colours and 4 patterns (plain, spots, stripes, stars). **Parts** gives drawers of eyes, mouths, ears, feet and fins (14 parts; a long-legs drawer unlocks after the first grow). Surprise me, Undo part, and a name: Hazel types hers, Violet gets a read-aloud name with a shuffle button. Parts give abilities: fins swim, feet hop, round or long ears listen, long legs wade.
- **Explore Dewdrop Hollow:** tap to walk, berries regrow, a pond that needs fins (one berry on a lily pad), a log that needs a hop (one berry behind it), a Mirror Pond back to the Hatchery, and a gate to Clover Meadow ("coming soon"). Three friends: **Pip** wants a berry, **Bramble** shows a dance to copy (a miss replays it, with a hint glow), **Lull** sings a flower song to play back (Violet copies Lull's dance instead). Each friend gives +1 star.
- **Grow:** after 10 berries in the bud meter and enough friends, Grow! makes her hatchling bigger (+2 stars, up to size 3).
- **Journal:** her hatchling card with ability badges and the friends she has met (Hazel can rename them).
- All art is drawn in code or inline SVG; all sounds are synthesized. Saves per girl in `hwos:hollow`; old or missing saves load with defaults. A small fps label sits in the corner of the world. Falls back to a kind flat screen when WebGL is missing.
- Code: `activities/hollowhatch/` (`data.ts` parts, colours, friends, berries, growth and `HOLLOWHATCH_TUNING`; `creature.ts` hatchling and friend meshes; `scene.ts` the world, camera and movement; `Art.tsx` icons; `sound.ts`) and `activities/Hollowhatch.tsx`. Test `hollowhatch` (full suite) written: tablet as Hazel, phone as Violet, plus the no-WebGL screen.
- Verification: **B** (built and typechecked). The e2e test was not run (Playwright's browser download is blocked in the build session). Instead a jsdom playthrough with a stand-in for WebGL (`tests/tools/hollowhatch-sim.js`) built 1,500 random hatchlings with no bad numbers and played both girls start to finish: hatching, knob stretching, colours, parts, berries, all three friends with a missed dance, growing, swimming and hopping to the hidden berries, the gate, the Journal, the sister next door, separate saves and reloads (44 checks, no console errors). Not verified: how it looks, its fps and sound on the real tablet, and dragging a part on a real screen.

## 2026-11-27: Hazel's Cafe
- New Hazel activity **Hazel's Cafe 🧁**, a step up from Violet's Cafe for a 7-year-old. A chalkboard menu she reads, with prices in dollars and cents; customers (the same animal friends) write their orders in a speech bubble (🔊 reads it aloud): several items, "two of" and "three of", and from the Corner Cafe on, a drink made to order ("a warm chocolate drink with whipped cream in a mug").
- **She does the work:** taps the order onto the ticket and rings it (a wrong ticket gets the customer's own words back, e.g. "I didn't ask for a cookie"), adds it up and **types the total on the register keypad** (hint 1 lines up the prices, hint 2 splits dollars and cents; an optional **Adding helper** for hard days, also a Door switch), then **counts out change from the drawer**: the register shows the total and what was paid but never the change (hint 1 counts up, hint 2 suggests the next coin and makes it glow). Too much or too little change gets a kind reply. Exact money skips change.
- **Fun parts:** tips into a tip jar for smooth sales, a daily special with the old price struck through, a receipt, day earnings, cafe savings and best day on the Door, 1-3 **cafe stars** per day (1 always, more for sales with no hints or slips) that unlock **4 levels**: Lemonade Stand (whole dollars, $1 and $5 bills), Bake Shop (quarters, tips), Corner Cafe (5¢ steps, specials, made drinks, nickels and dimes), Grand Cafe (pennies, 6 customers, no pictures on the menu, some customers pay smart amounts). Every sale also earns a regular star.
- Saves in `hwos:v1` as `hazelCafe` (stars, days, savings, best day, level, helper); old saves load with defaults.
- Violet's Cafe: `DrinkBuilder` is now exported with an optional order note and price label; Violet's own screen is unchanged.
- Code: `activities/hazelcafe/` (`data.ts` levels, money, orders, checks and `HAZEL_CAFE_TUNING`; `Coins.tsx` original coin and bill art and the tip jar; `HazelCafe.tsx`). Test `hazel-cafe` (fast suite) written.
- Verification: **B** (built and typechecked). The e2e test was not run (Playwright's browser download is blocked in the build session). Instead: a script checked 7,000+ generated orders (prices, totals, change always makeable from that level's drawer, hint walks to exact change, ticket checks), and the built page was played in jsdom through 7 full days on all 4 levels with mistakes and hints (141 checks, no console errors). That run found and fixed two bugs: exact money could finish a sale twice, and hints used on the total left none for change. Not verified: layout, look and sound in a real browser or on the tablet.

## 2026-11-27: Violet's Cafe
- New Violet activity **Violet's Cafe ☕**: pretend cafe for a 3-year-old. A picture menu of 12 items with simple prices (1 to 3): cocoa, juice, milk, lemonade, cookie, donut, cupcake, croissant, muffin, pancakes, ice cream, and **Make a drink** (pick a cup, a flavour and toppings).
- **Two ways to play** from the cafe door: **Grown-up orders** (someone tells Violet what they want; she taps it onto the ticket, taps a row to take one off, then Pay) and **Animal friends** (a bunny, bear, kitty, puppy, fox or panda shows its order in pictures; wrong items get a gentle "Bunny wants..."; orders grow from 1 to 3 items and totals stay at 6 or less).
- **Cash register:** the grown-up pays from a wallet of play coins (1) and bills (5, 10); animal friends hand theirs over and it is counted aloud. "Ring it up!" gives a cha-ching. Overpaying opens the drawer to give change (from the fourth friend some pay with a 5); too much change is refused kindly. A printed receipt shows items, total, paid and change, and every sale earns a star.
- All art is original inline SVG; all sounds are synthesized; nothing new is saved.
- Code: `activities/cafe/` (`data.ts` menu, money, orders and `CAFE_TUNING`; `Art.tsx`; `Cafe.tsx`; `sound.ts`). Test `cafe` (fast suite) written; layouts for 960x600, 600x960, 800x480, 390x844.
- Verification: **B** (built and typechecked). The e2e test was not run (no browser in the build session); the order and change logic was checked with a script (4,800 animal orders). Not verified: how it looks and plays on the real tablet.

## 2026-11-21: Cloheart Pets Yard scene
- New room theme **Yard 🌳** (Style > Rooms; saved with the other themes, nothing else changes): a sunny garden in the same PS1 look. Grass, a picket fence, a tree with apples to nap under, flowers, a bush, a picnic blanket, a wading pool with a rubber duck for baths, and a sun by day that becomes the moon at night.
- **Three butterflies** drift about; while wandering the pet sometimes chases one (and gets a couple of hearts). The butterflies sleep at night. Feed, Play, Bath, Nap, Trick and Pet all work as in the room.
- Code: `pets/scene.ts` (`buildYard`, butterflies, chase), `pets/data.ts` (a `yard` theme with sky colours). Test `pets-yard` (full suite). Screenshots in `tests/out/shots/yard-*.png`.
- Not verified: how it looks and runs on the real tablet.

## 2026-11-20: Pets preview lab (ink-studio demo, Grown-up area)
- New demo screen **Grown-up area > Labs > 🔬 Pets preview lab (new graphics test)** (the live Cloheart Pets the girls use are untouched). Shows the five real pets two ways, side by side or one at a time: **Current** (the live PS1-style three.js room) and **New**, rebuilt with [ink-studio](https://github.com/siliconjungle/shapeshift-labs-ink-studio) (MIT): each pet is sculpted from solids built from the same traits entries, baked into about 16 to 20 thousand pixel-art Gaussian splats in a cosy room with warm lamp light, window light and dithering, animated by a puppet rig (breathing, tail, ears, blinking, head turns), with Pet (hearts), Feed (head down, crumbs), a **Night** lighting toggle and a quality choice (Chunky 240 / Normal 320 / Fine 480). It shows fps, CPU ms per frame, build time, splat count and the tablet's Chrome version so the real tablet can be measured.
- **Loading rules:** the 4 MB toolkit and 0.4 MB WebGL2 renderer are static files under `public/ink/` (vendored with `scripts/vendor-ink.js`, minified to Chrome 67 syntax, `structuredClone` shimmed), **excluded from the offline precache** and fetched only when the lab opens (runtime-cached after). The licence (`public/ink/LICENSE.txt`) and the upstream commit (`SOURCE.txt`) ship with it. Falls back kindly with a message when WebGL2 is missing or the toolkit cannot load; the live pets pane keeps working.
- Code: `lab/splatpet.ts` (pet + room builder), `lab/PetsPreviewLab.tsx`. Test `pets-lab` (26 checks). Screenshots in `project/shots/`.
- Not verified: speed on the real tablet (the sandbox only has a software GPU: about 1 fps, meaningless). See `PLAN-PETS.md` for the assessment.

## 2026-11-18: Cloheart Pets grows: play, bath, nap, tricks, style, rooms, bond (no voice)
- **Ember is whiter**: mostly white now with black and orange patches (new `patches` trait: coloured patches on body or head).
- **Voice removed** from Cloheart Pets (Max: unnecessary). Only the pets' own sounds remain (bark, meow, purr, crunch, pops).
- **Play fetch:** press Play, tap the floor to throw the ball (it arcs through the room), the pet runs after it, carries it in its mouth and brings it back; five throws per game.
- **Bubble bath:** the pet walks to the tub; tap it six times to scrub (foam appears on its body), then a splash, a shake and a squeaky-clean pet. A new **clean** meter.
- **Nap:** the pet goes to its bed and sleeps (z's float up); the room lights dim and a moon shows in the window; tap or Wake to wake early. A new **rest** meter. The room also dims by itself in the evening and at night (by the tablet's clock).
- **Tricks:** sit, spin or a big jump, with hearts. **Bond** levels (New friends, Buddies, Best friends, Forever friends) grow with every pat, meal, game, bath, nap and trick.
- **Style:** unlock things to wear with bond (bow, party hat at 6, bandana at 12, cool shades at 20, crown at 35; a celebration when one unlocks) and change the room theme (Cozy, Sky, Candy, Forest). All remembered.
- Pets are never busy-blocked harshly: while one is napping or bathing the others say "busy right now" gently. Meters still drift slowly with floors; four moods now (happy, a little hungry, bubble bath, sleepy, cuddle). Old saves load with defaults. Tests `cloheart` and `cloheart-care` (42 checks: every activity, unlocks, themes, night, old save, no voice).
- Not verified on the real tablet; the 3D can only be judged there.

## 2026-11-17 (later): the real pets are in Cloheart Pets
- Replaced the placeholders with the family's five pets, traits read from the photos Max sent: **Nova** (black and white dog: white blaze, chest and paws, tall upright ears, tail curled over her back), **Leeloo** (black cat, white bib and paws, amber eyes), **Aslan** (big fluffy golden lion cat, darker orange stripes, fluffy tail), **Neo** (merle-coloured tabby: grey-brown with dark stripes, white belly and paws, green eyes), **Ember** (calico kitten: black, white and an orange patch, grey collar). New optional traits `earColor` and `tailColor`. The photos are not in the repo (public); only the traits are. Test `cloheart` updated to the new pets.

## 2026-11-17: Cloheart Pets (new activity for Hazel and Violet, phase 0)
- A gentle virtual pet in a cosy 3D room, in a **PS1 look**: small render (about 320 wide), 15-bit colour (32 steps per channel) with Bayer dither, vertex snapping (a little shimmer), flat low-poly shapes, no outlines. Built on the existing pixel engine (new options: `levels`, `ps1()` vertex snap). Plan: `project/PLAN-PETS.md` (phases 1 to 3: play/bath/sleep, photo colour helper, vision-to-traits, pets on the landing meadow).
- **Pets are traits entries** (`activities/pets/data.ts`: species dog|cat, size, three colours, nose/eye/collar, ears, tail, snout, stripes, patch). A **procedural rig** (`pets/rig.ts`) builds the body and animates it in code: walk cycle, breathing, blinking, head looks about, tail wag from mood, ear twitch, eating, happy hop. Two **placeholder pets** (golden dog Buddy, grey tabby Mimi) until the real pets' photos arrive (photos are not committed to the public repo; only the traits are).
- **Care:** Feed (the pet walks to the bowl and eats with crunch sounds; a full pet says "is full", no penalty), Pet (tap the pet or the Pet button: hearts, bark/meow/purr). Fullness and joy drift down slowly in real time (about 8 and 12 hours) and **never below a floor**: the pet is "a little hungry" or "would love a cuddle", never sick or gone. State in its own key `hwos:pets`; the main save is untouched.
- Big touch targets, kid copy, synthesized sounds (`lib/petsound.ts`, respect the Sound switch), flat 2D fallback when WebGL is missing. Test `cloheart` (28 checks: room on phone and tablet, tap to pet, feed to eating, full pet, 30 hours later, no scary words, fallback, traits file). Not verified: how it looks and runs on the real tablet, and the pets are placeholders.

## 2026-11-16: Spelling list "Skills 3" (test Tue Nov 17) + read-aloud sentences + Starts game
- New weekly list **Skills 3**: knotted, knitting, knocked, wringing, wronged, whipped, whined, quitting, quacked, and the tricky word **all**. It is the default and is adopted once on update (same mechanism as before: `WEEKLY_LIST` id 2026-11-16). The list name shows at the top of the Spelling screen ("My list" if Max edited the words).
- Every word has a **read-aloud sentence** (teacher style: word, sentence, word) in Practice, Starts and Test Me (`SENTENCES` in `lib/spellinglists.ts`; previous list's words keep theirs).
- New mode **Starts**: the beginning of the word is hidden and Hazel picks it from look-alikes for the teacher's warning (kn / n / gn, wr / r, wh / w, qu / kw / q), with the sentence on screen. Every tricky-start word comes up exactly once (9 words; "all" has no tricky start), retry until right, first try is scored, bonus stars for a perfect round, missed words feed Practice. Test `spelling-starts`; earlier spelling tests updated.
- Weekly routine unchanged: Max (or the other chat) sends the list, we edit `lib/spellinglists.ts`, ship, tap Check for updates.

## 2026-11-12: Cuddle Run (new game mode in Hazelwild, on by default)
- A gentle "survivors" game for Hazel, per region as a 4th tab next to Explore, Camp and Village (`project/PLAN-CUDDLE.md`). Hazel walks a meadow (drag anywhere); wild animals come to her for cuddles; standing near them pets them automatically (up to 2 at a time, more with upgrades) until a heart ring fills and they leave happy, dropping sparkles (xp) and sometimes snacks (energy). Big and "needy" animals take longer and tire her; clingers slow her a little. When **energy runs out it is Nap time**: the day ends kindly and she keeps everything. A full day (4 minutes) ends in a sunset with a bonus. Nothing is attacked, hurt or lost.
- **Helper friends:** she brings up to 3 of her own creatures. Each family has an ability (Sproutkin cozy patches that restore energy, Tidefolk calming splashes, Emberkin warm cuddles that speed petting, Dawnkin sunbeam that pets by itself, Duskkin lullaby that cuts tiredness, Skykin breeze that gathers sparkles and speeds her up). A friend's **form (1 to 3)** is its helper level, so evolving friends makes better helpers.
- **Learning:** every level-up asks a small story question (add to 10, add to 20, take away, times tables by level): right = 3 gift cards, wrong = the answer is shown kindly and 2 cards. Every species gives a true **field note** the first time she helps it (collected, viewable on the prep screen).
- **Collection link:** after a day, berries, bond for her helpers (they grow toward evolution), and an animal she helped but does not own may ask to join (the first day always offers one); it goes through the normal naming screen and counts for the Wilddex. The offer waits safely until she meets the friend.
- 8 upgrade cards, a how-to-play on the first day, Rest and Pause buttons, adaptive resolution if the picture is slow. Rules in `wilds/cuddle/game.ts` (pure, no drawing), numbers in `data.ts`, drawing in `draw.ts`/`art.ts`, screens in `CuddleRun.tsx`. Balance simulated headless (`tests/tools/cuddle-sim.ts`): a solo helper usually naps around 3 minutes, a team of 3 usually reaches sunset. Switch in Grown-up area > Game modes. Test `cuddle` (35 checks, phone and tablet, whole day on a stepped clock). Bug found and fixed on the way: lifting the finger did not stop her walking for a frame.
- Not verified: how it feels on the real tablet (speed, touch dragging), balance for a 7-year-old, how fun it is.

## 2026-11-10: Spelling "Test Me" mode
- Spelling Unicorn now has **Practice** (tiles, as before) and **Test Me**. Test Me goes through **every word on the list exactly once** in a fresh random order ("Word 3 of 10"), speaks the word, and she types it from memory on a full keyboard: no letter tiles, no spoken letters, no hints, one try per word. A wrong word shows the right spelling (spoken and written) and moves on. At the end: "You got 8 out of 10!", the missed words with what she wrote, Test again / Practice. A star per right word, +3 for a perfect list; misses are remembered so Practice repeats them. Works for any list length (tested with 10 and 25 words). Layout fits phone, tablet, and 800x480. Test `spelling-test`.

## 2026-11-10: Spelling Unicorn repeated the same few words (bug fix)
- Hazel reported "the same few words over and over". Cause: words she missed were weighted up to 11x (1 + 2 per miss, up to 5 misses), so one or two words flooded the game. Now it is a shuffled deck: every word once per pass, a missed word gets one extra turn, and a word never returns within the last 4 draws (a 5-word rainbow is always 5 different words). Regression test `spelling-variety` (plays 24 words on a fake clock with two heavily missed words; fails on the old logic).

## 2026-11-10: Hazel's new spelling list (test Tue Nov 10)
- New school list: page, germ, digit, gray, space, face, cell, center, carpet, are. It lives in `lib/spellinglists.ts` (`WEEKLY_LIST` with an id). When the tablet updates, a list with a newer id replaces the saved one **once** (stars, stickers and everything else untouched; words she still needs are kept if on the new list); edits made in the Grown-up area afterwards stick until the next id ships. Bug caught by the test: the default masked the missing id in old saves. Test `spelling-list`.
- **Weekly routine:** Max sends the list, we change `WEEKLY_LIST` (new id = date, new words), ship; Max taps Check for updates.

## 2026-11-07: Piano (new activity, Hazel and Violet)
- **Piano** with three parts: **Free Play** (rainbow keys, letters, two octaves, Low/High buttons, multi-touch), **Lessons** (8 short lessons: hello, find middle C, C D E, five-finger walk, black keys, A and B, Hot Cross Buns, Mary Had a Little Lamb; each step is spoken, glowing keys show what to press, mistakes only get a hint, a star per lesson) and **Songs** with falling notes in three modes: **Follow me** (the song waits for her), **Play along** (notes keep falling, hits sparkle, no fail, slow or normal), **Listen** (it plays itself). A star for finishing a song.
- **Song book** (all traditional or public domain): 11 kids' songs (Twinkle, Mary, Hot Cross Buns, Row Row Row, Happy Birthday, Old MacDonald, Itsy Bitsy Spider, London Bridge, Frère Jacques, Yankee Doodle, Oh! Susanna), 2 holiday songs (Jingle Bells, We Wish You a Merry Christmas) and **Dads' Corner** (Ode to Joy, Für Elise, Greensleeves, The Entertainer, Auld Lang Syne).
- **My Songs:** a grown-up (math gate) types in any song as notes (`E4 D4 C4:2 R:1 F#4`); it is checked as you type and saved only on the tablet (`hwos:songs`). This is how copyrighted songs such as Mad World get in without being published in the public repo. Progress (finished lessons/songs) in `hwos:piano`.
- Sound: a small additive piano voice (`lib/piano.ts`). Songs are data in `activities/piano/songs.ts` (`parseSong` format documented in `lib/piano.ts`).
- Test `piano` (both profiles, phone and tablet; Follow me played to the end, Play along timed on a fake clock, Listen, gate, typed song, restart). Not verified: how the piano sound feels on the tablet speaker; whether the classical melodies match the real pieces note for note (they are simplified from memory; tell me any wrong notes).

## 2026-11-05: Animal Game (new activity, Hazel and Violet)
- "Animal Game": pick a category (Mix it up, Pets, Farm, Jungle, Water, Birds & Bugs, Woods; 50 animals) and press Start. Every 20 seconds (10 or 30 selectable) it shouts a new animal ("cow! Chew chew and swish your tail!"), shows it big with a movement animation (hop, waddle, stomp, fly, swim, crawl, sway, run) inside a countdown ring, and shouts the animal's sound halfway. Pause, Next, Done. Every animal comes up once before any repeats. A star every 5 finished animals (feeds Hazelwild like other stars). No winning or losing. Animals are data in `activities/animals.ts`.
- Test `animal-game` (fake clock; both profiles; phone and tablet). Not verified: how the voice sounds on the tablet; whether 20 seconds suits the girls.

## 2026-11-02: Worlds layer and Village mode (phase 0)
- **Worlds:** `wilds/worlds.ts` registry above regions; Map shows a world bar (Hazelwild playable, Pixel Isles "soon"); `wilds.world` saved; code that looped over all regions now uses `allRegions()`. Docs: `PLAN-WORLDS.md`, `EXTENDING.md` (recipes for creature, region, world, mode, building, art style).
- **Village mode (beta, Grown-up switch, off by default):** third tab per region. 8 plots on the pixel island (flat grid fallback without WebGL). Build a Glow Well, Berry Patch, Lumber Hut, Workshop, or decorations (Flower Bed, Lantern); producers fill a pile (capped at 45 minutes, offline safe) you tap to collect; berries and wood go to village stock and the Workshop turns stock into ✨; buildings upgrade to level 3 and a friend assigned to a building works it (uses Camp worker math), visibly beside it. A friend is busy if at a camp or a village plot. 30 ✨ starter gift on first visit. Rules in `village.ts`, shapes in `pixel/buildings.ts`.
- Tests: new `village` (23 checks incl. the berries/wood -> Workshop -> Glow chain, offline pile, flat fallback, old save, hidden-until-switched); `landing` checks the world bar. Phone layout fix: three mode tabs now wrap.
- Not verified: real tablet speed/feel of Village, balance of the numbers, whether Hazel enjoys it.

## 2026-11-02: Pixel meadow, lighter and faster
- **Bug found and fixed:** the post pass showed colors darker than designed (sRGB target read as linear). That was a big part of the "dark, heavy greens". Colors now come out as designed; palette re-tuned to a bright Forager-like set (fresh greens, warm sand dirt, light sky and water), lighter toon bands, sprite colors snapped to the palette so creatures are crisp instead of grainy.
- **Speed:** hidden dirt/underside blocks no longer drawn (about 60% fewer island boxes), fewer particles and no particle upload when none are alive, medium-precision shaders, no stencil. The picture size now adapts: under 27 fps for 3 seconds it makes pixels bigger first (looks the same, much cheaper), and only then drops effects; the size it settles on is remembered on that device (`hwos:pixelps`).
- Not verified: real tablet fps (was about 25; target steady 30).
- Village mode idea written up: `project/PLAN-VILLAGE.md`.

## 2026-11-02: Hazelwild narrator off by default
- The talking voice in Hazelwild is now **off by default** (it was "way too busy"); music and sound effects are unchanged. A 🗣️/🤐 button in the landing top bar turns it on or off (saved as `wilds.voice`). Other activities (Spelling, Violet's games) keep their voice. Test `narrator`. Verified: narrator, landing, camp, pixel-meadow, progression, music-switching pass; not verified on the real tablet.

## 2026-11-02: Pixel meadow mode (beta, off by default)
- Grown-up area > Game modes > **Pixel meadow**: the landing becomes a floating 3D pixel island (turnable in quarter turns). Her chosen crew wander, hop, sleep with z's and are petted by tapping; friends working at camps stand by a striped tent and campfire and sparkle Glow. Clouds, butterflies, a pond, flowers, wishing-tree sparkles. Dock, Map, Today and Crew work as before over it. If WebGL fails it falls back to the flat meadow; if it runs slow (< 22 fps for 3 s) it drops effects, then uses bigger pixels.
- New pixel engine (`wilds/pixel/`): low-res render target, fixed 512-color palette with Bayer dither, ink outlines from depth jumps, banded toon light on the island; creatures are sampled from their SVG to 40x40, inflated into pillows and meshed with only visible faces (about 3k triangles each). Rendering is capped at 30 pictures a second.
- Pixel Lab rebuilt on the same engine: pixel size 1-6, palette/dither/outline switches, friend picker, fps.
- Tests `pixel-meadow` and `pixel-lab` (full suite). Software GL here, so **real tablet fps/feel unverified**.
- Lessons taken from the tennis-diorama prompt: low-res target + palette snap + dither + depth outlines (adopted); fixed iso camera with quarter turns (adopted); a written module contract and parallel agents (not needed at this size); CDN three r128 (not allowed, we bundle); OKLab palette snap (replaced by cheap per-channel steps because the old tablet GPU matters more); day/dusk/night and cutaway walls (future ideas).

## 2026-11-02: Pixel Lab experiment (Grown-up area)
- Grown-up area > Labs > **Pixel Lab**: our SVG creatures sampled to 36x36 pixel art, built from cubes in a three.js scene drawn at low resolution (Chunky/Classic/Fine) and enlarged with hard edges; live fps counter doubles as the first tablet performance probe (B-10). three.js is lazy-loaded (separate 670 KB chunk, not used by the game). Test `pixel-lab` (slow list; software GL ~13 fps here, **real tablet fps unknown**).

## 2026-11-02: living landing, Camp yard, workers on the map
- Landing and Home meadow merged into one screen: her meadow with a crew she chooses (5 to 10, saved in `homeCrew`; automatic top 5 for old saves; friends working at a camp stay at camp). Bottom dock: Adventure!, Today, Friends, Crew, Dex, Eggs, Duel. Today panel holds goals, Wild of the Day, Daily Visitor, Wishing Tree. Map panel lists zones with their workers and a ✨ badge when Glow waits. `Habitat.tsx` removed.
- Camp has a yard where workers wander and hop, a ✨ rises from them, and the basket pops with +1 when Glow ticks up. Workers also wander (tap-through, behind bushes) on their zone's Explore scene.
- Verified: fast suite (9 files) and slow suite (progression 26, catch-flow, color-by-number, duel) green; screenshots checked at phone and tablet. A real bug found by the suite: the crew layer blocked taps on the top pills (fixed, guarded). Not verified: real tablet, how it feels to play, sound on the tablet.
- Tests: new `landing` (30 checks, phone + tablet); `progression`, `old-chrome`, `camp` and others updated for the new navigation.

## 2026-11-02: sound overlap fix
- Music engine now keeps exactly one song chain alive (old echo loops are disconnected after a quick fade); catching a creature no longer restarts the zone song; leaving Hazelwild silences everything. Test `music-switching` (chain count, silence on exit). Verified: F on that test only; **not verified on the real tablet**.

## 2026-11-02: durable harness, gray-box fix, mystery capture (this delivery)
- Fixed gray boxes behind creatures and capture icons on the old tablet browser (Tailwind `:where()` button reset dropped). Regression test `old-chrome`.
- Creatures are now a mystery shadow until caught; Wild of the Day mystery; Wilddex ??? tiles hint where to look. Test `mystery`.
- Project harness: `CLAUDE.md`, `STATE.md`, `project/*`, Playwright suite moved into `tests/`, `scripts/harness.js` + `.claude/settings.json` hooks, slash commands `/resume /ship /log-feedback /new-mode`.
- Verified: **F + S**, all green on 2026-11-02: fast suite 7 files / 74 checks; slow suite 4 files / 39 checks (progression re-run after making one animation-timing check wait for the animation). Not verified: real tablet, how music sounds, voices.

## 2026-11-02: Phase 1 incremental systems (`81b0ef6`)
Game modes (Explore/Camp tabs, Grown-up switch), Camp per zone (Glow, upgrades, training Lv 1-10, Star Boost), Species Mastery stars, plan in `PLAN-INCREMENTAL.md`. Verified: Camp suite (18 checks), regression. 

## 2026-11-02: update button, zone music, vector capture icons (`7bea750`)
Grown-up update button + `version.json`; seven generative songs + `#music` lab; vector zone icons. Verified: update flow with two real builds, music levels.

## 2026-11-02: 38 species, variants, clearer info, tap feedback (`59c6a98`)
Doubled species with animal names, golden/storm/shadow/autumn colors, labeled info screens, pop-ups at the tap, new finds. Fixed bushes under buttons, double-tap encounters, wild creature mismatch.

## 2026-11-02: hotfix, Friends screen crash (`7ed6733`)
`Array.at` missing on the old tablet Chrome. Removed, shimmed, error boundary and crash log added.

## 2026-11-01: Hazelwild v2 (`97ff0fe`)
Families, Sunlit/Moonlit branches, berry guide and income, daily goals, home meadow, flat re-skin, how-to-play.

## 2026-11-01: Hazelwild (`cab3f64`)
Creature collection game: 19 species, 3 forms, 5 zones, catch ring, eggs, duels, Wilddex.

## 2026-11-01: Color by Number for Hazel (`29fd022`), Coloring Book (`6333c6e`)
Eight original pictures; auto-placed numbers; stars on completion.

## 2026-11-01: level up every activity (`66ee4a4`), React rebuild (`51359ee`)
Stickers, Grown-up area, time limits, Trace It, Magnet Mystery, profile picker, six activities.

## 2026-11-01: repo rename docs (`1d2e4e1`), Tab A compatibility (`6fc61f1`)

## 2026-10-31: MVP (`f9b5c06`)
Play Pad: tap shapes and notes, drag to paint, installable and offline, with the tablet setup guide.
