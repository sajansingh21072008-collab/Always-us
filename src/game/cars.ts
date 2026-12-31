import * as THREE from 'three';
import { CarId } from './types';

export interface VoxelCar {
  id: CarId;
  label: string;
  accentColor: string;
  group: THREE.Group;
  frontWheelPivots: THREE.Group[];
  wheels: THREE.Group[];
  headlightMat: THREE.MeshStandardMaterial;
  taillightMat: THREE.MeshStandardMaterial;
  driverSeat: { x: number; y: number; z: number };
  passengerSeat: { x: number; y: number; z: number };
  maxSpeed: number;
  accel: number;
  turnRate: number;
  homePos: { x: number; y: number; z: number; yaw: number };
  dispose: () => void;
}

function makeWheel(
  radius: number,
  width: number,
  tireMat: THREE.Material,
  rimMat: THREE.Material,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T
): THREE.Group {
  const g = new THREE.Group();
  const tire = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(radius, radius, width, 14)), tireMat);
  tire.rotation.z = Math.PI / 2;
  tire.castShadow = true;
  g.add(tire);
  const rim = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(radius * 0.58, radius * 0.58, width + 0.03, 10)), rimMat);
  rim.rotation.z = Math.PI / 2;
  g.add(rim);
  const spoke = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(width + 0.05, radius * 0.96, radius * 0.16)), rimMat);
  g.add(spoke);
  return g;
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

