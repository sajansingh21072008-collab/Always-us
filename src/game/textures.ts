import * as THREE from 'three';
import { TVChannel } from './types';

function seededRand(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

function configureTexture(
  canvas: HTMLCanvasElement,
  anisotropy: number,
  options?: { pixel?: boolean; repeatX?: number; repeatY?: number }
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  if (options?.pixel) {
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
  } else {
    tex.magFilter = THREE.LinearFilter;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
  }
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  if (options?.repeatX || options?.repeatY) {
    tex.repeat.set(options.repeatX ?? 1, options.repeatY ?? 1);
  }
  tex.needsUpdate = true;
  return tex;
}

export interface VoxelTextureLibrary {
  oakFloor: THREE.CanvasTexture;
  darkWood: THREE.CanvasTexture;
  quartzWall: THREE.CanvasTexture;
  exteriorWood: THREE.CanvasTexture;
  roofSlate: THREE.CanvasTexture;
  grassTop: THREE.CanvasTexture;
  dirtSide: THREE.CanvasTexture;
  stonePath: THREE.CanvasTexture;
  brick: THREE.CanvasTexture;
  rugLiving: THREE.CanvasTexture;
  rugBedroom: THREE.CanvasTexture;
  duvet: THREE.CanvasTexture;
  kitchenTile: THREE.CanvasTexture;
  bookshelf: THREE.CanvasTexture;
  paintingMountain: THREE.CanvasTexture;
  paintingBlossom: THREE.CanvasTexture;
  paintingAbstract: THREE.CanvasTexture;
  leavesOak: THREE.CanvasTexture;
  leavesSakura: THREE.CanvasTexture;
  bark: THREE.CanvasTexture;
  poolTile: THREE.CanvasTexture;
  poolDeckWood: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  tvTexture: THREE.CanvasTexture;
  updateTV: (channel: TVChannel, elapsed: number) => void;
  dispose: () => void;
}

export function createVoxelTextures(maxAnisotropy: number): VoxelTextureLibrary {
  const disposables: THREE.Texture[] = [];
  const track = (t: THREE.CanvasTexture) => {
    disposables.push(t);
    return t;
  };

  // Oak wood floor planks
  const oakFloor = (() => {
    const [c, ctx] = makeCanvas(128, 128);
    const rng = seededRand(11);
    ctx.fillStyle = '#b98d5d';
    ctx.fillRect(0, 0, 128, 128);
    const rows = 4;
    const rh = 128 / rows;
    for (let r = 0; r < rows; r++) {
      const y = r * rh;
      const tone = 165 + Math.floor((rng() - 0.5) * 28);
      ctx.fillStyle = `rgb(${tone + 18}, ${tone - 18}, ${tone - 66})`;
      ctx.fillRect(0, y, 128, rh - 1);
      // Grain pixels
      for (let i = 0; i < 70; i++) {
        const gx = Math.floor(rng() * 16) * 8;
        const gy = y + Math.floor(rng() * 4) * 8;
        ctx.fillStyle = rng() > 0.5 ? 'rgba(255,235,205,0.08)' : 'rgba(70,40,18,0.1)';
        ctx.fillRect(gx, gy, 16 + Math.floor(rng() * 24), 4);
      }
      // Plank seams
      ctx.fillStyle = 'rgba(60,36,16,0.38)';
      ctx.fillRect(0, y + rh - 2, 128, 2);
      const jointX = ((r * 52 + 24) % 112) + 8;
      ctx.fillRect(jointX, y, 2, rh);
    }
    return track(configureTexture(c, maxAnisotropy, { pixel: true, repeatX: 6, repeatY: 5 }));
  })();

  // Dark walnut wood
  const darkWood = (() => {
    const [c, ctx] = makeCanvas(64, 64);
    const rng = seededRand(23);
    ctx.fillStyle = '#4e3728';
    ctx.fillRect(0, 0, 64, 64);
    for (let y = 0; y < 64; y += 4) {
      for (let x = 0; x < 64; x += 8) {
        const v = (rng() - 0.5) * 18;
        ctx.fillStyle = `rgb(${78 + v}, ${55 + v * 0.7}, ${40 + v * 0.5})`;
        ctx.fillRect(x, y, 8, 4);
      }
    }
    return track(configureTexture(c, maxAnisotropy, { pixel: true }));
  })();

  // Smooth architectural quartz plaster wall
  const quartzWall = (() => {
    const [c, ctx] = makeCanvas(64, 64);
    const rng = seededRand(37);
    ctx.fillStyle = '#ece7df';
    ctx.fillRect(0, 0, 64, 64);
    for (let y = 0; y < 64; y += 8) {
      for (let x = 0; x < 64; x += 8) {
        const delta = Math.floor((rng() - 0.5) * 8);
        ctx.fillStyle = `rgb(${236 + delta}, ${231 + delta}, ${223 + delta})`;
        ctx.fillRect(x, y, 8, 8);
      }
    }
    ctx.strokeStyle = 'rgba(180,170,156,0.18)';
    ctx.lineWidth = 1;
    ctx.strokeRect(0.5, 0.5, 63, 63);
    return track(configureTexture(c, maxAnisotropy, { pixel: true, repeatX: 2, repeatY: 1 }));
  })();

  // Warm cedar exterior slats
  const exteriorWood = (() => {
    const [c, ctx] = makeCanvas(64, 64);
    const rng = seededRand(41);
    for (let x = 0; x < 64; x += 8) {
      const d = (rng() - 0.5) * 20;
      ctx.fillStyle = `rgb(${156 + d}, ${106 + d * 0.7}, ${68 + d * 0.5})`;
      ctx.fillRect(x, 0, 7, 64);
      ctx.fillStyle = 'rgba(60,34,16,0.45)';
      ctx.fillRect(x + 7, 0, 1, 64);
    }
    return track(configureTexture(c, maxAnisotropy, { pixel: true, repeatX: 3, repeatY: 1 }));
  })();

  // Slate roof shingles
  const roofSlate = (() => {
    const [c, ctx] = makeCanvas(64, 64);
    const rng = seededRand(53);
    ctx.fillStyle = '#383f4a';
    ctx.fillRect(0, 0, 64, 64);
    for (let r = 0; r < 8; r++) {
      const y = r * 8;
      const offset = (r % 2) * 8;
      for (let col = -1; col < 5; col++) {
        const x = col * 16 + offset;
        const v = (rng() - 0.5) * 18;
        ctx.fillStyle = `rgb(${58 + v}, ${65 + v}, ${78 + v})`;
        ctx.fillRect(x, y, 15, 7);
      }
    }
    return track(configureTexture(c, maxAnisotropy, { pixel: true, repeatX: 5, repeatY: 4 }));
  })();

  // Vibrant Minecraft-inspired grass top
  const grassTop = (() => {
    const [c, ctx] = makeCanvas(64, 64);
    const rng = seededRand(67);
    ctx.fillStyle = '#6da34d';
    ctx.fillRect(0, 0, 64, 64);
    for (let y = 0; y < 64; y += 4) {
      for (let x = 0; x < 64; x += 4) {
        const r = rng();
        if (r > 0.72) ctx.fillStyle = '#7bb356';
        else if (r > 0.35) ctx.fillStyle = '#659b46';
        else if (r > 0.12) ctx.fillStyle = '#5c8f3f';
        else ctx.fillStyle = '#84bc5d';
        ctx.fillRect(x, y, 4, 4);
      }
    }
    return track(configureTexture(c, maxAnisotropy, { pixel: true, repeatX: 18, repeatY: 18 }));
  })();

  // Grass-trimmed dirt side
  const dirtSide = (() => {
    const [c, ctx] = makeCanvas(32, 32);
    const rng = seededRand(71);
    for (let y = 0; y < 32; y += 4) {
      for (let x = 0; x < 32; x += 4) {
        const v = (rng() - 0.5) * 20;
        ctx.fillStyle = `rgb(${124 + v}, ${90 + v * 0.7}, ${62 + v * 0.5})`;
        ctx.fillRect(x, y, 4, 4);
      }
    }
    ctx.fillStyle = '#659b46';
    ctx.fillRect(0, 0, 32, 6);
    for (let x = 0; x < 32; x += 4) {
      if (rng() > 0.4) ctx.fillRect(x, 6, 4, 4);
    }
    return track(configureTexture(c, maxAnisotropy, { pixel: true }));
  })();

  // Cobble stone path
  const stonePath = (() => {
    const [c, ctx] = makeCanvas(64, 64);
    const rng = seededRand(83);
    ctx.fillStyle = '#9ea19c';
    ctx.fillRect(0, 0, 64, 64);
    for (let y = 0; y < 64; y += 16) {
      const off = ((y / 16) % 2) * 8;
      for (let x = -8; x < 64; x += 16) {
        const v = (rng() - 0.5) * 26;
        ctx.fillStyle = `rgb(${164 + v}, ${163 + v}, ${158 + v})`;
        ctx.fillRect(x + off + 1, y + 1, 14, 14);
      }
    }
    return track(configureTexture(c, maxAnisotropy, { pixel: true }));
  })();

  // Fireplace brick
  const brick = (() => {
    const [c, ctx] = makeCanvas(64, 64);
    const rng = seededRand(97);
    ctx.fillStyle = '#d4cbc0';
    ctx.fillRect(0, 0, 64, 64);
    for (let r = 0; r < 8; r++) {
      const y = r * 8;
      const off = (r % 2) * 8;
      for (let col = -1; col < 5; col++) {
        const v = (rng() - 0.5) * 28;
        ctx.fillStyle = `rgb(${156 + v}, ${84 + v * 0.6}, ${68 + v * 0.4})`;
        ctx.fillRect(col * 16 + off + 1, y + 1, 14, 6);
      }
    }
    return track(configureTexture(c, maxAnisotropy, { pixel: true }));
  })();

  // Woven living room rug
  const rugLiving = (() => {
    const [c, ctx] = makeCanvas(128, 128);
    ctx.fillStyle = '#d8cec0';
    ctx.fillRect(0, 0, 128, 128);
    ctx.strokeStyle = '#7f8c7a';
    ctx.lineWidth = 6;
    ctx.strokeRect(8, 8, 112, 112);
    ctx.strokeStyle = '#a96f55';
    ctx.lineWidth = 3;
    ctx.strokeRect(18, 18, 92, 92);
    // Diamond motif
    ctx.fillStyle = '#7f8c7a';
    for (let gx = 32; gx <= 96; gx += 32) {
      for (let gy = 32; gy <= 96; gy += 32) {
        ctx.beginPath();
        ctx.moveTo(gx, gy - 10);
        ctx.lineTo(gx + 10, gy);
        ctx.lineTo(gx, gy + 10);
        ctx.lineTo(gx - 10, gy);
        ctx.closePath();
        ctx.fill();
      }
    }
    return track(configureTexture(c, maxAnisotropy, { pixel: true }));
  })();

  // Bedroom rug
  const rugBedroom = (() => {
    const [c, ctx] = makeCanvas(96, 96);
    ctx.fillStyle = '#c8c0d0';
    ctx.fillRect(0, 0, 96, 96);
    ctx.fillStyle = '#e5e0eb';
    for (let y = 8; y < 88; y += 16) {
      ctx.fillRect(8, y, 80, 6);
    }
    ctx.strokeStyle = '#998ba8';
    ctx.lineWidth = 4;
    ctx.strokeRect(4, 4, 88, 88);
    return track(configureTexture(c, maxAnisotropy, { pixel: true }));
  })();

  // Quilted bed duvet
  const duvet = (() => {
    const [c, ctx] = makeCanvas(128, 128);
    ctx.fillStyle = '#c76c74';
    ctx.fillRect(0, 0, 128, 128);
    // Cream folded sheet top edge
    ctx.fillStyle = '#f2ede6';
    ctx.fillRect(0, 0, 128, 28);
    ctx.fillStyle = '#e2dcd3';
    ctx.fillRect(0, 26, 128, 4);
    // Subtle quilted grid
    ctx.strokeStyle = 'rgba(255,240,238,0.22)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 128; i += 24) {
      ctx.beginPath();
      ctx.moveTo(i, 32);
      ctx.lineTo(i, 128);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, 32 + i);
      ctx.lineTo(128, 32 + i);
      ctx.stroke();
    }
    return track(configureTexture(c, maxAnisotropy, { pixel: true }));
  })();

  // Kitchen backsplash tile
  const kitchenTile = (() => {
    const [c, ctx] = makeCanvas(64, 64);
    ctx.fillStyle = '#dad7d0';
    ctx.fillRect(0, 0, 64, 64);
    for (let r = 0; r < 8; r++) {
      const y = r * 8;
      const off = (r % 2) * 8;
      for (let col = -1; col < 5; col++) {
        ctx.fillStyle = (r + col) % 3 === 0 ? '#f6f4ef' : '#eae8e2';
        ctx.fillRect(col * 16 + off + 1, y + 1, 14, 6);
      }
    }
    return track(configureTexture(c, maxAnisotropy, { pixel: true, repeatX: 3, repeatY: 2 }));
  })();

  // Bookshelf voxel spines
  const bookshelf = (() => {
    const [c, ctx] = makeCanvas(128, 128);
    const rng = seededRand(121);
    const palette = ['#a44a42', '#3f6a8a', '#648557', '#c59247', '#7b5d85', '#dfd3be', '#525f70'];
    ctx.fillStyle = '#533927';
    ctx.fillRect(0, 0, 128, 128);
    for (let shelf = 0; shelf < 4; shelf++) {
      const sy = shelf * 32 + 4;
      ctx.fillStyle = '#2d1e14';
      ctx.fillRect(4, sy, 120, 24);
      let bx = 6;
      while (bx < 118) {
        const bw = 6 + Math.floor(rng() * 7);
        const bh = 16 + Math.floor(rng() * 7);
        ctx.fillStyle = palette[Math.floor(rng() * palette.length)];
        ctx.fillRect(bx, sy + (24 - bh), bw - 1, bh);
        ctx.fillStyle = 'rgba(255,255,255,0.22)';
        ctx.fillRect(bx, sy + (24 - bh) + 3, bw - 1, 2);
        bx += bw + (rng() > 0.85 ? 4 : 0);
      }
    }
    return track(configureTexture(c, maxAnisotropy, { pixel: true }));
  })();

  // Pixel art wall paintings
  const paintingMountain = (() => {
    const [c, ctx] = makeCanvas(64, 48);
    const g = ctx.createLinearGradient(0, 0, 0, 48);
    g.addColorStop(0, '#5a83ad');
    g.addColorStop(0.55, '#e6a67e');
    g.addColorStop(1, '#f4d59a');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 48);
    ctx.fillStyle = '#fff1c9';
    ctx.fillRect(42, 10, 10, 10);
    ctx.fillStyle = '#4c5b70';
    ctx.beginPath();
    ctx.moveTo(0, 48);
    ctx.lineTo(18, 22);
    ctx.lineTo(36, 48);
    ctx.fill();
    ctx.fillStyle = '#394659';
    ctx.beginPath();
    ctx.moveTo(22, 48);
    ctx.lineTo(44, 18);
    ctx.lineTo(64, 48);
    ctx.fill();
    return track(configureTexture(c, maxAnisotropy, { pixel: true }));
  })();

  const paintingBlossom = (() => {
    const [c, ctx] = makeCanvas(48, 64);
    ctx.fillStyle = '#d9ecf2';
    ctx.fillRect(0, 0, 48, 64);
    ctx.fillStyle = '#5a3b2a';
    ctx.fillRect(20, 30, 6, 34);
    ctx.fillRect(10, 26, 12, 4);
    const rng = seededRand(202);
    for (let i = 0; i < 42; i++) {
      ctx.fillStyle = rng() > 0.4 ? '#f19cb4' : '#f9c7d5';
      ctx.fillRect(6 + rng() * 34, 8 + rng() * 28, 5, 5);
    }
    return track(configureTexture(c, maxAnisotropy, { pixel: true }));
  })();

  const paintingAbstract = (() => {
    const [c, ctx] = makeCanvas(48, 48);
    ctx.fillStyle = '#efe9df';
    ctx.fillRect(0, 0, 48, 48);
    ctx.fillStyle = '#c8735b';
    ctx.fillRect(8, 8, 18, 24);
    ctx.fillStyle = '#3d6370';
    ctx.beginPath();
    ctx.arc(30, 28, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e0b159';
    ctx.fillRect(14, 34, 24, 6);
    return track(configureTexture(c, maxAnisotropy, { pixel: true }));
  })();

  // Oak leaves texture
  const leavesOak = (() => {
    const [c, ctx] = makeCanvas(32, 32);
    const rng = seededRand(131);
    for (let y = 0; y < 32; y += 4) {
      for (let x = 0; x < 32; x += 4) {
        const r = rng();
        ctx.fillStyle = r > 0.65 ? '#598d3c' : r > 0.3 ? '#46742e' : '#386124';
        ctx.fillRect(x, y, 4, 4);
      }
    }
    return track(configureTexture(c, maxAnisotropy, { pixel: true }));
  })();

  // Sakura leaves texture
  const leavesSakura = (() => {
    const [c, ctx] = makeCanvas(32, 32);
    const rng = seededRand(149);
    for (let y = 0; y < 32; y += 4) {
      for (let x = 0; x < 32; x += 4) {
        const r = rng();
        ctx.fillStyle = r > 0.6 ? '#f8b9cb' : r > 0.25 ? '#ee95b1' : '#e07a9b';
        ctx.fillRect(x, y, 4, 4);
      }
    }
    return track(configureTexture(c, maxAnisotropy, { pixel: true }));
  })();

  // Bark
  const bark = (() => {
    const [c, ctx] = makeCanvas(32, 32);
    const rng = seededRand(163);
    for (let x = 0; x < 32; x += 4) {
      const v = (rng() - 0.5) * 20;
      ctx.fillStyle = `rgb(${98 + v}, ${70 + v * 0.7}, ${47 + v * 0.5})`;
      ctx.fillRect(x, 0, 4, 32);
    }
    return track(configureTexture(c, maxAnisotropy, { pixel: true }));
  })();

  // Glossy aqua ceramic mosaic swimming pool tiles
  const poolTile = (() => {
    const [c, ctx] = makeCanvas(128, 128);
    const rng = seededRand(307);
    ctx.fillStyle = '#d7eef5';
    ctx.fillRect(0, 0, 128, 128);
    const n = 8;
    const cell = 128 / n;
    for (let r = 0; r < n; r++) {
      for (let col = 0; col < n; col++) {
        const pick = rng();
        if (pick > 0.78) ctx.fillStyle = '#24b4cf';
        else if (pick > 0.45) ctx.fillStyle = '#1ca0be';
        else if (pick > 0.2) ctx.fillStyle = '#168aa9';
        else ctx.fillStyle = '#33c4dc';
        ctx.fillRect(col * cell + 1, r * cell + 1, cell - 2, cell - 2);
        // Subtle glossy tile highlight
        ctx.fillStyle = 'rgba(255,255,255,0.16)';
        ctx.fillRect(col * cell + 2, r * cell + 2, cell - 4, 2);
      }
    }
    return track(configureTexture(c, maxAnisotropy, { repeatX: 4, repeatY: 3 }));
  })();

  // Warm poolside teak composite timber deck planks
  const poolDeckWood = (() => {
    const [c, ctx] = makeCanvas(128, 128);
    const rng = seededRand(419);
    ctx.fillStyle = '#8b6340';
    ctx.fillRect(0, 0, 128, 128);
    const rows = 8;
    const rh = 128 / rows;
    for (let r = 0; r < rows; r++) {
      const y = r * rh;
      const v = Math.floor((rng() - 0.5) * 18);
      ctx.fillStyle = `rgb(${164 + v}, ${118 + v * 0.75}, ${76 + v * 0.55})`;
      ctx.fillRect(0, y + 1, 128, rh - 2);
      // Subtle linear grain streaks
      for (let i = 0; i < 16; i++) {
        ctx.fillStyle = i % 2 === 0 ? 'rgba(255,240,218,0.08)' : 'rgba(65,38,18,0.1)';
        ctx.fillRect(Math.floor(rng() * 110), y + 2 + Math.floor(rng() * (rh - 5)), 24 + Math.floor(rng() * 40), 2);
      }
      ctx.fillStyle = 'rgba(42,26,14,0.55)';
      ctx.fillRect(0, y, 128, 1.5);
    }
    return track(configureTexture(c, maxAnisotropy, { repeatX: 5, repeatY: 3 }));
  })();

  // Soft radial contact shadow
  const contactShadow = (() => {
    const [c, ctx] = makeCanvas(64, 64);
    const g = ctx.createRadialGradient(32, 32, 4, 32, 32, 30);
    g.addColorStop(0, 'rgba(12,16,20,0.48)');
    g.addColorStop(0.55, 'rgba(12,16,20,0.18)');
    g.addColorStop(1, 'rgba(12,16,20,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
    const tex = new THREE.CanvasTexture(c);
    tex.needsUpdate = true;
    disposables.push(tex);
    return tex;
  })();

  // Dynamic Animated Smart TV Screen
  const [tvCanvas, tvCtx] = makeCanvas(256, 144);
  const tvTexture = new THREE.CanvasTexture(tvCanvas);
  tvTexture.colorSpace = THREE.SRGBColorSpace;
  tvTexture.magFilter = THREE.LinearFilter;
  tvTexture.minFilter = THREE.LinearFilter;
  disposables.push(tvTexture);

  let lastTvFrame = -1;
  let lastTvChannel: TVChannel | null = null;
  const updateTV = (channel: TVChannel, elapsed: number) => {
    if (channel === 'off' && lastTvChannel === 'off') return;
    // Throttle canvas redraw to ~6fps for smooth retro-voxel motion with minimal CPU/GPU upload cost
    const tick = Math.floor(elapsed * 6);
    if (tick === lastTvFrame && channel === lastTvChannel) return;
    lastTvFrame = tick;
    lastTvChannel = channel;

    const w = tvCanvas.width;
    const h = tvCanvas.height;

    if (channel === 'off') {
      const g = tvCtx.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, '#11161f');
      g.addColorStop(1, '#090c11');
      tvCtx.fillStyle = g;
      tvCtx.fillRect(0, 0, w, h);
      tvCtx.fillStyle = 'rgba(255,255,255,0.06)';
      tvCtx.beginPath();
      tvCtx.moveTo(0, 0);
      tvCtx.lineTo(110, 0);
      tvCtx.lineTo(40, h);
      tvCtx.lineTo(0, h);
      tvCtx.fill();
      tvTexture.needsUpdate = true;
      return;
    }

    if (channel === 'sunset') {
      const sky = tvCtx.createLinearGradient(0, 0, 0, h * 0.72);
      sky.addColorStop(0, '#363b74');
      sky.addColorStop(0.55, '#d46b6c');
      sky.addColorStop(1, '#f7c572');
      tvCtx.fillStyle = sky;
      tvCtx.fillRect(0, 0, w, h);

      // Sun
      const sunY = 58 + Math.sin(elapsed * 0.35) * 6;
      tvCtx.fillStyle = '#fff0b8';
      tvCtx.beginPath();
      tvCtx.arc(w * 0.5, sunY, 22, 0, Math.PI * 2);
      tvCtx.fill();

      // Clouds
      tvCtx.fillStyle = 'rgba(255,235,215,0.5)';
      for (let i = 0; i < 4; i++) {
        const cx = ((elapsed * (12 + i * 3) + i * 78) % (w + 60)) - 30;
        const cy = 22 + (i % 2) * 18;
        tvCtx.fillRect(cx, cy, 38, 6);
        tvCtx.fillRect(cx + 8, cy - 4, 22, 4);
      }

      // Ocean
      tvCtx.fillStyle = '#2e416e';
      tvCtx.fillRect(0, 96, w, 48);
      for (let i = 0; i < 7; i++) {
        const ry = 100 + i * 6;
        const rw = 46 - i * 4 + Math.sin(elapsed * 3 + i) * 8;
        tvCtx.fillStyle = 'rgba(255, 220, 140, 0.55)';
        tvCtx.fillRect(w / 2 - rw / 2, ry, rw, 2);
      }

      // Silhouette mountains
      tvCtx.fillStyle = '#26213c';
      tvCtx.beginPath();
      tvCtx.moveTo(0, 98);
      tvCtx.lineTo(38, 66);
      tvCtx.lineTo(86, 98);
      tvCtx.lineTo(180, 98);
      tvCtx.lineTo(220, 58);
      tvCtx.lineTo(256, 98);
      tvCtx.fill();
    } else if (channel === 'racing') {
      // Sky
      tvCtx.fillStyle = '#283655';
      tvCtx.fillRect(0, 0, w, 62);
      tvCtx.fillStyle = '#f5b963';
      tvCtx.fillRect(0, 56, w, 8);
      // Grass
      tvCtx.fillStyle = '#3f6e45';
      tvCtx.fillRect(0, 62, w, h - 62);
      // Perspective road
      tvCtx.fillStyle = '#333842';
      tvCtx.beginPath();
      tvCtx.moveTo(108, 62);
      tvCtx.lineTo(148, 62);
      tvCtx.lineTo(244, h);
      tvCtx.lineTo(12, h);
      tvCtx.closePath();
      tvCtx.fill();
      // Stripes
      const speed = (elapsed * 5) % 1;
      tvCtx.fillStyle = '#f3d16c';
      for (let i = 0; i < 6; i++) {
        const t = ((i + speed) / 6);
        const y = 62 + t * t * (h - 62);
        const len = 3 + t * 14;
        tvCtx.fillRect(w / 2 - 2, y, 4, len);
      }
      // Car
      const carX = w / 2 + Math.sin(elapsed * 1.4) * 32;
      tvCtx.fillStyle = '#d94d4d';
      tvCtx.fillRect(carX - 18, 108, 36, 18);
      tvCtx.fillStyle = '#9fd3f0';
      tvCtx.fillRect(carX - 11, 102, 22, 8);
      tvCtx.fillStyle = '#ffe58a';
      tvCtx.fillRect(carX - 14, 120, 6, 4);
      tvCtx.fillRect(carX + 8, 120, 6, 4);
    } else if (channel === 'fireplace') {
      tvCtx.fillStyle = '#1c120e';
      tvCtx.fillRect(0, 0, w, h);
      // Logs
      tvCtx.fillStyle = '#5a3420';
      tvCtx.fillRect(62, 110, 132, 18);
      tvCtx.fillStyle = '#3e2112';
      tvCtx.fillRect(82, 100, 92, 14);
      // Pixel flames
      for (let i = 0; i < 12; i++) {
        const fx = 66 + i * 11;
        const fh = 32 + Math.sin(elapsed * 9 + i * 1.7) * 20 + Math.cos(elapsed * 6 + i) * 10;
        tvCtx.fillStyle = '#e0531f';
        tvCtx.fillRect(fx, 110 - fh, 12, fh);
        tvCtx.fillStyle = '#f59c2a';
        tvCtx.fillRect(fx + 2, 110 - fh * 0.72, 8, fh * 0.72);
        tvCtx.fillStyle = '#ffe588';
        tvCtx.fillRect(fx + 3, 110 - fh * 0.35, 6, fh * 0.35);
      }
    } else if (channel === 'aquarium') {
      const wg = tvCtx.createLinearGradient(0, 0, 0, h);
      wg.addColorStop(0, '#2a7da8');
      wg.addColorStop(1, '#103b5a');
      tvCtx.fillStyle = wg;
      tvCtx.fillRect(0, 0, w, h);
      // Sand floor
      tvCtx.fillStyle = '#c8b68c';
      tvCtx.fillRect(0, 124, w, 20);
      // Kelp
      tvCtx.fillStyle = '#2d8259';
      for (let k = 0; k < 5; k++) {
        const kx = 24 + k * 54;
        for (let seg = 0; seg < 6; seg++) {
          const sx = kx + Math.sin(elapsed * 2 + seg * 0.7 + k) * 4;
          tvCtx.fillRect(sx, 118 - seg * 12, 6, 12);
        }
      }
      // Fish
      const fishes = [
        { c: '#ff964f', y: 42, s: 28, off: 0 },
        { c: '#ffd966', y: 74, s: -22, off: 120 },
        { c: '#ff7fa6', y: 98, s: 18, off: 60 },
      ];
      for (const f of fishes) {
        const fx = ((elapsed * f.s + f.off) % (w + 40) + (w + 40)) % (w + 40) - 20;
        tvCtx.fillStyle = f.c;
        tvCtx.fillRect(fx, f.y, 18, 10);
        const tailX = f.s > 0 ? fx - 6 : fx + 18;
        tvCtx.fillRect(tailX, f.y + 2, 6, 6);
        tvCtx.fillStyle = '#111';
        const eyeX = f.s > 0 ? fx + 13 : fx + 3;
        tvCtx.fillRect(eyeX, f.y + 3, 2, 2);
      }
      // Bubbles
      tvCtx.fillStyle = 'rgba(220,245,255,0.6)';
      for (let b = 0; b < 8; b++) {
        const bx = 30 + b * 28;
        const by = 122 - ((elapsed * 24 + b * 31) % 118);
        tvCtx.fillRect(bx, by, 4, 4);
      }
    }

    // Subtle scanline + bezel label
    tvCtx.fillStyle = 'rgba(0,0,0,0.08)';
    for (let y = 0; y < h; y += 4) {
      tvCtx.fillRect(0, y, w, 1);
    }

    tvTexture.needsUpdate = true;
  };

  updateTV('sunset', 0);

  return {
    oakFloor,
    darkWood,
    quartzWall,
    exteriorWood,
    roofSlate,
    grassTop,
    dirtSide,
    stonePath,
    brick,
    rugLiving,
    rugBedroom,
    duvet,
    kitchenTile,
    bookshelf,
    paintingMountain,
    paintingBlossom,
    paintingAbstract,
    leavesOak,
    leavesSakura,
    bark,
    poolTile,
    poolDeckWood,
    contactShadow,
    tvTexture,
    updateTV,
    dispose: () => {
      disposables.forEach((t) => t.dispose());
    },
  };
}
