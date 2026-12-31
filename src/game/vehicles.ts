import * as THREE from 'three';
import { buildVoxelCar } from './cars';
import { VehicleId, VehicleKind } from './types';

export interface CityVehicle {
  id: VehicleId;
  kind: VehicleKind;
  label: string;
  accentColor: string;
  group: THREE.Group;
  tiltGroup: THREE.Group;
  frontWheelPivots: THREE.Group[];
  wheels: THREE.Group[];
  wheelRadius: number;
  pedalPivot?: THREE.Group;
  headlightMat: THREE.MeshStandardMaterial;
  taillightMat: THREE.MeshStandardMaterial;
  sirenRedMat?: THREE.MeshStandardMaterial;
  sirenBlueMat?: THREE.MeshStandardMaterial;
  driverSeat: { x: number; y: number; z: number };
  passengerSeat: { x: number; y: number; z: number };
  maxSpeed: number;
  accel: number;
  turnRate: number;
  homePos: { x: number; y: number; z: number; yaw: number };
  dispose: () => void;
}

function addBox(
  parent: THREE.Object3D,
  w: number,
  h: number,
  d: number,
  x: number,
  y: number,
  z: number,
  mat: THREE.Material,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  cast = true
): THREE.Mesh {
  const m = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, h, d)), mat);
  m.position.set(x, y, z);
  m.castShadow = cast;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

function makePoliceTextTex(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#f5f7fb';
  ctx.fillRect(0, 0, 256, 64);
  ctx.fillStyle = '#153462';
  ctx.fillRect(0, 44, 256, 20);
  ctx.fillStyle = '#153462';
  ctx.font = 'bold 34px "Outfit", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('POLICE', 128, 25);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makeThinWheel(
  radius: number,
  tireThick: number,
  tireMat: THREE.Material,
  rimMat: THREE.Material,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  spokes = 4
): THREE.Group {
  const g = new THREE.Group();
  const tire = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(radius, tireThick, 8, 22)), tireMat);
  tire.rotation.y = Math.PI / 2;
  tire.castShadow = true;
  g.add(tire);
  const hub = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.055, 0.055, tireThick * 2.2, 8)), rimMat);
  hub.rotation.z = Math.PI / 2;
  g.add(hub);
  for (let i = 0; i < spokes; i++) {
    const spoke = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.018, radius * 1.92, 0.018)), rimMat);
    spoke.rotation.x = (i / spokes) * Math.PI;
    g.add(spoke);
  }
  return g;
}

