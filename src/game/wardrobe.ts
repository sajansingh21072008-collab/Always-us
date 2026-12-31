import * as THREE from 'three';

export interface DressingAlmiraResult {
  group: THREE.Group;
  standSpot: { x: number; z: number; rotY: number };
  update: (dt: number, elapsed: number, open: boolean, lightsOn: boolean) => void;
  dispose: () => void;
}

function makePlaqueTexture(title: string, subtitle: string, bg: string, fg: string, border: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 320;
  c.height = 84;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 320, 84);
  ctx.strokeStyle = border;
  ctx.lineWidth = 6;
  ctx.strokeRect(5, 5, 310, 74);
  ctx.strokeStyle = border;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(11, 11, 298, 62);
  ctx.fillStyle = fg;
  ctx.font = '700 28px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, 160, 33);
  ctx.globalAlpha = 0.85;
  ctx.font = '600 15px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(subtitle, 160, 58);
  ctx.globalAlpha = 1;
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Builds an ultra-detailed, animated luxury 3D Boutique Dressing Almira
 * oriented locally facing +Z (front double doors on +Z).
 * Zero PointLights and zero MeshPhysicalMaterial for fast smooth frames.
 */
export function buildDressingAlmira(
  kind: 'boy' | 'girl',
  worldX: number,
  worldZ: number,
  rotY: number
): DressingAlmiraResult {
  const group = new THREE.Group();
  group.position.set(worldX, 0, worldZ);
  group.rotation.y = rotY;

  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];
  const texs: THREE.Texture[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geos.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    mats.push(m);
    return m;
  };

  // Distinct bespoke palettes: His (walnut + brushed brass) & Hers (pearl blush ivory + rose gold)
  const isGirl = kind === 'girl';
  const bodyMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: isGirl ? '#f5eae6' : '#4a3326',
      roughness: isGirl ? 0.46 : 0.58,
      metalness: 0.04,
    })
  );
  const trimMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: isGirl ? '#e5cfc8' : '#352318',
      roughness: 0.52,
      metalness: 0.06,
    })
  );
  const interiorMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: isGirl ? '#efe1dc' : '#3c291e',
      roughness: 0.72,
      metalness: 0.03,
    })
  );
  const backPanelMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: isGirl ? '#f7efeb' : '#443024',
      roughness: 0.76,
      metalness: 0.02,
    })
  );
  const hardwareMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: isGirl ? '#e3b0a6' : '#d8b464',
      roughness: 0.22,
      metalness: 0.88,
    })
  );
  const chromeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#e5ebf2',
      roughness: 0.16,
      metalness: 0.9,
    })
  );
  const mirrorMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#e2f0f8',
      roughness: 0.08,
      metalness: 0.86,
      emissive: isGirl ? '#e8dbe2' : '#c9dceb',
      emissiveIntensity: 0.16,
    })
  );
  const ledStripMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#fff8ee',
      emissive: isGirl ? '#ffd9cf' : '#ffdda0',
      emissiveIntensity: 1.15,
      roughness: 0.22,
    })
  );
  const bulbMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#fffaf0',
      emissive: isGirl ? '#ffe1d6' : '#ffe3ad',
      emissiveIntensity: 1.05,
      roughness: 0.18,
    })
  );
  const glassShelfMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#e4f3f7',
      transparent: true,
      opacity: 0.42,
      roughness: 0.12,
      metalness: 0.18,
    })
  );
  const velvetMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: isGirl ? '#d89aa7' : '#35495e',
      roughness: 0.88,
      metalness: 0.02,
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
    cast = true
  ) => {
    const m = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, h, d)), mat);
    m.position.set(x, y, z);
    m.castShadow = cast;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  };

  // === OUTER CARCASS (W=2.24, H=2.76, D=0.88) ===
  const W = 2.24;
  const H = 2.76;
  const D = 0.88;
  const wallT = 0.09;

  // Recessed base plinth + gold kickplate strip
  addBox(group, W - 0.06, 0.14, D - 0.08, 0, 0.07, -0.02, trimMat);
  addBox(group, W - 0.04, 0.035, 0.02, 0, 0.035, D / 2 - 0.045, hardwareMat, false);
  // Bottom interior deck
  addBox(group, W, 0.08, D, 0, 0.18, 0, bodyMat);
  // Fluted boutique back panel
  addBox(group, W, H, 0.08, 0, 0.18 + H / 2 - 0.04, -D / 2 + 0.04, backPanelMat);
  for (let fx = -0.96; fx <= 0.96; fx += 0.24) {
    addBox(group, 0.03, H - 0.16, 0.02, fx, 0.18 + H / 2 - 0.04, -D / 2 + 0.09, trimMat, false);
  }
  // Left & Right side walls with decorative outer trim bars
  addBox(group, wallT, H, D, -W / 2 + wallT / 2, 0.14 + H / 2, 0, bodyMat);
  addBox(group, wallT, H, D, W / 2 - wallT / 2, 0.14 + H / 2, 0, bodyMat);
  addBox(group, 0.03, H - 0.16, 0.04, -W / 2 + 0.03, 0.14 + H / 2, D / 2 - 0.01, hardwareMat, false);
  addBox(group, 0.03, H - 0.16, 0.04, W / 2 - 0.03, 0.14 + H / 2, D / 2 - 0.01, hardwareMat, false);

  // Top deck + Stepped luxury crown molding cornice + downlight LED bar
  addBox(group, W + 0.08, 0.1, D + 0.06, 0, 0.14 + H + 0.03, 0.01, bodyMat);
  addBox(group, W + 0.2, 0.12, D + 0.16, 0, 0.14 + H + 0.14, 0.04, trimMat);
  addBox(group, W + 0.24, 0.045, D + 0.2, 0, 0.14 + H + 0.22, 0.05, hardwareMat, false);
  addBox(group, W - 0.24, 0.025, 0.06, 0, 0.14 + H + 0.08, D / 2 + 0.08, ledStripMat, false);

  // Strict Ownership Brass/Rose-Gold Plaque
  const plaqueTex = makePlaqueTexture(
    isGirl ? 'HERS ALMIRA' : 'HIS ALMIRA',
    isGirl ? 'GIRL ONLY' : 'BOY ONLY',
    isGirl ? '#3a2228' : '#1d1612',
    isGirl ? '#f9d8d2' : '#f4d996',
    isGirl ? '#dfa89f' : '#c9a35a'
  );
  texs.push(plaqueTex);
  const plaque = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(1.06, 0.27)),
    trackMat(new THREE.MeshStandardMaterial({ map: plaqueTex, roughness: 0.3, metalness: 0.32 }))
  );
  plaque.position.set(0, 0.14 + H + 0.15, D / 2 + 0.13);
  group.add(plaque);

  // Center vertical divider inside almira
  addBox(group, 0.06, H - 0.1, D - 0.14, 0.24, 0.14 + H / 2, -0.02, bodyMat, false);

  // Interior LED strips (top + vertical left/right accent strips)
  const innerLed = addBox(group, W - 0.32, 0.032, 0.05, 0, 0.14 + H - 0.06, D / 2 - 0.12, ledStripMat, false);
  addBox(group, 0.022, H - 0.32, 0.028, -W / 2 + 0.11, 0.14 + H / 2, D / 2 - 0.11, ledStripMat, false);
  addBox(group, 0.022, H - 0.32, 0.028, W / 2 - 0.11, 0.14 + H / 2, D / 2 - 0.11, ledStripMat, false);

  // === LEFT BAY: DOUBLE HANGING RAILS + LAYERED 3D BOUTIQUE GARMENTS ===
  const rodGeo = trackGeo(new THREE.CylinderGeometry(0.024, 0.024, 1.2, 10));
  const topRod = new THREE.Mesh(rodGeo, chromeMat);
  topRod.rotation.z = Math.PI / 2;
  topRod.position.set(-0.39, 2.38, 0.02);
  group.add(topRod);

  // Lower rail for trousers / kurtis / cropped tops (Boy gets pants rack, Girl gets skirt/top rack!)
  const lowRod = new THREE.Mesh(rodGeo, chromeMat);
  lowRod.rotation.z = Math.PI / 2;
  lowRod.position.set(-0.39, 1.22, 0.06);
  group.add(lowRod);

  // Top luggage / hatbox shelf with round couture hatboxes (Hers) or leather cases (His)
  addBox(group, 1.2, 0.05, D - 0.16, -0.39, 2.54, -0.02, interiorMat, false);
  if (isGirl) {
    [
      { x: -0.74, r: 0.18, h: 0.18, col: '#f2bac9' },
      { x: -0.34, r: 0.15, h: 0.16, col: '#e3d5f0' },
      { x: -0.02, r: 0.14, h: 0.14, col: '#faf1e6' },
    ].forEach((hb) => {
      const bm = trackMat(new THREE.MeshStandardMaterial({ color: hb.col, roughness: 0.82 }));
      const hatbox = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(hb.r, hb.r, hb.h, 14)), bm);
      hatbox.position.set(hb.x, 2.565 + hb.h / 2, -0.03);
      group.add(hatbox);
      const ribbon = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(hb.r + 0.008, hb.r + 0.008, 0.03, 14)), hardwareMat);
      ribbon.position.set(hb.x, 2.565 + hb.h * 0.72, -0.03);
      group.add(ribbon);
    });
  } else {
    [
      { x: -0.68, col: '#2c3d52' },
      { x: -0.1, col: '#695240' },
    ].forEach((bx) => {
      const bm = trackMat(new THREE.MeshStandardMaterial({ color: bx.col, roughness: 0.65 }));
      addBox(group, 0.46, 0.2, 0.42, bx.x, 2.66, -0.04, bm, false);
      addBox(group, 0.14, 0.03, 0.04, bx.x, 2.66, 0.18, hardwareMat, false);
    });
  }

  // Upper Hanging Garments (layered shoulders + sculpted body + flared lehenga/saree drape!)
  const upperGarments = isGirl
    ? [
        { col: '#b82546', h: 0.96, flare: true, trim: true }, // crimson saree
        { col: '#ef9db2', h: 0.62, flare: false, trim: false }, // blush crop shirt
        { col: '#187158', h: 1.0, flare: true, trim: true }, // emerald lehenga
        { col: '#f4ebe1', h: 0.68, flare: false, trim: false }, // ivory blouse
        { col: '#3a68a8', h: 0.92, flare: true, trim: true }, // royal drape
        { col: '#c19fe6', h: 0.72, flare: false, trim: false }, // lavender top
      ]
    : [
        { col: '#f5f2ed', h: 0.84, flare: false, trim: false }, // crisp shirt
        { col: '#1e3556', h: 0.92, flare: false, trim: false }, // navy blazer
        { col: '#7c1f34', h: 0.94, flare: false, trim: true }, // burgundy kurta
        { col: '#22242a', h: 0.9, flare: false, trim: false }, // black jacket
        { col: '#7baed4', h: 0.82, flare: false, trim: false }, // sky shirt
        { col: '#4f7f70', h: 0.8, flare: false, trim: false }, // sage overshirt
      ];

  upperGarments.forEach((g, idx) => {
    const gx = -0.84 + idx * 0.182;
    const hook = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.018, 0.1, 0.018)), chromeMat);
    hook.position.set(gx, 2.34, 0.02);
    group.add(hook);
    const bar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.036, 0.038, 0.36)), hardwareMat);
    bar.position.set(gx, 2.28, 0.02);
    group.add(bar);
    const gMat = trackMat(new THREE.MeshStandardMaterial({ color: g.col, roughness: 0.8 }));
    const body = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.072, g.h, 0.4)), gMat);
    body.position.set(gx, 2.26 - g.h / 2, 0.02);
    group.add(body);
    if (g.flare) {
      const skirt = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.095, g.h * 0.42, 0.46)), gMat);
      skirt.position.set(gx, 2.26 - g.h + g.h * 0.21, 0.02);
      group.add(skirt);
    }
    if (g.trim) {
      const zari = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.1, 0.065, 0.47)), hardwareMat);
      zari.position.set(gx, 2.26 - g.h + 0.055, 0.02);
      group.add(zari);
    }
  });

  // Lower Rail Pants / Drapes
  const lowerColors = isGirl ? ['#f0dccb', '#5d84b0', '#23262e', '#d9a4a8', '#9eb8a6'] : ['#1f2836', '#5a6b7c', '#c8b69e', '#2a2d33', '#3b506b'];
  lowerColors.forEach((col, i) => {
    const px = -0.78 + i * 0.195;
    const pm = trackMat(new THREE.MeshStandardMaterial({ color: col, roughness: 0.84 }));
    addBox(group, 0.065, 0.5, 0.32, px, 0.96, 0.06, pm, false);
  });

  // Lower boutique shoe rack (3 pairs of 3D shoes/heels)
  addBox(group, 1.2, 0.045, D - 0.18, -0.39, 0.48, -0.02, trimMat, false);
  const shoeColors = isGirl ? ['#dfb068', '#d45a79', '#f7ecec'] : ['#291f19', '#f0ece6', '#4a5568'];
  shoeColors.forEach((sc, i) => {
    const sMat = trackMat(new THREE.MeshStandardMaterial({ color: sc, roughness: 0.38, metalness: 0.15 }));
    const sx = -0.76 + i * 0.37;
    [-0.085, 0.085].forEach((ox) => {
      addBox(group, 0.1, 0.08, 0.22, sx + ox, 0.545, 0.05, sMat, false);
      if (isGirl) {
        addBox(group, 0.04, 0.065, 0.04, sx + ox, 0.535, -0.05, hardwareMat, false); // tiny heel
      }
    });
  });

  // === RIGHT BAY: GLASS ACCESSORY DECK, PERFUMES, WATCHES, HANDBAGS & DRAWERS ===
  // Top shelf: Designer handbags (Hers) or Caps & Travel pouches (His)
  addBox(group, 0.72, 0.045, D - 0.18, 0.62, 2.24, -0.02, interiorMat, false);
  if (isGirl) {
    const bagCols = ['#e68fa2', '#f3e3d3', '#3b242c'];
    bagCols.forEach((bc, i) => {
      const bm = trackMat(new THREE.MeshStandardMaterial({ color: bc, roughness: 0.42, metalness: 0.12 }));
      const bx = 0.4 + i * 0.22;
      addBox(group, 0.16, 0.16, 0.11, bx, 2.34, 0.06, bm, false);
      const handle = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.055, 0.012, 6, 12, Math.PI)), hardwareMat);
      handle.position.set(bx, 2.42, 0.06);
      group.add(handle);
    });
  } else {
    const caseCols = ['#2e3a48', '#6b4f3a'];
    caseCols.forEach((cc, i) => {
      const cm = trackMat(new THREE.MeshStandardMaterial({ color: cc, roughness: 0.58 }));
      addBox(group, 0.24, 0.13, 0.24, 0.48 + i * 0.28, 2.33, 0.02, cm, false);
    });
  }

  // Mid shelf: Folded luxury stacks
  addBox(group, 0.72, 0.045, D - 0.18, 0.62, 1.72, -0.02, interiorMat, false);
  const stackCols = isGirl ? ['#f0a3b5', '#faf3eb', '#c6a5e8'] : ['#3d6e8f', '#d7cdb8', '#1f2a3c'];
  stackCols.forEach((col, j) => {
    const fm = trackMat(new THREE.MeshStandardMaterial({ color: col, roughness: 0.86 }));
    addBox(group, 0.48, 0.088, 0.36, 0.62, 1.785 + j * 0.095, -0.02, fm, false);
  });

  // Glass-topped Jewelry / Watch / Perfume Showcase Deck (y = 1.18)
  addBox(group, 0.72, 0.032, D - 0.18, 0.62, 1.18, -0.02, glassShelfMat, false);
  addBox(group, 0.72, 0.025, 0.03, 0.62, 1.18, D / 2 - 0.11, hardwareMat, false);

  // Velvet organizer tray on y = 0.82
  addBox(group, 0.72, 0.05, D - 0.18, 0.62, 0.82, -0.02, interiorMat, false);
  addBox(group, 0.52, 0.055, 0.32, 0.62, 0.875, 0.06, velvetMat, false);

  // Perfume bottles & bangles / watches on showcase glass deck
  const bottleCols = isGirl ? ['#f7b5c6', '#ffe4b5', '#d5c6f0'] : ['#7aa6c2', '#c8a972', '#2f3e4f'];
  bottleCols.forEach((col, i) => {
    const bm = trackMat(new THREE.MeshStandardMaterial({ color: col, roughness: 0.18, metalness: 0.25 }));
    const bx = 0.44 + i * 0.16;
    const bottle = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.042, 0.045, 0.13, 10)), bm);
    bottle.position.set(bx, 1.265, 0.05);
    group.add(bottle);
    const cap = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.022, 0.022, 0.045, 8)), hardwareMat);
    cap.position.set(bx, 1.35, 0.05);
    group.add(cap);
  });
  // Watches / jewelry rings sitting inside velvet tray
  [-0.14, 0, 0.14].forEach((ox) => {
    const ring = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.042, 0.012, 8, 12)), hardwareMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(0.62 + ox, 0.915, 0.06);
    group.add(ring);
  });

  // Bottom 3 soft-close drawers with brass bar pulls
  [0.29, 0.49, 0.69].forEach((dy) => {
    addBox(group, 0.68, 0.175, 0.055, 0.62, dy, D / 2 - 0.05, trimMat, false);
    addBox(group, 0.24, 0.026, 0.045, 0.62, dy, D / 2 - 0.005, hardwareMat, false);
  });

  // === TWIN ANIMATED HINGED DOUBLE DOORS WITH HOLLYWOOD VANITY BULBS ===
  const doorH = H - 0.12;
  const doorW = (W - 0.18) / 2;
  const doorLeftPivot = new THREE.Group();
  doorLeftPivot.position.set(-W / 2 + 0.09, 0.14 + doorH / 2 + 0.06, D / 2);
  group.add(doorLeftPivot);

  const doorRightPivot = new THREE.Group();
  doorRightPivot.position.set(W / 2 - 0.09, 0.14 + doorH / 2 + 0.06, D / 2);
  group.add(doorRightPivot);

  const bulbGeo = trackGeo(new THREE.SphereGeometry(0.028, 8, 6));
  const addHollywoodBulbs = (parent: THREE.Object3D, cx: number, z: number, mw: number, mh: number) => {
    const halfW = mw / 2 + 0.04;
    const halfH = mh / 2 + 0.02;
    for (let i = -3; i <= 3; i++) {
      const by = (i / 3) * halfH;
      const bL = new THREE.Mesh(bulbGeo, bulbMat);
      bL.position.set(cx - halfW, by, z);
      parent.add(bL);
      const bR = new THREE.Mesh(bulbGeo, bulbMat);
      bR.position.set(cx + halfW, by, z);
      parent.add(bR);
    }
    [-halfW * 0.5, 0, halfW * 0.5].forEach((bx) => {
      const bT = new THREE.Mesh(bulbGeo, bulbMat);
      bT.position.set(cx + bx, halfH + 0.02, z);
      parent.add(bT);
    });
  };

  const buildDoorLeaf = (pivot: THREE.Group, dir: 1 | -1, withOuterMirror: boolean) => {
    const lx = dir * (doorW / 2);
    // Main shaker door slab
    addBox(pivot, doorW - 0.02, doorH, 0.06, lx, 0, -0.02, bodyMat, true);
    // Decorative recessed shaker frame rails
    addBox(pivot, doorW - 0.14, 0.055, 0.03, lx, doorH / 2 - 0.12, 0.02, trimMat, false);
    addBox(pivot, doorW - 0.14, 0.055, 0.03, lx, -doorH / 2 + 0.12, 0.02, trimMat, false);
    // Full-length Hollywood bulb backlit vanity mirror on outer face
    if (withOuterMirror) {
      addBox(pivot, doorW - 0.22, doorH - 0.4, 0.02, lx, 0, 0.015, ledStripMat, false);
      const mir = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(doorW - 0.28, doorH - 0.46, 0.028)), mirrorMat);
      mir.position.set(lx, 0, 0.024);
      pivot.add(mir);
      addHollywoodBulbs(pivot, lx, 0.036, doorW - 0.28, doorH - 0.46);
    }
    // Tall luxury vertical brass/rose-gold handle bar
    const hx = dir * (doorW - 0.12);
    const handle = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.034, 0.78, 0.068)), hardwareMat);
    handle.position.set(hx, -0.05, 0.052);
    pivot.add(handle);
    // Inner Hollywood vanity mirror on right door (gleams brightly when opened!)
    if (!withOuterMirror) {
      const innerMir = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(doorW - 0.34, doorH - 0.56, 0.02)), mirrorMat);
      innerMir.position.set(lx, 0.04, -0.058);
      pivot.add(innerMir);
      addHollywoodBulbs(pivot, lx, -0.072, doorW - 0.34, doorH - 0.56);
    }
  };
  buildDoorLeaf(doorLeftPivot, 1, true);
  buildDoorLeaf(doorRightPivot, -1, false);

  // === PLUSH OVAL DRESSING RUG (on floor directly beneath standSpot) ===
  const rugRimMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: isGirl ? '#e5b8c2' : '#735b49',
      roughness: 0.94,
    })
  );
  const rugFillMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: isGirl ? '#fbf3f2' : '#ded6cb',
      roughness: 0.96,
    })
  );
  const rugRim = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.95, 0.95, 0.018, 24)), rugRimMat);
  rugRim.scale.set(1.18, 1, 0.78);
  rugRim.position.set(0, 0.01, 1.38);
  rugRim.receiveShadow = true;
  group.add(rugRim);
  const rugFill = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.84, 0.84, 0.022, 24)), rugFillMat);
  rugFill.scale.set(1.18, 1, 0.78);
  rugFill.position.set(0, 0.012, 1.38);
  rugFill.receiveShadow = true;
  group.add(rugFill);

  // === VELVET BOUTIQUE DRESSING STOOL / OTTOMAN (tucked neatly to side of rug) ===
  const stoolX = isGirl ? 1.05 : -1.05;
  const stoolZ = 0.86;
  const cushion = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.28, 0.26, 0.14, 16)), velvetMat);
  cushion.position.set(stoolX, 0.42, stoolZ);
  cushion.castShadow = true;
  cushion.receiveShadow = true;
  group.add(cushion);
  const cushionTrim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.268, 0.016, 8, 18)), hardwareMat);
  cushionTrim.rotation.x = Math.PI / 2;
  cushionTrim.position.set(stoolX, 0.36, stoolZ);
  group.add(cushionTrim);
  const legGeo = trackGeo(new THREE.CylinderGeometry(0.018, 0.014, 0.38, 8));
  [
    [-0.16, -0.16],
    [0.16, -0.16],
    [-0.16, 0.16],
    [0.16, 0.16],
  ].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(legGeo, hardwareMat);
    leg.position.set(stoolX + lx, 0.19, stoolZ + lz);
    leg.castShadow = true;
    group.add(leg);
  });

  // Subtle dressing stand anchor right in front of the open mirror
  const standDist = 1.48;
  const standSpot = {
    x: worldX + Math.sin(rotY) * standDist,
    z: worldZ + Math.cos(rotY) * standDist,
    rotY: rotY + Math.PI, // facing into the almira & mirror
  };

  let curOpenAngle = 0;
  const update: DressingAlmiraResult['update'] = (dt, elapsed, open, lightsOn) => {
    const targetAng = open ? Math.PI * 0.62 : 0;
    curOpenAngle = THREE.MathUtils.damp(curOpenAngle, targetAng, 6.5, Math.min(dt, 0.05));
    doorLeftPivot.rotation.y = -curOpenAngle;
    doorRightPivot.rotation.y = curOpenAngle;

    const glowBase = lightsOn ? (open ? 2.1 : 0.92) : open ? 1.55 : 0.12;
    const pulse = open ? Math.sin(elapsed * 2.2) * 0.16 : 0;
    ledStripMat.emissiveIntensity = glowBase + pulse;
    bulbMat.emissiveIntensity = lightsOn ? (open ? 1.85 : 0.85) : open ? 1.45 : 0.15;
    innerLed.visible = true;
    mirrorMat.emissiveIntensity = open ? 0.28 : 0.14;
  };

  return {
    group,
    standSpot,
    update,
    dispose: () => {
      texs.forEach((t) => t.dispose());
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
    },
  };
}
