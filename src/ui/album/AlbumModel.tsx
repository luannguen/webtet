import {useEffect,useRef,useState} from 'react';
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
function dispose(root:THREE.Object3D){const seen=new Set<unknown>();root.traverse(obj=>{if(!(obj instanceof THREE.Mesh))return;if(!seen.has(obj.geometry)){seen.add(obj.geometry);obj.geometry.dispose()}for(const mat of Array.isArray(obj.material)?obj.material:[obj.material]){if(seen.has(mat))continue;seen.add(mat);for(const v of Object.values(mat)){if(v instanceof THREE.Texture&&!seen.has(v)){seen.add(v);v.dispose()}}mat.dispose()}})}
export function AlbumModel({url,label}:{url:string;label:string}){
 const host=useRef<HTMLDivElement>(null);const [ready,setReady]=useState(false);
 useEffect(()=>{const el=host.current;if(!el)return;let renderer:THREE.WebGLRenderer;try{renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'})}catch{return}
 let dead=false,root:THREE.Object3D|null=null;
 const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(33,1,.1,100);
 renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;renderer.setPixelRatio(Math.min(1.5,devicePixelRatio||1));renderer.setClearColor(0,0);el.appendChild(renderer.domElement);
 scene.add(new THREE.HemisphereLight(0xffefcd,0x73533f,2.3));const light=new THREE.DirectionalLight(0xffdca3,3);light.position.set(-3,5,4);scene.add(light);
 const render=()=>{if(dead||!root)return;const w=Math.max(1,el.clientWidth),h=Math.max(1,el.clientHeight);camera.aspect=w/h;const d=5.5/Math.min(1,camera.aspect);camera.position.set(d*.55,d*.4,d*.75);camera.lookAt(0,0,0);camera.updateProjectionMatrix();renderer.setSize(w,h);renderer.render(scene,camera)};
 const ro=new ResizeObserver(render);ro.observe(el);
 const lost=(ev:Event)=>{ev.preventDefault();setReady(false)};renderer.domElement.addEventListener('webglcontextlost',lost);
 new GLTFLoader().load(url,g=>{if(dead){dispose(g.scene);return}root=g.scene;const box=new THREE.Box3().setFromObject(root),size=box.getSize(new THREE.Vector3()),center=box.getCenter(new THREE.Vector3());const scale=2.7/Math.max(size.x,size.y,size.z,.001);const pivot=new THREE.Group();root.position.sub(center);pivot.add(root);pivot.scale.setScalar(scale);scene.add(pivot);render();setReady(true)},undefined,()=>{if(!dead)setReady(false)});
 return()=>{dead=true;ro.disconnect();renderer.domElement.removeEventListener('webglcontextlost',lost);if(root)dispose(root);renderer.dispose();renderer.forceContextLoss();renderer.domElement.remove()};
 },[url]);
 return <div ref={host} className="album-live-model" style={{opacity:ready?1:0}} role="img" aria-label={label} data-album-model-ready={ready}/>;
}
