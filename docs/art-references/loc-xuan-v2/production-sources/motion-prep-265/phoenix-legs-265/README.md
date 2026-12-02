# PREP-16 — Phoenix legs / candidate only (HOLD)
Extends pinned original `asset/models/vietnamese-phoenix.glb` (Git blob 1648a14a352d078eec421b7b5c1fd00b22d98f6e) with an independent skinned mesh: two legs, knees, ankles, four articulated toes per foot and tapered horn talons. Existing original mesh, textures, binary data and FeatherDance animation remain unchanged. The 14 new joints follow Body but have no new animation channels yet. Geometry is procedural burnished gold/dark horn, not matching painted feather artwork; joints are candidate estimates. No rendered approval, folded wing/underside match, tail roof clearance or actual takeoff integration. Do not replace runtime asset.
Build (Node, no external packages):
```
node build.mjs PATH_TO_ORIGINAL.glb PATH_TO_NEW_CANDIDATE.glb
```
Output refuses overwrite. Structural verifier checks original data preservation, index bounds, nondegenerate triangles, weights, normals and bind matrices. Executed in JS isolate with import/export syntax stripped; Node CLI not run here. Candidate binary is committed in this folder; Git blob 469db8d9040989b38b25ba01b53dd3077fe57d83.
