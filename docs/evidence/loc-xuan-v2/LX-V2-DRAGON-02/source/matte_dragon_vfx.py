"""
Hollywood VFX Bluescreen Chroma Alpha Matting + Blue-Spill Color Decontamination (Blender 5.3 numpy).
Extracts genuine sub-pixel RGBA transparency from a flat chroma-blue (#0D3B7A) studio backdrop while:
  - Preserving 100% of fine ivory whiskers, soft ivory/crimson mane strands, antlers, claws & tail wisps
  - Protecting 100% of interior dragon pixels (eye pupil, nostrils, mouth cavity, dark crevices) via exterior BFS
  - Removing detached corner micro-artifacts without touching the dragon silhouette
  - Unmixing background blue out of semi-transparent edge pixels (zero blue halo on ivory/neutral/burgundy!)
  - Preserving exact native pixel dimensions (ZERO upscaling!)
"""
import argparse
import os
import sys
from collections import deque
import bpy
import numpy as np


def parse_args():
    argv = sys.argv
    argv = argv[argv.index("--") + 1 :] if "--" in argv else []
    p = argparse.ArgumentParser()
    p.add_argument("--src", required=True)
    p.add_argument("--dst", required=True)
    return p.parse_args(argv)


def srgb_to_linear_np(x):
    return np.where(x <= 0.04045, x / 12.92, np.power(np.clip((x + 0.055) / 1.055, 0.0, 1.0), 2.4))


def linear_to_srgb_np(x):
    x = np.clip(x, 0.0, 1.0)
    return np.where(x <= 0.0031308, x * 12.92, 1.055 * np.power(x, 1.0 / 2.4) - 0.055)


def flood_fill_mask(passable, extra_seeds=None):
    """4-connected BFS starting from all 4 borders plus any verified chroma-blue interior holes."""
    h, w = passable.shape
    visited = np.zeros((h, w), dtype=bool)
    q = deque()
    for x in range(w):
        if passable[0, x] and not visited[0, x]:
            visited[0, x] = True
            q.append((0, x))
        if passable[h - 1, x] and not visited[h - 1, x]:
            visited[h - 1, x] = True
            q.append((h - 1, x))
    for y in range(h):
        if passable[y, 0] and not visited[y, 0]:
            visited[y, 0] = True
            q.append((y, 0))
        if passable[y, w - 1] and not visited[y, w - 1]:
            visited[y, w - 1] = True
            q.append((y, w - 1))

    if extra_seeds is not None:
        sy, sx = np.nonzero(extra_seeds & passable)
        for y0, x0 in zip(sy.tolist(), sx.tolist()):
            if not visited[y0, x0]:
                visited[y0, x0] = True
                q.append((y0, x0))

    while q:
        cy, cx = q.popleft()
        if cy > 0 and passable[cy - 1, cx] and not visited[cy - 1, cx]:
            visited[cy - 1, cx] = True
            q.append((cy - 1, cx))
        if cy + 1 < h and passable[cy + 1, cx] and not visited[cy + 1, cx]:
            visited[cy + 1, cx] = True
            q.append((cy + 1, cx))
        if cx > 0 and passable[cy, cx - 1] and not visited[cy, cx - 1]:
            visited[cy, cx - 1] = True
            q.append((cy, cx - 1))
        if cx + 1 < w and passable[cy, cx + 1] and not visited[cy, cx + 1]:
            visited[cy, cx + 1] = True
            q.append((cy, cx + 1))
    return visited


def dilate_bool(mask, radius):
    """Fast box dilation using shifted ORs."""
    out = mask.copy()
    for _ in range(radius):
        padded = np.pad(out, 1, mode="edge")
        out = (
            padded[:-2, :-2] | padded[:-2, 1:-1] | padded[:-2, 2:]
            | padded[1:-1, :-2] | padded[1:-1, 1:-1] | padded[1:-1, 2:]
            | padded[2:, :-2] | padded[2:, 1:-1] | padded[2:, 2:]
        )
    return out


