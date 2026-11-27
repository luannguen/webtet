"""
Generate procedural seamless PBR Material Texture Maps (albedo, normal, roughness, metalness)
for Loc Xuan 2027 Vietnamese Heritage Material System into asset/materials/.
"""

import math
import os
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
MAT_DIR = ROOT / "asset" / "materials"
SIZE = 512


def clamp(v: float, lo: float = 0.0, hi: float = 255.0) -> int:
    return int(max(lo, min(hi, round(v))))


def hash2d(x: int, y: int, seed: int = 1337) -> float:
    n = (x * 374761393 + y * 668265263 + seed * 1442695041) & 0xFFFFFFFF
    n = ((n ^ (n >> 13)) * 1274126177) & 0xFFFFFFFF
    return ((n ^ (n >> 16)) & 0xFFFFFF) / 16777216.0


def value_noise(x: float, y: float, period: int, seed: int = 1337) -> float:
    xi = int(math.floor(x)) % period
    yi = int(math.floor(y)) % period
    xf = x - math.floor(x)
    yf = y - math.floor(y)
    u = xf * xf * (3.0 - 2.0 * xf)
    v = yf * yf * (3.0 - 2.0 * yf)
    x1 = (xi + 1) % period
    y1 = (yi + 1) % period
    a = hash2d(xi, yi, seed)
    b = hash2d(x1, yi, seed)
    c = hash2d(xi, y1, seed)
    d = hash2d(x1, y1, seed)
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v


def fbm_tileable(u: float, v: float, base_period: int = 8, octaves: int = 4, seed: int = 17) -> float:
    total = 0.0
    amp = 0.5
    norm = 0.0
    period = base_period
    for i in range(octaves):
        total += amp * value_noise(u * period, v * period, period, seed + i * 97)
        norm += amp
        amp *= 0.5
        period *= 2
    return total / norm


def height_to_normal(height_grid: list[list[float]], strength: float = 3.0) -> Image.Image:
    h = len(height_grid)
    w = len(height_grid[0])
    img = Image.new("RGB", (w, h))
    px = img.load()
    for y in range(h):
        ym = (y - 1) % h
        yp = (y + 1) % h
        for x in range(w):
            xm = (x - 1) % w
            xp = (x + 1) % w
            dx = (height_grid[y][xp] - height_grid[y][xm]) * strength
            dy = (height_grid[yp][x] - height_grid[ym][x]) * strength
            nx = -dx
            ny = -dy
            nz = 1.0
            inv = 1.0 / math.sqrt(nx * nx + ny * ny + nz * nz)
            px[x, y] = (
                clamp((nx * inv * 0.5 + 0.5) * 255.0),
                clamp((ny * inv * 0.5 + 0.5) * 255.0),
                clamp((nz * inv * 0.5 + 0.5) * 255.0),
            )
    return img


def save_maps(folder: str, albedo: Image.Image, normal: Image.Image, roughness: Image.Image, metalness: Image.Image | None = None) -> None:
    out = MAT_DIR / folder
    out.mkdir(parents=True, exist_ok=True)
    albedo.save(out / "albedo.webp", "WEBP", quality=88)
    normal.save(out / "normal.webp", "WEBP", quality=88)
    roughness.save(out / "roughness.webp", "WEBP", quality=88)
    if metalness is not None:
        metalness.save(out / "metalness.webp", "WEBP", quality=88)
    print(f"Generated material maps: asset/materials/{folder}/")


def gen_lacquer_red() -> None:
    albedo = Image.new("RGB", (SIZE, SIZE))
    rough = Image.new("L", (SIZE, SIZE))
    heights = [[0.0] * SIZE for _ in range(SIZE)]
    apx, rpx = albedo.load(), rough.load()
    for y in range(SIZE):
        v = y / SIZE
        for x in range(SIZE):
            u = x / SIZE
            n1 = fbm_tileable(u, v, 6, 4, 101)
            n2 = fbm_tileable(u * 2.0, v * 0.5, 12, 3, 211)
            fleck = 1.0 if hash2d(x, y, 709) > 0.9965 else 0.0
            depth = n1 * 0.65 + n2 * 0.35
            r = 128 + depth * 54 + fleck * 75
            g = 12 + depth * 16 + fleck * 58
            b = 16 + depth * 18 + fleck * 18
            apx[x, y] = (clamp(r), clamp(g), clamp(b))
            heights[y][x] = depth * 0.25 + fleck * 0.1
            rpx[x, y] = clamp(32 + (1.0 - depth) * 26)
    save_maps("lacquer-red", albedo, height_to_normal(heights, 1.4), rough)


