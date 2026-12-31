import * as THREE from 'three';
import { ColliderBox } from './house';
import { VoxelTextureLibrary } from './textures';
import { CityPlaceHUD, TimePreset } from './types';
import { buildCityVehicle, CityVehicle } from './vehicles';

export interface CityLandmarkDef extends CityPlaceHUD {
  dropSpot: { x: number; z: number; yaw: number };
  parkSpot: { x: number; z: number; yaw: number };
  radius: number;
}

export interface CitySitSpot {
  id: string;
  label: string;
  place: string;
  foodPlace?: 'restaurant' | 'park' | 'mall';
  floor?: number;
  x: number;
  z: number;
  radius: number;
  seatA: { x: number; y: number; z: number; yaw: number };
  seatB: { x: number; y: number; z: number; yaw: number };
  exitSpot: { x: number; y?: number; z: number };
  lines: string[];
}

export interface CityExtraSpot {
  id: string;
  label: string;
  x: number;
  y: number;
  z: number;
  radius: number;
  message: string;
}

export interface CityWorldResult {
  group: THREE.Group;
  vehicles: CityVehicle[];
  landmarks: CityLandmarkDef[];
  sitSpots: CitySitSpot[];
  extraSpots: CityExtraSpot[];
  colliders: ColliderBox[];
  getZoneLabel: (x: number, z: number) => string;
  update: (dt: number, elapsed: number, timePreset: TimePreset, focusZ: number) => void;
  dispose: () => void;
}