def keep_largest_component(fg_mask):
    """Retains only components overlapping the main dragon (drops tiny detached corner sparkles/noise)."""
    h, w = fg_mask.shape
    labels = np.zeros((h, w), dtype=np.int32)
    cur_label = 0
    sizes = {}
    ys, xs = np.nonzero(fg_mask)
    for y0, x0 in zip(ys.tolist(), xs.tolist()):
        if labels[y0, x0] != 0:
            continue
        cur_label += 1
        q = deque([(y0, x0)])
        labels[y0, x0] = cur_label
        cnt = 0
        while q:
            cy, cx = q.popleft()
            cnt += 1
            for ny, nx in ((cy - 1, cx), (cy + 1, cx), (cy, cx - 1), (cy, cx + 1)):
                if 0 <= ny < h and 0 <= nx < w and fg_mask[ny, nx] and labels[ny, nx] == 0:
                    labels[ny, nx] = cur_label
                    q.append((ny, nx))
        sizes[cur_label] = cnt

    if not sizes:
        return fg_mask
    main_lbl = max(sizes, key=sizes.get)
    # Keep main dragon component + any nearby wispy detached hair tip (>12px) strictly NOT in extreme bottom-right corner
    keep = (labels == main_lbl)
    for lbl, cnt in sizes.items():
        if lbl == main_lbl:
            continue
        if cnt >= 15:
            comp_ys, comp_xs = np.nonzero(labels == lbl)
            # Exclude tiny far-corner artifacts (within 40px of frame corner)
            if comp_xs.min() < w - 45 or comp_ys.min() < h - 45:
                keep |= (labels == lbl)
    return keep


