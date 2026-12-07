#!/usr/bin/env python3
"""
Clean baked-in checkerboard & watermark from the raw emblem PNG and generate
production icons for web, PWA, UI header, and Android Adaptive Icons.
"""

from collections import deque
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
RAW_EMBLEM = ROOT / "assets" / "icons" / "raw" / "app-icon-emblem-checkerboard-raw.png"
OUT_PROCESSED = ROOT / "assets" / "icons" / "processed"
PUBLIC_DIR = ROOT / "Annamalavu-UI-main" / "public"
PUBLIC_ICONS = PUBLIC_DIR / "icons"


def remove_checkerboard_exterior(im: Image.Image) -> Image.Image:
    rgba = im.convert("RGBA")
    arr = np.array(rgba)
    h, w, _ = arr.shape

    # Crop central region safely away from the bottom-right Gemini watermark
    # Earlier bbox showed emblem spans roughly x: 750..2010, y: 120..1380
    # Let's first blank the watermark region (x > 2400, y > 1250) cleanly
    arr[1250:, 2400:, :] = [128, 128, 128, 255]

    r = arr[:, :, 0].astype(np.int16)
    g = arr[:, :, 1].astype(np.int16)
    b = arr[:, :, 2].astype(np.int16)
    sat = np.maximum(np.maximum(r, g), b) - np.minimum(np.minimum(r, g), b)
    bright = (r + g + b) / 3.0

    # Exterior checkerboard pixels are neutral gray (sat <= 24) and darker than pure white ring (bright < 228)
    bg_candidate = (sat <= 24) & (bright < 228)

    # Flood-fill from all 4 image borders so internal gray/dark details inside the "A" or plate stay untouched
    visited = np.zeros((h, w), dtype=bool)
    q = deque()

    for x in range(w):
        if bg_candidate[0, x]:
            visited[0, x] = True
            q.append((0, x))
        if bg_candidate[h - 1, x]:
            visited[h - 1, x] = True
            q.append((h - 1, x))
    for y in range(h):
        if bg_candidate[y, 0] and not visited[y, 0]:
            visited[y, 0] = True
            q.append((y, 0))
        if bg_candidate[y, w - 1] and not visited[y, w - 1]:
            visited[y, w - 1] = True
            q.append((y, w - 1))

    while q:
        cy, cx = q.popleft()
        for ny, nx in ((cy - 1, cx), (cy + 1, cx), (cy, cx - 1), (cy, cx + 1)):
            if 0 <= ny < h and 0 <= nx < w and not visited[ny, nx] and bg_candidate[ny, nx]:
                visited[ny, nx] = True
                q.append((ny, nx))

    # Build alpha channel: 0 for exterior, smooth anti-aliased edge along boundary
    alpha = np.where(visited, 0, 255).astype(np.uint8)
    out = arr.copy()
    out[:, :, 3] = alpha

    # Find tight bounding box of non-transparent pixels
    ys, xs = np.where(alpha > 0)
    # Also remove any isolated tiny specks outside main emblem via bounding box around largest central component
    # Center of image is around x=1380, y=750
    y0, y1 = int(ys.min()), int(ys.max())
    x0, x1 = int(xs.min()), int(xs.max())

    # Check if there were stray specks far left (remember earlier x: 266 showed something? Let's keep only pixels within center emblem box!)
    # Find connected region near center (h//2, w//2)
    fg_mask = alpha > 0
    # Erode 1px and keep main connected components overlapping central 900x900 box
    cy, cx = h // 2, w // 2
    # Scan from center outward or keep pixels within [cx - 650 : cx + 650, cy - 650 : cy + 650]
    # Actually let's compute connected components via simple BFS from center circle
    clean_mask = np.zeros((h, w), dtype=bool)
    seed_q = deque()
    for sy in range(cy - 100, cy + 100, 10):
        for sx in range(cx - 100, cx + 100, 10):
            if fg_mask[sy, sx] and not clean_mask[sy, sx]:
                clean_mask[sy, sx] = True
                seed_q.append((sy, sx))
    while seed_q:
        py, px = seed_q.popleft()
        for ny, nx in ((py - 1, px), (py + 1, px), (py, px - 1), (py, px + 1)):
            if 0 <= ny < h and 0 <= nx < w and fg_mask[ny, nx] and not clean_mask[ny, nx]:
                clean_mask[ny, nx] = True
                seed_q.append((ny, nx))

    out[:, :, 3] = np.where(clean_mask, 255, 0).astype(np.uint8)
    ys, xs = np.where(clean_mask)
    y0, y1 = int(ys.min()), int(ys.max())
    x0, x1 = int(xs.min()), int(xs.max())

    cropped = Image.fromarray(out[y0 : y1 + 1, x0 : x1 + 1], mode="RGBA")
    # Light 0.6px Gaussian feather on alpha edge to soften any jagged checkerboard fringe
    r_ch, g_ch, b_ch, a_ch = cropped.split()
    a_blur = a_ch.filter(ImageFilter.GaussianBlur(radius=0.6))
    # Keep interior solid, only soften outer 1px
    a_np = np.minimum(np.array(a_ch), np.array(a_blur))
    cropped = Image.merge("RGBA", (r_ch, g_ch, b_ch, Image.fromarray(a_np)))
    return cropped


