import * as THREE from 'three';
import { buildVoxelCar, VoxelCar } from './cars';
import { buildSwimmingPool, SwimmingPoolResult } from './pool';
import { VoxelTextureLibrary } from './textures';
import { TimePreset } from './types';

export interface WorldBuildResult {
  group: THREE.Group;
  cars: VoxelCar[];
  pool: SwimmingPoolResult;
  pondTableCenter: { x: number; z: number };
  pondTableSeats: {
    left: { x: number; y: number; z: number; rotY: number };
    right: { x: number; y: number; z: number; rotY: number };
  };
  update: (dt: number, elapsed: number, timePreset: TimePreset) => void;
  dispose: () => void;
}

export function buildOutdoorWorld(textures: VoxelTextureLibrary): WorldBuildResult {
  const group = new THREE.Group();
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

  // === MAIN EXTENDED MEADOW GROUND (with exact cutout hole for deep 3D recessed swimming pool) ===
  const poolMinX = 5.7;
  const poolMaxX = 16.7;
  const poolMinZ = 11.7;
  const poolMaxZ = 18.7;

  const groundShape = new THREE.Shape();
  groundShape.moveTo(-120, -120);
  groundShape.lineTo(120, -120);
  groundShape.lineTo(120, 120);
  groundShape.lineTo(-120, 120);
  groundShape.closePath();

  // After rotating -PI/2 around X, shape (sx, sy) maps to world (sx, 0, -sy)
  const poolHole = new THREE.Path();
  poolHole.moveTo(poolMinX, -poolMaxZ);
  poolHole.lineTo(poolMaxX, -poolMaxZ);
  poolHole.lineTo(poolMaxX, -poolMinZ);
  poolHole.lineTo(poolMinX, -poolMinZ);
  poolHole.closePath();
  groundShape.holes.push(poolHole);

  const groundGeo = trackGeo(new THREE.ShapeGeometry(groundShape));
  // Normalize UVs to [0, 1] so grassTop tiling matches original PlaneGeometry(240, 240)
  const uvAttr = groundGeo.attributes.uv;
  for (let i = 0; i < uvAttr.count; i++) {
    uvAttr.setXY(i, (uvAttr.getX(i) + 120) / 240, (uvAttr.getY(i) + 120) / 240);
  }
  uvAttr.needsUpdate = true;

  const grassMat = trackMat(new THREE.MeshStandardMaterial({ map: textures.grassTop, roughness: 0.94, metalness: 0.0 }));
  const ground = new THREE.Mesh(groundGeo, grassMat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.18;
  ground.receiveShadow = true;
  group.add(ground);

  // Rolling distant voxel hills & natural perimeter outside the scenic road loop
  const hillMat = trackMat(new THREE.MeshStandardMaterial({ map: textures.grassTop, color: '#619344', roughness: 0.95 }));
  const hillConfigs = [
    [-46, -40, 32, 7.5, 22],
    [0, -48, 56, 9.5, 22],
    [48, -42, 32, 8.2, 22],
    [-54, 4, 24, 6.2, 48],
    [54, 6, 26, 6.8, 52],
    [-42, 48, 36, 5.2, 22],
    [40, 50, 38, 5.6, 22],
  ];
  hillConfigs.forEach(([x, z, w, h, d]) => {
    const m = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, h, d)), hillMat);
    m.position.set(x, h / 2 - 0.5, z);
    m.receiveShadow = true;
    group.add(m);
  });

  // === STONE WALKWAY PATH ===
  const pathMat = trackMat(new THREE.MeshStandardMaterial({ map: textures.stonePath, roughness: 0.9 }));
  for (let i = 0; i < 11; i++) {
    const step = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.6, 0.08, 1.05)), pathMat);
    step.position.set(Math.sin(i * 0.45) * 0.4, -0.14, 10.9 + i * 1.15);
    step.receiveShadow = true;
    group.add(step);
  }

  // === LUXURY 3D RECESSED SWIMMING POOL COMPLEX (replaces old pond) ===
  const pool = buildSwimmingPool(textures);
  group.add(pool.group);
  const rimMat = trackMat(new THREE.MeshStandardMaterial({ color: '#8d928c', roughness: 0.92 }));
  const benchMat = trackMat(new THREE.MeshStandardMaterial({ map: textures.darkWood, roughness: 0.8 }));

  // === CAMPFIRE PATIO RING (Front-Left Yard) ===
  const campX = -6.8;
  const campZ = 15.4;
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2;
    const stone = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.55, 0.26, 0.45)), rimMat);
    stone.position.set(campX + Math.cos(ang) * 1.15, -0.06, campZ + Math.sin(ang) * 1.15);
    stone.rotation.y = ang;
    stone.castShadow = true;
    group.add(stone);
  }
  const barkMat = trackMat(new THREE.MeshStandardMaterial({ map: textures.bark, roughness: 0.9 }));
  const log1 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.1, 0.18, 0.22)), barkMat);
  log1.position.set(campX, -0.04, campZ);
  log1.rotation.y = 0.55;
  const log2 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.1, 0.18, 0.22)), barkMat);
  log2.position.set(campX, -0.04, campZ);
  log2.rotation.y = -0.55;
  group.add(log1, log2);

  const campFlameMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#ff7729', emissive: '#ff4800', emissiveIntensity: 2.1, roughness: 0.3 })
  );
  const campFlame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.46, 0.72, 0.46)), campFlameMat);
  campFlame.position.set(campX, 0.36, campZ);
  group.add(campFlame);
  const campLight = new THREE.PointLight('#ff9442', 4.5, 11, 1.6);
  campLight.position.set(campX, 1.2, campZ);
  group.add(campLight);

  // Two wooden stump seats beside campfire
  [
    [-8.35, 15.4],
    [-5.3, 15.6],
  ].forEach(([sx, sz]) => {
    const stump = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.42, 0.45, 0.52, 8)), barkMat);
    stump.position.set(sx, 0.08, sz);
    stump.castShadow = true;
    stump.receiveShadow = true;
    group.add(stump);
  });

  // === GARDEN LANTERN POSTS (emissive glow without extra per-fragment PointLights) ===
  const lanternBulbMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#fff3cd', emissive: '#ffcb6b', emissiveIntensity: 1.7, roughness: 0.2 })
  );
  const postMat = trackMat(new THREE.MeshStandardMaterial({ color: '#2b3038', roughness: 0.5, metalness: 0.35 }));
  const addLanternPost = (lx: number, lz: number, h = 2.35) => {
    const p = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.16, h, 0.16)), postMat);
    p.position.set(lx, h / 2 - 0.18, lz);
    group.add(p);
    const bulb = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.32, 0.38, 0.32)), lanternBulbMat);
    bulb.position.set(lx, h - 0.08, lz);
    group.add(bulb);
    const cap = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.48, 0.1, 0.48)), postMat);
    cap.position.set(lx, h + 0.16, lz);
    group.add(cap);
  };
  addLanternPost(-2.4, 12.2);
  addLanternPost(2.4, 12.2);
  addLanternPost(2.4, 19.2);

  // === CUTE CLEAN PORCH PLANTERS & FLOWER-LINED WALKWAY ===
  const planterBoxMat = trackMat(new THREE.MeshStandardMaterial({ color: '#f3ede4', roughness: 0.65 }));
  const soilCleanMat = trackMat(new THREE.MeshStandardMaterial({ color: '#6b4e39', roughness: 0.95 }));
  const hedgeMat = trackMat(new THREE.MeshStandardMaterial({ color: '#5d9c61', roughness: 0.85 }));
  const petalCols = ['#f79eb5', '#ffd6e0', '#fff0b3', '#cbb6f7'];
  const petalMats = petalCols.map((c) => trackMat(new THREE.MeshStandardMaterial({ color: c, roughness: 0.72 })));

  // Twin neat pastel flower planter boxes flanking front porch entrance
  [-2.65, 2.65].forEach((px) => {
    const box = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.15, 0.56, 0.68)), planterBoxMat);
    box.position.set(px, 0.1, 8.65);
    box.castShadow = true;
    box.receiveShadow = true;
    group.add(box);
    const soil = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.0, 0.08, 0.52)), soilCleanMat);
    soil.position.set(px, 0.36, 8.65);
    group.add(soil);
    for (let i = -1; i <= 1; i++) {
      const bush = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(0.22, 0)), hedgeMat);
      bush.position.set(px + i * 0.32, 0.52, 8.65);
      bush.castShadow = true;
      group.add(bush);
      const bloom = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.13, 0.11, 0.13)),
        petalMats[(Math.abs(i) + (px > 0 ? 1 : 0)) % petalMats.length]
      );
      bloom.position.set(px + i * 0.32, 0.7, 8.65);
      group.add(bloom);
    }
  });

  // Tidy clipped low boxwood hedge border & pastel stepping flowers along front stone walkway
  [
    [-2.0, 10.6],
    [2.0, 10.6],
    [-2.0, 13.8],
    [2.0, 13.8],
    [-2.0, 15.8],
    [2.0, 15.8],
  ].forEach(([hx, hz], idx) => {
    const hedge = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.58, 0.42, 0.58)), hedgeMat);
    hedge.position.set(hx, 0.03, hz);
    hedge.castShadow = true;
    hedge.receiveShadow = true;
    group.add(hedge);
    const flower = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.16, 0.12, 0.16)), petalMats[idx % petalMats.length]);
    flower.position.set(hx, 0.28, hz);
    group.add(flower);
  });

  // Cute stone curb edging flanking the front facade cleanly
  [-6.0, 6.0].forEach((ex) => {
    const trim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.6, 0.22, 0.46)), planterBoxMat);
    trim.position.set(ex, -0.07, 8.25);
    trim.receiveShadow = true;
    group.add(trim);
    const lowHedge = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.2, 0.4, 0.42)), hedgeMat);
    lowHedge.position.set(ex, 0.18, 8.25);
    lowHedge.castShadow = true;
    group.add(lowHedge);
  });

  // === POOLSIDE PERGOLA LOUNGE TABLE FOR TWO (beside the east sun deck) ===
  const ptX = 22.8;
  const ptZ = 14.8;
  // Flush sleek stepping stones linking teak pool deck smoothly to lounge patio
  [
    [19.7, 14.8],
    [20.6, 14.8],
  ].forEach(([sx, sz]) => {
    const st = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.88, 0.03, 1.08)), pathMat);
    st.position.set(sx, -0.165, sz);
    st.receiveShadow = true;
    group.add(st);
  });
  // Round stone patio pad
  const patio = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(2.75, 2.85, 0.1, 20)), rimMat);
  patio.position.set(ptX, -0.13, ptZ);
  patio.receiveShadow = true;
  group.add(patio);
  // Modern wooden pergola posts & overhead shade rafters
  [
    [-2.0, -2.0],
    [2.0, -2.0],
    [-2.0, 2.0],
    [2.0, 2.0],
  ].forEach(([ox, oz]) => {
    const pp = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 2.95, 0.18)), postMat);
    pp.position.set(ptX + ox, 1.38, ptZ + oz);
    pp.castShadow = true;
    group.add(pp);
  });
  for (let i = -2; i <= 2; i++) {
    const slat = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.4, 0.1, 0.22)), benchMat);
    slat.position.set(ptX, 2.86, ptZ + i * 0.85);
    slat.castShadow = true;
    group.add(slat);
  }
  // Outdoor wooden cafe table (surface = 0.86)
  const ptTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.4, 0.1, 1.4)), benchMat);
  ptTop.position.set(ptX, 0.81, ptZ);
  ptTop.castShadow = true;
  ptTop.receiveShadow = true;
  const ptLeg = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.84, 0.24)), postMat);
  ptLeg.position.set(ptX, 0.34, ptZ);
  group.add(ptTop, ptLeg);
  // Warm lantern centerpiece + two coffee mugs
  const mugMat = trackMat(new THREE.MeshStandardMaterial({ color: '#f3eee6', roughness: 0.45 }));
  const ptLantern = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 0.28, 0.18)), lanternBulbMat);
  ptLantern.position.set(ptX, 1.0, ptZ);
  const mugL = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.075, 0.15, 10)), mugMat);
  mugL.position.set(ptX - 0.38, 0.935, ptZ + 0.08);
  const mugR = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.075, 0.15, 10)), mugMat);
  mugR.position.set(ptX + 0.38, 0.935, ptZ - 0.08);
  group.add(ptLantern, mugL, mugR);
  // Two cozy outdoor cushioned chairs facing each other (seat cushion top = 0.50)
  const cushionMat = trackMat(new THREE.MeshStandardMaterial({ color: '#f0e7da', roughness: 0.9 }));
  const addOutdoorChair = (cx: number, cz: number, backSide: -1 | 1) => {
    const ch = new THREE.Group();
    ch.position.set(cx, 0, cz);
    const frame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.62, 0.08, 0.62)), benchMat);
    frame.position.y = 0.42;
    frame.castShadow = true;
    const pad = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.56, 0.06, 0.56)), cushionMat);
    pad.position.y = 0.47;
    const back = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.1, 0.68, 0.62)), benchMat);
    back.position.set(backSide * 0.27, 0.82, 0);
    back.castShadow = true;
    ch.add(frame, pad, back);
    [
      [-0.24, -0.24],
      [-0.24, 0.24],
      [0.24, -0.24],
      [0.24, 0.24],
    ].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 0.46, 0.08)), postMat);
      leg.position.set(lx, 0.15, lz);
      ch.add(leg);
    });
    group.add(ch);
  };
  addOutdoorChair(ptX - 1.1, ptZ, -1);
  addOutdoorChair(ptX + 1.1, ptZ, 1);
  addLanternPost(ptX - 2.35, ptZ - 2.0, 2.2);
  addLanternPost(ptX + 2.35, ptZ + 2.0, 2.2);

  // === SLEEK, CLEAN, SEAMLESS 3-CAR PARKING PAD & SCENIC ASPHALT ROAD LOOP ===
  // Procedural subtle matte asphalt texture (zero chunky blocks, crisp realistic finish!)
  const asphaltCanvas = document.createElement('canvas');
  asphaltCanvas.width = 128;
  asphaltCanvas.height = 128;
  const aCtx = asphaltCanvas.getContext('2d')!;
  aCtx.fillStyle = '#2d333a';
  aCtx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 950; i++) {
    const px = (i * 73) % 128;
    const py = (i * 41 + Math.floor(i / 17) * 19) % 128;
    const shade = 38 + (i % 24);
    aCtx.fillStyle = `rgb(${shade}, ${shade + 4}, ${shade + 9})`;
    aCtx.fillRect(px, py, 2, 2);
  }
  const asphaltTex = new THREE.CanvasTexture(asphaltCanvas);
  asphaltTex.wrapS = THREE.RepeatWrapping;
  asphaltTex.wrapT = THREE.RepeatWrapping;
  asphaltTex.repeat.set(8, 8);
  asphaltTex.colorSpace = THREE.SRGBColorSpace;
  const asphaltMat = trackMat(
    new THREE.MeshStandardMaterial({ map: asphaltTex, roughness: 0.92, metalness: 0.02 })
  );
  const paintWhiteMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#f2eee4',
      roughness: 0.78,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -2,
    })
  );
  const paintGoldMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#e8c154',
      roughness: 0.76,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -2,
    })
  );

  // Flat flush asphalt surface helper (top sits cleanly at y = -0.118, zero raised blocks & zero Z-fighting!)
  const addFlatAsphalt = (w: number, d: number, x: number, z: number, yTop = -0.118) => {
    const m = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(w, d)), asphaltMat);
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, yTop, z);
    m.receiveShadow = true;
    group.add(m);
  };
  const addFlatStripe = (w: number, d: number, x: number, z: number, mat: THREE.Material, yTop = -0.113) => {
    const m = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(w, d)), mat);
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, yTop, z);
    group.add(m);
  };

  // Parking Pad (west side of house, holds Lamborghini, Thar, BMW side-by-side cleanly)
  addFlatAsphalt(13.0, 10.6, -17.5, 4.0, -0.118);
  // Crisp flush white painted bay dividers + front wheel stop line (NO raised curb block!)
  [-22.75, -19.25, -15.75, -12.25].forEach((bx) => {
    addFlatStripe(0.14, 6.4, bx, 3.8, paintWhiteMat);
  });
  addFlatStripe(10.6, 0.16, -17.5, -0.65, paintWhiteMat);
  addFlatStripe(10.6, 0.12, -17.5, 8.9, paintWhiteMat);
  // Clean non-overlapping driveway apron connecting parking south edge (z=9.3) to road north edge (z=23.3)
  addFlatAsphalt(6.8, 14.0, -17.5, 16.3, -0.118);
  // Subtle crisp white driveway edge lines
  addFlatStripe(0.12, 13.8, -20.65, 16.3, paintWhiteMat);
  addFlatStripe(0.12, 13.8, -14.35, 16.3, paintWhiteMat);

  // Grand Scenic Road Loop — NON-OVERLAPPING 4 straights + 4 corner squares (width = 6.4m, zero Z-fighting!)
  // South & North full straights (between x = -28.8 and x = +28.8 -> width = 57.6)
  addFlatAsphalt(57.6, 6.4, 0, 26.5);
  addFlatAsphalt(57.6, 6.4, 0, -24.0);
  // West & East full straights (between z = -20.8 and z = +23.3 -> depth = 44.1)
  addFlatAsphalt(6.4, 44.1, -32.0, 1.25);
  addFlatAsphalt(6.4, 44.1, 32.0, 1.25);
  // 4 clean exact corner squares (6.4 x 6.4)
  addFlatAsphalt(6.4, 6.4, -32.0, 26.5);
  addFlatAsphalt(6.4, 6.4, 32.0, 26.5);
  addFlatAsphalt(6.4, 6.4, -32.0, -24.0);
  addFlatAsphalt(6.4, 6.4, 32.0, -24.0);

  // Crisp flush white outer & inner shoulder border lines
  addFlatStripe(69.8, 0.14, 0, 29.45, paintWhiteMat);
  addFlatStripe(57.6, 0.14, 0, 23.55, paintWhiteMat);
  addFlatStripe(69.8, 0.14, 0, -26.95, paintWhiteMat);
  addFlatStripe(57.6, 0.14, 0, -21.05, paintWhiteMat);
  addFlatStripe(0.14, 56.4, -34.95, 1.25, paintWhiteMat);
  addFlatStripe(0.14, 44.1, -29.05, 1.25, paintWhiteMat);
  addFlatStripe(0.14, 56.4, 34.95, 1.25, paintWhiteMat);
  addFlatStripe(0.14, 44.1, 29.05, 1.25, paintWhiteMat);

  // Sleek flush painted golden center dashes stopping neatly before corners
  for (let x = -25.2; x <= 25.2; x += 4.2) {
    addFlatStripe(2.0, 0.14, x, 26.5, paintGoldMat);
    addFlatStripe(2.0, 0.14, x, -24.0, paintGoldMat);
  }
  for (let z = -17.6; z <= 20.0; z += 4.2) {
    addFlatStripe(0.14, 2.0, -32.0, z, paintGoldMat);
    addFlatStripe(0.14, 2.0, 32.0, z, paintGoldMat);
  }

  // Roadside warm streetlamps around parking & scenic loop
  [
    [-23.6, -1.1],
    [-11.4, -1.1],
    [-21.2, 16.5],
    [-13.8, 16.5],
    [-24.0, 30.2],
    [0.0, 30.2],
    [24.0, 30.2],
    [35.7, 10.0],
    [35.7, -10.0],
    [20.0, -27.7],
    [0.0, -27.7],
    [-20.0, -27.7],
    [-35.7, -10.0],
    [-35.7, 10.0],
  ].forEach(([lx, lz]) => addLanternPost(lx, lz, 3.25));

  // === 3 PARKED ICONIC VOXEL CARS (Lamborghini, Thar, BMW) ===
  const cars: VoxelCar[] = [
    buildVoxelCar('lambo', { x: -21.0, y: -0.105, z: 4.0, yaw: 0 }),
    buildVoxelCar('thar', { x: -17.5, y: -0.105, z: 4.0, yaw: 0 }),
    buildVoxelCar('bmw', { x: -14.0, y: -0.105, z: 4.0, yaw: 0 }),
  ];
  cars.forEach((c) => group.add(c.group));

  // === VOXEL OAK & CHERRY BLOSSOM TREES ===
  const oakLeafMat = trackMat(new THREE.MeshStandardMaterial({ map: textures.leavesOak, roughness: 0.9 }));
  const sakuraLeafMat = trackMat(new THREE.MeshStandardMaterial({ map: textures.leavesSakura, roughness: 0.88 }));

  const addTree = (tx: number, tz: number, isSakura: boolean, scale = 1) => {
    const t = new THREE.Group();
    t.position.set(tx, -0.18, tz);
    t.scale.setScalar(scale);

    const trunkH = 3.2;
    const trunk = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.85, trunkH, 0.85)), barkMat);
    trunk.position.y = trunkH / 2;
    trunk.castShadow = true;
    trunk.receiveShadow = true;
    t.add(trunk);

    const lm = isSakura ? sakuraLeafMat : oakLeafMat;
    const crown1 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.8, 1.4, 3.8)), lm);
    crown1.position.y = trunkH + 0.5;
    crown1.castShadow = true;
    crown1.receiveShadow = true;
    t.add(crown1);

    const crown2 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.6, 1.15, 2.6)), lm);
    crown2.position.set(0.25, trunkH + 1.55, -0.15);
    crown2.castShadow = true;
    t.add(crown2);

    const crown3 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.6, 0.9, 1.6)), lm);
    crown3.position.set(-0.2, trunkH + 2.3, 0.2);
    t.add(crown3);

    group.add(t);
  };

  addTree(-26.8, 3.2, true, 1.12);
  addTree(23.2, 6.2, true, 1.15);
  addTree(-26.6, -10.5, false, 1.25);
  addTree(15.5, -8.5, false, 1.15);
  addTree(-11.2, 19.2, false, 1.02);
  addTree(25.2, 1.2, true, 0.98);
  addTree(-26.8, 16.5, true, 1.1);
  addTree(2.0, -17.5, false, 1.3);
  addTree(-10.5, -18.5, true, 1.05);
  addTree(12.2, -17.8, true, 1.08);
  // Outer scenic boulevard trees framing the driving road loop
  addTree(-38.5, 22.0, true, 1.25);
  addTree(-38.5, -2.0, false, 1.32);
  addTree(-38.5, -22.0, true, 1.18);
  addTree(38.5, 22.0, false, 1.28);
  addTree(38.5, -2.0, true, 1.24);
  addTree(38.5, -20.0, false, 1.3);
  addTree(-14.0, 32.5, true, 1.16);
  addTree(14.0, 32.5, false, 1.22);

  // === FLOWER CLUSTERS (InstancedMesh for crisp perf) ===
  const flowerGeo = trackGeo(new THREE.BoxGeometry(0.22, 0.28, 0.22));
  const flowerMat = trackMat(new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.7 }));
  const flowerCount = 65;
  const flowers = new THREE.InstancedMesh(flowerGeo, flowerMat, flowerCount);
  const dummy = new THREE.Object3D();
  const fColor = new THREE.Color();
  const fPalette = ['#f28da8', '#f5d264', '#9ec5f0', '#ffffff', '#e87a64'];
  let placed = 0;
  for (let i = 0; i < 200 && placed < flowerCount; i++) {
    const fx = Math.sin(i * 12.9898) * 24;
    const fz = Math.cos(i * 78.233) * 20 + 6;
    if (Math.abs(fx) < 10.6 && fz > -8.6 && fz < 10.8) continue;
    if (fx > -25.2 && fx < -10.2 && fz > -2.5 && fz < 24.5) continue;
    // Keep entire scenic asphalt road loop 100% spotless and free of flower blocks!
    if (fz > 22.4 && fz < 30.8) continue;
    if (fz < -19.8 && fz > -28.2) continue;
    if (fx < -27.8 && fx > -36.2) continue;
    if (fx > 27.8 && fx < 36.2) continue;
    // Keep entire swimming pool deck & pergola lounge surround spotless and free of blocky flower cubes!
    if (fx > pool.bounds.deckMinX - 2.8 && fx < pool.bounds.deckMaxX + 2.8 && fz > pool.bounds.deckMinZ - 2.8 && fz < pool.bounds.deckMaxZ + 2.8) continue;
    if (Math.hypot(fx - ptX, fz - ptZ) < 4.8) continue;
    dummy.position.set(fx, -0.04, fz);
    dummy.scale.setScalar(0.8 + ((i * 37) % 10) * 0.04);
    dummy.rotation.y = i * 0.7;
    dummy.updateMatrix();
    flowers.setMatrixAt(placed, dummy.matrix);
    fColor.set(fPalette[placed % fPalette.length]);
    flowers.setColorAt(placed, fColor);
    placed++;
  }
  flowers.count = placed;
  flowers.computeBoundingSphere();
  group.add(flowers);

  // === DRIFTING CHERRY BLOSSOM PETALS & NIGHT FIREFLIES ===
  const petalCount = 48;
  const petalPositions = new Float32Array(petalCount * 3);
  const petalPhases = new Float32Array(petalCount);
  for (let i = 0; i < petalCount; i++) {
    petalPositions[i * 3] = (Math.random() - 0.5) * 34;
    petalPositions[i * 3 + 1] = 0.8 + Math.random() * 8;
    petalPositions[i * 3 + 2] = (Math.random() - 0.5) * 32 + 4;
    petalPhases[i] = Math.random() * Math.PI * 2;
  }
  const petalGeo = trackGeo(new THREE.BufferGeometry());
  petalGeo.setAttribute('position', new THREE.BufferAttribute(petalPositions, 3));
  const petalMat = trackMat(
    new THREE.PointsMaterial({ color: '#f8b9cb', size: 0.22, transparent: true, opacity: 0.85, depthWrite: false })
  );
  const petals = new THREE.Points(petalGeo, petalMat);
  group.add(petals);

  // === STARS (visible at night/golden hour) ===
  const starCount = 260;
  const starPos = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.random() * Math.PI * 0.42 + 0.08;
    const r = 82;
    starPos[i * 3] = r * Math.cos(theta) * Math.cos(phi);
    starPos[i * 3 + 1] = r * Math.sin(phi) + 8;
    starPos[i * 3 + 2] = r * Math.sin(theta) * Math.cos(phi);
  }
  const starGeo = trackGeo(new THREE.BufferGeometry());
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  const starMat = trackMat(new THREE.PointsMaterial({ color: '#fff8e7', size: 0.7, transparent: true, opacity: 0 }));
  const stars = new THREE.Points(starGeo, starMat);
  group.add(stars);

  // Glowing Sun / Moon orb in sky
  const celestialMat = trackMat(new THREE.MeshBasicMaterial({ color: '#fff1c2' }));
  const celestial = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.5, 5.5, 5.5)), celestialMat);
  celestial.position.set(28, 38, -42);
  group.add(celestial);

  let lastPreset: TimePreset | null = null;
  const update: WorldBuildResult['update'] = (dt, elapsed, timePreset) => {
    // Animate 3D swimming pool waves, caustics, floats & water jets
    pool.update(dt, elapsed, timePreset);

    // Campfire flicker
    campFlame.scale.y = 0.8 + Math.sin(elapsed * 9.5) * 0.25;
    campFlame.rotation.y += dt * 1.4;
    campLight.intensity = 4.2 + Math.sin(elapsed * 12) * 0.7;

    // Gentle drifting blossom petals OR glowing fireflies at night
    const night = timePreset === 'night';
    const posArr = petalGeo.attributes.position.array as Float32Array;
    for (let i = 0; i < petalCount; i++) {
      const p = petalPhases[i];
      if (night) {
        posArr[i * 3 + 1] = 1.0 + Math.sin(elapsed * 0.9 + p) * 0.7 + (i % 4) * 0.45;
        posArr[i * 3] += Math.sin(elapsed * 0.5 + p) * dt * 0.35;
      } else {
        posArr[i * 3 + 1] -= dt * 0.55;
        posArr[i * 3] += Math.sin(elapsed * 0.8 + p) * dt * 0.45;
        if (posArr[i * 3 + 1] < 0.15) {
          posArr[i * 3 + 1] = 8.2;
        }
      }
    }
    petalGeo.attributes.position.needsUpdate = true;

    // Stars opacity smooth fade
    const targetStars = timePreset === 'night' ? 0.95 : timePreset === 'golden' ? 0.25 : 0;
    starMat.opacity = THREE.MathUtils.damp(starMat.opacity, targetStars, 3, Math.min(dt, 0.05));

    // Only update static preset colors when timePreset changes
    if (timePreset !== lastPreset) {
      lastPreset = timePreset;
      petalMat.color.set(night ? '#ffe57f' : '#f8b9cb');
      petalMat.size = night ? 0.26 : 0.2;
      lanternBulbMat.emissiveIntensity = timePreset === 'night' ? 2.4 : timePreset === 'golden' ? 1.8 : 0.8;
      cars.forEach((c) => {
        c.headlightMat.emissiveIntensity = timePreset === 'night' ? 3.2 : timePreset === 'golden' ? 2.0 : 0.75;
        c.taillightMat.emissiveIntensity = timePreset === 'night' ? 2.2 : 0.85;
      });

      if (timePreset === 'night') {
        celestial.position.set(-28, 32, -46);
        celestialMat.color.set('#dce7f5');
      } else if (timePreset === 'golden') {
        celestial.position.set(-34, 16, -42);
        celestialMat.color.set('#ffb870');
      } else if (timePreset === 'dawn') {
        celestial.position.set(34, 14, -40);
        celestialMat.color.set('#ffd0a3');
      } else {
        celestial.position.set(24, 40, -38);
        celestialMat.color.set('#fff3c4');
      }
    }
  };

  return {
    group,
    cars,
    pool,
    pondTableCenter: { x: ptX, z: ptZ },
    pondTableSeats: {
      left: { x: ptX - 1.05, y: 0.5, z: ptZ, rotY: Math.PI / 2 },
      right: { x: ptX + 1.05, y: 0.5, z: ptZ, rotY: -Math.PI / 2 },
    },
    update,
    dispose: () => {
      pool.dispose();
      cars.forEach((c) => c.dispose());
      asphaltTex.dispose();
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}
