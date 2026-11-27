"""Prepare a supplied, already high-quality dragon illustration; never invent anatomy.
Requires Pillow already installed. Writes only to a new output directory.
"""
import argparse
import hashlib
import json
from pathlib import Path
from PIL import Image, ImageOps, ImageDraw


def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('--source', required=True, type=Path)
    p.add_argument('--out', required=True, type=Path)
    p.add_argument('--min-long-edge', type=int, default=1200)
    args = p.parse_args()
    if args.out.exists():
        p.error('--out must be a new directory; refusing overwrite')
    if args.min_long_edge < 1:
        p.error('invalid minimum resolution')
    with Image.open(args.source) as src:
        if getattr(src, 'n_frames', 1) != 1:
            p.error('supply one static master, not an animated image')
        im = ImageOps.exif_transpose(src).convert('RGBA')
    a = im.getchannel('A')
    lo, hi = a.getextrema()
    if lo != 0 or hi < 250:
        p.error('real transparent background and opaque subject required; no RGB or fake checkerboard')
    bbox = a.getbbox()
    if bbox is None or max(bbox[2]-bbox[0], bbox[3]-bbox[1]) < args.min_long_edge:
        p.error('native subject too small; provide larger original, do not upscale')
    if bbox[0] <= 1 or bbox[1] <= 1 or bbox[2] >= im.width-1 or bbox[3] >= im.height-1:
        p.error('subject touches source edge; inspect clipping and provide padded original')
    art = im.crop(bbox)
    # Add safe transparent margins without resizing or changing the source art.
    pad = max(12, round(max(art.size)*0.035))
    master = Image.new('RGBA', (art.width+2*pad, art.height+2*pad))
    master.paste(art, (pad, pad))
    args.out.mkdir(parents=True, exist_ok=False)
    out = args.out
    files = []
    for label, limit in [('master', None), ('hero', 1200), ('mobile', 720)]:
        img = master.copy()
        if limit:
            img.thumbnail((limit, limit), Image.Resampling.LANCZOS)
        path = out / f'dragon-{label}.webp'
        img.save(path, 'WEBP', lossless=True, method=6)
        files.append({'file': path.name, 'size': list(img.size), 'bytes': path.stat().st_size, 'sha256': sha(path)})
    proof = Image.new('RGB', (1440, 540), '#191919')
    draw = ImageDraw.Draw(proof)
    for i, (name, color) in enumerate([('BURGUNDY', '#350507'), ('NEUTRAL', '#303030'), ('IVORY', '#FFF1D6')]):
        panel = Image.new('RGBA', (480, 500), color)
        preview = master.copy()
        preview.thumbnail((450, 460), Image.Resampling.LANCZOS)
        panel.alpha_composite(preview, ((480-preview.width)//2, (500-preview.height)//2))
        proof.paste(panel.convert('RGB'), (i*480, 0))
        draw.text((i*480+16, 510), name, fill='white')
    proof.save(out/'alpha-review.webp', 'WEBP', quality=92, method=6)
    path = out/'alpha-review.webp'
    files.append({'file': path.name, 'bytes': path.stat().st_size, 'sha256': sha(path)})
    meta = {'source': args.source.name, 'sourceSha256': sha(args.source), 'sourceSize': list(im.size), 'sourceAlphaBounds': list(bbox), 'outputs': files, 'visualApproval': 'NOT_REVIEWED', 'note': 'No anatomy, alpha matting or rig created. Inspect edges and silhouette manually.'}
    (out/'manifest.json').write_text(json.dumps(meta, indent=2), encoding='utf-8')
    print(json.dumps(meta, indent=2))


if __name__ == '__main__':
    main()
