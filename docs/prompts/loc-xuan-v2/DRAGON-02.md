# LX-V2-DRAGON-02 — Artwork-first recovery / 2.4.3
Command in Antigravity: RUN LX-V2-DRAGON-02 VERSION 2.4.3.
Scope ONLY dragon. Owner rejects previous candidate, commit ba0bbcabcb81a4db8afd59e7136fc168b365e11a on review/lx-v2-dragon-01. Preserve existing branch and production. Supersedes DRAGON-01 for active task. No automatic next step.

## 1. Why change the route
Actual evidence opened by reviewer:
- docs/evidence/loc-xuan-v2/LX-V2-DRAGON-01/01-reference-vs-before-vs-candidate.webp
- 03-dragon-head-detail.webp and 06-hero-context-preview.webp at the same commit.
Candidate has pebble-like face scales, artificial eye/brow and jaw, wire-like mane, angular torso and conspicuously uniform scales. It improves material vs V2.3.0 but still looks like a constructed toy. 125430 tris, metallic 0, GLB import success and multiple Cycles renders do not prove attractive art. No rig/animation yet. Do not attempt another procedural sculpt, remesh, polygon increase, scale generator, or lighting-only fix. Do not use the rejected GLB as new source.

## 2. New route: author pixels, not geometry
Use an independent, full-resolution high-quality illustration with real alpha as the visual master; later make it move via 2.5D mesh/rig/layers or consistent rendered animation. For decorative Hero, visual realism takes priority over whether artwork is true 3D. A 2.5D illustration cannot be freely viewed from arbitrary angles, and true flight deformation is a later gate. No fake 3D or flight claims.
Inspect 01/02 master boards and 04-dragon-design.webp, dragon half of 13-dragon-feather-textures.webp and 03 hero concept in docs/art-references/loc-xuan-v2/. These are design references only, low-res crop not a usable production asset. Do not simply extract/upsample board panels for final. 
Source priority: (A) independent high-quality original dragon illustration provided by owner, (B) actual native image-generation capability already available and explicitly allowed within owner's existing quota, without external paid API or new credits, (C) existing properly licensed high-quality independent art with matching style. Do not assume Gemini text/code model has image generation; do not call a separately billed endpoint. If none available, mark BLOCKED_ARTWORK and return the exact image-generation brief below; stop. No further animal modeling. No reinstallation, MIT skill audit, MCP, purchase, cloud render, or extra paid service.
 
## 3. Exact source artwork brief (for an actual image-generation tool, not a code model)
Create a single exceptionally refined, lifelike Vietnamese-inspired East Asian dragon in a full-body side/three-quarter flying S-curve, head on right and tail flowing left, for a premium Vietnamese Lunar New Year editorial website. Use the supplied dragon art references 01, 04, 13 as stylistic direction, not as a collage. Long graceful continuous serpentine torso, four anatomically coherent articulated clawed legs, no wings, proud noble and auspicious expression, refined tapered muzzle, natural layered brow and cheek, realistic iris and eyelids, subtle nostrils, fine ivory whiskers, organic branched antler horns, flowing ivory and crimson mane made of soft fine hair rather than tubes, rich amber ochre and muted antique-gold scales, pale ivory ventral scutes, finer scales on the face, natural scale size variation and microtexture, tapering tail, realistic soft self-shadow and cinematic warm key light. Skin is living organic keratin, not a metal statue. A sophisticated detailed fantasy creature illustration, photorealistic texture and natural anatomy, elegant, no cartoon. Entire creature including horns, feet, mane, whiskers and tail visible, generous padding on all edges, no cropping or overlapping body sections hiding critical joints. Single isolated subject, genuine transparent background, no floor, fog, flame, clouds, sparkles, shadow outside silhouette, text, logos, watermarks, labels, panel dividers, other creatures, product or website UI. Landscape composition, native long edge at least 1600px if available (minimum usable subject alpha bounds long edge 1200px). No metallic/plastic gloss, toy, pebble-covered face, cylindrical wire mane, low-poly geometry, sphere/ellipse body, exaggerated crocodile head, geometric eyes, overexposed highlights, disconnected body parts, fake checkerboard transparency. Do not return a sheet of multiple poses. 
If the image tool lacks transparent output, request a flat contrasting background and create a careful local alpha mask, preserving fine whiskers and soft hair; don't use crude color key that erases gold/red details. Preserve original for review. No asset claimed ready if alpha is missing, fake or visually defective.

