"""
Reproducible Source Integrity, Alpha, SVG, Nib-Anchor, Tile-Seam, Font & Prior-Library Audit
for LX-V2-LETTER-INTAKE-01 (v2.5.8). Read-only against all source assets (never modifies sources!).
"""
import os, re, json, hashlib, subprocess
import xml.etree.ElementTree as ET
from PIL import Image, ImageDraw

WT = r'f:\code duan\webtet-letter-258'
DOCS_ART = os.path.join(WT, 'docs', 'art-references', 'loc-xuan-v2')
PROD = os.path.join(DOCS_ART, 'production-sources')
L257 = os.path.join(PROD, 'letter-257')
L258 = os.path.join(PROD, 'letter-ui-258')
SUP256 = os.path.join(PROD, 'supplement-256')
FONTS_DIR = os.path.join(WT, 'asset', 'fonts', 'letter')
EV = os.path.join(WT, 'docs', 'evidence', 'loc-xuan-v2', 'LX-V2-LETTER-INTAKE-01')
os.makedirs(EV, exist_ok=True)


def sha256_file(path):
    return hashlib.sha256(open(path, 'rb').read()).hexdigest()


def git_blob_sha1(path):
    b = open(path, 'rb').read()
    return hashlib.sha1(f'blob {len(b)}\0'.encode('ascii') + b).hexdigest()


def list_rel_files(base):
    out = []
    for root, _, files in os.walk(base):
        for f in files:
            out.append(os.path.relpath(os.path.join(root, f), base).replace('\\', '/'))
    return sorted(out)


def audit_raster_alpha(path):
    im = Image.open(path)
    im.load()
    w, h = im.size
    mode = im.mode
    info = {'width': w, 'height': h, 'mode': mode, 'format': im.format}
    if 'A' not in im.getbands():
        info['alpha_extrema'] = None
        return info, im
    a = im.getchannel('A')
    amin, amax = a.getextrema()
    hist = a.histogram()
    total = w * h
    px = a.load()
    left_touch = sum(1 for y in range(h) if px[0, y] > 15)
    right_touch = sum(1 for y in range(h) if px[w - 1, y] > 15)
    top_touch = sum(1 for x in range(w) if px[x, 0] > 15)
    bot_touch = sum(1 for x in range(w) if px[x, h - 1] > 15)
    low_res_cnt = sum(hist[1:16])
    info.update({
        'alpha_extrema': [amin, amax],
        'zero_pct': round(hist[0] / total * 100.0, 2),
        'low_res_1_15_px': low_res_cnt,
        'low_res_1_15_pct': round(low_res_cnt / total * 100.0, 2),
        'semi_1_249_pct': round(sum(hist[1:250]) / total * 100.0, 2),
        'opaque_250_255_pct': round(sum(hist[250:256]) / total * 100.0, 2),
        'edge_touch_a_gt15': {'L': left_touch, 'R': right_touch, 'T': top_touch, 'B': bot_touch},
        'bbox_a_gt0': list(a.getbbox() or []),
        'bbox_a_gt15': list(a.point(lambda v: 255 if v > 15 else 0).getbbox() or []),
    })
    return info, im


def audit_svg(path):
    raw = open(path, 'r', encoding='utf-8').read()
    root = ET.fromstring(raw)
    tag = root.tag.split('}')[-1]
    assert tag == 'svg', f'Root tag is {tag}'
    unsafe = []
    ids = []
    elem_count = 0
    for el in root.iter():
        elem_count += 1
        t = el.tag.split('}')[-1].lower()
        if t in ('script', 'foreignobject', 'iframe', 'object', 'embed'):
            unsafe.append(f'tag:{t}')
        for k, v in el.attrib.items():
            kl = k.split('}')[-1].lower()
            if kl.startswith('on'):
                unsafe.append(f'attr:{kl}')
            if 'http://' in v.lower() or 'https://' in v.lower():
                if not (kl == 'xmlns' or v.startswith('http://www.w3.org/')):
                    unsafe.append(f'ext_url:{kl}={v}')
            if kl == 'id':
                ids.append(v)
    return {
        'valid_xml': True,
        'viewBox': root.attrib.get('viewBox'),
        'element_count': elem_count,
        'ids': ids,
        'unsafe_findings': unsafe,
        'editable_vector': elem_count > 1 and len(unsafe) == 0,
    }


