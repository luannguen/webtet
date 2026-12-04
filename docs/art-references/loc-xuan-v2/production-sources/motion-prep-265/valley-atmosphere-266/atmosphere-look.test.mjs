import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildAtmosphereShader,fogStrengthFor,dawnFrame} from './atmosphere-look.mjs';
const root=new URL('../../../../../../',import.meta.url);
const hero=readFileSync(new URL('src/ui/scene/HeroLandscapePass.ts',root),'utf8'),atmo=readFileSync(new URL('src/ui/scene/shaders/valleyAtmosphereShader.ts',root),'utf8');
for(const [kind,src,name] of [['relief',hero,'UNLIT_ALPHA_FRAG'],['fog',atmo,'VALLEY_FOG_BAND_FRAG'],['shafts',atmo,'DAWN_SUN_SHAFTS_FRAG']]){
 const original=src.split(name+' = /* glsl */ `')[1].split('`;')[0],candidate=buildAtmosphereShader(kind,original);
 assert.notEqual(original,candidate);
 for(const m of candidate.matchAll(/smoothstep\(\s*(\d+(?:\.\d+)?)\s*,\s*(\d+(?:\.\d+)?)\s*,/g))assert.ok(+m[1]<+m[2]);
}
assert.ok(fogStrengthFor(-53.5,.12)>fogStrengthFor(-19.2,.05));
for(let i=0;i<=720;i++){assert.deepEqual(dawnFrame(i/60,true,true),dawnFrame(0,true,true));assert.ok(Object.values(dawnFrame(i/60,false,false)).every(Number.isFinite));}
console.log('ART-10D source checks pass; no browser proof');
