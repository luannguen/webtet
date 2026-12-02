import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  BLENDER_PRODUCT_FOV_DEG,
  evaluateUnboxingChoreography,
  getQualityRenderScale,
  seasonalEngine,
  UNBOXING_MAX_LID_RAD,
  type UnboxingVisualListener,
} from '@animation/index';
import { ASSET_REGISTRY } from '@asset/assetRegistry';
import type { EditionSlug } from '@/services/types';

interface GiftBox3DCanvasProps {
  editionId: EditionSlug;
  /** Controlled continuous progress (0..1) used when imperative subscribeVisualProgress is absent */
  openProgress: number;
  /** Optional 60fps imperative progress stream from GiftUnboxingStateMachine (zero React re-renders) */
  subscribeVisualProgress?: (fn: UnboxingVisualListener) => () => void;
  /** Optional imperative tilt ref (zero React re-renders) */
  tiltRef?: React.MutableRefObject<{ x: number; y: number }>;
  isMotionActive: boolean;
  selectedSpecialtyId: string | null;
  onSelectSpecialty?: (specialtyId: string) => void;
  onReady?: () => void;
  onError?: () => void;
  className?: string;
}

const EDITION_DIST_SCALE: Record<EditionSlug, number> = {
  'son-son': 1.0,
  'ngoc-bich': 38 / 36,
  'hoang-kim': 40 / 36,
  'tram-huong': 44 / 36,
};

function disposeObjectTree(root: THREE.Object3D): void {
  root.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.geometry?.dispose();
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const m of mats) {
        if (!m) continue;
        for (const val of Object.values(m)) {
          if (val && typeof val === 'object' && 'isTexture' in val && typeof (val as THREE.Texture).dispose === 'function') {
            (val as THREE.Texture).dispose();
          }
        }
        m.dispose();
      }
    }
  });
}

/**
 * LX-V2-UNBOX-01 + PRODUCT-01 Interactive 3D Gift Hamper Viewer.
 * - ZERO separate requestAnimationFrame loop: renders exclusively via the single
 *   `seasonalEngine.subscribeFrame(...)` clock + immediate on-demand render on prop/load changes.
 * - ZERO double GLB load on initial mount (single edition-load effect with stale-token disposal).
 * - ZERO competing double damping on `openProgress`: consumes authoritative continuous 0..1 progress
 *   directly via `evaluateUnboxingChoreography(p)` driving `BrassClaspLatch`, `BoxLidHinge`,
 *   gravity-plumb `JadeConicalCharm` with pendulum velocity inertia, warm seam light & matched camera arc.
 * - Uses quality-aware `getQualityRenderScale` from `renderBudget.ts` and clean WebGL context-loss recovery.
 */
