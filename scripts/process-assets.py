"""
Transform generated raw PNG/JPG artwork into crisp, halo-free transparent WebP assets
organized under asset/seasonal/spring-2027/.

Also derives color-exact Vietnamese Heritage variants using selective HSV hue-band remapping:
- Pink Peach Blossom branch (hoa dao) derived from golden Apricot Blossom branch (preserves bark & lighting).
- Hoang Kim (Imperial Gold) & Tram Huong (Agarwood) gift box editions derived from Ngoc Bich weave
  (remaps ONLY the emerald bamboo hue band while preserving crimson silk bow/sash & gold hardware).
"""

import colorsys
from collections import deque
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
RAW_DIR = ROOT / "asset" / "raw"
OUT_ROOT = ROOT / "asset" / "seasonal" / "spring-2027"


def remove_black_bg_img(img: Image.Image, max_dim: int = 768, low_thresh: int = 16, high_thresh: int = 54) -> Image.Image:
    img = img.convert("RGBA")
    w, h = img.size
    px = img.load()

    # Step 1a: Exterior dark background via BFS flood-fill from image border
    bg_mask = [[False] * w for _ in range(h)]
    q: deque[tuple[int, int]] = deque()

    def is_bg_candidate(x: int, y: int) -> bool:
        r, g, b, _ = px[x, y]
        return max(r, g, b) <= high_thresh

    for x in range(w):
        if is_bg_candidate(x, 0):
            bg_mask[0][x] = True
            q.append((x, 0))
        if is_bg_candidate(x, h - 1):
            bg_mask[h - 1][x] = True
            q.append((x, h - 1))
    for y in range(h):
        if is_bg_candidate(0, y) and not bg_mask[y][0]:
            bg_mask[y][0] = True
            q.append((0, y))
        if is_bg_candidate(w - 1, y) and not bg_mask[y][w - 1]:
            bg_mask[y][w - 1] = True
            q.append((w - 1, y))

    while q:
        cx, cy = q.popleft()
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            nx, ny = cx + dx, cy + dy
            if 0 <= nx < w and 0 <= ny < h and not bg_mask[ny][nx]:
                if is_bg_candidate(nx, ny):
                    bg_mask[ny][nx] = True
                    q.append((nx, ny))

    # Step 1b: Also clear enclosed pure-black voids (e.g. inside gift box handle arch,
    # dragon whisker loop, and gaps between blossom twigs) using strict pitch-black threshold.
    visited = [[False] * w for _ in range(h)]
    for sy in range(h):
        for sx in range(w):
            if bg_mask[sy][sx] or visited[sy][sx]:
                continue
            r, g, b, _ = px[sx, sy]
            if max(r, g, b) <= 14:
                comp: list[tuple[int, int]] = []
                cq: deque[tuple[int, int]] = deque([(sx, sy)])
                visited[sy][sx] = True
                while cq:
                    cx, cy = cq.popleft()
                    comp.append((cx, cy))
                    for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                        nx, ny = cx + dx, cy + dy
                        if 0 <= nx < w and 0 <= ny < h and not visited[ny][nx] and not bg_mask[ny][nx]:
                            nr, ng, nb, _ = px[nx, ny]
                            if max(nr, ng, nb) <= 18:
                                visited[ny][nx] = True
                                cq.append((nx, ny))
                # Any enclosed pure-black cavity >= 24px is studio backdrop, not a tiny pupil/outline
                if len(comp) >= 24:
                    for cx, cy in comp:
                        bg_mask[cy][cx] = True
                        # Softly include 1px feather border around cavity
                        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                            nx, ny = cx + dx, cy + dy
                            if 0 <= nx < w and 0 <= ny < h and not bg_mask[ny][nx]:
                                if is_bg_candidate(nx, ny):
                                    bg_mask[ny][nx] = True

    span = max(1, high_thresh - low_thresh)
    for y in range(h):
        for x in range(w):
            if bg_mask[y][x]:
                r, g, b, _ = px[x, y]
                lum = max(r, g, b)
                if lum <= low_thresh:
                    px[x, y] = (0, 0, 0, 0)
                else:
                    alpha = max(0, min(255, int(((lum - low_thresh) / span) * 255)))
                    boost = 255.0 / max(alpha, 96)
                    px[x, y] = (
                        min(255, int(r * boost)),
                        min(255, int(g * boost)),
                        min(255, int(b * boost)),
                        alpha,
                    )

    bbox = img.getbbox()
    if bbox:
        pad = 8
        img = img.crop((
            max(0, bbox[0] - pad),
            max(0, bbox[1] - pad),
            min(w, bbox[2] + pad),
            min(h, bbox[3] + pad),
        ))

    cw, ch = img.size
    if max(cw, ch) > max_dim:
        scale = max_dim / max(cw, ch)
        img = img.resize((max(1, int(cw * scale)), max(1, int(ch * scale))), Image.Resampling.LANCZOS)

    return img


