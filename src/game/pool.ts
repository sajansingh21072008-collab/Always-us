import * as THREE from 'three';
import { VoxelTextureLibrary } from './textures';
import { TimePreset } from './types';

export interface PoolBounds {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  waterY: number;
  floorY: number;
  deckMinX: number;
  deckMaxX: number;
  deckMinZ: number;
  deckMaxZ: number;
}

export interface SwimmingPoolResult {
  group: THREE.Group;
  bounds: PoolBounds;
  center: { x: number; z: number };
  swimSpots: {
    left: { x: number; y: number; z: number; rotY: number };
    right: { x: number; y: number; z: number; rotY: number };
  };
  loungerSeat: { x: number; y: number; z: number; rotY: number };
  loungerSeats: {
    left: { x: number; y: number; z: number; rotY: number };
    right: { x: number; y: number; z: number; rotY: number };
  };
  update: (dt: number, elapsed: number, timePreset: TimePreset) => void;
  dispose: () => void;
}

const WATER_VERTEX_SHADER = `
  uniform float uTime;
  varying vec2 vUv;
  varying vec3 vWorldPos;
  varying float vWave;

  void main() {
    vUv = uv;
    vec3 pos = position;
    // Layered gentle 3D wave displacement in local XY (plane rotated -PI/2 X -> Z is vertical)
    float w1 = sin(pos.x * 1.15 + uTime * 2.1) * 0.032;
    float w2 = cos(pos.y * 1.45 - uTime * 1.75) * 0.026;
    float w3 = sin((pos.x * 0.8 + pos.y * 1.1) * 2.2 + uTime * 2.9) * 0.014;
    pos.z += w1 + w2 + w3;
    vWave = (w1 + w2 + w3) * 14.0;
    vec4 wp = modelMatrix * vec4(pos, 1.0);
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const WATER_FRAGMENT_SHADER = `
  uniform float uTime;
  uniform vec3 uShallowColor;
  uniform vec3 uDeepColor;
  uniform vec3 uSunColor;
  uniform vec3 uSunDir;
  uniform vec3 uGlowColor;
  uniform float uNightFactor;
  varying vec2 vUv;
  varying vec3 vWorldPos;
  varying float vWave;

  // Crisp analytical caustic shimmer grid
  float caustic(vec2 p, float t) {
    vec2 i = p * 5.2;
    float c = sin(i.x + sin(i.y * 1.3 + t * 1.8)) * cos(i.y + cos(i.x * 1.1 - t * 1.5));
    float c2 = sin(i.x * 1.6 - t * 1.2 + i.y * 0.8) * sin(i.y * 1.4 + t * 1.4);
    return smoothstep(0.32, 0.92, abs(c + c2) * 0.62);
  }

  void main() {
    // Reconstruct subtle perturbed wave normal
    float nx = cos(vWorldPos.x * 1.15 + uTime * 2.1) * 0.14 + cos((vWorldPos.x + vWorldPos.z) * 2.1 + uTime * 2.9) * 0.08;
    float nz = -sin(vWorldPos.z * 1.45 - uTime * 1.75) * 0.14 + cos((vWorldPos.x - vWorldPos.z) * 1.9 - uTime * 2.3) * 0.08;
    vec3 N = normalize(vec3(nx, 1.0, nz));
    vec3 V = normalize(cameraPosition - vWorldPos);
    vec3 L = normalize(uSunDir);
    vec3 H = normalize(L + V);

    // Fresnel sky reflection
    float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.2);
    float spec = pow(max(dot(N, H), 0.0), 48.0) * (1.0 - uNightFactor * 0.55);

    // Distance to pool inner edge for subtle coping foam & depth tint
    float edgeX = min(vUv.x, 1.0 - vUv.x);
    float edgeY = min(vUv.y, 1.0 - vUv.y);
    float edgeDist = min(edgeX, edgeY);
    float edgeFoam = 1.0 - smoothstep(0.0, 0.045, edgeDist + vWave * 0.008);
    float depthFactor = smoothstep(0.0, 0.24, edgeDist);

    vec3 waterCol = mix(uShallowColor, uDeepColor, depthFactor * 0.72);
    float cs = caustic(vUv, uTime);
    waterCol += vec3(0.18, 0.34, 0.38) * cs * (0.5 + 0.5 * (1.0 - uNightFactor));

    // Underwater LED edge bounce at dusk/night
    float ledRim = (1.0 - smoothstep(0.0, 0.14, edgeY)) * uNightFactor;
    waterCol += uGlowColor * (ledRim * 0.55 + uNightFactor * 0.14);

    // Blend reflection, sun glint, and crisp coping foam
    vec3 skyReflect = mix(uShallowColor * 1.25, uSunColor, 0.22 + uNightFactor * 0.08);
    waterCol = mix(waterCol, skyReflect, fresnel * 0.52);
    waterCol += uSunColor * spec * 1.35;
    waterCol = mix(waterCol, vec3(0.88, 0.97, 1.0), edgeFoam * 0.55);

    float alpha = mix(0.68, 0.79, fresnel) + edgeFoam * 0.18;
    gl_FragColor = vec4(waterCol, clamp(alpha, 0.62, 0.92));
  }
