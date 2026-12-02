// PREP-20: registration of the actual current textured relief, not a closed roof volume.
export function reliefPoint(c,px,py){
 const {width:w,height:h,segX:n,segY:m,center}=c.mesh;
 const u=px/c.image.width,v=py/c.image.height;
 if(!Number.isFinite(u)||!Number.isFinite(v)||u<0||u>1||v<0||v>1)throw Error('pixel outside image');
 const i=Math.min(n-1,Math.floor(u*n)),j=Math.min(m-1,Math.floor(v*m)),a=u*n-i,b=v*m-j;
 function vertex(i,j){const lx=2*i/n-1,ly=1-2*j/m;
  const z=(1-Math.min(1,lx*lx))*.85+(ly>.1?lx*lx*.55:0)+(ly<-.45?(1-Math.min(1,lx*lx*2.2))*.45:0);
  return [center[0]+lx*w/2,center[1]+ly*h/2,center[2]+z];}
 // Three PlaneGeometry triangles (a,b,d) and (b,c,d); diagonal from top-right to bottom-left.
 const p=vertex(i,j),q=vertex(i,j+1),r=vertex(i+1,j),s=vertex(i+1,j+1);
 return p.map((x,k)=>a+b<=1?x*(1-a-b)+q[k]*b+r[k]*a:q[k]*(1-a)+r[k]*(1-b)+s[k]*(a+b-1));
}
const sub=(a,b)=>a.map((x,i)=>x-b[i]),dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),norm=a=>{const l=Math.hypot(...a);return a.map(x=>x/l);},cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
export function camera(c,preset,w,h){
 const pos=c.camera.pos.slice(),target=c.camera.target.slice();
 if(preset==='left'||preset==='right'){const d=preset==='left'?-2.4:2.4;pos[0]+=d;pos[1]+=.1;target[0]+=d;}
 else if(preset==='elevated'){pos[0]+=.6;pos[1]+=3.6;pos[2]+=1.5;target[1]-=.7;}
 else if(preset!=='center')throw Error('unknown preset');
 const f=norm(sub(target,pos)),r=norm(cross(f,[0,1,0])),up=cross(r,f),tan=Math.tan(c.camera.fov*Math.PI/360),aspect=Math.max(.5,w/h);
 return p=>{const d=sub(p,pos),z=dot(d,f);if(z<=.1)throw Error('point behind camera');return [(1+dot(d,r)/(z*tan*aspect))*w/2,(1-dot(d,up)/(z*tan))*h/2];};
}
export function modelToWorld(c,p){const a=reliefPoint(c,...c.perchPixel);return a.map((x,i)=>x+c.scale*(p[i]-c.modelContact[i]));}
export function upperEnvelope(line,x){
 let top=Infinity;
 for(let i=1;i<line.length;i++){const [a,b]=line[i-1],[d,e]=line[i];if(x<Math.min(a,d)||x>Math.max(a,d))continue;top=Math.min(top,a===d?Math.min(b,e):b+(e-b)*(x-a)/(d-a));}
 return Number.isFinite(top)?top:null;
}
export function registration(c){
 const world=reliefPoint(c,...c.perchPixel),legacyUV=[(c.legacyRoof[0]-c.mesh.center[0])/c.mesh.width*c.image.width+c.image.width/2,(c.mesh.center[1]-c.legacyRoof[1])/c.mesh.height*c.image.height+c.image.height/2];
 const views=[];
 for(const [w,h] of [[1440,900],[1920,1080],[1280,720]])for(const preset of ['center','left','right','elevated']){
  const project=camera(c,preset,w,h),a=project(world),b=project(c.legacyRoof);
  views.push({w,h,preset,perch:a,legacy:b,deltaPx:Math.hypot(...sub(a,b)),visible:a[0]>=0&&a[0]<=w&&a[1]>=0&&a[1]<=h});
 }
 return {world,legacyUV,views};
}
export function makeSilhouetteAudit(c,w=1440,h=900,preset='center'){
 const project=camera(c,preset,w,h),line=c.upperRoofSilhouette.map(p=>project(reliefPoint(c,...p))),anchor=reliefPoint(c,...c.perchPixel);
 const world=p=>anchor.map((x,i)=>x+c.scale*(p[i]-c.modelContact[i]));
 const stats={preset,w,h,samples:0,nonLegOverlapSamples:0,legOverlapAfterReleaseSamples:0,maxNonLegOverlapPx:0,firstNonLegOverlapSec:null,byGroup:{}};
 return {stats,visit(t,groups){let nonLeg=false,leg=false;stats.samples++;
  for(const group of groups){const isLeg=group.name.startsWith('Phoenix_ProceduralLegs'),s=stats.byGroup[group.name]??={maxBelowPx:0,overlapSamples:0};let hit=false;
   for(const p of group.points){const [x,y]=project(world(p)),top=upperEnvelope(line,x);if(top===null||y-top<=2)continue;
    hit=true;s.maxBelowPx=Math.max(s.maxBelowPx,y-top);if(isLeg){if(t>1.45+.05)leg=true;}else{nonLeg=true;stats.maxNonLegOverlapPx=Math.max(stats.maxNonLegOverlapPx,y-top);}
   }if(hit)s.overlapSamples++;
  }if(nonLeg){stats.nonLegOverlapSamples++;if(stats.firstNonLegOverlapSec===null)stats.firstNonLegOverlapSec=t;}if(leg)stats.legOverlapAfterReleaseSamples++;
 }};
}
