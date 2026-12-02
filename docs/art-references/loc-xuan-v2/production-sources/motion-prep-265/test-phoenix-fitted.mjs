import fs from 'node:fs';
import assert from 'node:assert/strict';
import {parsePhoenixRig,stressPhoenix} from './phoenix-fitted-reference.mjs';
const mesh=parsePhoenixRig(fs.readFileSync(process.argv[2]||'animation/creatures/phoenixRigData.ts','utf8'));
const r=stressPhoenix(mesh,0.3,180);
assert.equal(r.flips,0);assert.ok(r.minRatio>.2&&r.maxRatio<3);assert.ok(r.maxLengthErrorPx<1e-8);console.log(r);
