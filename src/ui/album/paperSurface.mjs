// Shared rest-state paper surface profile for the illustrated folio.
// u = 0 at the gutter, 1 at the fore-edge; z is relative depth, not world units.
export function samplePaper(u){
 const x=Math.max(0,Math.min(1,u));
 const hump=.085*Math.sin(Math.PI*x)**1.15;
 const z=.027+.038*x+hump;
 const top=70-43*Math.sin(Math.PI*x*.86)-7*x;
 const bottom=737-52*Math.sin(Math.PI*x*.82)-23*x;
 return {x:800+760*x,z,top,bottom};
}
export function paperFace(side,offset=0){
 const p=Array.from({length:49},(_,i)=>samplePaper(i/48));
 const xy=(s,y)=>[(side==='left'?1600-s.x:s.x).toFixed(2),(s[y]+offset).toFixed(2)].join(' ');
 return 'M'+p.map(s=>xy(s,'top')).join('L')+'L'+p.slice().reverse().map(s=>xy(s,'bottom')).join('L')+'Z';
}
export function paperEdge(side,offset=0){
 const p=Array.from({length:49},(_,i)=>samplePaper(i/48));
 return 'M'+p.map(s=>[(side==='left'?1600-s.x:s.x).toFixed(2),(s.bottom+offset).toFixed(2)].join(' ')).join('L');
}
export function paperLighting(side){
 return Array.from({length:33},(_,i)=>{
  const u=i/32, p=samplePaper(Math.max(0,u-.002)),q=samplePaper(Math.min(1,u+.002));
  const slope=(q.z-p.z)/(Math.min(1,u+.002)-Math.max(0,u-.002));
  const facing=(side==='left'?1:-1)*slope;
  const diffuse=(.87+.43*facing)/Math.sqrt(1+slope*slope);
  const crease=1-.34*Math.exp(-u*20);
  const edge=1-.12*Math.pow(u,11);
  const v=Math.max(.54,Math.min(1.02,(.44+.62*diffuse)*crease*edge));
  return {u,color:'rgb('+[255,241,212].map(c=>Math.round(Math.min(255,c*v))).join(',')+')'};
 });
}
