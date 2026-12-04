import {parseDragonRig,deformDragon} from './dragon-fitted-reference.mjs';
import {parsePhoenixRig,deformPhoenix} from './phoenix-fitted-reference.mjs';
import dragonRigRaw from '@animation/creatures/dragonRigData.ts?raw';
import phoenixRigRaw from '@animation/creatures/phoenixRigData.ts?raw';
import dragonArtUrl from '@asset/seasonal/spring-2027/dragon/dragon-artwork-v243-hero.webp?url';
import phoenixArtUrl from '@asset/seasonal/spring-2027/phoenix/phoenix-artwork-v255-hero.webp?url';
const repo=new URL('../../../../../',import.meta.url);
const rawRigs={'animation/creatures/dragonRigData.ts':dragonRigRaw,'animation/creatures/phoenixRigData.ts':phoenixRigRaw};
const artUrls={'asset/seasonal/spring-2027/dragon/dragon-artwork-v243-hero.webp':dragonArtUrl,'asset/seasonal/spring-2027/phoenix/phoenix-artwork-v255-hero.webp':phoenixArtUrl};
const el=id=>document.getElementById(id),canvas=el('view'),gl=canvas.getContext('webgl',{alpha:false,antialias:true,premultipliedAlpha:false,preserveDrawingBuffer:true});
const info=el('info');
if(!gl){info.textContent='WebGL không khả dụng';throw Error('WebGL unavailable')}
const checked=async(path,kind='text')=>{
 if(kind==='text'&&rawRigs[path])return rawRigs[path];
 const r=await fetch(new URL(path,repo));if(!r.ok)throw Error(path+' HTTP '+r.status);return r[kind]();
};
const audit=await (await fetch('./existing-rig-audit.json')).json();
const config={
 dragon:{rig:'animation/creatures/dragonRigData.ts',parse:parseDragonRig,pose:(m,p,a)=>deformDragon(m,audit.dragon.spinePx,p,a),stride:12,size:[1200,645],amp:.16,art:audit.dragon.art},
 phoenix:{rig:'animation/creatures/phoenixRigData.ts',parse:parsePhoenixRig,pose:deformPhoenix,stride:14,size:[887,498],amp:0.16,art:audit.phoenix.art}
};
function shader(type,source){const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s}
const vs=shader(gl.VERTEX_SHADER,'attribute vec2 p;attribute vec2 uv;varying vec2 v;uniform vec2 size;uniform float scale;uniform vec2 offset;void main(){v=uv;vec2 q=(p*scale+offset)/size;gl_Position=vec4(q.x*2.0-1.0,1.0-q.y*2.0,0.0,1.0);}');
const fs=shader(gl.FRAGMENT_SHADER,'precision mediump float;varying vec2 v;uniform sampler2D tex;uniform float wire;void main(){gl_FragColor=wire>0.5?vec4(.1,.8,.8,.45):texture2D(tex,v);}');
const program=gl.createProgram();gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));gl.useProgram(program);
const u=n=>gl.getUniformLocation(program,n),pbuf=gl.createBuffer(),uvbuf=gl.createBuffer(),ibuf=gl.createBuffer(),wbuf=gl.createBuffer(),texture=gl.createTexture();
gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,texture);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.uniform1i(u('tex'),0);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
const attr=(name,buf)=>{const loc=gl.getAttribLocation(program,name);gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,2,gl.FLOAT,false,0,0)};
let model=null,token=0,playing=false,clock=0,prev=0,raf=0;
function stop(){playing=false;cancelAnimationFrame(raf);prev=0;el('play').textContent='Phát'}
async function load(){
 stop();model=null;const seq=++token,c=config[el('animal').value];info.textContent='Đang tải source...';
 try{const mesh=c.parse(await checked(c.rig));const image=new Image();image.src=artUrls[c.art]||new URL(c.art,repo).href;await image.decode();if(seq!==token)return;if(image.naturalWidth!==c.size[0]||image.naturalHeight!==c.size[1])throw Error('Texture size mismatch');gl.bindTexture(gl.TEXTURE_2D,texture);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);
 const uv=[];for(let i=0;i<mesh.verts.length;i+=c.stride)uv.push(mesh.verts[i],mesh.verts[i+1]);gl.bindBuffer(gl.ARRAY_BUFFER,uvbuf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(uv),gl.STATIC_DRAW);
 const idx=new Uint16Array(mesh.indices);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ibuf);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,idx,gl.STATIC_DRAW);const lines=[];for(let i=0;i<idx.length;i+=3)lines.push(idx[i],idx[i+1],idx[i+1],idx[i+2],idx[i+2],idx[i]);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,wbuf);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(lines),gl.STATIC_DRAW);
 model={c,mesh,idx,lines};draw();
 }catch(e){if(seq===token)info.textContent='Không tải được source: '+e.message}
}
function draw(){const hex=el('bg').value.slice(1);gl.clearColor(...[0,2,4].map(i=>parseInt(hex.slice(i,i+2),16)/255),1);gl.clear(gl.COLOR_BUFFER_BIT);if(!model)return;const {c,mesh,idx,lines}=model,phase=Number(el('phase').value),amp=el('rest').checked?0:c.amp,pose=c.pose(mesh,phase,amp);const scale=Math.min((canvas.width-180)/c.size[0],(canvas.height-180)/c.size[1]);gl.viewport(0,0,canvas.width,canvas.height);gl.uniform2f(u('size'),canvas.width,canvas.height);gl.uniform1f(u('scale'),scale);gl.uniform2f(u('offset'),(canvas.width-c.size[0]*scale)/2,(canvas.height-c.size[1]*scale)/2);gl.bindBuffer(gl.ARRAY_BUFFER,pbuf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(pose.vertices.flat()),gl.DYNAMIC_DRAW);attr('p',pbuf);attr('uv',uvbuf);gl.uniform1f(u('wire'),0);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ibuf);gl.drawElements(gl.TRIANGLES,idx.length,gl.UNSIGNED_SHORT,0);if(el('wire').checked){gl.uniform1f(u('wire'),1);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,wbuf);gl.drawElements(gl.LINES,lines.length,gl.UNSIGNED_SHORT,0)}
 info.textContent=el('animal').value+' | '+pose.vertices.length+' vertices | '+idx.length/3+' triangles | pha '+phase.toFixed(3)+' | biên độ '+amp+' rad\nTexture gốc: '+c.art+'\nChỉ ứng viên biến dạng 2D; không chứng minh bay thật hoặc góc nhìn bị khuất.';
}
function tick(now){if(!playing)return;if(prev)clock+=Math.min(.05,(now-prev)/1000)*.5;prev=now;el('phase').value=String(clock%1);draw();raf=requestAnimationFrame(tick)}
el('play').onclick=()=>{if(playing){stop();return}if(!model)return;clock=Number(el('phase').value);playing=true;el('play').textContent='Dừng';raf=requestAnimationFrame(tick)};
el('animal').onchange=load;for(const id of ['bg','wire','rest','phase'])el(id).oninput=draw;document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();stop();info.textContent='WebGL context lost; reload preview để kiểm tra lại'});await load();