export const GiftBox3DCanvas: React.FC<GiftBox3DCanvasProps> = ({
  editionId,
  openProgress,
  subscribeVisualProgress,
  tiltRef: externalTiltRef,
  isMotionActive,
  selectedSpecialtyId,
  onSelectSpecialty,
  onReady,
  onError,
  className = '',
}) => {
  const hostRef = useRef<HTMLDivElement>(null);
  const [viewerState, setViewerState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [loadedEdition, setLoadedEdition] = useState<string>('loading');

  const progressRef = useRef(openProgress);
  const lidAngVelRef = useRef(0);
  const motionRef = useRef(isMotionActive);
  const selectedIdRef = useRef(selectedSpecialtyId);
  const onSelectRef = useRef(onSelectSpecialty);
  const onReadyRef = useRef(onReady);
  const onErrorRef = useRef(onError);

  if (!subscribeVisualProgress) {
    progressRef.current = openProgress;
  }
  motionRef.current = isMotionActive;
  selectedIdRef.current = selectedSpecialtyId;
  onSelectRef.current = onSelectSpecialty;
  onReadyRef.current = onReady;
  onErrorRef.current = onError;

  const sceneCtlRef = useRef<{
    renderer: THREE.WebGLRenderer;
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    rootGroup: THREE.Group;
    innerTrayLight: THREE.PointLight;
    currentModel: THREE.Object3D | null;
    lidHinge: THREE.Object3D | null;
    claspLatch: THREE.Object3D | null;
    charmPivot: THREE.Object3D | null;
    specialtyNodes: Map<string, { node: THREE.Object3D; baseY: number; meshes: THREE.Mesh[] }>;
    loadToken: number;
    loader: GLTFLoader;
    editionId: EditionSlug;
    isInView: boolean;
    pendulumAngle: number;
    pendulumVel: number;
    elapsed: number;
    applyAndRender: (dtSec: number) => void;
  } | null>(null);

  // 1. Mount WebGL renderer & subscribe strictly to single seasonalEngine clock (ZERO separate rAF!)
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
      setViewerState('error');
      onErrorRef.current?.();
      return;
    }

    const computeScale = () => {
      const q = seasonalEngine.getConfig().quality;
      const scale = getQualityRenderScale(q, window.devicePixelRatio || 1);
      return scale > 0 ? scale : Math.min(1.25, window.devicePixelRatio || 1);
    };

    let appliedScale = computeScale();
    let stageW = Math.max(200, host.clientWidth || 400);
    let stageH = Math.max(200, host.clientHeight || 400);
    renderer.setPixelRatio(appliedScale);
    renderer.setSize(stageW, stageH);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.68;
    host.appendChild(renderer.domElement);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setViewerState('error');
      onErrorRef.current?.();
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost, false);

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;

    // Exact 35.6378 deg FOV matching Blender 56mm / 36mm sensor so strip <-> 3D switch has 0% scale pop!
    const camera = new THREE.PerspectiveCamera(BLENDER_PRODUCT_FOV_DEG, stageW / stageH, 0.1, 40);

    // Calibrated warm imperial dawn 3-point studio lighting (deep crimson lacquer & velvet matching Cycles renders!)
    const hemi = new THREE.HemisphereLight(0xffdfaa, 0x120102, 0.12);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xffeed0, 2.15);
    keyLight.position.set(3.2, 4.6, 3.1);
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xffc985, 0.22);
    fillLight.position.set(-3.5, 2.3, 2.9);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0xf2be54, 1.25);
    rimLight.position.set(0.2, 3.4, -3.8);
    scene.add(rimLight);

    const innerTrayLight = new THREE.PointLight(0xffd678, 0, 4.2, 1.8);
    innerTrayLight.position.set(0, 1.12, 0.15);
    scene.add(innerTrayLight);

    const rootGroup = new THREE.Group();
    scene.add(rootGroup);

    let disposed = false;

    const ctl = {
      renderer,
      scene,
      camera,
      rootGroup,
      innerTrayLight,
      currentModel: null as THREE.Object3D | null,
      lidHinge: null as THREE.Object3D | null,
      claspLatch: null as THREE.Object3D | null,
      charmPivot: null as THREE.Object3D | null,
      specialtyNodes: new Map<string, { node: THREE.Object3D; baseY: number; meshes: THREE.Mesh[] }>(),
      loadToken: 0,
      loader: new GLTFLoader(),
      editionId,
      isInView: true,
      pendulumAngle: 0,
      pendulumVel: 0,
      elapsed: 0,
      applyAndRender: (dtSec: number) => {
        if (disposed || !renderer) return;
        const dt = Math.min(0.05, Math.max(0, dtSec));
        const motion = motionRef.current;
        if (motion) ctl.elapsed += dt;

        // Authoritative continuous progress (ZERO competing double damping!)
        const p = Math.max(0, Math.min(1, progressRef.current));
        const pose = evaluateUnboxingChoreography(p, UNBOXING_MAX_LID_RAD);

        // 1. Articulated brass clasp unlatches smoothly (0.00 -> 0.18)
        if (ctl.claspLatch) {
          ctl.claspLatch.rotation.x = pose.claspRad;
        }

        // 2. True rear-hinge lid opening (0.10 -> 0.90) with stationary base at Y=0
        if (ctl.lidHinge) {
          ctl.lidHinge.rotation.x = pose.lidRad;
        }

        // 3. Gravity-compensated artisan medallion + damped pendulum inertia responding to lid speed
        if (ctl.charmPivot) {
          const charmOnLid = ctl.charmPivot.parent === ctl.lidHinge;
          ctl.charmPivot.rotation.x = charmOnLid ? -pose.lidRad : 0;
          if (motion && dt > 0) {
            const driveTorque = -lidAngVelRef.current * (charmOnLid ? 0.28 : 0.14) + Math.sin(ctl.elapsed * 2.0) * 0.10;
            const springK = 22.0;
            const damping = 5.4;
            const acc = driveTorque - springK * ctl.pendulumAngle - damping * ctl.pendulumVel;
            ctl.pendulumVel += acc * dt;
            ctl.pendulumAngle = Math.max(-0.22, Math.min(0.22, ctl.pendulumAngle + ctl.pendulumVel * dt));
            ctl.charmPivot.rotation.z = ctl.pendulumAngle;
          } else {
            ctl.pendulumAngle = 0;
            ctl.pendulumVel = 0;
            ctl.charmPivot.rotation.z = Math.sin(pose.lidOpenNorm * Math.PI) * (charmOnLid ? 0.11 : 0.06);
          }
        }

        // 4. Warm interior seam & velvet tray illumination
        innerTrayLight.position.set(0, ctl.editionId === 'son-son' ? 2.0 : 1.12, ctl.editionId === 'son-son' ? 0.35 : 0.15);
        innerTrayLight.intensity = pose.seamWarmGlow * 1.35;

        // 5. Restrained selection highlight on active specialty vessel (no floating tray!)
        const activeSpec = selectedIdRef.current;
        for (const [specId, entry] of ctl.specialtyNodes.entries()) {
          const isSel = Boolean(activeSpec && specId === activeSpec && p > 0.26);
          const targetY = entry.baseY + (isSel ? 0.048 : 0);
          entry.node.position.y = dt > 0 ? entry.node.position.y + (targetY - entry.node.position.y) * Math.min(1, dt * 14) : targetY;
          const emIntensity = isSel ? 0.20 + (motion ? Math.sin(ctl.elapsed * 3.8) * 0.05 : 0) : 0;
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

        // 6. Matched Blender Cycles camera arc (base strictly stationary at world Y=0!)
        const s = pose.cameraElevate;
        if (ctl.editionId === 'son-son') {
          // Upright Concept 16 Son Son pilot (`build_son_son_upright_pilot.py`) -> Three.js Y-up (x, z, -y)
          camera.position.set(
            0.58 + s * 0.30,
            1.54 + s * 2.96,
            5.45 - s * 0.45,
          );
          camera.lookAt(0, 1.06 + s * 0.36, -0.04 - s * 0.10);
        } else {
          const dScale = EDITION_DIST_SCALE[ctl.editionId] ?? 1.0;
          camera.position.set(
            (1.32 - s * 0.08) * dScale,
            (2.15 + s * 1.48) * dScale,
            (4.55 + s * 0.78) * dScale,
          );
          camera.lookAt(0, 0.44 + s * 0.54, 0.06 - s * 0.14);
        }

        // 7. Gentle restrained pointer tilt (damped toward 0 when open so tray inspection stays crisp)
        const tilt = externalTiltRef?.current;
        const tX = tilt ? ((tilt.x * Math.PI) / 180) * (1 - p * 0.75) : 0;
        const tY = (tilt ? ((tilt.y * Math.PI) / 180) * (1 - p * 0.55) : 0) + (motion ? Math.sin(ctl.elapsed * 0.5) * 0.045 : 0);
        rootGroup.rotation.x = tX;
        rootGroup.rotation.y = tY;

        renderer.render(scene, camera);
      },
    };

    sceneCtlRef.current = ctl;

    // Interactive 3D raycast picking for specialty vessels (two-way sync with HTML list!)
    const raycaster = new THREE.Raycaster();
    const ndc = new THREE.Vector2();
    const pickSpecialty = (clientX: number, clientY: number): string | null => {
      if (progressRef.current < 0.28 || ctl.specialtyNodes.size === 0) return null;
      const rect = renderer!.domElement.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return null;
      ndc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      ndc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(ndc, camera);
      const targets: THREE.Object3D[] = [];
      for (const entry of ctl.specialtyNodes.values()) {
        targets.push(...entry.meshes);
      }
      const hits = raycaster.intersectObjects(targets, false);
      if (hits.length > 0) {
        return (hits[0].object.userData.specialtyId as string | undefined) ?? null;
      }
      return null;
    };

    const handleCanvasClick = (e: MouseEvent) => {
      const id = pickSpecialty(e.clientX, e.clientY);
      if (id) {
        e.stopPropagation();
        onSelectRef.current?.(id);
        ctl.applyAndRender(0);
      }
    };
    const handleCanvasMove = (e: PointerEvent) => {
      const id = pickSpecialty(e.clientX, e.clientY);
      renderer!.domElement.style.cursor = id ? 'pointer' : 'inherit';
    };
    renderer.domElement.addEventListener('click', handleCanvasClick);
    renderer.domElement.addEventListener('pointermove', handleCanvasMove, { passive: true });

    const ro = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry || !renderer || disposed) return;
      stageW = Math.max(180, Math.round(entry.contentRect.width));
      stageH = Math.max(180, Math.round(entry.contentRect.height));
      camera.aspect = stageW / stageH;
      camera.updateProjectionMatrix();
      renderer.setSize(stageW, stageH);
      ctl.applyAndRender(0);
    });
    ro.observe(host);

    const io = new IntersectionObserver(
      (entries) => {
        ctl.isInView = Boolean(entries[0]?.isIntersecting);
        if (ctl.isInView) ctl.applyAndRender(0);
      },
      { rootMargin: '120px' },
    );
    io.observe(host);

    // Subscribe to quality changes so render scale tracks renderBudget cleanly
    const unsubCfg = seasonalEngine.subscribeConfig(() => {
      if (disposed || !renderer) return;
      const nextScale = computeScale();
      if (Math.abs(nextScale - appliedScale) > 0.01) {
        appliedScale = nextScale;
        renderer.setPixelRatio(appliedScale);
        renderer.setSize(stageW, stageH, false);
        ctl.applyAndRender(0);
      }
    });

    // SINGLE-ENGINE CLOCK SUBSCRIPTION (ZERO separate requestAnimationFrame!)
    const unsubFrame = seasonalEngine.subscribeFrame((ctx) => {
      if (disposed || !ctl.isInView || document.hidden || !ctl.currentModel) return;
      ctl.applyAndRender(ctx.dtSec);
    });

    return () => {
      disposed = true;
      sceneCtlRef.current = null;
      unsubFrame();
      unsubCfg();
      ro.disconnect();
      io.disconnect();
      renderer?.domElement.removeEventListener('click', handleCanvasClick);
      renderer?.domElement.removeEventListener('pointermove', handleCanvasMove);
      renderer?.domElement.removeEventListener('webglcontextlost', onContextLost);
      if (ctl.currentModel) {
        disposeObjectTree(ctl.currentModel);
        ctl.currentModel = null;
      }
      envTex.dispose();
      pmrem.dispose();
      renderer?.dispose();
      if (renderer?.domElement.parentNode === host) {
        host.removeChild(renderer.domElement);
      }
    };
  }, []);

  // 2. Single unified GLB edition loader (ZERO initial double-load, safe stale-token disposal!)
  useEffect(() => {
    const ctl = sceneCtlRef.current;
    if (!ctl) return;

    const token = ++ctl.loadToken;
    ctl.editionId = editionId;
    setViewerState('loading');
    setLoadedEdition('loading');

    const url = ASSET_REGISTRY.models3D.giftBoxEditions[editionId] ?? ASSET_REGISTRY.models3D.giftBox;
    ctl.loader.load(
      url,
      (gltf) => {
        const activeCtl = sceneCtlRef.current;
        if (!activeCtl || activeCtl.loadToken !== token) {
          disposeObjectTree(gltf.scene);
          return;
        }
        if (activeCtl.currentModel) {
          activeCtl.rootGroup.remove(activeCtl.currentModel);
          disposeObjectTree(activeCtl.currentModel);
          activeCtl.currentModel = null;
        }

        const model = gltf.scene;
        let lidHinge: THREE.Object3D | null = null;
        let claspLatch: THREE.Object3D | null = null;
        let charmPivot: THREE.Object3D | null = null;
        const specialtyNodes = new Map<string, { node: THREE.Object3D; baseY: number; meshes: THREE.Mesh[] }>();

        model.traverse((obj) => {
          if (obj.name === 'BoxLidHinge') lidHinge = obj;
          if (obj.name === 'BrassClaspLatch') claspLatch = obj;
          if (obj.name === 'JadeConicalCharm') charmPivot = obj;
          if (obj.name.startsWith('Specialty__')) {
            const specId = obj.name.slice('Specialty__'.length);
            const meshes: THREE.Mesh[] = [];
            obj.traverse((child) => {
              if (child instanceof THREE.Mesh) {
                child.userData.specialtyId = specId;
                meshes.push(child);
              }
            });
            specialtyNodes.set(specId, { node: obj, baseY: obj.position.y, meshes });
          }
          if (obj instanceof THREE.Mesh) {
            const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
            for (const mat of mats) {
              if (mat instanceof THREE.MeshStandardMaterial) {
                mat.envMapIntensity = mat.metalness > 0.5 ? 1.18 : 0.09;
              }
            }
          }
        });

        activeCtl.currentModel = model;
        activeCtl.lidHinge = lidHinge;
        activeCtl.claspLatch = claspLatch;
        activeCtl.charmPivot = charmPivot;
        activeCtl.specialtyNodes = specialtyNodes;
        activeCtl.rootGroup.add(model);
        activeCtl.applyAndRender(0);

        setLoadedEdition(editionId);
        setViewerState('ready');
        onReadyRef.current?.();
      },
      undefined,
      () => {
        if (sceneCtlRef.current?.loadToken === token) {
          setViewerState('error');
          onErrorRef.current?.();
        }
      },
    );
  }, [editionId]);

  // 3. Subscribe to imperative 60fps progress stream (Hero) OR trigger immediate render on controlled prop update (Ch. 04)
  useEffect(() => {
    if (!subscribeVisualProgress) return;
    return subscribeVisualProgress((p, _pose, angVel) => {
      progressRef.current = p;
      lidAngVelRef.current = angVel;
      sceneCtlRef.current?.applyAndRender(0);
    });
  }, [subscribeVisualProgress]);

  useEffect(() => {
    if (subscribeVisualProgress) return;
    progressRef.current = openProgress;
    sceneCtlRef.current?.applyAndRender(0);
  }, [openProgress, selectedSpecialtyId, subscribeVisualProgress]);

  if (viewerState === 'error') {
    return null;
  }

  return (
    <div
      ref={hostRef}
      data-loaded-edition={loadedEdition}
      data-viewer-state={viewerState}
      data-product-webgl="true"
      className={`relative h-full w-full ${className}`}
      aria-label="Mô hình 3D minh họa thiết kế hộp quà Tết Lộc Xuân"
    >
      {viewerState === 'loading' && (
        <div className="pointer-events-none absolute inset-x-0 bottom-3 flex justify-center">
          <span className="rounded-full border border-[#E9B84D]/55 bg-[#250305]/92 px-3 py-1 text-[11px] font-medium text-[#FFE4A0]">
            Đang tải mô hình 3D...
          </span>
        </div>
      )}
    </div>
  );
};
