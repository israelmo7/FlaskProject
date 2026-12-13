#!/usr/bin/env python3
"""Ingest GenerateImage JPGs → Standard Fit 480×900 RGBA PNGs.

Pipeline:
  1. Resize to 480×900
  2. rembg background removal
  3. Gentle alpha solidify (fill soft holes without punching black fabric)
  4. Optional: replace foot band from persona base (shoeless clean feet)
  5. Optional: extract garment-only cutout by differencing vs base silhouette
"""
from __future__ import annotations

import argparse
from pathlib import Path

import numpy as np
from PIL import Image
from rembg import remove

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / "assets/images"
STD = (480, 900)
BASES = {
    "man": ASSETS / "bases/turn/man_0.png",
    "woman": ASSETS / "bases/turn/woman_0.png",
}


def to_std(im: Image.Image) -> Image.Image:
    im = im.convert("RGBA")
    if im.size != STD:
        im = im.resize(STD, Image.Resampling.LANCZOS)
    return im


def rembg_rgba(im: Image.Image) -> Image.Image:
    """Remove near-black studio background; keep figure opaque."""
    # Prefer rembg; fall back to luma key if rembg fails
    try:
        out = remove(im.convert("RGB"))
        out = out.convert("RGBA")
        if out.size != STD:
            out = out.resize(STD, Image.Resampling.LANCZOS)
        return out
    except Exception as e:
        print(f"  rembg failed ({e}); luma key fallback")
        a = np.array(im.convert("RGBA"))
        rgb = a[:, :, :3].astype(np.float32)
        luma = 0.2126 * rgb[:, :, 0] + 0.7152 * rgb[:, :, 1] + 0.0722 * rgb[:, :, 2]
        # black bg → transparent; keep mid/high luma
        alpha = np.clip((luma - 12.0) * 8.0, 0, 255).astype(np.uint8)
        a[:, :, 3] = alpha
        return Image.fromarray(a)


def solidify_gentle(im: Image.Image, thresh: int = 40) -> Image.Image:
    """Seal soft alpha holes inside the figure without destroying dark fabric."""
    a = np.array(im)
    alpha = a[:, :, 3].astype(np.float32)
    # Binary core of the figure
    core = alpha > thresh
    if not core.any():
        return im
    # Fill tiny internal holes: morphological close via max-filter approximation
    from PIL import ImageFilter

    mask = Image.fromarray((core.astype(np.uint8) * 255))
    closed = mask.filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.MinFilter(3))
    closed_a = np.array(closed) > 127
    # Where closed says opaque but alpha is soft, boost alpha (don't invent RGB)
    soft = closed_a & (alpha < 220) & (alpha > 0)
    a[soft, 3] = np.maximum(a[soft, 3], 230)
    # Fully empty internal holes that are clearly inside silhouette → copy neighbor RGB
    holes = closed_a & (alpha < thresh)
    if holes.any():
        # Use dilated RGB from nearby opaque pixels
        opaque = alpha > 180
        # simple: set holes to median of opaque neighborhood via blur of RGB*mask
        rgb = a[:, :, :3].astype(np.float32)
        weight = opaque.astype(np.float32)[..., None]
        # box blur via PIL
        rgb_img = Image.fromarray(np.clip(rgb, 0, 255).astype(np.uint8))
        w_img = Image.fromarray((opaque.astype(np.uint8) * 255))
        rgb_b = np.array(rgb_img.filter(ImageFilter.BoxBlur(2))).astype(np.float32)
        w_b = np.array(w_img.filter(ImageFilter.BoxBlur(2))).astype(np.float32) / 255.0
        w_b = np.maximum(w_b, 1e-3)
        filled = rgb_b  # already blurred toward neighbors
        a[holes, 0:3] = filled[holes]
        a[holes, 3] = 255
    return Image.fromarray(a)


def replace_feet_from_base(im: Image.Image, persona: str, y0: float = 0.88) -> Image.Image:
    """Soft shoe scrub: only replace obvious shoe pixels with base feet.

    Prefer generating already-barefoot looks. This path is for looks that still
    have painted sneakers — it never hard-cuts the whole ankle band.
    """
    base = to_std(Image.open(BASES[persona]))
    a = np.array(im)
    b = np.array(base)
    y = int(STD[1] * y0)
    band = slice(y, STD[1])
    look_rgb = a[band, :, :3].astype(np.float32)
    base_rgb = b[band, :, :3].astype(np.float32)
    look_a = a[band, :, 3] > 40
    base_a = b[band, :, 3] > 40
    # Shoe heuristic: dark/white footwear differing from skin-toned base feet
    delta = np.linalg.norm(look_rgb - base_rgb, axis=2)
    # Only overwrite where look is opaque AND strongly differs from base feet
    # AND base has a foot pixel to paste
    shoeish = look_a & base_a & (delta > 45)
    a[band][shoeish] = b[band][shoeish]
    return Image.fromarray(a)


def extract_region_cutout(
    look: Image.Image,
    base: Image.Image,
    y_range: tuple[float, float],
    chroma_delta: float = 28.0,
) -> Image.Image:
    """Keep pixels in y_range that differ from base (garment/accessory cutout)."""
    L = np.array(to_std(look))
    B = np.array(to_std(base))
    y0, y1 = int(STD[1] * y_range[0]), int(STD[1] * y_range[1])
    out = np.zeros_like(L)
    region = L[y0:y1].astype(np.float32)
    base_r = B[y0:y1].astype(np.float32)
    delta = np.linalg.norm(region[:, :, :3] - base_r[:, :, :3], axis=2)
    look_a = region[:, :, 3] > 40
    base_a = base_r[:, :, 3] > 40
    # Keep where look is opaque and either differs from base OR base is empty
    keep = look_a & ((delta > chroma_delta) | ~base_a)
    out[y0:y1][keep] = L[y0:y1][keep]
    return Image.fromarray(out)


def save(im: Image.Image, path: Path) -> None:
    path = Path(path)
    if not path.is_absolute():
        path = ROOT / path
    path.parent.mkdir(parents=True, exist_ok=True)
    im.save(path)
    a = np.array(im)
    try:
        rel = path.relative_to(ROOT)
    except ValueError:
        rel = path
    print(f"  → {rel} opaque%={(a[:,:,3]>128).mean()*100:.1f}")


def ingest_look(
    src: Path,
    dst: Path,
    persona: str | None = None,
    shoeless: bool = False,
) -> Image.Image:
    src = Path(src)
    dst = Path(dst)
    if not dst.is_absolute():
        dst = ROOT / dst
    print(f"ingest {src.name} → {dst.name}")
    im = to_std(Image.open(src))
    im = rembg_rgba(im)
    im = solidify_gentle(im)
    if shoeless and persona:
        im = replace_feet_from_base(im, persona)
    save(im, dst)
    return im


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("src")
    ap.add_argument("dst")
    ap.add_argument("--persona", choices=["man", "woman"])
    ap.add_argument("--shoeless", action="store_true")
    args = ap.parse_args()
    ingest_look(Path(args.src), Path(args.dst), args.persona, args.shoeless)


if __name__ == "__main__":
    main()
