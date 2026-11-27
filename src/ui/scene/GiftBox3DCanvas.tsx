import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { ASSET_REGISTRY } from '@asset/assetRegistry';
import { HERITAGE_MATERIALS } from '@asset/materials/materials';
import type { EditionSlug } from '@/services/types';

interface GiftBox3DCanvasProps {
  editionId: EditionSlug;
  openProgress: number; // 0..1
  tiltXDeg: number;
  tiltYDeg: number;
  isMotionActive: boolean;
  onReady?: () => void;
}

const EDITION_BODY_TINT: Record<EditionSlug, number> = {
  'son-son': 0xb5181e,
  'ngoc-bich': 0x176c60,
  'hoang-kim': 0xcfa03f,
  'tram-huong': 0x5c2c18,
};

/**
 * Real Three.js Interactive 3D GLB Gift Box Renderer loading asset/models/loc-xuan-gift-box.glb
 * and binding our generated PBR material maps from asset/materials/.
 * Opens the actual hinged lid around BoxLidHinge, swings the JadeConicalCharm pendulum,
 * and illuminates the 6 artisan interior vessels with warm golden light.
 */
export const GiftBox3DCanvas: React.FC<GiftBox3DCanvasProps> = ({
  editionId,
  openProgress,
  tiltXDeg,
  tiltYDeg,
  isMotionActive,
  onReady,
}) => {
  const hostRef = useRef<HTMLDivElement>(null);
  const [hasWebGLError, setHasWebGLError] = useState(false);

  const openTargetRef = useRef(openProgress);
  const tiltRef = useRef({ x: tiltXDeg, y: tiltYDeg });
  const editionRef = useRef(editionId);
  const motionRef = useRef(isMotionActive);
  openTargetRef.current = openProgress;
  tiltRef.current = { x: tiltXDeg, y: tiltYDeg };
  editionRef.current = editionId;
  motionRef.current = isMotionActive;

  const bodyMatRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const lidMatRef = useRef<THREE.MeshStandardMaterial | null>(null);

  useEffect(() => {
    const tint = EDITION_BODY_TINT[editionId] ?? 0xb5181e;
    if (bodyMatRef.current) bodyMatRef.current.color.setHex(tint);
    if (lidMatRef.current) lidMatRef.current.color.setHex(tint);
  }, [editionId]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    let renderer: THREE.WebGLRenderer | null = null;
    try {
      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'high-performance' });
    } catch {
      setHasWebGLError(true);
      return;
    }

    const dpr = Math.min(2, window.devicePixelRatio || 1);
    renderer.setPixelRatio(dpr);
    renderer.setSize(host.clientWidth || 360, host.clientHeight || 360);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      34,
      (host.clientWidth || 360) / (host.clientHeight || 360),
      0.1,
      50,
    );
    camera.position.set(0, 1.05, 4.7);
    camera.lookAt(0, 0.08, 0);

    // Warm museum 3-point lighting matching Lacquer & Gold scene
    const ambient = new THREE.AmbientLight(0xffe9c2, 1.05);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0xfff1d6, 2.2);
    keyLight.position.set(2.8, 4.4, 3.6);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xe9b84d, 1.5);
    rimLight.position.set(-3.2, 2.2, -2.5);
    scene.add(rimLight);

    const innerRevealLight = new THREE.PointLight(0xffe08a, 0, 5.5, 1.6);
    innerRevealLight.position.set(0, 1.15, 0.25);
    scene.add(innerRevealLight);

    // Load PBR textures from asset/materials/
    const texLoader = new THREE.TextureLoader();
    const bambooNormal = texLoader.load(HERITAGE_MATERIALS['woven-bamboo'].normal);
    bambooNormal.wrapS = bambooNormal.wrapT = THREE.RepeatWrapping;
    bambooNormal.repeat.set(3, 2);

    const lacquerRough = texLoader.load(HERITAGE_MATERIALS['lacquer-red'].roughness);
    const goldMetal = texLoader.load(HERITAGE_MATERIALS['imperial-gold'].metalness ?? '');

    const rootGroup = new THREE.Group();
    scene.add(rootGroup);

    let lidHinge: THREE.Object3D | null = null;
    let charmPivot: THREE.Object3D | null = null;
    let innerGifts: THREE.Object3D | null = null;

    const loader = new GLTFLoader();
    let disposed = false;

    loader.load(
      ASSET_REGISTRY.models3D.giftBox,
      (gltf) => {
        if (disposed) return;
        const model = gltf.scene;
        const tint = EDITION_BODY_TINT[editionRef.current] ?? 0xb5181e;

        model.traverse((obj) => {
          if (obj.name === 'BoxLidHinge') lidHinge = obj;
          if (obj.name === 'JadeConicalCharm') charmPivot = obj;
          if (obj.name === 'InnerGifts') innerGifts = obj;

          if (obj instanceof THREE.Mesh && obj.material instanceof THREE.MeshStandardMaterial) {
            const matName = obj.material.name;
            if (matName === 'MayTreDan') {
              obj.material.normalMap = bambooNormal;
              obj.material.normalScale = new THREE.Vector2(0.85, 0.85);
              obj.material.color.setHex(tint);
              obj.material.roughness = 0.42;
              bodyMatRef.current = obj.material;
            } else if (matName === 'SonMaiDo') {
              obj.material.roughnessMap = lacquerRough;
              obj.material.color.setHex(tint);
              obj.material.roughness = 0.2;
              lidMatRef.current = obj.material;
            } else if (matName === 'VangKim') {
              obj.material.metalnessMap = goldMetal;
              obj.material.metalness = 0.92;
              obj.material.roughness = 0.22;
            }
          }
        });

        rootGroup.add(model);
        onReady?.();
      },
      undefined,
      () => {
        setHasWebGLError(true);
      },
    );

    const handleResize = () => {
      if (!host || !renderer) return;
      const w = host.clientWidth || 360;
      const h = host.clientHeight || 360;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize, { passive: true });

    let rafId = 0;
    let currentOpen = openTargetRef.current;
    let t = 0;

    const animate = () => {
      if (disposed || !renderer) return;
      rafId = window.requestAnimationFrame(animate);
      t += 0.016;

      // Smooth lid hinge opening
      currentOpen += (openTargetRef.current - currentOpen) * 0.1;
      if (lidHinge) {
        lidHinge.rotation.x = -currentOpen * 1.28;
      }
      if (innerGifts) {
        innerGifts.position.y = currentOpen * 0.18;
      }
      if (charmPivot) {
        charmPivot.rotation.z = motionRef.current ? Math.sin(t * 2.1) * 0.07 : 0;
      }

      innerRevealLight.intensity = currentOpen * 3.4;

      // Camera & box presentation angle shifts smoothly when opening so visitor sees interior delicacies
      const targetRotX = 0.12 + currentOpen * 0.34 + (tiltRef.current.x * Math.PI) / 180;
      const targetRotY = (motionRef.current ? Math.sin(t * 0.65) * 0.12 : 0) + (tiltRef.current.y * Math.PI) / 180;
      rootGroup.rotation.x += (targetRotX - rootGroup.rotation.x) * 0.1;
      rootGroup.rotation.y += (targetRotY - rootGroup.rotation.y) * 0.1;

      renderer.render(scene, camera);
    };
    animate();

    return () => {
      disposed = true;
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
      bambooNormal.dispose();
      lacquerRough.dispose();
      goldMetal.dispose();
      renderer?.dispose();
      if (renderer?.domElement.parentNode === host) {
        host.removeChild(renderer.domElement);
      }
    };
  }, [onReady]);

  if (hasWebGLError) {
    return null;
  }

  return <div ref={hostRef} className="h-full w-full" aria-label="Mô hình 3D hộp quà Tết Lộc Xuân" />;
};