## 4. Ready-to-run local preparation script (provided)
Use tools/prepare_dragon_art.py next to this prompt. It does NOT create the dragon, remove backgrounds, repair anatomy, make a rig, or prove visual quality. It crops actual RGBA bounds, adds transparent padding without upscaling, exports lossless WebP master, hero/mobile downscaled variants, alpha review on 3 backgrounds, and SHA256 manifest. Requires existing Python + Pillow (previous compose script used Pillow, verify). No install automatically. 
Example CMD/PowerShell from isolated review worktree root, after placing actual source in ignored staging:
```cmd
python -c "import PIL; print(PIL.__version__)"
python docs/prompts/loc-xuan-v2/tools/prepare_dragon_art.py --source ".staging/lx-v2/dragon-02/dragon-master.png" --out "docs/evidence/loc-xuan-v2/LX-V2-DRAGON-02/prepared"
```
Use actual source path; output must not already exist. If source quality insufficient, stop rather than use synthetic/old GLB render. Script numerical alpha checks are necessary not sufficient; inspect the alpha review image for halos, clipped whiskers, fake checkerboard and contrast. If lossless WebP large, optional additional optimized copy after comparing actual image, keep master unchanged. Script smoke tested by prompt author using a synthetic RGBA ellipse (not real artwork or quality proof).

## 5. Review workflow and Git
Fetch latest main safely. Isolate new worktree/branch review/lx-v2-dragon-02 from origin/main, preserve unrelated local changes and prior review branch. No production changes. Reuse previous clean Hero screenshot if available; otherwise capture local existing Hero with old dragon hidden using isolated preview only. Composite candidate at actual Hero size (no other object changes), keep creature outside text/CTA, no cropping. Save evidence in docs/evidence/loc-xuan-v2/LX-V2-DRAGON-02/: independent source (with provenance/rights, reasonable size), prepared outputs, reference vs previous vs new comparison WebP, head detail, full-body on burgundy, Hero static preview, report.md with source, actual tool usage, asset dimensions/size, manual visual checks and limits. Link images in Markdown. Report if blocked; never substitute a demo image or claim new art exists. No animation or whole-scene redesign. 
Owner authorizes scoped review commit + push. Stage only evidence and review branch STATUS.md; no git add -A, no raw.zip deletion, no unrelated changes. Example (choose non-existing sibling path):
```cmd
git fetch origin
git worktree add -b review/lx-v2-dragon-02 "../webtet-dragon-art-review" origin/main
cd "../webtet-dragon-art-review"
```
If branch exists, inspect and reuse safely or choose distinct branch. After real evidence:
```cmd
git add -- docs/evidence/loc-xuan-v2/LX-V2-DRAGON-02/ docs/prompts/loc-xuan-v2/STATUS.md
git diff --cached --stat
git diff --cached --name-status
git commit -m "art(dragon): LX-V2-DRAGON-02 artwork-first review"
git push -u origin review/lx-v2-dragon-02
git rev-parse HEAD
git ls-remote origin refs/heads/review/lx-v2-dragon-02
```
Return actual SHA and direct GitHub image links. Stop AWAITING_OWNER_REVIEW only with actual candidate and proof; otherwise BLOCKED_ARTWORK/FAIL and evidence. No merge, deployment, subsequent object, or self-rated acceptance. Future motion only after approval: separate head/mane/body controls and mesh deformation on continuous artwork, or coherent animation sequence, no rigid translate claimed as flight; use existing engine. If true 3D becomes a requirement, obtain a professional rigged mesh or separately evaluate local image-to-3D and hardware; no assumption automatic 3D conversion produces accurate geometry. 