audit = {
    'letter_257': {'files': [], 'svgs': {}, 'pen_nib': {}, 'paper_tile_seams': {}},
    'letter_ui_258': {'files': [], 'svgs': {}, 'path_resolution': [], 'js_syntax_ok': False},
    'fonts': {},
    'prior_integrity': {},
    'evidence_sheets': [],
}

# --- 1. Verify letter-257 (exact 17 files: 15 manifest assets + manifest.json + README.md) ---
actual_257 = list_rel_files(L257)
m257 = json.load(open(os.path.join(L257, 'manifest.json'), 'r', encoding='utf-8'))
exp_257 = sorted([r['path'] for r in m257['files']] + ['manifest.json', 'README.md'])
assert actual_257 == exp_257, f'letter-257 file list mismatch: {actual_257} vs {exp_257}'
assert not any(f.lower().endswith(('.ttf', '.otf', '.woff', '.woff2', '.zip')) for f in actual_257)
audit['letter_257']['total_files'] = len(actual_257)
audit['letter_257']['manifest_assets'] = len(m257['files'])

for rec in m257['files']:
    fp = os.path.join(L257, rec['path'])
    raw = open(fp, 'rb').read()
    sha = hashlib.sha256(raw).hexdigest()
    assert len(raw) == rec['bytes'], f"Bytes mismatch {rec['path']}"
    assert sha == rec['sha256'], f"SHA mismatch {rec['path']}"
    entry = {'path': rec['path'], 'role': rec.get('role'), 'bytes': len(raw), 'sha256': sha}
    if rec['path'].endswith('.png'):
        rinfo, im = audit_raster_alpha(fp)
        assert rinfo['width'] == rec['width'] and rinfo['height'] == rec['height']
        assert rinfo['mode'] == rec['mode']
        assert rinfo['alpha_extrema'] == rec['alpha_extrema']
        entry.update(rinfo)
    elif rec['path'].endswith('.svg'):
        sinfo = audit_svg(fp)
        assert sinfo['valid_xml'] and len(sinfo['unsafe_findings']) == 0
        entry['svg'] = sinfo
        audit['letter_257']['svgs'][rec['path']] = sinfo
    audit['letter_257']['files'].append(entry)

# Check duplicate IDs across envelope SVGs (important integration note for LETTER-IMPLEMENT-01!)
env_svg_ids = {}
for k in ('envelope/03-back.svg', 'envelope/04-front-pocket.svg', 'envelope/05-flap.svg'):
    for sid in audit['letter_257']['svgs'][k]['ids']:
        env_svg_ids.setdefault(sid, []).append(k)
audit['letter_257']['envelope_shared_svg_ids'] = {k: v for k, v in env_svg_ids.items() if len(v) > 1}
audit['letter_257']['envelope_flap_hinge_y9_present'] = 'M9 9H791' in open(os.path.join(L257, 'envelope/05-flap.svg'), encoding='utf-8').read()

# Exact pen nib audit on 01-fountain-pen-nib.png (553x93)
pen_im = Image.open(os.path.join(L257, 'pen/01-fountain-pen-nib.png')).convert('RGBA')
pa = pen_im.getchannel('A').load()
nib_stats = {'candidate_manifest_px': m257['pen_nib_anchor_candidate_px'], 'size': list(pen_im.size)}
for thresh in (1, 16, 64, 128, 200):
    xs = []
    for x in range(pen_im.width):
        ys = [y for y in range(pen_im.height) if pa[x, y] >= thresh]
        if ys:
            nib_stats[f'leftmost_a_ge_{thresh}'] = {'x': x, 'y_min': min(ys), 'y_max': max(ys), 'y_mid': round(sum(ys) / len(ys), 1)}
            break
nib_stats['alpha_at_candidate_8_78'] = pa[8, 78]
audit['letter_257']['pen_nib'] = nib_stats

