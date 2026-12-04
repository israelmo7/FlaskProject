# Critical Assets Pack — Standard Fit 480×900

Canvas: **480×900 PNG RGBA**. Anchors (px): head y≈49 · shoulders y≈157 · hips y≈360 · feet y≈787.

## Status (this branch)

### A2 Bases (clean / barefoot)
| File | Status |
|------|--------|
| `bases/man.png` + `turn/man_*.png` | **A2 done** — shirtless + boxers + barefoot (480×900 RGBA). Fit via `scripts/fit-man-shirtless-bases.py`. |
| `layers/cutouts/*-open.png` | **P0A** — true transparent chest placket (regen: `scripts/build-open-front-cutouts.py`). |
| `bases/woman.png` + turn | Barefoot + bra/underwear (clean enough for try-on) |
| Kids/teens | Legacy assets remain; UI personas are man/woman only |

Experimental tank strip: `scripts/clean-man-base-boxers.py` (do not ship result without visual QA).

### Open-Front Outerwear (aligned to shoulders ≈150px)
| File | Catalog IDs |
|------|-------------|
| `layers/cutouts/bomber-open.png` | `p-bomber` |
| `layers/cutouts/denim-jkt-open.png` | `p-denim-jkt`, `p-blazer` |
| `layers/cutouts/leather-open.png` | `p-leather`, `p-coat` |
| `layers/cutouts/hoodie-open.png` | `p-hoodie`, `p-hoodie-black` |

Regenerate anytime:

```bash
python3 scripts/build-open-front-cutouts.py
```

### Fitted Combos
| File | `FITTED_COMBOS` key | Status |
|------|---------------------|--------|
| `fit/man/combo-oxford-jeans.png` | `p-oxford\|p-jeans` | Painted asset kept |
| `fit/man/combo-bomber-jeans.png` | `p-bomber\|p-jeans` | Painted asset kept |

### P0A Triple Combos (Top+Bottom+Outer)
| File | `FITTED_TRIPLE_COMBOS` key | Status |
|------|---------------------------|--------|
| `fit/man/combo-tshirt-jeans-bomber.png` | `p-bomber\|p-tshirt\|p-jeans` | Shirt visible under open bomber |
| `fit/man/combo-tshirt-jeans-denim.png` | `p-denim-jkt\|p-tshirt\|p-jeans` | Shirt under open denim |
| `fit/man/combo-tshirt-cargo-leather.png` | `p-leather\|p-tshirt\|p-cargo` | Shirt under open leather |

## Next artist upload priority
1. True bare bases (no tank/boxers/shoes) — man + woman first  
2. Hand-painted open-front bomber / denim on the grid (replace procedural punch)  
3. Remastered combo-oxford-jeans + combo-bomber-jeans  
