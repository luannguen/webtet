import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { ASSET_REGISTRY } from '@asset/assetRegistry';
import type { EditionSlug } from '@/services/types';

interface GiftBox3DCanvasProps {
  editionId: EditionSlug;
  openProgress: number; // 0..1
  tiltXDeg: number;
  tiltYDeg: number;
  isMotionActive: boolean;
  selectedSpecialtyId?: string | null;
  onSelectSpecialty?: (specialtyId: string) => void;
  onReady?: () => void;
  onError?: () => void;
}

const EDITION_OPEN_RAD: Record<EditionSlug, number> = {
  'son-son': -1.71,
  'ngoc-bich': -1.71,
  'hoang-kim': -1.71,
  'tram-huong': -1.71,
};

const EDITION_SCALE: Record<EditionSlug, number> = {
  'son-son': 0.92,
  'ngoc-bich': 0.88,
  'hoang-kim': 0.84,
  'tram-huong': 0.80,
};

function disposeObjectTree(root: THREE.Object3D): void {
  root.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.geometry?.dispose();
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const m of mats) {
        if (!m) continue;
        const std = m as THREE.MeshStandardMaterial;
        std.map?.dispose();
        std.normalMap?.dispose();
        std.roughnessMap?.dispose();
        std.metalnessMap?.dispose();
        std.aoMap?.dispose();
        std.emissiveMap?.dispose();
        m.dispose();
      }
    }
  });
}

/**
 * LX-V2-06A Production Three.js Interactive 3D Gift Hamper Renderer.
 * - Loads canonical per-edition Blender 5.3 GLB (6 / 8 / 10 / 12 fitted specialties inside hollow box & velvet tray).
 * - Calibrated PMREM RoomEnvironment + museum 3-point key/fill/rim + ACESFilmic tone mapping (zero harsh lid glare!).
 * - Real hinged opening around BoxLidHinge with gravity-compensated JadeConicalCharm pendulum.
 * - Two-way specialty inspection by catalog ID (click/hover 3D vessels <-> HTML specialty list).
 * - Offscreen & hidden-tab pause, stale async load guard, context-lost fallback, full GPU resource disposal.
 */
