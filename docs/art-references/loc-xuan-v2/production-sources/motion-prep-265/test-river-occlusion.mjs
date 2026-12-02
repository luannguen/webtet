import assert from 'node:assert/strict';
import {RIVER,riverRow,worldAtUV,uvAtWorld,shorelineMask,intersectWater,atmosphereAlpha,nearFactor} from './river-occlusion-reference.mjs';
let uvChecks=0,maskChecks=0,rays=0;
const near=(a,b,e=1e-9)=>assert.ok(Math.abs(a-b)<=e,JSON.stringify({a,b}));
assert.ok(riverRow(0).z>riverRow(1).z);
assert.ok(nearFactor(0)>nearFactor(1));
for(let j=1;j<100;j++)for(let i=1;i<100;i++){
 const u=i/100,v=j/100,w=worldAtUV(u,v),uv=uvAtWorld(w[0],w[2]);near(uv[0],u);near(uv[1],v);uvChecks++;
 const m=shorelineMask(u,v);assert.ok(m>=0&&m<=1);maskChecks++;
 for(const camera of [[0,5,15],[-3,6,13],[4,4,14]]){
 const d=w.map((x,i)=>x-camera[i]);const hit=intersectWater(camera,d);near(hit.t,1);near(hit.mask,m);
 const opt={waterHit:hit,worldY:RIVER.center[1]+.12,plateDistance:.9,foregroundCoverage:.8};
 if(m>=.01){assert.equal(atmosphereAlpha('groundLaunch',opt),0);assert.equal(atmosphereAlpha('ornamentalSky',opt),0);assert.equal(atmosphereAlpha('mountainFog',opt),0)}
 assert.equal(atmosphereAlpha('riverMist',{...opt,worldY:RIVER.center[1]-.01}),0);
 assert.ok(atmosphereAlpha('riverMist',opt)<=.32);
 near(atmosphereAlpha('foregroundFrame',opt),.8);
 if(m>=.01)assert.equal(atmosphereAlpha('foregroundFrame',{...opt,plateDistance:1.1}),0);
 assert.equal(atmosphereAlpha('foregroundFrame',{...opt,foregroundCoverage:0}),0);
 rays++;
 }
}
assert.equal(intersectWater([0,1,0],[1,0,0]),null);
assert.equal(intersectWater([0,1,0],[0,1,0]),null);
assert.equal(uvAtWorld(1000,0),null);
console.log(JSON.stringify({status:'NUMERIC_RIVER_MASK_PASS',uvChecks,maskChecks,rays,limitations:'analytic plane and actual grid row geometry only; no browser pixels, alpha-occlusion or actual camera matrix validation'}));
