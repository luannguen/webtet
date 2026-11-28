"""
LX-V2-HANDOFF-02 — White-Matte Analytical Porter-Duff VFX Alpha Extractor (Blender 5.3 numpy).
Works on ChatGPT-supplied RGB white-background production sources (Phoenix & Swallow)
WITHOUT hard white keying, WITHOUT upscaling, and WITHOUT destroying ivory feathers or white swallow bellies.
Supports batch mode (--job subject:src:dst ...) in a single Blender launch.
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
    p.add_argument("--job", action="append", required=True, help="subject|src|dst")
    return p.parse_args(argv)


def flood_fill_mask(passable: np.ndarray, extra_seeds: np.ndarray | None = None) -> np.ndarray:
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


def dilate_bool(mask: np.ndarray, radius: int) -> np.ndarray:
    out = mask.copy()
    for _ in range(radius):
        p = np.pad(out, 1, mode="edge")
        out = (
            p[:-2, :-2] | p[:-2, 1:-1] | p[:-2, 2:]
            | p[1:-1, :-2] | p[1:-1, 1:-1] | p[1:-1, 2:]
            | p[2:, :-2] | p[2:, 1:-1] | p[2:, 2:]
        )
    return out


def keep_main_animal(fg_mask: np.ndarray, max_gap_px: int = 8) -> tuple[np.ndarray, int]:
    """Keeps the single largest connected component (plus tiny nearby feather tips within max_gap_px)."""
    h, w = fg_mask.shape
    labels = np.zeros((h, w), dtype=np.int32)
    cur = 0
    sizes: dict[int, int] = {}
    ys, xs = np.nonzero(fg_mask)
    for y0, x0 in zip(ys.tolist(), xs.tolist()):
        if labels[y0, x0] != 0:
            continue
        cur += 1
        q = deque([(y0, x0)])
        labels[y0, x0] = cur
        cnt = 0
        while q:
            cy, cx = q.popleft()
            cnt += 1
            for ny, nx in ((cy - 1, cx), (cy + 1, cx), (cy, cx - 1), (cy, cx + 1)):
                if 0 <= ny < h and 0 <= nx < w and fg_mask[ny, nx] and labels[ny, nx] == 0:
                    labels[ny, nx] = cur
                    q.append((ny, nx))
        sizes[cur] = cnt

    if not sizes:
        return fg_mask, 0
    main_lbl = max(sizes, key=sizes.get)
    main_mask = labels == main_lbl
    near_main = dilate_bool(main_mask, max_gap_px)
    keep = main_mask.copy()
    dropped = 0
    for lbl, cnt in sizes.items():
        if lbl == main_lbl:
            continue
        comp = labels == lbl
        if cnt < 450 and np.any(comp & near_main):
            keep |= comp
        else:
            dropped += 1
    return keep, dropped


def filter_small_holes(seed_mask: np.ndarray, min_area: int) -> np.ndarray:
    h, w = seed_mask.shape
    labels = np.zeros((h, w), dtype=np.int32)
    out = np.zeros((h, w), dtype=bool)
    cur = 0
    ys, xs = np.nonzero(seed_mask)
    for y0, x0 in zip(ys.tolist(), xs.tolist()):
        if labels[y0, x0] != 0:
            continue
        cur += 1
        q = deque([(y0, x0)])
        labels[y0, x0] = cur
        pts = []
        while q:
            cy, cx = q.popleft()
            pts.append((cy, cx))
            for ny, nx in ((cy - 1, cx), (cy + 1, cx), (cy, cx - 1), (cy, cx + 1)):
                if 0 <= ny < h and 0 <= nx < w and seed_mask[ny, nx] and labels[ny, nx] == 0:
                    labels[ny, nx] = cur
                    q.append((ny, nx))
        if len(pts) >= min_area:
            for py, px in pts:
                out[py, px] = True
    return out


def extend_foreground_rgb(rgb: np.ndarray, solid_mask: np.ndarray, passes: int = 6) -> np.ndarray:
    """Propagates opaque interior RGB outward into the 2px boundary band for halo-free Porter-Duff unmixing."""
    known = solid_mask.copy()
    ext = rgb.copy()
    for _ in range(passes):
        unknown = ~known
        if not np.any(unknown):
            break
        k_f = known.astype(np.float32)
        pk = np.pad(k_f, 1, mode="constant", constant_values=0.0)
        pe = np.pad(ext * k_f[..., None], ((1, 1), (1, 1), (0, 0)), mode="constant", constant_values=0.0)

        w_sum = (
            pk[:-2, :-2] + pk[:-2, 1:-1] + pk[:-2, 2:]
            + pk[1:-1, :-2] + pk[1:-1, 2:]
            + pk[2:, :-2] + pk[2:, 1:-1] + pk[2:, 2:]
        )
        c_sum = (
            pe[:-2, :-2] + pe[:-2, 1:-1] + pe[:-2, 2:]
            + pe[1:-1, :-2] + pe[1:-1, 2:]
            + pe[2:, :-2] + pe[2:, 1:-1] + pe[2:, 2:]
        )
        fill = unknown & (w_sum > 0.5)
        ext[fill] = c_sum[fill] / w_sum[fill, None]
        known[fill] = True
    return ext


def process_one(subject: str, src_path: str, dst_path: str):
    img = bpy.data.images.load(os.path.abspath(src_path))
    w, h = img.size
    img.colorspace_settings.name = "Non-Color"
    buf = np.empty(w * h * 4, dtype=np.float32)
    img.pixels.foreach_get(buf)
    rgba = buf.reshape((h, w, 4))
    rgb = rgba[:, :, :3].copy()

    corners = np.concatenate([
        rgb[:4, :4].reshape(-1, 3),
        rgb[:4, -4:].reshape(-1, 3),
        rgb[-4:, :4].reshape(-1, 3),
        rgb[-4:, -4:].reshape(-1, 3),
    ], axis=0)
    bg = np.clip(np.percentile(corners, 90, axis=0), 0.985, 1.0).astype(np.float32)

    min_c = rgb.min(axis=-1)
    max_c = rgb.max(axis=-1)
    sat = max_c - min_c
    dist_bg = np.sqrt(np.sum((bg[None, None, :] - rgb) ** 2, axis=-1))

    if subject == "phoenix":
        # Protect warm ivory-gold feather highlights (always carry warm R-B or G-B bias)
        warm_ivory = (rgb[:, :, 0] - rgb[:, :, 2] > 0.032) | (rgb[:, :, 1] - rgb[:, :, 2] > 0.024)
        ext_passable = (~warm_ivory) & (min_c > 0.928) & (sat < 0.050)
        # Clear pure neutral white interior pockets between primaries, talons, and flowing tail plumes
        raw_holes = (~warm_ivory) & (min_c > 0.942) & (sat < 0.034) & (dist_bg < 0.080)
        hole_seeds = filter_small_holes(raw_holes, min_area=2)
        bg_core = flood_fill_mask(ext_passable, extra_seeds=hole_seeds)
        edge_radius = 2
    else:
        # Swallow has a genuine ivory-white belly -> strictly exterior flood-fill ONLY (zero interior holes punched!)
        ext_passable = (min_c > 0.966) & (sat < 0.026) & (dist_bg < 0.050)
        bg_core = flood_fill_mask(ext_passable, extra_seeds=None)
        edge_radius = 2

    soft_band = dilate_bool(bg_core, edge_radius) & (~bg_core)
    fg_touch = dilate_bool(~bg_core, 1) & bg_core
    transition = soft_band | fg_touch
    interior_solid = (~bg_core) & (~soft_band)

    f_ext = extend_foreground_rgb(rgb, interior_solid, passes=6)
    diff_fb = bg[None, None, :] - f_ext
    diff_cb = bg[None, None, :] - rgb
    denom = np.sum(diff_fb * diff_fb, axis=-1)
    proj = np.sum(diff_cb * diff_fb, axis=-1) / np.maximum(0.008, denom)
    alpha_dist = np.clip((dist_bg - 0.015) / 0.11, 0.0, 1.0)
    alpha_trans = np.where(denom > 0.04, np.clip(proj, 0.0, 1.0), alpha_dist)

    alpha = np.where(interior_solid, 1.0, np.where(transition, alpha_trans, 0.0))
    alpha = np.where(bg_core & (dist_bg < 0.034), 0.0, alpha)
    alpha = np.where(alpha < 0.045, 0.0, alpha)

    keep_fg, dropped = keep_main_animal(alpha > 0.08, max_gap_px=3 if subject == "phoenix" else 8)
    keep_zone = dilate_bool(keep_fg, 2)
    alpha = np.where(keep_zone, alpha, 0.0)

    a_clamped = np.maximum(alpha, 0.16)[..., None]
    unmixed = np.clip((rgb - (1.0 - alpha[..., None]) * bg[None, None, :]) / a_clamped, 0.0, 1.0)
    blend_w = np.clip((alpha - 0.38) / 0.52, 0.0, 1.0)[..., None]
    clean_edge_rgb = f_ext * (1.0 - blend_w) + unmixed * blend_w

    fg_rgb = np.where(interior_solid[..., None], rgb, clean_edge_rgb)
    fg_rgb = np.where(alpha[..., None] > 0.0, fg_rgb, 0.0)

    out_rgba = np.zeros((h, w, 4), dtype=np.float32)
    out_rgba[:, :, :3] = np.clip(fg_rgb, 0.0, 1.0)
    out_rgba[:, :, 3] = np.clip(alpha, 0.0, 1.0)

    os.makedirs(os.path.dirname(os.path.abspath(dst_path)), exist_ok=True)
    out_img = bpy.data.images.new(f"Matte_{os.path.basename(dst_path)}", width=w, height=h, alpha=True)
    out_img.colorspace_settings.name = "Non-Color"
    out_img.pixels.foreach_set(out_rgba.ravel())
    out_img.filepath_raw = os.path.abspath(dst_path)
    out_img.file_format = "PNG"
    bpy.context.scene.render.image_settings.file_format = "PNG"
    bpy.context.scene.render.image_settings.color_mode = "RGBA"
    bpy.context.scene.render.image_settings.color_depth = "8"
    bpy.context.scene.render.image_settings.compression = 15
    out_img.save()

    nz_y, nz_x = np.nonzero(out_rgba[:, :, 3] > 0.03)
    bw = int(nz_x.max() - nz_x.min() + 1)
    bh = int(nz_y.max() - nz_y.min() + 1)
    print(f"[WHITE-MATTE:{subject}] {os.path.basename(src_path)} ({w}x{h}) -> subject={bw}x{bh} dropped={dropped} saved={dst_path}")
    bpy.data.images.remove(out_img)
    bpy.data.images.remove(img)


def main():
    args = parse_args()
    for spec in args.job:
        subject, src, dst = spec.split("|", 2)
        process_one(subject, src, dst)


if __name__ == "__main__":
    main()
