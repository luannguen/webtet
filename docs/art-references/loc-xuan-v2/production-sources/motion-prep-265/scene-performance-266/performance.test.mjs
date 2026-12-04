import assert from 'node:assert/strict';
import {layoutBudget,createFrameBudget,textureSlots,textureProgress,waitForTextures} from './performance.mjs';
for(const [w,h] of [[320,180],[390,219],[1440,810],[1920,1080],[2560,1440]])for(const q of ['high','balanced','low']){const p=layoutBudget(w,h,q);assert.ok(Math.abs(p.sceneW/p.sceneH-w/h)<1e-9);assert.ok(w*h*p.pixelRatio**2<=p.cap+1e-5);}
const g=createFrameBudget();for(let i=0;i<90;i++)g.record(34);assert.equal(g.tier,'balanced');for(let i=0;i<90;i++)g.record(34);assert.equal(g.tier,'low');
const slot={value:null},scene={traverse(fn){fn({material:{uniforms:{uMap:slot}}});fn({material:{uniforms:{uMap:slot}}})}};
const slots=textureSlots(scene);assert.equal(slots.length,1);assert.equal(textureProgress(slots).loaded,0);
await assert.rejects(waitForTextures(slots,{timeout:0}),/timeout/);
slot.value={isTexture:true,image:{}};assert.equal((await waitForTextures(slots)).loaded,1);
console.log('ART-13 source checks pass; browser measurements pending');
