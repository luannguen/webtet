import fs from 'node:fs';
import assert from 'node:assert/strict';
import {parseDragonRig,deformDragon,stress} from './dragon-fitted-reference.mjs';
const rig=JSON.parse(fs.readFileSync(new URL('./existing-rig-audit.json',import.meta.url),'utf8'));
const mesh=parseDragonRig(fs.readFileSync(process.argv[2]||'animation/creatures/dragonRigData.ts','utf8'));
const r=stress(mesh,rig.dragon.spinePx,0.16,180);
assert.equal(r.flips,0);assert.ok(r.minRatio>.2&&r.maxRatio<3);assert.ok(r.maxBoneError<1e-8);console.log(r);