def save_webp(img: Image.Image, rel_out: str, quality: int = 86) -> None:
    dst = OUT_ROOT / rel_out
    dst.parent.mkdir(parents=True, exist_ok=True)
    img.save(dst, "WEBP", quality=quality, method=6)
    kb = dst.stat().st_size / 1024
    print(f"Saved {dst.relative_to(ROOT)} ({img.size[0]}x{img.size[1]}, {kb:.1f} KB)")


def synthesize_peach_blossom(apricot_rgba: Image.Image) -> Image.Image:
    """
    Create authentic pink Vietnamese Peach Blossom (Hoa Dao) branch from the Apricot branch:
    - Mirrors horizontally so branch sweeps naturally from top-left corner.
    - Remaps bright golden-yellow petal pixels into soft sakura/peach-blossom pink (#F48B9B)
      with deep crimson centers, while keeping dark woody branches and green sepals authentic.
    """
    mirrored = apricot_rgba.transpose(Image.Transpose.FLIP_LEFT_RIGHT).copy()
    w, h = mirrored.size
    px = mirrored.load()
    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            if a == 0:
                continue
            hue, sat, val = colorsys.rgb_to_hsv(r / 255.0, g / 255.0, b / 255.0)
            deg = hue * 360.0
            # Golden apricot petals fall in 26..56 deg with high saturation & brightness
            if 22.0 <= deg <= 58.0 and sat > 0.34 and val > 0.42:
                # Smooth blend factor so petals shift cleanly into luminous peach pink (348 deg)
                blend = min(1.0, (val - 0.38) / 0.32) * min(1.0, (sat - 0.30) / 0.25)
                target_h = 348.0 / 360.0
                # Lighter tips become pale blush pink; deeper stamen centers become rich rose-crimson
                target_s = sat * (0.58 if val > 0.78 else 0.78)
                target_v = min(1.0, val * 1.03)
                nr, ng, nb = colorsys.hsv_to_rgb(target_h, target_s, target_v)
                px[x, y] = (
                    int(r * (1.0 - blend) + nr * 255 * blend),
                    int(g * (1.0 - blend) + ng * 255 * blend),
                    int(b * (1.0 - blend) + nb * 255 * blend),
                    a,
                )
    return mirrored


def synthesize_box_edition(ngoc_bich_rgba: Image.Image, mode: str) -> Image.Image:
    """
    Remap ONLY the jade-emerald woven bamboo & lacquer frame hue band (H: 115..195 deg)
    from gift-box-ngoc-bich while keeping crimson silk bow/sash, ruby tassel, and brushed gold intact.
    """
    out = ngoc_bich_rgba.copy()
    w, h = out.size
    px = out.load()
    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            if a == 0:
                continue
            hue, sat, val = colorsys.rgb_to_hsv(r / 255.0, g / 255.0, b / 255.0)
            deg = hue * 360.0
            if 108.0 <= deg <= 198.0 and sat > 0.22:
                # Smooth mask around jade-emerald weave
                edge_lo = min(1.0, (deg - 108.0) / 14.0)
                edge_hi = min(1.0, (198.0 - deg) / 14.0)
                mask = min(edge_lo, edge_hi) * min(1.0, (sat - 0.20) / 0.18)
                if mode == "hoang-kim":
                    # Imperial hammered gold lacquer weave (#E9B84D)
                    th = 41.0 / 360.0
                    ts = min(0.82, sat * 0.78)
                    tv = min(0.95, val * 1.52 + 0.08)
                else:
                    # Deep Vietnamese Agarwood / Rosewood lacquer (#5A2918)
                    th = 16.0 / 360.0
                    ts = min(0.75, sat * 0.72)
                    tv = min(0.62, val * 0.86 + 0.04)
                nr, ng, nb = colorsys.hsv_to_rgb(th, ts, tv)
                px[x, y] = (
                    int(r * (1.0 - mask) + nr * 255 * mask),
                    int(g * (1.0 - mask) + ng * 255 * mask),
                    int(b * (1.0 - mask) + nb * 255 * mask),
                    a,
                )
    return out