def gen_woven_bamboo() -> None:
    albedo = Image.new("RGB", (SIZE, SIZE))
    rough = Image.new("L", (SIZE, SIZE))
    heights = [[0.0] * SIZE for _ in range(SIZE)]
    apx, rpx = albedo.load(), rough.load()
    cells = 16
    cell_px = SIZE / cells
    for y in range(SIZE):
        for x in range(SIZE):
            gx = x / cell_px
            gy = y / cell_px
            ix = int(math.floor(gx))
            iy = int(math.floor(gy))
            fx = gx - ix
            fy = gy - iy
            # 2x2 twill herringbone bamboo weave
            phase = (ix + iy) % 2
            if phase == 0:
                # Horizontal strand on top
                across = fy
                along = fx
                fiber = fbm_tileable(x / SIZE, (y * 3.0) / SIZE, 16, 3, 307)
            else:
                # Vertical strand on top
                across = fx
                along = fy
                fiber = fbm_tileable((x * 3.0) / SIZE, y / SIZE, 16, 3, 313)
            edge_dist = min(across, 1.0 - across)
            bevel = math.sin(min(1.0, edge_dist / 0.18) * math.pi * 0.5)
            arch = math.sin(along * math.pi) * 0.32 + 0.68
            gap = 0.0 if edge_dist < 0.045 else 1.0
            h_val = gap * bevel * arch * (0.85 + 0.15 * fiber)
            heights[y][x] = h_val
            # Lacquered red bamboo with warm golden undertones
            r = 46 + h_val * 138 + fiber * 16
            g = 8 + h_val * 24 + fiber * 10
            b = 10 + h_val * 22 + fiber * 6
            apx[x, y] = (clamp(r), clamp(g), clamp(b))
            rpx[x, y] = clamp(150 - h_val * 85)
    save_maps("woven-bamboo", albedo, height_to_normal(heights, 5.5), rough)


def gen_antique_bronze() -> None:
    albedo = Image.new("RGB", (SIZE, SIZE))
    rough = Image.new("L", (SIZE, SIZE))
    metal = Image.new("L", (SIZE, SIZE))
    heights = [[0.0] * SIZE for _ in range(SIZE)]
    apx, rpx, mpx = albedo.load(), rough.load(), metal.load()
    for y in range(SIZE):
        v = y / SIZE
        for x in range(SIZE):
            u = x / SIZE
            brushed = fbm_tileable(u, v * 0.25, 16, 4, 401)
            patina = fbm_tileable(u, v, 8, 4, 419)
            ring = math.sin((u * 8.0 + v * 2.0) * math.pi * 2.0) * 0.04
            h_val = brushed * 0.55 + patina * 0.45 + ring
            heights[y][x] = h_val
            # Antique Dong Son bronze (#B8893B) with dark verdigris patina hints
            p_mix = max(0.0, (patina - 0.62) * 2.2)
            r = (142 + brushed * 68) * (1.0 - p_mix) + 32 * p_mix
            g = (102 + brushed * 52) * (1.0 - p_mix) + 76 * p_mix
            b = (42 + brushed * 26) * (1.0 - p_mix) + 64 * p_mix
            apx[x, y] = (clamp(r), clamp(g), clamp(b))
            rpx[x, y] = clamp(68 + patina * 115)
            mpx[x, y] = clamp(235 - p_mix * 140)
    save_maps("antique-bronze", albedo, height_to_normal(heights, 3.0), rough, metal)


def gen_imperial_gold() -> None:
    albedo = Image.new("RGB", (SIZE, SIZE))
    rough = Image.new("L", (SIZE, SIZE))
    metal = Image.new("L", (SIZE, SIZE))
    heights = [[0.0] * SIZE for _ in range(SIZE)]
    apx, rpx, mpx = albedo.load(), rough.load(), metal.load()
    for y in range(SIZE):
        v = y / SIZE
        for x in range(SIZE):
            u = x / SIZE
            leaf = fbm_tileable(u, v, 10, 4, 503)
            hammer = fbm_tileable(u, v, 24, 2, 521)
            h_val = leaf * 0.6 + hammer * 0.4
            heights[y][x] = h_val
            r = 216 + h_val * 38
            g = 166 + h_val * 46
            b = 64 + h_val * 42
            apx[x, y] = (clamp(r), clamp(g), clamp(b))
            rpx[x, y] = clamp(34 + (1.0 - hammer) * 44)
            mpx[x, y] = clamp(242)
    save_maps("imperial-gold", albedo, height_to_normal(heights, 2.0), rough, metal)


