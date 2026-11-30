"""Writes hazelwood-batch1.json, the prompt file for the Qwen-Image lab on Max's PC.

The subjects below are the source of truth; the JSON is generated from them so every job
shares one Storybook Grove style line. Plan and reasons: project/PLAN-ART.md.

  python tools/art/build_prompts.py        (any Python 3.9+, no packages)

Job names map to files in the app (make_kids_art.py does the mapping):
  hw-card-<activity id>  -> app/src/art/cards/<activity id>.webp   (home screen cards)
  hw-mascot-<profile>    -> app/src/art/mascots/<profile>.webp     ("Who is playing?" screen)
  hw-thing-<slug>        -> app/src/art/things/<slug>.webp         (Sink or Float, Magnet Mystery)
"""
from __future__ import annotations

import json
from pathlib import Path

# One style line for the whole batch, so it reads as one world. Kid-friendly, no people.
STYLE = (
    "Style: a children's picture-book sticker illustration. "
    "Thick, even, dark plum-black ink outline around every shape. "
    "Flat cel-shaded colour in two or three clean tone bands with a soft warm rim light; "
    "no gradients, no glossy plastic highlights, no photorealism, no 3D render look. "
    "Chunky, rounded, friendly shapes with gentle hand-drawn charm, like a modern botanical storybook. "
    "Palette: leaf green, moss, fern, warm orange, apricot, cream, berry pink and sky teal, with dark plum ink. "
    "One subject, centered, the whole subject visible with empty margin all around, "
    "no ground, no cast shadow, no background scene, no frame, no watermark"
)
NO_TEXT = ", no text and no letters anywhere."
SEEDS = [101, 202]  # every job gets the same two seeds: reproducible, and a second pick per asset

# Home screen cards, one per activity id in app/src/activities/registry.ts.
CARDS = {
    "animal-game": "A cheerful green frog mid-leap with its arms out, as if playing a jumping game",
    "piano": "A small wooden toy upright piano with cream keys, three music notes floating above it",
    "hollowhatch": "A speckled cream egg cracking open, two bright curious eyes and a tiny leaf sprout peeking out of the crack",
    "cloheart": "A fluffy puppy and a little kitten cuddled together, a small heart floating above them",
    "cafe": "A steaming mug of cocoa with a marshmallow and a round cookie leaning on it",
    "kitty-count": "Three small kittens of different colours peeking out of a woven basket",
    "letter-pals": "Three chunky wooden toy blocks stacked like steps, showing the big letters A, B and C, each block with a small smiling face",
    "trace-it": "A chunky yellow pencil drawing a dotted swirly line that ends in a little star",
    "hazel-cafe": "A tall frosted cupcake with sprinkles and a cherry on a small cake stand",
    "hazelwild": "A small fox kit with leafy ear tufts peeking out of tall meadow grass and wildflowers",
    "spelling": "A friendly white unicorn with a rainbow mane holding a pencil in its hoof, sparkles around it",
    "sink-float": "A yellow rubber duck floating on a small round splash of water, with a little anchor sinking just below the water",
    "magnet": "A red and silver horseshoe magnet pulling two paper clips and a small bolt toward it",
    "color-lab": "Three round glass flasks bubbling with red, yellow and blue liquid",
    "coloring": "A fan of chunky crayons beside a half-coloured flower drawing",
    "sparkle-paint": "A paintbrush swirling a ribbon of rainbow paint with sparkles",
    "stickers": "A wrapped gift box with a big bow and a few star stickers stuck on its side",
}
CARD_TEXT_OK = {"letter-pals"}  # the one card that needs letters

# Profile mascots (the emoji each girl already has: Hazel the unicorn, Violet the kitten). Never the children.
MASCOTS = {
    "hazel": "A happy white unicorn with a rainbow mane and a golden horn, sitting and smiling, a flower crown on its head",
    "violet": "A happy little kitten with soft lilac and cream fur, sitting and smiling, a small pink bow on one ear",
}

# Things for Sink or Float and Magnet Mystery (slug = the item's name with spaces as dashes).
# Plain objects, no faces, so the science reads clearly.
THINGS = {
    "apple": "A shiny red apple with one green leaf",
    "anchor": "A heavy dark iron ship anchor",
    "rubber-duck": "A yellow rubber duck toy",
    "key": "An old brass door key",
    "orange": "A round orange with a small green leaf",
    "hammer": "A hammer with a steel head and a wooden handle",
    "basketball": "An orange basketball",
    "nut-and-bolt": "A steel bolt with a nut screwed onto it",
    "leaf": "A single green leaf",
    "gem": "A sparkling faceted blue gem",
    "pencil": "A yellow wooden pencil with a pink eraser",
    "bell": "A small golden brass bell",
    "candle": "A short cream wax candle, unlit",
    "fork-and-knife": "A silver fork and knife crossed",
    "balloon": "A round red balloon on a curly string",
    "soccer-ball": "A black and white soccer ball",
    "banana": "A ripe yellow banana",
    "lemon": "A bright yellow lemon",
    "carrot": "An orange carrot with green leafy top",
    "potato": "A brown potato",
    "egg": "A plain white hen's egg",
    "sailboat": "A small toy sailboat with a white sail",
    "paper-clip": "A silver paper clip",
    "wrench": "A steel wrench",
    "steel-gear": "A silver steel gear wheel",
    "steel-chain": "A short length of silver steel chain",
    "cookie": "A round chocolate chip cookie",
    "magnet": "A red and silver horseshoe magnet",
}


def job(name: str, group: str, title: str, subject: str, text_ok: bool = False) -> dict:
    return {
        "name": name,
        "title": title,
        "group": group,
        "prompt": f"{subject}. {STYLE}{'.' if text_ok else NO_TEXT}",
        "seed": SEEDS,
        "width": 1024,
        "height": 1024,
        "transparent": True,
    }


def main() -> None:
    jobs = []
    jobs += [job(f"hw-card-{k}", "Hazelwood cards", k, v, k in CARD_TEXT_OK) for k, v in CARDS.items()]
    jobs += [job(f"hw-mascot-{k}", "Hazelwood mascots", k, v) for k, v in MASCOTS.items()]
    jobs += [job(f"hw-thing-{k}", "Hazelwood things", k, v) for k, v in THINGS.items()]
    out = Path(__file__).with_name("hazelwood-batch1.json")
    out.write_text(json.dumps(jobs, indent=2) + "\n", encoding="utf-8")
    print(f"wrote {out.name}: {len(jobs)} jobs x {len(SEEDS)} seeds = {len(jobs) * len(SEEDS)} images")


if __name__ == "__main__":
    main()