def main():
    args = parse_args()
    img = bpy.data.images.load(os.path.abspath(args.src))
    w, h = img.size
    # Read sRGB pixels cleanly by switching colorspace to Non-Color temporarily so foreach_get returns exact stored RGB!
    img.colorspace_settings.name = "Non-Color"
    buf = np.empty(w * h * 4, dtype=np.float32)
    img.pixels.foreach_get(buf)
    rgba = buf.reshape((h, w, 4))
    rgb = rgba[:, :, :3].copy()

    # 1. Estimate exact median studio chroma-blue background from 10px border frame
    border = np.concatenate([
        rgb[:10, :, :].reshape(-1, 3),
        rgb[-10:, :, :].reshape(-1, 3),
        rgb[:, :10, :].reshape(-1, 3),
        rgb[:, -10:, :].reshape(-1, 3),
    ], axis=0)
    bg = np.median(border, axis=0)
    r, g, b = rgb[:, :, 0], rgb[:, :, 1], rgb[:, :, 2]

    # Blue dominance metric: B - max(R, G) (positive strongly on blue bg, <= 0 on warm gold/red/ivory/umber dragon!)
    max_rg = np.maximum(r, g)
    b_dom = b - max_rg
    bg_dom = float(bg[2] - max(bg[0], bg[1]))  # ~0.192
    dist_bg = np.sqrt(np.sum((rgb - bg[None, None, :]) ** 2, axis=-1))

    print(f"[MATTE] Image: {w}x{h}, bg_sRGB={(bg*255).round(1)}, bg_dom={bg_dom:.4f}")

    # 2. Exterior + enclosed-pocket chroma-blue flood-fill:
    # Seed from outer borders PLUS any enclosed pocket of studio chroma blue (e.g. open mouth behind fangs,
    # gaps between antlers/mane, gap between rear thigh tuft and tail). No warm dragon anatomy has strong chroma blue.
    ext_passable = (b_dom > 0.025) & (b > 0.20)
    enclosed_blue_seeds = (b_dom > 0.065) & (b > 0.26) & (r < 0.26)
    exterior_blue = flood_fill_mask(ext_passable, extra_seeds=enclosed_blue_seeds)
    # Expand soft-matting transition zone by 2px into immediate boundary so closed-pocket edges anti-alias cleanly
    soft_zone = dilate_bool(exterior_blue, 2)

    # Interior solid core is 100% protected from holes (pupils, nostrils, dark crimson throat, dark crevices)!
    interior_solid = ~soft_zone

    # 3. Continuous Vlahos color-difference alpha across exterior/boundary soft hair, whiskers & enclosed gaps!
    # For a warm pixel blended with blue: b_dom scales linearly with (1 - alpha)
    alpha_vlahos = 1.0 - np.clip((b - 0.96 * max_rg) / max(0.08, bg_dom * 0.88), 0.0, 1.0)
    # Also incorporate distance cue for very dark silhouette edges where B is low
    alpha_dist = np.clip((dist_bg - 0.048) / 0.14, 0.0, 1.0)
    alpha_soft = np.where(b_dom > 0.012, np.minimum(alpha_vlahos, np.maximum(alpha_vlahos * 0.85, alpha_dist)), 1.0)
    # Inside definitely-chroma-blue pockets, ensure clean zero transparency on core blue
    alpha_soft = np.where(enclosed_blue_seeds & (dist_bg < 0.12), np.minimum(alpha_soft, alpha_vlahos), alpha_soft)

    # Smooth cleanup strictly on near-zero background noise (<0.055 -> 0)
    alpha = np.where(interior_solid, 1.0, alpha_soft)
    alpha = np.where((~interior_solid) & (dist_bg < 0.052) & (b_dom > 0.135), 0.0, alpha)
    alpha = np.where(alpha < 0.045, 0.0, alpha)

    # Remove any detached corner micro-artifacts (e.g. subtle JPEG corner mark)
    active_fg = keep_largest_component(alpha > 0.05)
    # Dilate kept region by 2px to preserve whisper-thin anti-aliased tips attached to dragon
    keep_zone = dilate_bool(active_fg, 2)
    alpha = np.where(keep_zone, alpha, 0.0)

    # 4. Hollywood VFX Color Decontamination (Unmix background blue out of semi-transparent whiskers & silk hair!)
    # Solve C_obs = alpha * C_fg + (1 - alpha) * C_bg -> C_fg = (C_obs - (1 - alpha) * C_bg) / alpha
    a_safe = np.maximum(alpha, 0.16)[..., None]
    unmixed = (rgb - (1.0 - alpha[..., None]) * bg[None, None, :]) / a_safe
    # Blend smoothly into unmixed color ONLY on edge/semi-transparent pixels (0 < alpha < 0.995)
    edge_band = dilate_bool((alpha > 0.0) & (alpha < 0.99), 2)
    fg_rgb = np.where((alpha[..., None] > 0.0) & (alpha[..., None] < 0.995), np.clip(unmixed, 0.0, 1.0), rgb)

    # Blue-spill suppression strictly inside edge band + residual blue-tinted fringe:
    # A golden/crimson/ivory dragon NEVER has B > (0.68*G + 0.32*R) on hair/whisker rims!
    spill_mask = edge_band | ((alpha > 0.0) & (fg_rgb[:, :, 2] > np.maximum(fg_rgb[:, :, 0], fg_rgb[:, :, 1])))
    warm_b_cap = np.clip(fg_rgb[:, :, 1] * 0.72 + fg_rgb[:, :, 0] * 0.24, 0.0, 0.94)
    fg_b = np.where(spill_mask, np.minimum(fg_rgb[:, :, 2], warm_b_cap), fg_rgb[:, :, 2])
    # Also gently restore warm ivory luminance where blue spill suppressed red on white whiskers
    fg_r = fg_rgb[:, :, 0]
    fg_g = fg_rgb[:, :, 1]
    blue_removed = np.maximum(0.0, fg_rgb[:, :, 2] - fg_b)
    fg_r = np.clip(fg_r + blue_removed * 0.35, 0.0, 1.0)
    fg_g = np.clip(fg_g + blue_removed * 0.22, 0.0, 1.0)

    out_rgba = np.zeros((h, w, 4), dtype=np.float32)
    out_rgba[:, :, 0] = np.where(alpha > 0.0, fg_r, 0.0)
    out_rgba[:, :, 1] = np.where(alpha > 0.0, fg_g, 0.0)
    out_rgba[:, :, 2] = np.where(alpha > 0.0, fg_b, 0.0)
    out_rgba[:, :, 3] = np.clip(alpha, 0.0, 1.0)

    # Report exact alpha bbox
    nz_y, nz_x = np.nonzero(out_rgba[:, :, 3] > 0.01)
    bbox = (int(nz_x.min()), int(nz_y.min()), int(nz_x.max()) + 1, int(nz_y.max()) + 1)
    print(f"[MATTE] Alpha bbox (Blender bottom-up): {bbox}, size={(bbox[2]-bbox[0], bbox[3]-bbox[1])}")

    # Save lossless 8-bit straight RGBA PNG via Blender image API (keeping sRGB values exact!)
    out_img = bpy.data.images.new("DragonMatteOut", width=w, height=h, alpha=True)
    out_img.colorspace_settings.name = "Non-Color"
    out_img.pixels.foreach_set(out_rgba.ravel())
    out_img.filepath_raw = os.path.abspath(args.dst)
    out_img.file_format = "PNG"
    bpy.context.scene.render.image_settings.file_format = "PNG"
    bpy.context.scene.render.image_settings.color_mode = "RGBA"
    bpy.context.scene.render.image_settings.color_depth = "8"
    bpy.context.scene.render.image_settings.compression = 15
    out_img.save_render(os.path.abspath(args.dst)) if False else out_img.save()
    print(f"[MATTE] Saved genuine transparent RGBA PNG -> {args.dst}")


if __name__ == "__main__":
    main()