def gen_do_paper() -> None:
    albedo = Image.new("RGB", (SIZE, SIZE))
    rough = Image.new("L", (SIZE, SIZE))
    heights = [[0.0] * SIZE for _ in range(SIZE)]
    apx, rpx = albedo.load(), rough.load()
    for y in range(SIZE):
        v = y / SIZE
        for x in range(SIZE):
            u = x / SIZE
            pulp = fbm_tileable(u, v, 12, 4, 601)
            grain = fbm_tileable(u * 2.0, v * 2.0, 24, 3, 617)
            h_val = pulp * 0.7 + grain * 0.3
            heights[y][x] = h_val
            # Warm ivory Vietnamese Do paper (#FFF1D6 base)
            r = 236 + h_val * 19
            g = 221 + h_val * 22
            b = 191 + h_val * 24
            apx[x, y] = (clamp(r), clamp(g), clamp(b))
            rpx[x, y] = clamp(210 + grain * 38)
    # Add subtle organic handmade bark fibers
    draw = ImageDraw.Draw(albedo)
    for i in range(140):
        x0 = int(hash2d(i, 1, 641) * SIZE)
        y0 = int(hash2d(i, 2, 641) * SIZE)
        ang = hash2d(i, 3, 641) * math.tau
        length = 8 + hash2d(i, 4, 641) * 26
        x1 = int(x0 + math.cos(ang) * length)
        y1 = int(y0 + math.sin(ang) * length)
        draw.line([(x0, y0), (x1, y1)], fill=(214, 194, 158), width=1)
    albedo = albedo.filter(ImageFilter.GaussianBlur(radius=0.35))
    save_maps("do-paper", albedo, height_to_normal(heights, 1.8), rough)


def gen_red_silk() -> None:
    albedo = Image.new("RGB", (SIZE, SIZE))
    rough = Image.new("L", (SIZE, SIZE))
    heights = [[0.0] * SIZE for _ in range(SIZE)]
    apx, rpx = albedo.load(), rough.load()
    for y in range(SIZE):
        v = y / SIZE
        for x in range(SIZE):
            u = x / SIZE
            weft = math.sin(y * 1.6) * 0.12 + math.sin(x * 0.8) * 0.06
            sheen = fbm_tileable(u * 0.5, v * 2.0, 8, 4, 701)
            h_val = 0.5 + weft + (sheen - 0.5) * 0.35
            heights[y][x] = h_val
            r = 148 + sheen * 56 + weft * 24
            g = 18 + sheen * 22
            b = 24 + sheen * 20
            apx[x, y] = (clamp(r), clamp(g), clamp(b))
            rpx[x, y] = clamp(72 + (1.0 - sheen) * 65)
    save_maps("red-silk", albedo, height_to_normal(heights, 1.8), rough)


def gen_natural_wood() -> None:
    albedo = Image.new("RGB", (SIZE, SIZE))
    rough = Image.new("L", (SIZE, SIZE))
    heights = [[0.0] * SIZE for _ in range(SIZE)]
    apx, rpx = albedo.load(), rough.load()
    for y in range(SIZE):
        v = y / SIZE
        for x in range(SIZE):
            u = x / SIZE
            warp = fbm_tileable(u, v, 6, 4, 809) * 0.45
            rings = math.sin((u * 10.0 + warp * 5.5) * math.pi * 2.0) * 0.5 + 0.5
            fine = fbm_tileable(u * 4.0, v * 0.5, 16, 3, 823)
            grain = rings * 0.65 + fine * 0.35
            heights[y][x] = grain
            # Warm Vietnamese agarwood / rosewood
            r = 58 + grain * 64
            g = 28 + grain * 34
            b = 18 + grain * 20
            apx[x, y] = (clamp(r), clamp(g), clamp(b))
            rpx[x, y] = clamp(120 + (1.0 - grain) * 75)
    save_maps("natural-wood", albedo, height_to_normal(heights, 2.5), rough)


def main() -> None:
    MAT_DIR.mkdir(parents=True, exist_ok=True)
    gen_lacquer_red()
    gen_woven_bamboo()
    gen_antique_bronze()
    gen_imperial_gold()
    gen_do_paper()
    gen_red_silk()
    gen_natural_wood()
    print("All 7 Vietnamese Heritage PBR Material map sets generated successfully.")


if __name__ == "__main__":
    main()