# Exact paper tile seam continuity audit on 02-paper-fiber-tile.png (520x244 RGB)
tile_im = Image.open(os.path.join(L257, 'paper/02-paper-fiber-tile.png')).convert('RGB')
tp = tile_im.load()
tw, th = tile_im.size
lr_diffs = [abs(tp[0, y][c] - tp[tw - 1, y][c]) for y in range(th) for c in range(3)]
tb_diffs = [abs(tp[x, 0][c] - tp[x, th - 1][c]) for x in range(tw) for c in range(3)]
# Check mirror symmetry axis (half width / half height)
audit['letter_257']['paper_tile_seams'] = {
    'size': [tw, th],
    'lr_seam_mean_abs_diff': round(sum(lr_diffs) / len(lr_diffs), 3),
    'lr_seam_max_abs_diff': max(lr_diffs),
    'tb_seam_mean_abs_diff': round(sum(tb_diffs) / len(tb_diffs), 3),
    'tb_seam_max_abs_diff': max(tb_diffs),
}

# --- 2. Verify letter-ui-258 (exact 11 files: 10 manifest records + manifest.json) ---
actual_258 = list_rel_files(L258)
m258 = json.load(open(os.path.join(L258, 'manifest.json'), 'r', encoding='utf-8'))
exp_258 = sorted([r['path'] for r in m258['files']] + ['manifest.json'])
assert actual_258 == exp_258, f'letter-ui-258 file list mismatch: {actual_258} vs {exp_258}'
assert not any(f.lower().endswith(('.ttf', '.otf', '.woff', '.woff2', '.zip')) for f in actual_258)
audit['letter_ui_258']['total_files'] = len(actual_258)
audit['letter_ui_258']['manifest_records'] = len(m258['files'])

for rec in m258['files']:
    fp = os.path.join(L258, rec['path'])
    raw = open(fp, 'rb').read()
    sha = hashlib.sha256(raw).hexdigest()
    assert len(raw) == rec['bytes'], f"Bytes mismatch 258 {rec['path']}"
    assert sha == rec['sha256'], f"SHA mismatch 258 {rec['path']}"
    entry = {'path': rec['path'], 'role': rec.get('role'), 'bytes': len(raw), 'sha256': sha}
    if rec['path'].endswith(('.png', '.webp', '.jpg')):
        rinfo, im = audit_raster_alpha(fp)
        assert rinfo['width'] == rec['width'] and rinfo['height'] == rec['height']
        assert rinfo['mode'] == rec['mode']
        if 'alpha_extrema' in rec:
            assert rinfo['alpha_extrema'] == rec['alpha_extrema']
        entry.update(rinfo)
    elif rec['path'].endswith('.svg'):
        sinfo = audit_svg(fp)
        assert sinfo['valid_xml'] and len(sinfo['unsafe_findings']) == 0
        entry['svg'] = sinfo
        audit['letter_ui_258']['svgs'][rec['path']] = sinfo
    elif rec['path'] == 'layout.json':
        lj = json.loads(raw.decode('utf-8'))
        entry['layout_keys'] = sorted(lj.keys())
    audit['letter_ui_258']['files'].append(entry)

# Verify JS syntax via node --check
chk = subprocess.run(['node', '--check', os.path.join(L258, 'prototype', 'demo.js')], capture_output=True, text=True)
assert chk.returncode == 0, f'demo.js syntax error: {chk.stderr}'
audit['letter_ui_258']['js_syntax_ok'] = True

# Verify all relative paths in prototype/index.html, prototype/style.css, layout.json
html_txt = open(os.path.join(L258, 'prototype', 'index.html'), encoding='utf-8').read()
css_txt = open(os.path.join(L258, 'prototype', 'style.css'), encoding='utf-8').read()
layout_obj = json.load(open(os.path.join(L258, 'layout.json'), encoding='utf-8'))

refs_to_check = []
for m in re.findall(r'(?:src|href)="([^"]+)"', html_txt):
    refs_to_check.append(('prototype/index.html', os.path.join(L258, 'prototype'), m))
for m in re.findall(r"url\(['\"]?([^'\")]+)['\"]?\)", css_txt):
    refs_to_check.append(('prototype/style.css', os.path.join(L258, 'prototype'), m))
refs_to_check.append(('layout.json:title.path', L258, layout_obj['title']['path']))
refs_to_check.append(('layout.json:product.path', L258, layout_obj['product']['path']))
refs_to_check.append(('layout.json:pen.source', L258, layout_obj['pen']['source']))
refs_to_check.append(('layout.json:fonts.actual_project_css', WT, layout_obj['fonts']['actual_project_css']))

