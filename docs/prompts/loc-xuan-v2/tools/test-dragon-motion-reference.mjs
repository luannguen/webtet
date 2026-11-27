import assert from 'node:assert/strict';
import { dragonWarpOffset, dragonRootPose } from './dragon-motion-reference.mjs';
for (const u of [0,.1,.25,.5,.75,1]) {
  assert.deepEqual(dragonWarpOffset(u,1,0),dragonWarpOffset(u,1,1));
  for (let i=0;i<=120;i++) {
    const p=dragonWarpOffset(u,1,i/120);
    assert.ok(Number.isFinite(p.dx)&&Number.isFinite(p.dy));
    assert.ok(Math.abs(p.dx)<=.008001&&Math.abs(p.dy)<=.052001);
    const z=dragonWarpOffset(u,0,i/120);
    assert.ok(z.dx===0&&z.dy===0);
  }
}
assert.deepEqual(dragonRootPose(0),dragonRootPose(1));
assert.ok(dragonWarpOffset(.5,1,.123,0).dy===0);
console.log('DRAGON_MOTION_REFERENCE_PASS');
