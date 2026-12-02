import assert from 'node:assert/strict';
import {atmosphereAt,contactShadow,wakeAt,maskedOpacity,moteAt} from './effect-motion.mjs';
for(let i=0;i<=800;i++){const t=i/100,a=atmosphereAt(t);assert(Object.values(a).every(Number.isFinite));assert(a.cloudOffset>=0&&a.cloudOffset<1);assert.equal(atmosphereAt(t,{reducedMotion:true}).launchAccent,0);assert.equal(maskedOpacity('cloud',1,{waterMask:.02}),0);assert.equal(maskedOpacity('foreground',1,{waterMask:1,foregroundCoverage:1,inFrontOfWater:false}),0);}
assert.equal(wakeAt(0).opacity,0);assert.equal(wakeAt(.46).opacity,0);assert.equal(contactShadow(.65).opacity,0);assert.equal(moteAt(8,.2,{mobile:true}).visible,false);assert(atmosphereAt(1.45).launchAccent>.99);console.log('FX_MOTION_NUMERIC_PASS');