function makeSignTexture(
  text: string,
  bg: string,
  fg: string,
  subtext?: string,
  borderColor?: string
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 128);
  if (borderColor) {
    ctx.strokeStyle = borderColor;
    ctx.lineWidth = 8;
    ctx.strokeRect(6, 6, 500, 116);
  }
  ctx.fillStyle = fg;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  if (subtext) {
    ctx.font = 'bold 52px "Outfit", sans-serif';
    ctx.fillText(text, 256, 48);
    ctx.font = '600 26px "Outfit", sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.88)';
    ctx.fillText(subtext, 256, 95);
  } else {
    ctx.font = 'bold 62px "Outfit", sans-serif';
    ctx.fillText(text, 256, 66);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makeAsphaltTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#282d35';
  ctx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 950; i++) {
    const px = (i * 73) % 128;
    const py = (i * 41 + Math.floor(i / 19) * 17) % 128;
    const v = 35 + (i % 20);
    ctx.fillStyle = `rgb(${v}, ${v + 4}, ${v + 9})`;
    ctx.fillRect(px, py, 2, 2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 6);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makeSkyscraperFacadeTexture(
  baseHex: string,
  litHex: string,
  darkGlassHex: string,
  cols: number,
  rows: number,
  seed: number
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 512);

  const cw = 256 / cols;
  const ch = 512 / rows;
  let s = seed * 9973 + 17;
  const rand = () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
  for (let r = 0; r < rows; r++) {
    for (let col = 0; col < cols; col++) {
      const lit = rand() > 0.42;
      ctx.fillStyle = lit ? litHex : darkGlassHex;
      const padX = cw * 0.14;
      const padY = ch * 0.18;
      ctx.fillRect(col * cw + padX, r * ch + padY, cw - padX * 2, ch - padY * 2);
      ctx.fillStyle = 'rgba(255,255,255,0.13)';
      ctx.fillRect(col * cw + padX, r * ch + padY, (cw - padX * 2) * 0.32, ch - padY * 2);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makeMarbleTileTexture(baseHex: string, groutHex: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 128, 128);
  ctx.strokeStyle = groutHex;
  ctx.lineWidth = 3;
  ctx.strokeRect(0, 0, 64, 64);
  ctx.strokeRect(64, 0, 64, 64);
  ctx.strokeRect(0, 64, 64, 64);
  ctx.strokeRect(64, 64, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 8);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

interface EndlessChunk {
  group: THREE.Group;
  bridgeGroup: THREE.Group;
  riverGroup: THREE.Group;
  sceneryGroup: THREE.Group;
  chunkIdx: number;
}

interface TrafficSignalUnit {
  axis: 'ns' | 'ew';
  redMat: THREE.MeshStandardMaterial;
  amberMat: THREE.MeshStandardMaterial;
  greenMat: THREE.MeshStandardMaterial;
}

interface NpcActor {
  root: THREE.Group;
  legL: THREE.Mesh;
  legR: THREE.Mesh;
  armL: THREE.Mesh;
  armR: THREE.Mesh;
  waypoints: readonly [number, number][];
  segment: number;
  t: number;
  speed: number;
  phase: number;
  lateralOffset: number;
  holdingPartner?: boolean;
  isKid?: boolean;
  seated?: boolean;
  stationary?: boolean;
}

type NpcRole = 'citizen' | 'police' | 'teacher' | 'student' | 'vendor' | 'chef' | 'owner' | 'waiter';

export function buildCityWorld(textures: VoxelTextureLibrary): CityWorldResult {
  const group = new THREE.Group();
  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];
  const texList: THREE.Texture[] = [];
  const colliders: ColliderBox[] = [];
  const sitSpots: CitySitSpot[] = [];
  const extraSpots: CityExtraSpot[] = [];
  const trafficSignals: TrafficSignalUnit[] = [];
  const npcActors: NpcActor[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geos.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    mats.push(m);
    return m;
  };
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    texList.push(t);
    return t;
  };

  const addCollider = (x: number, z: number, w: number, d: number) => {
    colliders.push({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2 });
  };

  const addBox = (
    parent: THREE.Object3D,
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    mat: THREE.Material,
    castShadow = false,
    receiveShadow = true
  ) => {
    const mesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, h, d)), mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = receiveShadow;
    parent.add(mesh);
    return mesh;
  };

  // Solid thick structure helper — always creates matching collision box so nothing passes through!
  const addSolidWall = (
    parent: THREE.Object3D,
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    mat: THREE.Material,
    castShadow = true
  ) => {
    addBox(parent, w, h, d, x, y, z, mat, castShadow, true);
    addCollider(x, z, w, d);
  };

  // === SHARED MATERIALS (Zero MeshPhysicalMaterial) ===
  const asphaltTex = trackTex(makeAsphaltTexture());
  const asphaltMat = trackMat(new THREE.MeshStandardMaterial({ map: asphaltTex, roughness: 0.88 }));
  const grassMat = trackMat(new THREE.MeshStandardMaterial({ map: textures.grassTop, roughness: 0.94 }));
  const parkLawnMat = trackMat(new THREE.MeshStandardMaterial({ color: '#4d9652', roughness: 0.95 }));
  const parkPathMat = trackMat(new THREE.MeshStandardMaterial({ color: '#e6d7c3', roughness: 0.88 }));
  const cobbleMat = trackMat(
    new THREE.MeshStandardMaterial({ map: trackTex(makeMarbleTileTexture('#cfc6ba', '#9c9285')), roughness: 0.88 })
  );
  const sidewalkMat = trackMat(new THREE.MeshStandardMaterial({ color: '#c4cad2', roughness: 0.84 }));
  const curbMat = trackMat(new THREE.MeshStandardMaterial({ color: '#9ca3ad', roughness: 0.82 }));
  const whitePaintMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#f2f5f8', roughness: 0.78, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 })
  );
  const goldPaintMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#eab949', roughness: 0.76, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 })
  );
  const steelWhiteMat = trackMat(new THREE.MeshStandardMaterial({ color: '#eef2f6', roughness: 0.4, metalness: 0.28 }));
  const steelDarkMat = trackMat(new THREE.MeshStandardMaterial({ color: '#27303b', roughness: 0.46, metalness: 0.56 }));
  const cableMat = trackMat(new THREE.MeshStandardMaterial({ color: '#dce4ee', roughness: 0.35, metalness: 0.58 }));
  const lampGlowMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#fff4cf', emissive: '#ffcb66', emissiveIntensity: 1.5, roughness: 0.2 })
  );
  const bridgeAccentMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#7de8ff', emissive: '#22c7f0', emissiveIntensity: 0.9, roughness: 0.2 })
  );
  const riverMat = trackMat(new THREE.MeshStandardMaterial({ color: '#1b89b8', roughness: 0.16, metalness: 0.12 }));
  const poolWaterMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#23b5d3', emissive: '#0c5269', emissiveIntensity: 0.22, roughness: 0.14, metalness: 0.16 })
  );
  const quartzMat = trackMat(new THREE.MeshStandardMaterial({ map: textures.quartzWall, roughness: 0.56 }));
  const warmMarbleMat = trackMat(
    new THREE.MeshStandardMaterial({ map: trackTex(makeMarbleTileTexture('#f3eee6', '#e6dfd4')), roughness: 0.28, metalness: 0.08 })
  );
  const restaurantDeckMat = trackMat(
    new THREE.MeshStandardMaterial({ map: trackTex(makeMarbleTileTexture('#c99c72', '#a87c54')), roughness: 0.65 })
  );
  const schoolFloorMat = trackMat(
    new THREE.MeshStandardMaterial({ map: trackTex(makeMarbleTileTexture('#efe8da', '#dfd5c3')), roughness: 0.55 })
  );
  const policeFloorMat = trackMat(
    new THREE.MeshStandardMaterial({ map: trackTex(makeMarbleTileTexture('#dbe3ec', '#c3d0df')), roughness: 0.38 })
  );
  const glassBlueMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#88c9e8', roughness: 0.1, metalness: 0.36, transparent: true, opacity: 0.42, depthWrite: false })
  );
  const brickMat = trackMat(new THREE.MeshStandardMaterial({ map: textures.brick, roughness: 0.84 }));
  const teakMat = trackMat(new THREE.MeshStandardMaterial({ color: '#8f6239', roughness: 0.74 }));
  const woodBridgeMat = trackMat(new THREE.MeshStandardMaterial({ color: '#a87447', roughness: 0.76 }));
  const woodRailMat = trackMat(new THREE.MeshStandardMaterial({ color: '#6b4728', roughness: 0.8 }));
  const clothWhiteMat = trackMat(new THREE.MeshStandardMaterial({ color: '#fbf8f3', roughness: 0.85 }));
  const hedgeMat = trackMat(new THREE.MeshStandardMaterial({ color: '#2f6e3a', roughness: 0.92 }));
  const barkMat = trackMat(new THREE.MeshStandardMaterial({ map: textures.bark, roughness: 0.9 }));
  const oakLeafMat = trackMat(new THREE.MeshStandardMaterial({ map: textures.leavesOak, roughness: 0.86 }));
  const sakuraLeafMat = trackMat(new THREE.MeshStandardMaterial({ color: '#f79bc0', roughness: 0.84 }));
  const sakuraDeepMat = trackMat(new THREE.MeshStandardMaterial({ color: '#ee6ea5', roughness: 0.84 }));
  const sakuraPaleMat = trackMat(new THREE.MeshStandardMaterial({ color: '#ffc2db', roughness: 0.82 }));
  const pinkStemMat = trackMat(new THREE.MeshStandardMaterial({ color: '#3b8c47', roughness: 0.9 }));
  const policeNavyMat = trackMat(new THREE.MeshStandardMaterial({ color: '#163566', roughness: 0.5, metalness: 0.2 }));
  const goldBadgeMat = trackMat(new THREE.MeshStandardMaterial({ color: '#f5cb5c', roughness: 0.3, metalness: 0.75 }));
  const sirenRedMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#ff2f4a', emissive: '#ff1f3b', emissiveIntensity: 2.4, roughness: 0.2 })
  );
  const sirenBlueMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#2b8cff', emissive: '#1e7dff', emissiveIntensity: 2.4, roughness: 0.2 })
  );
  const coneOrangeMat = trackMat(new THREE.MeshStandardMaterial({ color: '#ff6e26', roughness: 0.65 }));
  const indoorLightMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#fff8e8', emissive: '#ffe0a3', emissiveIntensity: 1.5, roughness: 0.2 })
  );
  const mallAccentMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#e64d84', emissive: '#c72c64', emissiveIntensity: 0.65, roughness: 0.25 })
  );
  const sofaVelvetMat = trackMat(new THREE.MeshStandardMaterial({ color: '#395b80', roughness: 0.86 }));
  const sofaRoseMat = trackMat(new THREE.MeshStandardMaterial({ color: '#c46f85', roughness: 0.86 }));
  const hillMat = trackMat(new THREE.MeshStandardMaterial({ color: '#58893f', roughness: 0.94 }));
  const parkHillMat = trackMat(new THREE.MeshStandardMaterial({ color: '#45834a', roughness: 0.95 }));
  const houseWindowMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#cbe8fa', emissive: '#ffe29c', emissiveIntensity: 0.28, roughness: 0.25 })
  );
  const awningMats = ['#e04f7d', '#2d79c7', '#e59a32', '#39a370', '#c94a3c'].map((c) =>
    trackMat(new THREE.MeshStandardMaterial({ color: c, roughness: 0.72 }))
  );
  const houseWallMats = ['#f4ebe0', '#e6eff6', '#f7e4df', '#e8efe2', '#f3e9d2', '#ebe4f2'].map((c) =>
    trackMat(new THREE.MeshStandardMaterial({ color: c, roughness: 0.82 }))
  );
  const houseRoofMats = ['#9c3f34', '#384b63', '#5c4636', '#2e5d4b', '#6b3b54'].map((c) =>
    trackMat(new THREE.MeshStandardMaterial({ color: c, roughness: 0.86 }))
  );

  // Realistic Skyscraper Window Facades
  const facadeMats = [
    trackMat(new THREE.MeshStandardMaterial({ map: trackTex(makeSkyscraperFacadeTexture('#364659', '#ffe09c', '#233b52', 6, 14, 1)), roughness: 0.28, metalness: 0.36 })),
    trackMat(new THREE.MeshStandardMaterial({ map: trackTex(makeSkyscraperFacadeTexture('#d5dbe3', '#ffebba', '#3c6185', 5, 12, 2)), roughness: 0.3, metalness: 0.25 })),
    trackMat(new THREE.MeshStandardMaterial({ map: trackTex(makeSkyscraperFacadeTexture('#2b3644', '#a8dfff', '#1d3247', 7, 16, 3)), roughness: 0.24, metalness: 0.44 })),
    trackMat(new THREE.MeshStandardMaterial({ map: trackTex(makeSkyscraperFacadeTexture('#5a6776', '#ffe4ad', '#2e4e6e', 6, 13, 4)), roughness: 0.32, metalness: 0.3 })),
    trackMat(new THREE.MeshStandardMaterial({ map: trackTex(makeSkyscraperFacadeTexture('#c8b6a6', '#ffe4b0', '#4f4842', 5, 10, 5)), roughness: 0.45, metalness: 0.14 })),
  ];

  // Shared NPC materials & geometries
  const npcHeadGeo = trackGeo(new THREE.BoxGeometry(0.42, 0.42, 0.42));
  const npcHairGeo = trackGeo(new THREE.BoxGeometry(0.46, 0.18, 0.46));
  const npcCapGeo = trackGeo(new THREE.BoxGeometry(0.48, 0.16, 0.5));
  const npcTorsoGeo = trackGeo(new THREE.BoxGeometry(0.46, 0.62, 0.26));
  const npcArmGeo = trackGeo(new THREE.BoxGeometry(0.16, 0.56, 0.18));
  const npcLegGeo = trackGeo(new THREE.BoxGeometry(0.18, 0.62, 0.2));
  const npcBagGeo = trackGeo(new THREE.BoxGeometry(0.32, 0.36, 0.16));
  const skinMats = ['#f2cbb0', '#e3b08e', '#c68d67', '#9c6b49'].map((c) =>
    trackMat(new THREE.MeshStandardMaterial({ color: c, roughness: 0.72 }))
  );
  const hairMats = ['#231a17', '#4a2e1f', '#734d2c', '#181414', '#9e5d38'].map((c) =>
    trackMat(new THREE.MeshStandardMaterial({ color: c, roughness: 0.85 }))
  );
  const outfitMats = [
    '#e05a87', '#3876c9', '#f0a63b', '#3ca374', '#8654c7', '#e36350', '#2b9cb0', '#f4f0e8', '#455163', '#c94c79',
  ].map((c) => trackMat(new THREE.MeshStandardMaterial({ color: c, roughness: 0.78 })));
  const pantMats = ['#273447', '#3b4252', '#52433a', '#1f2937', '#6c7a89'].map((c) =>
    trackMat(new THREE.MeshStandardMaterial({ color: c, roughness: 0.85 }))
  );
  const kidUniformTopMat = trackMat(new THREE.MeshStandardMaterial({ color: '#eef4ff', roughness: 0.75 }));
  const kidUniformBotMat = trackMat(new THREE.MeshStandardMaterial({ color: '#1f4178', roughness: 0.8 }));
  const policeShirtMat = trackMat(new THREE.MeshStandardMaterial({ color: '#183868', roughness: 0.62 }));
  const policePantMat = trackMat(new THREE.MeshStandardMaterial({ color: '#0f203d', roughness: 0.75 }));
  const teacherTopMat = trackMat(new THREE.MeshStandardMaterial({ color: '#7c3f58', roughness: 0.75 }));
  const teacherAltMat = trackMat(new THREE.MeshStandardMaterial({ color: '#335c4e', roughness: 0.75 }));
  const chefApronMat = trackMat(new THREE.MeshStandardMaterial({ color: '#faf7f2', roughness: 0.7 }));

  const makeNpcPerson = (opts: {
    seed: number;
    role?: NpcRole;
    x: number;
    y?: number;
    z: number;
    yaw?: number;
    waypoints: readonly [number, number][];
    segment?: number;
    t?: number;
    speed: number;
    lateralOffset?: number;
    holdingPartner?: boolean;
    seated?: boolean;
    solid?: boolean;
    tray?: boolean;
  }) => {
    const {
      seed,
      role = 'citizen',
      x,
      y = 0,
      z,
      yaw = 0,
      waypoints,
      segment = 0,
      t = 0,
      speed,
      lateralOffset = 0,
      holdingPartner = false,
      seated = false,
      solid = false,
      tray = false,
    } = opts;
    const isKid = role === 'student';
    const root = new THREE.Group();
    const scale = isKid ? 0.72 : role === 'police' ? 1.03 : 0.96 + (seed % 3) * 0.04;
    root.scale.setScalar(scale);
    root.position.set(x, y + (seated ? -0.18 : 0), z);
    root.rotation.y = yaw;

    const skinM = skinMats[seed % skinMats.length];
    const hairM = hairMats[(seed * 3) % hairMats.length];
    const topM =
      role === 'police'
        ? policeShirtMat
        : role === 'teacher'
          ? seed % 2 === 0
            ? teacherTopMat
            : teacherAltMat
          : role === 'chef'
            ? chefApronMat
            : role === 'owner'
              ? policeNavyMat
              : role === 'waiter'
                ? awningMats[4]
                : isKid
                  ? kidUniformTopMat
                  : outfitMats[(seed * 5) % outfitMats.length];
    const botM =
      role === 'police' || role === 'owner' ? policePantMat : isKid ? kidUniformBotMat : pantMats[(seed * 7) % pantMats.length];

    const legL = new THREE.Mesh(npcLegGeo, botM);
    legL.position.set(-0.12, 0.31, 0);
    const legR = new THREE.Mesh(npcLegGeo, botM);
    legR.position.set(0.12, 0.31, 0);
    const torso = new THREE.Mesh(npcTorsoGeo, topM);
    torso.position.set(0, 0.93, 0);
    torso.castShadow = true;
    const head = new THREE.Mesh(npcHeadGeo, skinM);
    head.position.set(0, 1.47, 0);
    head.castShadow = true;
    const armL = new THREE.Mesh(npcArmGeo, topM);
    armL.position.set(-0.32, 0.93, 0);
    const armR = new THREE.Mesh(npcArmGeo, topM);
    armR.position.set(0.32, 0.93, 0);
    root.add(legL, legR, torso, head, armL, armR);

    if (role === 'police') {
      const cap = new THREE.Mesh(npcCapGeo, policePantMat);
      cap.position.set(0, 1.66, 0.04);
      const badge = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.1, 0.1, 0.06)), goldBadgeMat);
      badge.position.set(0.1, 1.04, 0.14);
      const hatBadge = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.1, 0.08, 0.05)), goldBadgeMat);
      hatBadge.position.set(0, 1.68, 0.25);
      const belt = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.49, 0.08, 0.29)), steelDarkMat);
      belt.position.set(0, 0.66, 0);
      const shades = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.36, 0.08, 0.04)), steelDarkMat);
      shades.position.set(0, 1.48, 0.22);
      root.add(cap, badge, hatBadge, belt, shades);
    } else if (role === 'chef') {
      const hat = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.44, 0.28, 0.44)), clothWhiteMat);
      hat.position.set(0, 1.76, 0);
      root.add(hat);
    } else {
      const hair = new THREE.Mesh(npcHairGeo, hairM);
      hair.position.set(0, 1.63, -0.01);
      root.add(hair);
    }
    if (tray || role === 'waiter') {
      const tr = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.56, 0.06, 0.44)), steelWhiteMat);
      tr.position.set(0.32, 0.92, 0.34);
      const cup = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.07, 0.14, 8)), goldBadgeMat);
      cup.position.set(0.32, 1.02, 0.34);
      root.add(tr, cup);
    }
    if (role === 'teacher') {
      const book = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.06, 0.3)), awningMats[0]);
      book.position.set(0.34, 0.78, 0.18);
      root.add(book);
    }
    if (isKid && !seated) {
      const bag = new THREE.Mesh(npcBagGeo, outfitMats[(seed * 2) % outfitMats.length]);
      bag.position.set(0, 0.95, -0.2);
      root.add(bag);
    }
    if (seated) {
      legL.rotation.x = -1.35;
      legR.rotation.x = -1.35;
      legL.position.set(-0.12, 0.56, 0.22);
      legR.position.set(0.12, 0.56, 0.22);
    }
    group.add(root);

    const stationary = speed === 0;
    if (solid && stationary && y === 0) {
      addCollider(x, z, 0.72, 0.72);
    }
    npcActors.push({
      root,
      legL,
      legR,
      armL,
      armR,
      waypoints,
      segment,
      t,
      speed,
      phase: seed * 1.17,
      lateralOffset,
      holdingPartner,
      isKid,
      seated,
      stationary,
    });
  };

  // === HELPER: REALISTIC 2-CHAIR TABLE (Restaurant, Mall 4F Food Court & Park Food Stalls!) ===
  const addTwoChairTable = (opts: {
    id: string;
    label: string;
    place: string;
    foodPlace?: 'restaurant' | 'park' | 'mall';
    floor?: number;
    tx: number;
    ty?: number;
    tz: number;
    yaw?: number;
    cloth?: boolean;
    withLamp?: boolean;
    occupiedSeed?: number;
    lines: string[];
  }) => {
    const { id, label, place, foodPlace, floor, tx, ty = 0, tz, yaw = 0, cloth = true, withLamp = true, occupiedSeed, lines } = opts;
    const tg = new THREE.Group();
    tg.position.set(tx, ty, tz);
    tg.rotation.y = yaw;
    addBox(tg, 0.18, 0.72, 0.18, 0, 0.36, 0, steelDarkMat, true, false);
    addBox(tg, 1.18, 0.08, 0.9, 0, 0.75, 0, cloth ? clothWhiteMat : teakMat, true, true);
    if (withLamp) addBox(tg, 0.12, 0.22, 0.12, 0, 0.9, 0, lampGlowMat, false, false);
    [-0.95, 0.95].forEach((cx) => {
      addBox(tg, 0.46, 0.08, 0.46, cx, 0.42, 0, teakMat, true, true);
      addBox(tg, 0.08, 0.48, 0.46, cx + (cx < 0 ? -0.22 : 0.22), 0.68, 0, teakMat, true, false);
      [-0.17, 0.17].forEach((ox) => {
        [-0.17, 0.17].forEach((oz) => {
          addBox(tg, 0.06, 0.42, 0.06, cx + ox, 0.21, oz, steelDarkMat, false, false);
        });
      });
    });
    group.add(tg);
    if (ty === 0) addCollider(tx, tz, 1.15, 0.9);

    const cos = Math.cos(yaw);
    const sin = Math.sin(yaw);
    const toWorld = (lx: number, lz: number) => ({ x: tx + lx * cos + lz * sin, z: tz - lx * sin + lz * cos });
    const cA = toWorld(-0.92, 0);
    const cB = toWorld(0.92, 0);
    const ex = toWorld(0, 1.45);

    if (occupiedSeed !== undefined) {
      makeNpcPerson({ seed: occupiedSeed, x: cA.x, y: ty, z: cA.z, yaw: yaw + Math.PI / 2, waypoints: [[cA.x, cA.z]], speed: 0, seated: true });
      makeNpcPerson({ seed: occupiedSeed + 1, x: cB.x, y: ty, z: cB.z, yaw: yaw - Math.PI / 2, waypoints: [[cB.x, cB.z]], speed: 0, seated: true });
      if (ty === 0) {
        addCollider(cA.x, cA.z, 0.65, 0.65);
        addCollider(cB.x, cB.z, 0.65, 0.65);
      }
      return;
    }
    sitSpots.push({
      id,
      label,
      place,
      foodPlace,
      floor,
      x: tx,
      z: tz,
      radius: 2.9,
      seatA: { x: cA.x, y: ty + 0.44, z: cA.z, yaw: yaw + Math.PI / 2 },
      seatB: { x: cB.x, y: ty + 0.44, z: cB.z, yaw: yaw - Math.PI / 2 },
      exitSpot: { x: ex.x, y: ty, z: ex.z },
      lines,
    });
  };

  // === HELPER: REALISTIC HUMAN TWO-STORY RESIDENTIAL HOUSE ===
  const addResidentialHouse = (hx: number, hz: number, facingYaw: number, wallIdx: number, roofIdx: number) => {
    const hg = new THREE.Group();
    hg.position.set(hx, 0, hz);
    hg.rotation.y = facingYaw;
    const wm = houseWallMats[wallIdx % houseWallMats.length];
    const rm = houseRoofMats[roofIdx % houseRoofMats.length];

    // Yard lawn & trimmed hedges
    addBox(hg, 13.6, 0.08, 12.6, 0, -0.02, 0, grassMat, false, true);
    // Main solid 2-story body
    addBox(hg, 8.8, 6.4, 7.6, 0, 3.2, -0.8, wm, true, true);
    // Pitched roof tiers + chimney
    addBox(hg, 9.8, 0.8, 8.6, 0, 6.7, -0.8, rm, true, true);
    addBox(hg, 8.2, 0.9, 6.2, 0, 7.5, -0.8, rm, true, true);
    addBox(hg, 6.2, 0.8, 3.8, 0, 8.25, -0.8, rm, false, false);
    addBox(hg, 1.0, 2.2, 1.0, 2.6, 8.2, -1.8, brickMat, true, false);
    // Front covered porch + door + warm windows
    addBox(hg, 4.4, 0.28, 2.2, 0, 0.14, 3.8, teakMat, false, true);
    addBox(hg, 4.6, 0.25, 2.4, 0, 3.15, 3.8, rm, true, false);
    [-2.0, 2.0].forEach((px) => addBox(hg, 0.22, 3.0, 0.22, px, 1.65, 4.7, steelWhiteMat, true, false));
    addBox(hg, 1.35, 2.45, 0.16, 0, 1.25, 3.05, woodRailMat, false, false);
    // Ground & 2nd floor glowing windows with sills
    [-2.6, 2.6].forEach((wx) => {
      addBox(hg, 1.55, 1.35, 0.14, wx, 1.9, 3.04, houseWindowMat, false, false);
      addBox(hg, 1.75, 0.14, 0.28, wx, 1.2, 3.1, steelWhiteMat, false, false);
      addBox(hg, 1.55, 1.25, 0.14, wx, 4.85, 3.04, houseWindowMat, false, false);
      addBox(hg, 1.75, 0.14, 0.28, wx, 4.2, 3.1, steelWhiteMat, false, false);
    });
    // Center upper balcony window
    addBox(hg, 1.6, 1.25, 0.14, 0, 4.85, 3.04, houseWindowMat, false, false);
    // Front low hedges + mailbox + stone walkway
    addBox(hg, 3.6, 0.75, 0.65, -4.4, 0.38, 5.4, hedgeMat, true, true);
    addBox(hg, 3.6, 0.75, 0.65, 4.4, 0.38, 5.4, hedgeMat, true, true);
    addBox(hg, 1.8, 0.08, 3.0, 0, 0.01, 5.6, parkPathMat, false, true);
    addBox(hg, 0.14, 1.0, 0.14, 1.8, 0.5, 5.4, steelDarkMat, false, false);
    addBox(hg, 0.32, 0.24, 0.44, 1.8, 1.06, 5.4, awningMats[wallIdx % awningMats.length], false, false);
    group.add(hg);

    // Solid world-space collider for the house body (can't walk through houses!)
    const isRot90 = Math.abs(Math.sin(facingYaw)) > 0.5;
    addCollider(hx, hz, isRot90 ? 8.2 : 9.2, isRot90 ? 9.2 : 8.2);
  };

  // === HELPER: TREES, SKYSCRAPERS, CROSSWALKS & SIGNALS ===
  const makeRealisticTree = (
    parent: THREE.Object3D,
    tx: number,
    ty: number,
    tz: number,
    variant: 'oak' | 'pink',
    scale = 1,
    solid = false
  ) => {
    const t = new THREE.Group();
    t.position.set(tx, ty, tz);
    t.scale.setScalar(scale);
    addBox(t, 0.68, 3.0, 0.68, 0, 1.5, 0, barkMat, true, true);
    const lm = variant === 'pink' ? sakuraLeafMat : oakLeafMat;
    addBox(t, 3.9, 1.4, 3.9, 0, 3.55, 0, lm, true, true);
    addBox(t, 2.7, 1.15, 2.7, 0.2, 4.65, -0.15, lm, false, true);
    addBox(t, 1.5, 0.8, 1.5, -0.15, 5.4, 0.12, variant === 'pink' ? sakuraPaleMat : lm, false, false);
    parent.add(t);
    if (solid) addCollider(tx, tz, 0.9 * scale, 0.9 * scale);
  };

  const addSkyscraper = (
    parent: THREE.Object3D,
    sx: number,
    sz: number,
    w: number,
    h: number,
    d: number,
    matIdx: number,
    addCol = false,
    withAwning = false
  ) => {
    const fm = facadeMats[matIdx % facadeMats.length];
    addBox(parent, w, h, d, sx, h / 2, sz, fm, true, true);
    addBox(parent, w + 0.9, 3.4, d + 0.9, sx, 1.7, sz, steelDarkMat, true, true);
    if (withAwning) {
      addBox(parent, w + 1.4, 0.32, 1.4, sx, 3.55, sz + d / 2 + 0.5, awningMats[matIdx % awningMats.length], false, false);
    }
    if (h >= 22) {
      addBox(parent, w * 0.72, h * 0.22, d * 0.72, sx, h + h * 0.11, sz, fm, false, false);
      addBox(parent, w * 0.76, 0.65, d * 0.76, sx, h + h * 0.22 + 0.32, sz, steelWhiteMat, false, false);
      addBox(parent, w * 0.78, 0.2, d * 0.78, sx, h + h * 0.22 + 0.76, sz, bridgeAccentMat, false, false);
    }
    if (h >= 34) {
      addBox(parent, 0.32, 8.5, 0.32, sx, h + h * 0.22 + 4.9, sz, steelWhiteMat, false, false);
      addBox(parent, 0.62, 0.62, 0.62, sx, h + h * 0.22 + 9.4, sz, sirenRedMat, false, false);
    }
    if (addCol) addCollider(sx, sz, w + 0.9, d + 0.9);
  };

  const addZebraCrosswalk = (cx: number, cz: number, roadWidth: number, orientation: 'ns' | 'ew') => {
    const stripes = Math.max(4, Math.floor(roadWidth / 1.8));
    for (let i = 0; i < stripes; i++) {
      const off = -roadWidth / 2 + 1.0 + i * ((roadWidth - 2.0) / (stripes - 1));
      const stripe = new THREE.Mesh(
        trackGeo(new THREE.PlaneGeometry(orientation === 'ns' ? 0.72 : 2.2, orientation === 'ns' ? 2.2 : 0.72)),
        whitePaintMat
      );
      stripe.rotation.x = -Math.PI / 2;
      stripe.position.set(orientation === 'ns' ? cx + off : cx, 0.012, orientation === 'ns' ? cz : cz + off);
      group.add(stripe);
    }
  };

  const addTrafficSignal = (px: number, pz: number, facingYaw: number, axis: 'ns' | 'ew') => {
    const pole = new THREE.Group();
    pole.position.set(px, 0, pz);
    pole.rotation.y = facingYaw;
    addBox(pole, 0.22, 5.4, 0.22, 0, 2.7, 0, steelDarkMat, true, false);
    addBox(pole, 2.6, 0.18, 0.18, 1.25, 5.2, 0, steelDarkMat, false, false);
    addBox(pole, 0.58, 1.55, 0.42, 2.35, 5.15, 0, steelDarkMat, true, false);
    const redMat = trackMat(new THREE.MeshStandardMaterial({ color: '#ff2f4a', emissive: '#ff1a35', emissiveIntensity: 0.2, roughness: 0.2 }));
    const amberMat = trackMat(new THREE.MeshStandardMaterial({ color: '#ffb830', emissive: '#ffa014', emissiveIntensity: 0.15, roughness: 0.2 }));
    const greenMat = trackMat(new THREE.MeshStandardMaterial({ color: '#2fe67e', emissive: '#14d468', emissiveIntensity: 0.2, roughness: 0.2 }));
    const lampGeo = trackGeo(new THREE.CircleGeometry(0.18, 12));
    [0.44, 0, -0.44].forEach((oy, idx) => {
      const m = idx === 0 ? redMat : idx === 1 ? amberMat : greenMat;
      const front = new THREE.Mesh(lampGeo, m);
      front.position.set(2.35, 5.15 + oy, 0.22);
      const back = new THREE.Mesh(lampGeo, m);
      back.position.set(2.35, 5.15 + oy, -0.22);
      back.rotation.y = Math.PI;
      pole.add(front, back);
    });
    group.add(pole);
    addCollider(px, pz, 0.45, 0.45);
    trafficSignals.push({ axis, redMat, amberMat, greenMat });
  };

  const addCrossStreet = (cx: number, cz: number, length: number, width: number, horizontal: boolean) => {
    const road = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(horizontal ? length : width, horizontal ? width : length)),
      asphaltMat
    );
    road.rotation.x = -Math.PI / 2;
    road.position.set(cx, 0.004, cz);
    road.receiveShadow = true;
    group.add(road);
    const dashCount = Math.floor(length / 8);
    for (let i = 0; i < dashCount; i++) {
      const dOff = -length / 2 + 4 + i * 8;
      const pos = horizontal ? cx + dOff : cz + dOff;
      if (horizontal && (Math.abs(pos) < 8 || Math.abs(pos + 34) < 6 || Math.abs(pos - 34) < 6)) continue;
      if (!horizontal && (Math.abs(pos) < 6 || Math.abs(pos + 40) < 6 || Math.abs(pos - 40) < 6 || Math.abs(pos - 76) < 6)) continue;
      const dash = new THREE.Mesh(
        trackGeo(new THREE.PlaneGeometry(horizontal ? 3.8 : 0.14, horizontal ? 0.14 : 3.8)),
        goldPaintMat
      );
      dash.rotation.x = -Math.PI / 2;
      dash.position.set(horizontal ? pos : cx, 0.011, horizontal ? cz : pos);
      group.add(dash);
    }
  };

  const addParkingPad = (cx: number, cz: number, w: number, d: number, bays: number) => {
    const pad = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(w, d)), asphaltMat);
    pad.rotation.x = -Math.PI / 2;
    pad.position.set(cx, 0.002, cz);
    pad.receiveShadow = true;
    group.add(pad);
    const sp = (d - 2.0) / bays;
    for (let i = 0; i <= bays; i++) {
      const ln = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(5.2, 0.14)), whitePaintMat);
      ln.rotation.x = -Math.PI / 2;
      ln.position.set(cx, 0.01, cz - d / 2 + 1.0 + i * sp);
      group.add(ln);
    }
  };

  const buildSkyBridge = (target: THREE.Group, riverTarget: THREE.Group) => {
    const river = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(460, 56)), riverMat);
    river.rotation.x = -Math.PI / 2;
    river.position.set(0, -1.35, 0);
    riverTarget.add(river);
    addBox(riverTarget, 460, 1.5, 2.2, 0, -0.78, -28.5, curbMat, false, true);
    addBox(riverTarget, 460, 1.5, 2.2, 0, -0.78, 28.5, curbMat, false, true);
    const towerH = 26;
    [-9.6, 9.6].forEach((tx) => {
      addBox(target, 2.0, towerH, 2.2, tx, towerH / 2 - 0.4, 0, steelWhiteMat, true, true);
      addBox(target, 2.2, 0.45, 2.4, tx, towerH - 0.4, 0, bridgeAccentMat, false, false);
      [-32, -24, -16, -8, 8, 16, 24, 32].forEach((az, idx) => {
        const v1 = new THREE.Vector3(tx, towerH - 2.0 - Math.abs(idx - 3.5) * 1.4, 0);
        const v2 = new THREE.Vector3(tx > 0 ? tx - 0.5 : tx + 0.5, 1.0, az);
        const cable = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.08, v1.distanceTo(v2), 6)), cableMat);
        cable.position.copy(v1).add(v2).multiplyScalar(0.5);
        cable.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v2.clone().sub(v1).normalize());
        target.add(cable);
      });
    });
    addBox(target, 21.0, 1.8, 2.0, 0, towerH - 3.4, 0, steelWhiteMat, true, false);
    [-8.6, 8.6].forEach((rx) => {
      addBox(target, 0.4, 1.1, 76, rx, 0.55, 0, steelWhiteMat, true, true);
      addBox(target, 0.22, 0.14, 76, rx > 0 ? rx - 0.24 : rx + 0.24, 1.08, 0, bridgeAccentMat, false, false);
    });
  };

  // === 0. CONTINUOUS CITY BASE GROUND ===
  const cityGround = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(240, 290)), sidewalkMat);
  cityGround.rotation.x = -Math.PI / 2;
  cityGround.position.set(54, -0.05, 10);
  cityGround.receiveShadow = true;
  group.add(cityGround);

  // === 1. ENDLESS NORTH–SOUTH MAIN AVENUE (X = 0, Width 14m) ===
  const CHUNK_LEN = 80;
  const CHUNK_COUNT = 11;
  const chunks: EndlessChunk[] = [];
  for (let i = 0; i < CHUNK_COUNT; i++) {
    const cg = new THREE.Group();
    const bg = new THREE.Group();
    const rg = new THREE.Group();
    const sg = new THREE.Group();

    const lawnR = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(180, CHUNK_LEN)), grassMat);
    lawnR.rotation.x = -Math.PI / 2;
    lawnR.position.set(100, -0.08, 0);
    const lawnL = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(180, CHUNK_LEN)), grassMat);
    lawnL.rotation.x = -Math.PI / 2;
    lawnL.position.set(-100, -0.08, 0);
    sg.add(lawnR, lawnL);

    const road = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(14, CHUNK_LEN)), asphaltMat);
    road.rotation.x = -Math.PI / 2;
    road.position.set(0, 0, 0);
    road.receiveShadow = true;
    cg.add(road);

    [-8.6, 8.6].forEach((sx) => addBox(cg, 3.2, 0.12, CHUNK_LEN, sx, -0.04, 0, sidewalkMat, false, true));
    [-0.18, 0.18].forEach((gx) => {
      const gl = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.14, CHUNK_LEN)), goldPaintMat);
      gl.rotation.x = -Math.PI / 2;
      gl.position.set(gx, 0.008, 0);
      cg.add(gl);
    });
    for (let dz = -CHUNK_LEN / 2 + 4; dz < CHUNK_LEN / 2; dz += 10) {
      [-3.6, 3.6].forEach((lx) => {
        const d = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.12, 4.2)), whitePaintMat);
        d.rotation.x = -Math.PI / 2;
        d.position.set(lx, 0.008, dz);
        cg.add(d);
      });
    }
    for (let lz = -CHUNK_LEN / 2 + 16; lz < CHUNK_LEN / 2; lz += 34) {
      [-8.8, 8.8].forEach((sx) => {
        addBox(cg, 0.2, 6.0, 0.2, sx, 3.0, lz, steelDarkMat, false, false);
        const dir = sx > 0 ? -1 : 1;
        addBox(cg, 1.8, 0.14, 0.14, sx + dir * 0.85, 5.9, lz, steelDarkMat, false, false);
        addBox(cg, 0.62, 0.12, 0.3, sx + dir * 1.55, 5.78, lz, lampGlowMat, false, false);
      });
    }
    [-1, 1].forEach((side) => {
      addSkyscraper(sg, side * 24, -18, 16, 26 + ((i * 7) % 24), 16, i);
      addSkyscraper(sg, side * 26, 20, 18, 22 + ((i * 11) % 22), 18, i + 2);
      addBox(sg, 44, 12 + (i % 3) * 4, 56, side * 110, 5.5, 0, hillMat, false, true);
    });
    buildSkyBridge(bg, rg);
    cg.add(bg, rg, sg);
    group.add(cg);
    chunks.push({ group: cg, bridgeGroup: bg, riverGroup: rg, sceneryGroup: sg, chunkIdx: -99999 });
  }

  // === 2. CITY CROSS-ROAD GRID (LEFT & RIGHT TURNS + HOMES LANE + TRAFFIC SIGNALS!) ===
  addCrossStreet(20, 0, 118, 10, true);     // Center Cross Street
  addCrossStreet(20, -40, 118, 10, true);   // North Cross Street
  addCrossStreet(20, 40, 118, 10, true);    // South Cross Street
  addCrossStreet(20, 76, 118, 10, true);    // Homes Lane (Residential Street!)
  addCrossStreet(-34, 6, 200, 10, false);   // West Park Road
  addCrossStreet(34, 6, 200, 10, false);    // East Boulevard

  addZebraCrosswalk(0, -6.5, 13, 'ns');
  addZebraCrosswalk(0, 6.5, 13, 'ns');
  addZebraCrosswalk(-8.2, 0, 9.2, 'ew');
  addZebraCrosswalk(8.2, 0, 9.2, 'ew');
  addZebraCrosswalk(34, -6.5, 9.2, 'ns');
  addZebraCrosswalk(34, 6.5, 9.2, 'ns');
  addZebraCrosswalk(0, -33.5, 13, 'ns');
  addZebraCrosswalk(0, 33.5, 13, 'ns');
  addZebraCrosswalk(0, 69.5, 13, 'ns');

  addTrafficSignal(-8.2, -6.4, 0, 'ns');
  addTrafficSignal(8.2, 6.4, Math.PI, 'ns');
  addTrafficSignal(-8.2, 6.4, Math.PI / 2, 'ew');
  addTrafficSignal(8.2, -6.4, -Math.PI / 2, 'ew');
  addTrafficSignal(28.0, -6.4, 0, 'ns');
  addTrafficSignal(40.0, 6.4, Math.PI, 'ns');
  addTrafficSignal(-28.0, -6.4, 0, 'ns');
  addTrafficSignal(-40.0, 6.4, Math.PI, 'ns');
  addTrafficSignal(-8.2, -46.2, 0, 'ns');
  addTrafficSignal(8.2, 46.2, Math.PI, 'ns');

  // === 3. BUSTLING OPEN-AIR STREET MARKET (NW Inner Block: X -28..-8, Z -34..-6) ===
  const mkX = -18;
  const mkZ = -20;
  addBox(group, 20.6, 0.08, 28.4, mkX, -0.01, mkZ, cobbleMat, false, true);
  // Overhead warm market banner arch
  const mkSignTex = trackTex(makeSignTexture('CITY MARKET', '#7d2828', '#fff5d9', 'FRESH FRUIT • FLOWERS • CHAI', '#f5b853'));
  addBox(group, 0.35, 4.6, 0.35, -8.5, 2.3, -24.5, steelDarkMat, true, false);
  addBox(group, 0.35, 4.6, 0.35, -8.5, 2.3, -15.5, steelDarkMat, true, false);
  const mkSign = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.32, 1.8, 9.6)),
    trackMat(new THREE.MeshStandardMaterial({ map: mkSignTex, emissive: '#ffaa44', emissiveIntensity: 0.14 }))
  );
  mkSign.position.set(-8.5, 4.7, mkZ);
  group.add(mkSign);

  // 4 Colorful Striped Market Stalls with Solid Counters + Produce + Vendors!
  const stallDefs = [
    { x: -24.2, z: -26.5, yaw: Math.PI / 2, awning: 0, item: '#ff6e40', label: 'FRUITS' },
    { x: -24.2, z: -13.5, yaw: Math.PI / 2, awning: 3, item: '#f788b7', label: 'FLOWERS' },
    { x: -13.5, z: -29.8, yaw: 0, awning: 2, item: '#f5cb42', label: 'CHAI & SNACKS' },
    { x: -13.5, z: -10.2, yaw: Math.PI, awning: 1, item: '#76c7ff', label: 'CLOTHES' },
  ];
  stallDefs.forEach((st, idx) => {
    const sg = new THREE.Group();
    sg.position.set(st.x, 0, st.z);
    sg.rotation.y = st.yaw;
    addBox(sg, 5.2, 0.96, 1.35, 0, 0.48, 0, teakMat, true, true);
    [-2.4, 2.4].forEach((px) => addBox(sg, 0.18, 2.9, 0.18, px, 1.45, -0.55, woodRailMat, true, false));
    [-2.4, 2.4].forEach((px) => addBox(sg, 0.18, 2.6, 0.18, px, 1.3, 0.55, woodRailMat, true, false));
    addBox(sg, 5.6, 0.24, 2.4, 0, 2.85, 0.1, awningMats[st.awning], true, false);
    const itemMat = trackMat(new THREE.MeshStandardMaterial({ color: st.item, roughness: 0.6 }));
    [-1.4, 0, 1.4].forEach((ix) => addBox(sg, 0.95, 0.36, 0.72, ix, 1.14, 0.08, itemMat, false, false));
    group.add(sg);
    const isRot90 = Math.abs(Math.sin(st.yaw)) > 0.5;
    addCollider(st.x, st.z, isRot90 ? 1.5 : 5.3, isRot90 ? 5.3 : 1.5);
    // Vendor standing firmly behind the counter!
    const vx = st.x - Math.sin(st.yaw) * 1.4;
    const vz = st.z - Math.cos(st.yaw) * 1.4;
    makeNpcPerson({ seed: 200 + idx, role: 'vendor', x: vx, z: vz, yaw: st.yaw, waypoints: [[vx, vz]], speed: 0, solid: true });
  });

  // === 4. GRAND 4-FLOOR ENTERABLE CITY MALL (Single Gate + Dresses + Toys + Food Court + Washroom + Water!) ===
  const mallX = 18.5;
  const mallZ = -20;
  const mMinX = 8.5;
  const mMaxX = 28.5;
  const mMinZ = -34;
  const mMaxZ = -6;
  const MALL_H = 22.0; // 4 Floors: 1F=0, 2F=5.5, 3F=11.0, 4F=16.5, Roof=22.0

  // Floor 1 Ground Marble & Upper Floors (2F, 3F, 4F) + Glass Skylight Roof
  addBox(group, 20.2, 0.08, 28.2, mallX, -0.01, mallZ, warmMarbleMat, false, true);
  [5.5, 11.0, 16.5].forEach((fy) => {
    // Open interior gallery slab leaving bright central view
    addBox(group, 20.0, 0.34, 28.0, mallX, fy - 0.17, mallZ, warmMarbleMat, false, true);
    addBox(group, 20.6, 0.35, 28.6, mallX, fy, mallZ, mallAccentMat, false, false);
  });
  addBox(group, 21.0, 0.75, 29.0, mallX, MALL_H, mallZ, quartzMat, true, true);
  addBox(group, 10.0, 0.32, 16.0, mallX, MALL_H + 0.2, mallZ, glassBlueMat, false, false);
  addBox(group, 21.6, 0.65, 29.6, mallX, MALL_H + 0.45, mallZ, mallAccentMat, false, false);

  // Exterior Mall Marquee & Single Grand ENTER / EXIT Gate Sign (West side facing Main Ave!)
  const mallSignTex = trackTex(makeSignTexture('CITY MALL • 4 FLOORS', '#1a2335', '#ffd7e5', 'DRESSES • TOYS • FOOD • WASHROOM', '#e64d84'));
  const mallSign = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.55, 3.0, 15.0)),
    trackMat(new THREE.MeshStandardMaterial({ map: mallSignTex, emissive: '#ffffff', emissiveIntensity: 0.16, roughness: 0.35 }))
  );
  mallSign.position.set(mMinX - 0.35, MALL_H + 2.2, mallZ);
  group.add(mallSign);
  const mallGateTex = trackTex(makeSignTexture('ENTER / EXIT', '#c93a70', '#ffffff', 'CITY MALL GATE', '#ffd0e3'));
  const mallGateSign = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.35, 1.3, 6.2)),
    trackMat(new THREE.MeshStandardMaterial({ map: mallGateTex, emissive: '#ff6ea5', emissiveIntensity: 0.18 }))
  );
  mallGateSign.position.set(mMinX - 0.25, 4.9, mallZ);
  group.add(mallGateSign);

  // Hollow perimeter walls (all 4 stories tall!) with ONE SINGLE 6m ENTER/EXIT GATE on West side (Z: -23..-17)
  addSolidWall(group, 20.6, MALL_H, 0.65, mallX, MALL_H / 2, mMinZ, quartzMat);
  addSolidWall(group, 20.6, MALL_H, 0.65, mallX, MALL_H / 2, mMaxZ, quartzMat);
  addSolidWall(group, 0.65, MALL_H, 28.6, mMaxX, MALL_H / 2, mallZ, quartzMat);
  addSolidWall(group, 0.65, MALL_H, 11.0, mMinX, MALL_H / 2, mMinZ + 5.5, quartzMat);
  addSolidWall(group, 0.65, MALL_H, 11.0, mMinX, MALL_H / 2, mMaxZ - 5.5, quartzMat);
  addBox(group, 0.65, MALL_H - 4.4, 6.4, mMinX, 4.4 + (MALL_H - 4.4) / 2, mallZ, glassBlueMat, false, false);

  // Visible Lift / Elevator Core shaft on North-West corner of all 4 floors!
  addBox(group, 3.0, MALL_H - 0.6, 3.0, mMaxX - 2.2, (MALL_H - 0.6) / 2, mMinZ + 2.2, steelDarkMat, true, true);
  addBox(group, 0.2, 2.8, 2.0, mMaxX - 3.72, 1.4, mMinZ + 2.2, bridgeAccentMat, false, false);
  [5.5, 11.0, 16.5].forEach((fy) => {
    addBox(group, 0.2, 2.8, 2.0, mMaxX - 3.72, fy + 1.4, mMinZ + 2.2, bridgeAccentMat, false, false);
  });

  // FLOOR 1 (y=0): Info Desk, Glowing Fountain, DRINKING WATER, WASHROOM!
  const mfRim = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.9, 2.1, 0.48, 16)), steelWhiteMat);
  mfRim.position.set(mallX + 1.2, 0.26, mallZ);
  const mfWater = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.65, 1.65, 0.36, 16)), poolWaterMat);
  mfWater.position.set(mallX + 1.2, 0.36, mallZ);
  const mfJet = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.14, 0.24, 2.0, 10)), bridgeAccentMat);
  mfJet.position.set(mallX + 1.2, 1.35, mallZ);
  group.add(mfRim, mfWater, mfJet);
  addCollider(mallX + 1.2, mallZ, 4.1, 4.1);
  // 1F Drinking Water Fountain + Sign
  addSolidWall(group, 1.6, 1.1, 0.9, mMinX + 4.5, 0.55, mMinZ + 1.6, bridgeAccentMat);
  const waterTex = trackTex(makeSignTexture('DRINK WATER', '#0f4c6e', '#e0f7ff', 'COOL RO WATER', '#6be0ff'));
  const wSign1 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.2, 0.9, 0.16)), trackMat(new THREE.MeshStandardMaterial({ map: waterTex })));
  wSign1.position.set(mMinX + 4.5, 2.4, mMinZ + 1.1);
  group.add(wSign1);
  extraSpots.push({ id: 'water_mall1', label: 'Drink Cool Water', x: mMinX + 4.5, y: 0, z: mMinZ + 2.8, radius: 2.8, message: 'Refreshing chilled drinking water!' });
  // 1F Washroom (Restroom stalls + sign)
  addSolidWall(group, 5.2, 3.6, 3.6, mMaxX - 3.6, 1.8, mMaxZ - 2.4, policeFloorMat);
  const wrTex = trackTex(makeSignTexture('WASHROOM', '#1e3554', '#ffffff', 'MEN • WOMEN • CLEAN', '#7ac5ff'));
  const wrSign1 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.0, 1.0, 0.18)), trackMat(new THREE.MeshStandardMaterial({ map: wrTex })));
  wrSign1.position.set(mMaxX - 3.6, 3.9, mMaxZ - 4.2);
  group.add(wrSign1);
  extraSpots.push({ id: 'washroom_mall1', label: 'Use Washroom', x: mMaxX - 3.6, y: 0, z: mMaxZ - 5.2, radius: 3.0, message: 'Fresh & spotless mall washroom!' });
  addBox(group, 2.2, 0.16, 2.2, mallX, 4.9, mallZ, indoorLightMat, false, false);

  // FLOOR 2 (y=5.5): FASHION & DRESSES (Women's Sarees/Lehengas/Crop Tops + Men's Shirts/Pants!)
  const f2Tex = trackTex(makeSignTexture('2F • DRESSES', '#421d38', '#ffe6f2', 'SAREE • LEHENGA • SHIRTS', '#ff87b7'));
  const f2Sign = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(7.2, 1.2, 0.2)), trackMat(new THREE.MeshStandardMaterial({ map: f2Tex })));
  f2Sign.position.set(mallX, 5.5 + 4.2, mMinZ + 0.6);
  group.add(f2Sign);
  // Colorful dress display racks on Floor 2
  [0, 1, 2, 3].forEach((i) => {
    addBox(group, 2.4, 2.2, 0.7, mMinX + 4.0 + i * 3.6, 5.5 + 1.1, mMinZ + 4.2, awningMats[i % awningMats.length], true, false);
    addBox(group, 2.4, 2.2, 0.7, mMinX + 4.0 + i * 3.6, 5.5 + 1.1, mMaxZ - 4.2, outfitMats[(i * 2) % outfitMats.length], true, false);
  });
  makeNpcPerson({ seed: 251, role: 'vendor', x: mallX, y: 5.5, z: mMinZ + 2.6, yaw: 0, waypoints: [[mallX, mMinZ + 2.6]], speed: 0 });
  makeNpcPerson({ seed: 252, x: mallX - 4, y: 5.5, z: mallZ, waypoints: [[mallX - 4, mallZ - 4], [mallX - 4, mallZ + 4]], speed: 1.3 });
  addBox(group, 2.2, 0.16, 2.2, mallX, 5.5 + 4.9, mallZ, indoorLightMat, false, false);

  // FLOOR 3 (y=11.0): TOYS, GIFTS & ARCADE ZONE (Giant Teddy Bear, Balloons, Toy Shelves, Kids!)
  const f3Tex = trackTex(makeSignTexture('3F • TOYS & FUN', '#1e3c5c', '#fff4cc', 'TEDDY • GAMES • GIFTS', '#ffd257'));
  const f3Sign = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(7.2, 1.2, 0.2)), trackMat(new THREE.MeshStandardMaterial({ map: f3Tex })));
  f3Sign.position.set(mallX, 11.0 + 4.2, mMinZ + 0.6);
  group.add(f3Sign);
  // Giant cute voxel Teddy Bear centerpiece on Floor 3!
  addBox(group, 1.8, 1.8, 1.4, mallX + 3.0, 11.0 + 0.9, mallZ, teakMat, true, false);
  addBox(group, 1.4, 1.3, 1.2, mallX + 3.0, 11.0 + 2.4, mallZ, teakMat, true, false);
  addBox(group, 0.45, 0.45, 0.45, mallX + 2.4, 11.0 + 3.1, mallZ, teakMat, false, false);
  addBox(group, 0.45, 0.45, 0.45, mallX + 3.6, 11.0 + 3.1, mallZ, teakMat, false, false);
  // Arcade game cabinets + toy racks
  [0, 1, 2].forEach((i) => {
    addBox(group, 1.2, 2.1, 1.0, mMinX + 4.2 + i * 2.8, 11.0 + 1.05, mMaxZ - 3.6, awningMats[(i + 1) % awningMats.length], true, false);
    addBox(group, 2.6, 1.8, 0.8, mMinX + 4.0 + i * 3.8, 11.0 + 0.9, mMinZ + 4.2, sakuraLeafMat, true, false);
  });
  makeNpcPerson({ seed: 261, role: 'student', x: mallX - 3, y: 11.0, z: mallZ - 2, waypoints: [[mallX - 3, mallZ - 4], [mallX - 3, mallZ + 4]], speed: 1.8 });
  addBox(group, 2.2, 0.16, 2.2, mallX, 11.0 + 4.9, mallZ, indoorLightMat, false, false);

  // FLOOR 4 (y=16.5): FOOD COURT, DRINKING WATER, WASHROOM & 2-CHAIR DINING!
  const f4Tex = trackTex(makeSignTexture('4F • FOOD COURT', '#5c2638', '#fff2df', 'PIZZA • DOSA • BURGER • SHAKES', '#ffaa55'));
  const f4Sign = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(8.2, 1.2, 0.2)), trackMat(new THREE.MeshStandardMaterial({ map: f4Tex })));
  f4Sign.position.set(mallX, 16.5 + 4.2, mMinZ + 0.6);
  group.add(f4Sign);
  // Food court counter + chef + 4F water & washroom
  addBox(group, 9.6, 1.05, 1.4, mallX - 2.0, 16.5 + 0.52, mMinZ + 3.8, teakMat, true, true);
  makeNpcPerson({ seed: 271, role: 'chef', x: mallX - 2.0, y: 16.5, z: mMinZ + 2.2, yaw: 0, waypoints: [[mallX - 2.0, mMinZ + 2.2]], speed: 0 });
  addBox(group, 1.6, 1.1, 0.9, mMinX + 4.5, 16.5 + 0.55, mMinZ + 1.6, bridgeAccentMat, true, false);
  extraSpots.push({ id: 'water_mall4', label: 'Drink Cool Water', x: mMinX + 4.5, y: 16.5, z: mMinZ + 2.8, radius: 2.8, message: 'Chilled water on the 4th floor Food Court!' });
  addBox(group, 4.4, 3.2, 3.2, mMaxX - 3.2, 16.5 + 1.6, mMaxZ - 2.4, policeFloorMat, true, false);
  extraSpots.push({ id: 'washroom_mall4', label: 'Use Washroom', x: mMaxX - 3.2, y: 16.5, z: mMaxZ - 5.0, radius: 3.0, message: 'Clean 4th floor washroom!' });
  addBox(group, 2.2, 0.16, 2.2, mallX, 16.5 + 4.9, mallZ, indoorLightMat, false, false);
  // 4 Interactive Food Court 2-Chair Partner Tables (ty = 16.5, opens Mall Food Court Veg Menu!)
  addTwoChairTable({ id: 'mall_fc1', label: 'Eat & Talk (4F Table 1)', place: 'Mall Food Court', foodPlace: 'mall', floor: 4, tx: mallX - 4.0, ty: 16.5, tz: mallZ + 1.2, lines: ['What a view from the 4th floor Food Court!'] });
  addTwoChairTable({ id: 'mall_fc2', label: 'Eat & Talk (4F Table 2)', place: 'Mall Food Court', foodPlace: 'mall', floor: 4, tx: mallX + 2.6, ty: 16.5, tz: mallZ + 1.2, lines: ['Pizza, Dosa, or Oreo Shake — let’s share!'] });
  addTwoChairTable({ id: 'mall_fc3', label: 'Eat & Talk (4F Table 3)', place: 'Mall Food Court', foodPlace: 'mall', floor: 4, tx: mallX - 4.0, ty: 16.5, tz: mallZ + 7.2, lines: ['Shopping + food date on the top floor is the best!'] });
  // Ground floor café quick table too
  addTwoChairTable({ id: 'mall_cafe', label: 'Sit & Talk (1F Café)', place: 'City Mall', foodPlace: 'mall', floor: 1, tx: mallX - 4.4, ty: 0, tz: mallZ + 6.5, lines: ['Take the lift up to 2F Dresses, 3F Toys & 4F Food Court!'] });

  // === 5. STRICT POLICE STATION (SE Inner Block: X 8.5..28.5, Z 12..34) ===
  const polX = 18.5;
  const polZ = 23;
  addBox(group, 20.2, 0.08, 22.2, polX, -0.01, polZ, policeFloorMat, false, true);
  addBox(group, 21.0, 0.9, 23.0, polX, 9.4, polZ, policeNavyMat, true, true);
  addSolidWall(group, 20.6, 9.0, 0.65, polX, 4.5, polZ - 11.0, quartzMat);
  addSolidWall(group, 20.6, 9.0, 0.65, polX, 4.5, polZ + 11.0, quartzMat);
  addSolidWall(group, 0.65, 9.0, 22.6, polX + 10.0, 4.5, polZ, quartzMat);
  addSolidWall(group, 0.65, 9.0, 6.8, polX - 10.0, 4.5, polZ - 7.6, quartzMat);
  addSolidWall(group, 0.65, 9.0, 6.8, polX - 10.0, 4.5, polZ + 7.6, quartzMat);
  const polSignTex = trackTex(makeSignTexture('POLICE', '#102a52', '#ffffff', 'STRICT PATROL • HQ', '#4ba3ff'));
  const polSign = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.5, 2.8, 12.0)),
    trackMat(new THREE.MeshStandardMaterial({ map: polSignTex, emissive: '#1e66cc', emissiveIntensity: 0.22, roughness: 0.35 }))
  );
  polSign.position.set(polX - 10.3, 10.8, polZ);
  group.add(polSign);
  addBox(group, 2.2, 0.7, 2.2, polX - 6.5, 10.2, polZ, steelDarkMat, false, false);
  addBox(group, 0.9, 0.85, 0.9, polX - 6.5, 10.9, polZ - 0.52, sirenRedMat, false, false);
  addBox(group, 0.9, 0.85, 0.9, polX - 6.5, 10.9, polZ + 0.52, sirenBlueMat, false, false);
  addSolidWall(group, 2.0, 1.05, 7.6, polX + 4.2, 0.52, polZ, policeNavyMat);
  addBox(group, 0.2, 1.0, 2.2, polX + 4.4, 1.55, polZ - 1.8, bridgeAccentMat, false, false);
  addSolidWall(group, 2.4, 0.44, 0.76, polX - 2.2, 0.24, polZ - 6.5, sofaVelvetMat);
  for (let b = 0; b < 6; b++) {
    addBox(group, 0.12, 4.4, 0.12, polX + 7.2, 2.2, polZ - 9.2 + b * 1.1, steelDarkMat, false, false);
  }
  addCollider(polX + 7.2, polZ - 6.45, 0.4, 6.2); // Solid holding cell bars!
  addBox(group, 2.2, 0.16, 2.2, polX, 8.7, polZ, indoorLightMat, false, false);
  // Police Barricade Traffic Cones out front!
  [polZ - 5.2, polZ + 5.2].forEach((cz) => {
    const cone = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.28, 0.72, 8)), coneOrangeMat);
    cone.position.set(polX - 11.4, 0.36, cz);
    group.add(cone);
    addCollider(polX - 11.4, cz, 0.55, 0.55);
  });
  // Strict Uniformed Police Officers (Entrance Guard + Desk Officer + Traffic Officer + 2 Street Patrols!)
  makeNpcPerson({ seed: 301, role: 'police', x: polX - 11.2, z: polZ - 3.6, yaw: -Math.PI / 2, waypoints: [[polX - 11.2, polZ - 3.6]], speed: 0, solid: true });
  makeNpcPerson({ seed: 302, role: 'police', x: polX + 6.0, z: polZ, yaw: -Math.PI / 2, waypoints: [[polX + 6.0, polZ]], speed: 0, solid: true });
  makeNpcPerson({ seed: 303, role: 'police', x: -7.8, z: -4.2, yaw: 0.4, waypoints: [[-7.8, -4.2]], speed: 0, solid: true });
  makeNpcPerson({ seed: 304, role: 'police', x: 8.6, z: 6.5, waypoints: [[8.6, 6.5], [8.6, 34.5]], speed: 2.0 });
  makeNpcPerson({ seed: 305, role: 'police', x: 28.8, z: -4.5, waypoints: [[28.8, -4.5], [28.8, 35.5]], speed: 2.1 });
  sitSpots.push({
    id: 'police_bench',
    label: 'Sit & Talk (Police Lobby)',
    place: 'Police Station',
    x: polX - 2.2,
    z: polZ - 5.2,
    radius: 3.4,
    seatA: { x: polX - 2.8, y: 0.4, z: polZ - 6.45, yaw: 0 },
    seatB: { x: polX - 1.6, y: 0.4, z: polZ - 6.45, yaw: 0 },
    exitSpot: { x: polX - 2.2, z: polZ - 4.0 },
    lines: ['Those police officers look super strict on duty!', 'Good thing we follow every traffic signal!'],
  });

  // === 6. ENTERABLE SKY TOWER (X 41..65, Z -32..-8) ===
  const stX = 53;
  const stZ = -20;
  addBox(group, 24.2, 0.08, 24.2, stX, -0.01, stZ, warmMarbleMat, false, true);
  addSolidWall(group, 24.2, 8.0, 0.7, stX, 4.0, stZ - 12.0, facadeMats[2]);
  addSolidWall(group, 24.2, 8.0, 0.7, stX, 4.0, stZ + 12.0, facadeMats[2]);
  addSolidWall(group, 0.7, 8.0, 24.2, stX + 12.0, 4.0, stZ, facadeMats[2]);
  addSolidWall(group, 0.7, 8.0, 7.2, stX - 12.0, 4.0, stZ - 8.4, facadeMats[2]);
  addSolidWall(group, 0.7, 8.0, 7.2, stX - 12.0, 4.0, stZ + 8.4, facadeMats[2]);
  addBox(group, 24.2, 38.0, 24.2, stX, 27.0, stZ, facadeMats[0], true, true);
  addBox(group, 18.0, 9.0, 18.0, stX, 50.5, stZ, facadeMats[2], false, false);
  addBox(group, 18.4, 0.65, 18.4, stX, 55.2, stZ, bridgeAccentMat, false, false);
  addBox(group, 0.35, 10.0, 0.35, stX, 60.2, stZ, steelWhiteMat, false, false);
  addBox(group, 0.65, 0.65, 0.65, stX, 65.5, stZ, sirenRedMat, false, false);
  const stSignTex = trackTex(makeSignTexture('SKY TOWER', '#10243d', '#dff3ff', 'OPEN GRAND LOBBY', '#44d6f5'));
  const stSign = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.45, 2.2, 11.0)),
    trackMat(new THREE.MeshStandardMaterial({ map: stSignTex, emissive: '#2886b8', emissiveIntensity: 0.2, roughness: 0.3 }))
  );
  stSign.position.set(stX - 12.3, 8.9, stZ);
  group.add(stSign);
  addSolidWall(group, 2.6, 1.0, 7.2, stX + 5.2, 0.5, stZ, steelWhiteMat);
  addSolidWall(group, 2.6, 0.44, 0.8, stX - 1.5, 0.24, stZ + 6.8, sofaVelvetMat);
  addBox(group, 2.2, 0.16, 2.2, stX, 7.6, stZ, indoorLightMat, false, false);
  makeNpcPerson({ seed: 310, role: 'citizen', x: stX + 7.2, z: stZ, yaw: -Math.PI / 2, waypoints: [[stX + 7.2, stZ]], speed: 0, solid: true });
  sitSpots.push({
    id: 'skytower_lounge',
    label: 'Sit & Talk (Sky Tower Lobby)',
    place: 'Sky Tower',
    x: stX - 1.5,
    z: stZ + 5.8,
    radius: 3.4,
    seatA: { x: stX - 2.1, y: 0.42, z: stZ + 6.72, yaw: Math.PI },
    seatB: { x: stX - 0.9, y: 0.42, z: stZ + 6.72, yaw: Math.PI },
    exitSpot: { x: stX - 1.5, z: stZ + 4.4 },
    lines: ['Imagine looking over the entire city from the top floor!'],
  });

  // === 7. GREENFIELD SCHOOL (WITH 2 TEACHERS + 8 SEATED STUDENTS + 10 PLAYING STUDENTS!) ===
  const schX = 56;
  const schZ = 21;
  addBox(group, 21.0, 0.08, 25.0, schX, -0.01, schZ, schoolFloorMat, false, true);
  addBox(group, 21.6, 0.85, 25.6, schX, 9.2, schZ, steelWhiteMat, true, true);
  addBox(group, 5.2, 7.8, 5.2, schX + 7.2, 13.0, schZ, brickMat, true, true);
  const spire = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(4.0, 3.8, 4)), steelDarkMat);
  spire.position.set(schX + 7.2, 18.8, schZ);
  spire.rotation.y = Math.PI / 4;
  group.add(spire);
  const clockFace = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.15, 1.15, 0.22, 14)), lampGlowMat);
  clockFace.rotation.z = Math.PI / 2;
  clockFace.position.set(schX + 4.5, 14.2, schZ);
  group.add(clockFace);
  addSolidWall(group, 21.2, 8.9, 0.65, schX, 4.45, schZ - 12.4, brickMat);
  addSolidWall(group, 21.2, 8.9, 0.65, schX, 4.45, schZ + 12.4, brickMat);
  addSolidWall(group, 0.65, 8.9, 25.2, schX + 10.4, 4.45, schZ, brickMat);
  addSolidWall(group, 0.65, 8.9, 8.2, schX - 10.4, 4.45, schZ - 8.3, brickMat);
  addSolidWall(group, 0.65, 8.9, 8.2, schX - 10.4, 4.45, schZ + 8.3, brickMat);
  const schSignTex = trackTex(makeSignTexture('SCHOOL', '#7a351e', '#fff7e6', 'GREENFIELD ACADEMY', '#f7ca72'));
  const schSign = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.45, 2.6, 11.5)),
    trackMat(new THREE.MeshStandardMaterial({ map: schSignTex, roughness: 0.45 }))
  );
  schSign.position.set(schX - 10.7, 8.8, schZ);
  group.add(schSign);
  // Green Chalkboard + Teacher Desk + 2 Standing Teachers!
  addBox(group, 0.25, 3.0, 10.0, schX + 9.8, 4.0, schZ, trackMat(new THREE.MeshStandardMaterial({ color: '#1f4a32', roughness: 0.85 })), false, false);
  addSolidWall(group, 1.6, 0.85, 4.0, schX + 7.2, 0.42, schZ, teakMat);
  makeNpcPerson({ seed: 401, role: 'teacher', x: schX + 8.5, z: schZ - 0.8, yaw: -Math.PI / 2, waypoints: [[schX + 8.5, schZ - 0.8]], speed: 0, solid: true });
  makeNpcPerson({ seed: 402, role: 'teacher', x: schX + 8.5, z: schZ + 2.4, yaw: -Math.PI / 2, waypoints: [[schX + 8.5, schZ + 2.4]], speed: 0, solid: true });
  // 4 Rows of solid desks with 8 Uniformed Students seated facing the teachers!
  [[-2.2, -5.6], [-2.2, 5.6], [2.0, -5.6], [2.0, 5.6]].forEach(([ox, oz], dIdx) => {
    const dx = schX + ox;
    const dz = schZ + oz;
    addSolidWall(group, 1.4, 0.72, 3.0, dx, 0.36, dz, teakMat);
    if (dIdx < 3) {
      // Occupied desks by students!
      makeNpcPerson({ seed: 410 + dIdx * 2, role: 'student', x: dx - 1.0, z: dz - 0.75, yaw: Math.PI / 2, waypoints: [[dx - 1.0, dz - 0.75]], speed: 0, seated: true });
      makeNpcPerson({ seed: 411 + dIdx * 2, role: 'student', x: dx - 1.0, z: dz + 0.75, yaw: Math.PI / 2, waypoints: [[dx - 1.0, dz + 0.75]], speed: 0, seated: true });
    }
  });
  addBox(group, 2.4, 0.16, 2.4, schX, 8.5, schZ, indoorLightMat, false, false);
  // Open bench/desk spot for player & partner to sit together inside class
  sitSpots.push({
    id: 'school_desk',
    label: 'Sit & Talk (Classroom)',
    place: 'School',
    x: schX + 2.0,
    z: schZ + 5.6,
    radius: 3.4,
    seatA: { x: schX + 0.9, y: 0.38, z: schZ + 5.0, yaw: Math.PI / 2 },
    seatB: { x: schX + 0.9, y: 0.38, z: schZ + 6.2, yaw: Math.PI / 2 },
    exitSpot: { x: schX - 0.8, z: schZ + 5.6 },
    lines: ['Shh! The teachers are right at the board!', 'Remember passing notes in class like this?'],
  });
  // Schoolyard basketball court + 10 playing uniformed students + gate teacher!
  const court = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(14, 18)), trackMat(new THREE.MeshStandardMaterial({ color: '#3b6a94', roughness: 0.88 })));
  court.rotation.x = -Math.PI / 2;
  court.position.set(42.5, 0.014, schZ);
  group.add(court);
  makeNpcPerson({ seed: 403, role: 'teacher', x: schX - 11.4, z: schZ - 5.2, yaw: -Math.PI / 2, waypoints: [[schX - 11.4, schZ - 5.2]], speed: 0, solid: true });
  const kidLoops: (readonly [number, number][])[] = [
    [[39, 13], [46, 13], [46, 29], [39, 29]],
    [[40, 16], [47, 25]],
    [[46, 14], [40, 28]],
    [[41, 12], [48, 12], [48, 19], [41, 19]],
    [[41, 22], [48, 22], [48, 30], [41, 30]],
  ];
  for (let k = 0; k < 10; k++) {
    const loop = kidLoops[k % kidLoops.length];
    makeNpcPerson({ seed: 430 + k, role: 'student', x: loop[0][0], z: loop[0][1], waypoints: loop, segment: k % loop.length, t: (k * 0.31) % 1, speed: 2.5 + (k % 3) * 0.55 });
  }

  // === 8. ROSEWOOD VEG RESTAURANT (Single Gate + Owner + 2 Moving Waiters + Chef + Dosa/Idli/Palav Menu!) ===
  const resX = -59;
  const resZ = 22;
  addBox(group, 30.0, 0.14, 24.0, resX, -0.01, resZ, restaurantDeckMat, false, true);
  [resX - 14.2, resX + 14.2].forEach((px) => {
    [resZ - 11.2, resZ + 11.2].forEach((pz) => addBox(group, 0.36, 4.4, 0.36, px, 2.2, pz, woodRailMat, true, false));
  });
  for (let rz = resZ - 10; rz <= resZ + 10; rz += 5) {
    addBox(group, 29.0, 0.22, 0.26, resX, 4.4, rz, woodRailMat, false, false);
    addBox(group, 0.34, 0.2, 0.34, resX - 6, 4.18, rz, lampGlowMat, false, false);
    addBox(group, 0.34, 0.2, 0.34, resX + 6, 4.18, rz, lampGlowMat, false, false);
  }
  // Fully ENCLOSED solid hedge/wood fence around all 4 sides with ONE single 6m ENTER / EXIT GATE on East side!
  addSolidWall(group, 30.0, 1.0, 0.65, resX, 0.5, resZ + 11.7, hedgeMat); // South
  addSolidWall(group, 30.0, 1.0, 0.65, resX, 0.5, resZ - 11.7, hedgeMat); // North
  addSolidWall(group, 0.65, 1.0, 23.8, resX - 14.7, 0.5, resZ, hedgeMat); // West
  addSolidWall(group, 0.65, 1.0, 8.8, resX + 14.7, 0.5, resZ - 7.3, hedgeMat); // East-North
  addSolidWall(group, 0.65, 1.0, 8.8, resX + 14.7, 0.5, resZ + 7.3, hedgeMat); // East-South
  const resSignTex = trackTex(makeSignTexture('ROSEWOOD VEG', '#5c2638', '#ffeef4', 'DOSA • IDLI • PALAV • ENTER/EXIT', '#ff9ec4'));
  const resSign = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.35, 1.9, 10.6)),
    trackMat(new THREE.MeshStandardMaterial({ map: resSignTex, emissive: '#ff88b2', emissiveIntensity: 0.16 }))
  );
  resSign.position.set(resX + 14.7, 4.9, resZ);
  group.add(resSign);
  // Kitchen Counter (solid) + Chef + Restaurant OWNER + 2 Moving Waiters carrying serving trays!
  addSolidWall(group, 2.2, 1.05, 8.2, resX - 11.8, 0.52, resZ, teakMat);
  makeNpcPerson({ seed: 500, role: 'chef', x: resX - 13.4, z: resZ, yaw: Math.PI / 2, waypoints: [[resX - 13.4, resZ]], speed: 0, solid: true });
  makeNpcPerson({ seed: 501, role: 'owner', x: resX + 12.2, z: resZ - 4.2, yaw: -Math.PI / 2, waypoints: [[resX + 12.2, resZ - 4.2]], speed: 0, solid: true });
  makeNpcPerson({ seed: 502, role: 'waiter', x: resX - 8.5, z: resZ - 6.0, waypoints: [[resX - 8.5, resZ - 6.0], [resX + 7.5, resZ - 6.0], [resX + 7.5, resZ - 1.0], [resX - 8.5, resZ - 1.0]], speed: 1.9, tray: true });
  makeNpcPerson({ seed: 503, role: 'waiter', x: resX - 8.5, z: resZ + 5.2, waypoints: [[resX - 8.5, resZ + 5.2], [resX + 7.5, resZ + 5.2], [resX + 7.5, resZ + 1.0], [resX - 8.5, resZ + 1.0]], speed: 1.85, tray: true });
  // 6 Individual 2-Chair Partner Tables (4 open with Veg Food Ordering Menu!)
  const restLines = [
    'Hot Masala Dosa, Idli Sambar & Veg Palav — tap Order Food!',
    'The owner & waiters here keep everything fresh and warm.',
    'Sitting across from you here feels like a dream date.',
  ];
  addTwoChairTable({ id: 'rest_t1', label: 'Eat & Talk (Table 1)', place: 'Rosewood Veg', foodPlace: 'restaurant', tx: resX - 4.5, tz: resZ - 6.0, lines: restLines });
  addTwoChairTable({ id: 'rest_t2', label: 'Eat & Talk (Table 2)', place: 'Rosewood Veg', foodPlace: 'restaurant', tx: resX + 3.5, tz: resZ - 6.0, lines: restLines });
  addTwoChairTable({ id: 'rest_t3', label: 'Eat & Talk (Table 3)', place: 'Rosewood Veg', foodPlace: 'restaurant', tx: resX + 10.0, tz: resZ - 6.0, occupiedSeed: 510, lines: restLines });
  addTwoChairTable({ id: 'rest_t4', label: 'Eat & Talk (Table 4)', place: 'Rosewood Veg', foodPlace: 'restaurant', tx: resX - 4.5, tz: resZ + 5.2, lines: restLines });
  addTwoChairTable({ id: 'rest_t5', label: 'Eat & Talk (Table 5)', place: 'Rosewood Veg', foodPlace: 'restaurant', tx: resX + 3.5, tz: resZ + 5.2, occupiedSeed: 512, lines: restLines });
  addTwoChairTable({ id: 'rest_t6', label: 'Eat & Talk (Table 6)', place: 'Rosewood Veg', foodPlace: 'restaurant', tx: resX + 10.0, tz: resZ + 5.2, lines: restLines });

  // === 9. REALISTIC RESIDENTIAL NEIGHBORHOOD (8 Two-Story Family Houses along Homes Lane!) ===
  // North side of Homes Lane (facing South toward Z=76)
  addResidentialHouse(-18, 56, 0, 0, 0);
  addResidentialHouse(16, 56, 0, 1, 1);
  addResidentialHouse(48, 56, 0, 2, 2);
  addResidentialHouse(66, 56, 0, 3, 3);
  // South side of Homes Lane (facing North toward Z=76)
  addResidentialHouse(-18, 92, Math.PI, 4, 4);
  addResidentialHouse(16, 92, Math.PI, 5, 0);
  addResidentialHouse(48, 92, Math.PI, 0, 1);
  addResidentialHouse(66, 92, Math.PI, 2, 2);
  // Residents strolling outside their homes!
  makeNpcPerson({ seed: 601, x: -16, z: 68.5, waypoints: [[-24, 68.5], [24, 68.5]], speed: 1.8 });
  makeNpcPerson({ seed: 602, x: 46, z: 68.5, waypoints: [[42, 68.5], [70, 68.5]], speed: 1.7 });
  makeNpcPerson({ seed: 603, x: 18, z: 83.2, waypoints: [[-20, 83.2], [68, 83.2]], speed: 1.65 });

  // === 10. DENSE CITY SKYLINE TOWERS ===
  addSkyscraper(group, 18, -56, 18, 36, 16, 0, true, true);
  addSkyscraper(group, 52, -56, 19, 44, 16, 2, true, false);
  addSkyscraper(group, 78, -56, 18, 38, 16, 3, true, false);
  addSkyscraper(group, -18, -56, 18, 34, 16, 1, true, true);
  addSkyscraper(group, -18, -76, 18, 42, 18, 3, true, false);
  addSkyscraper(group, 18, -78, 18, 48, 18, 2, true, false);
  addSkyscraper(group, 82, -20, 18, 40, 20, 1, true, true);
  addSkyscraper(group, 82, 20, 18, 32, 20, 4, true, true);
  addSkyscraper(group, 106, -34, 20, 52, 22, 2, false, false);
  addSkyscraper(group, 106, 10, 20, 48, 22, 3, false, false);

  // Sidewalk trees (solid trunks so players don't walk through them!)
  [[-10, -36], [30, -20], [30, 20], [-28, -36], [42, -33]].forEach(([tx, tz], i) => {
    makeRealisticTree(group, tx, 0, tz, i % 2 === 0 ? 'pink' : 'oak', 0.85, true);
  });

  // === 11. MASSIVE PINK BLOSSOM PARK (Proper Walking Paths + Side Seating + 2-Chair Garden Sets + Pool Bridge!) ===
  const parkLawn = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(440, 520)), parkLawnMat);
  parkLawn.rotation.x = -Math.PI / 2;
  parkLawn.position.set(-258, -0.02, 0);
  parkLawn.receiveShadow = true;
  group.add(parkLawn);

  [[-440, 0, 48, 32, 480], [-250, -248, 420, 26, 46], [-250, 248, 420, 26, 46]].forEach(([hx, hz, hw, hh, hd]) => {
    addBox(group, hw, hh, hd, hx, hh / 2 - 2, hz, parkHillMat, false, true);
  });

  const poolX = -118;
  const poolZ = -14;
  const poolW = 48;
  const poolD = 72;

  // === PARK SINGLE ENTER / EXIT GATE + ENCLOSED FRONT FENCE ===
  const parkArchTex = trackTex(makeSignTexture('BLOSSOM PARK', '#9e265a', '#ffe6f0', 'SINGLE ENTER / EXIT GATE', '#ff9ec4'));
  addSolidWall(group, 0.55, 5.6, 0.55, -41.5, 2.8, poolZ - 5.2, woodRailMat);
  addSolidWall(group, 0.55, 5.6, 0.55, -41.5, 2.8, poolZ + 5.2, woodRailMat);
  // Decorative solid perimeter fence enclosing the Park East frontage (one single gate at poolZ!)
  addSolidWall(group, 0.5, 1.8, 120.0, -41.5, 0.9, poolZ - 65.5, hedgeMat);
  addSolidWall(group, 0.5, 1.8, 110.0, -41.5, 0.9, poolZ + 60.5, hedgeMat);
  const parkArch = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.45, 2.2, 11.4)), trackMat(new THREE.MeshStandardMaterial({ map: parkArchTex, roughness: 0.42 })));
  parkArch.position.set(-41.5, 5.6, poolZ);
  group.add(parkArch);

  // === PARK FOOD SHOPS (Pani Puri, Bhel Puri, Ice Cream, Juice & Kulfi) + Outdoor 2-Chair Sitting! ===
  const parkShops = [
    { x: -53, z: poolZ - 11.5, yaw: 0, title: 'PANI PURI', bg: '#7a1f4b', accent: '#75e68b', item: '#4db856', tableZ: poolZ - 7.8, id: 'pk_panipuri', label: 'Eat Pani Puri & Sit' },
    { x: -65, z: poolZ - 11.5, yaw: 0, title: 'BHEL PURI', bg: '#8a4f16', accent: '#ffd366', item: '#f0b845', tableZ: poolZ - 7.8, id: 'pk_bhelpuri', label: 'Eat Bhel Puri & Sit' },
    { x: -53, z: poolZ + 11.5, yaw: Math.PI, title: 'ICE CREAM', bg: '#8c2d5c', accent: '#ffc2dc', item: '#ff87b7', tableZ: poolZ + 7.8, id: 'pk_icecream', label: 'Eat Ice Cream & Sit' },
    { x: -65, z: poolZ + 11.5, yaw: Math.PI, title: 'JUICE & KULFI', bg: '#225e34', accent: '#d8ff75', item: '#f5e27a', tableZ: poolZ + 7.8, id: 'pk_juice', label: 'Drink Juice & Sit' },
  ];
  parkShops.forEach((sh, idx) => {
    const sg = new THREE.Group();
    sg.position.set(sh.x, 0, sh.z);
    sg.rotation.y = sh.yaw;
    addBox(sg, 5.6, 1.0, 1.6, 0, 0.5, 0, teakMat, true, true);
    [-2.5, 2.5].forEach((px) => addBox(sg, 0.2, 3.2, 0.2, px, 1.6, -0.65, woodRailMat, true, false));
    addBox(sg, 6.2, 0.3, 2.6, 0, 3.2, 0.2, awningMats[idx % awningMats.length], true, false);
    const st = trackTex(makeSignTexture(sh.title, sh.bg, '#ffffff', 'PARK SPECIAL • EAT HERE', sh.accent));
    const sb = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.2, 1.1, 0.2)), trackMat(new THREE.MeshStandardMaterial({ map: st, emissive: '#ffffff', emissiveIntensity: 0.14 })));
    sb.position.set(0, 3.7, 0.9);
    sg.add(sb);
    const iMat = trackMat(new THREE.MeshStandardMaterial({ color: sh.item, roughness: 0.5 }));
    [-1.4, 0, 1.4].forEach((ix) => addBox(sg, 0.9, 0.35, 0.65, ix, 1.18, 0.12, iMat, false, false));
    group.add(sg);
    addCollider(sh.x, sh.z, 5.6, 1.65);
    // Vendor standing behind every park shop
    const vz = sh.yaw === 0 ? sh.z - 1.5 : sh.z + 1.5;
    makeNpcPerson({ seed: 810 + idx, role: 'vendor', x: sh.x, z: vz, yaw: sh.yaw, waypoints: [[sh.x, vz]], speed: 0, solid: true });
    // Outdoor 2-chair eating table right outside the shop!
    addTwoChairTable({
      id: sh.id,
      label: sh.label,
      place: sh.title,
      foodPlace: 'park',
      tx: sh.x,
      tz: sh.tableZ,
      cloth: true,
      lines: [`Sharing fresh ${sh.title.toLowerCase()} right outside the stall!`, 'Tap Order Food to pick Pani Puri, Bhel Puri, Ice Cream & more!'],
    });
  });

  // Clean broad stone walking paths (clear center lane for strolling!)
  addBox(group, 220, 0.12, 6.2, -150, -0.02, poolZ, parkPathMat, false, true);   // Main E-W walking promenade
  addBox(group, 5.6, 0.12, 220, -82, -0.02, poolZ, parkPathMat, false, true);    // East bank walkway
  addBox(group, 5.6, 0.12, 220, -154, -0.02, poolZ, parkPathMat, false, true);   // Opposite West bank walkway
  addBox(group, 84, 0.12, 5.2, poolX, -0.02, poolZ - 42, parkPathMat, false, true); // North lakeside walkway
  addBox(group, 84, 0.12, 5.2, poolX, -0.02, poolZ + 42, parkPathMat, false, true); // South lakeside walkway

  // Giant Central Pool with solid white marble rim (split cleanly around the wood bridge!)
  addBox(group, poolW + 2.4, 0.28, 1.4, poolX, 0.08, poolZ - poolD / 2, steelWhiteMat, false, true);
  addBox(group, poolW + 2.4, 0.28, 1.4, poolX, 0.08, poolZ + poolD / 2, steelWhiteMat, false, true);
  addBox(group, 1.4, 0.28, poolD / 2 - 2.0, poolX - poolW / 2, 0.08, poolZ - poolD / 4 - 1.0, steelWhiteMat, false, true);
  addBox(group, 1.4, 0.28, poolD / 2 - 2.0, poolX - poolW / 2, 0.08, poolZ + poolD / 4 + 1.0, steelWhiteMat, false, true);
  addBox(group, 1.4, 0.28, poolD / 2 - 2.0, poolX + poolW / 2, 0.08, poolZ - poolD / 4 - 1.0, steelWhiteMat, false, true);
  addBox(group, 1.4, 0.28, poolD / 2 - 2.0, poolX + poolW / 2, 0.08, poolZ + poolD / 4 + 1.0, steelWhiteMat, false, true);

  const poolWater = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(poolW, poolD)), poolWaterMat);
  poolWater.rotation.x = -Math.PI / 2;
  poolWater.position.set(poolX, 0.04, poolZ);
  poolWater.receiveShadow = true;
  group.add(poolWater);
  // Solid water colliders (clean gap only along the wooden bridge deck!)
  colliders.push({ minX: poolX - poolW / 2, maxX: poolX + poolW / 2, minZ: poolZ - poolD / 2, maxZ: poolZ - 2.15 });
  colliders.push({ minX: poolX - poolW / 2, maxX: poolX + poolW / 2, minZ: poolZ + 2.15, maxZ: poolZ + poolD / 2 });

  // Narrow Wooden Bridge Crossing Straight Over the Middle of the Pool (WITH SOLID RAILING COLLIDERS!)
  const bridgeLen = poolW + 6.0;
  addBox(group, bridgeLen, 0.2, 4.0, poolX, 0.14, poolZ, woodBridgeMat, true, true);
  for (let bx = poolX - bridgeLen / 2 + 1.0; bx <= poolX + bridgeLen / 2 - 1.0; bx += 2.0) {
    addBox(group, 0.24, 0.06, 3.9, bx, 0.25, poolZ, woodRailMat, false, true);
  }
  [-1.92, 1.92].forEach((rz) => {
    addBox(group, bridgeLen, 0.12, 0.16, poolX, 1.05, poolZ + rz, woodRailMat, false, false);
    addBox(group, bridgeLen, 0.08, 0.12, poolX, 0.62, poolZ + rz, woodRailMat, false, false);
    addCollider(poolX, poolZ + rz, bridgeLen, 0.28); // Solid bridge rails!
    for (let px = poolX - bridgeLen / 2; px <= poolX + bridgeLen / 2; px += 9.0) {
      addBox(group, 0.22, 1.35, 0.22, px, 0.72, poolZ + rz, woodRailMat, true, false);
      if (Math.abs(px - poolX) < 1.0 || Math.abs(px - poolX) > 22) {
        addBox(group, 0.28, 0.28, 0.28, px, 1.56, poolZ + rz, lampGlowMat, false, false);
      }
    }
  });

  // Floating Pink Lotus Pads & Blossoms
  const padGeo = trackGeo(new THREE.CylinderGeometry(0.65, 0.65, 0.06, 9));
  const lotusGeo = trackGeo(new THREE.DodecahedronGeometry(0.28, 0));
  [[-12, -16], [10, -22], [-15, 18], [14, 15], [4, -10], [-6, 12], [16, -8], [-18, -28], [15, 28]].forEach(([ox, oz]) => {
    const pad = new THREE.Mesh(padGeo, pinkStemMat);
    pad.position.set(poolX + ox, 0.07, poolZ + oz);
    const fl = new THREE.Mesh(lotusGeo, sakuraDeepMat);
    fl.position.set(poolX + ox, 0.22, poolZ + oz);
    group.add(pad, fl);
  });

  // Park Side Seating: Neatly positioned ALONG THE SIDES of the walking paths (2-chair tables + classic benches!)
  const parkLines = [
    'Sitting right beside this pink walking path feels so calm.',
    'Let’s hug and enjoy the blossoms together!',
    'Look at the wooden bridge across the sparkling pool.',
  ];
  // 2-Chair Garden Bistro Sets tucked right off the side of the promenade!
  addTwoChairTable({ id: 'park_bistro_1', label: 'Sit & Talk (Garden Table)', place: 'Blossom Park', tx: -62, tz: poolZ - 6.2, cloth: true, lines: parkLines });
  addTwoChairTable({ id: 'park_bistro_2', label: 'Sit & Talk (Poolside Table)', place: 'Blossom Park', tx: -77, tz: poolZ + 6.2, cloth: true, lines: parkLines });
  addTwoChairTable({ id: 'park_bistro_3', label: 'Sit & Talk (Opposite Table)', place: 'Blossom Park', tx: -160, tz: poolZ - 6.2, cloth: true, lines: parkLines });
  addTwoChairTable({ id: 'park_bistro_4', label: 'Sit & Talk (West Grove Table)', place: 'Blossom Park', tx: -188, tz: poolZ + 6.2, cloth: true, lines: parkLines });
  addTwoChairTable({ id: 'park_bistro_5', label: 'Sit & Talk (Valley Table)', place: 'Blossom Park', tx: -232, tz: poolZ - 6.2, cloth: true, lines: parkLines });
  // Extra classic benches along the lakeside & deep meadow sides (solid!)
  const addParkSideBench = (id: string, label: string, bx: number, bz: number, yaw: number) => {
    const bg = new THREE.Group();
    bg.position.set(bx, 0, bz);
    bg.rotation.y = yaw;
    addBox(bg, 2.7, 0.44, 0.78, 0, 0.28, 0, teakMat, true, true);
    addBox(bg, 2.7, 0.62, 0.14, 0, 0.68, -0.34, teakMat, true, true);
    group.add(bg);
    const isRot90 = Math.abs(Math.sin(yaw)) > 0.5;
    addCollider(bx, bz, isRot90 ? 0.85 : 2.75, isRot90 ? 2.75 : 0.85);
    const cos = Math.cos(yaw);
    const sin = Math.sin(yaw);
    const rot = (lx: number, lz: number) => ({ x: bx + lx * cos + lz * sin, z: bz - lx * sin + lz * cos });
    const sA = rot(-0.58, 0.14);
    const sB = rot(0.58, 0.14);
    const ex = rot(0, 1.9);
    sitSpots.push({
      id, label, place: 'Blossom Park', x: bx, z: bz, radius: 3.4,
      seatA: { x: sA.x, y: 0.4, z: sA.z, yaw }, seatB: { x: sB.x, y: 0.4, z: sB.z, yaw },
      exitSpot: { x: ex.x, z: ex.z }, lines: parkLines,
    });
  };
  addParkSideBench('park_north_bench', 'Sit & Talk (North Path)', poolX - 10, poolZ - 46.2, 0);
  addParkSideBench('park_south_bench', 'Sit & Talk (South Path)', poolX + 10, poolZ + 46.2, Math.PI);
  addParkSideBench('park_far_bench', 'Sit & Talk (Far Valley)', -290, poolZ - 5.2, 0);

  // Instanced Pink Blossom Trees (240!) + Pink Flowers (750!)
  const trunkGeo = trackGeo(new THREE.BoxGeometry(0.68, 3.4, 0.68));
  const crownLowGeo = trackGeo(new THREE.BoxGeometry(4.4, 1.65, 4.4));
  const crownTopGeo = trackGeo(new THREE.BoxGeometry(3.0, 1.35, 3.0));
  const treePositions: { x: number; z: number; s: number; shade: number }[] = [];
  let rng = 1337;
  const rand = () => {
    rng = (rng * 16807) % 2147483647;
    return (rng - 1) / 2147483646;
  };
  let attempts = 0;
  while (treePositions.length < 240 && attempts < 1500) {
    attempts++;
    const tx = -46 - rand() * 345;
    const tz = -215 + rand() * 430;
    if (Math.abs(tx - poolX) < poolW / 2 + 5.8 && Math.abs(tz - poolZ) < poolD / 2 + 5.8) continue;
    if (tx > -78 && tx < -40 && tz > 6 && tz < 38) continue; // Keep clear of Rosewood Restaurant!
    if (Math.abs(tz - poolZ) < 9.2) continue;
    if (Math.abs(tx - (-82)) < 6.0 || Math.abs(tx - (-154)) < 6.0) continue;
    if (Math.abs(tz - (poolZ - 42)) < 6.0 || Math.abs(tz - (poolZ + 42)) < 6.0) continue;
    treePositions.push({ x: tx, z: tz, s: 0.85 + rand() * 0.72, shade: Math.floor(rand() * 3) });
    if (Math.abs(tx) < 200 && Math.abs(tz - poolZ) < 55) addCollider(tx, tz, 0.85, 0.85);
  }
  const trunkInst = new THREE.InstancedMesh(trunkGeo, barkMat, treePositions.length);
  const crownShadeCounts = [0, 0, 0];
  treePositions.forEach((tp) => crownShadeCounts[tp.shade]++);
  const crownMats = [sakuraLeafMat, sakuraDeepMat, sakuraPaleMat];
  const crownLowInsts = crownShadeCounts.map((c, i) => new THREE.InstancedMesh(crownLowGeo, crownMats[i], c));
  const crownTopInsts = crownShadeCounts.map((c, i) => new THREE.InstancedMesh(crownTopGeo, crownMats[i], c));
  const crownWriteIdx = [0, 0, 0];
  const dummy = new THREE.Object3D();
  treePositions.forEach((tp, idx) => {
    dummy.position.set(tp.x, 1.7 * tp.s, tp.z);
    dummy.scale.setScalar(tp.s);
    dummy.rotation.y = rand() * Math.PI;
    dummy.updateMatrix();
    trunkInst.setMatrixAt(idx, dummy.matrix);
    const k = crownWriteIdx[tp.shade]++;
    dummy.position.set(tp.x, 4.0 * tp.s, tp.z);
    dummy.updateMatrix();
    crownLowInsts[tp.shade].setMatrixAt(k, dummy.matrix);
    dummy.position.set(tp.x + 0.15, 5.25 * tp.s, tp.z - 0.1);
    dummy.updateMatrix();
    crownTopInsts[tp.shade].setMatrixAt(k, dummy.matrix);
  });
  trunkInst.instanceMatrix.needsUpdate = true;
  crownLowInsts.forEach((im) => { im.instanceMatrix.needsUpdate = true; group.add(im); });
  crownTopInsts.forEach((im) => { im.instanceMatrix.needsUpdate = true; group.add(im); });
  group.add(trunkInst);

  const flowerCount = 750;
  const flowerStemGeo = trackGeo(new THREE.BoxGeometry(0.14, 0.34, 0.14));
  const flowerHeadGeo = trackGeo(new THREE.DodecahedronGeometry(0.32, 0));
  const stemInst = new THREE.InstancedMesh(flowerStemGeo, pinkStemMat, flowerCount);
  const headInst = new THREE.InstancedMesh(flowerHeadGeo, sakuraDeepMat, flowerCount);
  let placedFlowers = 0;
  let fAttempts = 0;
  while (placedFlowers < flowerCount && fAttempts < 2400) {
    fAttempts++;
    const fx = -45 - rand() * 340;
    const fz = -205 + rand() * 410;
    if (Math.abs(fx - poolX) < poolW / 2 + 2.4 && Math.abs(fz - poolZ) < poolD / 2 + 2.4) continue;
    if (fx > -78 && fx < -40 && fz > 6 && fz < 38) continue;
    if (Math.abs(fz - poolZ) < 4.2) continue;
    const sc = 0.72 + rand() * 0.85;
    dummy.position.set(fx, 0.15 * sc, fz);
    dummy.scale.setScalar(sc);
    dummy.rotation.y = rand() * Math.PI * 2;
    dummy.updateMatrix();
    stemInst.setMatrixAt(placedFlowers, dummy.matrix);
    dummy.position.set(fx, 0.38 * sc, fz);
    dummy.updateMatrix();
    headInst.setMatrixAt(placedFlowers, dummy.matrix);
    placedFlowers++;
  }
  stemInst.count = placedFlowers;
  headInst.count = placedFlowers;
  stemInst.instanceMatrix.needsUpdate = true;
  headInst.instanceMatrix.needsUpdate = true;
  group.add(stemInst, headInst);

  // === 12. EXTRA PEDESTRIANS, MARKET SHOPPERS & PARK COUPLES ===
  const walkLoops: (readonly [number, number][])[] = [
    [[-18, -26], [-18, -14], [-11, -14], [-11, -26]], // Market shoppers!
    [[-8.5, -32], [-8.5, 32], [-27.5, 32], [-27.5, -32]],
    [[8.5, -32], [8.5, -6], [28.5, -6], [28.5, -32]],
    [[39.5, -34], [39.5, 34], [69.0, 34], [69.0, -34]],
  ];
  for (let i = 0; i < 16; i++) {
    const loop = walkLoops[i % walkLoops.length];
    makeNpcPerson({ seed: 700 + i, x: loop[0][0], z: loop[0][1], waypoints: loop, segment: i % loop.length, t: (i * 0.25) % 1, speed: 2.0 + (i % 3) * 0.35 });
  }
  const coupleLoops: (readonly [number, number][])[] = [
    [[-82, poolZ], [-154, poolZ]], // Walking straight across the wooden pool bridge!
    [[-82, poolZ - 42], [-82, poolZ + 42], [-154, poolZ + 42], [-154, poolZ - 42]],
    [[-168, poolZ], [-240, poolZ]],
    [[-180, -82], [-110, -82], [-110, -56], [-180, -56]],
    [[-178, 66], [-112, 66], [-112, 40], [-178, 40]],
    [[14, -20], [22, -20], [22, -12], [14, -12]],
    [[-24, -6], [24, -6]],
  ];
  coupleLoops.forEach((loop, cIdx) => {
    const p = loop[0];
    const bt = (cIdx * 0.21) % 0.85;
    makeNpcPerson({ seed: 750 + cIdx * 2, x: p[0], z: p[1], waypoints: loop, t: bt, speed: 1.5, lateralOffset: -0.34, holdingPartner: true });
    makeNpcPerson({ seed: 751 + cIdx * 2, x: p[0], z: p[1], waypoints: loop, t: bt, speed: 1.5, lateralOffset: 0.34, holdingPartner: true });
  });

  // === 13. HUB PARKING & VEHICLES ===
  addParkingPad(-15.5, 16, 8.6, 18.0, 3);
  addParkingPad(-24.2, 16, 6.2, 12.0, 2);
  const vehicles: CityVehicle[] = [
    buildCityVehicle('lambo', { x: -15.5, y: 0, z: 10.2, yaw: Math.PI / 2 }),
    buildCityVehicle('thar', { x: -15.5, y: 0, z: 16.0, yaw: Math.PI / 2 }),
    buildCityVehicle('bmw', { x: -15.5, y: 0, z: 21.8, yaw: Math.PI / 2 }),
    buildCityVehicle('bike', { x: -24.0, y: 0, z: 13.0, yaw: Math.PI / 2 }),
    buildCityVehicle('cycle', { x: -24.0, y: 0, z: 19.0, yaw: Math.PI / 2 }),
    buildCityVehicle('police', { x: 14.5, y: 0, z: 7.4, yaw: Math.PI }),
  ];
  vehicles.forEach((v) => group.add(v.group));

  // === 14. QUICK-GO LANDMARKS ===
  const landmarks: CityLandmarkDef[] = [
    { id: 'hub', label: 'City Center', x: 0, z: 0, dropSpot: { x: -9.5, z: -8.5, yaw: 0.7 }, parkSpot: { x: -3.5, z: -12, yaw: Math.PI }, radius: 18 },
    { id: 'market', label: 'City Market', x: mkX, z: mkZ, dropSpot: { x: -18, z: -20, yaw: 0 }, parkSpot: { x: -3.5, z: -20, yaw: -Math.PI / 2 }, radius: 18 },
    { id: 'restaurant', label: 'Rosewood Café', x: resX, z: resZ, dropSpot: { x: -45, z: resZ, yaw: -Math.PI / 2 }, parkSpot: { x: -34, z: resZ, yaw: -Math.PI / 2 }, radius: 22 },
    { id: 'park', label: 'Blossom Park', x: -58, z: poolZ, dropSpot: { x: -54, z: poolZ, yaw: -Math.PI / 2 }, parkSpot: { x: -34, z: poolZ, yaw: -Math.PI / 2 }, radius: 32 },
    { id: 'pool', label: 'Pool & Bridge', x: poolX, z: poolZ, dropSpot: { x: -86, z: poolZ, yaw: -Math.PI / 2 }, parkSpot: { x: -34, z: poolZ, yaw: -Math.PI / 2 }, radius: 42 },
    { id: 'homes', label: 'Houses Lane', x: 16, z: 76, dropSpot: { x: 16, z: 68, yaw: Math.PI }, parkSpot: { x: 16, z: 76, yaw: Math.PI / 2 }, radius: 24 },
    { id: 'mall', label: 'City Mall', x: mallX, z: mallZ, dropSpot: { x: 7.2, z: mallZ, yaw: Math.PI / 2 }, parkSpot: { x: 3.5, z: mallZ, yaw: Math.PI }, radius: 22 },
    { id: 'skytower', label: 'Sky Tower', x: stX, z: stZ, dropSpot: { x: 39.2, z: stZ, yaw: Math.PI / 2 }, parkSpot: { x: 34, z: stZ, yaw: Math.PI }, radius: 22 },
    { id: 'school', label: 'School', x: schX, z: schZ, dropSpot: { x: 39.2, z: schZ, yaw: Math.PI / 2 }, parkSpot: { x: 34, z: schZ, yaw: 0 }, radius: 22 },
    { id: 'police', label: 'Police HQ', x: polX, z: polZ, dropSpot: { x: 7.2, z: polZ, yaw: Math.PI / 2 }, parkSpot: { x: 3.5, z: polZ, yaw: 0 }, radius: 22 },
    { id: 'bridge', label: 'Sky Bridge', x: 0, z: -240, dropSpot: { x: -6.0, z: -240, yaw: 0 }, parkSpot: { x: 3.5, z: -240, yaw: Math.PI }, radius: 32 },
  ];

  const syncChunks = (focusZ: number) => {
    const centerIdx = Math.round(focusZ / CHUNK_LEN);
    const startIdx = centerIdx - Math.floor(CHUNK_COUNT / 2);
    for (let i = 0; i < CHUNK_COUNT; i++) {
      const targetIdx = startIdx + i;
      const chunk = chunks[i];
      if (chunk.chunkIdx === targetIdx) continue;
      chunk.chunkIdx = targetIdx;
      const cz = targetIdx * CHUNK_LEN;
      chunk.group.position.z = cz;
      const isBridge = Math.abs(targetIdx) >= 2 && Math.abs(targetIdx) % 3 === 0;
      const isCoreCity = Math.abs(cz) <= 115;
      chunk.bridgeGroup.visible = isBridge;
      chunk.riverGroup.visible = isBridge;
      chunk.sceneryGroup.visible = !isBridge && !isCoreCity;
    }
  };
  syncChunks(0);

  const getZoneLabel = (x: number, z: number): string => {
    if (x < -40 && z > 8 && z < 36) return 'Rosewood Café';
    if (x < -40) return 'Blossom Park';
    if (z > 46) return 'Homes Lane';
    if (x > -29 && x < -7 && z > -35 && z < -5) return 'City Market';
    if (x > mMinX && x < mMaxX && z > mMinZ && z < mMaxZ) return 'City Mall';
    if (x > stX - 12 && x < stX + 12 && z > stZ - 12 && z < stZ + 12) return 'Sky Tower';
    if (x > schX - 10 && x < schX + 10 && z > schZ - 12 && z < schZ + 12) return 'School';
    if (x > polX - 10 && x < polX + 10 && z > polZ - 11 && z < polZ + 11) return 'Police Station';
    return 'City';
  };

  let lastPreset: TimePreset | null = null;
  const update: CityWorldResult['update'] = (dt, elapsed, timePreset, focusZ) => {
    syncChunks(focusZ);
    const cycle = elapsed % 12;
    const nsState = cycle < 4.5 ? 'g' : cycle < 6.0 ? 'y' : 'r';
    const ewState = cycle < 6.0 ? 'r' : cycle < 10.5 ? 'g' : 'y';
    for (let i = 0; i < trafficSignals.length; i++) {
      const s = trafficSignals[i];
      const st = s.axis === 'ns' ? nsState : ewState;
      s.redMat.emissiveIntensity = st === 'r' ? 2.8 : 0.14;
      s.amberMat.emissiveIntensity = st === 'y' ? 2.6 : 0.12;
      s.greenMat.emissiveIntensity = st === 'g' ? 2.8 : 0.14;
    }

    const flash = Math.sin(elapsed * 11.5) > 0;
    sirenRedMat.emissiveIntensity = flash ? 3.2 : 0.35;
    sirenBlueMat.emissiveIntensity = flash ? 0.35 : 3.2;
    for (let i = 0; i < vehicles.length; i++) {
      const v = vehicles[i];
      if (v.sirenRedMat && v.sirenBlueMat) {
        v.sirenRedMat.emissiveIntensity = flash ? 3.2 : 0.35;
        v.sirenBlueMat.emissiveIntensity = flash ? 0.35 : 3.2;
      }
    }
    mfJet.scale.y = 0.85 + Math.sin(elapsed * 6.5) * 0.25;

    for (let i = 0; i < npcActors.length; i++) {
      const a = npcActors[i];
      if (a.seated) {
        const nod = Math.sin(elapsed * 1.4 + a.phase) * 0.05;
        a.armL.rotation.x = -0.3 + nod;
        a.armR.rotation.x = -0.3 - nod;
        continue;
      }
      if (a.stationary) {
        // Subtle lifelike breathing/head-arm idle stance for guards, teachers & shopkeepers!
        const breath = Math.sin(elapsed * 2.2 + a.phase) * 0.04;
        a.armL.rotation.x = breath;
        a.armR.rotation.x = -breath;
        continue;
      }
      const wps = a.waypoints;
      const p0 = wps[a.segment];
      const nextSeg = (a.segment + 1) % wps.length;
      const p1 = wps[nextSeg];
      const dx = p1[0] - p0[0];
      const dz = p1[1] - p0[1];
      const segLen = Math.hypot(dx, dz) || 1;
      a.t += (a.speed * dt) / segLen;
      if (a.t >= 1) {
        a.t -= 1;
        a.segment = nextSeg;
      }
      const c0 = wps[a.segment];
      const c1 = wps[(a.segment + 1) % wps.length];
      const ndx = c1[0] - c0[0];
      const ndz = c1[1] - c0[1];
      const nLen = Math.hypot(ndx, ndz) || 1;
      const perpX = -ndz / nLen;
      const perpZ = ndx / nLen;

      a.root.position.x = c0[0] + ndx * a.t + perpX * a.lateralOffset;
      a.root.position.z = c0[1] + ndz * a.t + perpZ * a.lateralOffset;
      a.root.rotation.y = Math.atan2(ndx, ndz);

      const swing = Math.sin(elapsed * (a.isKid ? 10.5 : 6.2) + a.phase) * (a.isKid ? 0.65 : 0.42);
      a.legL.rotation.x = swing;
      a.legR.rotation.x = -swing;
      if (a.holdingPartner) {
        a.armL.rotation.x = a.lateralOffset > 0 ? -0.35 : -swing * 0.5;
        a.armR.rotation.x = a.lateralOffset < 0 ? -0.35 : swing * 0.5;
      } else {
        a.armL.rotation.x = -swing * 0.8;
        a.armR.rotation.x = swing * 0.8;
      }
    }

    if (timePreset !== lastPreset) {
      lastPreset = timePreset;
      const isNight = timePreset === 'night';
      const isGolden = timePreset === 'golden' || timePreset === 'dawn';
      lampGlowMat.emissiveIntensity = isNight ? 2.6 : isGolden ? 1.8 : 0.75;
      bridgeAccentMat.emissiveIntensity = isNight ? 1.8 : 0.85;
      indoorLightMat.emissiveIntensity = isNight ? 2.4 : 1.3;
      houseWindowMat.emissiveIntensity = isNight ? 1.55 : isGolden ? 0.75 : 0.25;
      facadeMats.forEach((m) => {
        m.emissiveIntensity = isNight ? 0.34 : 0.0;
        m.emissive.set(isNight ? '#ffdf9e' : '#000000');
      });
      vehicles.forEach((v) => {
        v.headlightMat.emissiveIntensity = isNight ? 2.8 : 0.95;
      });
    }
  };

  const dispose = () => {
    vehicles.forEach((v) => v.dispose());
    geos.forEach((g) => g.dispose());
    mats.forEach((m) => m.dispose());
    texList.forEach((t) => t.dispose());
  };

  return {
    group,
    vehicles,
    landmarks,
    sitSpots,
    extraSpots,
    colliders,
    getZoneLabel,
    update,
    dispose,
  };
}