for src_doc, base_dir, rel_ref in refs_to_check:
    resolved = os.path.normpath(os.path.join(base_dir, rel_ref))
    exists = os.path.isfile(resolved)
    assert exists, f'BROKEN REF in {src_doc}: {rel_ref} -> {resolved}'
    audit['letter_ui_258']['path_resolution'].append({
        'from': src_doc,
        'ref': rel_ref,
        'resolved_rel': os.path.relpath(resolved, WT).replace('\\', '/'),
        'exists': exists,
    })

# --- 3. Verify asset/fonts/letter/ (Stage D) ---
font_files = list_rel_files(FONTS_DIR)
font_report = {}
for f in font_files:
    fp = os.path.join(FONTS_DIR, f)
    font_report[f] = {
        'bytes': os.path.getsize(fp),
        'sha256': sha256_file(fp),
        'git_blob_sha1': git_blob_sha1(fp),
    }
assert font_report['KolkerBrush-Regular.ttf']['bytes'] == 268272
assert font_report['KolkerBrush-Regular.ttf']['git_blob_sha1'] == 'f2d5f2712cb1871548de8bb66adf7b7462492ab7'
assert font_report['PlaywriteVN-Variable.ttf']['bytes'] == 340324
assert font_report['PlaywriteVN-Variable.ttf']['git_blob_sha1'] == '84c2db70686f333871026d9f2334830ecae9b620'
assert 'OFL-KolkerBrush.txt' in font_report and 'OFL-PlaywriteVN.txt' in font_report
assert 'letter-fonts.css' in font_report
audit['fonts'] = font_report

# --- 4. Verify prior library & existing runtime assets untouched ---
c_m = json.load(open(os.path.join(DOCS_ART, 'manifest.json'), encoding='utf-8'))
c_items = c_m.get('images') or c_m.get('files') or c_m.get('items')
assert len(c_items) == 16
for r in c_items:
    fn = r.get('file') or r.get('filename') or r.get('path')
    assert sha256_file(os.path.join(DOCS_ART, fn)) == r['sha256']

p_m = json.load(open(os.path.join(PROD, 'manifest.json'), encoding='utf-8'))
assert len(p_m['files']) == 19
for r in p_m['files']:
    assert sha256_file(os.path.join(PROD, r['path'])) == r['sha256']

s_m = json.load(open(os.path.join(SUP256, 'manifest.json'), encoding='utf-8'))
assert len(s_m['files']) == 10
for r in s_m['files']:
    assert sha256_file(os.path.join(SUP256, r['path'])) == r['sha256']

runtime_checks = {
    'dragon_hero': 'asset/seasonal/spring-2027/dragon/dragon-artwork-v243-hero.webp',
    'phoenix_hero': 'asset/seasonal/spring-2027/phoenix/phoenix-artwork-v255-hero.webp',
    'swallow_atlas': 'asset/seasonal/spring-2027/swallows/swallow-atlas-v255.webp',
    'bronze_plinth_webp': 'asset/seasonal/spring-2027/bronze-drum/drum-plinth-v255.webp',
    'bronze_plinth_glb': 'asset/models/dong-son-bronze-plinth.glb',
    'concept_15_letter': 'docs/art-references/loc-xuan-v2/15-handwritten-order-concept.png',
}
rt_hashes = {}
for k, rel in runtime_checks.items():
    fp = os.path.join(WT, rel)
    assert os.path.isfile(fp), f'Missing {rel}'
    rt_hashes[k] = {'path': rel, 'bytes': os.path.getsize(fp), 'sha256': sha256_file(fp)}
assert rt_hashes['concept_15_letter']['sha256'] == '3f11aa9757823dfd355b575bd5c15036de76b1e2f2fd0a822cfda2ac14dbfb81'

audit['prior_integrity'] = {
    'concepts_16_ok': True,
    'sources_19_ok': True,
    'supplement_10_ok': True,
    'fonts_ok': True,
    'deployed_creatures_and_plinth': rt_hashes,
}

