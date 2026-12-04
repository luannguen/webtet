// Real-website Three.js overlay comparing Baseline ridge-solid proxy vs Forma pavilion-roof-candidate.glb
// over the actual HeroLandscapePass Dinh Lang relief with canonical Phoenix perched at t=0.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { HeroLandscapePass } from '@/ui/scene/HeroLandscapePass.ts';
import { createSceneConfig } from '@animation/engine/sceneConfig.ts';
import { TimelineController } from '@animation/engine/TimelineController.ts';
import { reliefPoint } from '../../phoenix-roof-registration-265/roof-registration.mjs';
import fit from '../../phoenix-ankle-clearance-265/fit.json';
import baselineProxy from '../../phoenix-roof-solid-266/ridge-solid-candidate.json';
import formaRoofUrl from '../candidates/pavilion-roof-candidate.glb?url';
import phoenixUrl from '../../phoenix-junction-correction-266/phoenix-junction-corrected-266.glb?url';

try {
  // Real-website Three.js overlay comparing Baseline ridge-solid proxy vs Forma pavilion-roof-candidate.glb
  const params = new URLSearchParams(location.search);
  const preset = params.get('preset') || 'center'; // center | left | right | elevated | zoom
  const mode = params.get('mode') || 'both'; // both | forma | baseline | art
  const timeSec = Number(params.get('t') ?? '0');

  const canvas = document.getElementById('webgl');
  const hud = document.getElementById('hud');
  const W = window.innerWidth || 1440;
  const H = window.innerHeight || 900;

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  renderer.setSize(W, H, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;

  let landscapeReady = false;
  const landscape = new HeroLandscapePass(renderer, W, H, () => { landscapeReady = true; });
  const timeline = new TimelineController(30);

  const perchWorld = reliefPoint(fit, ...fit.perchPixel);
  const contactVec = new THREE.Vector3(...perchWorld);
  const modelContactVec = new THREE.Vector3(...fit.modelContact).multiplyScalar(fit.scale);

  // Add dedicated directional/hemisphere lighting for the 3D overlay meshes in landscape.scene
  const hemi = new THREE.HemisphereLight(0xffe3af, 0x56342c, 2.2);
  const key = new THREE.DirectionalLight(0xffd3a0, 3.0);
  key.position.set(-4, 7, 7);
  landscape.scene.add(hemi, key);

  // 1. Baseline ridge-solid-candidate.json wireframe (cyan)
  const baseGeo = new THREE.BufferGeometry();
  const basePos = new Float32Array(baselineProxy.vertices.flat());
  baseGeo.setAttribute('position', new THREE.BufferAttribute(basePos, 3));
  baseGeo.setIndex(baselineProxy.triangles.flat());
  baseGeo.computeVertexNormals();
  const baseWireMat = new THREE.MeshBasicMaterial({ color: 0x00e5ff, wireframe: true, transparent: true, opacity: 0.92, depthTest: true });
  const baseMesh = new THREE.Mesh(baseGeo, baseWireMat);
  baseMesh.renderOrder = 22;
  baseMesh.visible = mode === 'both' || mode === 'baseline';
  landscape.scene.add(baseMesh);

  // 2. Forma pavilion-roof-candidate.glb positioned at exact perchWorld
  const loader = new GLTFLoader();
  const [formaGltf, phoenixGltf] = await Promise.all([
    loader.loadAsync(formaRoofUrl),
    loader.loadAsync(phoenixUrl),
  ]);

  const formaGroup = formaGltf.scene;
  formaGroup.position.copy(contactVec);
  formaGroup.traverse((o) => {
    if (!o.isMesh) return;
    const orig = o.material;
    o.material = orig.clone();
    o.material.transparent = true;
    o.material.opacity = mode === 'forma' ? 0.84 : 0.62;
    o.renderOrder = 20;
    const wire = new THREE.LineSegments(
      new THREE.EdgesGeometry(o.geometry, 18),
      new THREE.LineBasicMaterial({ color: 0xffd166, transparent: true, opacity: 0.80 })
    );
    wire.renderOrder = 21;
    o.add(wire);
  });
  formaGroup.visible = mode === 'both' || mode === 'forma';
  landscape.scene.add(formaGroup);

  // 3. Canonical Phoenix GLB perched at exact registered anchor & sampled clip time
  const phxModel = phoenixGltf.scene;
  phxModel.scale.setScalar(fit.scale);
  phxModel.position.copy(contactVec).sub(modelContactVec);
  phxModel.traverse((o) => { if (o.isMesh) { o.frustumCulled = false; o.renderOrder = 25; } });
  landscape.scene.add(phxModel);
  const mixer = new THREE.AnimationMixer(phxModel);
  const clip = phoenixGltf.animations.at(-1);
  const action = mixer.clipAction(clip);
  action.play();
  mixer.setTime(timeSec);
  phxModel.updateMatrixWorld(true);

  const waitStart = performance.now();
  while (!landscapeReady && performance.now() - waitStart < 4000) {
    await new Promise((r) => setTimeout(r, 50));
  }

  const camMap = { center: 'default', left: 'left', right: 'right', elevated: 'elevated' };
  landscape.setCameraPreset(preset === 'zoom' ? 'default' : (camMap[preset] || 'default'));

  const config = createSceneConfig('high', true);
  config.parallax.mouseEnabled = false;
  config.parallax.scrollEnabled = false;
  config.layers.clouds = false;
  landscape.update({
    nowMs: timeSec * 1000, dtSec: 0, wallDtSec: 0, elapsedSec: timeSec,
    timeline: timeline.evaluate(timeSec),
    pointer: { normalizedX: 0, normalizedY: 0, viewportX: 50, viewportY: 50, velocityX: 0, velocityY: 0, isInsideHero: false, isActive: false },
    viewport: { width: W, height: H, isMobile: false, isTablet: false, hasFinePointer: false, devicePixelRatio: 1 },
    heroExitProgress: 0, config, isReducedMotion: false,
  });

  if (preset === 'zoom') {
    landscape.camera.fov = 26;
    landscape.camera.position.set(perchWorld[0] - 1.35, perchWorld[1] + 0.35, perchWorld[2] + 5.6);
    landscape.camera.lookAt(perchWorld[0] - 1.05, perchWorld[1] - 0.18, perchWorld[2]);
    landscape.camera.updateProjectionMatrix();
  } else {
    const pos = fit.camera.pos.slice();
    const target = fit.camera.target.slice();
    if (preset === 'left') { pos[0] -= 2.4; pos[1] += 0.1; target[0] -= 2.4; }
    else if (preset === 'right') { pos[0] += 2.4; pos[1] += 0.1; target[0] += 2.4; }
    else if (preset === 'elevated') { pos[0] += 0.6; pos[1] += 3.6; pos[2] += 1.5; target[1] -= 0.7; }
    landscape.camera.fov = fit.camera.fov;
    landscape.camera.position.set(...pos);
    landscape.camera.lookAt(...target);
    landscape.camera.updateProjectionMatrix();
  }

  renderer.render(landscape.scene, landscape.camera);
  hud.innerHTML =
    `<strong>LX-FORMA-01 Pavilion Overlay</strong> | preset=<b>${preset}</b> | mode=<b>${mode}</b> | t=${timeSec.toFixed(2)}s<br>` +
    `<span class="dot" style="background:#00e5ff"></span>Baseline ridge proxy (86 tris) &nbsp; ` +
    `<span class="dot" style="background:#ffd166"></span>Forma roof candidate (2,552 tris, watertight GLB)`;

  window.__OVERLAY_READY__ = { preset, mode, timeSec, landscapeReady, drawCalls: renderer.info.render.calls, triangles: renderer.info.render.triangles };
} catch (err) {
  window.__OVERLAY_ERROR__ = String(err?.stack || err);
  document.getElementById('hud').textContent = 'ERR: ' + String(err?.message || err);
}
