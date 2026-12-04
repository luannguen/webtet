import assert from 'node:assert/strict';
import {samplePaper,paperFace,paperEdge,paperLighting} from './paperSurface.mjs';
for(const side of ['left','right']){
 const pts=Array.from({length:97},(_,i)=>samplePaper(i/96));
 for(let i=0;i<pts.length;i++){const p=pts[i];assert(Object.values(p).every(Number.isFinite));assert(p.top<p.bottom);assert(p.bottom+31<800);if(i)assert(p.x>pts[i-1].x)}
 assert(paperFace(side).endsWith('Z'));assert(!paperEdge(side).endsWith('Z'));
 const stops=paperLighting(side);assert.equal(stops.length,33);assert.equal(stops[0].u,0);assert.equal(stops.at(-1).u,1);
 for(const s of stops)assert(/^rgb\(\d+,\d+,\d+\)$/.test(s.color));
}
console.log('ALBUM_PAPER_SURFACE_PASS');
