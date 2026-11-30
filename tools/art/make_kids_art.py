"""Turn the lab's renders of hazelwood-batch1.json into the kids app's painted art.

Runs on Max's PC with the Qwen-Image lab's Python (it needs Pillow and numpy, which the lab has):

  cd C:\\src\\qwen-image-lab
  .venv\\Scripts\\python.exe C:\\src\\hazelwood-os\\tools\\art\\make_kids_art.py

For each job it takes outputs/<name>-s<seed>-turbo.png (seed 101 unless picked otherwise),
makes sure the background is transparent, trims it to the subject with a small margin,
squares it, resizes it, and saves app/src/art/<group>/<name>.webp in the hazelwood-os repo.
It also writes outputs/hazelwood-contact.png: every job, both seeds side by side, on a checker
background, so a person can see misses and pick the better seed.

  --pick hw-card-piano=202 hw-thing-key=303   use another seed for those jobs
  --only hw-card-piano                         only these jobs
  --check                                      report what is missing; write nothing
Picks can also live in tools/art/picks.json ({"hw-card-piano": 202}); --pick wins.
"""
from __future__ import annotations

import argparse
import json
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

HERE = Path(__file__).resolve().parent
REPO = HERE.parent.parent
LAB = Path(r"C:\src\qwen-image-lab")

# name prefix -> (folder under app/src/art, final square size in px)
GROUPS = {"hw-card-": ("cards", 320), "hw-mascot-": ("mascots", 448), "hw-thing-": ("things", 256)}
DEFAULT_SEED = 101
MODEL = "turbo"


def dest_of(name: str) -> tuple[str, int]:
    for prefix, (folder, px) in GROUPS.items():
        if name.startswith(prefix):
            return f"{folder}/{name[len(prefix):]}", px
    raise SystemExit(f"unknown job name {name!r} (expected hw-card-, hw-mascot- or hw-thing-)")


def key_background(im: Image.Image, tol: int = 28) -> Image.Image:
    """Make a flat background transparent when the render came back without real alpha.

    Flood-fills from the image border through pixels close to the border's median colour.
    The thick ink outline stops the fill, so the subject stays whole.
    """
    rgb = np.asarray(im.convert("RGB")).astype(np.int16)
    h, w, _ = rgb.shape
    border = np.concatenate([rgb[0], rgb[-1], rgb[:, 0], rgb[:, -1]])
    bg = np.median(border, axis=0)
    near = np.abs(rgb - bg).max(axis=2) <= tol
    fill = np.zeros((h, w), bool)
    fill[0, :], fill[-1, :], fill[:, 0], fill[:, -1] = near[0, :], near[-1, :], near[:, 0], near[:, -1]
    while True:  # grow the fill through "near" pixels until it stops changing (no scipy needed)
        grown = fill.copy()
        grown[1:, :] |= fill[:-1, :]
        grown[:-1, :] |= fill[1:, :]
        grown[:, 1:] |= fill[:, :-1]
        grown[:, :-1] |= fill[:, 1:]
        grown &= near
        if (grown == fill).all():
            break
        fill = grown
    alpha = Image.fromarray(np.where(fill, 0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.8))
    out = im.convert("RGBA")
    out.putalpha(alpha)
    return out


