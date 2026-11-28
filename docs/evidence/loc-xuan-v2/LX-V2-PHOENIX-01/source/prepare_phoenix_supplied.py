"""
LX-V2-HANDOFF-02 — Supplied Phoenix Asset Preparer (Native-Resolution Pilot, ZERO Upscaling).
Processes genuine-alpha RGBA PNG extracted from supplied production-sources/phoenix/*.png:
  - Crops real alpha bounds + adds clean transparent padding (never upscales!)
  - Exports lossless master WebP, native-size hero WebP (never > native!), mobile WebP (<= 640px)
  - Generates 3-ground alpha-review.webp (Burgundy, Neutral, Ivory) AND 200% nearest-neighbor edge audit!
"""
import argparse
import hashlib
import json
from pathlib import Path
from PIL import Image, ImageDraw


def sha256_file(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as f:
        for chunk in iter(lambda: f.read(65536), b""):
            h.update(chunk)
    return h.hexdigest()


def resize_down_only(im: Image.Image, max_edge: int) -> Image.Image:
    w, h = im.size
    if max(w, h) <= max_edge:
        return im.copy()
    scale = max_edge / max(w, h)
    return im.resize((max(1, round(w * scale)), max(1, round(h * scale))), Image.Resampling.LANCZOS)


def make_alpha_review(im: Image.Image) -> Image.Image:
    bgs = [("BURGUNDY #350507", (53, 5, 7)), ("NEUTRAL #2A2A2A", (42, 42, 42)), ("IVORY #FFF1D6", (255, 241, 214))]
    pw, ph, lh = 520, 420, 36
    out = Image.new("RGB", (pw * 3, ph + lh), (18, 18, 18))
    draw = ImageDraw.Draw(out)
    scaled = resize_down_only(im, 460)
    for i, (label, color) in enumerate(bgs):
        panel = Image.new("RGBA", (pw, ph), (*color, 255))
        panel.alpha_composite(scaled, ((pw - scaled.width) // 2, (ph - scaled.height) // 2))
        out.paste(panel.convert("RGB"), (i * pw, 0))
        draw.text((i * pw + 16, ph + 10), label, fill=(240, 240, 240))
    return out


def make_200_audit(im: Image.Image) -> Image.Image:
    """200% nearest-neighbor magnification on Head/Crest, Wing Primaries, and Jade Tail across Burgundy & Ivory."""
    w, h = im.size
    crops = [
        ("HEAD & CREST 200%", (int(w * 0.20), int(h * 0.04), int(w * 0.48), int(h * 0.44))),
        ("WING PRIMARIES 200%", (int(w * 0.02), int(h * 0.35), int(w * 0.34), int(h * 0.85))),
        ("TAIL & JADE EYES 200%", (int(w * 0.62), int(h * 0.38), int(w * 0.98), int(h * 0.95))),
    ]
    cw, ch = 440, 340
    out = Image.new("RGB", (cw * 3, ch * 2 + 30), (16, 16, 16))
    draw = ImageDraw.Draw(out)
    for i, (label, box) in enumerate(crops):
        sub = im.crop(box)
        z2 = sub.resize((sub.width * 2, sub.height * 2), Image.Resampling.NEAREST)
        for row, bg in enumerate([(53, 5, 7, 255), (255, 241, 214, 255)]):
            tile = Image.new("RGBA", (cw, ch), bg)
            ox = (cw - z2.width) // 2
            oy = (ch - z2.height) // 2
            tile.alpha_composite(z2, (ox, oy))
            out.paste(tile.convert("RGB"), (i * cw, 30 + row * ch))
        draw.text((i * cw + 12, 8), label, fill=(245, 224, 165))
    return out


def main():
    p = argparse.ArgumentParser()
    p.add_argument("--source", required=True)
    p.add_argument("--origin-source", required=True)
    p.add_argument("--out", required=True)
    p.add_argument("--pad", type=int, default=24)
    p.add_argument("--mobile-max", type=int, default=640)
    args = p.parse_args()

    src = Path(args.source)
    origin_src = Path(args.origin_source)
    out_dir = Path(args.out)
    out_dir.mkdir(parents=True, exist_ok=True)

    im = Image.open(src).convert("RGBA")
    alpha = im.getchannel("A")
    amin, amax = alpha.getextrema()
    if amin == 255 or amax == 0:
        raise SystemExit(f"FAIL: invalid alpha range ({amin}, {amax})")
    bbox = alpha.getbbox()
    if not bbox:
        raise SystemExit("FAIL: empty alpha")

    bw, bh = bbox[2] - bbox[0], bbox[3] - bbox[1]
    cropped = im.crop(bbox)
    padded = Image.new("RGBA", (bw + args.pad * 2, bh + args.pad * 2), (0, 0, 0, 0))
    padded.paste(cropped, (args.pad, args.pad))

    # Strict ZERO upscaling: hero stays at exact native padded resolution; mobile only downscales if needed
    hero_img = padded.copy()
    mobile_img = resize_down_only(padded, args.mobile_max)

    variants = [
        ("phoenix-master.webp", padded, dict(lossless=True, quality=100, method=6)),
        ("phoenix-hero.webp", hero_img, dict(lossless=False, quality=94, alpha_quality=100, method=6)),
        ("phoenix-mobile.webp", mobile_img, dict(lossless=False, quality=90, alpha_quality=100, method=6)),
    ]
    outputs = []
    for name, img, kw in variants:
        dest = out_dir / name
        img.save(dest, "WEBP", **kw)
        outputs.append({"file": name, "size": list(img.size), "bytes": dest.stat().st_size, "sha256": sha256_file(dest)})

    review = make_alpha_review(padded)
    rpath = out_dir / "alpha-review.webp"
    review.save(rpath, "WEBP", quality=92, method=6)
    outputs.append({"file": "alpha-review.webp", "size": list(review.size), "bytes": rpath.stat().st_size, "sha256": sha256_file(rpath)})

    audit200 = make_200_audit(padded)
    a200path = out_dir / "alpha-200-audit.webp"
    audit200.save(a200path, "WEBP", quality=92, method=6)
    outputs.append({"file": "alpha-200-audit.webp", "size": list(audit200.size), "bytes": a200path.stat().st_size, "sha256": sha256_file(a200path)})

    manifest = {
        "provenance": "Supplied ChatGPT native crop (ART-SOURCE-GATE-254 / HANDOFF-02 native-crop visual trial exception, ZERO upscaling)",
        "originSourcePath": str(origin_src).replace("\\", "/"),
        "originSourceSha256": sha256_file(origin_src),
        "mattedSource": src.name,
        "mattedSourceSha256": sha256_file(src),
        "sourceSize": list(im.size),
        "sourceAlphaBounds": list(bbox),
        "nativeSubjectSize": [bw, bh],
        "upscaled": False,
        "outputs": outputs,
    }
    (out_dir / "manifest.json").write_text(json.dumps(manifest, indent=2), encoding="utf-8")
    print(json.dumps(manifest, indent=2))


if __name__ == "__main__":
    main()
