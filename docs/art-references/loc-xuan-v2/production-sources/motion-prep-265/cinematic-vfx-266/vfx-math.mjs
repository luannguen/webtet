// ART-12: pure sampled wing-tip trails and bilateral bank-mist envelope.
function smooth(x){x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)}

export function sampleTip(samples,t){
 if(!samples.length||t<samples[0].t||t>samples.at(-1).t)return null;
 let lo=0,hi=samples.length-1;
 while(hi-lo>1){const mid=(lo+hi)>>1;if(samples[mid].t<=t)lo=mid;else hi=mid}
 const a=samples[lo],b=samples[hi],f=b.t===a.t?0:(t-a.t)/(b.t-a.t);
 return a.tip.map((v,k)=>v+(b.tip[k]-v)*f);
}

export function trailAt(samples,t,{mobile=false,reduced=false,release=1.45}={}){
 if(mobile||reduced||t<=release+.22||!samples.length||t>samples.at(-1).t)return [];
 const count=13,span=.18,first=t-span;
 if(first<release||first<samples[0].t)return [];
 const now=sampleTip(samples,t),old=sampleTip(samples,first);if(!now||!old)return [];
 const speed=Math.hypot(...now.map((v,k)=>v-old[k]))/span;
 const energy=smooth((speed-.35)/1.65)*smooth((t-release-.22)/.28)*(1-smooth((t-(samples.at(-1).t-.32))/.32));
 if(energy<.008)return [];
 return Array.from({length:count},(_,i)=>{const u=i/(count-1),p=sampleTip(samples,first+u*span);return {p,width:.035+.065*u,alpha:.24*energy*Math.sin(Math.PI*u)**1.5}});
}

export function splitMistAt(d,t,{mobile=false,reduced=false}={}){
 if(reduced||mobile||!d?.emergenceOrigin||t<.5||t>3.55)return [];
 const e=smooth((t-.5)/.65)*(1-smooth((t-2.15)/1.4))*Math.min(1,Math.hypot(...d.v)/2.2);
 if(e<.008)return [];
 const u=smooth((t-.5)/2.7),[x,y,z]=d.emergenceOrigin;
 return [-1,1].map(side=>({kind:'bank',p:[x+side*(.45+1.65*u),y+.12+.22*u,z-.18*side],dir:[side*.8,.12,-.08],width:1.65+.8*u,opacity:.16*e}));
}

export function buildSunLook(source){
 const replace=(s,a,b)=>{if(s.split(a).length!==2)throw Error('Sun source drift: '+a);return s.replace(a,b)};
 let s=replace(source,'smoothstep(0.165, 0.105, r)','(1.0 - smoothstep(0.105, 0.165, r))');
 s=replace(s,'float outerCorona = exp(-r * r * 4.2) * (1.0 - smoothstep(0.72, 1.0, r));','float outerCorona = exp(-r * r * 5.8) * (1.0 - smoothstep(0.72, 1.0, r));\n  float aureole = exp(-r * r * 2.7) * smoothstep(0.10, 0.26, r) * (1.0 - smoothstep(0.65, 1.0, r));');
 s=replace(s,'+ vec3(1.0, 0.74, 0.36) * outerCorona * 0.28 * lg;','+ vec3(1.0, 0.74, 0.36) * outerCorona * 0.28 * lg;\n  col += vec3(1.0, 0.72, 0.40) * aureole * 0.10 * lg;');
 s=replace(s,'outerCorona * 0.24, 0.0, 1.0)','outerCorona * 0.24 + aureole * 0.15, 0.0, 1.0)');
 return s;
}

// ART-14C: keep the canonical sky composition, remove undefined GLSL edge ordering and negative-base pow.
export function buildSkyLook(source){
 const replace=(s,a,b)=>{if(s.split(a).length!==2)throw Error('Sky source drift: '+a);return s.replace(a,b)};
 let s=replace(source,'smoothstep(0.00058, 0.00018, distSq)','(1.0 - smoothstep(0.00018, 0.00058, distSq))');
 s=replace(s,'exp(-pow((y - uSunUv.y) / 0.14, 2.0))','exp(-((y - uSunUv.y) / 0.14) * ((y - uSunUv.y) / 0.14))');
 s=replace(s,'smoothstep(0.98, 0.68, x)','(1.0 - smoothstep(0.68, 0.98, x))');
 s=replace(s,'smoothstep(0.54, 0.32, y)','(1.0 - smoothstep(0.32, 0.54, y))');
 return s;
}
