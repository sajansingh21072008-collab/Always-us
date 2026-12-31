import * as THREE from 'three';
import { VoxelTextureLibrary } from './textures';
import { ActivityType, RoofMode, TVChannel } from './types';
import { buildDressingAlmira, DressingAlmiraResult } from './wardrobe';

export interface ColliderBox {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  isDoor?: boolean;
}

export interface InteractablePoint {
  id: string;
  label: string;
  x: number;
  z: number;
  radius: number;
  action:
    | 'sofa'
    | 'tv'
    | 'bed'
    | 'dining'
    | 'jukebox'
    | 'door'
    | 'fireplace'
    | 'window_bench'
    | 'garden_bench'
    | 'campfire'
    | 'almira_boy'
    | 'almira_girl';
}

export interface SeatAnchor {
  x: number;
  y: number;
  z: number;
  rotY: number;
}

export interface HouseBuildResult {
  group: THREE.Group;
  colliders: ColliderBox[];
  interactables: InteractablePoint[];
  seats: Record<
    Exclude<
      ActivityType,
      | 'idle'
      | 'walk'
      | 'sit_floor'
      | 'cook_stove'
      | 'cook_watch'
      | 'sit_pond_table_l'
      | 'sit_pond_table_r'
      | 'lounger_l'
      | 'lounger_r'
      | 'swim_l'
      | 'swim_r'
      | 'drive_car'
      | 'ride_car'
      | 'ride_bike'
      | 'pillion_bike'
      | 'ride_cycle'
      | 'pillion_cycle'
      | 'bed_sit_edge'
      | 'bed_sit_lean'
      | 'bed_sit_cross'
      | 'bed_sit_kneel'
      | 'bed_both_hands'
      | 'bed_side_hug'
      | 'bed_talk'
    >,
    SeatAnchor
  >;
  almiras: { boy: DressingAlmiraResult; girl: DressingAlmiraResult };
  roofGroup: THREE.Group;
  update: (
    dt: number,
    elapsed: number,
    opts: {
      tvChannel: TVChannel;
      lightsOn: boolean;
      fireplaceOn: boolean;
      musicOn: boolean;
      doorOpen: boolean;
      roofMode: RoofMode;
      playerInside: boolean;
      timeNightFactor: number;
      isCooking: boolean;
      dinnerServed: boolean;
      activeDish?: {
        dishColor: string;
        sideColor: string;
        garnishColor: string;
        plateStyle: 'curry_naan' | 'rice_bowl' | 'dosa' | 'flatbread' | 'snack' | 'dessert' | 'drink';
      } | null;
      isSleeping: boolean;
      sleepEmote: 'none' | 'sleep_hug' | 'sleep_shoulder';
      openAlmira: 'boy' | 'girl' | null;
    }
  ) => void;
  dispose: () => void;
}