def main() -> None:
    jobs = [
        ("dragon-head.jpg", "dragon/head.webp", 560, 14, 52),
        ("phoenix-body.jpg", "phoenix/body.webp", 520, 14, 52),
        ("phoenix-wing.jpg", "phoenix/wing-right.webp", 640, 14, 56),
        ("phoenix-tail.jpg", "phoenix/tail-feathers.webp", 680, 14, 58),
        ("gift-box-closed.jpg", "product/closed-box.webp", 740, 12, 42),
        ("gift-box-opened.jpg", "product/opened-box.webp", 780, 12, 42),
        ("gift-box-ngoc-bich.jpg", "product/edition-ngoc-bich.webp", 660, 12, 42),
        ("apricot-blossom-branch.jpg", "apricot-blossoms/branch-top-right.webp", 640, 14, 48),
    ]

    cache: dict[str, Image.Image] = {}
    for raw_name, rel_out, max_dim, lo, hi in jobs:
        src = RAW_DIR / raw_name
        if not src.exists():
            print(f"MISSING RAW: {raw_name}")
            continue
        img = remove_black_bg_img(Image.open(src), max_dim=max_dim, low_thresh=lo, high_thresh=hi)
        save_webp(img, rel_out)
        cache[raw_name] = img

    # Derived Phoenix left wing (for symmetry & multi-wing flapping)
    if "phoenix-wing.jpg" in cache:
        wing_left = cache["phoenix-wing.jpg"].transpose(Image.Transpose.FLIP_LEFT_RIGHT)
        save_webp(wing_left, "phoenix/wing-left.webp")

    # Derived Apricot bottom-right & Peach Blossom top-left + bottom-left
    if "apricot-blossom-branch.jpg" in cache:
        apricot = cache["apricot-blossom-branch.jpg"]
        save_webp(apricot.transpose(Image.Transpose.FLIP_TOP_BOTTOM), "apricot-blossoms/branch-bottom-right.webp")
        peach_tl = synthesize_peach_blossom(apricot)
        save_webp(peach_tl, "peach-blossoms/branch-top-left.webp")
        save_webp(peach_tl.transpose(Image.Transpose.FLIP_TOP_BOTTOM), "peach-blossoms/branch-bottom-left.webp")

    # Derived Gift Box Editions (Hoang Kim & Tram Huong)
    if "gift-box-ngoc-bich.jpg" in cache:
        nb = cache["gift-box-ngoc-bich.jpg"]
        save_webp(synthesize_box_edition(nb, "hoang-kim"), "product/edition-hoang-kim.webp")
        save_webp(synthesize_box_edition(nb, "tram-huong"), "product/edition-tram-huong.webp")

    # Also copy closed-box as edition-son-son for uniform edition lookup
    if "gift-box-closed.jpg" in cache:
        save_webp(cache["gift-box-closed.jpg"], "product/edition-son-son.webp")

    # Print total size report
    total_bytes = sum(p.stat().st_size for p in OUT_ROOT.rglob("*.webp"))
    print(f"TOTAL PROCESSED WEBP ASSET SIZE: {total_bytes / 1024:.1f} KB ({total_bytes / (1024 * 1024):.2f} MB)")


if __name__ == "__main__":
    main()
