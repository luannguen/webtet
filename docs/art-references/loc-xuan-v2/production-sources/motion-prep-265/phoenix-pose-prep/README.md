# PREP-05/06 — Phoenix reference cleanup / HOLD
Four existing native crops prepared as true RGBA alpha, all face screen-left, no upscaling. Dimensions 682x567, 862x473, 949x482, 627x573. Manual eye, torso and beak landmarks; four-background audit inspected, no nonzero canvas border alpha. Mirrored images retain existing lighting. Different paintings have differing anatomy, pitch and tail direction; do NOT play them as temporal frames or pretend a full rig. Independent folded-perch, separate wing underside and back sources still missing. Existing runtime art unchanged.
Reproduce from repository root:
```
python docs/art-references/loc-xuan-v2/production-sources/motion-prep-265/phoenix-pose-prep/prepare_pose_references.py docs/art-references/loc-xuan-v2/production-sources/phoenix OUTPUT_DIR
````
Python Pillow, OpenCV, NumPy, SciPy. Exact tested script blob committed; local output hashes in pose-reference-manifest.json. Derived binary outputs local only, not new independent masters. Execution HOLD.
