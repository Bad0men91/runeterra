import React, { useEffect, useRef, useState, useCallback } from 'react';
import * as THREE from 'three';
import { Sparkles, Dices, Volume2, VolumeX, ShoppingBag, Sliders, CheckCircle2 } from 'lucide-react';
import { 
  DICE_SETS, DiceSetDef, DiceCustomizationSettings, 
  DEFAULT_DICE_SETTINGS, DICE_TRAYS, DiceTrayDef 
} from '../data/diceSetsData';
import { playDiceImpactSound, playNat20Celebration, playNat1Fumble } from '../utils/diceAudio';
import { DiceShopModal } from './DiceShopModal';

interface ThreeDiceSceneProps {
  onRollComplete?: (result: { sides: number; roll: number; total: number; isCrit?: boolean; isFumble?: boolean }) => void;
  selectedSides?: number;
  onSidesChange?: (sides: number) => void;
  modifier?: number;
  triggerBurst?: (x: number, y: number, opts?: any) => void;
}

interface FaceData {
  number: number;
  center: THREE.Vector3;
  normal: THREE.Vector3;
}

// Generates crisp procedural high-res number textures for each 3D face
function createNumberTexture(num: number, setDef: DiceSetDef, sides: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, 256, 256);

  const numStr = sides === 100 ? `${(num - 1) * 10}`.padStart(2, '0') : `${num}`;

  // Font setup
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const fontSize = numStr.length >= 3 ? 90 : numStr.length === 2 ? 110 : 135;
  ctx.font = `900 ${fontSize}px "Cinzel", "Georgia", "Times New Roman", serif`;

  // Draw deep dark drop shadow for inlaid engraved effect
  ctx.shadowColor = 'rgba(0, 0, 0, 0.95)';
  ctx.shadowBlur = 12;
  ctx.shadowOffsetX = 4;
  ctx.shadowOffsetY = 5;

  // Outer dark border stroke for high contrast against any textured surface
  ctx.strokeStyle = '#000000';
  ctx.lineWidth = 16;
  ctx.strokeText(numStr, 128, 128);

  // Clear shadow before drawing gradient text
  ctx.shadowBlur = 0;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 0;

  // Metallic gradient text
  const textGrad = ctx.createLinearGradient(128, 40, 128, 210);
  if (setDef.id === 'starlight_rainbow') {
    textGrad.addColorStop(0, '#ffffff');
    textGrad.addColorStop(0.35, '#fef08a');
    textGrad.addColorStop(0.7, '#67e8f9');
    textGrad.addColorStop(1, '#f472b6');
  } else if (setDef.id === 'aurum_drake' || setDef.id === 'runic_obsidian') {
    textGrad.addColorStop(0, '#fffbeb');
    textGrad.addColorStop(0.35, '#fde047');
    textGrad.addColorStop(0.7, '#eab308');
    textGrad.addColorStop(1, '#a16207');
  } else if (setDef.id === 'lich_soul') {
    textGrad.addColorStop(0, '#ffffff');
    textGrad.addColorStop(0.4, '#bbf7d0');
    textGrad.addColorStop(1, '#22c55e');
  } else if (setDef.id === 'phoenix_magma') {
    textGrad.addColorStop(0, '#ffffff');
    textGrad.addColorStop(0.4, '#fed7aa');
    textGrad.addColorStop(1, '#f97316');
  } else if (setDef.id === 'abyssal_fiend') {
    textGrad.addColorStop(0, '#ffffff');
    textGrad.addColorStop(0.4, '#fecdd3');
    textGrad.addColorStop(1, '#ef4444');
  } else {
    textGrad.addColorStop(0, '#ffffff');
    textGrad.addColorStop(0.4, '#f8fafc');
    textGrad.addColorStop(0.7, '#e2e8f0');
    textGrad.addColorStop(1, '#94a3b8');
  }

  ctx.fillStyle = textGrad;
  ctx.fillText(numStr, 128, 128);

  // Underline for 6 and 9
  if (numStr === '6' || numStr === '9') {
    ctx.strokeStyle = setDef.textColor || '#ffffff';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(96, 198);
    ctx.lineTo(160, 198);
    ctx.stroke();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.generateMipmaps = true;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  return texture;
}

// Generates the custom Nat 20 emblem texture for the 20 face
function createNat20Texture(emblemUrl: string, edgeColorHex: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  // Draw initial fallback / placeholder
  ctx.clearRect(0, 0, 256, 256);
  ctx.fillStyle = '#090d16';
  ctx.beginPath();
  ctx.arc(128, 128, 120, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = edgeColorHex || '#fde047';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(128, 128, 118, 0, Math.PI * 2);
  ctx.stroke();

  ctx.font = '900 65px "Cinzel", "Georgia", serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('20', 128, 110);
  ctx.font = 'bold 22px "Cinzel", "Georgia", serif';
  ctx.fillStyle = edgeColorHex || '#fde047';
  ctx.fillText('NAT 20', 128, 190);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.generateMipmaps = true;

  if (emblemUrl) {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      ctx.clearRect(0, 0, 256, 256);

      // Draw circular glowing backdrop badge
      ctx.save();
      ctx.beginPath();
      ctx.arc(128, 128, 120, 0, Math.PI * 2);
      ctx.clip();

      ctx.drawImage(img, 8, 8, 240, 240);
      ctx.restore();

      // Key out black background so it blends seamlessly
      try {
        const imgData = ctx.getImageData(0, 0, 256, 256);
        const d = imgData.data;
        for (let i = 0; i < d.length; i += 4) {
          if (d[i] < 28 && d[i + 1] < 28 && d[i + 2] < 28) {
            d[i + 3] = 0;
          }
        }
        ctx.putImageData(imgData, 0, 0);
      } catch (e) {
        // ignore security restrictions
      }

      // Outer glowing border ring
      ctx.strokeStyle = edgeColorHex || '#fde047';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.arc(128, 128, 118, 0, Math.PI * 2);
      ctx.stroke();

      // Ornate "NAT 20" inscription banner at bottom
      ctx.font = 'bold 22px "Cinzel", "Georgia", serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.strokeStyle = '#020617';
      ctx.lineWidth = 5;
      ctx.strokeText('NAT 20', 128, 230);
      ctx.fillStyle = '#ffffff';
      ctx.fillText('NAT 20', 128, 230);

      texture.needsUpdate = true;
    };
    img.onerror = () => {
      // Keep procedural fallback without throwing
      texture.needsUpdate = true;
    };
    img.src = emblemUrl;
  }

  return texture;
}