export function buildModernHome(textures: VoxelTextureLibrary): HouseBuildResult {
  const group = new THREE.Group();
  const colliders: ColliderBox[] = [];
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  // === MATERIALS ===
  const floorMat = trackMat(new THREE.MeshStandardMaterial({ map: textures.oakFloor, roughness: 0.78, metalness: 0.04 }));
  const porchMat = trackMat(new THREE.MeshStandardMaterial({ map: textures.darkWood, roughness: 0.82, metalness: 0.02 }));
  const wallMat = trackMat(new THREE.MeshStandardMaterial({ map: textures.quartzWall, roughness: 0.88, metalness: 0.0 }));
  const exteriorTrimMat = trackMat(new THREE.MeshStandardMaterial({ map: textures.exteriorWood, roughness: 0.84, metalness: 0.02 }));
  const darkWoodMat = trackMat(new THREE.MeshStandardMaterial({ map: textures.darkWood, roughness: 0.72, metalness: 0.04 }));
  const roofMat = trackMat(new THREE.MeshStandardMaterial({ map: textures.roofSlate, roughness: 0.75, metalness: 0.08 }));
  const slateFrameMat = trackMat(new THREE.MeshStandardMaterial({ color: '#2b313a', roughness: 0.45, metalness: 0.35 }));
  const brassMat = trackMat(new THREE.MeshStandardMaterial({ color: '#c8a35a', roughness: 0.25, metalness: 0.85 }));
  const glassMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#cfe8f4',
      roughness: 0.14,
      metalness: 0.1,
      transparent: true,
      opacity: 0.3,
      depthWrite: false,
    })
  );
  const brickMat = trackMat(new THREE.MeshStandardMaterial({ map: textures.brick, roughness: 0.92, metalness: 0.0 }));
  const sofaFabricMat = trackMat(new THREE.MeshStandardMaterial({ color: '#5c6e68', roughness: 0.94, metalness: 0.0 }));
  const cushionAccentMat = trackMat(new THREE.MeshStandardMaterial({ color: '#d48d6f', roughness: 0.92, metalness: 0.0 }));
  const creamFabricMat = trackMat(new THREE.MeshStandardMaterial({ color: '#eee8de', roughness: 0.92, metalness: 0.0 }));
  const quartzCounterMat = trackMat(new THREE.MeshStandardMaterial({ color: '#f3f1ec', roughness: 0.32, metalness: 0.05 }));
  const kitchenTileMat = trackMat(new THREE.MeshStandardMaterial({ map: textures.kitchenTile, roughness: 0.48, metalness: 0.04 }));
  const fridgeMat = trackMat(new THREE.MeshStandardMaterial({ color: '#d9dfe6', roughness: 0.3, metalness: 0.45 }));
  const stoveTopMat = trackMat(new THREE.MeshStandardMaterial({ color: '#1f2329', roughness: 0.3, metalness: 0.5 }));
  const burnerMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#3b1e16', emissive: '#ff5d22', emissiveIntensity: 0.9, roughness: 0.4 })
  );
  const duvetMat = trackMat(new THREE.MeshStandardMaterial({ map: textures.duvet, roughness: 0.92, metalness: 0.0 }));
  const bookshelfMat = trackMat(new THREE.MeshStandardMaterial({ map: textures.bookshelf, roughness: 0.85, metalness: 0.02 }));
  const plantLeafMat = trackMat(new THREE.MeshStandardMaterial({ color: '#467a44', roughness: 0.72, metalness: 0.0 }));
  const potMat = trackMat(new THREE.MeshStandardMaterial({ color: '#c47b59', roughness: 0.85, metalness: 0.0 }));

  const lampBulbMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#fff6de',
      emissive: '#ffd588',
      emissiveIntensity: 1.6,
      roughness: 0.25,
    })
  );
  const stripGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#ffdfaa',
      emissive: '#ffbc6b',
      emissiveIntensity: 1.2,
      roughness: 0.3,
    })
  );

  const addBox = (
    parent: THREE.Object3D,
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    mat: THREE.Material,
    opts?: { cast?: boolean; receive?: boolean; collide?: boolean; isDoor?: boolean }
  ): THREE.Mesh => {
    const m = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, h, d)), mat);
    m.position.set(x, y, z);
    m.castShadow = opts?.cast ?? true;
    m.receiveShadow = opts?.receive ?? true;
    parent.add(m);
    if (opts?.collide) {
      colliders.push({
        minX: x - w / 2,
        maxX: x + w / 2,
        minZ: z - d / 2,
        maxZ: z + d / 2,
        isDoor: opts.isDoor,
      });
    }
    return m;
  };

  // === FOUNDATION & FLOOR ===
  // Foundation stone base slightly below ground
  const foundationMat = trackMat(new THREE.MeshStandardMaterial({ map: textures.stonePath, roughness: 0.9 }));
  addBox(group, 19.4, 0.55, 15.4, 0, -0.32, 0, foundationMat, { cast: false, receive: true });
  // Main interior oak floor (top flush at y = 0.0)
  addBox(group, 18.6, 0.08, 14.6, 0, -0.04, 0, floorMat, { cast: false, receive: true });

  // Covered Front Porch deck (z = 7.3 to 9.5)
  addBox(group, 8.2, 0.14, 2.5, 0, -0.07, 8.55, porchMat, { cast: false, receive: true });
  // Porch step
  addBox(group, 3.8, 0.1, 0.7, 0, -0.14, 10.1, foundationMat, { cast: false, receive: true });

  // === EXTERIOR WALLS (height 4.2, center y = 2.1) ===
  const wallH = 4.2;
  const wallY = wallH / 2;

  // Back North Wall (z = -7.2) with subtle panoramic bedroom window
  addBox(group, 12.6, wallH, 0.42, -3.1, wallY, -7.2, wallMat, { collide: true });
  addBox(group, 3.2, wallH, 0.42, 7.8, wallY, -7.2, wallMat, { collide: true });
  // Window opening at x = 3.2 to 6.2
  addBox(group, 3.2, 1.15, 0.42, 4.7, 0.575, -7.2, wallMat);
  addBox(group, 3.2, 0.85, 0.42, 4.7, 3.775, -7.2, wallMat);
  addBox(group, 3.0, 2.2, 0.08, 4.7, 2.25, -7.2, glassMat, { cast: false, receive: false });
  addBox(group, 0.08, 2.2, 0.16, 4.7, 2.25, -7.2, slateFrameMat);

  // Exterior cedar accent cladding behind back wall
  addBox(group, 19.2, wallH, 0.1, 0, wallY, -7.45, exteriorTrimMat, { cast: true, receive: true });

  // West Wall (x = -9.2) — TV + Fireplace feature wall
  addBox(group, 0.42, wallH, 14.8, -9.2, wallY, 0, wallMat, { collide: true });
  // Accent wooden slat panel on interior West wall behind TV
  for (let i = 0; i < 8; i++) {
    addBox(group, 0.09, 3.3, 0.16, -8.94, 1.9, 0.6 + i * 0.42, exteriorTrimMat, { cast: false });
  }

  // East Wall (x = 9.2) — with big garden view window
  addBox(group, 0.42, wallH, 6.2, 9.2, wallY, -4.3, wallMat, { collide: true });
  addBox(group, 0.42, wallH, 4.4, 9.2, wallY, 5.2, wallMat, { collide: true });
  addBox(group, 0.42, 1.0, 4.2, 9.2, 0.5, 0.9, wallMat);
  addBox(group, 0.42, 0.8, 4.2, 9.2, 3.8, 0.9, wallMat);
  addBox(group, 0.08, 2.4, 4.2, 9.2, 2.2, 0.9, glassMat, { cast: false, receive: false });
  addBox(group, 0.16, 2.4, 0.09, 9.2, 2.2, 0.9, slateFrameMat);
  // Collide across window base
  colliders.push({ minX: 8.98, maxX: 9.42, minZ: -1.3, maxZ: 3.1 });

  // Front South Wall (z = 7.2) — low architectural windows + wide double doorway (x: -1.55 to 1.55)
  // Left wing
  addBox(group, 1.5, wallH, 0.42, -8.65, wallY, 7.2, wallMat, { collide: true });
  addBox(group, 4.6, 0.9, 0.42, -5.6, 0.45, 7.2, wallMat, { collide: true });
  addBox(group, 4.6, 0.72, 0.42, -5.6, 3.84, 7.2, wallMat);
  addBox(group, 4.6, 2.58, 0.08, -5.6, 2.19, 7.2, glassMat, { cast: false, receive: false });
  addBox(group, 0.1, 2.58, 0.18, -5.6, 2.19, 7.2, slateFrameMat);
  addBox(group, 1.75, wallH, 0.42, -2.42, wallY, 7.2, wallMat, { collide: true });

  // Right wing
  addBox(group, 1.75, wallH, 0.42, 2.42, wallY, 7.2, wallMat, { collide: true });
  addBox(group, 4.6, 0.9, 0.42, 5.6, 0.45, 7.2, wallMat, { collide: true });
  addBox(group, 4.6, 0.72, 0.42, 5.6, 3.84, 7.2, wallMat);
  addBox(group, 4.6, 2.58, 0.08, 5.6, 2.19, 7.2, glassMat, { cast: false, receive: false });
  addBox(group, 0.1, 2.58, 0.18, 5.6, 2.19, 7.2, slateFrameMat);
  addBox(group, 1.5, wallH, 0.42, 8.65, wallY, 7.2, wallMat, { collide: true });

  // Door frame lintel
  addBox(group, 3.4, 0.9, 0.46, 0, 3.75, 7.2, slateFrameMat);

  // Corner exterior timber pillars
  [
    [-9.25, -7.25],
    [9.25, -7.25],
    [-9.25, 7.25],
    [9.25, 7.25],
  ].forEach(([px, pz]) => {
    addBox(group, 0.56, wallH + 0.1, 0.56, px, wallY, pz, darkWoodMat);
  });

  // Porch pillars & glowing wall sconces
  addBox(group, 0.34, 3.8, 0.34, -3.7, 1.9, 9.45, darkWoodMat, { collide: true });
  addBox(group, 0.34, 3.8, 0.34, 3.7, 1.9, 9.45, darkWoodMat, { collide: true });
  [-2.0, 2.0].forEach((sx) => {
    addBox(group, 0.22, 0.36, 0.22, sx, 2.65, 7.55, slateFrameMat, { cast: false });
    addBox(group, 0.14, 0.22, 0.14, sx, 2.65, 7.58, lampBulbMat, { cast: false });
  });

  // === ANIMATED FRONT DOUBLE DOOR ===
  const doorLeftPivot = new THREE.Group();
  doorLeftPivot.position.set(-1.52, 0, 7.2);
  group.add(doorLeftPivot);
  const doorRightPivot = new THREE.Group();
  doorRightPivot.position.set(1.52, 0, 7.2);
  group.add(doorRightPivot);

  const buildDoorLeaf = (pivot: THREE.Group, dir: 1 | -1) => {
    const leaf = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.48, 3.25, 0.14)), darkWoodMat);
    leaf.position.set(dir * 0.74, 1.625, 0);
    pivot.add(leaf);
    // Frosted window pane inside door
    const pane = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.86, 1.5, 0.16)), glassMat);
    pane.position.set(dir * 0.74, 2.05, 0);
    pivot.add(pane);
    // Brass handle
    const handle = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 0.5, 0.28)), brassMat);
    handle.position.set(dir * 1.28, 1.38, 0.08);
    pivot.add(handle);
  };
  buildDoorLeaf(doorLeftPivot, 1);
  buildDoorLeaf(doorRightPivot, -1);

  const doorCollider: ColliderBox = { minX: -1.55, maxX: 1.55, minZ: 6.95, maxZ: 7.45, isDoor: true };
  colliders.push(doorCollider);

  // === INTERIOR HALF-WALL DIVIDER (separating bedroom subtly) ===
  addBox(group, 0.28, 2.6, 3.8, 1.0, 1.3, -5.1, wallMat, { collide: true });
  addBox(group, 0.36, 0.12, 3.9, 1.0, 2.64, -5.1, darkWoodMat);
  // Decorative wood slats continuing the divider partially
  for (let i = 0; i < 4; i++) {
    addBox(group, 0.12, 3.8, 0.16, 1.0, 1.9, -2.85 + i * 0.38, darkWoodMat);
  }

  // === ZONE 1: LIVING LOUNGE ===
  // Area rug (offset y = 0.03 above floor to avoid Z-fighting)
  const livingRugMat = trackMat(new THREE.MeshStandardMaterial({ map: textures.rugLiving, roughness: 0.96, metalness: 0.0 }));
  addBox(group, 6.4, 0.04, 6.2, -5.5, 0.025, 2.2, livingRugMat, { cast: false, receive: true });

  // Media console under TV
  addBox(group, 0.92, 0.65, 3.9, -8.42, 0.325, 2.2, darkWoodMat, { collide: true });
  // Soundbar
  addBox(group, 0.24, 0.12, 2.2, -8.25, 0.72, 2.2, slateFrameMat);
  // Smart TV Frame + Live Procedural CanvasTexture Screen
  addBox(group, 0.14, 2.02, 3.45, -8.78, 2.08, 2.2, slateFrameMat);
  const tvScreenMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.tvTexture,
      emissiveMap: textures.tvTexture,
      emissive: new THREE.Color('#ffffff'),
      emissiveIntensity: 0.95,
      roughness: 0.18,
      metalness: 0.1,
    })
  );
  const tvScreen = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(3.22, 1.8)), tvScreenMat);
  tvScreen.position.set(-8.69, 2.08, 2.2);
  tvScreen.rotation.y = Math.PI / 2;
  group.add(tvScreen);

  // Cozy Brick Fireplace (North of TV along West Wall)
  addBox(group, 1.25, 3.9, 2.2, -8.35, 1.95, -0.75, brickMat, { collide: true });
  addBox(group, 1.4, 0.16, 2.5, -8.3, 1.55, -0.75, darkWoodMat); // Mantel
  // Dark firebox cavity
  const fireboxMat = trackMat(new THREE.MeshStandardMaterial({ color: '#1b1615', roughness: 0.95 }));
  addBox(group, 0.45, 1.05, 1.25, -7.75, 0.65, -0.75, fireboxMat, { cast: false });
  // Logs
  addBox(group, 0.25, 0.18, 0.85, -7.78, 0.22, -0.75, darkWoodMat, { cast: false });
  // Animated voxel flames
  const flameGroup = new THREE.Group();
  flameGroup.position.set(-7.78, 0.42, -0.75);
  group.add(flameGroup);
  const flameOuterMat = trackMat(new THREE.MeshStandardMaterial({ color: '#ff6a1f', emissive: '#ff4800', emissiveIntensity: 2.2, roughness: 0.4 }));
  const flameInnerMat = trackMat(new THREE.MeshStandardMaterial({ color: '#ffdf6b', emissive: '#ffb82e', emissiveIntensity: 2.6, roughness: 0.3 }));
  const flameMeshes: THREE.Mesh[] = [];
  [-0.28, 0, 0.28].forEach((fz, i) => {
    const f1 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 0.42, 0.2)), flameOuterMat);
    f1.position.set(0, 0.14, fz);
    flameGroup.add(f1);
    const f2 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.12, 0.28, 0.13)), flameInnerMat);
    f2.position.set(0.05, 0.12, fz);
    flameGroup.add(f2);
    flameMeshes.push(f1, f2);
    void i;
  });

  // Plush Double Sofa (facing -X directly toward TV)
  const sofaX = -3.75;
  const sofaZ = 2.2;
  addBox(group, 1.28, 0.38, 3.6, sofaX, 0.26, sofaZ, sofaFabricMat, { collide: true }); // Base seat
  addBox(group, 0.32, 0.85, 3.6, sofaX + 0.52, 0.58, sofaZ, sofaFabricMat); // Backrest
  addBox(group, 1.28, 0.58, 0.28, sofaX, 0.44, sofaZ - 1.72, sofaFabricMat); // Arm N
  addBox(group, 1.28, 0.58, 0.28, sofaX, 0.44, sofaZ + 1.72, sofaFabricMat); // Arm S
  // Throw pillows
  addBox(group, 0.22, 0.4, 0.45, sofaX + 0.24, 0.65, sofaZ - 1.32, cushionAccentMat, { cast: false });
  addBox(group, 0.22, 0.4, 0.45, sofaX + 0.24, 0.65, sofaZ + 1.32, creamFabricMat, { cast: false });
  addBox(group, 0.2, 0.34, 0.38, sofaX + 0.24, 0.62, sofaZ + 0.0, cushionAccentMat, { cast: false });
  // Short sofa wooden legs
  [
    [-0.5, -1.6],
    [-0.5, 1.6],
    [0.5, -1.6],
    [0.5, 1.6],
  ].forEach(([lx, lz]) => {
    addBox(group, 0.14, 0.12, 0.14, sofaX + lx, 0.06, sofaZ + lz, darkWoodMat, { cast: false });
  });

  // Oak Coffee Table with mugs & open book
  addBox(group, 1.15, 0.1, 2.25, -5.85, 0.46, 2.2, darkWoodMat, { collide: true });
  [
    [-0.44, -0.95],
    [-0.44, 0.95],
    [0.44, -0.95],
    [0.44, 0.95],
  ].forEach(([lx, lz]) => {
    addBox(group, 0.1, 0.42, 0.1, -5.85 + lx, 0.21, 2.2 + lz, slateFrameMat, { cast: false });
  });
  // Two mugs on coffee table
  const mug1 = trackMat(new THREE.MeshStandardMaterial({ color: '#c86a76', roughness: 0.3 }));
  const mug2 = trackMat(new THREE.MeshStandardMaterial({ color: '#4c7999', roughness: 0.3 }));
  addBox(group, 0.16, 0.18, 0.16, -5.78, 0.6, 1.65, mug1, { cast: false });
  addBox(group, 0.16, 0.18, 0.16, -5.92, 0.6, 2.68, mug2, { cast: false });
  addBox(group, 0.42, 0.05, 0.56, -5.82, 0.54, 2.15, creamFabricMat, { cast: false });

  // Standing Warm Floor Lamp
  addBox(group, 0.48, 0.06, 0.48, -3.1, 0.03, 5.2, slateFrameMat, { cast: false });
  addBox(group, 0.08, 2.15, 0.08, -3.1, 1.1, 5.2, slateFrameMat, { cast: false });
  addBox(group, 0.54, 0.48, 0.54, -3.1, 2.25, 5.2, lampBulbMat, { cast: false });

  // === ZONE 2: KITCHEN & DINING NOOK ===
  // Tile backsplash
  addBox(group, 6.2, 1.9, 0.1, -5.7, 1.85, -6.92, kitchenTileMat, { cast: false });
  // Base kitchen cabinets + quartz countertop
  addBox(group, 6.0, 0.92, 1.05, -5.8, 0.46, -6.42, darkWoodMat, { collide: true });
  addBox(group, 6.1, 0.1, 1.15, -5.8, 0.97, -6.42, quartzCounterMat);
  // Sink basin & brass faucet
  addBox(group, 1.0, 0.05, 0.65, -7.2, 1.01, -6.42, slateFrameMat, { cast: false });
  addBox(group, 0.08, 0.36, 0.08, -7.2, 1.18, -6.78, brassMat);
  addBox(group, 0.08, 0.08, 0.34, -7.2, 1.34, -6.62, brassMat);
  // Stove + glowing burners + pot
  addBox(group, 1.1, 0.06, 0.85, -4.6, 1.03, -6.42, stoveTopMat, { cast: false });
  addBox(group, 0.3, 0.04, 0.3, -4.85, 1.06, -6.58, burnerMat, { cast: false });
  addBox(group, 0.3, 0.04, 0.3, -4.35, 1.06, -6.28, burnerMat, { cast: false });
  addBox(group, 0.42, 0.34, 0.42, -4.85, 1.24, -6.58, slateFrameMat, { cast: false });
  // Sizzling frying pan (shown during cooking)
  const panGroup = new THREE.Group();
  panGroup.position.set(-4.35, 1.12, -6.28);
  const panBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.42, 0.08, 0.42)), slateFrameMat);
  const panHandle = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 0.06, 0.34)), darkWoodMat);
  panHandle.position.set(0, 0.02, 0.34);
  const foodMat = trackMat(new THREE.MeshStandardMaterial({ color: '#e69d45', roughness: 0.55 }));
  const panFood = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.3, 0.08, 0.3)), foodMat);
  panFood.position.y = 0.04;
  panGroup.add(panBody, panHandle, panFood);
  panGroup.visible = false;
  group.add(panGroup);
  // Pooled steam wisps above stove & dining table
  const steamMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#f7f5f0', transparent: true, opacity: 0.65, roughness: 1.0 })
  );
  const steamGeo = trackGeo(new THREE.BoxGeometry(0.11, 0.11, 0.11));
  const stoveSteam: THREE.Mesh[] = [];
  for (let i = 0; i < 4; i++) {
    const sm = new THREE.Mesh(steamGeo, steamMat);
    sm.visible = false;
    group.add(sm);
    stoveSteam.push(sm);
  }
  // Upper cabinets
  addBox(group, 5.8, 0.86, 0.56, -5.8, 2.95, -6.68, darkWoodMat);
  // Double-door Fridge
  addBox(group, 1.28, 2.38, 1.12, -1.65, 1.19, -6.36, fridgeMat, { collide: true });
  addBox(group, 0.06, 0.58, 0.1, -1.78, 1.45, -5.76, slateFrameMat, { cast: false });
  addBox(group, 0.06, 0.58, 0.1, -1.52, 1.45, -5.76, slateFrameMat, { cast: false });

  // Dining Table for Two + 2 Cushioned Chairs (height raised slightly so thighs clear tabletop cleanly)
  const dtx = -5.1;
  const dtz = -3.7;
  addBox(group, 1.55, 0.1, 1.65, dtx, 0.86, dtz, darkWoodMat, { collide: true });
  addBox(group, 0.24, 0.82, 0.24, dtx, 0.41, dtz, slateFrameMat);
  // Plates + candle centerpiece
  addBox(group, 0.36, 0.04, 0.36, dtx - 0.44, 0.93, dtz, creamFabricMat, { cast: false });
  addBox(group, 0.36, 0.04, 0.36, dtx + 0.44, 0.93, dtz, creamFabricMat, { cast: false });
  addBox(group, 0.14, 0.24, 0.14, dtx, 1.03, dtz, lampBulbMat, { cast: false });
  // Served dynamic 3D vegetarian meals on dining table (updates live for all 24 veg dishes!)
  const servedMealsGroup = new THREE.Group();
  const dishMainMat = trackMat(new THREE.MeshStandardMaterial({ color: '#d96926', roughness: 0.48 }));
  const dishSideMat = trackMat(new THREE.MeshStandardMaterial({ color: '#f4dfb8', roughness: 0.62 }));
  const dishGarnishMat = trackMat(new THREE.MeshStandardMaterial({ color: '#5c944c', roughness: 0.72 }));
  const bowlCeramicMat = trackMat(new THREE.MeshStandardMaterial({ color: '#f7f3ed', roughness: 0.35 }));
  const glassDrinkMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#eef7fc', transparent: true, opacity: 0.55, roughness: 0.1 })
  );

  interface PlatedRig {
    curryGroup: THREE.Group;
    riceGroup: THREE.Group;
    dosaGroup: THREE.Group;
    flatbreadGroup: THREE.Group;
    snackGroup: THREE.Group;
    dessertGroup: THREE.Group;
    drinkGroup: THREE.Group;
  }
  const plateRigs: PlatedRig[] = [];
  [-0.44, 0.44].forEach((ox) => {
    const px = dtx + ox;
    const pz = dtz;

    // 1. Curry + Naan Thali
    const curryGroup = new THREE.Group();
    const cBowl = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.115, 0.085, 0.095, 14)), bowlCeramicMat);
    cBowl.position.set(px, 0.99, pz - 0.05);
    const cFill = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.095, 0.095, 0.03, 12)), dishMainMat);
    cFill.position.set(px, 1.03, pz - 0.05);
    const cGarn = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.06, 0.018, 0.06)), dishGarnishMat);
    cGarn.position.set(px, 1.05, pz - 0.05);
    const naan = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.11, 0.11, 0.025, 10)), dishSideMat);
    naan.scale.set(1.25, 1, 0.85);
    naan.position.set(px, 0.965, pz + 0.11);
    curryGroup.add(cBowl, cFill, cGarn, naan);

    // 2. Rice Bowl / Biryani / Noodles
    const riceGroup = new THREE.Group();
    const rBowl = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.15, 0.1, 0.11, 14)), bowlCeramicMat);
    rBowl.position.set(px, 0.995, pz);
    const rMound = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.125, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55)), dishMainMat);
    rMound.position.set(px, 1.015, pz);
    const rTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.075, 0.03, 0.075)), dishGarnishMat);
    rTop.position.set(px, 1.135, pz);
    const rSide = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.055, 0.045, 0.065, 10)), dishSideMat);
    rSide.position.set(px + (ox < 0 ? -0.14 : 0.14), 0.985, pz + 0.12);
    riceGroup.add(rBowl, rMound, rTop, rSide);

    // 3. Masala Dosa
    const dosaGroup = new THREE.Group();
    const dRoll = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.048, 0.052, 0.34, 10)), dishMainMat);
    dRoll.rotation.z = Math.PI / 2;
    dRoll.rotation.y = 0.25;
    dRoll.position.set(px, 0.99, pz);
    const sambar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.06, 0.048, 0.065, 10)), dishGarnishMat);
    sambar.position.set(px - 0.08, 0.98, pz + 0.11);
    const chutney = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.055, 0.045, 0.058, 10)), dishSideMat);
    chutney.position.set(px + 0.08, 0.975, pz + 0.11);
    dosaGroup.add(dRoll, sambar, chutney);

    // 4. Flatbread / Naan / Pizza / Chole Bhature
    const flatbreadGroup = new THREE.Group();
    const disc = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.16, 0.16, 0.032, 16)), dishMainMat);
    disc.position.set(px, 0.968, pz);
    const sauce = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.135, 0.135, 0.018, 14)), dishSideMat);
    sauce.position.set(px, 0.988, pz);
    const herb1 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.045, 0.02, 0.045)), dishGarnishMat);
    herb1.position.set(px - 0.045, 1.005, pz + 0.03);
    const herb2 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.04, 0.02, 0.04)), dishGarnishMat);
    herb2.position.set(px + 0.05, 1.005, pz - 0.04);
    flatbreadGroup.add(disc, sauce, herb1, herb2);

    // 5. Snack (Idli / Vada / Momos)
    const snackGroup = new THREE.Group();
    [-0.07, 0.07].forEach((sx, si) => {
      const puff = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.068, 10, 8)), dishMainMat);
      puff.scale.set(1, 0.65, 1);
      puff.position.set(px + sx, 0.985, pz + (si === 0 ? -0.04 : 0.05));
      snackGroup.add(puff);
    });
    const dip = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.055, 0.045, 0.06, 10)), dishSideMat);
    dip.position.set(px, 0.978, pz - 0.12);
    const dipGarn = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.035, 0.02, 0.035)), dishGarnishMat);
    dipGarn.position.set(px, 1.01, pz - 0.12);
    snackGroup.add(dip, dipGarn);

    // 6. Dessert (Gulab Jamun)
    const dessertGroup = new THREE.Group();
    const dBowl = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.125, 0.09, 0.085, 14)), bowlCeramicMat);
    dBowl.position.set(px, 0.985, pz);
    const syrup = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.105, 0.105, 0.02, 12)), dishSideMat);
    syrup.position.set(px, 1.015, pz);
    [-0.045, 0.045].forEach((gx, gi) => {
      const ball = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.044, 10, 8)), dishMainMat);
      ball.position.set(px + gx, 1.032, pz + (gi === 0 ? -0.02 : 0.02));
      dessertGroup.add(ball);
    });
    const pista = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.032, 0.018, 0.032)), dishGarnishMat);
    pista.position.set(px, 1.07, pz);
    dessertGroup.add(dBowl, syrup, pista);

    // 7. Drink (Mango Lassi)
    const drinkGroup = new THREE.Group();
    const cup = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.072, 0.056, 0.24, 12)), glassDrinkMat);
    cup.position.set(px, 1.06, pz);
    const liquid = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.062, 0.049, 0.19, 12)), dishMainMat);
    liquid.position.set(px, 1.045, pz);
    const foam = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.064, 0.062, 0.032, 12)), dishSideMat);
    foam.position.set(px, 1.155, pz);
    const garnish = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.038, 0.02, 0.038)), dishGarnishMat);
    garnish.position.set(px, 1.178, pz);
    const straw = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.008, 0.008, 0.26, 6)), bowlCeramicMat);
    straw.rotation.z = 0.22;
    straw.position.set(px + 0.03, 1.18, pz);
    drinkGroup.add(cup, liquid, foam, garnish, straw);

    servedMealsGroup.add(curryGroup, riceGroup, dosaGroup, flatbreadGroup, snackGroup, dessertGroup, drinkGroup);
    plateRigs.push({ curryGroup, riceGroup, dosaGroup, flatbreadGroup, snackGroup, dessertGroup, drinkGroup });
  });
  servedMealsGroup.visible = false;
  group.add(servedMealsGroup);

  // Subtle dining meal steam puffs (visible when hot food is served!)
  const mealSteamMat = trackMat(new THREE.MeshBasicMaterial({ color: '#f7f4ee', transparent: true, opacity: 0.48 }));
  const mealSteamGeo = trackGeo(new THREE.BoxGeometry(0.08, 0.08, 0.08));
  const mealSteam: THREE.Mesh[] = [];
  for (let i = 0; i < 4; i++) {
    const ms = new THREE.Mesh(mealSteamGeo, mealSteamMat);
    ms.visible = false;
    group.add(ms);
    mealSteam.push(ms);
  }

  const buildDiningChair = (cx: number, cz: number, backSide: -1 | 1) => {
    addBox(group, 0.62, 0.08, 0.62, cx, 0.42, cz, darkWoodMat);
    addBox(group, 0.56, 0.06, 0.56, cx, 0.47, cz, creamFabricMat); // soft cushion (top = 0.50)
    addBox(group, 0.1, 0.68, 0.62, cx + backSide * 0.27, 0.82, cz, darkWoodMat);
    [
      [-0.24, -0.24],
      [-0.24, 0.24],
      [0.24, -0.24],
      [0.24, 0.24],
    ].forEach(([lx, lz]) => {
      addBox(group, 0.08, 0.39, 0.08, cx + lx, 0.195, cz + lz, slateFrameMat);
    });
  };
  buildDiningChair(dtx - 1.12, dtz, -1);
  buildDiningChair(dtx + 1.12, dtz, 1);

  // Hanging warm pendant lights above dining table
  [-5.1, 5.2].forEach((px, idx) => {
    const pz = idx === 0 ? -3.7 : -4.2;
    addBox(group, 0.05, 1.0, 0.05, px, 3.65, pz, slateFrameMat, { cast: false });
    addBox(group, 0.46, 0.24, 0.46, px, 3.08, pz, lampBulbMat, { cast: false });
  });

  // === ZONE 3: MASTER BEDROOM ===
  // Bedroom rug
  const bedRugMat = trackMat(new THREE.MeshStandardMaterial({ map: textures.rugBedroom, roughness: 0.96, metalness: 0.0 }));
  addBox(group, 5.8, 0.04, 4.8, 5.2, 0.025, -4.1, bedRugMat, { cast: false, receive: true });

  // Double Platform Bed
  const bx = 5.2;
  const bz = -4.8;
  // Headboard
  addBox(group, 3.5, 1.58, 0.26, bx, 0.79, bz - 1.85, darkWoodMat);
  // Oak frame platform
  addBox(group, 3.45, 0.34, 3.55, bx, 0.22, bz, darkWoodMat, { collide: true });
  // Under-bed warm ambient LED strip
  addBox(group, 3.25, 0.06, 3.35, bx, 0.06, bz, stripGlowMat, { cast: false });
  // Mattress + Duvet
  addBox(group, 3.2, 0.36, 3.3, bx, 0.56, bz, duvetMat);
  // Two plush pillows sized softly so heads rest naturally without sinking or clipping headboard
  addBox(group, 1.18, 0.14, 0.62, bx - 0.72, 0.8, bz - 1.32, creamFabricMat);
  addBox(group, 1.18, 0.14, 0.62, bx + 0.72, 0.8, bz - 1.32, creamFabricMat);
  // Throw blanket strip at foot of bed (retracts visually while tucked under duvet)
  const footThrow = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.24, 0.08, 0.78)), cushionAccentMat);
  footThrow.position.set(bx, 0.75, bz + 1.18);
  group.add(footThrow);
  // Tucked plush blanket drawn up over legs & waist when sleeping flat together
  const tuckedDuvet = new THREE.Group();
  const tdBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.18, 0.24, 1.98)), cushionAccentMat);
  tdBody.position.set(bx, 0.87, bz + 0.56);
  tdBody.receiveShadow = true;
  const tdCuff = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.2, 0.26, 0.24)), creamFabricMat);
  tdCuff.position.set(bx, 0.88, bz - 0.44);
  tdCuff.receiveShadow = true;
  tuckedDuvet.add(tdBody, tdCuff);
  tuckedDuvet.visible = false;
  group.add(tuckedDuvet);

  // Two Nightstands with glowing bedside lamps
  [bx - 2.32, bx + 2.32].forEach((nx) => {
    addBox(group, 0.88, 0.66, 0.82, nx, 0.33, bz - 1.35, darkWoodMat, { collide: true });
    addBox(group, 0.14, 0.26, 0.14, nx, 0.78, bz - 1.35, brassMat);
    addBox(group, 0.38, 0.34, 0.38, nx, 1.06, bz - 1.35, lampBulbMat, { cast: false });
  });

  // === TWIN LUXURY 3D DRESSING ALMIRAS (HIS & HERS) ===
  // His Almira along East bedroom wall facing West (-X)
  const boyAlmira = buildDressingAlmira('boy', 8.48, -2.55, -Math.PI / 2);
  group.add(boyAlmira.group);
  colliders.push({ minX: 7.98, maxX: 8.95, minZ: -3.65, maxZ: -1.45 });

  // Hers Almira along bedroom divider wall facing East (+X)
  const girlAlmira = buildDressingAlmira('girl', 1.62, -5.05, Math.PI / 2);
  group.add(girlAlmira.group);
  colliders.push({ minX: 1.15, maxX: 2.1, minZ: -6.16, maxZ: -3.94 });

  // === ZONE 4: MUSIC, STUDY & WINDOW LOUNGE ===
  // Bookshelf Wall
  addBox(group, 0.68, 2.65, 2.55, 8.56, 1.325, 2.95, bookshelfMat, { collide: true });

  // Retro Voxel Jukebox / Record Player with spinning vinyl
  const jx = 7.95;
  const jz = 5.45;
  addBox(group, 0.96, 1.02, 1.02, jx, 0.51, jz, darkWoodMat, { collide: true });
  addBox(group, 0.74, 0.42, 0.08, jx - 0.48, 0.48, jz, slateFrameMat); // Speaker grille
  const vinylGroup = new THREE.Group();
  vinylGroup.position.set(jx, 1.06, jz);
  group.add(vinylGroup);
  const vinylDisc = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.32, 0.32, 0.04, 24)),
    trackMat(new THREE.MeshStandardMaterial({ color: '#181a1f', roughness: 0.25, metalness: 0.6 }))
  );
  vinylGroup.add(vinylDisc);
  const vinylLabel = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.11, 0.11, 0.046, 16)),
    trackMat(new THREE.MeshStandardMaterial({ color: '#e07d65', roughness: 0.6 }))
  );
  vinylGroup.add(vinylLabel);

  // Two Cozy Lounge Armchairs beside the Window + Round Side Table & Warm Mug
  const buildWindowChair = (cx: number, cz: number, yaw: number, pillowMat: THREE.Material) => {
    const ch = new THREE.Group();
    ch.position.set(cx, 0, cz);
    ch.rotation.y = yaw;
    const seat = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.84, 0.14, 0.78)), creamFabricMat);
    seat.position.y = 0.42;
    seat.castShadow = true;
    seat.receiveShadow = true;
    ch.add(seat);
    const base = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.82, 0.1, 0.76)), darkWoodMat);
    base.position.y = 0.31;
    ch.add(base);
    // Low modern backrest on the north (-Z) side facing out the window (+Z)
    const back = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.84, 0.56, 0.16)), creamFabricMat);
    back.position.set(0, 0.68, -0.34);
    back.castShadow = true;
    ch.add(back);
    // Slim oak armrests
    [-0.4, 0.4].forEach((ax) => {
      const arm = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.1, 0.22, 0.68)), darkWoodMat);
      arm.position.set(ax, 0.58, -0.02);
      arm.castShadow = true;
      ch.add(arm);
    });
    // Accent lumbar pillow
    const pil = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.46, 0.28, 0.14)), pillowMat);
    pil.position.set(0, 0.63, -0.2);
    ch.add(pil);
    // 4 tapered wooden legs
    [
      [-0.34, -0.3],
      [-0.34, 0.3],
      [0.34, -0.3],
      [0.34, 0.3],
    ].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 0.3, 0.08)), slateFrameMat);
      leg.position.set(lx, 0.15, lz);
      ch.add(leg);
    });
    group.add(ch);
    colliders.push({ minX: cx - 0.48, maxX: cx + 0.48, minZ: cz - 0.45, maxZ: cz + 0.45 });
  };
  buildWindowChair(4.02, 5.96, 0.2, cushionAccentMat);
  buildWindowChair(5.78, 5.96, -0.2, sofaFabricMat);

  // Cute round side table between the two window chairs with glowing mini candle
  const sideTop = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.32, 0.32, 0.06, 16)), darkWoodMat);
  sideTop.position.set(4.9, 0.52, 6.08);
  sideTop.castShadow = true;
  const sidePost = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.06, 0.08, 0.48, 12)), slateFrameMat);
  sidePost.position.set(4.9, 0.26, 6.08);
  const sideBase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.22, 0.24, 0.05, 16)), slateFrameMat);
  sideBase.position.set(4.9, 0.025, 6.08);
  const sideCandle = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.11, 0.16, 0.11)), lampBulbMat);
  sideCandle.position.set(4.9, 0.63, 6.08);
  group.add(sideTop, sidePost, sideBase, sideCandle);
  colliders.push({ minX: 4.58, maxX: 5.22, minZ: 5.76, maxZ: 6.4 });

  // === WALL PAINTINGS ===
  const addPainting = (tex: THREE.Texture, w: number, h: number, x: number, y: number, z: number, rotY: number) => {
    const frame = new THREE.Group();
    frame.position.set(x, y, z);
    frame.rotation.y = rotY;
    const back = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w + 0.16, h + 0.16, 0.08)), darkWoodMat);
    frame.add(back);
    const art = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(w, h)),
      trackMat(new THREE.MeshStandardMaterial({ map: tex, roughness: 0.75 }))
    );
    art.position.z = 0.048;
    frame.add(art);
    group.add(frame);
  };
  addPainting(textures.paintingMountain, 2.2, 1.5, 5.2, 2.5, -6.94, 0);
  addPainting(textures.paintingBlossom, 1.1, 1.5, -1.65, 2.45, -6.94, 0);
  addPainting(textures.paintingAbstract, 1.3, 1.3, -8.94, 2.25, -4.0, Math.PI / 2);

  // === POTTED PLANTS ===
  const buildPlant = (px: number, pz: number, scale = 1) => {
    const p = new THREE.Group();
    p.position.set(px, 0, pz);
    p.scale.setScalar(scale);
    const pot = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.62, 0.62, 0.62)), potMat);
    pot.position.y = 0.31;
    pot.castShadow = true;
    p.add(pot);
    const stem = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 0.7, 0.14)), darkWoodMat);
    stem.position.y = 0.9;
    p.add(stem);
    const l1 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.74, 0.56, 0.74)), plantLeafMat);
    l1.position.y = 1.32;
    l1.castShadow = true;
    p.add(l1);
    const l2 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.46, 0.42, 0.46)), plantLeafMat);
    l2.position.set(0.18, 1.72, -0.1);
    l2.castShadow = true;
    p.add(l2);
    group.add(p);
  };
  buildPlant(-8.2, 5.8, 1.08);
  buildPlant(1.72, -1.75, 0.9);
  buildPlant(2.75, 8.6, 0.85);
  buildPlant(-2.75, 8.6, 0.85);

  // === INDOOR WARM LIGHTING RIG (2 efficient PointLights covering whole house) ===
  const livingLight = new THREE.PointLight('#ffdfb0', 5.8, 22, 1.35);
  livingLight.position.set(-4.6, 3.6, 0.5);
  group.add(livingLight);

  const bedroomLight = new THREE.PointLight('#ffd9b8', 5.0, 20, 1.35);
  bedroomLight.position.set(5.2, 3.5, -1.2);
  group.add(bedroomLight);

  // === RETRACTABLE ARCHITECTURAL ROOF GROUP ===
  const roofGroup = new THREE.Group();
  group.add(roofGroup);
  // Overhanging slate flat-modern double-tiered voxel roof
  addBox(roofGroup, 20.6, 0.42, 16.4, 0, 4.45, 0, roofMat, { cast: true, receive: true });
  addBox(roofGroup, 19.2, 0.36, 15.0, 0, 4.82, 0, darkWoodMat, { cast: true, receive: true });
  // Skylight glass atrium inset
  addBox(roofGroup, 7.6, 0.14, 5.2, -4.2, 5.02, 1.6, glassMat, { cast: false, receive: false });
  // Porch canopy roof
  addBox(roofGroup, 8.4, 0.32, 3.2, 0, 3.92, 8.75, roofMat, { cast: true, receive: true });
  // Brick chimney extending above roof
  addBox(roofGroup, 1.35, 1.7, 1.35, -8.35, 5.6, -0.75, brickMat, { cast: true, receive: true });

  // Modern ceiling fan mounted inside roof above living lounge (retracts cleanly with roof)
  const fanMount = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 0.42, 0.14)), slateFrameMat);
  fanMount.position.set(-4.6, 4.02, 2.2);
  roofGroup.add(fanMount);
  const ceilingFanPivot = new THREE.Group();
  ceilingFanPivot.position.set(-4.6, 3.82, 2.2);
  const fanHub = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.24, 0.24, 0.1, 12)), brassMat);
  ceilingFanPivot.add(fanHub);
  for (let i = 0; i < 2; i++) {
    const blade = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.8, 0.04, 0.26)), darkWoodMat);
    blade.rotation.y = (i * Math.PI) / 2;
    ceilingFanPivot.add(blade);
  }
  roofGroup.add(ceilingFanPivot);

  // === INTERACTABLES & SEATS ===
  const interactables: InteractablePoint[] = [
    { id: 'sofa', label: 'Sit Together on Sofa', x: -3.75, z: 2.2, radius: 3.1, action: 'sofa' },
    { id: 'tv', label: 'Change TV Channel', x: -7.5, z: 2.2, radius: 3.2, action: 'tv' },
    { id: 'fireplace', label: 'Toggle Fireplace', x: -7.0, z: -0.75, radius: 2.4, action: 'fireplace' },
    { id: 'bed', label: 'Sit on Bed', x: 5.2, z: -3.9, radius: 4.4, action: 'bed' },
    { id: 'dining', label: 'Sit at Dining Table', x: -5.1, z: -3.7, radius: 2.8, action: 'dining' },
    { id: 'jukebox', label: 'Toggle Jukebox Music', x: 7.4, z: 5.4, radius: 2.6, action: 'jukebox' },
    { id: 'door', label: 'Toggle Front Door', x: 0, z: 7.2, radius: 2.8, action: 'door' },
    { id: 'window_bench', label: 'Sit by Window', x: 4.9, z: 6.0, radius: 2.5, action: 'window_bench' },
    { id: 'campfire', label: 'Warm by Campfire', x: -6.8, z: 15.2, radius: 3.0, action: 'campfire' },
    { id: 'almira_boy', label: 'His Dressing Almira', x: 7.1, z: -2.55, radius: 2.45, action: 'almira_boy' },
    { id: 'almira_girl', label: 'Hers Dressing Almira', x: 2.95, z: -5.05, radius: 2.45, action: 'almira_girl' },
  ];

  const seats: HouseBuildResult['seats'] = {
    sit_sofa_l: { x: sofaX - 0.16, y: 0.45, z: sofaZ - 0.72, rotY: -Math.PI / 2 },
    sit_sofa_r: { x: sofaX - 0.16, y: 0.45, z: sofaZ + 0.72, rotY: -Math.PI / 2 },
    watch_tv: { x: sofaX - 0.16, y: 0.45, z: sofaZ - 0.72, rotY: -Math.PI / 2 },
    sleep_l: { x: bx - 0.72, y: 0.74, z: bz + 0.42, rotY: 0 },
    sleep_r: { x: bx + 0.72, y: 0.74, z: bz + 0.42, rotY: 0 },
    sit_dining_l: { x: dtx - 1.07, y: 0.5, z: dtz, rotY: Math.PI / 2 },
    sit_dining_r: { x: dtx + 1.07, y: 0.5, z: dtz, rotY: -Math.PI / 2 },
    sit_bench_window: { x: 4.02, y: 0.49, z: 5.96, rotY: 0.2 },
    sit_bench_garden: { x: 6.6, y: 0.48, z: 14.6, rotY: -Math.PI * 0.25 },
    sit_stump_l: { x: -8.35, y: 0.44, z: 15.4, rotY: Math.PI * 0.46 },
    sit_stump_r: { x: -5.3, y: 0.44, z: 15.6, rotY: -Math.PI * 0.46 },
  };

  const wallClockGroup = new THREE.Group();
  wallClockGroup.position.set(-2.35, 3.0, -6.92);
  const clockRim = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.46, 0.46, 0.08, 16)), darkWoodMat);
  clockRim.rotation.x = Math.PI / 2;
  wallClockGroup.add(clockRim);
  const clockFace = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.38, 0.38, 0.095, 16)), creamFabricMat);
  clockFace.rotation.x = Math.PI / 2;
  wallClockGroup.add(clockFace);
  const clockHourPivot = new THREE.Group();
  clockHourPivot.position.z = 0.056;
  const hourHand = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.05, 0.2, 0.02)), slateFrameMat);
  hourHand.position.y = 0.08;
  clockHourPivot.add(hourHand);
  wallClockGroup.add(clockHourPivot);
  const clockMinPivot = new THREE.Group();
  clockMinPivot.position.z = 0.062;
  const minHand = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.032, 0.28, 0.02)), cushionAccentMat);
  minHand.position.y = 0.11;
  clockMinPivot.add(minHand);
  wallClockGroup.add(clockMinPivot);
  group.add(wallClockGroup);

  // Soft sheer window curtains framing front living & bedroom windows
  const curtainMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#f0e9df', roughness: 0.94, transparent: true, opacity: 0.88 })
  );
  [
    [-7.65, 6.88],
    [-3.55, 6.88],
    [3.55, 6.88],
    [7.65, 6.88],
  ].forEach(([cx, cz]) => {
    addBox(group, 0.46, 2.75, 0.16, cx, 2.15, cz, curtainMat, { cast: false });
  });

  // === CLEAN, CUTE HOME FINISHING DETAILS ===
  // Crisp white baseboards along living & bedroom back/side walls
  const baseboardMat = trackMat(new THREE.MeshStandardMaterial({ color: '#faf6f0', roughness: 0.72 }));
  addBox(group, 17.6, 0.18, 0.08, 0, 0.09, -6.92, baseboardMat, { cast: false });
  addBox(group, 0.08, 0.18, 13.7, -8.86, 0.09, 0, baseboardMat, { cast: false });
  addBox(group, 0.08, 0.18, 13.7, 8.86, 0.09, 0, baseboardMat, { cast: false });

  // Cozy cute woven welcome mat inside front doorway
  const welcomeMatOuter = trackMat(new THREE.MeshStandardMaterial({ color: '#c9a684', roughness: 0.96 }));
  const welcomeMatInner = trackMat(new THREE.MeshStandardMaterial({ color: '#f5eadc', roughness: 0.95 }));
  addBox(group, 2.1, 0.025, 1.15, 0, 0.013, 5.75, welcomeMatOuter, { cast: false });
  addBox(group, 1.82, 0.03, 0.88, 0, 0.016, 5.75, welcomeMatInner, { cast: false });

  // Soft pastel bedside runner mats flanking the bed for a warm, spotless bedroom look
  const bedMatRim = trackMat(new THREE.MeshStandardMaterial({ color: '#e6c6cc', roughness: 0.96 }));
  const bedMatCenter = trackMat(new THREE.MeshStandardMaterial({ color: '#fbf5f2', roughness: 0.97 }));
  [bx - 2.05, bx + 2.05].forEach((mx) => {
    addBox(group, 0.88, 0.02, 1.65, mx, 0.011, bz + 0.1, bedMatRim, { cast: false });
    addBox(group, 0.68, 0.024, 1.42, mx, 0.013, bz + 0.1, bedMatCenter, { cast: false });
  });

  // Cute mini pastel ceramic planters with bright green succulents on living shelf & window sill
  const miniPotMat = trackMat(new THREE.MeshStandardMaterial({ color: '#f3d5d1', roughness: 0.55 }));
  const miniLeafMat = trackMat(new THREE.MeshStandardMaterial({ color: '#6ba870', roughness: 0.78 }));
  [
    [bx - 2.05, 0.74, bz - 1.12],
    [bx + 2.05, 0.74, bz - 1.12],
  ].forEach(([px, py, pz]) => {
    const pot = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.11, 0.09, 0.16, 10)), miniPotMat);
    pot.position.set(px, py + 0.08, pz);
    group.add(pot);
    const leaf = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(0.11, 0)), miniLeafMat);
    leaf.position.set(px, py + 0.21, pz);
    group.add(leaf);
  });

  // Rising warm fireplace embers (pooled static meshes, zero runtime GC)
  const emberMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#ffcf6b', emissive: '#ff8a2b', emissiveIntensity: 2.4, roughness: 0.3 })
  );
  const emberGeo = trackGeo(new THREE.BoxGeometry(0.07, 0.07, 0.07));
  const embers: { mesh: THREE.Mesh; phase: number; ox: number; oz: number }[] = [];
  for (let i = 0; i < 6; i++) {
    const em = new THREE.Mesh(emberGeo, emberMat);
    const ox = -7.72 + ((i % 3) - 1) * 0.1;
    const oz = -0.75 + (i - 2.5) * 0.16;
    em.position.set(ox, 0.65, oz);
    group.add(em);
    embers.push({ mesh: em, phase: i * 1.1, ox, oz });
  }

  let currentDoorAngle = 0;
  let currentRoofY = 0;
  let currentRoofScale = 1;

  const update: HouseBuildResult['update'] = (dt, elapsed, opts) => {
    // 1. Animate Front Double Door
    const targetDoor = opts.doorOpen ? Math.PI * 0.56 : 0;
    currentDoorAngle = THREE.MathUtils.damp(currentDoorAngle, targetDoor, 8, Math.min(dt, 0.05));
    doorLeftPivot.rotation.y = -currentDoorAngle;
    doorRightPivot.rotation.y = currentDoorAngle;

    // Update collider active state for open door
    if (opts.doorOpen) {
      doorCollider.minX = 999;
      doorCollider.maxX = -999;
    } else {
      doorCollider.minX = -1.55;
      doorCollider.maxX = 1.55;
    }

    // 2. Retractable Roof Cutaway
    const shouldHideRoof = opts.roofMode === 'off' || (opts.roofMode === 'auto' && opts.playerInside);
    currentRoofY = THREE.MathUtils.damp(currentRoofY, shouldHideRoof ? 6.5 : 0, 7, Math.min(dt, 0.05));
    currentRoofScale = THREE.MathUtils.damp(currentRoofScale, shouldHideRoof ? 0.01 : 1, 10, Math.min(dt, 0.05));
    roofGroup.position.y = currentRoofY;
    roofGroup.visible = currentRoofScale > 0.05;

    // 3. Smart TV Screen
    textures.updateTV(opts.tvChannel, elapsed);
    const tvOn = opts.tvChannel !== 'off';
    tvScreenMat.emissiveIntensity = tvOn ? 1.05 : 0.02;

    // 4. Fireplace Flames, Flicker & Rising Embers
    flameGroup.visible = opts.fireplaceOn;
    if (opts.fireplaceOn) {
      flameMeshes.forEach((fm, idx) => {
        fm.scale.y = 0.78 + Math.sin(elapsed * 10 + idx * 1.9) * 0.28 + Math.cos(elapsed * 7 + idx) * 0.14;
      });
      embers.forEach((em) => {
        em.mesh.visible = true;
        const life = (elapsed * 0.55 + em.phase) % 1;
        em.mesh.position.set(em.ox + Math.sin(elapsed * 3 + em.phase) * 0.08, 0.55 + life * 1.15, em.oz);
        em.mesh.scale.setScalar(1 - life * 0.75);
      });
    } else {
      embers.forEach((em) => {
        em.mesh.visible = false;
      });
    }

    // Clock hands synced subtly to ambient time-of-day
    clockHourPivot.rotation.z = -(opts.timeNightFactor * Math.PI * 1.65 + 0.5);
    clockMinPivot.rotation.z = -(elapsed * 0.25);

    // 5. House Lights & Lamps (fold cozy fireplace flicker into livingLight with zero extra GPU light cost)
    const fireFlicker = opts.fireplaceOn ? Math.sin(elapsed * 9) * 0.35 + 0.45 : 0;
    const lightMul = opts.lightsOn ? 1.0 + opts.timeNightFactor * 0.55 : 0.0;
    livingLight.intensity = 5.6 * lightMul + fireFlicker;
    bedroomLight.intensity = 4.8 * lightMul;
    lampBulbMat.emissiveIntensity = opts.lightsOn ? 1.85 : 0.05;
    stripGlowMat.emissiveIntensity = opts.lightsOn ? 1.35 : 0.04;

    // 6. Spinning Jukebox Vinyl, Ceiling Fan, Cooking Stove & Served Dinner
    if (opts.musicOn) {
      vinylGroup.rotation.y += dt * 3.4;
    }
    if (roofGroup.visible) {
      ceilingFanPivot.rotation.y += dt * (opts.lightsOn ? 2.2 : 0.4);
    }
    panGroup.visible = opts.isCooking;
    burnerMat.emissiveIntensity = opts.isCooking ? 2.4 + Math.sin(elapsed * 8) * 0.4 : 0.85;
    if (opts.isCooking) {
      panFood.position.y = 0.04 + Math.abs(Math.sin(elapsed * 10)) * 0.025;
      stoveSteam.forEach((sm, idx) => {
        sm.visible = true;
        const life = (elapsed * 0.7 + idx * 0.27) % 1;
        sm.position.set(
          -4.35 + Math.sin(elapsed * 3.5 + idx) * 0.14,
          1.22 + life * 0.95,
          -6.28 + Math.cos(elapsed * 2.5 + idx) * 0.1
        );
        sm.scale.setScalar(0.85 - life * 0.55);
      });
    } else {
      stoveSteam.forEach((sm) => {
        sm.visible = false;
      });
    }
    const hasFood = opts.dinnerServed || Boolean(opts.activeDish);
    servedMealsGroup.visible = hasFood;
    if (hasFood) {
      const style = opts.activeDish?.plateStyle ?? 'curry_naan';
      if (opts.activeDish) {
        dishMainMat.color.set(opts.activeDish.dishColor);
        dishSideMat.color.set(opts.activeDish.sideColor);
        dishGarnishMat.color.set(opts.activeDish.garnishColor);
      }
      plateRigs.forEach((rig) => {
        rig.curryGroup.visible = style === 'curry_naan';
        rig.riceGroup.visible = style === 'rice_bowl';
        rig.dosaGroup.visible = style === 'dosa';
        rig.flatbreadGroup.visible = style === 'flatbread';
        rig.snackGroup.visible = style === 'snack';
        rig.dessertGroup.visible = style === 'dessert';
        rig.drinkGroup.visible = style === 'drink';
      });
      const showSteam = style !== 'drink' && style !== 'dessert';
      mealSteam.forEach((ms, idx) => {
        ms.visible = showSteam;
        if (showSteam) {
          const sideX = idx < 2 ? dtx - 0.44 : dtx + 0.44;
          const life = (elapsed * 0.55 + idx * 0.31) % 1;
          ms.position.set(sideX + Math.sin(elapsed * 2.5 + idx) * 0.06, 1.08 + life * 0.42, dtz);
          ms.scale.setScalar(0.8 - life * 0.5);
        }
      });
    } else {
      mealSteam.forEach((ms) => {
        ms.visible = false;
      });
    }
    const showTucked = opts.isSleeping && opts.sleepEmote !== 'sleep_hug';
    tuckedDuvet.visible = showTucked;
    footThrow.visible = !showTucked;

    boyAlmira.update(dt, elapsed, opts.openAlmira === 'boy', opts.lightsOn);
    girlAlmira.update(dt, elapsed, opts.openAlmira === 'girl', opts.lightsOn);
  };

  return {
    group,
    colliders,
    interactables,
    seats,
    almiras: { boy: boyAlmira, girl: girlAlmira },
    roofGroup,
    update,
    dispose: () => {
      boyAlmira.dispose();
      girlAlmira.dispose();
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}
