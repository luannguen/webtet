import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {sampleTip,trailAt,splitMistAt,buildSunLook,buildSkyLook} from './vfx-math.mjs';
const samples=Array.from({length:205},(_,i)=>({t:1+i/60,tip:[2*i/60,Math.sin(i/60*5),0]}));
assert.equal(sampleTip(samples,0),null);
let active=0;
for(let i=0;i<=720;i++){const t=i/60,trail=trailAt(samples,t);if(trail.length)active++;assert.ok(trail.length<=13);assert.ok(trail.every(p=>p.p.every(Number.isFinite)&&p.alpha>=0&&p.alpha<=.24));assert.deepEqual(trailAt(samples,t,{mobile:true}),[]);assert.deepEqual(trailAt(samples,t,{reduced:true}),[]);}
assert.ok(active>0);
assert.equal(splitMistAt({emergenceOrigin:[-8,-2,-17],v:[0,2,0]},1.6).length,2);
assert.deepEqual(splitMistAt({emergenceOrigin:[-8,-2,-17],v:[0,2,0]},1.6,{reduced:true}),[]);
const src=readFileSync(new URL('../../../../../../src/ui/scene/HeroLandscapePass.ts',import.meta.url),'utf8'),sun=src.match(/SUN_DISC_FRAG = \/\* glsl \*\/ `([\s\S]*?)`;/)[1];
assert.match(buildSunLook(sun),/float aureole/);
const sky=src.split('DAWN_SKY_FRAG = /* glsl */ `')[1].split('`;')[0],safe=buildSkyLook(sky);
assert.notEqual(safe,sky);assert.ok(!safe.includes('pow('));
for(const m of safe.matchAll(/smoothstep\(\s*([0-9.]+)\s*,\s*([0-9.]+)\s*,/g))assert.ok(+m[1]<+m[2]);
assert.throws(()=>buildSkyLook(sky.replace('smoothstep(0.98, 0.68, x)','changed')));
console.log('ART-12 source checks pass; no browser proof');
