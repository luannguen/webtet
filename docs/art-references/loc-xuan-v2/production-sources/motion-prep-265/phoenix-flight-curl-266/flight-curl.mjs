// ART-08B4d: guarded, reusable extraction of LX-FORMA-01 flight toe curl.
import {prepare} from '../phoenix-full-motion-265/full-motion.mjs';
import {readGLB,writeGLB} from '../phoenix-legs-265/extend-phoenix-legs.mjs';
import {smoother,dot,norm} from '../motion-reference.mjs';
const must=(v,m)=>{if(!v)throw Error(m);};
const qm=(a,b)=>[a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],a[3]*b[3]-dot(a.slice(0,3),b.slice(0,3))];
export function patchFlightCurl(input,rest,{bones=['Toe4.R','Toe4.L'],delta=-.65,start=1.85,ramp=.35}={}){
 must(bones.length>0&&new Set(bones).size===bones.length&&bones.every(n=>['Toe4.R','Toe4.L'].includes(n)),'bones');
 must(Number.isFinite(delta)&&Math.abs(delta)<=.7&&start===1.85&&ramp===.35,'bounds');
 const original=new Uint8Array(input),{g,bin}=readGLB(new Uint8Array(original)),ctx=prepare(original,rest),clip=g.animations.at(-1);
 const allow=new Uint8Array(bin.length),dv=new DataView(bin.buffer,bin.byteOffset,bin.byteLength),changed=[];
 must(clip.name==='Phoenix_Takeoff_Full_Candidate'&&clip.channels.length===34,'clip');
 for(const ch of clip.channels){
  const name=g.nodes[ch.target.node].name;
  if(!bones.includes(name)||ch.target.path!=='rotation')continue;
  const s=clip.samplers[ch.sampler],a=g.accessors[s.output],bv=g.bufferViews[a.bufferView],o=(bv.byteOffset||0)+(a.byteOffset||0),times=ctx.read(s.input).flat(),old=ctx.read(s.output);
  must(a.type==='VEC4'&&a.componentType===5126&&!bv.byteStride&&!a.sparse&&a.count===times.length&&s.interpolation==='LINEAR','layout');
  must(g.animations.flatMap(c=>c.channels.map(h=>c.samplers[h.sampler].output)).filter(i=>i===s.output).length===1,'shared output');
  let prev=null,n=0;
  for(let i=0;i<times.length;i++){
   if(times[i]<=start){prev=old[i];continue;}
   const ang=delta*smoother((times[i]-start)/ramp),q=norm(qm([0,0,Math.sin(ang/2),Math.cos(ang/2)],old[i]));
   if(prev&&dot(prev,q)<0)for(let k=0;k<4;k++)q[k]=-q[k];
   const at=o+i*16;for(let k=0;k<4;k++)dv.setFloat32(at+4*k,q[k],true);allow.fill(1,at,at+16);prev=q;n++;
  }
  changed.push({bone:name,editedKeys:n});
 }
 must(changed.length===bones.length&&changed.every(x=>x.editedKeys>0),'target tracks');
 const before=readGLB(original);
 must(JSON.stringify(g)===JSON.stringify(before.g)&&bin.length===before.bin.length&&before.bin.every((x,i)=>allow[i]||bin[i]===x),'metadata or protected byte drift');
 must(original.every((x,i)=>x===input[i]),'input mutated');
 return {bytes:writeGLB(g,bin),changed,protectedBinaryExact:true,metadataExact:true};
}