`;

const CAUSTIC_FLOOR_FRAG = `
  uniform float uTime;
  uniform float uIntensity;
  varying vec2 vUv;

  void main() {
    vec2 p = vUv * vec2(11.0, 7.0);
    float a = sin(p.x * 1.5 + sin(p.y * 1.8 + uTime * 1.7));
    float b = cos(p.y * 1.6 - sin(p.x * 1.4 - uTime * 1.4));
    float c = sin((p.x + p.y) * 1.35 + uTime * 2.1);
    float web = smoothstep(0.45, 0.96, abs(a + b + c * 0.65) * 0.5);
    gl_FragColor = vec4(0.62, 0.96, 1.0, web * uIntensity);
  }
`;

export function buildSwimmingPool(textures: VoxelTextureLibrary): SwimmingPoolResult {
  const group = new THREE.Group();
  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geos.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    mats.push(m);
    return m;
  };

  // Exact world coordinates (replaces the old pond in front-right garden)
  const poolX = 11.2;
  const poolZ = 15.2;
  const poolW = 11.0; // X: 5.7 .. 16.7
  const poolD = 7.0;  // Z: 11.7 .. 18.7
  const minX = poolX - poolW / 2;
  const maxX = poolX + poolW / 2;
  const minZ = poolZ - poolD / 2;
  const maxZ = poolZ + poolD / 2;
  const deckMinX = 3.4;
  const deckMaxX = 19.2;
  const deckMinZ = 9.8;
  const deckMaxZ = 21.0;
  const floorY = -1.42;
  const waterY = -0.1;
  const deckTopY = -0.02;

  // === MATERIALS ===
  const tileMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.poolTile,
      roughness: 0.24,
      metalness: 0.08,
    })
  );
  const laneStripeMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#0d4e70', roughness: 0.3, metalness: 0.05 })
  );
  const travertineMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#ede7da', roughness: 0.72, metalness: 0.02 })
  );
  const teakDeckMat = trackMat(
    new THREE.MeshStandardMaterial({ map: textures.poolDeckWood, roughness: 0.78, metalness: 0.02 })
  );
  const chromeMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#e5ecf2', roughness: 0.16, metalness: 0.92 })
  );
  const darkMetalMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#272d36', roughness: 0.48, metalness: 0.65 })
  );
  const ledStripMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#aaf7ff',
      emissive: '#1fe0ff',
      emissiveIntensity: 0.9,
      roughness: 0.15,
    })
  );
  const glassRailMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#c8eef7',
      roughness: 0.1,
      metalness: 0.15,
      transparent: true,
      opacity: 0.3,
      depthWrite: false,
    })
  );
  const cushionCreamMat = trackMat(new THREE.MeshStandardMaterial({ color: '#f5efe6', roughness: 0.88 }));
  const towelCoralMat = trackMat(new THREE.MeshStandardMaterial({ color: '#e36f79', roughness: 0.92 }));
  const towelTealMat = trackMat(new THREE.MeshStandardMaterial({ color: '#45b2b8', roughness: 0.92 }));
  const bollardGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#fff4d4',
      emissive: '#ffcb6b',
      emissiveIntensity: 1.0,
      roughness: 0.2,
    })
  );

  // === 1. RECESSED 3D TILED POOL BASIN ===
  const basinFloor = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(poolW + 0.4, 0.2, poolD + 0.4)), tileMat);
  basinFloor.position.set(poolX, floorY - 0.1, poolZ);
  basinFloor.receiveShadow = true;
  group.add(basinFloor);

  // Subtle Olympic-style navy tiled swimming lane stripe + T-ends on floor
  const laneBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(poolW - 2.6, 0.02, 0.32)), laneStripeMat);
  laneBar.position.set(poolX, floorY + 0.012, poolZ);
  const laneTL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.28, 0.02, 1.8)), laneStripeMat);
  laneTL.position.set(minX + 1.3, floorY + 0.012, poolZ);
  const laneTR = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.28, 0.02, 1.8)), laneStripeMat);
  laneTR.position.set(maxX - 1.3, floorY + 0.012, poolZ);
  group.add(laneBar, laneTL, laneTR);

  // Animated GLSL underwater caustic shimmer overlay across basin floor
  const causticUniforms = {
    uTime: { value: 0 },
    uIntensity: { value: 0.38 },
  };
  const causticMat = trackMat(
    new THREE.ShaderMaterial({
      uniforms: causticUniforms,
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: CAUSTIC_FLOOR_FRAG,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  const causticPlane = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(poolW - 0.08, poolD - 0.08)), causticMat);
  causticPlane.rotation.x = -Math.PI / 2;
  causticPlane.position.set(poolX, floorY + 0.028, poolZ);
  group.add(causticPlane);

  // 4 inner mosaic walls extending up to deck level (y = 0.04)
  const wallH = deckTopY - floorY + 0.04;
  const wallMidY = floorY + wallH / 2;
  const wallThick = 0.28;
  const wallN = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(poolW + wallThick * 2, wallH, wallThick)), tileMat);
  wallN.position.set(poolX, wallMidY, minZ - wallThick / 2);
  wallN.receiveShadow = true;
  const wallS = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(poolW + wallThick * 2, wallH, wallThick)), tileMat);
  wallS.position.set(poolX, wallMidY, maxZ + wallThick / 2);
  wallS.receiveShadow = true;
  const wallW = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(wallThick, wallH, poolD)), tileMat);
  wallW.position.set(minX - wallThick / 2, wallMidY, poolZ);
  wallW.receiveShadow = true;
  const wallE = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(wallThick, wallH, poolD)), tileMat);
  wallE.position.set(maxX + wallThick / 2, wallMidY, poolZ);
  wallE.receiveShadow = true;
  group.add(wallN, wallS, wallW, wallE);

  // Glowing underwater LED cove strips inside North & South walls (zero extra PointLights!)
  const ledN = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(poolW - 0.8, 0.1, 0.06)), ledStripMat);
  ledN.position.set(poolX, -0.46, minZ + 0.04);
  const ledS = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(poolW - 0.8, 0.1, 0.06)), ledStripMat);
  ledS.position.set(poolX, -0.46, maxZ - 0.04);
  const ledE = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.06, 0.1, poolD - 1.2)), ledStripMat);
  ledE.position.set(maxX - 0.04, -0.46, poolZ);
  group.add(ledN, ledS, ledE);

  // Submerged corner entry steps (Northwest side facing the house)
  for (let i = 0; i < 4; i++) {
    const stepW = 0.56;
    const stepH = 0.28 + i * 0.28;
    const stepD = 2.6;
    const st = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(stepW, stepH, stepD)), travertineMat);
    st.position.set(minX + 0.28 + (3 - i) * 0.56, floorY + stepH / 2, minZ + 1.32);
    st.receiveShadow = true;
    group.add(st);
  }

  // === 2. TRAVERTINE COPING BORDER & TEAK COMPOSITE SUN DECK ===
  const copingW = 0.52;
  const copingH = 0.14;
  const addSlab = (w: number, h: number, d: number, x: number, y: number, z: number, mat: THREE.Material) => {
    const m = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, h, d)), mat);
    m.position.set(x, y, z);
    m.receiveShadow = true;
    m.castShadow = h > 0.15;
    group.add(m);
    return m;
  };

  // White travertine bullnose coping framing the exact pool opening
  addSlab(poolW + copingW * 2, copingH, copingW, poolX, 0.01, minZ - copingW / 2, travertineMat);
  addSlab(poolW + copingW * 2, copingH, copingW, poolX, 0.01, maxZ + copingW / 2, travertineMat);
  addSlab(copingW, copingH, poolD, minX - copingW / 2, 0.01, poolZ, travertineMat);
  addSlab(copingW, copingH, poolD, maxX + copingW / 2, 0.01, poolZ, travertineMat);

  // Teak composite wood sun deck surrounding all 4 sides cleanly around the coping
  const deckH = 0.16;
  const deckMidY = -0.1; // top = -0.02, bottom = -0.18 (flush on grass!)
  // North sun deck strip (houses loungers & umbrellas!)
  addSlab(deckMaxX - deckMinX, deckH, minZ - copingW - deckMinZ, (deckMinX + deckMaxX) / 2, deckMidY, (deckMinZ + minZ - copingW) / 2, teakDeckMat);
  // South narrow apron
  addSlab(deckMaxX - deckMinX, deckH, deckMaxZ - (maxZ + copingW), (deckMinX + deckMaxX) / 2, deckMidY, (maxZ + copingW + deckMaxZ) / 2, teakDeckMat);
  // West house-side entry apron
  addSlab(minX - copingW - deckMinX, deckH, poolD + copingW * 2, (deckMinX + minX - copingW) / 2, deckMidY, poolZ, teakDeckMat);
  // East diving/ladder apron
  addSlab(deckMaxX - (maxX + copingW), deckH, poolD + copingW * 2, (maxX + copingW + deckMaxX) / 2, deckMidY, poolZ, teakDeckMat);

  // === 3. ANIMATED 3D GLSL WATER SURFACE ===
  const waterUniforms = {
    uTime: { value: 0 },
    uShallowColor: { value: new THREE.Color('#28cbe0') },
    uDeepColor: { value: new THREE.Color('#0c77a6') },
    uSunColor: { value: new THREE.Color('#fff4db') },
    uSunDir: { value: new THREE.Vector3(0.55, 0.85, 0.42) },
    uGlowColor: { value: new THREE.Color('#1ce4ff') },
    uNightFactor: { value: 0.0 },
  };
  const waterMat = trackMat(
    new THREE.ShaderMaterial({
      uniforms: waterUniforms,
      vertexShader: WATER_VERTEX_SHADER,
      fragmentShader: WATER_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  const waterSurface = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(poolW, poolD, 34, 24)), waterMat);
  waterSurface.rotation.x = -Math.PI / 2;
  waterSurface.position.set(poolX, waterY, poolZ);
  waterSurface.renderOrder = 2;
  group.add(waterSurface);

  // === 4. STAINLESS CHROME POOL LADDER (East Deep End) ===
  const ladderZ = minZ + 1.5;
  [-0.36, 0.36].forEach((offZ) => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(maxX + 0.56, deckTopY, ladderZ + offZ),
      new THREE.Vector3(maxX + 0.56, 0.88, ladderZ + offZ),
      new THREE.Vector3(maxX + 0.16, 0.96, ladderZ + offZ),
      new THREE.Vector3(maxX - 0.18, 0.58, ladderZ + offZ),
      new THREE.Vector3(maxX - 0.18, -1.12, ladderZ + offZ),
    ]);
    const rail = new THREE.Mesh(trackGeo(new THREE.TubeGeometry(curve, 18, 0.042, 8, false)), chromeMat);
    rail.castShadow = true;
    group.add(rail);
  });
  [-0.25, -0.58, -0.9].forEach((ry) => {
    const tread = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 0.04, 0.68)), darkMetalMat);
    tread.position.set(maxX - 0.18, ry, ladderZ);
    group.add(tread);
  });

  // === 5. SPRINGBOARD DIVING BOARD (East Center) ===
  const divePivot = new THREE.Group();
  divePivot.position.set(maxX + 0.95, 0.34, poolZ + 0.55);
  const divePedestal = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.15, 0.38, 0.62)), darkMetalMat);
  divePedestal.position.set(maxX + 1.15, 0.16, poolZ + 0.55);
  divePedestal.castShadow = true;
  group.add(divePedestal);
  const boardWhiteMat = trackMat(new THREE.MeshStandardMaterial({ color: '#f3f5f7', roughness: 0.48 }));
  const boardMesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.8, 0.09, 0.64)), boardWhiteMat);
  boardMesh.position.set(-0.65, 0.06, 0);
  boardMesh.castShadow = true;
  const boardGrip = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.5, 0.025, 0.52)), laneStripeMat);
  boardGrip.position.set(-0.72, 0.115, 0);
  divePivot.add(boardMesh, boardGrip);
  group.add(divePivot);
  // Side chrome handrails on diving board base
  [-0.36, 0.36].forEach((hz) => {
    const railCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(maxX + 1.65, 0.05, poolZ + 0.55 + hz),
      new THREE.Vector3(maxX + 1.65, 0.92, poolZ + 0.55 + hz),
      new THREE.Vector3(maxX + 0.58, 0.92, poolZ + 0.55 + hz),
      new THREE.Vector3(maxX + 0.58, 0.05, poolZ + 0.55 + hz),
    ]);
    const r = new THREE.Mesh(trackGeo(new THREE.TubeGeometry(railCurve, 12, 0.032, 8, false)), chromeMat);
    group.add(r);
  });

  // === 6. TWO ARCHED WATER-JET FOUNTAINS (North Edge) ===
  const jetDrops: { mesh: THREE.Mesh; baseX: number; baseZ: number; phase: number }[] = [];
  const dropMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#e4fbff', emissive: '#93efff', emissiveIntensity: 0.45, roughness: 0.1 })
  );
  const dropGeo = trackGeo(new THREE.SphereGeometry(0.065, 6, 6));
  [poolX - 2.6, poolX + 2.6].forEach((fx, idx) => {
    const nozzle = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.07, 0.1, 0.24, 10)), chromeMat);
    nozzle.position.set(fx, 0.12, minZ - 0.18);
    group.add(nozzle);
    for (let i = 0; i < 9; i++) {
      const drop = new THREE.Mesh(dropGeo, dropMat);
      group.add(drop);
      jetDrops.push({ mesh: drop, baseX: fx, baseZ: minZ - 0.08, phase: i / 9 + idx * 0.35 });
    }
  });

  // === 7. GLASS POOL SAFETY BALUSTRADE (South & Southwest Corners) ===
  const addGlassSegment = (x1: number, z1: number, x2: number, z2: number) => {
    const len = Math.hypot(x2 - x1, z2 - z1);
    const ang = Math.atan2(z2 - z1, x2 - x1);
    const panel = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(len, 0.88, 0.05)), glassRailMat);
    panel.position.set((x1 + x2) / 2, 0.46, (z1 + z2) / 2);
    panel.rotation.y = -ang;
    panel.renderOrder = 3;
    group.add(panel);
    const rail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(len + 0.04, 0.045, 0.075)), chromeMat);
    rail.position.set((x1 + x2) / 2, 0.92, (z1 + z2) / 2);
    rail.rotation.y = -ang;
    group.add(rail);
    const posts = Math.max(2, Math.round(len / 2.8) + 1);
    for (let i = 0; i < posts; i++) {
      const t = i / (posts - 1);
      const post = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.025, 0.025, 0.94, 10)), chromeMat);
      post.position.set(THREE.MathUtils.lerp(x1, x2, t), 0.45, THREE.MathUtils.lerp(z1, z2, t));
      group.add(post);
    }
  };
  addGlassSegment(deckMinX + 0.15, deckMaxZ - 0.15, deckMaxX - 0.15, deckMaxZ - 0.15);
  addGlassSegment(deckMinX + 0.15, deckMaxZ - 0.15, deckMinX + 0.15, deckMaxZ - 3.6);

  // === 8. OUTDOOR RAINFALL POOL SHOWER (Northwest Deck Corner — sleek flush slotted drain) ===
  const shX = deckMinX + 0.85;
  const shZ = deckMinZ + 0.85;
  const drainRingMat = trackMat(new THREE.MeshStandardMaterial({ color: '#c4ced6', roughness: 0.28, metalness: 0.78 }));
  const drainRecessMat = trackMat(new THREE.MeshStandardMaterial({ color: '#2b333a', roughness: 0.85 }));
  const drainBase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.46, 0.46, 0.008, 20)), drainRingMat);
  drainBase.position.set(shX, deckTopY + 0.004, shZ);
  drainBase.receiveShadow = true;
  const drainWell = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.39, 0.39, 0.01, 20)), drainRecessMat);
  drainWell.position.set(shX, deckTopY + 0.005, shZ);
  group.add(drainBase, drainWell);
  for (let i = -3; i <= 3; i++) {
    const halfChord = Math.sqrt(Math.max(0.04, 0.38 * 0.38 - (i * 0.1) * (i * 0.1))) * 1.9;
    const slat = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(halfChord, 0.012, 0.042)), chromeMat);
    slat.position.set(shX, deckTopY + 0.007, shZ + i * 0.1);
    group.add(slat);
  }
  const riser = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.045, 0.055, 2.35, 10)), chromeMat);
  riser.position.set(shX - 0.35, deckTopY + 1.18, shZ - 0.35);
  const arm = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.45, 0.05, 0.05)), chromeMat);
  arm.position.set(shX - 0.15, deckTopY + 2.32, shZ - 0.15);
  arm.rotation.y = -Math.PI / 4;
  const rainHead = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.24, 0.24, 0.05, 14)), chromeMat);
  rainHead.position.set(shX, deckTopY + 2.24, shZ);
  group.add(riser, arm, rainHead);

  // === 9. TWO RESORT SUN LOUNGERS + STRIPED PATIO UMBRELLA (North Sun Deck) ===
  const addLounger = (lx: number, lz: number, towelMat: THREE.Material) => {
    const lg = new THREE.Group();
    lg.position.set(lx, deckTopY, lz);
    const frame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.82, 0.14, 2.02)), teakDeckMat);
    frame.position.y = 0.26;
    frame.castShadow = true;
    const matBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.76, 0.1, 1.3)), cushionCreamMat);
    matBase.position.set(0, 0.37, 0.32);
    const backrest = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.76, 0.1, 0.72)), cushionCreamMat);
    backrest.position.set(0, 0.52, -0.58);
    backrest.rotation.x = 0.5;
    const towel = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.56, 0.04, 0.85)), towelMat);
    towel.position.set(0, 0.43, 0.42);
    [
      [-0.32, -0.78],
      [0.32, -0.78],
      [-0.32, 0.78],
      [0.32, 0.78],
    ].forEach(([px, pz]) => {
      const leg = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 0.24, 0.08)), darkMetalMat);
      leg.position.set(px, 0.12, pz);
      lg.add(leg);
    });
    lg.add(frame, matBase, backrest, towel);
    group.add(lg);
  };
  addLounger(poolX - 1.35, deckMinZ + 0.72, towelCoralMat);
  addLounger(poolX + 1.35, deckMinZ + 0.72, towelTealMat);

  // Elegant resort umbrella between the two sun loungers
  const umbX = poolX;
  const umbZ = deckMinZ + 0.55;
  const umbBase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.28, 0.32, 0.12, 12)), darkMetalMat);
  umbBase.position.set(umbX, deckTopY + 0.06, umbZ);
  const umbPole = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.045, 0.05, 2.55, 8)), chromeMat);
  umbPole.position.set(umbX, deckTopY + 1.3, umbZ);
  const umbTopMat = trackMat(new THREE.MeshStandardMaterial({ color: '#f7f1e5', roughness: 0.85 }));
  const umbAccentMat = trackMat(new THREE.MeshStandardMaterial({ color: '#1b99b5', roughness: 0.82 }));
  const canopyGroup = new THREE.Group();
  canopyGroup.position.set(umbX, deckTopY + 2.52, umbZ);
  canopyGroup.rotation.x = 0.08;
  const canopy = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(1.95, 0.56, 8)), umbTopMat);
  canopy.castShadow = true;
  const valance = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.95, 1.98, 0.12, 8, 1, true)), umbAccentMat);
  valance.position.y = -0.32;
  canopyGroup.add(canopy, valance);
  group.add(umbBase, umbPole, canopyGroup);

  // === 10. BOBBING INFLATABLE SWIM RINGS & BEACH BALL ===
  const floats: { mesh: THREE.Object3D; bx: number; bz: number; speed: number; phase: number }[] = [];
  const ringCoralMat = trackMat(new THREE.MeshStandardMaterial({ color: '#ff7b93', roughness: 0.28 }));
  const ringMintMat = trackMat(new THREE.MeshStandardMaterial({ color: '#6ee2cb', roughness: 0.28 }));
  const ring1 = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.46, 0.17, 10, 20)), ringCoralMat);
  ring1.rotation.x = Math.PI / 2;
  ring1.castShadow = true;
  group.add(ring1);
  floats.push({ mesh: ring1, bx: poolX - 2.2, bz: poolZ + 1.4, speed: 0.9, phase: 0 });

  const ring2 = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.44, 0.16, 10, 20)), ringMintMat);
  ring2.rotation.x = Math.PI / 2;
  ring2.castShadow = true;
  group.add(ring2);
  floats.push({ mesh: ring2, bx: poolX + 2.4, bz: poolZ - 1.2, speed: 0.75, phase: 2.1 });

  const ballCanvas = document.createElement('canvas');
  ballCanvas.width = 64;
  ballCanvas.height = 32;
  const bCtx = ballCanvas.getContext('2d')!;
  ['#ff5e78', '#fff5dc', '#3ec7e0', '#ffd24c', '#ff5e78', '#fff5dc'].forEach((c, i) => {
    bCtx.fillStyle = c;
    bCtx.fillRect((i * 64) / 6, 0, 64 / 6 + 1, 32);
  });
  const ballTex = new THREE.CanvasTexture(ballCanvas);
  ballTex.colorSpace = THREE.SRGBColorSpace;
  const ballMat = trackMat(new THREE.MeshStandardMaterial({ map: ballTex, roughness: 0.24 }));
  const beachBall = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.28, 14, 12)), ballMat);
  beachBall.castShadow = true;
  group.add(beachBall);
  floats.push({ mesh: beachBall, bx: poolX + 0.2, bz: poolZ + 0.4, speed: 1.15, phase: 4.0 });

  // === 11. FOUR FLUSH RECESSED CIRCULAR LED DECK PUCK LIGHTS (zero chunky corner blocks!) ===
  [
    [deckMinX + 0.42, deckMinZ + 0.42],
    [deckMaxX - 0.42, deckMinZ + 0.42],
    [deckMinX + 0.42, deckMaxZ - 0.42],
    [deckMaxX - 0.42, deckMaxZ - 0.42],
  ].forEach(([lx, lz]) => {
    const bezel = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.145, 0.145, 0.012, 16)), chromeMat);
    bezel.position.set(lx, deckTopY + 0.006, lz);
    const lens = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.098, 0.098, 0.016, 16)), bollardGlowMat);
    lens.position.set(lx, deckTopY + 0.007, lz);
    group.add(bezel, lens);
  });

  // === ANIMATION UPDATE ===
  let lastPreset: TimePreset | null = null;
  const update: SwimmingPoolResult['update'] = (dt, elapsed, timePreset) => {
    waterUniforms.uTime.value = elapsed;
    causticUniforms.uTime.value = elapsed;

    // Subtle diving board harmonic ripple
    divePivot.rotation.z = Math.sin(elapsed * 2.2) * 0.008;

    // Animate bobbing inflatable floats & beach ball across pool waves
    for (const f of floats) {
      const driftX = Math.sin(elapsed * 0.32 + f.phase) * 0.35;
      const driftZ = Math.cos(elapsed * 0.26 + f.phase) * 0.28;
      const bob = Math.sin(elapsed * 2.1 + f.phase) * 0.032;
      f.mesh.position.set(f.bx + driftX, waterY + 0.055 + bob, f.bz + driftZ);
      if (f.mesh === beachBall) {
        f.mesh.rotation.x += dt * 0.35;
        f.mesh.rotation.z += dt * 0.22;
      } else {
        f.mesh.rotation.z = Math.sin(elapsed * 1.1 + f.phase) * 0.06;
      }
    }

    // Animate water jet arch droplets
    for (const d of jetDrops) {
      const t = (elapsed * 1.45 + d.phase) % 1;
      const arcZ = d.baseZ + t * 1.75;
      const arcY = 0.22 + Math.sin(t * Math.PI) * 1.05 - t * 0.32;
      d.mesh.position.set(d.baseX, arcY, arcZ);
      const s = 0.65 + Math.sin(t * Math.PI) * 0.55;
      d.mesh.scale.setScalar(s);
    }

    // Smoothly adapt shader colors & underwater LED glow to time of day
    const targetNight = timePreset === 'night' ? 1.0 : timePreset === 'golden' ? 0.45 : timePreset === 'dawn' ? 0.25 : 0.0;
    waterUniforms.uNightFactor.value = THREE.MathUtils.damp(waterUniforms.uNightFactor.value, targetNight, 3, dt);

    if (timePreset !== lastPreset) {
      lastPreset = timePreset;
      if (timePreset === 'night') {
        waterUniforms.uShallowColor.value.set('#0e5d7d');
        waterUniforms.uDeepColor.value.set('#06294a');
        waterUniforms.uSunColor.value.set('#b8d4ff');
        waterUniforms.uSunDir.value.set(-0.4, 0.72, -0.5);
        causticUniforms.uIntensity.value = 0.55;
        ledStripMat.emissiveIntensity = 3.2;
        bollardGlowMat.emissiveIntensity = 2.6;
      } else if (timePreset === 'golden') {
        waterUniforms.uShallowColor.value.set('#2aa9be');
        waterUniforms.uDeepColor.value.set('#14648c');
        waterUniforms.uSunColor.value.set('#ffcf96');
        waterUniforms.uSunDir.value.set(-0.7, 0.42, 0.3);
        causticUniforms.uIntensity.value = 0.42;
        ledStripMat.emissiveIntensity = 2.0;
        bollardGlowMat.emissiveIntensity = 1.9;
      } else if (timePreset === 'dawn') {
        waterUniforms.uShallowColor.value.set('#36bfd1');
        waterUniforms.uDeepColor.value.set('#1578a3');
        waterUniforms.uSunColor.value.set('#ffd9ba');
        waterUniforms.uSunDir.value.set(0.65, 0.45, -0.35);
        causticUniforms.uIntensity.value = 0.38;
        ledStripMat.emissiveIntensity = 1.4;
        bollardGlowMat.emissiveIntensity = 1.4;
      } else {
        waterUniforms.uShallowColor.value.set('#28cbe0');
        waterUniforms.uDeepColor.value.set('#0c77a6');
        waterUniforms.uSunColor.value.set('#fff6de');
        waterUniforms.uSunDir.value.set(0.55, 0.85, 0.42);
        causticUniforms.uIntensity.value = 0.36;
        ledStripMat.emissiveIntensity = 0.85;
        bollardGlowMat.emissiveIntensity = 0.7;
      }
    }
  };

  return {
    group,
    bounds: {
      minX,
      maxX,
      minZ,
      maxZ,
      waterY,
      floorY,
      deckMinX,
      deckMaxX,
      deckMinZ,
      deckMaxZ,
    },
    center: { x: poolX, z: poolZ },
    swimSpots: {
      left: { x: poolX - 1.4, y: -0.92, z: poolZ + 0.1, rotY: Math.PI / 2 },
      right: { x: poolX + 0.5, y: -0.92, z: poolZ - 0.1, rotY: -Math.PI / 2 },
    },
    loungerSeat: { x: poolX - 1.35, y: 0.44, z: deckMinZ + 0.64, rotY: 0 },
    loungerSeats: {
      left: { x: poolX - 1.35, y: 0.44, z: deckMinZ + 0.64, rotY: 0 },
      right: { x: poolX + 1.35, y: 0.44, z: deckMinZ + 0.64, rotY: 0 },
    },
    update,
    dispose: () => {
      ballTex.dispose();
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
    },
  };
}