def needs_key(im: Image.Image) -> bool:
    """True when the corners are opaque, so the model did not give us a transparent background."""
    if im.mode != "RGBA":
        return True
    a = np.asarray(im.getchannel("A"))
    s = max(4, a.shape[0] // 40)
    corners = [a[:s, :s], a[:s, -s:], a[-s:, :s], a[-s:, -s:]]
    return float(np.mean([c.mean() for c in corners])) > 40


def finish(im: Image.Image, px: int, margin: float = 0.06) -> tuple[Image.Image, float]:
    """Trim to the subject, pad to a square with a margin, resize. Returns (image, subject share)."""
    a = im.getchannel("A")
    box = a.point(lambda v: 255 if v > 24 else 0).getbbox()
    if not box:
        raise ValueError("image is fully transparent")
    sub = im.crop(box)
    side = int(max(sub.size) * (1 + 2 * margin))
    sq = Image.new("RGBA", (side, side), (0, 0, 0, 0))
    sq.paste(sub, ((side - sub.width) // 2, (side - sub.height) // 2), sub)
    share = float((np.asarray(a) > 24).mean())
    return sq.resize((px, px), Image.LANCZOS), share


def checker(size: int) -> Image.Image:
    bg = Image.new("RGB", (size, size), (236, 232, 224))
    d = ImageDraw.Draw(bg)
    step = 16
    for y in range(0, size, step):
        for x in range(0, size, step):
            if (x // step + y // step) % 2:
                d.rectangle((x, y, x + step - 1, y + step - 1), fill=(212, 206, 196))
    return bg


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--jobs", default=str(HERE / "hazelwood-batch1.json"))
    ap.add_argument("--outputs", default=str(LAB / "outputs"), help="the lab's outputs folder")
    ap.add_argument("--repo", default=str(REPO), help="the hazelwood-os checkout")
    ap.add_argument("--pick", nargs="*", default=[], help="name=seed")
    ap.add_argument("--only", nargs="*", default=[])
    ap.add_argument("--check", action="store_true")
    args = ap.parse_args()

    jobs = json.loads(Path(args.jobs).read_text(encoding="utf-8"))
    picks: dict[str, int] = {}
    pf = HERE / "picks.json"
    if pf.exists():
        picks.update({k: int(v) for k, v in json.loads(pf.read_text(encoding="utf-8")).items()})
    for p in args.pick:
        k, v = p.split("=")
        picks[k] = int(v)
    outputs, art = Path(args.outputs), Path(args.repo) / "app" / "src" / "art"

    tile, cols = 192, 4  # contact sheet: per job, its seeds side by side
    rows, missing, report = [], [], []
    for j in jobs:
        name = j["name"]
        if args.only and name not in args.only:
            continue
        seeds = j["seed"] if isinstance(j["seed"], list) else [j["seed"]]
        pick = picks.get(name, DEFAULT_SEED if DEFAULT_SEED in seeds else seeds[0])
        rel, px = dest_of(name)
        found = {}
        for s in sorted(set(seeds) | {pick}):
            f = outputs / f"{name}-s{s}-{MODEL}.png"
            if f.exists():
                found[s] = f
        if pick not in found:
            missing.append(f"{name} (seed {pick})")
            continue
        if args.check:
            continue
        cells = []
        for s, f in found.items():
            im = Image.open(f)
            keyed = needs_key(im)
            if keyed:
                im = key_background(im)
            done, share = finish(im.convert("RGBA"), px)
            if s == pick:
                out = art / f"{rel}.webp"
                out.parent.mkdir(parents=True, exist_ok=True)
                done.save(out, "WEBP", quality=88, method=6)
                note = []
                if keyed:
                    note.append("background keyed")
                if share > 0.75:
                    note.append("subject fills the frame: check the background came out")
                if share < 0.05:
                    note.append("subject is tiny")
                report.append(f"{rel}.webp  seed {s}  {out.stat().st_size // 1024} KB" + (f"  ({'; '.join(note)})" if note else ""))
            cell = checker(tile)
            cell.paste(done.resize((tile, tile), Image.LANCZOS), (0, 0), done.resize((tile, tile), Image.LANCZOS))
            ImageDraw.Draw(cell).text((6, 4), f"{name[3:]} s{s}{' *' if s == pick else ''}", fill=(43, 37, 64))
            cells.append(cell)
        rows.append(cells)

    if missing:
        print("Missing renders (run generate.py first):\n  " + "\n  ".join(missing))
    if args.check:
        print("check only: nothing written" if missing else "all renders present")
        return
    for line in report:
        print(line)
    if rows:
        per = max(len(r) for r in rows)
        width = cols * per * tile + (cols - 1) * 12
        height = ((len(rows) + cols - 1) // cols) * tile
        sheet = Image.new("RGB", (width, height), (255, 255, 255))
        for i, cells in enumerate(rows):
            x0 = (i % cols) * (per * tile + 12)
            y0 = (i // cols) * tile
            for k, c in enumerate(cells):
                sheet.paste(c, (x0 + k * tile, y0))
        sheet_path = outputs / "hazelwood-contact.png"
        sheet.save(sheet_path)
        print(f"contact sheet: {sheet_path}  (* = the seed used)")
    print(f"{len(report)} pictures written to {art}")


if __name__ == "__main__":
    main()