export const GiftBox3DCanvas: React.FC<GiftBox3DCanvasProps> = ({
  editionId,
  openProgress,
  tiltXDeg,
  tiltYDeg,
  isMotionActive,
  selectedSpecialtyId = null,
  onSelectSpecialty,
  onReady,
  onError,
}) => {
  const hostRef = useRef<HTMLDivElement>(null);
  const [hasWebGLError, setHasWebGLError] = useState(false);
  const [loadedEdition, setLoadedEdition] = useState<EditionSlug | 'loading'>('loading');

  const openTargetRef = useRef(openProgress);
  const tiltRef = useRef({ x: tiltXDeg, y: tiltYDeg });
  const motionRef = useRef(isMotionActive);
  const selectedIdRef = useRef<string | null>(selectedSpecialtyId);
  const onSelectRef = useRef(onSelectSpecialty);
  const onReadyRef = useRef(onReady);
  const onErrorRef = useRef(onError);

  openTargetRef.current = openProgress;
  tiltRef.current = { x: tiltXDeg, y: tiltYDeg };
  motionRef.current = isMotionActive;
  selectedIdRef.current = selectedSpecialtyId;
  onSelectRef.current = onSelectSpecialty;
  onReadyRef.current = onReady;
  onErrorRef.current = onError;

  const editionSceneRef = useRef<{
    rootGroup: THREE.Group;
    currentModel: THREE.Object3D | null;
    lidHinge: THREE.Object3D | null;
    charmPivot: THREE.Object3D | null;
    specialtyNodes: Map<string, { node: THREE.Object3D; baseY: number; meshes: THREE.Mesh[] }>;
    loadToken: number;
    loader: GLTFLoader;
    editionId: EditionSlug;
    renderNow: () => void;
  } | null>(null);

  // Swap per-edition Blender GLB cleanly when editionId changes (guarded against stale completions)
  useEffect(() => {
    const state = editionSceneRef.current;
    if (!state) return;
    state.editionId = editionId;
    const token = ++state.loadToken;
    const url = ASSET_REGISTRY.models3D.giftBoxEditions[editionId] ?? ASSET_REGISTRY.models3D.giftBox;
    setLoadedEdition('loading');

    state.loader.load(
      url,
      (gltf) => {
        if (!editionSceneRef.current || editionSceneRef.current.loadToken !== token) {
          disposeObjectTree(gltf.scene);
          return;
        }
        if (state.currentModel) {
          state.rootGroup.remove(state.currentModel);
          disposeObjectTree(state.currentModel);
        }

        const model = gltf.scene;
        const sc = EDITION_SCALE[editionId] ?? 0.9;
        model.scale.setScalar(sc);
        model.position.set(0, -0.44, 0);

        let lidHinge: THREE.Object3D | null = null;
        let charmPivot: THREE.Object3D | null = null;
        const specialtyNodes = new Map<string, { node: THREE.Object3D; baseY: number; meshes: THREE.Mesh[] }>();

        model.traverse((obj) => {
          if (obj.name === 'BoxLidHinge') lidHinge = obj;
          if (obj.name === 'JadeConicalCharm') charmPivot = obj;
          if (obj.name.startsWith('Specialty__')) {
            const specId = obj.name.slice('Specialty__'.length);
            const meshes: THREE.Mesh[] = [];
            obj.traverse((child) => {
              if (child instanceof THREE.Mesh) {
                child.userData.specialtyId = specId;
                // Clone material per specialty so highlight emissive never bleeds across vessels
                if (Array.isArray(child.material)) {
                  child.material = child.material.map((m) => m.clone());
                } else if (child.material) {
                  child.material = child.material.clone();
                }
                meshes.push(child);
              }
            });
            specialtyNodes.set(specId, { node: obj, baseY: obj.position.y, meshes });
          }
          if (obj instanceof THREE.Mesh && obj.material instanceof THREE.MeshStandardMaterial) {
            obj.material.envMapIntensity = obj.material.metalness > 0.5 ? 1.02 : 0.42;
          }
        });

        const initLidRad = openTargetRef.current * (EDITION_OPEN_RAD[editionId] ?? -1.71);
        if (lidHinge) (lidHinge as THREE.Object3D).rotation.x = initLidRad;
        if (charmPivot) (charmPivot as THREE.Object3D).rotation.x = -initLidRad;

        state.currentModel = model;
        state.lidHinge = lidHinge;
        state.charmPivot = charmPivot;
        state.specialtyNodes = specialtyNodes;
        state.rootGroup.add(model);
        state.renderNow();
        setLoadedEdition(editionId);
        onReadyRef.current?.();
      },
      undefined,
      () => {
        if (editionSceneRef.current?.loadToken === token) {
          setHasWebGLError(true);
          onErrorRef.current?.();
        }
      },
    );
  }, [editionId]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    let renderer: THREE.WebGLRenderer | null = null;
    try {
      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setHasWebGLError(true);
      onErrorRef.current?.();
      return;
    }

    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const initW = host.clientWidth || 400;
    const initH = host.clientHeight || 400;
    renderer.setPixelRatio(dpr);
    renderer.setSize(initW, initH);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.86;
    host.appendChild(renderer.domElement);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setHasWebGLError(true);
      onErrorRef.current?.();
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost, false);

    const scene = new THREE.Scene();

    // Calibrated PMREM soft studio environment for realistic brushed brass & lacquer speculars
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;

    const camera = new THREE.PerspectiveCamera(34, initW / initH, 0.1, 40);
    camera.position.set(1.25, 2.28, 5.15);
    camera.lookAt(0, 0.34, 0.04);

    // Restrained studio 3-point lighting (deep rich crimson lacquer & velvety champagne silk, zero glare!)
    const hemi = new THREE.HemisphereLight(0xfff2da, 0x2f0507, 0.52);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff0d4, 1.32);
    keyLight.position.set(2.8, 4.6, 3.8);
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xffdaa8, 0.64);
    fillLight.position.set(-3.4, 2.8, 2.4);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0xe9b84d, 0.84);
    rimLight.position.set(0.2, 3.4, -3.2);
    scene.add(rimLight);

    // Subtle warm tray illumination that gently opens inside the box without burning out silk lining
    const innerTrayLight = new THREE.PointLight(0xffd98c, 0, 4.2, 1.8);
    innerTrayLight.position.set(0, 0.85, 0.35);
    scene.add(innerTrayLight);

    const rootGroup = new THREE.Group();
    scene.add(rootGroup);

    const loader = new GLTFLoader();
    const state = {
      rootGroup,
      currentModel: null as THREE.Object3D | null,
      lidHinge: null as THREE.Object3D | null,
      charmPivot: null as THREE.Object3D | null,
      specialtyNodes: new Map<string, { node: THREE.Object3D; baseY: number; meshes: THREE.Mesh[] }>(),
      loadToken: 0,
      loader,
      editionId,
      renderNow: () => {
        if (!disposed && renderer) renderer.render(scene, camera);
      },
    };
    editionSceneRef.current = state;

    // Trigger initial load for current edition
    const initToken = ++state.loadToken;
    const initUrl = ASSET_REGISTRY.models3D.giftBoxEditions[editionId] ?? ASSET_REGISTRY.models3D.giftBox;
    loader.load(
      initUrl,
      (gltf) => {
        if (disposed || state.loadToken !== initToken) {
          disposeObjectTree(gltf.scene);
          return;
        }
        const model = gltf.scene;
        model.scale.setScalar(EDITION_SCALE[editionId] ?? 0.9);
        model.position.set(0, -0.44, 0);
        model.traverse((obj) => {
          if (obj.name === 'BoxLidHinge') state.lidHinge = obj;
          if (obj.name === 'JadeConicalCharm') state.charmPivot = obj;
          if (obj.name.startsWith('Specialty__')) {
            const specId = obj.name.slice('Specialty__'.length);
            const meshes: THREE.Mesh[] = [];
            obj.traverse((child) => {
              if (child instanceof THREE.Mesh) {
                child.userData.specialtyId = specId;
                if (Array.isArray(child.material)) {
                  child.material = child.material.map((m) => m.clone());
                } else if (child.material) {
                  child.material = child.material.clone();
                }
                meshes.push(child);
              }
            });
            state.specialtyNodes.set(specId, { node: obj, baseY: obj.position.y, meshes });
          }
          if (obj instanceof THREE.Mesh && obj.material instanceof THREE.MeshStandardMaterial) {
            obj.material.envMapIntensity = obj.material.metalness > 0.5 ? 1.02 : 0.42;
          }
        });
        const initLidRad = openTargetRef.current * (EDITION_OPEN_RAD[editionId] ?? -1.71);
        if (state.lidHinge) state.lidHinge.rotation.x = initLidRad;
        if (state.charmPivot) state.charmPivot.rotation.x = -initLidRad;
        state.currentModel = model;
        rootGroup.add(model);
        renderer?.render(scene, camera);
        setLoadedEdition(editionId);
        onReadyRef.current?.();
      },
      undefined,
      () => {
        if (!disposed) {
          setHasWebGLError(true);
          onErrorRef.current?.();
        }
      },
    );

    // Interactive 3D raycast picking for specialty vessels (two-way sync with HTML catalog list!)
    const raycaster = new THREE.Raycaster();
    const ndc = new THREE.Vector2();
    const pickSpecialty = (clientX: number, clientY: number): string | null => {
      if (openTargetRef.current < 0.28 || state.specialtyNodes.size === 0) return null;
      const rect = renderer!.domElement.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return null;
      ndc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      ndc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(ndc, camera);
      const targets: THREE.Object3D[] = [];
      for (const entry of state.specialtyNodes.values()) {
        targets.push(...entry.meshes);
      }
      const hits = raycaster.intersectObjects(targets, false);
      if (hits.length > 0) {
        const hitId = hits[0].object.userData.specialtyId as string | undefined;
        return hitId ?? null;
      }
      return null;
    };

    const handleCanvasClick = (e: MouseEvent) => {
      const id = pickSpecialty(e.clientX, e.clientY);
      if (id) {
        e.stopPropagation();
        onSelectRef.current?.(id);
      }
    };
    const handleCanvasMove = (e: PointerEvent) => {
      const id = pickSpecialty(e.clientX, e.clientY);
      renderer!.domElement.style.cursor = id ? 'pointer' : 'inherit';
    };
    renderer.domElement.addEventListener('click', handleCanvasClick);
    renderer.domElement.addEventListener('pointermove', handleCanvasMove, { passive: true });

    // ResizeObserver avoids window-resize misses inside responsive grids
    const ro = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry || !renderer) return;
      const w = Math.max(180, Math.round(entry.contentRect.width));
      const h = Math.max(180, Math.round(entry.contentRect.height));
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    ro.observe(host);

    // Pause rendering automatically when scrolled out of viewport or tab is hidden!
    let isInView = true;
    const io = new IntersectionObserver(
      (entries) => {
        isInView = Boolean(entries[0]?.isIntersecting);
      },
      { rootMargin: '120px' },
    );
    io.observe(host);

    let disposed = false;
    let rafId = 0;
    let currentOpen = openTargetRef.current;
    let lastMs = performance.now();
    let elapsed = 0;

    const animate = (nowMs: number) => {
      if (disposed || !renderer) return;
      rafId = window.requestAnimationFrame(animate);
      if (document.hidden || !isInView) {
        lastMs = nowMs;
        return;
      }

      const dt = Math.min(1 / 30, Math.max(0.001, (nowMs - lastMs) / 1000));
      lastMs = nowMs;
      if (motionRef.current) elapsed += dt;

      const alpha = 1 - Math.exp(-dt * 8.5);
      currentOpen += (openTargetRef.current - currentOpen) * alpha;
      const maxOpenRad = EDITION_OPEN_RAD[state.editionId] ?? -1.71;
      const lidRad = currentOpen * maxOpenRad;

      // True hinge opening (zero floating tray!)
      if (state.lidHinge) {
        state.lidHinge.rotation.x = lidRad;
      }

      // Gravity-compensated medallion charm pendulum hanging naturally from open/closed lid
      if (state.charmPivot) {
        state.charmPivot.rotation.x = -lidRad;
        state.charmPivot.rotation.z = motionRef.current ? Math.sin(elapsed * 2.0) * 0.055 : 0;
      }

      // Subtle, realistic inspection highlight ONLY on the actively selected specialty vessel
      const activeSpec = selectedIdRef.current;
      for (const [specId, entry] of state.specialtyNodes.entries()) {
        const isSel = Boolean(activeSpec && specId === activeSpec && currentOpen > 0.3);
        const targetY = entry.baseY + (isSel ? 0.055 : 0);
        entry.node.position.y += (targetY - entry.node.position.y) * alpha;
        const emIntensity = isSel ? 0.22 + (motionRef.current ? Math.sin(elapsed * 4.2) * 0.06 : 0) : 0;
        for (const m of entry.meshes) {
          const mats = Array.isArray(m.material) ? m.material : [m.material];
          for (const mat of mats) {
            if (mat instanceof THREE.MeshStandardMaterial) {
              mat.emissive.setHex(0xe9b84d);
              mat.emissiveIntensity = emIntensity;
            }
          }
        }
      }

      innerTrayLight.intensity = currentOpen * 1.15;

      // Smooth three-quarter closed -> elevated open tray camera transition (handle & full interior always inside viewport!)
      const targetCamX = 1.25 - currentOpen * 0.15;
      const targetCamY = 1.65 + currentOpen * 1.38;
      const targetCamZ = 4.35 + currentOpen * 0.48;
      camera.position.x += (targetCamX - camera.position.x) * alpha;
      camera.position.y += (targetCamY - camera.position.y) * alpha;
      camera.position.z += (targetCamZ - camera.position.z) * alpha;
      camera.lookAt(0, 0.18 + currentOpen * 0.42, 0);

      // Gentle restrained presentation orbit + pointer tilt
      const targetRotX = (tiltRef.current.x * Math.PI) / 180 * (1 - currentOpen * 0.65);
      const targetRotY =
        -0.22 +
        (motionRef.current ? Math.sin(elapsed * 0.55) * 0.08 : 0) +
        ((tiltRef.current.y * Math.PI) / 180) * (1 - currentOpen * 0.45);
      rootGroup.rotation.x += (targetRotX - rootGroup.rotation.x) * alpha;
      rootGroup.rotation.y += (targetRotY - rootGroup.rotation.y) * alpha;

      renderer.render(scene, camera);
    };

    rafId = window.requestAnimationFrame(animate);

    return () => {
      disposed = true;
      editionSceneRef.current = null;
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
      io.disconnect();
      renderer?.domElement.removeEventListener('click', handleCanvasClick);
      renderer?.domElement.removeEventListener('pointermove', handleCanvasMove);
      renderer?.domElement.removeEventListener('webglcontextlost', onContextLost);
      if (state.currentModel) {
        disposeObjectTree(state.currentModel);
      }
      envTex.dispose();
      pmrem.dispose();
      renderer?.dispose();
      if (renderer?.domElement.parentNode === host) {
        host.removeChild(renderer.domElement);
      }
    };
  }, []);

  if (hasWebGLError) {
    return null;
  }

  return (
    <div
      ref={hostRef}
      data-loaded-edition={loadedEdition}
      className="relative h-full w-full"
      aria-label="Mô hình 3D minh họa thiết kế hộp quà Tết Lộc Xuân"
    >
      {loadedEdition === 'loading' && (
        <div className="pointer-events-none absolute inset-x-0 bottom-3 flex justify-center">
          <span className="rounded-full border border-[#E9B84D]/45 bg-[#250305]/90 px-3 py-1 text-[11px] font-medium text-[#FFE4A0]">
            Đang tải mô hình 3D...
          </span>
        </div>
      )}
    </div>
  );
};
