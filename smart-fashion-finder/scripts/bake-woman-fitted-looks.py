#!/usr/bin/env python3
"""Bake woman fitted singles/combos/triples from woman base + cutouts.

Keeps existing painted woman assets. Rebuilds dress cutout from painted dress.
Run from repo root: python3 scripts/bake-woman-fitted-looks.py
"""
from __future__ import annotations

import os

import numpy as np
from PIL import Image

ROOT = os.path.join(os.path.dirname(__file__), "..", "assets", "images")
OUT = os.path.join(ROOT, "fit", "woman")
os.makedirs(OUT, exist_ok=True)

base = Image.open(os.path.join(ROOT, "bases", "turn", "woman_0.png")).convert("RGBA")
assert base.size == (480, 900)

CUT = {
    "p-tshirt": "layers/cutouts/tshirt.png",
    "p-hoodie": "layers/cutouts/hoodie.png",
    "p-oxford": "layers/cutouts/oxford.png",
    "p-turtleneck": "layers/cutouts/turtleneck.png",
    "p-polo": "layers/cutouts/polo.png",
    "p-linen": "layers/cutouts/linen.png",
    "p-jeans": "layers/cutouts/jeans.png",
    "p-shorts": "layers/cutouts/shorts.png",
    "p-cargo": "layers/cutouts/cargo.png",
    "p-sport": "layers/cutouts/sport.png",
    "p-chinos": "layers/cutouts/chinos.png",
    "p-swim": "layers/cutouts/swim.png",
    "p-denim-jkt": "layers/cutouts/denim-jkt.png",
    "p-leather": "layers/cutouts/leather.png",
    "p-bomber": "layers/cutouts/bomber.png",
    "p-dress": "layers/cutouts/dress.png",
    "p-sneakers": "layers/cutouts/sneakers.png",
    "p-boots": "layers/cutouts/boots.png",
    "p-hat": "layers/cutouts/hat.png",
    "p-blazer": "layers/cutouts/denim-jkt.png",
    "p-joggers": "layers/cutouts/sport.png",
    "p-hoodie-black": "layers/cutouts/hoodie.png",
    "p-tshirt-white": "layers/cutouts/oxford.png",
    "p-jeans-black": "layers/cutouts/jeans.png",
}

PAINTED = {
    "p-tshirt": "fit/woman/p-tshirt.png",
    "p-jeans": "fit/woman/p-jeans.png",
    "p-linen": "fit/woman/p-linen.png",
    "p-dress": "fit/woman/p-dress.png",
    "p-oxford": "fit/woman/p-oxford.png",
}


def load(rel: str) -> Image.Image:
    return (
        Image.open(os.path.join(ROOT, rel))
        .convert("RGBA")
        .resize((480, 900), Image.Resampling.LANCZOS)
    )


def womanize_cutout(im: Image.Image, sx=0.92, sy=0.96, dy=8) -> Image.Image:
    w, h = im.size
    nw, nh = int(w * sx), int(h * sy)
    resized = im.resize((nw, nh), Image.Resampling.LANCZOS)
    canvas = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    canvas.paste(resized, ((w - nw) // 2, (h - nh) // 2 + dy), resized)
    return canvas


def composite(layers: list[Image.Image]) -> Image.Image:
    out = base.copy()
    for im in layers:
        out = Image.alpha_composite(out, im)
    return out


def opaque_count(im: Image.Image) -> int:
    arr = np.array(im.split()[-1])
    return int((arr > 128).sum())


def main() -> None:
    for cid, cut_rel in CUT.items():
        if cid in PAINTED and os.path.exists(os.path.join(ROOT, PAINTED[cid])):
            print("kept-painted", cid)
            continue
        cut = womanize_cutout(load(cut_rel))
        opaque = opaque_count(cut)
        if opaque < 8000:
            print("WEAK cutout", cid, opaque)
        img = composite([cut])
        img.save(os.path.join(OUT, f"{cid}.png"))
        print("baked", cid, opaque)

    # Prefer painted jeans body under tops/outers for cleaner legs
    jeans_body = load("fit/woman/p-jeans.png")
    chinos_body = composite([womanize_cutout(load(CUT["p-chinos"]))])

    def save_layers(name: str, layers: list[Image.Image]) -> None:
        out = layers[0].copy()
        for im in layers[1:]:
            out = Image.alpha_composite(out, im)
        out.save(os.path.join(OUT, name))
        print("combo", name)

    save_layers("combo-hoodie-jeans.png", [jeans_body, womanize_cutout(load(CUT["p-hoodie"]))])
    save_layers("combo-turtleneck-jeans.png", [jeans_body, womanize_cutout(load(CUT["p-turtleneck"]))])
    save_layers("combo-polo-jeans.png", [jeans_body, womanize_cutout(load(CUT["p-polo"]))])
    save_layers("combo-bomber-jeans.png", [jeans_body, womanize_cutout(load(CUT["p-bomber"]))])
    save_layers("combo-denim-jkt-jeans.png", [jeans_body, womanize_cutout(load(CUT["p-denim-jkt"]))])
    save_layers("combo-leather-jeans.png", [jeans_body, womanize_cutout(load(CUT["p-leather"]))])
    save_layers("combo-oxford-chinos.png", [chinos_body, womanize_cutout(load(CUT["p-oxford"]))])
    save_layers("combo-hoodie-chinos.png", [chinos_body, womanize_cutout(load(CUT["p-hoodie"]))])
    save_layers(
        "combo-tshirt-cargo.png",
        [
            composite([womanize_cutout(load(CUT["p-cargo"]))]),
            womanize_cutout(load(CUT["p-tshirt"])),
        ],
    )
    save_layers(
        "combo-tshirt-shorts.png",
        [
            composite([womanize_cutout(load(CUT["p-shorts"]))]),
            womanize_cutout(load(CUT["p-tshirt"])),
        ],
    )
    save_layers(
        "combo-tshirt-jeans-leather.png",
        [jeans_body, womanize_cutout(load(CUT["p-tshirt"])), womanize_cutout(load(CUT["p-leather"]))],
    )
    save_layers(
        "combo-tshirt-jeans-denim.png",
        [jeans_body, womanize_cutout(load(CUT["p-tshirt"])), womanize_cutout(load(CUT["p-denim-jkt"]))],
    )
    save_layers(
        "combo-oxford-chinos-denim.png",
        [chinos_body, womanize_cutout(load(CUT["p-oxford"])), womanize_cutout(load(CUT["p-denim-jkt"]))],
    )
    save_layers(
        "combo-oxford-jeans-bomber.png",
        [jeans_body, womanize_cutout(load(CUT["p-oxford"])), womanize_cutout(load(CUT["p-bomber"]))],
    )

    # Rebuild dress cutout from painted dress vs base
    dress = load("fit/woman/p-dress.png")
    b = np.array(base)
    d = np.array(dress)
    diff = np.abs(d.astype(int) - b.astype(int)).sum(axis=2)
    mask = ((d[:, :, 3] > 200) & (diff > 40)).astype(np.uint8) * 255
    gar = d.copy()
    gar[:, :, 3] = np.minimum(gar[:, :, 3], mask)
    gar[0:90, :, 3] = 0
    Image.fromarray(gar, "RGBA").save(os.path.join(ROOT, "layers", "cutouts", "dress.png"))
    print("rebuilt dress cutout opaque", (gar[:, :, 3] > 128).sum())


if __name__ == "__main__":
    main()
