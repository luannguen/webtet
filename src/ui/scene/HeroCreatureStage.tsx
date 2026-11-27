import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { ASSET_REGISTRY } from '@asset/assetRegistry';
import { seasonalEngine } from '@animation/index';

interface HeroCreatureStageProps {
  className?: string;
  isStaticFallback: boolean;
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
 * LX-V2-02 + LX-V2-03 Single Shared Three.js WebGL Hero Creature Stage.
 * - Replaces V1 Canvas ellipse Dragon and clipped 2D WebP Phoenix with Blender 5.3 rigged GLBs.
 * - Driven strictly by the unified seasonalEngine frame subscriber (ZERO parallel rAF loops!).
 * - Passive mouse-driven camera orbit (add-mouse-driven-orbit recipe) + smooth 30s Long Phụng Sum Vầy choreography.
 * - Keeps creatures strictly outside the left commercial copy safe zone and safely below the top navbar.
 * - Falls back seamlessly to high-craft Cycles transparent posters on static/reduced-motion/loading/WebGL error.
 */
export const HeroCreatureStage: React.FC<HeroCreatureStageProps> = React.memo(
  ({ className = '', isStaticFallback }) => {
    const hostRef = useRef<HTMLDivElement>(null);
    const [glReady, setGlReady] = useState(false);
    const [glError, setGlError] = useState(false);

    useEffect(() => {
      if (isStaticFallback) return;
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
        setGlError(true);
        return;
      }

      const initW = Math.max(320, host.clientWidth || 1280);
      const initH = Math.max(320, host.clientHeight || 820);
      renderer.setPixelRatio(Math.min(1.5, window.devicePixelRatio || 1));
      renderer.setSize(initW, initH);
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.12;
      renderer.domElement.style.pointerEvents = 'none';
      host.appendChild(renderer.domElement);

      const onContextLost = (e: Event) => {
        e.preventDefault();
        setGlError(true);
      };
      renderer.domElement.addEventListener('webglcontextlost', onContextLost, false);

      const scene = new THREE.Scene();
      const pmrem = new THREE.PMREMGenerator(renderer);
      const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      scene.environment = envTex;

      const camera = new THREE.PerspectiveCamera(36, initW / initH, 0.1, 60);
      camera.position.set(0, 0.25, 11.4);
      camera.lookAt(0, 0.15, 0);

      // Unified Cinematic Lacquer-and-Gold 3-Point Lighting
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

      // Creature Anchors (world coordinates tuned for 16:10..16:9 desktop Hero right half, clear of copy & navbar!)
      const dragonAnchor = new THREE.Group();
      dragonAnchor.position.set(0.35, 1.55, 0.2);
      scene.add(dragonAnchor);

      const phoenixAnchor = new THREE.Group();
      phoenixAnchor.position.set(3.95, 0.55, 0.4);
      scene.add(phoenixAnchor);

      let dragonMixer: THREE.AnimationMixer | null = null;
      let phoenixMixer: THREE.AnimationMixer | null = null;
      let dragonModel: THREE.Object3D | null = null;
      let phoenixModel: THREE.Object3D | null = null;
      let loadedCount = 0;
      let disposed = false;

      const markLoaded = () => {
        loadedCount += 1;
        if (loadedCount >= 2 && !disposed) {
          setGlReady(true);
        }
      };

      const loader = new GLTFLoader();

      // Load Sculpted Organic Rigged Dragon GLB
      loader.load(
        ASSET_REGISTRY.models3D.dragon,
        (gltf) => {
          if (disposed) {
            disposeSceneRoot(gltf.scene);
            return;
          }
          const model = gltf.scene;
          model.scale.setScalar(0.86);
          model.rotation.set(0.06, -0.18, -0.06);
          model.traverse((o) => {
            if (o instanceof THREE.Mesh && o.material instanceof THREE.MeshStandardMaterial) {
              o.material.envMapIntensity = 1.05;
            }
          });
          dragonModel = model;
          dragonAnchor.add(model);
          if (gltf.animations.length > 0) {
            dragonMixer = new THREE.AnimationMixer(model);
            const action = dragonMixer.clipAction(gltf.animations[0]);
            action.play();
          }
          markLoaded();
        },
        undefined,
        () => setGlError(true),
      );

      // Load Sculpted Feathered Rigged Phoenix GLB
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
          markLoaded();
        },
        undefined,
        () => setGlError(true),
      );

      const ro = new ResizeObserver((entries) => {
        const entry = entries[0];
        if (!entry || !renderer) return;
        const w = Math.max(320, Math.round(entry.contentRect.width));
        const h = Math.max(320, Math.round(entry.contentRect.height));
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      });
      ro.observe(host);

      let isInView = true;
      const io = new IntersectionObserver(
        (entries) => {
          isInView = Boolean(entries[0]?.isIntersecting);
        },
        { rootMargin: '140px' },
      );
      io.observe(host);

      // Passive damped camera orbit state
      let smoothPtrX = 0;
      let smoothPtrY = 0;

      // Single unified frame loop subscription (ZERO second rAF!)
      const unsub = seasonalEngine.subscribeFrame((ctx) => {
        if (disposed || !renderer || !isInView || document.hidden) return;
        const { dtSec, timeline, pointer, heroExitProgress, config, isReducedMotion } = ctx;
        const dt = isReducedMotion ? 0 : dtSec;

        // Layer visibility switches from Dev Scene Editor / Config
        dragonAnchor.visible = config.layers.dragon && config.dragon.enabled;
        phoenixAnchor.visible = config.layers.phoenix && config.phoenix.enabled;

        // Advance authored Blender skeletal clips synced cleanly to master timeline speed
        if (dragonMixer) {
          const waveSpeed = 0.65 + config.dragon.bodyWaveAmplitude * 0.45 + timeline.reunionIntensity * 0.22;
          if (dt > 0) dragonMixer.update(dt * waveSpeed);
          else dragonMixer.setTime((timeline.cycleTime % 3) * 1.0);
        }
        if (phoenixMixer) {
          const flapSpeed = Math.max(0.55, 2.2 / Math.max(1.2, config.phoenix.wingFlapDuration));
          if (dt > 0) phoenixMixer.update(dt * flapSpeed);
          else phoenixMixer.setTime((timeline.cycleTime % 3) * 1.0);
        }

        // Smooth passive mouse-driven 3D camera orbit (add-mouse-driven-orbit recipe)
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

        // Dragon 3D Serpentine Orbit (upper-left above Bronze Drum, strictly right of copy x >= 44% and below navbar!)
        const dragonExitT = Math.min(1, Math.max(0, (heroExitProgress - 0.36) / 0.38));
        const dragonHover = pointer.isInsideHero && pointer.viewportX > 44 && pointer.viewportX < 70 && pointer.viewportY < 48 ? 1 : 0;
        if (dragonModel) {
          const sc = 0.86 * config.dragon.scale;
          dragonModel.scale.setScalar(sc);
        }
        dragonAnchor.position.set(
          0.52 + Math.sin(cycleAng) * 0.42 + reunion * 0.38 - dragonExitT * 0.85,
          1.42 + Math.cos(cycleAng * 1.0) * 0.28 + reunion * 0.18 + dragonHover * 0.14 + dragonExitT * 1.9,
          0.25 + Math.cos(cycleAng) * 0.35 - dragonExitT * 1.2,
        );
        dragonAnchor.rotation.set(
          0.05 + smoothPtrY * 0.045 - dragonHover * 0.06,
          -0.16 + Math.sin(cycleAng) * 0.14 + reunion * 0.14 + smoothPtrX * 0.065,
          -0.06 + Math.cos(cycleAng) * 0.08,
        );

        // Phoenix 3D Graceful Dance Orbit (right flank of Bronze Drum, cleanly below top navbar buttons!)
        const phoenixExitT = Math.min(1, Math.max(0, (heroExitProgress - 0.42) / 0.36));
        const phoenixHover = pointer.isInsideHero && pointer.viewportX > 74 && pointer.viewportY > 12 && pointer.viewportY < 64 ? 1 : 0;
        if (phoenixModel) {
          const sc = 0.88 * config.phoenix.scale;
          phoenixModel.scale.setScalar(sc);
        }
        phoenixAnchor.position.set(
          3.95 - Math.cos(cycleAng) * 0.34 - reunion * 0.38 + phoenixExitT * 0.95,
          0.36 + Math.sin(cycleAng + 0.8) * 0.32 + reunion * 0.26 + phoenixHover * 0.16 + phoenixExitT * 1.95,
          0.42 + Math.sin(cycleAng) * 0.30,
        );
        phoenixAnchor.rotation.set(
          0.04 + smoothPtrY * 0.04,
          0.26 - Math.sin(cycleAng) * 0.16 - reunion * 0.15 + smoothPtrX * 0.065,
          0.04 + Math.cos(cycleAng) * 0.06 + phoenixHover * 0.05,
        );

        // Warm golden blessing & reunion light boost across dragon scales & phoenix plumage
        warmBounce.intensity = 1.25 + (reunion * 0.85 + blessing * 1.15) * (0.5 + config.lighting.bloomIntensity * 0.6);

        renderer.render(scene, camera);
      });

      return () => {
        disposed = true;
        unsub();
        ro.disconnect();
        io.disconnect();
        renderer?.domElement.removeEventListener('webglcontextlost', onContextLost);
        if (dragonModel) disposeSceneRoot(dragonModel);
        if (phoenixModel) disposeSceneRoot(phoenixModel);
        envTex.dispose();
        pmrem.dispose();
        renderer?.dispose();
        if (renderer?.domElement.parentNode === host) {
          host.removeChild(renderer.domElement);
        }
      };
    }, [isStaticFallback]);

    const showPosterFallback = isStaticFallback || glError || !glReady;

    return (
      <div className={`pointer-events-none relative h-full w-full ${className}`} aria-hidden="true">
        {/* Live Single-Context Three.js Rigged Dragon & Phoenix Stage */}
        {!isStaticFallback && !glError && (
          <div
            ref={hostRef}
            className="pointer-events-none absolute inset-0 h-full w-full transition-opacity duration-500"
            style={{ opacity: glReady ? 1 : 0 }}
          />
        )}

        {/* High-Craft Blender Cycles Static / Preload / Reduced-Motion Poster Fallback (NEVER V1 ellipses!) */}
        {showPosterFallback && (
          <div className="pointer-events-none absolute inset-0">
            <img
              src={ASSET_REGISTRY.dragon.poster}
              alt=""
              className="absolute left-[44%] top-[10%] w-[28%] max-w-[400px] select-none object-contain drop-shadow-[0_14px_28px_rgba(18,2,3,0.68)]"
              draggable={false}
            />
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