export function buildCityVehicle(
  id: VehicleId,
  homePos: { x: number; y: number; z: number; yaw: number }
): CityVehicle {
  // Reuse the awesome existing voxel supercars directly!
  if (id === 'lambo' || id === 'thar' || id === 'bmw') {
    const car = buildVoxelCar(id, homePos);
    const maxBoost = id === 'lambo' ? 30.0 : id === 'bmw' ? 25.0 : 21.0;
    const wheelRadius = id === 'thar' ? 0.46 : id === 'bmw' ? 0.38 : 0.36;
    return {
      id,
      kind: 'car',
      label: car.label,
      accentColor: car.accentColor,
      group: car.group,
      tiltGroup: car.group,
      frontWheelPivots: car.frontWheelPivots,
      wheels: car.wheels,
      wheelRadius,
      headlightMat: car.headlightMat,
      taillightMat: car.taillightMat,
      driverSeat: car.driverSeat,
      passengerSeat: car.passengerSeat,
      maxSpeed: maxBoost,
      accel: car.accel * 1.25,
      turnRate: car.turnRate,
      homePos,
      dispose: car.dispose,
    };
  }

  const group = new THREE.Group();
  group.position.set(homePos.x, homePos.y, homePos.z);
  group.rotation.y = homePos.yaw;

  const tiltGroup = new THREE.Group();
  group.add(tiltGroup);

  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geos.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    mats.push(m);
    return m;
  };

  const tireMat = trackMat(new THREE.MeshStandardMaterial({ color: '#1b1e23', roughness: 0.9 }));
  const rimMat = trackMat(new THREE.MeshStandardMaterial({ color: '#d7dde5', roughness: 0.25, metalness: 0.8 }));
  const blackMat = trackMat(new THREE.MeshStandardMaterial({ color: '#181c22', roughness: 0.58, metalness: 0.22 }));
  const chromeMat = trackMat(new THREE.MeshStandardMaterial({ color: '#e6ecf2', roughness: 0.2, metalness: 0.88 }));
  const headlightMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#fff8dc', emissive: '#ffebaa', emissiveIntensity: 1.0, roughness: 0.2 })
  );
  const taillightMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#ff3b30', emissive: '#d6231a', emissiveIntensity: 0.85, roughness: 0.25 })
  );

  const frontWheelPivots: THREE.Group[] = [];
  const wheels: THREE.Group[] = [];

  if (id === 'police') {
    const navyMat = trackMat(new THREE.MeshStandardMaterial({ color: '#14305a', roughness: 0.34, metalness: 0.36 }));
    const whiteMat = trackMat(new THREE.MeshStandardMaterial({ color: '#f5f7fb', roughness: 0.32, metalness: 0.16 }));
    const glassMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#88b6d4',
        roughness: 0.16,
        metalness: 0.25,
        transparent: true,
        opacity: 0.45,
        depthWrite: false,
      })
    );
    const sirenRedMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#ff2e44', emissive: '#ff1f38', emissiveIntensity: 2.1, roughness: 0.2 })
    );
    const sirenBlueMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#298cff', emissive: '#1e7aff', emissiveIntensity: 2.1, roughness: 0.2 })
    );
    const decalTex = makePoliceTextTex();
    textures.push(decalTex);
    const decalMat = trackMat(new THREE.MeshStandardMaterial({ map: decalTex, roughness: 0.38 }));

    // Lower sedan body + navy hood/trunk + white doors
    addBox(tiltGroup, 2.0, 0.56, 4.42, 0, 0.58, 0, navyMat, trackGeo);
    addBox(tiltGroup, 2.02, 0.48, 1.98, 0, 0.62, -0.04, decalMat, trackGeo);
    addBox(tiltGroup, 1.9, 0.18, 1.44, 0, 0.88, 1.38, navyMat, trackGeo);
    addBox(tiltGroup, 1.88, 0.18, 0.96, 0, 0.88, -1.68, navyMat, trackGeo);
    // Chrome front push-bar bullbar
    addBox(tiltGroup, 1.15, 0.4, 0.12, 0, 0.56, 2.3, blackMat, trackGeo);
    addBox(tiltGroup, 0.1, 0.48, 0.16, -0.45, 0.56, 2.26, chromeMat, trackGeo, false);
    addBox(tiltGroup, 0.1, 0.48, 0.16, 0.45, 0.56, 2.26, chromeMat, trackGeo, false);
    // Interior seats & dash
    addBox(tiltGroup, 1.66, 0.2, 1.95, 0, 0.46, -0.1, blackMat, trackGeo, false);
    addBox(tiltGroup, 1.56, 0.22, 0.34, 0, 0.86, 0.72, blackMat, trackGeo, false);
    // Windshield, rear window, white cabin roof
    const ws = addBox(tiltGroup, 1.68, 0.64, 0.1, 0, 1.12, 0.62, glassMat, trackGeo, false);
    ws.rotation.x = -0.5;
    const rg = addBox(tiltGroup, 1.64, 0.58, 0.1, 0, 1.12, -1.1, glassMat, trackGeo, false);
    rg.rotation.x = 0.52;
    addBox(tiltGroup, 1.7, 0.12, 1.58, 0, 1.39, -0.24, whiteMat, trackGeo);
    [
      [-0.78, 0.42],
      [0.78, 0.42],
      [-0.78, -0.92],
      [0.78, -0.92],
    ].forEach(([px, pz]) => {
      addBox(tiltGroup, 0.1, 0.56, 0.1, px, 1.12, pz, blackMat, trackGeo, false);
    });
    // Rooftop Police Siren Lightbar
    addBox(tiltGroup, 1.24, 0.08, 0.28, 0, 1.48, -0.18, blackMat, trackGeo, false);
    addBox(tiltGroup, 0.46, 0.14, 0.24, -0.34, 1.56, -0.18, sirenRedMat, trackGeo, false);
    addBox(tiltGroup, 0.46, 0.14, 0.24, 0.34, 1.56, -0.18, sirenBlueMat, trackGeo, false);
    addBox(tiltGroup, 0.2, 0.13, 0.22, 0, 1.56, -0.18, whiteMat, trackGeo, false);
    // Headlights & Taillights
    addBox(tiltGroup, 0.46, 0.16, 0.1, -0.68, 0.68, 2.21, headlightMat, trackGeo, false);
    addBox(tiltGroup, 0.46, 0.16, 0.1, 0.68, 0.68, 2.21, headlightMat, trackGeo, false);
    addBox(tiltGroup, 0.54, 0.16, 0.1, -0.64, 0.7, -2.21, taillightMat, trackGeo, false);
    addBox(tiltGroup, 0.54, 0.16, 0.1, 0.64, 0.7, -2.21, taillightMat, trackGeo, false);

    // Wheels
    const radius = 0.39;
    [
      [-0.98, radius, 1.32, true],
      [0.98, radius, 1.32, true],
      [-0.98, radius, -1.32, false],
      [0.98, radius, -1.32, false],
    ].forEach(([wx, wy, wz, isFront]) => {
      const w = new THREE.Group();
      const tire = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(radius, radius, 0.28, 14)), tireMat);
      tire.rotation.z = Math.PI / 2;
      tire.castShadow = true;
      w.add(tire);
      const rim = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(radius * 0.58, radius * 0.58, 0.31, 10)), rimMat);
      rim.rotation.z = Math.PI / 2;
      w.add(rim);
      const spoke = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.32, radius * 0.96, 0.06)), rimMat);
      w.add(spoke);
      wheels.push(w);
      if (isFront) {
        const pivot = new THREE.Group();
        pivot.position.set(wx as number, wy as number, wz as number);
        pivot.add(w);
        tiltGroup.add(pivot);
        frontWheelPivots.push(pivot);
      } else {
        w.position.set(wx as number, wy as number, wz as number);
        tiltGroup.add(w);
      }
    });

    return {
      id,
      kind: 'car',
      label: 'Police Car',
      accentColor: '#298cff',
      group,
      tiltGroup,
      frontWheelPivots,
      wheels,
      wheelRadius: radius,
      headlightMat,
      taillightMat,
      sirenRedMat,
      sirenBlueMat,
      driverSeat: { x: -0.44, y: 0.32, z: -0.02 },
      passengerSeat: { x: 0.44, y: 0.32, z: -0.02 },
      maxSpeed: 28.0,
      accel: 15.0,
      turnRate: 2.15,
      homePos,
      dispose: () => {
        geos.forEach((g) => g.dispose());
        mats.forEach((m) => m.dispose());
        textures.forEach((t) => t.dispose());
      },
    };
  }

  if (id === 'bike') {
    const redMat = trackMat(new THREE.MeshStandardMaterial({ color: '#d83148', roughness: 0.28, metalness: 0.38 }));
    const seatMat = trackMat(new THREE.MeshStandardMaterial({ color: '#21242b', roughness: 0.85 }));
    const glassVisor = trackMat(
      new THREE.MeshStandardMaterial({ color: '#1b2738', roughness: 0.14, metalness: 0.55, transparent: true, opacity: 0.72 })
    );

    const r = 0.34;
    const frontPivot = new THREE.Group();
    frontPivot.position.set(0, r, 0.92);
    const frontW = makeThinWheel(r, 0.11, tireMat, rimMat, trackGeo, 5);
    frontPivot.add(frontW);
    // Front fork tubes + mudguard + handlebars + headlight attached to steering pivot
    const forkL = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.032, 0.032, 0.72, 8)), chromeMat);
    forkL.position.set(-0.14, 0.32, -0.14);
    forkL.rotation.x = -0.34;
    const forkR = forkL.clone();
    forkR.position.x = 0.14;
    const hbar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.025, 0.025, 0.88, 8)), blackMat);
    hbar.rotation.z = Math.PI / 2;
    hbar.position.set(0, 0.68, -0.26);
    const gripL = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.034, 0.034, 0.16, 8)), redMat);
    gripL.rotation.z = Math.PI / 2;
    gripL.position.set(-0.4, 0.68, -0.26);
    const gripR = gripL.clone();
    gripR.position.x = 0.4;
    const hLamp = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.13, 0.12)), headlightMat);
    hLamp.position.set(0, 0.54, 0.06);
    frontPivot.add(forkL, forkR, hbar, gripL, gripR, hLamp);
    tiltGroup.add(frontPivot);
    frontWheelPivots.push(frontPivot);
    wheels.push(frontW);

    const rearW = makeThinWheel(r, 0.125, tireMat, rimMat, trackGeo, 5);
    rearW.position.set(0, r, -0.88);
    tiltGroup.add(rearW);
    wheels.push(rearW);

    // Sculpted sportbike chassis, fairing, fuel tank & stepped two-seat saddle
    addBox(tiltGroup, 0.34, 0.38, 1.12, 0, 0.62, 0.05, blackMat, trackGeo);
    const fairing = addBox(tiltGroup, 0.44, 0.46, 0.72, 0, 0.82, 0.52, redMat, trackGeo);
    fairing.rotation.x = 0.25;
    const visor = addBox(tiltGroup, 0.36, 0.28, 0.06, 0, 1.12, 0.68, glassVisor, trackGeo, false);
    visor.rotation.x = -0.55;
    const tank = addBox(tiltGroup, 0.42, 0.28, 0.68, 0, 0.94, 0.18, redMat, trackGeo);
    tank.rotation.x = 0.08;
    // Driver & pillion seat
    addBox(tiltGroup, 0.32, 0.11, 0.58, 0, 0.84, -0.32, seatMat, trackGeo);
    const tail = addBox(tiltGroup, 0.32, 0.18, 0.64, 0, 0.96, -0.78, redMat, trackGeo);
    tail.rotation.x = 0.18;
    addBox(tiltGroup, 0.26, 0.07, 0.06, 0, 0.96, -1.12, taillightMat, trackGeo, false);
    // Chrome dual exhausts
    [-0.22, 0.22].forEach((ex) => {
      const pipe = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.045, 0.055, 0.82, 8)), chromeMat);
      pipe.rotation.x = Math.PI / 2 + 0.16;
      pipe.position.set(ex, 0.46, -0.56);
      tiltGroup.add(pipe);
    });
    // Swingarm
    addBox(tiltGroup, 0.3, 0.08, 0.68, 0, 0.38, -0.56, blackMat, trackGeo);

    return {
      id,
      kind: 'bike',
      label: 'Sport Bike',
      accentColor: '#e63950',
      group,
      tiltGroup,
      frontWheelPivots,
      wheels,
      wheelRadius: r,
      headlightMat,
      taillightMat,
      driverSeat: { x: 0, y: 0.72, z: -0.18 },
      passengerSeat: { x: 0, y: 0.82, z: -0.76 },
      maxSpeed: 32.0,
      accel: 19.0,
      turnRate: 2.65,
      homePos,
      dispose: () => {
        geos.forEach((g) => g.dispose());
        mats.forEach((m) => m.dispose());
      },
    };
  }

  // === CLASSIC MINT CITY BICYCLE ===
  const frameMat = trackMat(new THREE.MeshStandardMaterial({ color: '#39a99d', roughness: 0.36, metalness: 0.32 }));
  const leatherMat = trackMat(new THREE.MeshStandardMaterial({ color: '#7a4b2a', roughness: 0.82 }));
  const basketMat = trackMat(new THREE.MeshStandardMaterial({ color: '#c9a66b', roughness: 0.88 }));

  const r = 0.36;
  const frontPivot = new THREE.Group();
  frontPivot.position.set(0, r, 0.68);
  const fW = makeThinWheel(r, 0.045, tireMat, chromeMat, trackGeo, 6);
  frontPivot.add(fW);
  const stem = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.022, 0.025, 0.74, 8)), chromeMat);
  stem.position.set(0, 0.36, -0.06);
  stem.rotation.x = -0.18;
  const bar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.018, 0.018, 0.68, 8)), chromeMat);
  bar.rotation.z = Math.PI / 2;
  bar.position.set(0, 0.74, -0.14);
  const gripL = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.026, 0.026, 0.14, 8)), leatherMat);
  gripL.rotation.z = Math.PI / 2;
  gripL.position.set(-0.32, 0.74, -0.14);
  const gripR = gripL.clone();
  gripR.position.x = 0.32;
  // Cute woven front basket with pastel blooms
  const basket = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.32, 0.22, 0.22)), basketMat);
  basket.position.set(0, 0.56, 0.08);
  const flowerMat = trackMat(new THREE.MeshStandardMaterial({ color: '#f7a1b8', roughness: 0.7 }));
  const bloom1 = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(0.075, 0)), flowerMat);
  bloom1.position.set(-0.06, 0.7, 0.08);
  const bloom2 = bloom1.clone();
  bloom2.position.set(0.07, 0.7, 0.1);
  // Front lamp
  const lamp = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.045, 0.045, 0.08, 8)), headlightMat);
  lamp.rotation.x = Math.PI / 2;
  lamp.position.set(0, 0.42, 0.18);
  frontPivot.add(stem, bar, gripL, gripR, basket, bloom1, bloom2, lamp);
  tiltGroup.add(frontPivot);
  frontWheelPivots.push(frontPivot);
  wheels.push(fW);

  const rW = makeThinWheel(r, 0.045, tireMat, chromeMat, trackGeo, 6);
  rW.position.set(0, r, -0.68);
  tiltGroup.add(rW);
  wheels.push(rW);

  // Tubular diamond frame
  const addTube = (p1: [number, number, number], p2: [number, number, number], mat: THREE.Material, rad = 0.024) => {
    const v1 = new THREE.Vector3(...p1);
    const v2 = new THREE.Vector3(...p2);
    const len = v1.distanceTo(v2);
    const m = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(rad, rad, len, 8)), mat);
    m.position.copy(v1).add(v2).multiplyScalar(0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v2.clone().sub(v1).normalize());
    m.castShadow = true;
    tiltGroup.add(m);
  };
  addTube([0, 0.36, -0.06], [0, 0.92, -0.24], frameMat); // seat tube
  addTube([0, 0.88, -0.22], [0, 0.86, 0.56], frameMat); // top tube
  addTube([0, 0.36, -0.06], [0, 0.82, 0.56], frameMat); // down tube
  addTube([0, 0.36, -0.06], [0, r, -0.68], frameMat, 0.018); // chain stay
  addTube([0, 0.84, -0.22], [0, r, -0.68], frameMat, 0.018); // seat stay
  // Leather saddle + rear passenger carrier rack
  addBox(tiltGroup, 0.19, 0.06, 0.32, 0, 0.96, -0.24, leatherMat, trackGeo);
  addBox(tiltGroup, 0.24, 0.05, 0.46, 0, 0.78, -0.7, chromeMat, trackGeo);
  addBox(tiltGroup, 0.22, 0.05, 0.32, 0, 0.82, -0.7, leatherMat, trackGeo);
  addBox(tiltGroup, 0.12, 0.05, 0.04, 0, 0.76, -0.96, taillightMat, trackGeo, false);

  // Rotating pedal crank
  const pedalPivot = new THREE.Group();
  pedalPivot.position.set(0, 0.36, -0.06);
  const crank = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.03, 0.32, 0.03)), chromeMat);
  const pedL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.11, 0.03, 0.08)), blackMat);
  pedL.position.set(-0.08, -0.15, 0);
  const pedR = pedL.clone();
  pedR.position.set(0.08, 0.15, 0);
  pedalPivot.add(crank, pedL, pedR);
  tiltGroup.add(pedalPivot);

  return {
    id,
    kind: 'cycle',
    label: 'City Cycle',
    accentColor: '#39a99d',
    group,
    tiltGroup,
    frontWheelPivots,
    wheels,
    wheelRadius: r,
    pedalPivot,
    headlightMat,
    taillightMat,
    driverSeat: { x: 0, y: 0.86, z: -0.22 },
    passengerSeat: { x: 0, y: 0.76, z: -0.74 },
    maxSpeed: 12.5,
    accel: 9.2,
    turnRate: 2.85,
    homePos,
    dispose: () => {
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
    },
  };
}