def fit_on_square_canvas(
    emblem: Image.Image,
    size: int,
    scale: float,
    bg_color: tuple[int, int, int, int] | None = None,
    rounded_radius_ratio: float = 0.0,
) -> Image.Image:
    if bg_color is None:
        canvas = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    elif rounded_radius_ratio > 0:
        canvas = Image.new("RGBA", (size, size), (0, 0, 0, 0))
        mask = Image.new("L", (size, size), 0)
        draw = ImageDraw.Draw(mask)
        rad = round(size * rounded_radius_ratio)
        draw.rounded_rectangle([(0, 0), (size - 1, size - 1)], radius=rad, fill=255)
        bg = Image.new("RGBA", (size, size), bg_color)
        canvas.paste(bg, (0, 0), mask)
    else:
        canvas = Image.new("RGBA", (size, size), bg_color)

    ew, eh = emblem.size
    target_max = int(size * scale)
    ratio = min(target_max / ew, target_max / eh)
    nw, nh = max(1, round(ew * ratio)), max(1, round(eh * ratio))
    resized = emblem.resize((nw, nh), Image.Resampling.LANCZOS)
    ox = (size - nw) // 2
    oy = (size - nh) // 2
    canvas.alpha_composite(resized, (ox, oy))
    return canvas


def main() -> None:
    OUT_PROCESSED.mkdir(parents=True, exist_ok=True)
    PUBLIC_ICONS.mkdir(parents=True, exist_ok=True)

    raw = Image.open(RAW_EMBLEM)
    emblem = remove_checkerboard_exterior(raw)
    print(f"Cleaned emblem size: {emblem.size}")

    # Master processed assets (1024x1024)
    emblem_1024 = fit_on_square_canvas(emblem, 1024, 0.94, bg_color=None)
    emblem_1024.save(OUT_PROCESSED / "icon-emblem-transparent.png")

    fg_1024 = fit_on_square_canvas(emblem, 1024, 0.68, bg_color=None)
    fg_1024.save(OUT_PROCESSED / "icon-foreground.png")

    bg_1024 = Image.new("RGBA", (1024, 1024), (248, 250, 252, 255))
    bg_1024.save(OUT_PROCESSED / "icon-background.png")

    master_1024 = fit_on_square_canvas(emblem, 1024, 0.84, bg_color=(248, 250, 252, 255))
    master_1024.save(OUT_PROCESSED / "icon-master-1024.png")

    # Web / PWA / Capacitor public icons
    fit_on_square_canvas(emblem, 512, 0.84, bg_color=(248, 250, 252, 255), rounded_radius_ratio=0.22).save(
        PUBLIC_ICONS / "icon-512.png"
    )
    fit_on_square_canvas(emblem, 192, 0.84, bg_color=(248, 250, 252, 255), rounded_radius_ratio=0.22).save(
        PUBLIC_ICONS / "icon-192.png"
    )
    fit_on_square_canvas(emblem, 512, 0.68, bg_color=(248, 250, 252, 255)).save(
        PUBLIC_ICONS / "icon-maskable-512.png"
    )
    fit_on_square_canvas(emblem, 180, 0.84, bg_color=(255, 255, 255, 255)).save(
        PUBLIC_ICONS / "apple-touch-icon.png"
    )
    fit_on_square_canvas(emblem, 128, 0.94, bg_color=None).save(
        PUBLIC_ICONS / "emblem-128.png"
    )

    # Favicons
    fav_32 = fit_on_square_canvas(emblem, 32, 0.92, bg_color=None)
    fav_16 = fit_on_square_canvas(emblem, 16, 0.92, bg_color=None)
    fav_48 = fit_on_square_canvas(emblem, 48, 0.92, bg_color=None)
    fav_32.save(PUBLIC_DIR / "favicon-32x32.png")
    fav_16.save(PUBLIC_DIR / "favicon-16x16.png")
    fav_48.save(PUBLIC_DIR / "favicon.ico", format="ICO", sizes=[(16, 16), (32, 32), (48, 48)])

    print("Generated all processed and public icons cleanly.")


if __name__ == "__main__":
    main()
