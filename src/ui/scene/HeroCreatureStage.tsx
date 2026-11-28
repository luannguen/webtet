import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { ASSET_REGISTRY } from '@asset/assetRegistry';
import { seasonalEngine, type EngineFrameContext } from '@animation/index';
import { DragonWebGLOverlay } from './DragonWebGLOverlay';

interface HeroCreatureStageProps {
  className?: string;
  isStaticFallback: boolean;
  onDragonGpuActiveChange?: (active: boolean) => void;
}

function disposeSceneRoot(root: THREE.Object3D): void {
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
        m.dispose();
      }
    }
  });
}

/**
 * Single shared WebGL stage for Hero creatures:
 * - Pass 1: Unlit sRGB orthographic 2.5D organic mesh for approved DRAGON-02 artwork (no tone mapping, true alpha).
 * - Depth clear only (preserving dragon color).
 * - Pass 2: Existing 3D perspective Phoenix GLB (completely preserved, zero regression).
 * Never loads old dragon GLB; tears down cleanly in static / reduced-motion / WebGL error fallback.
 */
export const HeroCreatureStage: React.FC<HeroCreatureStageProps> = React.memo(
  ({ className = '', isStaticFallback, onDragonGpuActiveChange }) => {
    const hostRef = useRef<HTMLDivElement>(null);
    const onDragonGpuActiveRef = useRef(onDragonGpuActiveChange);
    onDragonGpuActiveRef.current = onDragonGpuActiveChange;

    const [canvasVisible, setCanvasVisible] = useState(false);
    const [phoenixReady, setPhoenixReady] = useState(false);
    const [glError, setGlError] = useState(false);

    useEffect(() => {
      if (isStaticFallback) {
        setCanvasVisible(false);
        setPhoenixReady(false);
        onDragonGpuActiveRef.current?.(false);
        return;
      }

      const host = hostRef.current;
      if (!host) return;

      setGlError(false);

      let renderer: THREE.WebGLRenderer | null = null;
      try {
        renderer = new THREE.WebGLRenderer({
          alpha: true,
          antialias: true,
          powerPreference: 'high-performance',
        });
      } catch {
        setGlError(true);
        onDragonGpuActiveRef.current?.(false);
        return;
      }

      const initW = Math.max(320, host.clientWidth || 1280);
      const initH = Math.max(320, host.clientHeight || 820);
      renderer.setPixelRatio(Math.min(1.75, window.devicePixelRatio || 1));
      renderer.setSize(initW, initH);
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.12;
      renderer.autoClear = false;
      renderer.domElement.style.pointerEvents = 'none';
      host.appendChild(renderer.domElement);

      let disposed = false;
      let isInView = true;
      let phoenixMixer: THREE.AnimationMixer | null = null;
      let phoenixModel: THREE.Object3D | null = null;
      let phoenixLoaded = false;
      let lastFrameCtx: EngineFrameContext | null = null;

      const onContextLost = (e: Event) => {
        e.preventDefault();
        setGlError(true);
        setCanvasVisible(false);
        setPhoenixReady(false);
        onDragonGpuActiveRef.current?.(false);
      };
      renderer.domElement.addEventListener('webglcontextlost', onContextLost, false);

      // Existing 3D Phoenix Scene & Lighting (unchanged)
      const scene = new THREE.Scene();
      const pmrem = new THREE.PMREMGenerator(renderer);
      const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      scene.environment = envTex;

      const camera = new THREE.PerspectiveCamera(36, initW / initH, 0.1, 60);
      camera.position.set(0, 0.25, 11.4);
      camera.lookAt(0, 0.15, 0);

      const hemi = new THREE.HemisphereLight(0xffe9ba, 0x4b080d, 0.78);
      scene.add(hemi);

      const keyLight = new THREE.DirectionalLight(0xfff1cf, 2.05);
      keyLight.position.set(4.5, 6.2, 7.5);
      scene.add(keyLight);

      const rimLight = new THREE.DirectionalLight(0xe9b84d, 1.45);
      rimLight.position.set(-5.5, 4.8, -5.0);
      scene.add(rimLight);

      const warmBounce = new THREE.PointLight(0xffb85c, 1.35, 18, 1.5);
      warmBounce.position.set(2.2, -0.5, 3.8);
      scene.add(warmBounce);

      const phoenixAnchor = new THREE.Group();
      phoenixAnchor.position.set(3.95, 0.55, 0.4);
      scene.add(phoenixAnchor);

      const renderComposite = () => {
        if (disposed || !renderer) return;
        renderer.clear(true, true, true);
        if (dragonOverlay.isVisible()) {
          renderer.render(dragonOverlay.scene, dragonOverlay.camera);
        }
        renderer.clearDepth();
        if (phoenixLoaded && phoenixAnchor.visible) {
          renderer.render(scene, camera);
        }
      };

      const buildFallbackCtx = (): EngineFrameContext => ({
        nowMs: performance.now(),
        dtSec: 0,
        elapsedSec: seasonalEngine.getCurrentCycleTime(),
        timeline: {
          cycleTime: seasonalEngine.getCurrentCycleTime(),
          normalized: (seasonalEngine.getCurrentCycleTime() % 30) / 30,
          phase: 'awakening',
          phaseProgress: 0,
          dragonState: 'EmergingFromCloud',
          phoenixState: 'Awakening',
          reunionIntensity: 0,
          blessingIntensity: 0,
          windGust: 0,
        },
        pointer: {
          normalizedX: 0,
          normalizedY: 0,
          viewportX: 50,
          viewportY: 50,
          velocityX: 0,
          velocityY: 0,
          isInsideHero: false,
          isActive: false,
        },
        viewport: seasonalEngine.getViewport(),
        heroExitProgress: 0,
        config: seasonalEngine.getConfig(),
        isReducedMotion: seasonalEngine.accessibility.isReducedMotion() || !seasonalEngine.getConfig().enabled,
      });

      // Pass 1: Orthographic 2.5D Organic Dragon Mesh inside SAME shared renderer
      const dragonOverlay = new DragonWebGLOverlay(
        renderer,
        initW,
        initH,
        () => {
          if (disposed) return;
          const ctx = lastFrameCtx ?? buildFallbackCtx();
          dragonOverlay.update(ctx);
          renderComposite();
          setCanvasVisible(true);
          onDragonGpuActiveRef.current?.(true);
        },
        () => {
          if (disposed) return;
          onDragonGpuActiveRef.current?.(false);
        },
      );

      // Pass 2: Load Existing Feathered Rigged Phoenix GLB (no old dragon GLB loaded!)
      const loader = new GLTFLoader();
      loader.load(
        ASSET_REGISTRY.models3D.phoenix,
        (gltf) => {
          if (disposed) {
            disposeSceneRoot(gltf.scene);
            return;
          }
          const model = gltf.scene;
          model.scale.setScalar(0.88);
          model.rotation.set(0.04, 0.24, 0.04);
          model.traverse((o) => {
            if (o instanceof THREE.Mesh && o.material instanceof THREE.MeshStandardMaterial) {
              o.material.envMapIntensity = 1.05;
            }
          });
          phoenixModel = model;
          phoenixAnchor.add(model);
          if (gltf.animations.length > 0) {
            phoenixMixer = new THREE.AnimationMixer(model);
            const action = phoenixMixer.clipAction(gltf.animations[0]);
            action.play();
          }
          phoenixLoaded = true;
          setPhoenixReady(true);
          setCanvasVisible(true);
          renderComposite();
        },
        undefined,
        () => {
          if (!disposed) {
            setPhoenixReady(false);
            // Keep dragon WebGL alive even if phoenix GLB fails to load
            if (!dragonOverlay.isReady()) setGlError(true);
          }
        },
      );

      const ro = new ResizeObserver((entries) => {
        const entry = entries[0];
        if (!entry || !renderer || disposed) return;
        const w = Math.max(320, Math.round(entry.contentRect.width));
        const h = Math.max(320, Math.round(entry.contentRect.height));
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
        dragonOverlay.setSize(w, h);
        if (lastFrameCtx) {
          dragonOverlay.update(lastFrameCtx);
          renderComposite();
        }
      });
      ro.observe(host);

      const io = new IntersectionObserver(
        (entries) => {
          isInView = Boolean(entries[0]?.isIntersecting);
        },
        { rootMargin: '140px' },
      );
      io.observe(host);

      // Handle config edits cleanly even when the engine is paused (layer toggle, scale, wave)
      const unsubCfg = seasonalEngine.subscribeConfig((cfg) => {
        if (disposed || !renderer) return;
        dragonOverlay.setVisibleFromConfig(cfg.layers.dragon);
        phoenixAnchor.visible = cfg.layers.phoenix && cfg.phoenix.enabled;
        if (lastFrameCtx) {
          const updatedCtx: EngineFrameContext = { ...lastFrameCtx, config: cfg };
          lastFrameCtx = updatedCtx;
          dragonOverlay.update(updatedCtx);
          renderComposite();
        }
      });

      // Passive damped camera orbit state for Phoenix 3D pass
      let smoothPtrX = 0;
      let smoothPtrY = 0;

      // Single unified frame loop subscription (ZERO second rAF!)
      const unsub = seasonalEngine.subscribeFrame((ctx) => {
        if (disposed || !renderer || !isInView || document.hidden) return;
        lastFrameCtx = ctx;
        const { dtSec, timeline, pointer, heroExitProgress, config, isReducedMotion } = ctx;
        const dt = isReducedMotion ? 0 : dtSec;

        // 1. Update Dragon 2.5D Organic Mesh (separated layer visibility vs motion enable!)
        dragonOverlay.update(ctx);

        // 2. Update Existing Phoenix 3D Pass (preserved verbatim)
        phoenixAnchor.visible = config.layers.phoenix && config.phoenix.enabled;

        if (phoenixMixer) {
          const flapSpeed = Math.max(0.55, 2.2 / Math.max(1.2, config.phoenix.wingFlapDuration));
          if (dt > 0) phoenixMixer.update(dt * flapSpeed);
          else phoenixMixer.setTime((timeline.cycleTime % 3) * 1.0);
        }

        const activeMouse = config.parallax.mouseEnabled && pointer.isInsideHero ? config.parallax.intensity : 0;
        const alpha = 1 - Math.exp(-Math.max(0.016, dtSec || 0.016) * config.parallax.dampingK);
        smoothPtrX += (pointer.normalizedX * activeMouse - smoothPtrX) * alpha;
        smoothPtrY += (pointer.normalizedY * activeMouse - smoothPtrY) * alpha;

        camera.position.x = -smoothPtrX * 0.72;
        camera.position.y = 0.25 + smoothPtrY * 0.44;
        camera.lookAt(camera.position.x * 0.42, 0.15 + (camera.position.y - 0.25) * 0.42, 0);

        const cycleAng = timeline.normalized * Math.PI * 2;
        const reunion = timeline.reunionIntensity;
        const blessing = timeline.blessingIntensity;

        const phoenixExitT = Math.min(1, Math.max(0, (heroExitProgress - 0.42) / 0.36));
        const phoenixHover =
          pointer.isInsideHero && pointer.viewportX > 74 && pointer.viewportY > 12 && pointer.viewportY < 64 ? 1 : 0;
        if (phoenixModel) {
          const sc = 0.88 * config.phoenix.scale;
          phoenixModel.scale.setScalar(sc);
        }
        phoenixAnchor.position.set(
          3.95 - Math.cos(cycleAng) * 0.34 - reunion * 0.38 + phoenixExitT * 0.95,
          0.36 + Math.sin(cycleAng + 0.8) * 0.32 + reunion * 0.26 + phoenixHover * 0.16 + phoenixExitT * 1.95,
          0.42 + Math.sin(cycleAng) * 0.3,
        );
        phoenixAnchor.rotation.set(
          0.04 + smoothPtrY * 0.04,
          0.26 - Math.sin(cycleAng) * 0.16 - reunion * 0.15 + smoothPtrX * 0.065,
          0.04 + Math.cos(cycleAng) * 0.06 + phoenixHover * 0.05,
        );

        warmBounce.intensity = 1.25 + (reunion * 0.85 + blessing * 1.15) * (0.5 + config.lighting.bloomIntensity * 0.6);

        renderComposite();
      });

      return () => {
        disposed = true;
        onDragonGpuActiveRef.current?.(false);
        unsub();
        unsubCfg();
        ro.disconnect();
        io.disconnect();
        renderer?.domElement.removeEventListener('webglcontextlost', onContextLost);
        dragonOverlay.dispose();
        if (phoenixModel) disposeSceneRoot(phoenixModel);
        envTex.dispose();
        pmrem.dispose();
        renderer?.dispose();
        if (renderer?.domElement.parentNode === host) {
          host.removeChild(renderer.domElement);
        }
      };
    }, [isStaticFallback]);

    const showPhoenixFallback = isStaticFallback || glError || !phoenixReady;

    return (
      <div className={`pointer-events-none relative h-full w-full ${className}`} aria-hidden="true">
        {/* Live single-context Three.js stage (Pass 1: Dragon 2.5D mesh, Pass 2: Phoenix 3D) */}
        {!isStaticFallback && !glError && (
          <div
            ref={hostRef}
            className="pointer-events-none absolute inset-0 h-full w-full transition-opacity duration-300"
            style={{ opacity: canvasVisible ? 1 : 0 }}
          />
        )}

        {/* Phoenix poster fallback (independent of dragon ready state) */}
        {showPhoenixFallback && (
          <div className="pointer-events-none absolute inset-0">
            <img
              src={ASSET_REGISTRY.phoenix.poster}
              alt=""
              className="absolute right-[1%] top-[13%] w-[24%] max-w-[350px] select-none object-contain drop-shadow-[0_14px_28px_rgba(18,2,3,0.68)]"
              draggable={false}
            />
          </div>
        )}
      </div>
    );
  },
);
HeroCreatureStage.displayName = 'HeroCreatureStage';