export function buildVoxelCar(
  id: CarId,
  homePos: { x: number; y: number; z: number; yaw: number }
): VoxelCar {
  const group = new THREE.Group();
  group.position.set(homePos.x, homePos.y, homePos.z);
  group.rotation.y = homePos.yaw;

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

  const tireMat = trackMat(new THREE.MeshStandardMaterial({ color: '#1b1e23', roughness: 0.92 }));
  const rimMat = trackMat(new THREE.MeshStandardMaterial({ color: '#cfd4dc', roughness: 0.3, metalness: 0.72 }));
  const trimBlackMat = trackMat(new THREE.MeshStandardMaterial({ color: '#181b21', roughness: 0.65, metalness: 0.18 }));
  const glassMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#a8cce0',
      roughness: 0.16,
      metalness: 0.25,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    })
  );
  const headlightMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#fff8de', emissive: '#ffebb0', emissiveIntensity: 0.85, roughness: 0.2 })
  );
  const taillightMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#ff3b30', emissive: '#d6231a', emissiveIntensity: 0.75, roughness: 0.25 })
  );
  const seatLeatherMat = trackMat(new THREE.MeshStandardMaterial({ color: '#2b2625', roughness: 0.82 }));
  const chromeMat = trackMat(new THREE.MeshStandardMaterial({ color: '#e4e8ee', roughness: 0.22, metalness: 0.82 }));

  const frontWheelPivots: THREE.Group[] = [];
  const wheels: THREE.Group[] = [];

  const mountWheels = (
    positions: [number, number, number, boolean][],
    radius: number,
    width: number
  ) => {
    positions.forEach(([wx, wy, wz, isFront]) => {
      const wheel = makeWheel(radius, width, tireMat, rimMat, trackGeo);
      wheels.push(wheel);
      if (isFront) {
        const pivot = new THREE.Group();
        pivot.position.set(wx, wy, wz);
        pivot.add(wheel);
        group.add(pivot);
        frontWheelPivots.push(pivot);
      } else {
        wheel.position.set(wx, wy, wz);
        group.add(wheel);
      }
    });
  };

  let label = 'Lamborghini';
  let accentColor = '#f2be22';
  let driverSeat = { x: -0.44, y: 0.28, z: -0.1 };
  let passengerSeat = { x: 0.44, y: 0.28, z: -0.1 };
  let maxSpeed = 16.5;
  let accel = 11.5;
  let turnRate = 2.0;

  if (id === 'lambo') {
    label = 'Lamborghini';
    accentColor = '#f2be22';
    maxSpeed = 19.5;
    accel = 13.5;
    turnRate = 2.25;
    driverSeat = { x: -0.44, y: 0.24, z: -0.05 };
    passengerSeat = { x: 0.44, y: 0.24, z: -0.05 };

    const bodyMat = trackMat(new THREE.MeshStandardMaterial({ color: '#f2be22', roughness: 0.26, metalness: 0.45 }));
    // Low-slung wedge chassis
    addBox(group, 2.04, 0.4, 4.3, 0, 0.42, 0, bodyMat, trackGeo);
    // Low sculpted splitter & nose wedge
    addBox(group, 2.06, 0.12, 0.65, 0, 0.22, 1.98, trimBlackMat, trackGeo);
    const nose = addBox(group, 1.92, 0.28, 1.25, 0, 0.46, 1.62, bodyMat, trackGeo);
    nose.rotation.x = 0.22;
    // Side intake scoops
    addBox(group, 0.14, 0.34, 1.15, -1.0, 0.56, -0.58, trimBlackMat, trackGeo, false);
    addBox(group, 0.14, 0.34, 1.15, 1.0, 0.56, -0.58, trimBlackMat, trackGeo, false);
    // Interior seats & dashboard
    addBox(group, 1.66, 0.22, 1.38, 0, 0.38, -0.1, seatLeatherMat, trackGeo, false);
    addBox(group, 1.56, 0.24, 0.34, 0, 0.72, 0.76, trimBlackMat, trackGeo, false);
    // Sleek raked glass windshield & low roof canopy
    const windshield = addBox(group, 1.72, 0.62, 0.1, 0, 0.88, 0.68, glassMat, trackGeo, false);
    windshield.rotation.x = -0.68;
    addBox(group, 1.64, 0.1, 1.28, 0, 1.08, -0.18, trimBlackMat, trackGeo);
    addBox(group, 0.1, 0.48, 0.1, -0.8, 0.86, 0.42, trimBlackMat, trackGeo, false);
    addBox(group, 0.1, 0.48, 0.1, 0.8, 0.86, 0.42, trimBlackMat, trackGeo, false);
    // Engine deck louvers
    addBox(group, 1.52, 0.14, 1.05, 0, 0.7, -1.42, trimBlackMat, trackGeo, false);
    // Aggressive rear spoiler wing
    addBox(group, 2.08, 0.08, 0.42, 0, 1.06, -1.96, trimBlackMat, trackGeo);
    addBox(group, 0.1, 0.36, 0.2, -0.68, 0.84, -1.92, trimBlackMat, trackGeo, false);
    addBox(group, 0.1, 0.36, 0.2, 0.68, 0.84, -1.92, trimBlackMat, trackGeo, false);
    // Rear diffuser + dual exhaust
    addBox(group, 1.84, 0.2, 0.16, 0, 0.3, -2.14, trimBlackMat, trackGeo, false);
    addBox(group, 0.2, 0.12, 0.12, -0.26, 0.32, -2.2, chromeMat, trackGeo, false);
    addBox(group, 0.2, 0.12, 0.12, 0.26, 0.32, -2.2, chromeMat, trackGeo, false);
    // Angular LED headlights & Y-style taillights
    addBox(group, 0.48, 0.1, 0.08, -0.66, 0.52, 2.15, headlightMat, trackGeo, false);
    addBox(group, 0.48, 0.1, 0.08, 0.66, 0.52, 2.15, headlightMat, trackGeo, false);
    addBox(group, 0.52, 0.1, 0.08, -0.64, 0.56, -2.15, taillightMat, trackGeo, false);
    addBox(group, 0.52, 0.1, 0.08, 0.64, 0.56, -2.15, taillightMat, trackGeo, false);
    // Wing mirrors
    addBox(group, 0.22, 0.1, 0.16, -1.06, 0.72, 0.56, bodyMat, trackGeo, false);
    addBox(group, 0.22, 0.1, 0.16, 1.06, 0.72, 0.56, bodyMat, trackGeo, false);

    mountWheels(
      [
        [-0.98, 0.36, 1.32, true],
        [0.98, 0.36, 1.32, true],
        [-1.0, 0.38, -1.32, false],
        [1.0, 0.38, -1.32, false],
      ],
      0.36,
      0.32
    );
  } else if (id === 'thar') {
    label = 'Thar';
    accentColor = '#c42e2e';
    maxSpeed = 14.5;
    accel = 10.0;
    turnRate = 1.95;
    driverSeat = { x: -0.45, y: 0.48, z: 0.05 };
    passengerSeat = { x: 0.45, y: 0.48, z: 0.05 };

    const bodyMat = trackMat(new THREE.MeshStandardMaterial({ color: '#c42e2e', roughness: 0.45, metalness: 0.25 }));
    // High boxy rugged off-road chassis
    addBox(group, 1.96, 0.68, 3.85, 0, 0.84, 0, bodyMat, trackGeo);
    // Raised hood
    addBox(group, 1.66, 0.24, 1.32, 0, 1.16, 1.12, bodyMat, trackGeo);
    // Bold matte-black front bumper & classic vertical grille slats
    addBox(group, 2.08, 0.26, 0.34, 0, 0.58, 1.96, trimBlackMat, trackGeo);
    addBox(group, 1.24, 0.46, 0.12, 0, 0.9, 1.9, trimBlackMat, trackGeo, false);
    for (let i = -2; i <= 2; i++) {
      addBox(group, 0.09, 0.42, 0.14, i * 0.2, 0.9, 1.92, bodyMat, trackGeo, false);
    }
    // Chunky matte-black fender flares
    addBox(group, 2.24, 0.2, 0.98, 0, 0.72, 1.22, trimBlackMat, trackGeo);
    addBox(group, 2.24, 0.2, 0.98, 0, 0.72, -1.16, trimBlackMat, trackGeo);
    // Classic round-style headlights
    addBox(group, 0.26, 0.24, 0.1, -0.68, 0.92, 1.94, headlightMat, trackGeo, false);
    addBox(group, 0.26, 0.24, 0.1, 0.68, 0.92, 1.94, headlightMat, trackGeo, false);
    // Interior seats & dashboard
    addBox(group, 1.64, 0.22, 1.85, 0, 0.66, -0.15, seatLeatherMat, trackGeo, false);
    addBox(group, 1.56, 0.28, 0.3, 0, 1.16, 0.54, trimBlackMat, trackGeo, false);
    // Upright windshield & removable matte-black hardtop roof
    addBox(group, 1.72, 0.68, 0.1, 0, 1.52, 0.54, glassMat, trackGeo, false);
    addBox(group, 1.92, 0.14, 2.15, 0, 1.9, -0.52, trimBlackMat, trackGeo);
    // Corner roll-bar pillars
    [
      [-0.86, 0.5],
      [0.86, 0.5],
      [-0.86, -1.5],
      [0.86, -1.5],
    ].forEach(([px, pz]) => {
      addBox(group, 0.12, 0.72, 0.12, px, 1.52, pz, trimBlackMat, trackGeo);
    });
    // Rear roof rack rail bars
    addBox(group, 1.55, 0.07, 0.08, 0, 2.02, -0.15, chromeMat, trackGeo, false);
    addBox(group, 1.55, 0.07, 0.08, 0, 2.02, -0.92, chromeMat, trackGeo, false);
    // Signature rear-mounted spare tire
    const spare = makeWheel(0.42, 0.26, tireMat, rimMat, trackGeo);
    spare.rotation.y = Math.PI / 2;
    spare.position.set(0, 1.04, -2.04);
    group.add(spare);
    // Rear bumper & square taillights
    addBox(group, 2.04, 0.24, 0.28, 0, 0.56, -1.96, trimBlackMat, trackGeo);
    addBox(group, 0.24, 0.26, 0.1, -0.74, 0.92, -1.94, taillightMat, trackGeo, false);
    addBox(group, 0.24, 0.26, 0.1, 0.74, 0.92, -1.94, taillightMat, trackGeo, false);

    mountWheels(
      [
        [-1.02, 0.46, 1.22, true],
        [1.02, 0.46, 1.22, true],
        [-1.02, 0.46, -1.16, false],
        [1.02, 0.46, -1.16, false],
      ],
      0.46,
      0.34
    );
  } else {
    label = 'BMW';
    accentColor = '#2563b0';
    maxSpeed = 17.5;
    accel = 12.0;
    turnRate = 2.1;
    driverSeat = { x: -0.44, y: 0.32, z: -0.02 };
    passengerSeat = { x: 0.44, y: 0.32, z: -0.02 };

    const bodyMat = trackMat(new THREE.MeshStandardMaterial({ color: '#1f5396', roughness: 0.28, metalness: 0.48 }));
    // Refined sporty sedan lower body
    addBox(group, 1.98, 0.56, 4.35, 0, 0.58, 0, bodyMat, trackGeo);
    // Sculpted long hood + subtle trunk lip spoiler
    addBox(group, 1.88, 0.18, 1.48, 0, 0.88, 1.32, bodyMat, trackGeo);
    addBox(group, 1.86, 0.16, 0.9, 0, 0.88, -1.66, bodyMat, trackGeo);
    addBox(group, 1.88, 0.08, 0.22, 0, 0.98, -2.06, trimBlackMat, trackGeo, false);
    // Iconic twin-kidney front grille with chrome surround
    addBox(group, 0.42, 0.28, 0.12, -0.26, 0.62, 2.16, chromeMat, trackGeo, false);
    addBox(group, 0.34, 0.22, 0.14, -0.26, 0.62, 2.17, trimBlackMat, trackGeo, false);
    addBox(group, 0.42, 0.28, 0.12, 0.26, 0.62, 2.16, chromeMat, trackGeo, false);
    addBox(group, 0.34, 0.22, 0.14, 0.26, 0.62, 2.17, trimBlackMat, trackGeo, false);
    // Front lower sport bumper intake
    addBox(group, 1.86, 0.18, 0.18, 0, 0.36, 2.12, trimBlackMat, trackGeo, false);
    // Angel-eye headlights & sleek taillights
    addBox(group, 0.44, 0.16, 0.1, -0.7, 0.68, 2.16, headlightMat, trackGeo, false);
    addBox(group, 0.44, 0.16, 0.1, 0.7, 0.68, 2.16, headlightMat, trackGeo, false);
    addBox(group, 0.56, 0.16, 0.1, -0.64, 0.7, -2.16, taillightMat, trackGeo, false);
    addBox(group, 0.56, 0.16, 0.1, 0.64, 0.7, -2.16, taillightMat, trackGeo, false);
    // Dual chrome exhaust tips
    addBox(group, 0.18, 0.1, 0.12, -0.58, 0.32, -2.2, chromeMat, trackGeo, false);
    addBox(group, 0.18, 0.1, 0.12, 0.58, 0.32, -2.2, chromeMat, trackGeo, false);
    // Cabin interior seats & dashboard
    addBox(group, 1.66, 0.2, 1.95, 0, 0.46, -0.1, seatLeatherMat, trackGeo, false);
    addBox(group, 1.56, 0.22, 0.34, 0, 0.86, 0.72, trimBlackMat, trackGeo, false);
    // Translucent windshield, rear glass, slim pillars & metallic roof
    const ws = addBox(group, 1.68, 0.62, 0.1, 0, 1.12, 0.62, glassMat, trackGeo, false);
    ws.rotation.x = -0.52;
    const rg = addBox(group, 1.64, 0.56, 0.1, 0, 1.12, -1.1, glassMat, trackGeo, false);
    rg.rotation.x = 0.54;
    addBox(group, 1.68, 0.1, 1.55, 0, 1.38, -0.24, bodyMat, trackGeo);
    [
      [-0.78, 0.42],
      [0.78, 0.42],
      [-0.78, -0.92],
      [0.78, -0.92],
    ].forEach(([px, pz]) => {
      addBox(group, 0.1, 0.54, 0.1, px, 1.12, pz, trimBlackMat, trackGeo, false);
    });
    // Side mirrors
    addBox(group, 0.22, 0.11, 0.16, -1.04, 0.94, 0.5, bodyMat, trackGeo, false);
    addBox(group, 0.22, 0.11, 0.16, 1.04, 0.94, 0.5, bodyMat, trackGeo, false);

    mountWheels(
      [
        [-0.96, 0.38, 1.3, true],
        [0.96, 0.38, 1.3, true],
        [-0.96, 0.38, -1.32, false],
        [0.96, 0.38, -1.32, false],
      ],
      0.38,
      0.28
    );
  }

  return {
    id,
    label,
    accentColor,
    group,
    frontWheelPivots,
    wheels,
    headlightMat,
    taillightMat,
    driverSeat,
    passengerSeat,
    maxSpeed,
    accel,
    turnRate,
    homePos,
    dispose: () => {
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
    },
  };
}
