#!/usr/bin/env python3
"""Punch a natural open-placket on outer cutouts (Standard Fit 480×900).

Goal: clear vertical V opening so a Top underneath reads as a worn shirt,
without soft “glow hole” artifacts.
"""
from __future__ import annotations

from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

STD = (480, 900)
TARGET_TOP = 150
CUT = Path(__file__).resolve().parents[1] / "assets/images/layers/cutouts"
SOURCES = {
    "bomber.png": "bomber-open.png",
    "denim-jkt.png": "denim-jkt-open.png",
    "leather.png": "leather-open.png",
    "hoodie.png": "hoodie-open.png",
    "blazer.png": "blazer-open.png",
    "coat.png": "coat-open.png",
}


def make_open(src: Path, dst: Path) -> None:
    im = Image.open(src).convert("RGBA")
    if im.size != STD:
        im = im.resize(STD, Image.Resampling.LANCZOS)
    a = np.array(im)
    ys = np.where(a[:, :, 3] > 25)[0]
    top = int(ys.min()) if len(ys) else 0
    dy = TARGET_TOP - top
    canvas = Image.new("RGBA", STD, (0, 0, 0, 0))
    canvas.paste(im, (0, dy), im)
    a = np.array(canvas)

    # Natural unzipped V — narrow at collar, wider mid-torso, closes near hem
    mask = Image.new("L", STD, 0)
    d = ImageDraw.Draw(mask)
    # Start below the collar so neckline/rib stays intact on the jacket
    d.polygon(
        [
            (240, 210),
            (258, 225),
            (275, 270),
            (286, 340),
            (280, 405),
            (255, 450),
            (240, 460),
            (225, 450),
            (200, 405),
            (194, 340),
            (205, 270),
            (222, 225),
        ],
        fill=255,
    )
    # Slight feather only on the seam — keep core fully open
    soft = mask.filter(ImageFilter.GaussianBlur(4))
    hard = np.array(mask).astype(np.float32) / 255.0
    soft_a = np.array(soft).astype(np.float32) / 255.0
    # Core fully erased; edge gently feathered (~4px)
    m = np.clip(hard * 0.55 + soft_a * 0.45, 0.0, 1.0)
    m = np.where(hard > 0.5, 1.0, m)

    alpha = a[:, :, 3].astype(np.float32)
    a[:, :, 3] = (alpha * (1.0 - m)).astype(np.uint8)
    core = m >= 0.95
    a[core, 0:3] = 0

    Image.fromarray(a).save(dst)
    chest = a[250:380, 220:260, 3]
    print(
        f"{dst.name}: dy={dy} chest0={(chest == 0).mean():.2f} "
        f"chest_mean={chest.mean():.1f}"
    )


def main() -> None:
    for src_name, dst_name in SOURCES.items():
        make_open(CUT / src_name, CUT / dst_name)


if __name__ == "__main__":
    main()