export const ThreeDiceScene: React.FC<ThreeDiceSceneProps> = ({
  onRollComplete,
  selectedSides = 20,
  onSidesChange,
  modifier = 0,
  triggerBurst,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [currentSides, setCurrentSides] = useState<number>(selectedSides);
  
  // Customization & Shop State
  const [diceSettings, setDiceSettings] = useState<DiceCustomizationSettings>(() => {
    try {
      const saved = localStorage.getItem('runeterra_dice_settings');
      if (saved) return JSON.parse(saved);
    } catch (e) {}
    return DEFAULT_DICE_SETTINGS;
  });

  const [isShopOpen, setIsShopOpen] = useState(false);
  const [isRolling, setIsRolling] = useState<boolean>(false);
  const [isScreenShaking, setIsScreenShaking] = useState<boolean>(false);
  
  // Multi-Dice & Advantage/Disadvantage Mode: 'normal' | 'advantage' | 'disadvantage' | 'pool'
  const [rollMode, setRollMode] = useState<'normal' | 'advantage' | 'disadvantage' | 'pool'>('normal');
  const [poolDiceCount, setPoolDiceCount] = useState<number>(2);
  const [isTrayDrawerOpen, setIsTrayDrawerOpen] = useState<boolean>(false);
  const [customModifier, setCustomModifier] = useState<number>(modifier ?? 0);

  useEffect(() => {
    if (modifier !== undefined) {
      setCustomModifier(modifier);
    }
  }, [modifier]);

  const [lastResult, setLastResult] = useState<{
    roll: number;
    sides: number;
    total: number;
    isCrit?: boolean;
    isFumble?: boolean;
    mode?: string;
    secondRoll?: number;
    kept?: number;
    dropped?: number;
    poolRolls?: number[];
  } | null>(null);

  const [webglError, setWebglError] = useState<boolean>(false);

  // Active Set Definition
  const activeSet = DICE_SETS.find((s) => s.id === diceSettings.setId) || DICE_SETS[0];

  // Three.js instances
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const dieGroupRef = useRef<THREE.Group | null>(null);
  const secondDieGroupRef = useRef<THREE.Group | null>(null);
  const floorMeshRef = useRef<THREE.Mesh | null>(null);
  const ringMeshRef = useRef<THREE.Mesh | null>(null);
  const shockwaveRef = useRef<THREE.Mesh | null>(null);
  const shockwaveLifeRef = useRef<number>(0);
  const keyLightRef = useRef<THREE.DirectionalLight | null>(null);
  const animFrameRef = useRef<number | null>(null);
  const faceDataListRef = useRef<FaceData[]>([]);
  const texturesToDispose = useRef<THREE.Texture[]>([]);

  // Particle System Ref for Tabletop Hit VFX
  const particlesRef = useRef<{
    points: THREE.Points;
    velocities: Float32Array;
    lifetimes: Float32Array;
  } | null>(null);

  // Primary Die Physics
  const physicsRef = useRef({
    posY: 0.8,
    velY: 0,
    rotVelX: 0,
    rotVelY: 0,
    rotVelZ: 0,
    targetFaceRot: new THREE.Quaternion(),
    bouncesRemaining: 0,
    finalNumber: 20,
    lastBounceTime: 0,
  });

  // Secondary Die Physics (for Advantage / Disadvantage dual rolling)
  const secondPhysicsRef = useRef({
    posY: 0.8,
    velY: 0,
    rotVelX: 0,
    rotVelY: 0,
    rotVelZ: 0,
    targetFaceRot: new THREE.Quaternion(),
    bouncesRemaining: 0,
    finalNumber: 1,
    lastBounceTime: 0,
  });

  // Extract face centers and normals for any geometry
  const extractFaceData = (sides: number): { geometry: THREE.BufferGeometry; faces: FaceData[] } => {
    const faces: FaceData[] = [];

    if (sides === 6) {
      const size = 1.35;
      const h = size / 2;
      const d6Config: { num: number; normal: THREE.Vector3; center: THREE.Vector3 }[] = [
        { num: 1, normal: new THREE.Vector3(1, 0, 0), center: new THREE.Vector3(h, 0, 0) },
        { num: 6, normal: new THREE.Vector3(-1, 0, 0), center: new THREE.Vector3(-h, 0, 0) },
        { num: 2, normal: new THREE.Vector3(0, 1, 0), center: new THREE.Vector3(0, h, 0) },
        { num: 5, normal: new THREE.Vector3(0, -1, 0), center: new THREE.Vector3(0, -h, 0) },
        { num: 3, normal: new THREE.Vector3(0, 0, 1), center: new THREE.Vector3(0, 0, h) },
        { num: 4, normal: new THREE.Vector3(0, 0, -1), center: new THREE.Vector3(0, 0, -h) },
      ];

      d6Config.forEach((f) => {
        faces.push({ number: f.num, center: f.center, normal: f.normal });
      });

      return { geometry: new THREE.BoxGeometry(size, size, size), faces };
    }

    if (sides === 4) {
      const geo = new THREE.TetrahedronGeometry(1.22, 0).toNonIndexed();
      geo.computeVertexNormals();
      const pos = geo.attributes.position;
      for (let i = 0; i < pos.count; i += 3) {
        const v0 = new THREE.Vector3().fromBufferAttribute(pos, i);
        const v1 = new THREE.Vector3().fromBufferAttribute(pos, i + 1);
        const v2 = new THREE.Vector3().fromBufferAttribute(pos, i + 2);
        const center = new THREE.Vector3().add(v0).add(v1).add(v2).divideScalar(3);
        const normal = center.clone().normalize();
        faces.push({ number: (i / 3) + 1, center, normal });
      }
      return { geometry: geo, faces };
    }

    if (sides === 8) {
      const geo = new THREE.OctahedronGeometry(1.22, 0).toNonIndexed();
      geo.computeVertexNormals();
      const pos = geo.attributes.position;
      for (let i = 0; i < pos.count; i += 3) {
        const v0 = new THREE.Vector3().fromBufferAttribute(pos, i);
        const v1 = new THREE.Vector3().fromBufferAttribute(pos, i + 1);
        const v2 = new THREE.Vector3().fromBufferAttribute(pos, i + 2);
        const center = new THREE.Vector3().add(v0).add(v1).add(v2).divideScalar(3);
        const normal = center.clone().normalize();
        faces.push({ number: (i / 3) + 1, center, normal });
      }
      return { geometry: geo, faces };
    }

    if (sides === 10 || sides === 100) {
      const geo = new THREE.ConeGeometry(1.1, 1.65, 5).toNonIndexed();
      geo.computeVertexNormals();
      const pos = geo.attributes.position;
      const count = Math.min(10, Math.floor(pos.count / 3));
      for (let i = 0; i < count; i++) {
        const v0 = new THREE.Vector3().fromBufferAttribute(pos, i * 3);
        const v1 = new THREE.Vector3().fromBufferAttribute(pos, i * 3 + 1);
        const v2 = new THREE.Vector3().fromBufferAttribute(pos, i * 3 + 2);
        const center = new THREE.Vector3().add(v0).add(v1).add(v2).divideScalar(3);
        const normal = center.clone().normalize();
        faces.push({ number: i + 1, center, normal });
      }
      return { geometry: geo, faces };
    }

    if (sides === 12) {
      const geo = new THREE.DodecahedronGeometry(1.15, 0).toNonIndexed();
      geo.computeVertexNormals();
      const pos = geo.attributes.position;
      const faceMap = new Map<string, { center: THREE.Vector3; normal: THREE.Vector3; count: number }>();

      for (let i = 0; i < pos.count; i += 3) {
        const v0 = new THREE.Vector3().fromBufferAttribute(pos, i);
        const v1 = new THREE.Vector3().fromBufferAttribute(pos, i + 1);
        const v2 = new THREE.Vector3().fromBufferAttribute(pos, i + 2);
        const triCenter = new THREE.Vector3().add(v0).add(v1).add(v2).divideScalar(3);
        const normal = triCenter.clone().normalize();
        const key = `${Math.round(normal.x * 20)},${Math.round(normal.y * 20)},${Math.round(normal.z * 20)}`;
        if (!faceMap.has(key)) {
          faceMap.set(key, { center: new THREE.Vector3(), normal, count: 0 });
        }
        const entry = faceMap.get(key)!;
        entry.center.add(triCenter);
        entry.count += 1;
      }

      let num = 1;
      faceMap.forEach((entry) => {
        const center = entry.center.divideScalar(entry.count);
        faces.push({ number: num++, center, normal: entry.normal });
      });

      return { geometry: geo, faces };
    }

    // Default D20: Icosahedron (20 equilateral triangles)
    const geo = new THREE.IcosahedronGeometry(1.18, 0).toNonIndexed();
    geo.computeVertexNormals();
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i += 3) {
      const v0 = new THREE.Vector3().fromBufferAttribute(pos, i);
      const v1 = new THREE.Vector3().fromBufferAttribute(pos, i + 1);
      const v2 = new THREE.Vector3().fromBufferAttribute(pos, i + 2);
      const center = new THREE.Vector3().add(v0).add(v1).add(v2).divideScalar(3);
      const normal = center.clone().normalize();
      faces.push({ number: (i / 3) + 1, center, normal });
    }
    return { geometry: geo, faces };
  };

  // Trigger Tabletop Hit VFX (Shockwave ring + Particle Burst)
  const triggerTableHitVfx = useCallback((intensity: number) => {
    // 1. Shockwave Ring
    if (shockwaveRef.current) {
      shockwaveLifeRef.current = 1.0;
      shockwaveRef.current.scale.set(1, 1, 1);
      if (shockwaveRef.current.material instanceof THREE.MeshBasicMaterial) {
        shockwaveRef.current.material.opacity = Math.min(0.9, intensity * 0.7);
        shockwaveRef.current.material.color.setHex(activeSet.glowColor);
      }
    }

    // 2. Dynamic light flash
    if (keyLightRef.current) {
      keyLightRef.current.intensity = 4.8;
      setTimeout(() => {
        if (keyLightRef.current) keyLightRef.current.intensity = 3.2;
      }, 120);
    }

    // 3. 3D Particles Burst
    if (particlesRef.current) {
      const { points, velocities, lifetimes } = particlesRef.current;
      const posAttr = points.geometry.attributes.position;
      const count = posAttr.count;

      for (let i = 0; i < count; i++) {
        // Reset positions to bottom center of the die
        posAttr.setXYZ(i, (Math.random() - 0.5) * 0.4, 0.05, (Math.random() - 0.5) * 0.4);

        // Radial burst velocity
        const angle = Math.random() * Math.PI * 2;
        const speed = (Math.random() * 0.12 + 0.05) * intensity;
        velocities[i * 3] = Math.cos(angle) * speed;
        velocities[i * 3 + 1] = Math.random() * 0.12 + 0.04;
        velocities[i * 3 + 2] = Math.sin(angle) * speed;

        lifetimes[i] = 1.0;
      }
      posAttr.needsUpdate = true;
      points.visible = true;
    }

    // 4. Subtle UI Screen Rumble
    setIsScreenShaking(true);
    setTimeout(() => setIsScreenShaking(false), 160);
  }, [activeSet.glowColor]);

  // Build the 3D Die Model with TEXTURES + NUMBERS ON EVERY FACE
  const buildDieModel = useCallback((sides: number, setDef: DiceSetDef) => {
    if (!sceneRef.current) return;

    // Clean up previous die group
    if (dieGroupRef.current) {
      sceneRef.current.remove(dieGroupRef.current);
      dieGroupRef.current.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose();
          if (Array.isArray(obj.material)) {
            obj.material.forEach((m) => m.dispose());
          } else {
            obj.material.dispose();
          }
        }
      });
    }

    // Clean up cached textures
    texturesToDispose.current.forEach((t) => t.dispose());
    texturesToDispose.current = [];

    const group = new THREE.Group();
    const textureLoader = new THREE.TextureLoader();

    // 1. Extract Geometry and All Face Normals/Centers
    const { geometry, faces } = extractFaceData(sides);
    faceDataListRef.current = faces;

    // 2. Main Die Body Material (With seamless custom texture if provided)
    let bodyMapTexture: THREE.Texture | null = null;
    if (setDef.bodyTexture) {
      bodyMapTexture = textureLoader.load(setDef.bodyTexture);
      bodyMapTexture.wrapS = THREE.RepeatWrapping;
      bodyMapTexture.wrapT = THREE.RepeatWrapping;
      bodyMapTexture.repeat.set(1.4, 1.4);
      texturesToDispose.current.push(bodyMapTexture);
    }

    const bodyMaterial = new THREE.MeshStandardMaterial({
      map: bodyMapTexture || undefined,
      color: bodyMapTexture ? 0xffffff : setDef.bodyColor,
      roughness: Math.max(0.18, setDef.roughness),
      metalness: setDef.metalness,
      flatShading: true,
    });

    const bodyMesh = new THREE.Mesh(geometry, bodyMaterial);
    bodyMesh.castShadow = true;
    bodyMesh.receiveShadow = true;
    group.add(bodyMesh);

    // 3. Beveled Metallic Wireframe Facet Outlines
    const edgesGeo = new THREE.EdgesGeometry(geometry);
    const edgeLines = new THREE.LineSegments(
      edgesGeo,
      new THREE.LineBasicMaterial({ color: setDef.edgeColor })
    );
    group.add(edgeLines);

    // 4. Inner Arcane Core Glow Light
    const coreLight = new THREE.PointLight(setDef.glowColor, 2.5, 4.5);
    coreLight.position.set(0, 0, 0);
    group.add(coreLight);

    // 5. ATTACH NUMBERS OR CUSTOM NAT 20 EMBLEM TO EVERY SINGLE FACE!
    const numberPlaneSize = sides === 6 ? 1.05 : sides === 20 ? 0.58 : sides === 12 ? 0.62 : 0.58;
    const defaultPlaneNormal = new THREE.Vector3(0, 0, 1);

    faces.forEach((f) => {
      let faceTex: THREE.Texture;

      // Special custom Nat 20 emblem for the 20 face of a d20
      if (sides === 20 && f.number === 20 && setDef.nat20Emblem) {
        faceTex = createNat20Texture(setDef.nat20Emblem, `#${setDef.edgeColor.toString(16).padStart(6, '0')}`);
      } else {
        faceTex = createNumberTexture(f.number, setDef, sides);
      }
      texturesToDispose.current.push(faceTex);

      const numPlaneGeo = new THREE.PlaneGeometry(numberPlaneSize, numberPlaneSize);
      const numPlaneMat = new THREE.MeshBasicMaterial({
        map: faceTex,
        transparent: true,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        side: THREE.DoubleSide,
      });

      const numMesh = new THREE.Mesh(numPlaneGeo, numPlaneMat);

      // Position slightly elevated above face to guarantee zero z-fighting
      const offsetDist = sides === 6 ? 0.01 : 0.015;
      numMesh.position.copy(f.center.clone().add(f.normal.clone().multiplyScalar(offsetDist)));

      // Align plane normal with face normal
      numMesh.quaternion.setFromUnitVectors(defaultPlaneNormal, f.normal);

      group.add(numMesh);
    });

    // Orient die initially so the highest face (e.g. 20 on d20) is facing camera proudly on tray
    const initialFace = faces.find((f) => f.number === sides) || faces[0];
    if (initialFace) {
      const targetWorldDir = new THREE.Vector3(0, 0.92, 0.38).normalize();
      const targetQuat = new THREE.Quaternion().setFromUnitVectors(initialFace.normal, targetWorldDir);
      physicsRef.current.targetFaceRot.copy(targetQuat);
      group.quaternion.copy(targetQuat);
    }

    if (secondDieGroupRef.current) {
      sceneRef.current.remove(secondDieGroupRef.current);
      secondDieGroupRef.current = null;
    }

    if (rollMode === 'advantage' || rollMode === 'disadvantage') {
      group.position.set(-1.1, 0.8, 0);
      const secondGroup = group.clone(true);
      secondGroup.position.set(1.1, 0.8, 0);
      sceneRef.current.add(secondGroup);
      secondDieGroupRef.current = secondGroup;
    } else {
      group.position.set(0, 0.8, 0);
    }

    sceneRef.current.add(group);
    dieGroupRef.current = group;
  }, [diceSettings.customEdgeColor, rollMode]);

  // Update dice settings and persist
  const handleUpdateSettings = (newSettings: DiceCustomizationSettings) => {
    setDiceSettings(newSettings);
    try {
      localStorage.setItem('runeterra_dice_settings', JSON.stringify(newSettings));
    } catch (e) {}
  };

  // Sync selectedSides from parent component
  useEffect(() => {
    if (selectedSides && selectedSides !== currentSides) {
      setCurrentSides(selectedSides);
    }
  }, [selectedSides, currentSides]);

  // Rebuild die model whenever sides, set, or rollMode changes
  useEffect(() => {
    if (sceneRef.current) {
      buildDieModel(currentSides, activeSet);
    }
  }, [currentSides, activeSet, rollMode, buildDieModel]);

  // Update tray floor and rim when trayStyle changes
  useEffect(() => {
    if (floorMeshRef.current && ringMeshRef.current) {
      const activeTray = DICE_TRAYS.find(t => t.id === diceSettings.trayStyle) || DICE_TRAYS[0];
      if (floorMeshRef.current.material instanceof THREE.MeshStandardMaterial) {
        floorMeshRef.current.material.color.setHex(activeTray.floorColor);
        floorMeshRef.current.material.roughness = activeTray.roughness;
        floorMeshRef.current.material.metalness = activeTray.metalness;
      }
      if (ringMeshRef.current.material instanceof THREE.MeshStandardMaterial) {
        ringMeshRef.current.material.color.setHex(activeTray.rimColor);
      }
    }
  }, [diceSettings.trayStyle]);

  // Initialize Three.js Viewport once on mount
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = container.clientWidth || 320;
    const height = container.clientHeight || 260;

    // 1. Scene
    const scene = new THREE.Scene();
    sceneRef.current = scene;
    scene.background = new THREE.Color(0x070a12); // Deep Obsidian felt tray

    // 2. Camera centered on the dice tray with ample headroom and padding
    const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 100);
    camera.position.set(0, 8.4, 11.2);
    camera.lookAt(0, 0.65, 0);
    cameraRef.current = camera;

    // 3. Renderer with Mobile Safeguards & WebGL Fallback
    let renderer: THREE.WebGLRenderer;
    const isMobile = typeof window !== 'undefined' && window.innerWidth < 640;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isMobile,
        alpha: false,
        powerPreference: 'default',
      });
    } catch (e) {
      console.warn('WebGL init failed, switching to 2D dice arena:', e);
      setWebglError(true);
      return;
    }
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2));
    renderer.setClearColor(0x070a12, 1);
    if (!isMobile) {
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    }
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.touchAction = 'none';
    rendererRef.current = renderer;
    container.replaceChildren(renderer.domElement);

    // 4. Studio Lighting
    const ambientLight = new THREE.AmbientLight(0xffffff, 1.6);
    scene.add(ambientLight);

    const keyLight = new THREE.DirectionalLight(0xfff7ed, 3.2);
    keyLight.position.set(5, 11, 6);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.width = 1024;
    keyLight.shadow.mapSize.height = 1024;
    keyLight.shadow.bias = -0.0004;
    scene.add(keyLight);
    keyLightRef.current = keyLight;

    const rimLight = new THREE.PointLight(0xa855f7, 2.5, 18);
    rimLight.position.set(-6, 5, -4);
    scene.add(rimLight);

    const fillLight = new THREE.PointLight(0xf59e0b, 1.8, 14);
    fillLight.position.set(4, 2, 3);
    scene.add(fillLight);

    // 5. Tabletop Felt Tray with Customizable Linings
    const activeTray = DICE_TRAYS.find(t => t.id === diceSettings.trayStyle) || DICE_TRAYS[0];
    const floorGeo = new THREE.PlaneGeometry(16, 16);
    const floorMat = new THREE.MeshStandardMaterial({
      color: activeTray.floorColor,
      roughness: activeTray.roughness,
      metalness: activeTray.metalness,
    });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = 0;
    floor.receiveShadow = true;
    scene.add(floor);
    floorMeshRef.current = floor;

    // Golden / Silver circular tray rim
    const ringGeo = new THREE.RingGeometry(3.6, 3.8, 48);
    const ringMat = new THREE.MeshStandardMaterial({
      color: activeTray.rimColor,
      metalness: 0.85,
      roughness: 0.25,
      side: THREE.DoubleSide,
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.01;
    scene.add(ring);
    ringMeshRef.current = ring;

    // 6. Expanding Shockwave Ring Mesh on Hit
    const shockwaveGeo = new THREE.RingGeometry(0.8, 1.1, 32);
    const shockwaveMat = new THREE.MeshBasicMaterial({
      color: 0xf59e0b,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const shockwave = new THREE.Mesh(shockwaveGeo, shockwaveMat);
    shockwave.rotation.x = -Math.PI / 2;
    shockwave.position.y = 0.02;
    scene.add(shockwave);
    shockwaveRef.current = shockwave;

    // 7. Tabletop Hit Particle Sparks System
    const particleCount = 35;
    const particlePositions = new Float32Array(particleCount * 3);
    const particleVelocities = new Float32Array(particleCount * 3);
    const particleLifetimes = new Float32Array(particleCount);

    const particleGeo = new THREE.BufferGeometry();
    particleGeo.setAttribute('position', new THREE.BufferAttribute(particlePositions, 3));
    const particleMat = new THREE.PointsMaterial({
      size: 0.15,
      color: 0xfacc15,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const particlePoints = new THREE.Points(particleGeo, particleMat);
    particlePoints.visible = false;
    scene.add(particlePoints);

    particlesRef.current = {
      points: particlePoints,
      velocities: particleVelocities,
      lifetimes: particleLifetimes,
    };

    // Build initial die
    buildDieModel(currentSides, activeSet);

    // 8. Animation Loop with Physics & Impact Sounds
    let running = true;
    const animate = () => {
      if (!running) return;
      animFrameRef.current = requestAnimationFrame(animate);

      const phys = physicsRef.current;
      const group = dieGroupRef.current;

      if (group) {
        if (phys.bouncesRemaining > 0 || phys.velY !== 0 || Math.abs(phys.rotVelX) > 0.04) {
          phys.velY -= 0.38; // Gravity
          phys.posY += phys.velY * 0.04;

          // Ground bounce event!
          if (phys.posY <= 0.8) {
            phys.posY = 0.8;
            if (phys.bouncesRemaining > 0) {
              const impactVel = Math.abs(phys.velY);
              phys.velY = -phys.velY * 0.44; // Elastic rebound
              phys.bouncesRemaining -= 1;
              phys.rotVelX *= 0.76;
              phys.rotVelY *= 0.76;
              phys.rotVelZ *= 0.76;

              // TRIGGER SOUND & VFX ON TABLE IMPACT!
              if (diceSettings.soundEnabled && performance.now() - phys.lastBounceTime > 90) {
                playDiceImpactSound(impactVel, diceSettings.customSound || activeSet.soundProfile, diceSettings.soundVolume);
                phys.lastBounceTime = performance.now();
              }
              triggerTableHitVfx(impactVel);
            } else {
              phys.velY = 0;
            }
          }

          group.rotation.x += phys.rotVelX;
          group.rotation.y += phys.rotVelY;
          group.rotation.z += phys.rotVelZ;
          group.position.y = phys.posY;
        } else {
          // Settled: Smoothly align so the winning number face directly faces the camera!
          group.quaternion.slerp(phys.targetFaceRot, 0.14);
          group.position.y = THREE.MathUtils.lerp(group.position.y, 0.8, 0.12);
        }
      }

      // 8b. Animate Secondary Die (for Advantage / Disadvantage)
      const sGroup = secondDieGroupRef.current;
      const sPhys = secondPhysicsRef.current;
      if (sGroup) {
        if (sPhys.bouncesRemaining > 0 || sPhys.velY !== 0 || Math.abs(sPhys.rotVelX) > 0.04) {
          sPhys.velY -= 0.38;
          sPhys.posY += sPhys.velY * 0.04;

          if (sPhys.posY <= 0.8) {
            sPhys.posY = 0.8;
            if (sPhys.bouncesRemaining > 0) {
              const impactVel = Math.abs(sPhys.velY);
              sPhys.velY = -sPhys.velY * 0.44;
              sPhys.bouncesRemaining -= 1;
              sPhys.rotVelX *= 0.76;
              sPhys.rotVelY *= 0.76;
              sPhys.rotVelZ *= 0.76;
            } else {
              sPhys.velY = 0;
            }
          }

          sGroup.rotation.x += sPhys.rotVelX;
          sGroup.rotation.y += sPhys.rotVelY;
          sGroup.rotation.z += sPhys.rotVelZ;
          sGroup.position.y = sPhys.posY;
        } else {
          sGroup.quaternion.slerp(sPhys.targetFaceRot, 0.14);
          sGroup.position.y = THREE.MathUtils.lerp(sGroup.position.y, 0.8, 0.12);
        }
      }

      // Update Table Shockwave Animation
      if (shockwaveRef.current && shockwaveLifeRef.current > 0) {
        shockwaveLifeRef.current -= 0.045;
        const progress = 1.0 - shockwaveLifeRef.current;
        const scale = 1.0 + progress * 2.6;
        shockwaveRef.current.scale.set(scale, scale, scale);
        if (shockwaveRef.current.material instanceof THREE.MeshBasicMaterial) {
          shockwaveRef.current.material.opacity = Math.max(0, shockwaveLifeRef.current * 0.85);
        }
      }

      // Update Particle Sparks
      if (particlesRef.current && particlesRef.current.points.visible) {
        const { points, velocities, lifetimes } = particlesRef.current;
        const posAttr = points.geometry.attributes.position;
        let anyAlive = false;

        for (let i = 0; i < particleCount; i++) {
          if (lifetimes[i] > 0) {
            lifetimes[i] -= 0.04;
            const px = posAttr.getX(i) + velocities[i * 3];
            const py = posAttr.getY(i) + velocities[i * 3 + 1];
            const pz = posAttr.getZ(i) + velocities[i * 3 + 2];

            velocities[i * 3 + 1] -= 0.008; // particle gravity
            posAttr.setXYZ(i, px, Math.max(0.01, py), pz);
            anyAlive = true;
          }
        }
        posAttr.needsUpdate = true;
        if (!anyAlive) points.visible = false;
      }

      renderer.render(scene, camera);
    };

    animate();

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const cr = entry.contentRect;
        if (cr.width > 0 && cr.height > 0) {
          camera.aspect = cr.width / cr.height;
          camera.updateProjectionMatrix();
          renderer.setSize(cr.width, cr.height);
        }
      }
    });
    if (container) {
      resizeObserver.observe(container);
    }

    return () => {
      running = false;
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
      resizeObserver.disconnect();
      renderer.dispose();
      floorGeo.dispose();
      floorMat.dispose();
      ringGeo.dispose();
      ringMat.dispose();
      shockwaveGeo.dispose();
      shockwaveMat.dispose();
      particleGeo.dispose();
      particleMat.dispose();
      texturesToDispose.current.forEach((t) => t.dispose());
    };
  }, []);

  // Select Die Sides
  const handleSelectSides = (sides: number) => {
    setCurrentSides(sides);
    if (onSidesChange) onSidesChange(sides);
  };

  // ROLL 3D DIE ACTION (Handles Standard, Dual-Die Advantage/Disadvantage, and Multi-Die Pools)
  const roll3DDie = useCallback(() => {
    if (isRolling) return;
    setIsRolling(true);
    setLastResult(null);

    // Initial audio roll launch
    if (diceSettings.soundEnabled) {
      playDiceImpactSound(0.85, diceSettings.customSound || activeSet.soundProfile, diceSettings.soundVolume * 0.7);
    }

    if (rollMode === 'advantage' || rollMode === 'disadvantage') {
      // 1. Dual-Die Roll for Advantage / Disadvantage
      const roll1 = Math.floor(Math.random() * currentSides) + 1;
      const roll2 = Math.floor(Math.random() * currentSides) + 1;
      const kept = rollMode === 'advantage' ? Math.max(roll1, roll2) : Math.min(roll1, roll2);
      const dropped = rollMode === 'advantage' ? Math.min(roll1, roll2) : Math.max(roll1, roll2);
      const isCrit = currentSides === 20 && kept === 20;
      const isFumble = currentSides === 20 && kept === 1;

      // 2. Setup Die 1 physics
      const phys = physicsRef.current;
      phys.posY = 2.4;
      phys.velY = -0.9;
      phys.rotVelX = (Math.random() * 0.45 + 0.35) * (Math.random() > 0.5 ? 1 : -1);
      phys.rotVelY = (Math.random() * 0.55 + 0.4) * (Math.random() > 0.5 ? 1 : -1);
      phys.rotVelZ = (Math.random() * 0.35 + 0.25) * (Math.random() > 0.5 ? 1 : -1);
      phys.bouncesRemaining = 3;
      phys.finalNumber = roll1;
      phys.lastBounceTime = 0;

      const targetFace1 = faceDataListRef.current.find((f) => f.number === roll1) || faceDataListRef.current[0];
      if (targetFace1) {
        const targetWorldDir = new THREE.Vector3(0, 0.92, 0.38).normalize();
        phys.targetFaceRot.copy(new THREE.Quaternion().setFromUnitVectors(targetFace1.normal, targetWorldDir));
      }

      // 3. Setup Die 2 physics
      const sPhys = secondPhysicsRef.current;
      sPhys.posY = 2.45;
      sPhys.velY = -0.95;
      sPhys.rotVelX = (Math.random() * 0.45 + 0.35) * (Math.random() > 0.5 ? 1 : -1);
      sPhys.rotVelY = (Math.random() * 0.55 + 0.4) * (Math.random() > 0.5 ? 1 : -1);
      sPhys.rotVelZ = (Math.random() * 0.35 + 0.25) * (Math.random() > 0.5 ? 1 : -1);
      sPhys.bouncesRemaining = 3;
      sPhys.finalNumber = roll2;

      const targetFace2 = faceDataListRef.current.find((f) => f.number === roll2) || faceDataListRef.current[0];
      if (targetFace2) {
        const targetWorldDir = new THREE.Vector3(0, 0.92, 0.38).normalize();
        sPhys.targetFaceRot.copy(new THREE.Quaternion().setFromUnitVectors(targetFace2.normal, targetWorldDir));
      }

      setTimeout(() => {
        setIsRolling(false);
        phys.bouncesRemaining = 0;
        phys.velY = 0;
        phys.rotVelX = 0;
        phys.rotVelY = 0;
        phys.rotVelZ = 0;

        sPhys.bouncesRemaining = 0;
        sPhys.velY = 0;
        sPhys.rotVelX = 0;
        sPhys.rotVelY = 0;
        sPhys.rotVelZ = 0;

        const total = kept + customModifier;
        const res = {
          roll: kept,
          sides: currentSides,
          total,
          isCrit,
          isFumble,
          mode: rollMode,
          secondRoll: roll2,
          kept,
          dropped,
          poolRolls: [roll1, roll2],
        };
        setLastResult(res);

        if (diceSettings.soundEnabled) {
          if (isCrit) {
            playNat20Celebration(diceSettings.customSound || activeSet.soundProfile, diceSettings.soundVolume);
          } else if (isFumble) {
            playNat1Fumble(diceSettings.soundVolume);
          }
        }

        if (isCrit && triggerBurst && containerRef.current) {
          const rect = containerRef.current.getBoundingClientRect();
          triggerBurst(rect.left + rect.width / 2, rect.top + rect.height / 2, {
            count: 35,
            colors: ['#ffd700', '#10b981', '#ffffff'],
          });
        }

        if (onRollComplete) onRollComplete(res);
      }, 1250);

    } else if (rollMode === 'pool') {
      // Multi-Dice Pool Roll
      const count = Math.max(2, Math.min(12, poolDiceCount));
      const pool = Array.from({ length: count }, () => Math.floor(Math.random() * currentSides) + 1);
      const poolSum = pool.reduce((a, b) => a + b, 0);

      // Primary die displays first roll
      const primaryVal = pool[0];
      const phys = physicsRef.current;
      phys.posY = 2.4;
      phys.velY = -0.9;
      phys.rotVelX = (Math.random() * 0.45 + 0.35) * (Math.random() > 0.5 ? 1 : -1);
      phys.rotVelY = (Math.random() * 0.55 + 0.4) * (Math.random() > 0.5 ? 1 : -1);
      phys.rotVelZ = (Math.random() * 0.35 + 0.25) * (Math.random() > 0.5 ? 1 : -1);
      phys.bouncesRemaining = 3;
      phys.finalNumber = primaryVal;
      phys.lastBounceTime = 0;

      const targetFace = faceDataListRef.current.find((f) => f.number === primaryVal) || faceDataListRef.current[0];
      if (targetFace) {
        const targetWorldDir = new THREE.Vector3(0, 0.92, 0.38).normalize();
        phys.targetFaceRot.copy(new THREE.Quaternion().setFromUnitVectors(targetFace.normal, targetWorldDir));
      }

      setTimeout(() => {
        setIsRolling(false);
        phys.bouncesRemaining = 0;
        phys.velY = 0;
        phys.rotVelX = 0;
        phys.rotVelY = 0;
        phys.rotVelZ = 0;

        const total = poolSum + customModifier;
        const res = {
          roll: primaryVal,
          sides: currentSides,
          total,
          mode: 'pool',
          poolRolls: pool,
        };
        setLastResult(res);

        if (onRollComplete) onRollComplete(res);
      }, 1250);

    } else {
      // Standard Single Die Roll
      const rolledVal = Math.floor(Math.random() * currentSides) + 1;
      const isCrit = currentSides === 20 && rolledVal === 20;
      const isFumble = currentSides === 20 && rolledVal === 1;

      const phys = physicsRef.current;
      phys.posY = 2.4;
      phys.velY = -0.9;
      phys.rotVelX = (Math.random() * 0.45 + 0.35) * (Math.random() > 0.5 ? 1 : -1);
      phys.rotVelY = (Math.random() * 0.55 + 0.4) * (Math.random() > 0.5 ? 1 : -1);
      phys.rotVelZ = (Math.random() * 0.35 + 0.25) * (Math.random() > 0.5 ? 1 : -1);
      phys.bouncesRemaining = 3;
      phys.finalNumber = rolledVal;
      phys.lastBounceTime = 0;

      const targetFace = faceDataListRef.current.find((f) => f.number === rolledVal) || faceDataListRef.current[0];
      if (targetFace) {
        const targetWorldDir = new THREE.Vector3(0, 0.92, 0.38).normalize();
        const targetQuat = new THREE.Quaternion().setFromUnitVectors(targetFace.normal, targetWorldDir);
        phys.targetFaceRot.copy(targetQuat);
      }

      setTimeout(() => {
        setIsRolling(false);
        phys.bouncesRemaining = 0;
        phys.velY = 0;
        phys.rotVelX = 0;
        phys.rotVelY = 0;
        phys.rotVelZ = 0;

        const total = rolledVal + customModifier;
        const res = { roll: rolledVal, sides: currentSides, total, isCrit, isFumble };
        setLastResult(res);

        if (diceSettings.soundEnabled) {
          if (isCrit) {
            playNat20Celebration(diceSettings.customSound || activeSet.soundProfile, diceSettings.soundVolume);
          } else if (isFumble) {
            playNat1Fumble(diceSettings.soundVolume);
          }
        }

        if (isCrit && triggerBurst && containerRef.current) {
          const rect = containerRef.current.getBoundingClientRect();
          triggerBurst(rect.left + rect.width / 2, rect.top + rect.height / 2, {
            count: activeSet.isLimitedEdition ? 40 : 25,
            colors: activeSet.isLimitedEdition 
              ? ['#ec4899', '#facc15', '#38bdf8', '#a855f7'] 
              : ['#ffd700', '#10b981', '#ffffff'],
          });
        }

        if (onRollComplete) {
          onRollComplete(res);
        }
      }, 1250);
    }
  }, [currentSides, isRolling, customModifier, onRollComplete, diceSettings, activeSet, triggerBurst, rollMode, poolDiceCount]);

  return (
    <div className="space-y-3">
      {/* 3D Dice Viewport */}
      <div 
        className={`relative rounded-2xl overflow-hidden border-2 border-slate-700/80 shadow-2xl bg-slate-950 transition-transform duration-75 ${
          isScreenShaking ? 'translate-y-0.5 scale-[0.995]' : ''
        }`}
      >
        <div
          ref={containerRef}
          className="w-full h-44 sm:h-48 cursor-pointer select-none touch-none"
          onClick={roll3DDie}
          onTouchEnd={(e) => {
            e.preventDefault();
            roll3DDie();
          }}
        />

        {/* 2D Fallback Dice Arena if WebGL fails on budget device */}
        {webglError && (
          <div
            className="absolute inset-0 bg-[#070a12] flex flex-col items-center justify-center p-4 cursor-pointer select-none"
            onClick={roll3DDie}
            onTouchEnd={(e) => {
              e.preventDefault();
              roll3DDie();
            }}
          >
            <div className={`w-20 h-20 rounded-2xl border-2 border-amber-500/60 bg-gradient-to-br from-amber-950/60 to-black flex items-center justify-center shadow-2xl transition-transform duration-300 ${
              isRolling ? 'rotate-180 scale-110 animate-bounce' : 'hover:scale-105'
            }`}>
              <span className="font-display font-black text-3xl text-amber-300">
                {isRolling ? '...' : (lastResult ? lastResult.roll : `d${currentSides}`)}
              </span>
            </div>
            <p className="mt-3 text-xs text-zinc-400 font-mono text-center">
              {isRolling ? 'Rolling in Runeterra Arena...' : `Tap to Roll d${currentSides}`}
            </p>
          </div>
        )}

        {/* Top Header Overlay */}
        <div className="absolute top-2 left-3 right-3 flex items-center justify-between pointer-events-none text-xs font-mono">
          <div className="flex items-center gap-1.5 bg-black/70 backdrop-blur-md px-2.5 py-1 rounded-lg border border-slate-700 shadow pointer-events-auto">
            <span className="w-2 h-2 rounded-full bg-cyan-400 animate-ping"></span>
            <span className="font-bold text-white text-[11px] truncate max-w-[130px] sm:max-w-[180px]">
              {activeSet.name} (d{currentSides})
            </span>
          </div>

          <div className="flex items-center gap-1.5 pointer-events-auto">
            {/* Sound Toggle Button */}
            <button
              type="button"
              onClick={() => handleUpdateSettings({ ...diceSettings, soundEnabled: !diceSettings.soundEnabled })}
              className={`p-1.5 rounded-lg border backdrop-blur-md transition-colors ${
                diceSettings.soundEnabled
                  ? 'bg-black/60 border-emerald-500/50 text-emerald-300 hover:text-white'
                  : 'bg-black/60 border-slate-700 text-slate-500 hover:text-slate-300'
              }`}
              title={diceSettings.soundEnabled ? 'Mute physical dice audio' : 'Unmute physical dice audio'}
            >
              {diceSettings.soundEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
            </button>

            {/* Shop & Armory Button */}
            <button
              type="button"
              onClick={() => setIsShopOpen(true)}
              className="px-2.5 py-1 rounded-lg bg-indigo-600/90 hover:bg-indigo-500 border border-indigo-400/50 text-white font-bold flex items-center gap-1.5 shadow-lg shadow-indigo-600/30 text-[10px] tracking-wider uppercase transition-all"
            >
              <ShoppingBag className="w-3.5 h-3.5 text-amber-300" />
              <span>Dice Shop</span>
              <span className="w-1.5 h-1.5 rounded-full bg-pink-400"></span>
            </button>
          </div>
        </div>

        {/* Click/Tap Arena to Roll Hint */}
        <div className="absolute top-10 right-3 pointer-events-none">
          <span className="text-[10px] text-zinc-300 bg-black/70 px-2.5 py-1 rounded-md backdrop-blur-sm border border-zinc-700 shadow flex items-center gap-1 font-mono">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
            Tap to Roll
          </span>
        </div>

        {/* Dynamic Roll Result Display Banner */}
        {lastResult && (
          <div className="absolute bottom-2.5 left-1/2 -translate-x-1/2 bg-black/95 backdrop-blur-md border border-slate-600 px-5 py-2 rounded-2xl text-center shadow-2xl flex items-center gap-3 animate-fade-in font-mono z-10 max-w-[92%]">
            <div>
              <span className="text-[10px] uppercase tracking-wider block font-bold text-slate-400">
                {lastResult.isCrit ? (
                  <span className="text-amber-400 flex items-center gap-1 justify-center">
                    <span>👑 CRITICAL HIT (NAT 20)!</span>
                  </span>
                ) : lastResult.isFumble ? (
                  <span className="text-rose-400">💀 CRITICAL FUMBLE (NAT 1)!</span>
                ) : lastResult.mode === 'advantage' ? (
                  <span className="text-emerald-400 font-bold">⭐ ADVANTAGE ROLL</span>
                ) : lastResult.mode === 'disadvantage' ? (
                  <span className="text-amber-400 font-bold">⚠️ DISADVANTAGE ROLL</span>
                ) : lastResult.mode === 'pool' ? (
                  <span className="text-cyan-400 font-bold">💥 DICE POOL ({lastResult.poolRolls?.length}d{lastResult.sides})</span>
                ) : (
                  `d${lastResult.sides} Result`
                )}
              </span>

              {lastResult.mode === 'advantage' || lastResult.mode === 'disadvantage' ? (
                <div className="flex items-center justify-center gap-2 mt-0.5">
                  <span className="text-xs text-emerald-300 font-bold px-2 py-0.5 rounded bg-emerald-950/80 border border-emerald-500/40">
                    Kept: {lastResult.kept}
                  </span>
                  <span className="text-xs text-slate-500 line-through px-1.5 py-0.5 rounded bg-slate-900 border border-slate-800">
                    Drop: {lastResult.dropped}
                  </span>
                  {customModifier !== 0 && (
                    <span className="text-xs text-slate-300 font-mono">
                      ({customModifier > 0 ? `+${customModifier}` : customModifier} Mod = <strong className="text-amber-300">{lastResult.total}</strong>)
                    </span>
                  )}
                </div>
              ) : lastResult.mode === 'pool' && lastResult.poolRolls ? (
                <div className="flex flex-col items-center mt-0.5">
                  <div className="flex items-center gap-1 text-[11px] text-slate-300">
                    <span>Pool: [{lastResult.poolRolls.join(', ')}]</span>
                    {customModifier !== 0 && <span className="text-amber-300">({customModifier > 0 ? `+${customModifier}` : customModifier} Mod)</span>}
                  </div>
                  <span className="font-display font-black text-2xl text-cyan-300">
                    Total: {lastResult.total}
                  </span>
                </div>
              ) : (
                <span className={`font-display font-black text-2xl ${
                  lastResult.isCrit ? 'text-amber-300 drop-shadow-[0_0_12px_rgba(250,204,21,0.6)]' : lastResult.isFumble ? 'text-rose-400' : 'text-white'
                }`}>
                  {lastResult.roll} {customModifier !== 0 && (
                    <span className="text-sm font-mono text-slate-300 font-normal ml-1">
                      {customModifier > 0 ? `+ ${customModifier}` : `- ${Math.abs(customModifier)}`} = <strong className="text-amber-300 font-bold">{lastResult.total}</strong>
                    </span>
                  )}
                </span>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Interactive Roll Modifier Control Bar */}
      <div className="flex flex-wrap items-center justify-between gap-1.5 p-2 rounded-xl bg-slate-900/90 border border-slate-800 text-xs font-mono">
        <div className="flex items-center gap-1.5">
          <span className="text-[10px] uppercase font-bold text-amber-400">Modifier:</span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setCustomModifier((m) => m - 1)}
              className="w-6 h-6 rounded bg-slate-800 hover:bg-slate-700 text-white font-bold flex items-center justify-center border border-slate-700"
              title="Decrease Modifier"
            >
              -
            </button>
            <input
              type="number"
              value={customModifier}
              onChange={(e) => setCustomModifier(Number(e.target.value) || 0)}
              className="w-12 bg-slate-800 border border-slate-700 text-center font-bold text-amber-300 rounded py-0.5 text-xs focus:outline-none focus:border-cyan-400"
            />
            <button
              type="button"
              onClick={() => setCustomModifier((m) => m + 1)}
              className="w-6 h-6 rounded bg-slate-800 hover:bg-slate-700 text-white font-bold flex items-center justify-center border border-slate-700"
              title="Increase Modifier"
            >
              +
            </button>
          </div>
        </div>

        {/* Quick Mod Chips */}
        <div className="flex items-center gap-1 overflow-x-auto text-[10px]">
          {[-2, -1, 0, 1, 2, 3, 4, 5, 7].map((mVal) => (
            <button
              key={mVal}
              type="button"
              onClick={() => setCustomModifier(mVal)}
              className={`px-1.5 py-0.5 rounded transition-all font-bold ${
                customModifier === mVal
                  ? 'bg-amber-400 text-black shadow'
                  : 'bg-slate-800 text-slate-400 hover:text-white'
              }`}
            >
              {mVal >= 0 ? `+${mVal}` : mVal}
            </button>
          ))}
        </div>
      </div>

      {/* Roll Mode Selector & Quick Presets Bar */}
      <div className="flex flex-col gap-2 p-2 rounded-xl bg-slate-900/90 border border-slate-800 text-xs font-mono">
        <div className="flex items-center justify-between gap-1">
          <span className="text-[10px] uppercase font-bold text-slate-400">Mode:</span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setRollMode('normal')}
              className={`px-2 py-0.5 rounded text-[11px] font-bold transition-all ${
                rollMode === 'normal'
                  ? 'bg-slate-200 text-slate-950 shadow'
                  : 'bg-slate-800 text-slate-400 hover:text-white'
              }`}
            >
              1 Die
            </button>
            <button
              type="button"
              onClick={() => {
                setRollMode('advantage');
                setCurrentSides(20);
                if (onSidesChange) onSidesChange(20);
              }}
              className={`px-2 py-0.5 rounded text-[11px] font-bold transition-all ${
                rollMode === 'advantage'
                  ? 'bg-emerald-500 text-slate-950 shadow'
                  : 'bg-slate-800 text-emerald-400 hover:bg-slate-700'
              }`}
            >
              ⭐ Adv
            </button>
            <button
              type="button"
              onClick={() => {
                setRollMode('disadvantage');
                setCurrentSides(20);
                if (onSidesChange) onSidesChange(20);
              }}
              className={`px-2 py-0.5 rounded text-[11px] font-bold transition-all ${
                rollMode === 'disadvantage'
                  ? 'bg-amber-500 text-slate-950 shadow'
                  : 'bg-slate-800 text-amber-400 hover:bg-slate-700'
              }`}
            >
              ⚠️ Disadv
            </button>
            <button
              type="button"
              onClick={() => setRollMode('pool')}
              className={`px-2 py-0.5 rounded text-[11px] font-bold transition-all ${
                rollMode === 'pool'
                  ? 'bg-cyan-500 text-slate-950 shadow'
                  : 'bg-slate-800 text-cyan-400 hover:bg-slate-700'
              }`}
            >
              💥 Pool
            </button>
          </div>
        </div>

        {/* Pool Counter Controls if in Pool Mode */}
        {rollMode === 'pool' && (
          <div className="flex items-center justify-between pt-1 border-t border-slate-800 text-xs">
            <span className="text-slate-400 text-[11px]">Dice Count:</span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPoolDiceCount((c) => Math.max(2, c - 1))}
                className="w-6 h-6 rounded bg-slate-800 hover:bg-slate-700 text-white font-bold flex items-center justify-center border border-slate-700"
              >
                -
              </button>
              <span className="font-bold text-cyan-300 w-6 text-center text-sm">{poolDiceCount}</span>
              <button
                type="button"
                onClick={() => setPoolDiceCount((c) => Math.min(12, c + 1))}
                className="w-6 h-6 rounded bg-slate-800 hover:bg-slate-700 text-white font-bold flex items-center justify-center border border-slate-700"
              >
                +
              </button>
              <span className="text-[10px] text-slate-400">({poolDiceCount}d{currentSides})</span>
            </div>
          </div>
        )}

        {/* Quick RPG Presets */}
        <div className="flex items-center gap-1 pt-1 border-t border-slate-800 overflow-x-auto text-[10px]">
          <span className="text-slate-500 shrink-0">Presets:</span>
          <button
            type="button"
            onClick={() => {
              setCurrentSides(6);
              setRollMode('pool');
              setPoolDiceCount(2);
              if (onSidesChange) onSidesChange(6);
            }}
            className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 whitespace-nowrap"
          >
            ⚔️ Greatsword (2d6)
          </button>
          <button
            type="button"
            onClick={() => {
              setCurrentSides(6);
              setRollMode('pool');
              setPoolDiceCount(8);
              if (onSidesChange) onSidesChange(6);
            }}
            className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-rose-300 whitespace-nowrap"
          >
            🔥 Fireball (8d6)
          </button>
          <button
            type="button"
            onClick={() => {
              setCurrentSides(4);
              setRollMode('pool');
              setPoolDiceCount(2);
              if (onSidesChange) onSidesChange(4);
            }}
            className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-emerald-300 whitespace-nowrap"
          >
            🧪 Potion (2d4)
          </button>
        </div>
      </div>

      {/* Die Type Selectors */}
      <div className="flex items-center justify-between gap-1 overflow-x-auto text-xs font-mono pt-0.5">
        {[4, 6, 8, 10, 12, 20, 100].map((sides) => (
          <button
            key={sides}
            type="button"
            onClick={() => handleSelectSides(sides)}
            className={`flex-1 py-1.5 px-2 rounded-lg border text-center transition-all ${
              currentSides === sides
                ? 'bg-slate-200 text-slate-950 font-bold border-white shadow-md'
                : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
            }`}
          >
            d{sides}
          </button>
        ))}
      </div>

      {/* Tray & Equipped Set Bar */}
      <div className="flex items-center justify-between p-2 rounded-xl bg-slate-900 border border-slate-800 text-xs font-mono">
        <div className="flex items-center gap-1.5">
          <span className="text-[10px] uppercase text-slate-400">Tray:</span>
          <select
            value={diceSettings.trayStyle || 'silver_filigree'}
            onChange={(e) => handleUpdateSettings({ ...diceSettings, trayStyle: e.target.value })}
            className="bg-slate-800 border border-slate-700 text-white rounded px-2 py-0.5 text-[11px] focus:outline-none focus:border-cyan-400"
          >
            {DICE_TRAYS.map((tray) => (
              <option key={tray.id} value={tray.id}>
                {tray.name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setIsShopOpen(true)}
            className="text-[11px] font-bold text-white px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 flex items-center gap-1.5 transition-colors"
          >
            <span>{activeSet.name}</span>
            <Sliders className="w-3 h-3 text-cyan-400" />
          </button>
        </div>
      </div>

      {/* Main Roll Trigger Button */}
      <button
        type="button"
        disabled={isRolling}
        onClick={roll3DDie}
        className={`w-full py-2.5 rounded-xl text-xs font-display font-bold uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg transition-all ${
          isRolling 
            ? 'opacity-70 cursor-not-allowed bg-slate-800 text-slate-400' 
            : 'bg-slate-100 hover:bg-white text-slate-950 shadow-white/10'
        }`}
      >
        <Dices className={`w-4 h-4 ${isRolling ? 'animate-spin' : ''}`} />
        <span>
          {isRolling 
            ? 'Rolling in 3D Arena...' 
            : rollMode === 'advantage'
            ? `Roll Advantage (2 x d${currentSides})`
            : rollMode === 'disadvantage'
            ? `Roll Disadvantage (2 x d${currentSides})`
            : rollMode === 'pool'
            ? `Roll Pool (${poolDiceCount}d${currentSides})`
            : `Roll 3D d${currentSides}`}
        </span>
      </button>

      {/* Pro Dice Shop & Armory Modal */}
      <DiceShopModal
        isOpen={isShopOpen}
        onClose={() => setIsShopOpen(false)}
        currentSettings={diceSettings}
        onUpdateSettings={handleUpdateSettings}
        triggerBurst={triggerBurst}
        onSelectSides={handleSelectSides}
      />
    </div>
  );
};
