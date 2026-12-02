# LX 2.6.5 — Swallow layered motion candidate (HOLD)
Source: existing production-sources/swallow/04-glide-crop.png, native 1018x353, SHA256 530f0579922d84bd863bc7dd80845d53ec813d5f6f78621a1c7ee6a548eb674c. No new independent artwork.

One torso, two separately textured wings, fixed pivots, continuously sampled asymmetric stroke. Actual offline raster of 32 distinct poses. 8x4 atlas, cell 384x384, common anchor (207.957073,222.977561) in cell pixels. Slowed GIF inspection at 20 fps, not real flight speed. Use a continuous phase clock in eventual integration.

Rebuild using the existing Python environment (Pillow, NumPy, OpenCV, SciPy): `python prepare_alpha.py OUTPUT_DIR PATH_TO_04-glide-crop.png` then `python build_swallow_layers.py OUTPUT_DIR`. Output directory must be writable and distinct from original source folder. Do not replace existing production atlas or start Antigravity yet.

Limitations: root collar visible at some downstroke poses; hidden feather/body surfaces not reconstructed, no full 3D turn, no actual browser motion. Must inspect at actual intended size and in motion. Math/atlas checks do not certify anatomy. Original source remains immutable.
