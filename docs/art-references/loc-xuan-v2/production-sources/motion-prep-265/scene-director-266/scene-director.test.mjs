import assert from 'node:assert/strict';
import {PRESET,applyDirectorPreset,directorFrame,directorGate} from './scene-director.mjs';
const p=applyDirectorPreset(new URLSearchParams('scene=cinematic266&waterMode=baseline'));
assert.equal(p.get('phoenix'),PRESET.phoenix);assert.equal(p.get('waterMode'),'baseline');
assert.equal(applyDirectorPreset(new URLSearchParams()).has('phoenix'),false);
for(let i=0;i<=720;i++){const t=i/60,f=directorFrame(t);assert.ok(Math.abs(f.pointerX)<=1&&Math.abs(f.pointerY)<=1);assert.equal(directorFrame(t,{mobile:true}).pointerX,0);assert.equal(directorFrame(t,{reduced:true}).pointerY,0);assert.deepEqual(directorFrame(t),f);}
assert.equal(directorFrame(8).pointerX,0);assert.equal(directorFrame(12).pointerY,0);
assert.equal(directorGate({roofRequired:true,roofLoaded:false}).ready,false);
assert.equal(directorGate({roofRequired:true,roofLoaded:true,terrainRequired:true,terrainLoaded:true}).ready,true);
assert.equal(directorGate({errors:['load error']}).ready,false);
console.log('ART-11 director source checks pass');