# --- 5. Visual Multi-Background Alpha, 200% Edge, Pen-Nib & Paper-Tile Audit Sheets ---
GROUNDS = [
    ('BURGUNDY #350507', (53, 5, 7)),
    ('DARK JADE #153A36', (21, 58, 54)),
    ('NEUTRAL #2A2A2A', (42, 42, 42)),
    ('IVORY #FFF1D6', (255, 241, 214)),
]


def composite_on(im, bg_rgb, cw, ch):
    bg = Image.new('RGBA', (cw, ch), bg_rgb + (255,))
    scale = min(1.0, (cw - 16) / im.width, (ch - 16) / im.height)
    rw, rh = max(1, int(round(im.width * scale))), max(1, int(round(im.height * scale)))
    rs = im if scale == 1.0 else im.resize((rw, rh), Image.Resampling.LANCZOS)
    bg.alpha_composite(rs, ((cw - rw) // 2, (ch - rh) // 2))
    return bg.convert('RGB')


def alpha_viz(im, cw, ch):
    a = im.getchannel('A')
    vis = Image.new('RGB', im.size, (14, 14, 18))
    apx, vpx = a.load(), vis.load()
    for y in range(im.height):
        for x in range(im.width):
            v = apx[x, y]
            if v == 0:
                vpx[x, y] = (14, 14, 18)
            elif v <= 15:
                vpx[x, y] = (255, 0, 220)
            elif v < 250:
                vpx[x, y] = (0, int(80 + v * 0.68), int(120 + v * 0.5))
            else:
                vpx[x, y] = (245, 245, 245)
    bg = Image.new('RGB', (cw, ch), (14, 14, 18))
    scale = min(1.0, (cw - 16) / im.width, (ch - 16) / im.height)
    rw, rh = max(1, int(round(im.width * scale))), max(1, int(round(im.height * scale)))
    rs = vis if scale == 1.0 else vis.resize((rw, rh), Image.Resampling.NEAREST)
    bg.paste(rs, ((cw - rw) // 2, (ch - rh) // 2))
    return bg


cols = [g[0] for g in GROUNDS] + ['ALPHA MAP (MAGENTA=1..15 RESIDUE)']

# Sheet 1: letter-257 key RGBA assets on 4 grounds + alpha map
rows_257 = [
    (os.path.join(L257, 'pen/01-fountain-pen-nib.png'), '257 PEN 01 UNCAPPED (553x93) CANDIDATE'),
    (os.path.join(L257, 'pen/02-cap.png'), '257 PEN 02 CAP (250x79) CANDIDATE'),
    (os.path.join(L257, 'decor/01-peach-branch.png'), '257 DECOR 01 PEACH BRANCH (283x92) CANDIDATE'),
    (os.path.join(L257, 'decor/02-apricot-branch.png'), '257 DECOR 02 APRICOT BRANCH (320x99) CANDIDATE'),
    (os.path.join(L257, 'decor/03-gold-cloud-ornament.png'), '257 DECOR 03 GOLD CLOUD (164x82) CANDIDATE'),
    (os.path.join(L257, 'seal/01-red-loc-stamp-reference.png'), '257 SEAL 01 LOC STAMP (126x110) REFERENCE'),
    (os.path.join(L257, 'envelope/01-open-reference.png'), '257 ENVELOPE 01 OPEN (288x359) REFERENCE'),
    (os.path.join(L257, 'envelope/02-closed-reference.png'), '257 ENVELOPE 02 CLOSED (321x277) REFERENCE'),
]
cw, ch = 290, 148
s1 = Image.new('RGB', (cw * 5 + 36, len(rows_257) * (ch + 24) + 40), (18, 8, 10))
d1 = ImageDraw.Draw(s1)
for ci, t in enumerate(cols):
    d1.text((12 + ci * (cw + 4), 10), t, fill=(255, 228, 160))
for ri, (fp, lbl) in enumerate(rows_257):
    im = Image.open(fp).convert('RGBA')
    y0 = 34 + ri * (ch + 24)
    d1.text((12, y0), lbl, fill=(240, 220, 190))
    for ci, (_, rgb) in enumerate(GROUNDS):
        s1.paste(composite_on(im, rgb, cw, ch), (12 + ci * (cw + 4), y0 + 16))
    s1.paste(alpha_viz(im, cw, ch), (12 + 4 * (cw + 4), y0 + 16))
p_s1 = os.path.join(EV, '01-letter-257-alpha-4grounds-audit.webp')
s1.save(p_s1, 'WEBP', quality=90, method=6)

# Sheet 2: letter-ui-258 title calligraphy + product concept crop + paper reference on 4 grounds + alpha map
rows_258 = [
    (os.path.join(L258, 'art/01-title-calligraphy.png'), '258 ART 01 TITLE "Thu gui Loc Xuan" (554x146) CANDIDATE'),
    (os.path.join(L258, 'art/02-product-preview-concept-only.webp'), '258 ART 02 PRODUCT CONCEPT ONLY (347x244) DESIGN-ONLY'),
    (os.path.join(L257, 'paper/01-blank-letter-reference.png'), '257 PAPER 01 BLANK SHEET (479x377) REFERENCE ONLY'),
]
cw2, ch2 = 290, 195
s2 = Image.new('RGB', (cw2 * 5 + 36, len(rows_258) * (ch2 + 24) + 40), (18, 8, 10))
d2 = ImageDraw.Draw(s2)
for ci, t in enumerate(cols):
    d2.text((12 + ci * (cw2 + 4), 10), t, fill=(255, 228, 160))
for ri, (fp, lbl) in enumerate(rows_258):
    im = Image.open(fp).convert('RGBA')
    y0 = 34 + ri * (ch2 + 24)
    d2.text((12, y0), lbl, fill=(240, 220, 190))
    for ci, (_, rgb) in enumerate(GROUNDS):
        s2.paste(composite_on(im, rgb, cw2, ch2), (12 + ci * (cw2 + 4), y0 + 16))
    s2.paste(alpha_viz(im, cw2, ch2), (12 + 4 * (cw2 + 4), y0 + 16))
p_s2 = os.path.join(EV, '02-letter-ui-258-title-and-art-4grounds-audit.webp')
s2.save(p_s2, 'WEBP', quality=90, method=6)

# Sheet 3: 200% Edge Zoom + 400% Pen Nib Anchor Calibration + 2x2 Paper Tile Seam Proof
title_im = Image.open(os.path.join(L258, 'art/01-title-calligraphy.png')).convert('RGBA')
peach_im = Image.open(os.path.join(L257, 'decor/01-peach-branch.png')).convert('RGBA')
apricot_im = Image.open(os.path.join(L257, 'decor/02-apricot-branch.png')).convert('RGBA')
cloud_im = Image.open(os.path.join(L257, 'decor/03-gold-cloud-ornament.png')).convert('RGBA')

s3 = Image.new('RGB', (1440, 790), (18, 8, 10))
d3 = ImageDraw.Draw(s3)
d3.text((12, 10), '200% EDGE AUDIT (TOP=BURGUNDY, MID=IVORY) + 400% PEN NIB CALIBRATION + 2x2 PAPER TILE SEAM', fill=(255, 228, 160))

zoom_items = [
    ('TITLE "Thu gui" 200%', title_im.crop((0, 0, 170, 115))),
    ('TITLE "Loc Xuan" 200%', title_im.crop((220, 0, 390, 115))),
    ('PEACH & APRICOT 200%', peach_im.crop((0, 0, 170, 92))),
    ('GOLD CLOUD 200%', cloud_im.crop((0, 0, 164, 82))),
]
for i, (lbl, cr) in enumerate(zoom_items):
    x0 = 12 + i * 354
    d3.text((x0, 34), lbl, fill=(240, 220, 190))
    z = cr.resize((cr.width * 2, cr.height * 2), Image.Resampling.NEAREST)
    b1 = Image.new('RGBA', (340, 210), (53, 5, 7, 255))
    b2 = Image.new('RGBA', (340, 210), (255, 241, 214, 255))
    zc = z.crop((0, 0, min(z.width, 340), min(z.height, 210)))
    b1.alpha_composite(zc, (0, 0))
    b2.alpha_composite(zc, (0, 0))
    s3.paste(b1.convert('RGB'), (x0, 52))
    s3.paste(b2.convert('RGB'), (x0, 270))

# Bottom-left: 400% Pen Nib Anchor verification with crosshair at candidate (8,78) & measured leftmost a>=128
d3.text((12, 494), f"PEN NIB 400% ZOOM — GREEN=(8,78) CANDIDATE | CYAN=MEASURED a>=128 {nib_stats.get('leftmost_a_ge_128')}", fill=(255, 228, 160))
nib_crop = pen_im.crop((0, 0, 155, 93))
nib_bg = Image.new('RGBA', (155 * 4, 93 * 4), (255, 241, 214, 255))
nib_bg.alpha_composite(nib_crop.resize((155 * 4, 93 * 4), Image.Resampling.NEAREST))
nib_rgb = nib_bg.convert('RGB')
dn = ImageDraw.Draw(nib_rgb)
# Candidate (8, 78) green crosshair
cx, cy = 8 * 4 + 2, 78 * 4 + 2
dn.line((cx - 18, cy, cx + 18, cy), fill=(0, 180, 60), width=2)
dn.line((cx, cy - 18, cx, cy + 18), fill=(0, 180, 60), width=2)
# Measured leftmost a>=128 cyan crosshair
m128 = nib_stats.get('leftmost_a_ge_128')
if m128:
    mx, my = int(m128['x'] * 4 + 2), int(round(m128['y_mid'] * 4 + 2))
    dn.ellipse((mx - 6, my - 6, mx + 6, my + 6), outline=(0, 140, 220), width=2)
s3.paste(nib_rgb.crop((0, 100, 620, 372)), (12, 514))

# Bottom-right: 2x2 Paper Fiber Tile Seam check (scaled to fit 780x272)
d3.text((648, 494), f"2x2 PAPER TILE SEAM TEST (520x244) — LR_MAE={audit['letter_257']['paper_tile_seams']['lr_seam_mean_abs_diff']} TB_MAE={audit['letter_257']['paper_tile_seams']['tb_seam_mean_abs_diff']}", fill=(255, 228, 160))
t2x2 = Image.new('RGB', (tw * 2, th * 2))
for gy in range(2):
    for gx in range(2):
        t2x2.paste(tile_im, (gx * tw, gy * th))
dt = ImageDraw.Draw(t2x2)
# Mark subtle red ticks only at edges showing where tile seam lies
dt.line((tw, 0, tw, 18), fill=(200, 40, 40), width=3)
dt.line((0, th, 18, th), fill=(200, 40, 40), width=3)
t2x2_fit = t2x2.resize((776, 272), Image.Resampling.LANCZOS)
s3.paste(t2x2_fit, (648, 514))

p_s3 = os.path.join(EV, '03-edge-200pct-nib-and-tile-audit.webp')
s3.save(p_s3, 'WEBP', quality=92, method=6)

for sp in (p_s1, p_s2, p_s3):
    b = open(sp, 'rb').read()
    im = Image.open(sp)
    audit['evidence_sheets'].append({
        'file': os.path.basename(sp),
        'size': list(im.size),
        'bytes': len(b),
        'sha256': hashlib.sha256(b).hexdigest(),
    })

open(os.path.join(EV, 'audit-summary.json'), 'w', encoding='utf-8').write(json.dumps(audit, indent=2, ensure_ascii=False))
print('VERIFIED_LETTER_257_17FILES_OK | VERIFIED_LETTER_UI_258_11FILES_OK | VERIFIED_PRIOR_16_19_10_FONTS_OK')
print('PEN_NIB:', json.dumps(audit['letter_257']['pen_nib']))
print('PAPER_TILE:', json.dumps(audit['letter_257']['paper_tile_seams']))
print('ENVELOPE_SHARED_SVG_IDS:', json.dumps(audit['letter_257']['envelope_shared_svg_ids']))
print('FLAP_HINGE_Y9:', audit['letter_257']['envelope_flap_hinge_y9_present'])
print('UI258_REFS_OK:', len(audit['letter_ui_258']['path_resolution']), 'JS_SYNTAX_OK:', audit['letter_ui_258']['js_syntax_ok'])
for grp, items in [('257', audit['letter_257']['files']), ('258', audit['letter_ui_258']['files'])]:
    for r in items:
        if r.get('alpha_extrema') is not None:
            print(f"  [{grp}] {r['path']}: {r['width']}x{r['height']} {r['mode']} a={r['alpha_extrema']} res1_15={r['low_res_1_15_px']}px({r['low_res_1_15_pct']}%) edge={r['edge_touch_a_gt15']}")
