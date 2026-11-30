# Painted art (B-35)

Max asked (2026-11-30): "can we use the image gen to make better assets for Hazelwood and the girls activities?"
The art comes from the Qwen-Image lab on Max's PC (`C:\src\qwen-image-lab`, Turbo, NF4, about 13 s per 1024² image).

## Batch 1: the weakest screens first
| Screen | What gets painted | Why |
| --- | --- | --- |
| Home cards (both girls) | one painting per activity card, 17 | The first thing the girls see, and the emojis look different on the old tablet. |
| "Who is playing?" | Hazel's unicorn, Violet's kitten | A big emoji on an empty screen. Mascots only, never the children. |
| Sink or Float? | the 22 things she drops in the water | One big emoji is the whole screen. |
| Magnet Mystery | its 6 metal things, the pencil and the magnet | Same. |

That's 47 paintings, each rendered with two seeds (94 images).

## Style (Storybook Grove, as stickers)
The text is in `tools/art/build_prompts.py` (`STYLE`). It asks for a picture-book sticker: a thick plum-black ink outline, flat cel shading in two or three bands, no gradients, one centered subject on a transparent background with no ground or shadow, in the grove palette (leaf green, moss, fern, warm orange, apricot, cream, berry pink, sky teal). There's no text in any painting except Letter Pals. Things have no faces. The seeds are 101 and 202, and 101 is used unless a pick says otherwise.

## Files
- `tools/art/build_prompts.py` is the source of truth. Running it writes `tools/art/hazelwood-batch1.json`, which is the lab's prompt file.
- `tools/art/make_kids_art.py` runs with the lab's own Python. It does three things:
  - Takes the chosen seed for each job (`--pick name=seed`, or `tools/art/picks.json`).
  - Keys out the background if a render came back opaque, trims, squares and shrinks the painting (cards 320 px, mascots 448 px, things 256 px).
  - Writes `app/src/art/<group>/<name>.webp`, plus `outputs/hazelwood-contact.png` with both seeds side by side.
- The app picks up whatever webps exist (`lib/art.ts`, `components/Pic.tsx`). A missing painting shows the old emoji, so a half-done batch is fine.
- Grown-up area > Pictures > "Painted pictures" switches the paintings off (`paintedArt` in the save, on by default).

## On the PC
```powershell
cd C:\src\hazelwood-os; git fetch origin; git checkout claude/project-thread-ok2wwi; git pull
cd C:\src\qwen-image-lab; $env:HF_HUB_OFFLINE="1"
.venv\Scripts\python.exe generate.py --prompt-file C:\src\hazelwood-os\tools\art\hazelwood-batch1.json
.venv\Scripts\python.exe C:\src\hazelwood-os\tools\art\make_kids_art.py
```
Then look at `outputs\hazelwood-contact.png`. To change a choice, use `make_kids_art.py --pick hw-card-piano=202`. To reroll, use `generate.py ... --only hw-card-piano --seeds 303 404`, then pick.

## Licence and publishing
The model's licence is research and non-commercial. The kids' app is a family app and nothing is sold, which fits that licence. But this repo and its Pages site are public, so committing the webps publishes them. Max says yes before the paintings are pushed. If the app is ever sold or shared beyond the family, the art has to be redone with a commercial-use model.
