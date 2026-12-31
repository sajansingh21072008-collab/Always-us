import * as THREE from 'three';
import { CozyAudio } from './audio';
import { VoxelCar } from './cars';
import { VoxelCharacter } from './character';
import { buildModernHome, ColliderBox, HouseBuildResult, InteractablePoint } from './house';
import { createVoxelTextures, VoxelTextureLibrary } from './textures';
import { buildCityWorld, CityWorldResult } from './cityWorld';
import { CityFoodItem } from './cityFood';
import {
  ActivityType,
  BUILD_BLOCK_META,
  BuildBlockType,
  CameraMode,
  CarId,
  CityPlaceId,
  EmoteType,
  GameHUDState,
  PartnerAppearance,
  RoofMode,
  TimePreset,
  TVChannel,
  VehicleId,
  WorldMode,
} from './types';
import { getVegDishById } from './vegMenu';
import { CityVehicle } from './vehicles';
import { buildOutdoorWorld, WorldBuildResult } from './world';

interface FloatingParticle {
  sprite: THREE.Sprite;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  baseScale: number;
}

interface PlacedBlock {
  x: number;
  y: number;
  z: number;
  type: BuildBlockType;
  mesh: THREE.Mesh;
}

const TV_SEQUENCE: TVChannel[] = ['sunset', 'racing', 'fireplace', 'aquarium', 'off'];
const TIME_SEQUENCE: TimePreset[] = ['dawn', 'day', 'golden', 'night'];
const STORAGE_BLOCKS_KEY = 'hearthblock_placed_blocks_v1';

// Module-level reusable math helpers (zero GC inside animation loop)
const _vecB = new THREE.Vector3();
const _tmpPos = new THREE.Vector3();
const _camDesired = new THREE.Vector3();
const _camTarget = new THREE.Vector3();
const _colorTmp = new THREE.Color();
const _hitPoint = new THREE.Vector3();
const _groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0.18);

function makeEmojiSpriteTex(symbol: string, color: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 64, 64);
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  if (symbol === 'heart') {
    // Crisp pixel-voxel heart
    const grid = [
      '01100110',
      '11111111',
      '11111111',
      '11111111',
      '01111110',
      '00111100',
      '00011000',
    ];
    const s = 6;
    const ox = 8;
    const oy = 11;
    grid.forEach((row, ry) => {
      [...row].forEach((ch, rx) => {
        if (ch === '1') {
          ctx.fillStyle = ry < 2 && (rx === 1 || rx === 2) ? '#ffb8c9' : color;
          ctx.fillRect(ox + rx * s, oy + ry * s, s, s);
        }
      });
    });
  } else if (symbol === 'spark') {
    ctx.beginPath();
    ctx.moveTo(32, 8);
    ctx.lineTo(39, 25);
    ctx.lineTo(56, 32);
    ctx.lineTo(39, 39);
    ctx.lineTo(32, 56);
    ctx.lineTo(25, 39);
    ctx.lineTo(8, 32);
    ctx.lineTo(25, 25);
    ctx.closePath();
    ctx.fill();
  } else if (symbol === 'note') {
    ctx.font = 'bold 42px sans-serif';
    ctx.fillText('♪', 32, 34);
  } else if (symbol === 'exclaim') {
    ctx.fillStyle = '#e53e3e';
    ctx.fillRect(26, 8, 12, 30);
    ctx.fillRect(26, 44, 12, 12);
    ctx.fillStyle = '#fff5f5';
    ctx.fillRect(28, 10, 4, 24);
  } else if (symbol === 'anger') {
    ctx.strokeStyle = '#ff4757';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(14, 16);
    ctx.quadraticCurveTo(28, 28, 14, 48);
    ctx.moveTo(50, 16);
    ctx.quadraticCurveTo(36, 28, 50, 48);
    ctx.moveTo(16, 14);
    ctx.quadraticCurveTo(32, 26, 48, 14);
    ctx.moveTo(16, 50);
    ctx.quadraticCurveTo(32, 38, 48, 50);
    ctx.stroke();
  } else if (symbol === 'tear') {
    ctx.fillStyle = '#6ec6ff';
    ctx.beginPath();
    ctx.moveTo(32, 10);
    ctx.bezierCurveTo(48, 30, 50, 48, 32, 54);
    ctx.bezierCurveTo(14, 48, 16, 30, 32, 10);
    ctx.fill();
    ctx.fillStyle = '#e3f4ff';
    ctx.beginPath();
    ctx.arc(26, 38, 4.5, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.font = 'bold 34px "Outfit", sans-serif';
    ctx.fillText('Z', 32, 34);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export class HearthblockEngine {
  private readonly container: HTMLElement;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly isSoftwareGl: boolean;
  private readonly audio: CozyAudio;
  private readonly textures: VoxelTextureLibrary;
  private readonly house: HouseBuildResult;
  private readonly world: WorldBuildResult;
  private readonly player: VoxelCharacter;
  private readonly partner: VoxelCharacter;
  private readonly onHUDUpdate: (state: GameHUDState) => void;

  // Lights
  private readonly sunLight: THREE.DirectionalLight;
  private readonly hemiLight: THREE.HemisphereLight;
  private readonly rimLight: THREE.DirectionalLight;

  // Particle textures & zero-GC reusable pool
  private readonly heartTex: THREE.CanvasTexture;
  private readonly sparkTex: THREE.CanvasTexture;
  private readonly noteTex: THREE.CanvasTexture;
  private readonly zzzTex: THREE.CanvasTexture;
  private readonly exclaimTex: THREE.CanvasTexture;
  private readonly angerTex: THREE.CanvasTexture;
  private readonly tearTex: THREE.CanvasTexture;
  private readonly particlePool: (FloatingParticle & { active: boolean })[] = [];
  private lastHudKey = '';

  // Build mode blocks
  private readonly buildGroup = new THREE.Group();
  private readonly placedBlocks: PlacedBlock[] = [];
  private readonly blockMaterials: Record<BuildBlockType, THREE.Material>;
  private readonly blockBoxGeo = new THREE.BoxGeometry(1, 1, 1);
  private readonly buildReticleGeo: THREE.EdgesGeometry;
  private readonly buildReticleMat: THREE.LineBasicMaterial;
  private readonly buildReticle: THREE.LineSegments;

  // State
  private frameId = 0;
  private disposed = false;
  private clock = new THREE.Clock();
  private elapsed = 0;
  private lastHudPush = 0;
  private stepTimer = 0;
  private particleSpawnTimer = 0;
  private zzzTimer = 0;

  private keys: Record<string, boolean> = {};
  private pointerDown = false;
  private pointerMoved = false;
  private dragPointerId: number | null = null;
  private lastPointerX = 0;
  private lastPointerY = 0;
  private readonly raycaster = new THREE.Raycaster();
  private readonly pointerNDC = new THREE.Vector2();

  // Camera rig
  private camYaw = 0.62; // Default warm South-East angle looking cleanly at both sofa partners & TV
  private camPitch = 0.48;
  private camDist = 11.2;
  private camMode: CameraMode = 'follow';
  private smoothCamPos = new THREE.Vector3(6, 7, 13);
  private smoothCamTarget = new THREE.Vector3(-2, 1.4, 1);

  // Player & Partner positions
  private playerPos = new THREE.Vector3(-1.4, 0, 2.2);
  private playerYaw = -Math.PI / 2;
  private playerVelY = 0;
  private playerGrounded = true;
  private playerSpeed = 0;
  private playerActivity: ActivityType = 'idle';
  private clickMoveTarget: THREE.Vector3 | null = null;
  private joystickX = 0;
  private joystickY = 0;

  private partnerPos = new THREE.Vector3(-2.3, 0, 2.8);
  private partnerYaw = Math.PI * 0.4;
  private partnerSpeed = 0;
  private partnerActivity: ActivityType = 'idle';
  private partnerRoamTarget: THREE.Vector3 | null = null;
  private partnerRoamWait = 2.0;

  // Emote & choreo state
  private activeEmote: EmoteType = 'none';
  private emoteTime = 0;
  private emoteDuration = 0;
  private emotePartnerSync = false;
  private isHoldingHands = false;
  private danceCenter = new THREE.Vector3();
  private danceStartYaw = 0;
  private readonly emotePlayerTarget = new THREE.Vector3();
  private readonly emotePartnerTarget = new THREE.Vector3();
  private emotePlayerYawTarget = 0;
  private emotePartnerYawTarget = 0;
  private emoteGlideActive = false;
  private emoteGlideEnd = 0;

  // House settings
  private tvChannel: TVChannel = 'sunset';
  private lightsOn = true;
  private fireplaceOn = true;
  private musicOn = false;
  private doorOpen = true;
  private roofMode: RoofMode = 'auto';
  private timePreset: TimePreset = 'day';
  private partnerFollow = true;
  private buildMode = false;
  private selectedBlock: BuildBlockType = 'oak';
  private isCooking = false;
  private cookTimer = 0;
  private cookParticleTimer = 0;
  private dinnerServed = false;
  private activeDishId: string | null = null;
  private isEating = false;
  private eatReactionLine: string | null = null;
  private bedTalkLine: string | null = null;
  private bedTalkIdx = 0;
  private moodLabel = 'At Home Together';
  private errorMessage: string | null = null;
  private nearbyPrompt: GameHUDState['nearbyPrompt'] = null;
  private currentTimeNightFactor = 0;

  // Date drive car state
  private activeCarId: CarId | null = null;
  private carSpeed = 0;
  private carSteer = 0;
  private carHeartTimer = 0;

  // Open World City Mode state (lazy-built on first switch so Home Mode stays instant!)
  private cityWorld: CityWorldResult | null = null;
  private worldMode: WorldMode = 'home';
  private activeCityVehicleId: VehicleId | null = null;
  private cityVehicleWithPartner = true;
  private partnerDroppedOff = false;
  private partnerPlaceLabel = 'With You';
  private cityDistanceMeters = 0;
  private activeCitySitId: string | null = null;
  private cityTalkLine: string | null = null;
  private cityTalkIdx = 0;
  private mallFloor = 1;
  private activeCityDishId: string | null = null;
  private cityFoodReaction: string | null = null;

  // Dressing Almira Studio state
  private wardrobeOpen: 'boy' | 'girl' | null = null;
  private prevOutfitKeys = { p: '', q: '' };

  constructor(
    container: HTMLElement,
    playerAppearance: PartnerAppearance,
    partnerAppearance: PartnerAppearance,
    onHUDUpdate: (state: GameHUDState) => void
  ) {
    this.container = container;
    this.onHUDUpdate = onHUDUpdate;
    this.audio = new CozyAudio();

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    });
    const glCtx = this.renderer.getContext();
    const dbgExt = glCtx.getExtension('WEBGL_debug_renderer_info');
    const rendererStr = String(
      glCtx.getParameter(dbgExt ? dbgExt.UNMASKED_RENDERER_WEBGL : glCtx.RENDERER) || ''
    );
    this.isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(rendererStr);

    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.1;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 1.5));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);

    const dom = this.renderer.domElement;
    dom.style.touchAction = 'none';
    dom.style.cursor = 'grab';
    dom.style.display = 'block';
    container.appendChild(dom);

    // Handle WebGL context loss safely
    dom.addEventListener('webglcontextlost', this.handleContextLost);
    dom.addEventListener('webglcontextrestored', this.handleContextRestored);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#9ecbe8');
    this.scene.fog = new THREE.FogExp2('#9ecbe8', 0.011);

    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    this.camera = new THREE.PerspectiveCamera(48, w / h, 0.1, 180);
    this.camera.position.copy(this.smoothCamPos);

    // Fast balanced three-point lighting rig (no slow synchronous PMREM stall)
    this.hemiLight = new THREE.HemisphereLight('#cce6ff', '#6c7952', 1.18);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight('#fff4de', 1.95);
    this.sunLight.position.set(18, 28, 16);
    this.sunLight.castShadow = !this.isSoftwareGl;
    this.sunLight.shadow.mapSize.width = 512;
    this.sunLight.shadow.mapSize.height = 512;
    this.sunLight.shadow.camera.near = 2;
    this.sunLight.shadow.camera.far = 70;
    this.sunLight.shadow.camera.left = -22;
    this.sunLight.shadow.camera.right = 22;
    this.sunLight.shadow.camera.top = 22;
    this.sunLight.shadow.camera.bottom = -22;
    this.sunLight.shadow.bias = -0.0008;
    this.sunLight.shadow.normalBias = 0.03;
    this.scene.add(this.sunLight);

    this.rimLight = new THREE.DirectionalLight('#b5d4f5', 0.72);
    this.rimLight.position.set(-16, 12, -18);
    this.scene.add(this.rimLight);

    // Build textures, world, house, characters
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.textures = createVoxelTextures(maxAniso);
    this.world = buildOutdoorWorld(this.textures);
    this.scene.add(this.world.group);

    this.house = buildModernHome(this.textures);
    this.scene.add(this.house.group);

    this.player = new VoxelCharacter(playerAppearance, this.textures.contactShadow, '#6fa8d6');
    this.partner = new VoxelCharacter(partnerAppearance, this.textures.contactShadow, '#df8499');
    this.player.root.position.copy(this.playerPos);
    this.player.root.rotation.y = this.playerYaw;
    this.partner.root.position.copy(this.partnerPos);
    this.partner.root.rotation.y = this.partnerYaw;
    this.scene.add(this.player.root, this.partner.root);

    // Particle sprite textures & pre-allocated reusable sprite pool (zero runtime allocations)
    this.heartTex = makeEmojiSpriteTex('heart', '#f06284');
    this.sparkTex = makeEmojiSpriteTex('spark', '#ffdc6e');
    this.noteTex = makeEmojiSpriteTex('note', '#86ccf0');
    this.zzzTex = makeEmojiSpriteTex('zzz', '#d4dff2');
    this.exclaimTex = makeEmojiSpriteTex('exclaim', '#e53e3e');
    this.angerTex = makeEmojiSpriteTex('anger', '#ff4757');
    this.tearTex = makeEmojiSpriteTex('tear', '#6ec6ff');
    for (let i = 0; i < 42; i++) {
      const mat = new THREE.SpriteMaterial({
        map: this.heartTex,
        transparent: true,
        depthWrite: false,
        opacity: 0,
      });
      const sprite = new THREE.Sprite(mat);
      sprite.visible = false;
      this.scene.add(sprite);
      this.particlePool.push({
        sprite,
        vx: 0,
        vy: 0,
        vz: 0,
        life: 0,
        maxLife: 1,
        baseScale: 0.36,
        active: false,
      });
    }

    // Build mode materials
    this.blockMaterials = {
      oak: new THREE.MeshStandardMaterial({ map: this.textures.exteriorWood, roughness: 0.85 }),
      quartz: new THREE.MeshStandardMaterial({ map: this.textures.quartzWall, roughness: 0.65 }),
      glass: new THREE.MeshStandardMaterial({
        color: '#b6dff2',
        roughness: 0.12,
        transparent: true,
        opacity: 0.45,
        depthWrite: false,
      }),
      brick: new THREE.MeshStandardMaterial({ map: this.textures.brick, roughness: 0.9 }),
      lantern: new THREE.MeshStandardMaterial({
        color: '#fff1c9',
        emissive: '#ffbc54',
        emissiveIntensity: 1.8,
        roughness: 0.25,
      }),
      flower: new THREE.MeshStandardMaterial({ color: '#e67d9e', roughness: 0.78 }),
    };
    this.scene.add(this.buildGroup);
    this.buildReticleGeo = new THREE.EdgesGeometry(this.blockBoxGeo);
    this.buildReticleMat = new THREE.LineBasicMaterial({
      color: '#f4f1eb',
      transparent: true,
      opacity: 0.85,
    });
    this.buildReticle = new THREE.LineSegments(this.buildReticleGeo, this.buildReticleMat);
    this.buildReticle.visible = false;
    this.scene.add(this.buildReticle);
    this.loadSavedBlocks();

    // Start inside the bright cozy Living Lounge waving together!
    this.playerPos.set(-1.3, 0, 2.2);
    this.partnerPos.set(-2.2, 0, 3.3);
    this.playerYaw = -Math.PI * 0.65;
    this.partnerYaw = Math.PI * 0.35;
    this.applyLightingForPreset('day', 1);

    // Event bindings (pointer capture on canvas for smooth desktop + multi-touch dragging)
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    dom.addEventListener('pointerdown', this.handlePointerDown);
    dom.addEventListener('pointermove', this.handlePointerMove);
    dom.addEventListener('pointerup', this.handlePointerUp);
    dom.addEventListener('pointercancel', this.handlePointerCancel);
    dom.addEventListener('wheel', this.handleWheel, { passive: false });
    dom.addEventListener('contextmenu', this.handleContextMenu);

    this.pushHUD(true);
    this.clock.start();
    this.tick();
  }

  private handleContextLost = (e: Event) => {
    e.preventDefault();
    this.errorMessage = 'Graphics context paused — waiting to restore.';
    this.pushHUD(true);
  };

  private handleContextRestored = () => {
    this.errorMessage = null;
    this.pushHUD(true);
  };

  private handleContextMenu = (e: MouseEvent) => {
    e.preventDefault();
  };

  private handleResize = () => {
    if (this.disposed) return;
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private handleKeyDown = (e: KeyboardEvent) => {
    if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
    this.keys[e.code] = true;

    if (e.code === 'KeyE') {
      this.triggerNearbyInteract();
    } else if (e.code === 'Space' && this.playerGrounded && this.playerActivity !== 'sleep_l') {
      if (this.activeCarId !== null) {
        this.carSpeed = THREE.MathUtils.damp(this.carSpeed, 0, 8, 0.08);
      } else if (this.isSitting(this.playerActivity) || this.playerActivity === 'cook_stove') {
        this.standUp();
      } else {
        this.playerVelY = 6.2;
        this.playerGrounded = false;
      }
    } else if (e.code === 'KeyR') {
      const next: RoofMode = this.roofMode === 'auto' ? 'off' : this.roofMode === 'off' ? 'on' : 'auto';
      this.setRoofMode(next);
    } else if (e.code === 'KeyT') {
      this.cycleTVChannel();
    }
  };

  private handleKeyUp = (e: KeyboardEvent) => {
    this.keys[e.code] = false;
  };

  private handlePointerDown = (e: PointerEvent) => {
    if (e.button === 2 && this.buildMode) {
      this.tryBreakBlockAtPointer(e);
      return;
    }
    if (this.dragPointerId !== null) return;
    this.dragPointerId = e.pointerId;
    this.pointerDown = true;
    this.pointerMoved = false;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
    this.renderer.domElement.style.cursor = 'grabbing';
    try {
      this.renderer.domElement.setPointerCapture(e.pointerId);
    } catch {
      // ignore if capture unsupported
    }
  };

  private handlePointerMove = (e: PointerEvent) => {
    if (!this.pointerDown || e.pointerId !== this.dragPointerId) {
      if (!this.pointerDown && this.buildMode) {
        this.updateBuildReticle(e);
      }
      return;
    }
    this.buildReticle.visible = false;
    const dx = e.clientX - this.lastPointerX;
    const dy = e.clientY - this.lastPointerY;
    if (Math.hypot(dx, dy) > 4) this.pointerMoved = true;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;

    if (this.camMode === 'cinema') return;
    this.camYaw -= dx * 0.0075;
    this.camPitch = THREE.MathUtils.clamp(this.camPitch + dy * 0.0065, 0.2, 1.28);
  };

  private updateBuildReticle(e: PointerEvent): void {
    if (!this.buildMode || e.target !== this.renderer.domElement) {
      this.buildReticle.visible = false;
      return;
    }
    this.updatePointerNDC(e);
    this.raycaster.setFromCamera(this.pointerNDC, this.camera);
    if (!this.raycaster.ray.intersectPlane(_groundPlane, _hitPoint)) {
      this.buildReticle.visible = false;
      return;
    }
    const gx = Math.round(_hitPoint.x);
    const gz = Math.round(_hitPoint.z);
    if (
      (gx >= -10 && gx <= 10 && gz >= -8 && gz <= 10) ||
      Math.abs(gx) > 26 ||
      Math.abs(gz) > 26
    ) {
      this.buildReticle.visible = false;
      return;
    }
    let gy = 0.32;
    for (const b of this.placedBlocks) {
      if (b.x === gx && b.z === gz) {
        gy = Math.max(gy, b.y + 1);
      }
    }
    if (gy > 6.5) {
      this.buildReticle.visible = false;
      return;
    }
    this.buildReticle.position.set(gx, gy, gz);
    this.buildReticle.visible = true;
  }

  private handlePointerUp = (e: PointerEvent) => {
    if (e.pointerId !== this.dragPointerId) return;
    try {
      if (this.renderer.domElement.hasPointerCapture(e.pointerId)) {
        this.renderer.domElement.releasePointerCapture(e.pointerId);
      }
    } catch {
      // ignore
    }
    this.renderer.domElement.style.cursor = 'grab';
    const wasTap = !this.pointerMoved;
    this.dragPointerId = null;
    this.pointerDown = false;
    if (wasTap) {
      if (this.buildMode) {
        if (e.shiftKey) this.tryBreakBlockAtPointer(e);
        else this.tryPlaceBlockAtPointer(e);
      } else {
        this.tryClickMoveAtPointer(e);
      }
    }
  };

  private handlePointerCancel = (e: PointerEvent) => {
    if (e.pointerId !== this.dragPointerId) return;
    this.dragPointerId = null;
    this.pointerDown = false;
    this.renderer.domElement.style.cursor = 'grab';
  };

  private handleWheel = (e: WheelEvent) => {
    e.preventDefault();
    this.camDist = THREE.MathUtils.clamp(this.camDist + e.deltaY * 0.008, 4.5, 22);
  };

  private updatePointerNDC(e: PointerEvent): void {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointerNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  }

  private tryClickMoveAtPointer(e: PointerEvent): void {
    if (this.activeCarId !== null) return;
    this.updatePointerNDC(e);
    this.raycaster.setFromCamera(this.pointerNDC, this.camera);
    const hit = new THREE.Vector3();
    if (this.raycaster.ray.intersectPlane(_groundPlane, hit)) {
      if (hit.length() < 42) {
        if (this.isSitting(this.playerActivity) || this.playerActivity === 'sleep_l' || this.playerActivity === 'cook_stove') {
          this.standUp();
        }
        this.clickMoveTarget = new THREE.Vector3(hit.x, 0, hit.z);
      }
    }
  }

  private tryPlaceBlockAtPointer(e: PointerEvent): void {
    this.updatePointerNDC(e);
    this.raycaster.setFromCamera(this.pointerNDC, this.camera);
    const hit = new THREE.Vector3();
    if (!this.raycaster.ray.intersectPlane(_groundPlane, hit)) return;

    const gx = Math.round(hit.x);
    const gz = Math.round(hit.z);
    // Protect core house interior footprint
    if (gx >= -10 && gx <= 10 && gz >= -8 && gz <= 10) {
      this.moodLabel = 'Build outside around the garden & yard';
      this.pushHUD(true);
      return;
    }
    if (Math.abs(gx) > 26 || Math.abs(gz) > 26) return;

    // Stack vertically if block already exists at x, z
    let gy = 0.32;
    for (const b of this.placedBlocks) {
      if (b.x === gx && b.z === gz) {
        gy = Math.max(gy, b.y + 1);
      }
    }
    if (gy > 6.5) return;

    this.addVoxelBlock(gx, gy, gz, this.selectedBlock);
    this.audio.playBlockPlace();
    this.saveBlocks();
    this.updateBuildReticle(e);
    this.pushHUD(true);
  }

  private tryBreakBlockAtPointer(e: PointerEvent): void {
    this.updatePointerNDC(e);
    this.raycaster.setFromCamera(this.pointerNDC, this.camera);
    const meshes = this.placedBlocks.map((b) => b.mesh);
    const hits = this.raycaster.intersectObjects(meshes, false);
    if (hits.length === 0) return;
    const hitMesh = hits[0].object;
    const idx = this.placedBlocks.findIndex((b) => b.mesh === hitMesh);
    if (idx >= 0) {
      this.buildGroup.remove(this.placedBlocks[idx].mesh);
      this.placedBlocks.splice(idx, 1);
      this.audio.playClick();
      this.saveBlocks();
      this.pushHUD(true);
    }
  }

  private addVoxelBlock(x: number, y: number, z: number, type: BuildBlockType): void {
    const mesh = new THREE.Mesh(this.blockBoxGeo, this.blockMaterials[type]);
    mesh.position.set(x, y, z);
    mesh.castShadow = type !== 'glass' && type !== 'lantern';
    mesh.receiveShadow = true;
    this.buildGroup.add(mesh);
    this.placedBlocks.push({ x, y, z, type, mesh });
  }

  private saveBlocks(): void {
    try {
      const payload = this.placedBlocks.map((b) => ({ x: b.x, y: b.y, z: b.z, type: b.type }));
      localStorage.setItem(STORAGE_BLOCKS_KEY, JSON.stringify(payload));
    } catch {
      // ignore storage quota errors
    }
  }

  private loadSavedBlocks(): void {
    try {
      const raw = localStorage.getItem(STORAGE_BLOCKS_KEY);
      if (!raw) return;
      const arr = JSON.parse(raw) as { x: number; y: number; z: number; type: BuildBlockType }[];
      arr.forEach((b) => {
        if (b.type in BUILD_BLOCK_META) {
          this.addVoxelBlock(b.x, b.y, b.z, b.type);
        }
      });
    } catch {
      // ignore malformed storage
    }
  }

  public clearPlacedBlocks(): void {
    this.placedBlocks.forEach((b) => this.buildGroup.remove(b.mesh));
    this.placedBlocks.length = 0;
    this.saveBlocks();
    this.audio.playClick();
    this.pushHUD(true);
  }

  // === PUBLIC ACTIONS CALLED BY REACT HUD ===
  public setJoystickInput(x: number, y: number): void {
    const mag = Math.hypot(x, y);
    if (mag > 1) {
      this.joystickX = x / mag;
      this.joystickY = y / mag;
    } else {
      this.joystickX = x;
      this.joystickY = y;
    }
  }

  public jump(): void {
    if (this.activeCarId !== null) {
      this.exitCar();
      return;
    }
    if (this.playerActivity === 'sleep_l') return;
    if (this.isSitting(this.playerActivity)) {
      this.standUp();
      return;
    }
    if (this.playerGrounded) {
      this.playerVelY = 6.2;
      this.playerGrounded = false;
    }
  }

  private getCar(id: CarId): VoxelCar | undefined {
    return this.world.cars.find((c) => c.id === id);
  }

  public enterCarDate(id: CarId): void {
    const car = this.getCar(id);
    if (!car) return;
    if (this.activeCarId === id) {
      this.exitCar();
      return;
    }
    this.activeEmote = 'none';
    this.emotePartnerSync = false;
    this.emoteGlideActive = false;
    this.isHoldingHands = false;
    this.isCooking = false;
    this.buildMode = false;
    this.buildReticle.visible = false;
    this.clickMoveTarget = null;

    this.activeCarId = id;
    this.carSpeed = 0;
    this.carSteer = 0;
    this.carHeartTimer = 0.9;
    this.playerActivity = 'drive_car';
    this.partnerActivity = 'ride_car';
    this.playerGrounded = true;
    this.playerVelY = 0;
    this.playerSpeed = 0;
    this.partnerSpeed = 0;

    // Position camera behind the car ready for the scenic drive
    const yaw = car.group.rotation.y;
    this.camYaw = yaw + Math.PI;
    this.camPitch = 0.34;
    this.camDist = 9.4;
    this.moodLabel = `Date Drive in ${car.label}`;
    this.audio.playHeartChime();
    this.spawnBurst('heart', _tmpPos.set(car.group.position.x, car.group.position.y + 0.6, car.group.position.z), 8);
    this.pushHUD(true);
  }

  public exitCar(): void {
    if (this.activeCarId === null) return;
    const car = this.getCar(this.activeCarId);
    if (car) {
      const yaw = car.group.rotation.y;
      const cx = car.group.position.x;
      const cz = car.group.position.z;
      // Place player cleanly outside left (driver) door and partner outside right (passenger) door
      this.playerPos.set(cx - Math.cos(yaw) * 2.15, 0, cz + Math.sin(yaw) * 2.15);
      this.partnerPos.set(cx + Math.cos(yaw) * 2.15, 0, cz - Math.sin(yaw) * 2.15);
      this.playerYaw = yaw;
      this.partnerYaw = yaw;
      this.resolveCollisions(this.playerPos);
      this.resolveCollisions(this.partnerPos);
      car.frontWheelPivots.forEach((p) => {
        p.rotation.y = 0;
      });
    }
    this.activeCarId = null;
    this.carSpeed = 0;
    this.carSteer = 0;
    this.playerActivity = 'idle';
    this.partnerActivity = 'idle';
    this.moodLabel = 'At Home Together';
    this.audio.playClick();
    this.pushHUD(true);
  }

  public swimTogether(): void {
    if (this.activeCarId !== null) this.exitCar();
    if (this.playerActivity === 'swim_l') {
      this.exitPool();
      return;
    }
    this.activeEmote = 'none';
    this.emotePartnerSync = false;
    this.emoteGlideActive = false;
    this.isHoldingHands = false;
    this.isCooking = false;
    this.clickMoveTarget = null;
    this.playerGrounded = true;
    this.playerVelY = 0;

    const sL = this.world.pool.swimSpots.left;
    const sR = this.world.pool.swimSpots.right;
    this.playerPos.set(sL.x, sL.y, sL.z);
    this.playerYaw = sL.rotY;
    this.playerActivity = 'swim_l';

    this.partnerPos.set(sR.x, sR.y, sR.z);
    this.partnerYaw = sR.rotY;
    this.partnerActivity = 'swim_r';

    this.camYaw = 0.38;
    this.camPitch = 0.46;
    this.camDist = 11.4;
    this.moodLabel = 'Swimming Together';
    this.audio.playHeartChime();
    this.spawnBurst('spark', _tmpPos.set(this.world.pool.center.x, 0.25, this.world.pool.center.z), 8);
    this.spawnBurst('heart', _tmpPos.set(this.world.pool.center.x, 0.4, this.world.pool.center.z), 6);
    this.pushHUD(true);
  }

  public exitPool(): void {
    if (this.playerActivity !== 'swim_l') return;
    this.playerPos.set(4.5, 0, 14.6);
    this.partnerPos.set(4.5, 0, 16.0);
    this.playerYaw = -Math.PI / 2;
    this.partnerYaw = -Math.PI / 2;
    this.playerActivity = 'idle';
    this.partnerActivity = 'idle';
    this.moodLabel = 'Poolside Sun Deck';
    this.audio.playClick();
    this.pushHUD(true);
  }

  public sitPondTableTogether(): void {
    if (this.activeCarId !== null) this.exitCar();
    this.activeEmote = 'none';
    this.isCooking = false;
    this.bedTalkLine = null;
    this.emoteGlideActive = false;
    this.clickMoveTarget = null;
    const sL = this.world.pondTableSeats.left;
    const sR = this.world.pondTableSeats.right;
    this.playerPos.set(sL.x, sL.y, sL.z);
    this.playerYaw = sL.rotY;
    this.playerActivity = 'sit_pond_table_l';

    this.partnerPos.set(sR.x, sR.y, sR.z);
    this.partnerYaw = sR.rotY;
    this.partnerActivity = 'sit_pond_table_r';

    this.camYaw = 0.25;
    this.camPitch = 0.44;
    this.camDist = 6.8;
    this.moodLabel = this.isHoldingHands ? 'Holding Hands by Pool' : 'Relaxing by the Pool';
    this.audio.playHeartChime();
    this.spawnBurst('heart', _tmpPos.set(this.world.pondTableCenter.x, 1.0, this.world.pondTableCenter.z), 7);
    this.pushHUD(true);
  }

  public sitPoolLoungers(): void {
    if (this.activeCarId !== null) this.exitCar();
    if (this.playerActivity === 'lounger_l') {
      this.standUp();
      return;
    }
    this.wardrobeOpen = null;
    this.activeEmote = 'none';
    this.emotePartnerSync = false;
    this.emoteGlideActive = false;
    this.isCooking = false;
    this.bedTalkLine = null;
    this.clickMoveTarget = null;
    this.playerGrounded = true;
    this.playerVelY = 0;

    const lL = this.world.pool.loungerSeats.left;
    const lR = this.world.pool.loungerSeats.right;
    this.playerPos.set(lL.x, lL.y, lL.z);
    this.playerYaw = lL.rotY;
    this.playerActivity = 'lounger_l';

    this.partnerPos.set(lR.x, lR.y, lR.z);
    this.partnerYaw = lR.rotY;
    this.partnerActivity = 'lounger_r';

    this.camYaw = 0.28;
    this.camPitch = 0.38;
    this.camDist = 6.9;
    this.moodLabel = 'Sunbathing Under Umbrella';
    this.audio.playHeartChime();
    this.spawnBurst('heart', _tmpPos.set(this.world.pool.center.x, 1.0, this.world.pool.bounds.deckMinZ + 0.72), 6);
    this.pushHUD(true);
  }

  public openAlmira(who: 'boy' | 'girl' | null): void {
    if (who === null) {
      this.wardrobeOpen = null;
      this.moodLabel = 'At Home Together';
      this.audio.playClick();
      this.pushHUD(true);
      return;
    }
    if (this.activeCarId !== null) this.exitCar();
    if (this.playerActivity === 'swim_l') this.exitPool();
    if (this.isSitting(this.playerActivity) || this.playerActivity === 'sleep_l' || this.playerActivity === 'cook_stove') {
      this.standUp();
    }
    this.activeEmote = 'none';
    this.emotePartnerSync = false;
    this.emoteGlideActive = false;
    this.isHoldingHands = false;
    this.clickMoveTarget = null;
    this.wardrobeOpen = who;

    const spot = this.house.almiras[who].standSpot;
    if (who === 'boy') {
      this.playerPos.set(spot.x, 0, spot.z);
      // Face camera slightly outward so user clearly sees front of outfit + open almira behind!
      this.playerYaw = spot.rotY + Math.PI;
      // Strict rule: Maya waits politely on the bedroom rug outside His Almira zone
      this.partnerPos.set(4.55, 0, -1.55);
      this.partnerYaw = Math.PI * 0.55;
      this.camYaw = -Math.PI / 2 - 0.14; // positioned West looking East at player + open His Almira
      this.camPitch = 0.22;
      this.camDist = 4.6;
      this.moodLabel = 'His Almira · Boy Only';
    } else {
      this.partnerPos.set(spot.x, 0, spot.z);
      this.partnerYaw = spot.rotY + Math.PI;
      // Strict rule: Boy waits politely outside Hers Almira corner
      this.playerPos.set(5.55, 0, -1.45);
      this.playerYaw = -Math.PI * 0.6;
      this.camYaw = Math.PI / 2 + 0.14; // positioned East looking West at partner + open Hers Almira
      this.camPitch = 0.22;
      this.camDist = 4.6;
      this.moodLabel = 'Hers Almira · Girl Only';
    }
    this.audio.playDoor();
    this.spawnBurst('spark', _tmpPos.set(spot.x, 1.35, spot.z), 7);
    this.pushHUD(true);
  }

  public leaveHands(): void {
    if (!this.isHoldingHands) return;
    this.isHoldingHands = false;
    this.moodLabel = 'At Home Together';
    this.audio.playClick();
    this.pushHUD(true);
  }

  public spinDressingCharacter(who: 'boy' | 'girl', deltaYaw = Math.PI * 0.5): void {
    if (who === 'boy') {
      this.playerYaw += deltaYaw;
    } else {
      this.partnerYaw += deltaYaw;
    }
    this.audio.playClick();
  }

  public triggerEmote(emote: EmoteType): void {
    if (this.activeCarId !== null) this.exitCar();
    if (this.playerActivity === 'swim_l') this.exitPool();
    this.audio.playClick();
    this.clickMoveTarget = null;

    if (emote === 'holdhands') {
      this.isHoldingHands = !this.isHoldingHands;
      this.activeEmote = 'none';
      this.emoteGlideActive = false;
      this.moodLabel = this.isHoldingHands
        ? this.isSitting(this.playerActivity)
          ? 'Holding Hands Together'
          : 'Walking Hand in Hand'
        : 'At Home Together';
      if (this.isHoldingHands) {
        // Stay seated if already sitting (sofa, bed, loungers, window, floor, campfire!)
        if (this.playerActivity === 'sleep_l' || this.playerActivity === 'cook_stove') {
          this.standUp();
        }
        this.audio.playHeartChime();
        this.spawnBurst('heart', this.playerPos, 6);
      }
      this.pushHUD(true);
      return;
    }

    if (emote === 'sleep_hug' || emote === 'sleep_shoulder') {
      if (this.playerActivity !== 'sleep_l') {
        this.sleepTogether();
      }
      this.activeEmote = emote;
      this.emoteTime = 0;
      this.emoteDuration = 8.5;
      this.emotePartnerSync = true;
      this.emoteGlideActive = false;
      this.isHoldingHands = false;
      this.moodLabel = emote === 'sleep_hug' ? 'Hugging in Sleep' : 'Sleeping on Shoulder';
      this.audio.playHeartChime();
      this.spawnBurst('heart', _tmpPos.set(5.2, this.playerPos.y + 0.1, this.playerPos.z - 1.35), 9);
      this.pushHUD(true);
      return;
    }

    if (emote === 'cuddle') {
      if (!this.isSitting(this.playerActivity) && this.playerActivity !== 'sleep_l') {
        this.sitOnSofa();
      }
      this.activeEmote = 'cuddle';
      this.emoteTime = 0;
      this.emoteDuration = 6.0;
      this.emotePartnerSync = true;
      this.emoteGlideActive = false;
      this.moodLabel = 'Cuddling Together';
      this.audio.playHeartChime();
      this.spawnBurst('heart', this.playerPos, 10);
      this.pushHUD(true);
      return;
    }

    if (emote === 'none') {
      this.activeEmote = 'none';
      this.emotePartnerSync = false;
      this.emoteGlideActive = false;
      this.moodLabel = 'At Home Together';
      this.pushHUD(true);
      return;
    }

    // Stand up for standing two-partner emotes
    if (this.isSitting(this.playerActivity) || this.playerActivity === 'sleep_l' || this.playerActivity === 'cook_stove') {
      this.standUp();
    }

    this.activeEmote = emote;
    this.emoteTime = 0;
    // Keep isHoldingHands locked until user explicitly presses "Leave Hand" (or toggles Hold Hands)!
    this.emoteGlideActive = false;

    const synced =
      emote === 'hug' ||
      emote === 'sidehug' ||
      emote === 'kiss' ||
      emote === 'foreheadkiss' ||
      emote === 'cheekkiss' ||
      emote === 'blowkiss' ||
      emote === 'propose' ||
      emote === 'shy' ||
      emote === 'blush' ||
      emote === 'heartarms' ||
      emote === 'pathead' ||
      emote === 'boop' ||
      emote === 'piggyback' ||
      emote === 'laugh' ||
      emote === 'handshake' ||
      emote === 'highfive' ||
      emote === 'fistbump' ||
      emote === 'bow' ||
      emote === 'salute' ||
      emote === 'wink' ||
      emote === 'groove' ||
      emote === 'dab' ||
      emote === 'sing' ||
      emote === 'scold' ||
      emote === 'angry' ||
      emote === 'sad' ||
      emote === 'happy' ||
      emote === 'slowdance';
    this.emotePartnerSync = synced;

    if (synced) {
      // Glide partners smoothly face-to-face to exact contact distance for each emote
      const distMap: Record<string, number> = {
        hug: 0.5,
        sidehug: 0.62,
        kiss: 0.62,
        foreheadkiss: 0.58,
        cheekkiss: 0.58,
        blowkiss: 1.55,
        propose: 1.08,
        shy: 1.25,
        blush: 1.2,
        heartarms: 1.25,
        pathead: 0.7,
        boop: 0.72,
        piggyback: 0.42,
        laugh: 1.85,
        scold: 1.9,
        angry: 2.05,
        sad: 1.75,
        happy: 1.8,
        handshake: 1.0,
        highfive: 0.92,
        fistbump: 0.96,
        bow: 1.25,
        salute: 1.2,
        wink: 1.15,
        groove: 1.28,
        dab: 1.32,
        sing: 1.1,
        slowdance: 0.68,
      };
      const dist = distMap[emote] ?? 0.95;
      const baseY = this.playerPos.y;
      if (this.worldMode === 'city') {
        if (this.partnerDroppedOff) {
          this.partnerDroppedOff = false;
          this.partnerPlaceLabel = 'With You';
        }
        const gap = Math.hypot(this.partnerPos.x - this.playerPos.x, this.partnerPos.z - this.playerPos.z);
        if (gap > 3.2 || Math.abs(this.partnerPos.y - baseY) > 1.0) {
          const sx = Math.cos(this.playerYaw);
          const sz = -Math.sin(this.playerYaw);
          this.partnerPos.set(this.playerPos.x + sx * 1.15, baseY, this.playerPos.z + sz * 1.15);
          this.partnerYaw = this.playerYaw + Math.PI;
        }
      }
      const midX = (this.playerPos.x + this.partnerPos.x) * 0.5;
      const midZ = (this.playerPos.z + this.partnerPos.z) * 0.5;
      const safeX = this.worldMode === 'city' ? midX : THREE.MathUtils.clamp(midX, -34, 34);
      const safeZ = this.worldMode === 'city' ? midZ : THREE.MathUtils.clamp(midZ, -26, 29);
      this.danceCenter.set(safeX, baseY, safeZ);
      if (emote === 'sidehug') {
        // Side-by-side facing the SAME forward yaw so player's right arm wraps cleanly behind partner
        const yaw = this.playerYaw;
        const sideX = Math.cos(yaw);
        const sideZ = -Math.sin(yaw);
        this.danceStartYaw = yaw;
        this.emotePlayerTarget.set(safeX - sideX * (dist * 0.5), baseY, safeZ - sideZ * (dist * 0.5));
        this.emotePartnerTarget.set(safeX + sideX * (dist * 0.5), baseY, safeZ + sideZ * (dist * 0.5));
        this.emotePlayerYawTarget = yaw;
        this.emotePartnerYawTarget = yaw;
      } else {
        this.danceStartYaw = Math.atan2(this.partnerPos.x - this.playerPos.x, this.partnerPos.z - this.playerPos.z);

        const dirX = Math.sin(this.danceStartYaw);
        const dirZ = Math.cos(this.danceStartYaw);
        this.emotePlayerTarget.set(safeX - dirX * (dist * 0.5), baseY, safeZ - dirZ * (dist * 0.5));
        this.emotePartnerTarget.set(safeX + dirX * (dist * 0.5), baseY, safeZ + dirZ * (dist * 0.5));
        this.emotePlayerYawTarget = Math.atan2(
          this.emotePartnerTarget.x - this.emotePlayerTarget.x,
          this.emotePartnerTarget.z - this.emotePlayerTarget.z
        );
        this.emotePartnerYawTarget = this.emotePlayerYawTarget + Math.PI;
      }
      this.emoteGlideActive = true;
      this.emoteGlideEnd = 0;
    }

    if (emote === 'hug') {
      this.emoteDuration = 4.6;
      this.moodLabel = 'Sharing a Warm Hug';
      this.audio.playHeartChime();
      this.spawnBurst('heart', this.danceCenter, 8);
    } else if (emote === 'sidehug') {
      this.emoteDuration = 5.2;
      this.moodLabel = 'Warm Side Hug';
      this.audio.playHeartChime();
      this.spawnBurst('heart', this.danceCenter, 9);
    } else if (emote === 'kiss') {
      this.emoteDuration = 3.8;
      this.moodLabel = 'Sweet Kiss';
      this.audio.playHeartChime();
      this.spawnBurst('heart', this.danceCenter, 10);
    } else if (emote === 'foreheadkiss') {
      this.emoteDuration = 4.0;
      this.moodLabel = 'Forehead Kiss';
      this.audio.playHeartChime();
      this.spawnBurst('heart', this.danceCenter, 9);
    } else if (emote === 'cheekkiss') {
      this.emoteDuration = 3.6;
      this.moodLabel = 'Cheek Kiss';
      this.audio.playHeartChime();
      this.spawnBurst('heart', this.danceCenter, 9);
    } else if (emote === 'blowkiss') {
      this.emoteDuration = 2.8;
      this.moodLabel = 'Blowing a Kiss';
      this.audio.playHeartChime();
      this.spawnDirectedHeart(this.playerPos, this.partnerPos);
    } else if (emote === 'propose') {
      this.emoteDuration = 5.4;
      this.moodLabel = 'Will You Marry Me?';
      this.audio.playHeartChime();
      this.spawnBurst('spark', this.danceCenter, 8);
      this.spawnBurst('heart', this.danceCenter, 8);
    } else if (emote === 'shy') {
      this.emoteDuration = 3.8;
      this.moodLabel = 'Feeling Shy';
      this.audio.playHeartChime();
      this.spawnBurst('heart', this.playerPos, 5);
    } else if (emote === 'blush') {
      this.emoteDuration = 3.4;
      this.moodLabel = 'Blushing Hard';
      this.audio.playHeartChime();
      this.spawnBurst('heart', this.danceCenter, 6);
    } else if (emote === 'heartarms') {
      this.emoteDuration = 3.8;
      this.moodLabel = 'Sending Love!';
      this.audio.playHeartChime();
      this.spawnBurst('heart', this.danceCenter, 9);
    } else if (emote === 'pathead') {
      this.emoteDuration = 3.4;
      this.moodLabel = 'Gentle Head Pat';
      this.audio.playHeartChime();
      this.spawnBurst('spark', this.partnerPos, 7);
    } else if (emote === 'boop') {
      this.emoteDuration = 2.6;
      this.moodLabel = 'Nose Boop!';
      this.audio.playClick();
      this.spawnBurst('spark', this.partnerPos, 6);
    } else if (emote === 'piggyback') {
      this.emoteDuration = 4.2;
      this.moodLabel = 'Piggyback Ride!';
      this.audio.playClap();
      this.spawnBurst('heart', this.danceCenter, 8);
    } else if (emote === 'laugh') {
      this.emoteDuration = 3.2;
      this.moodLabel = 'Laughing Together';
      this.audio.playClap();
      this.spawnBurst('spark', this.danceCenter, 7);
    } else if (emote === 'handshake') {
      this.emoteDuration = 3.2;
      this.moodLabel = 'Friendly Handshake';
      this.spawnBurst('spark', this.danceCenter, 7);
    } else if (emote === 'highfive') {
      this.emoteDuration = 2.0;
      this.moodLabel = 'High Five!';
      window.setTimeout(() => {
        if (this.disposed) return;
        this.audio.playClap();
        this.spawnBurst('spark', this.danceCenter, 8);
      }, 480);
    } else if (emote === 'fistbump') {
      this.emoteDuration = 2.4;
      this.moodLabel = 'Fist Bump!';
      window.setTimeout(() => {
        if (this.disposed) return;
        this.audio.playClap();
        this.spawnBurst('spark', this.danceCenter, 7);
      }, 420);
    } else if (emote === 'bow') {
      this.emoteDuration = 2.6;
      this.moodLabel = 'Polite Bow';
      this.spawnBurst('spark', this.danceCenter, 5);
    } else if (emote === 'salute') {
      this.emoteDuration = 2.6;
      this.moodLabel = 'Ready & Saluting!';
      this.spawnBurst('spark', this.playerPos, 5);
    } else if (emote === 'wink') {
      this.emoteDuration = 2.6;
      this.moodLabel = 'Cheeky Wink';
      this.audio.playHeartChime();
      this.spawnBurst('spark', this.playerPos, 6);
    } else if (emote === 'slowdance') {
      this.emoteDuration = 7.5;
      this.moodLabel = 'Slow Dancing Together';
      this.audio.playHeartChime();
      this.spawnBurst('note', this.danceCenter, 6);
    } else if (emote === 'wave') {
      this.emoteDuration = 2.8;
      this.moodLabel = 'Waving Hello';
      this.emotePartnerSync = true;
    } else if (emote === 'cheer') {
      this.emoteDuration = 2.8;
      this.moodLabel = 'Celebrating Together!';
      this.emotePartnerSync = true;
      this.audio.playClap();
      this.spawnBurst('spark', this.playerPos, 7);
    } else if (emote === 'jumpjoy') {
      this.emoteDuration = 3.0;
      this.moodLabel = 'Jumping for Joy!';
      this.emotePartnerSync = true;
      this.audio.playClap();
      this.spawnBurst('spark', this.playerPos, 7);
    } else if (emote === 'spin') {
      this.emoteDuration = 3.2;
      this.moodLabel = 'Happy Twirl!';
      this.emotePartnerSync = true;
      this.audio.playHeartChime();
      this.spawnBurst('note', this.playerPos, 6);
    } else if (emote === 'groove') {
      this.emoteDuration = 5.4;
      this.moodLabel = 'Grooving Together!';
      this.audio.playClap();
      this.spawnBurst('note', this.danceCenter, 7);
    } else if (emote === 'dab') {
      this.emoteDuration = 2.4;
      this.moodLabel = 'Synced Dab!';
      this.audio.playClap();
      this.spawnBurst('spark', this.danceCenter, 7);
    } else if (emote === 'sing') {
      this.emoteDuration = 5.6;
      this.moodLabel = 'Singing Together';
      this.audio.playHeartChime();
      this.spawnBurst('note', this.danceCenter, 8);
    } else if (emote === 'scold') {
      this.emoteDuration = 4.6;
      this.moodLabel = 'Playfully Scolding!';
      this.audio.playClick();
      this.spawnBurst('exclaim', this.emotePlayerTarget, 4);
      this.spawnBurst('spark', this.emotePartnerTarget, 3);
    } else if (emote === 'angry') {
      this.emoteDuration = 4.2;
      this.moodLabel = 'Feeling Annoyed';
      this.audio.playClick();
      this.spawnBurst('anger', this.emotePlayerTarget, 4);
      this.spawnBurst('anger', this.emotePartnerTarget, 4);
    } else if (emote === 'sad') {
      this.emoteDuration = 4.6;
      this.moodLabel = 'Feeling Sad';
      this.audio.playHeartChime();
      this.spawnBurst('tear', this.emotePlayerTarget, 5);
      this.spawnBurst('heart', this.emotePartnerTarget, 4);
    } else if (emote === 'happy') {
      this.emoteDuration = 4.0;
      this.moodLabel = 'So Happy Together!';
      this.audio.playHeartChime();
      this.spawnBurst('spark', this.emotePlayerTarget, 5);
      this.spawnBurst('spark', this.emotePartnerTarget, 5);
      this.spawnBurst('heart', this.danceCenter, 5);
    }

    this.pushHUD(true);
  }

  public toggleSitStand(): void {
    if (this.activeCarId !== null) {
      this.exitCar();
      return;
    }
    if (this.playerActivity === 'swim_l') {
      this.exitPool();
      return;
    }
    if (this.isSitting(this.playerActivity) || this.playerActivity === 'sleep_l' || this.playerActivity === 'cook_stove') {
      this.standUp();
      return;
    }
    // Check if near any sittable spot first
    const dSofa = Math.hypot(this.playerPos.x - -3.75, this.playerPos.z - 2.2);
    const dDining = Math.hypot(this.playerPos.x - -5.1, this.playerPos.z - -3.7);
    const dWindow = Math.hypot(this.playerPos.x - 4.9, this.playerPos.z - 6.0);
    const dPondTable = Math.hypot(
      this.playerPos.x - this.world.pondTableCenter.x,
      this.playerPos.z - this.world.pondTableCenter.z
    );
    const dLoungers = Math.hypot(
      this.playerPos.x - this.world.pool.center.x,
      this.playerPos.z - (this.world.pool.bounds.deckMinZ + 0.75)
    );
    const dCamp = Math.hypot(this.playerPos.x - -6.8, this.playerPos.z - 15.2);

    if (dSofa < 3.6) {
      this.sitOnSofa();
    } else if (dDining < 3.2) {
      this.sitDiningTogether();
    } else if (dWindow < 2.8) {
      this.sitAtAnchor('sit_bench_window');
    } else if (dLoungers < 3.2) {
      this.sitPoolLoungers();
    } else if (dPondTable < 3.2) {
      this.sitPondTableTogether();
    } else if (dCamp < 3.4) {
      this.sitAtAnchor('sit_stump_l');
    } else {
      // Sit right where you are on the floor/grass with your partner side-by-side (keep holding hands!)
      this.activeEmote = 'none';
      this.bedTalkLine = null;
      this.clickMoveTarget = null;
      this.playerActivity = 'sit_floor';
      this.partnerActivity = 'sit_floor';
      const sideX = Math.cos(this.playerYaw);
      const sideZ = -Math.sin(this.playerYaw);
      this.partnerPos.set(this.playerPos.x + sideX * 0.96, 0, this.playerPos.z + sideZ * 0.96);
      this.resolveCollisions(this.partnerPos);
      this.partnerYaw = this.playerYaw;
      this.moodLabel = this.isHoldingHands ? 'Holding Hands Together' : 'Sitting Together';
      this.audio.playClick();
      this.pushHUD(true);
    }
  }

  public sitOnSofa(): void {
    if (this.activeCarId !== null) this.exitCar();
    this.activeEmote = 'none';
    this.bedTalkLine = null;
    this.isCooking = false;
    this.clickMoveTarget = null;
    const sL = this.house.seats.sit_sofa_l;
    const sR = this.house.seats.sit_sofa_r;
    this.playerPos.set(sL.x, sL.y, sL.z);
    this.playerYaw = sL.rotY;
    this.playerActivity = 'sit_sofa_l';

    this.partnerPos.set(sR.x, sR.y, sR.z);
    this.partnerYaw = sR.rotY;
    this.partnerActivity = 'sit_sofa_r';

    this.camYaw = 1.05;
    this.camPitch = 0.42;
    this.camDist = 9.2;
    this.moodLabel = this.isHoldingHands ? 'Holding Hands on Sofa' : 'Relaxing on Sofa';
    this.audio.playClick();
    this.pushHUD(true);
  }

  public watchTVTogether(): void {
    if (this.tvChannel === 'off') {
      this.tvChannel = 'sunset';
    }
    this.sitOnSofa();
    this.playerActivity = 'watch_tv';
    this.partnerActivity = 'watch_tv';
    this.partnerPos.set(this.house.seats.sit_sofa_r.x, this.house.seats.sit_sofa_r.y, this.house.seats.sit_sofa_r.z);
    this.moodLabel = 'Watching TV Together';
    this.pushHUD(true);
  }

  public cycleTVChannel(): void {
    const idx = TV_SEQUENCE.indexOf(this.tvChannel);
    this.tvChannel = TV_SEQUENCE[(idx + 1) % TV_SEQUENCE.length];
    this.audio.playClick();
    if (this.playerActivity === 'sit_sofa_l' || this.playerActivity === 'watch_tv') {
      this.moodLabel = this.tvChannel === 'off' ? 'TV Turned Off' : 'Watching TV Together';
    }
    this.pushHUD(true);
  }

  public cookForPartner(): void {
    if (this.activeCarId !== null) this.exitCar();
    this.activeEmote = 'none';
    this.isHoldingHands = false;
    this.emoteGlideActive = false;
    this.clickMoveTarget = null;
    this.playerPos.set(-4.35, 0, -5.25);
    this.playerYaw = Math.PI;
    this.playerActivity = 'cook_stove';

    this.partnerPos.set(-3.35, 0, -5.1);
    this.partnerYaw = Math.PI + 0.45;
    this.partnerActivity = 'cook_watch';

    this.isCooking = true;
    this.cookTimer = 4.4;
    this.cookParticleTimer = 0.35;
    this.dinnerServed = false;
    this.camYaw = 0.55;
    this.camPitch = 0.42;
    this.camDist = 7.2;
    this.moodLabel = 'Cooking for Partner';
    this.audio.playHeartChime();
    this.spawnBurst('spark', new THREE.Vector3(-4.35, 1.25, -6.28), 7);
    this.pushHUD(true);
  }

  public sleepHug(): void {
    this.triggerEmote('sleep_hug');
    this.camYaw = 0.08;
    this.camPitch = 0.72;
    this.camDist = 5.4;
  }

  public sleepOnShoulder(): void {
    this.triggerEmote('sleep_shoulder');
    this.camYaw = 0.14;
    this.camPitch = 0.7;
    this.camDist = 5.6;
  }

  public sitDiningTogether(): void {
    if (this.activeCarId !== null) this.exitCar();
    this.activeEmote = 'none';
    this.bedTalkLine = null;
    this.isCooking = false;
    this.clickMoveTarget = null;
    const sL = this.house.seats.sit_dining_l;
    const sR = this.house.seats.sit_dining_r;
    this.playerPos.set(sL.x, sL.y, sL.z);
    this.playerYaw = sL.rotY;
    this.playerActivity = 'sit_dining_l';

    this.partnerPos.set(sR.x, sR.y, sR.z);
    this.partnerYaw = sR.rotY;
    this.partnerActivity = 'sit_dining_r';
    this.camYaw = 0.28;
    this.camPitch = 0.42;
    this.camDist = 6.2;
    this.moodLabel = this.activeDishId ? 'Enjoying Veg Meal' : 'Lunch & Dining Table';
    this.audio.playClick();
    this.pushHUD(true);
  }

  public serveVegDish(dishId: string): void {
    const dish = getVegDishById(dishId);
    if (!dish) return;
    if (this.playerActivity !== 'sit_dining_l') {
      this.sitDiningTogether();
    }
    this.activeDishId = dish.id;
    this.dinnerServed = true;
    this.isEating = true;
    this.eatReactionLine = dish.reaction;
    this.moodLabel = `Eating ${dish.name}`;
    this.camYaw = 0.22;
    this.camPitch = 0.42;
    this.camDist = 5.4;
    this.audio.playHeartChime();
    this.spawnBurst('heart', new THREE.Vector3(-5.1, 1.25, -3.7), 6);
    this.spawnBurst('spark', new THREE.Vector3(-5.1, 1.18, -3.7), 5);
    this.pushHUD(true);
  }

  public stopEating(): void {
    this.isEating = false;
    this.eatReactionLine = null;
    this.moodLabel = 'Lunch & Dining Table';
    this.audio.playClick();
    this.pushHUD(true);
  }

  public sitOnBed(
    pose:
      | 'bed_sit_edge'
      | 'bed_sit_lean'
      | 'bed_sit_cross'
      | 'bed_sit_kneel'
      | 'bed_both_hands'
      | 'bed_side_hug'
      | 'bed_talk' = 'bed_sit_edge'
  ): void {
    if (this.activeCarId !== null) this.exitCar();
    this.wardrobeOpen = null;
    this.activeEmote = 'none';
    this.emotePartnerSync = false;
    this.emoteGlideActive = false;
    this.isCooking = false;
    this.isEating = false;
    this.eatReactionLine = null;
    this.clickMoveTarget = null;
    this.playerGrounded = true;
    this.playerVelY = 0;

    if (pose !== 'bed_talk') {
      this.bedTalkLine = null;
    }

    if (pose === 'bed_sit_edge') {
      // Foot edge of bed, facing +Z with legs dangling naturally over edge
      this.playerPos.set(4.66, 0.74, -3.38);
      this.partnerPos.set(5.74, 0.74, -3.38);
      this.playerYaw = 0;
      this.partnerYaw = 0;
      this.camYaw = 0.14;
      this.camPitch = 0.34;
      this.camDist = 5.4;
      this.moodLabel = this.isHoldingHands ? 'Holding Hands on Bed' : 'Sitting on Bed Edge';
    } else if (pose === 'bed_sit_lean') {
      // Leaning comfortably against headboard pillows, legs stretched straight forward
      this.playerPos.set(4.56, 0.74, -5.68);
      this.partnerPos.set(5.84, 0.74, -5.68);
      this.playerYaw = 0;
      this.partnerYaw = 0;
      this.camYaw = 0.18;
      this.camPitch = 0.44;
      this.camDist = 5.8;
      this.moodLabel = this.isHoldingHands ? 'Holding Hands & Relaxing' : 'Leaning Back on Bed';
    } else if (pose === 'bed_sit_cross') {
      // Relaxed human cross-legged sit on middle of bed facing slightly inward
      this.playerPos.set(4.58, 0.74, -4.55);
      this.partnerPos.set(5.82, 0.74, -4.55);
      this.playerYaw = 0.56;
      this.partnerYaw = -0.56;
      this.camYaw = 0.18;
      this.camPitch = 0.44;
      this.camDist = 5.5;
      this.moodLabel = 'Chilling on Bed';
    } else if (pose === 'bed_sit_kneel') {
      // Cozy knees-folded position sitting upright facing each other warmly
      this.playerPos.set(4.62, 0.74, -4.55);
      this.partnerPos.set(5.78, 0.74, -4.55);
      this.playerYaw = 0.92;
      this.partnerYaw = -0.92;
      this.camYaw = 0.14;
      this.camPitch = 0.4;
      this.camDist = 5.3;
      this.moodLabel = 'Cozy Kneel on Bed';
    } else if (pose === 'bed_both_hands') {
      // Sitting face-to-face very close holding BOTH hands warmly on the bed!
      this.playerPos.set(4.68, 0.74, -4.58);
      this.partnerPos.set(5.72, 0.74, -4.58);
      this.playerYaw = Math.PI / 2;
      this.partnerYaw = -Math.PI / 2;
      this.camYaw = 0.08;
      this.camPitch = 0.34;
      this.camDist = 4.65;
      this.moodLabel = 'Holding Both Hands';
      this.audio.playHeartChime();
      this.spawnBurst('heart', _tmpPos.set(5.2, 1.48, -4.58), 7);
    } else if (pose === 'bed_side_hug') {
      // Sitting snug side-by-side facing forward against headboard pillows in a true side hug!
      this.playerPos.set(4.89, 0.74, -5.56);
      this.partnerPos.set(5.51, 0.74, -5.56);
      this.playerYaw = 0;
      this.partnerYaw = 0;
      this.camYaw = 0.08;
      this.camPitch = 0.32;
      this.camDist = 4.6;
      this.moodLabel = 'Warm Side Hug';
      this.audio.playHeartChime();
      this.spawnBurst('heart', _tmpPos.set(5.2, 1.56, -5.56), 9);
    } else {
      // Talking face-to-face warmly on bed
      this.playerPos.set(4.56, 0.74, -4.62);
      this.partnerPos.set(5.84, 0.74, -4.62);
      this.playerYaw = 1.24;
      this.partnerYaw = -1.24;
      this.camYaw = 0.12;
      this.camPitch = 0.38;
      this.camDist = 5.2;
      this.moodLabel = 'Pillow Talk';
    }

    this.playerActivity = pose;
    this.partnerActivity = pose;
    this.audio.playClick();
    this.pushHUD(true);
  }

  public talkOnBed(): void {
    const lines = [
      'You look so pretty today!',
      'Stay awake a little longer with me?',
      'Where should we drive tomorrow?',
      'I love spending nights just talking.',
      'Your smile makes my whole day.',
      'Want to swim in the pool later?',
    ];
    this.bedTalkLine = lines[this.bedTalkIdx % lines.length];
    this.bedTalkIdx++;
    this.sitOnBed('bed_talk');
    this.audio.playHeartChime();
    this.spawnBurst('heart', _tmpPos.set(5.2, 1.45, -4.65), 4);
    this.pushHUD(true);
  }

  public wakeToBed(): void {
    this.timePreset = 'day';
    this.sitOnBed('bed_sit_lean');
    this.moodLabel = 'Good Morning!';
    this.pushHUD(true);
  }

  public sleepTogether(): void {
    if (this.activeCarId !== null) this.exitCar();
    this.activeEmote = 'none';
    this.isHoldingHands = false;
    this.isCooking = false;
    this.bedTalkLine = null;
    this.clickMoveTarget = null;
    const bL = this.house.seats.sleep_l;
    const bR = this.house.seats.sleep_r;
    this.playerPos.set(bL.x, bL.y, bL.z);
    this.playerYaw = bL.rotY;
    this.playerActivity = 'sleep_l';

    this.partnerPos.set(bR.x, bR.y, bR.z);
    this.partnerYaw = bR.rotY;
    this.partnerActivity = 'sleep_r';

    this.timePreset = 'night';
    this.moodLabel = 'Sleeping Peacefully';
    this.camYaw = 0.25;
    this.camPitch = 0.72;
    this.camDist = 8.4;
    this.audio.playClick();
    this.pushHUD(true);
  }

  public sitAtAnchor(act: 'sit_bench_window' | 'sit_bench_garden' | 'sit_stump_l'): void {
    if (this.activeCarId !== null) this.exitCar();
    this.activeEmote = 'none';
    this.bedTalkLine = null;
    this.isCooking = false;
    this.clickMoveTarget = null;
    const a = this.house.seats[act];
    this.playerPos.set(a.x, a.y, a.z);
    this.playerYaw = a.rotY;
    this.playerActivity = act;
    if (act === 'sit_stump_l') {
      const b = this.house.seats.sit_stump_r;
      this.partnerPos.set(b.x, b.y, b.z);
      this.partnerYaw = b.rotY;
      this.partnerActivity = 'sit_stump_r';
      this.camYaw = 0.15;
      this.camPitch = 0.4;
      this.camDist = 7.4;
      this.moodLabel = 'Warming by Campfire';
    } else if (act === 'sit_bench_garden') {
      this.partnerPos.set(a.x + 0.68, a.y, a.z - 0.68);
      this.partnerYaw = a.rotY;
      this.partnerActivity = 'sit_bench_garden';
      this.moodLabel = 'Lounging by the Pool';
    } else {
      this.partnerPos.set(5.78, a.y, 5.96);
      this.partnerYaw = -0.2;
      this.partnerActivity = 'sit_bench_window';
      this.moodLabel = 'Relaxing by the Window';
      this.camYaw = 0.18;
      this.camPitch = 0.36;
      this.camDist = 6.8;
    }
    this.audio.playClick();
    this.pushHUD(true);
  }

  public standUp(): void {
    if (this.activeCityVehicleId !== null) {
      this.exitCityVehicle();
      return;
    }
    if (this.activeCitySitId !== null) {
      const spot = this.cityWorld?.sitSpots.find((s) => s.id === this.activeCitySitId);
      const exitY = spot?.exitSpot.y ?? 0;
      if (spot) {
        this.playerPos.set(spot.exitSpot.x, exitY, spot.exitSpot.z);
        if (!this.partnerDroppedOff) {
          this.partnerPos.set(spot.exitSpot.x + 1.05, exitY, spot.exitSpot.z + 0.3);
        }
      } else {
        this.playerPos.y = exitY;
        this.partnerPos.y = exitY;
      }
      this.activeCitySitId = null;
      this.cityTalkLine = null;
      this.activeCityDishId = null;
      this.cityFoodReaction = null;
      this.playerActivity = 'idle';
      this.partnerActivity = 'idle';
      this.activeEmote = 'none';
      this.moodLabel = 'Exploring City World';
      this.audio.playClick();
      this.pushHUD(true);
      return;
    }
    if (this.activeCarId !== null) {
      this.exitCar();
      return;
    }
    if (this.playerActivity === 'swim_l') {
      this.exitPool();
      return;
    }
    if (this.playerActivity === 'sleep_l') {
      this.playerPos.set(4.65, 0, -2.1);
      this.partnerPos.set(5.85, 0, -2.1);
      this.timePreset = 'day';
    } else if (this.isBedSitting(this.playerActivity)) {
      this.playerPos.set(4.65, 0, -2.1);
      this.partnerPos.set(5.85, 0, -2.1);
    } else if (this.playerActivity === 'cook_stove') {
      this.playerPos.set(-4.35, 0, -4.6);
      this.partnerPos.set(-3.2, 0, -4.6);
    } else if (this.playerActivity === 'sit_sofa_l' || this.playerActivity === 'watch_tv') {
      this.playerPos.set(-4.65, 0, 1.5);
      this.partnerPos.set(-4.65, 0, 2.9);
    } else if (this.playerActivity === 'sit_dining_l') {
      this.isEating = false;
      this.eatReactionLine = null;
      this.playerPos.set(-6.8, 0, -2.5);
      this.partnerPos.set(-3.4, 0, -2.5);
    } else if (this.playerActivity === 'sit_bench_window') {
      this.playerPos.set(4.02, 0, 4.9);
      this.partnerPos.set(5.78, 0, 4.9);
    } else if (this.playerActivity === 'sit_pond_table_l') {
      this.playerPos.set(this.world.pondTableCenter.x - 1.4, 0, this.world.pondTableCenter.z + 1.0);
      this.partnerPos.set(this.world.pondTableCenter.x + 1.0, 0, this.world.pondTableCenter.z + 1.0);
    } else if (this.playerActivity === 'lounger_l') {
      const px = this.world.pool.center.x;
      const pz = this.world.pool.bounds.deckMinZ - 0.65;
      this.playerPos.set(px - 1.35, 0, pz);
      this.partnerPos.set(px + 1.35, 0, pz);
      this.playerYaw = 0;
      this.partnerYaw = 0;
    } else if (this.playerActivity === 'sit_bench_garden') {
      this.playerPos.set(5.4, 0, 14.0);
      this.partnerPos.set(6.2, 0, 13.2);
    } else if (this.playerActivity === 'sit_stump_l') {
      this.playerPos.set(-7.2, 0, 13.4);
      this.partnerPos.set(-5.8, 0, 13.4);
    }
    this.playerPos.y = 0;
    this.partnerPos.y = 0;
    this.isCooking = false;
    this.bedTalkLine = null;
    this.playerActivity = 'idle';
    this.partnerActivity = 'idle';
    this.activeEmote = 'none';
    this.emoteGlideActive = false;
    this.moodLabel = 'At Home Together';
    this.pushHUD(true);
  }

  public teleportHome(): void {
    this.standUp();
    this.doorOpen = true;
    this.playerPos.set(-1.3, 0, 2.2);
    this.partnerPos.set(-2.2, 0, 3.3);
    this.playerYaw = -Math.PI * 0.65;
    this.partnerYaw = Math.PI * 0.35;
    this.camYaw = 0.62;
    this.camPitch = 0.48;
    this.camDist = 11.2;
    this.audio.playDoor();
    this.moodLabel = 'Welcome Home';
    this.pushHUD(true);
  }

  public teleportGarden(): void {
    this.standUp();
    this.doorOpen = true;
    this.playerPos.set(0.2, 0, 13.5);
    this.partnerPos.set(1.3, 0, 13.8);
    this.playerYaw = 0.15;
    this.partnerYaw = -0.15;
    this.camYaw = 0.28;
    this.camPitch = 0.36;
    this.camDist = 12.5;
    this.audio.playClick();
    this.moodLabel = 'Exploring the Garden';
    this.pushHUD(true);
  }

  public toggleLights(): void {
    this.lightsOn = !this.lightsOn;
    this.audio.playClick();
    this.pushHUD(true);
  }

  public toggleFireplace(): void {
    this.fireplaceOn = !this.fireplaceOn;
    this.audio.playClick();
    this.pushHUD(true);
  }

  public toggleMusic(): void {
    this.musicOn = !this.musicOn;
    this.audio.setMusicPlaying(this.musicOn);
    this.audio.playClick();
    if (this.musicOn) {
      this.spawnBurst('note', new THREE.Vector3(7.95, 1.4, 5.45), 6);
    }
    this.pushHUD(true);
  }

  public setAudioMuted(muted: boolean): void {
    this.audio.setMuted(muted);
  }

  public toggleDoor(): void {
    this.doorOpen = !this.doorOpen;
    this.audio.playDoor();
    this.pushHUD(true);
  }

  public setRoofMode(mode: RoofMode): void {
    this.roofMode = mode;
    this.audio.playClick();
    this.pushHUD(true);
  }

  public cycleTimePreset(): void {
    const idx = TIME_SEQUENCE.indexOf(this.timePreset);
    this.timePreset = TIME_SEQUENCE[(idx + 1) % TIME_SEQUENCE.length];
    this.audio.playClick();
    this.pushHUD(true);
  }

  public setTimePreset(preset: TimePreset): void {
    this.timePreset = preset;
    this.audio.playClick();
    this.pushHUD(true);
  }

  public setCameraMode(mode: CameraMode): void {
    this.camMode = mode;
    if (mode === 'close') {
      this.camDist = 6.2;
      this.camPitch = 0.34;
    } else if (mode === 'overview') {
      this.camDist = 20.5;
      this.camPitch = 0.88;
      this.camYaw = 0.45;
    } else if (mode === 'follow') {
      this.camDist = 11.2;
      this.camPitch = 0.48;
    }
    this.audio.playClick();
    this.pushHUD(true);
  }

  public togglePartnerFollow(): void {
    this.partnerFollow = !this.partnerFollow;
    this.audio.playClick();
    this.moodLabel = this.partnerFollow ? 'Partner Following You' : 'Partner Exploring Home';
    this.pushHUD(true);
  }

  public setBuildMode(enabled: boolean): void {
    this.buildMode = enabled;
    if (!enabled) {
      this.buildReticle.visible = false;
    }
    this.audio.playClick();
    this.pushHUD(true);
  }

  public setSelectedBlock(type: BuildBlockType): void {
    this.selectedBlock = type;
    this.audio.playClick();
    this.pushHUD(true);
  }

  public updateAppearances(playerApp: PartnerAppearance, partnerApp: PartnerAppearance): void {
    this.player.applyAppearance(playerApp);
    this.partner.applyAppearance(partnerApp);
    const pKey = JSON.stringify(playerApp.outfit);
    const qKey = JSON.stringify(partnerApp.outfit);
    if (this.prevOutfitKeys.p && pKey !== this.prevOutfitKeys.p) {
      this.spawnBurst('spark', _tmpPos.set(this.playerPos.x, this.playerPos.y + 0.5, this.playerPos.z), 9);
      this.audio.playHeartChime();
    }
    if (this.prevOutfitKeys.q && qKey !== this.prevOutfitKeys.q) {
      this.spawnBurst('spark', _tmpPos.set(this.partnerPos.x, this.partnerPos.y + 0.5, this.partnerPos.z), 9);
      this.audio.playHeartChime();
    }
    this.prevOutfitKeys.p = pKey;
    this.prevOutfitKeys.q = qKey;
    this.pushHUD(true);
  }

  // === OPEN WORLD CITY MODE CONTROLS ===
  private getCityVehicle(id: VehicleId): CityVehicle | undefined {
    return this.cityWorld?.vehicles.find((v) => v.id === id);
  }

  public setWorldMode(mode: WorldMode): void {
    if (this.worldMode === mode) return;
    // Safely exit any active seats/vehicles/sleep/almira before switching worlds
    if (this.wardrobeOpen !== null) this.wardrobeOpen = null;
    if (this.activeCarId !== null) this.exitCar();
    if (this.activeCityVehicleId !== null) this.exitCityVehicle();
    this.activeEmote = 'none';
    this.emoteGlideActive = false;
    this.isHoldingHands = false;
    this.isCooking = false;
    this.isEating = false;
    this.bedTalkLine = null;
    this.activeCitySitId = null;
    this.cityTalkLine = null;
    this.cityTalkIdx = 0;
    this.mallFloor = 1;
    this.activeCityDishId = null;
    this.cityFoodReaction = null;
    this.clickMoveTarget = null;
    this.playerActivity = 'idle';
    this.partnerActivity = 'idle';
    this.carSpeed = 0;
    this.carSteer = 0;

    if (mode === 'city') {
      if (!this.cityWorld) {
        this.cityWorld = buildCityWorld(this.textures);
        this.scene.add(this.cityWorld.group);
      }
      this.worldMode = 'city';
      this.house.group.visible = false;
      this.world.group.visible = false;
      this.buildGroup.visible = false;
      this.cityWorld.group.visible = true;
      this.camera.far = 760;
      this.camera.updateProjectionMatrix();

      this.playerPos.set(-9.5, 0, -8.5);
      this.partnerPos.set(-10.5, 0, -8.0);
      this.playerYaw = 0.72;
      this.partnerYaw = 0.72;
      this.partnerDroppedOff = false;
      this.partnerPlaceLabel = '';
      this.camYaw = -2.4;
      this.camPitch = 0.28;
      this.camDist = 11.2;
      this.moodLabel = 'Welcome to the City!';
    } else {
      this.worldMode = 'home';
      this.house.group.visible = true;
      this.world.group.visible = true;
      this.buildGroup.visible = true;
      if (this.cityWorld) this.cityWorld.group.visible = false;
      this.camera.far = 180;
      this.camera.updateProjectionMatrix();

      this.playerPos.set(-1.3, 0, 2.2);
      this.partnerPos.set(-2.2, 0, 3.3);
      this.playerYaw = -Math.PI * 0.65;
      this.partnerYaw = Math.PI * 0.35;
      this.partnerDroppedOff = false;
      this.partnerPlaceLabel = 'With You';
      this.camYaw = 0.62;
      this.camPitch = 0.48;
      this.camDist = 11.2;
      this.moodLabel = 'At Home Together';
    }
    this.audio.playClick();
    this.pushHUD(true);
  }

  public enterCityVehicle(id: VehicleId, withPartner?: boolean): void {
    if (this.worldMode !== 'city' || !this.cityWorld) return;
    if (this.activeCityVehicleId === id) {
      this.exitCityVehicle();
      return;
    }
    if (this.activeCityVehicleId !== null) {
      this.exitCityVehicle();
    }
    const v = this.getCityVehicle(id);
    if (!v) return;

    this.activeEmote = 'none';
    this.emoteGlideActive = false;
    this.isHoldingHands = false;
    this.activeCitySitId = null;
    this.cityTalkLine = null;
    this.clickMoveTarget = null;
    this.activeCityVehicleId = id;
    this.carSpeed = 0;
    this.carSteer = 0;

    // Respect explicit ride preference, or keep Maya dropped off if she was already left at a place!
    if (typeof withPartner === 'boolean') {
      this.cityVehicleWithPartner = withPartner;
      if (withPartner) {
        this.partnerDroppedOff = false;
        this.partnerPlaceLabel = 'With You';
      }
    } else {
      this.cityVehicleWithPartner = !this.partnerDroppedOff;
    }

    this.playerActivity = v.kind === 'bike' ? 'ride_bike' : v.kind === 'cycle' ? 'ride_cycle' : 'drive_car';
    if (this.cityVehicleWithPartner) {
      this.partnerActivity = v.kind === 'bike' ? 'pillion_bike' : v.kind === 'cycle' ? 'pillion_cycle' : 'ride_car';
      this.partnerPlaceLabel = 'With You';
      this.moodLabel = `Riding ${v.label} Together`;
      this.audio.playHeartChime();
    } else {
      this.partnerActivity = 'idle';
      this.moodLabel = `Solo Ride on ${v.label}`;
      this.audio.playClick();
    }
    this.camDist = v.kind === 'car' ? 11.4 : 8.4;
    this.camPitch = v.kind === 'car' ? 0.3 : 0.28;
    this.camYaw = v.group.rotation.y + Math.PI;
    this.pushHUD(true);
  }

  public exitCityVehicle(): void {
    if (this.activeCityVehicleId === null) return;
    const v = this.getCityVehicle(this.activeCityVehicleId);
    if (v) {
      v.tiltGroup.rotation.z = 0;
      const yaw = v.group.rotation.y;
      const sideX = Math.cos(yaw);
      const sideZ = -Math.sin(yaw);
      const offset = v.kind === 'car' ? 2.15 : 1.25;
      this.playerPos.set(v.group.position.x - sideX * offset, 0, v.group.position.z - sideZ * offset);
      this.playerYaw = yaw;
      if (this.cityVehicleWithPartner && !this.partnerDroppedOff) {
        this.partnerPos.set(v.group.position.x + sideX * offset, 0, v.group.position.z + sideZ * offset);
        this.partnerYaw = yaw;
        this.partnerActivity = 'idle';
      }
      v.taillightMat.emissiveIntensity = 0.85;
    }
    this.activeCityVehicleId = null;
    this.carSpeed = 0;
    this.carSteer = 0;
    this.playerActivity = 'idle';
    this.moodLabel = this.partnerDroppedOff ? 'Riding Solo' : 'Exploring City World';
    this.audio.playClick();
    this.pushHUD(true);
  }

  public dropOffPartner(): void {
    if (this.worldMode !== 'city' || !this.cityWorld) return;
    const activeV = this.activeCityVehicleId ? this.getCityVehicle(this.activeCityVehicleId) : undefined;
    if (activeV) {
      const yaw = activeV.group.rotation.y;
      const sideX = Math.cos(yaw);
      const sideZ = -Math.sin(yaw);
      const offset = activeV.kind === 'car' ? 2.4 : 1.5;
      this.partnerPos.set(activeV.group.position.x + sideX * offset, 0, activeV.group.position.z + sideZ * offset);
      this.partnerYaw = yaw + Math.PI;
      this.cityVehicleWithPartner = false;
    } else {
      this.partnerPos.set(this.playerPos.x + 1.2, 0, this.playerPos.z + 0.4);
    }
    this.partnerPos.y = 0;
    this.partnerActivity = 'idle';
    this.partnerSpeed = 0;
    this.isHoldingHands = false;
    this.partnerDroppedOff = true;
    this.partnerPlaceLabel = '';
    this.moodLabel = 'Riding Solo';
    this.audio.playClick();
    this.pushHUD(true);
  }

  public pickUpPartner(): void {
    if (this.worldMode !== 'city') return;
    this.partnerDroppedOff = false;
    this.partnerPlaceLabel = 'With You';
    const activeV = this.activeCityVehicleId ? this.getCityVehicle(this.activeCityVehicleId) : undefined;
    if (activeV) {
      this.cityVehicleWithPartner = true;
      this.partnerActivity = activeV.kind === 'bike' ? 'pillion_bike' : activeV.kind === 'cycle' ? 'pillion_cycle' : 'ride_car';
      this.moodLabel = `Picked Up ${this.partner.getAppearance().name}!`;
    } else {
      this.partnerPos.set(this.playerPos.x + 1.15, 0, this.playerPos.z + 0.35);
      this.partnerActivity = 'idle';
      this.moodLabel = `${this.partner.getAppearance().name} Joined You!`;
    }
    this.audio.playHeartChime();
    this.spawnBurst('heart', _tmpPos.set(this.partnerPos.x, 1.5, this.partnerPos.z), 6);
    this.pushHUD(true);
  }

  public teleportCityPlace(placeId: CityPlaceId): void {
    if (this.worldMode !== 'city' || !this.cityWorld) return;
    const lm = this.cityWorld.landmarks.find((l) => l.id === placeId);
    if (!lm) return;

    this.activeCitySitId = null;
    this.cityTalkLine = null;
    this.mallFloor = 1;
    this.activeCityDishId = null;
    this.cityFoodReaction = null;
    this.playerActivity = 'idle';
    this.partnerActivity = 'idle';

    const activeV = this.activeCityVehicleId ? this.getCityVehicle(this.activeCityVehicleId) : undefined;
    if (activeV) {
      activeV.group.position.set(lm.parkSpot.x, 0, lm.parkSpot.z);
      activeV.group.rotation.y = lm.parkSpot.yaw;
      this.carSpeed = 0;
      this.carSteer = 0;
      this.playerPos.set(lm.parkSpot.x, 0, lm.parkSpot.z);
      if (this.cityVehicleWithPartner && !this.partnerDroppedOff) {
        this.partnerPos.set(lm.parkSpot.x, 0, lm.parkSpot.z);
      }
      this.camYaw = lm.parkSpot.yaw + Math.PI;
    } else {
      this.playerPos.set(lm.dropSpot.x, 0, lm.dropSpot.z);
      this.playerYaw = lm.dropSpot.yaw;
      if (!this.partnerDroppedOff) {
        this.partnerPos.set(lm.dropSpot.x + 1.1, 0, lm.dropSpot.z + 0.4);
        this.partnerYaw = lm.dropSpot.yaw;
      }
      this.camYaw = 0.0;
    }
    this.moodLabel = `Arrived at ${lm.label}`;
    this.audio.playClick();
    this.pushHUD(true);
  }

  public sitAtCitySpot(spotId: string): void {
    if (this.worldMode !== 'city' || !this.cityWorld) return;
    const spot = this.cityWorld.sitSpots.find((s) => s.id === spotId);
    if (!spot) return;

    this.activeEmote = 'none';
    this.emoteGlideActive = false;
    this.isHoldingHands = false;
    this.clickMoveTarget = null;
    this.activeCitySitId = spot.id;
    this.activeCityDishId = null;
    this.cityFoodReaction = null;
    if (spot.floor) {
      this.mallFloor = spot.floor;
    }
    this.cityTalkIdx = 0;
    this.cityTalkLine = spot.lines[0] ?? 'Peaceful moment together.';
    this.playerPos.set(spot.seatA.x, spot.seatA.y, spot.seatA.z);
    this.playerYaw = spot.seatA.yaw;
    this.playerActivity = 'sit_bench_garden';
    this.playerSpeed = 0;
    if (!this.partnerDroppedOff) {
      this.partnerPos.set(spot.seatB.x, spot.seatB.y, spot.seatB.z);
      this.partnerYaw = spot.seatB.yaw;
      this.partnerActivity = 'sit_bench_garden';
      this.partnerSpeed = 0;
    }
    this.camDist = 6.2;
    this.camPitch = 0.3;
    this.camYaw = spot.seatA.yaw + Math.PI + 0.25;
    this.moodLabel = spot.place;
    this.audio.playHeartChime();
    this.spawnBurst('heart', _tmpPos.set(spot.seatA.x, spot.seatA.y + 1.5, spot.seatA.z), 4);
    this.pushHUD(true);
  }

  public talkInCity(): void {
    if (this.worldMode !== 'city' || !this.cityWorld || !this.activeCitySitId) return;
    const spot = this.cityWorld.sitSpots.find((s) => s.id === this.activeCitySitId);
    if (!spot || spot.lines.length === 0) return;
    this.cityTalkIdx = (this.cityTalkIdx + 1) % spot.lines.length;
    this.cityTalkLine = spot.lines[this.cityTalkIdx];
    this.audio.playHeartChime();
    this.spawnBurst('heart', _tmpPos.set(this.playerPos.x, this.playerPos.y + 1.55, this.playerPos.z), 4);
    this.pushHUD(true);
  }

  public hugPartnerInCity(): void {
    if (this.worldMode !== 'city') return;
    if (this.activeCityVehicleId !== null) {
      this.exitCityVehicle();
    }
    if (this.partnerDroppedOff) {
      this.pickUpPartner();
    }
    if (this.activeCitySitId !== null) {
      this.standUp();
    }
    this.triggerEmote('hug');
  }

  public kissPartnerInCity(): void {
    if (this.worldMode !== 'city') return;
    if (this.activeCityVehicleId !== null) {
      this.exitCityVehicle();
    }
    if (this.partnerDroppedOff) {
      this.pickUpPartner();
    }
    if (this.activeCitySitId !== null) {
      this.standUp();
    }
    this.triggerEmote('kiss');
  }

  private isInsideMall(x: number, z: number): boolean {
    return x > 8.5 && x < 28.5 && z > -34 && z < -6;
  }

  private getCityGroundY(x: number, z: number): number {
    if (this.worldMode === 'city' && this.isInsideMall(x, z)) {
      return (this.mallFloor - 1) * 5.5;
    }
    return 0;
  }

  public setMallFloor(floor: 1 | 2 | 3 | 4): void {
    if (this.worldMode !== 'city' || !this.cityWorld) return;
    this.mallFloor = floor;
    const fy = (floor - 1) * 5.5;
    this.activeEmote = 'none';
    this.emoteGlideActive = false;
    this.activeCitySitId = null;
    this.cityTalkLine = null;
    this.activeCityDishId = null;
    this.cityFoodReaction = null;
    this.playerActivity = 'idle';
    this.playerPos.set(23.2, fy, -25.5);
    this.playerYaw = -Math.PI * 0.72;
    this.playerSpeed = 0;
    this.playerVelY = 0;
    this.playerGrounded = true;
    if (!this.partnerDroppedOff) {
      this.partnerPos.set(24.2, fy, -24.8);
      this.partnerYaw = -Math.PI * 0.72;
      this.partnerActivity = 'idle';
      this.partnerSpeed = 0;
    }
    this.camYaw = 0.78;
    this.camPitch = 0.34;
    this.camDist = 9.5;
    this.moodLabel =
      floor === 1
        ? 'Mall 1F • Atrium & Café'
        : floor === 2
        ? 'Mall 2F • Dresses & Fashion'
        : floor === 3
        ? 'Mall 3F • Toys & Arcade'
        : 'Mall 4F • Food Court';
    this.audio.playHeartChime();
    this.spawnBurst('spark', _tmpPos.set(23.2, fy + 1.4, -25.5), 6);
    this.pushHUD(true);
  }

  public orderCityFood(item: CityFoodItem): void {
    if (this.worldMode !== 'city') return;
    this.activeCityDishId = item.id;
    this.cityFoodReaction = `${item.name} — ${item.reaction}`;
    this.moodLabel = `Eating ${item.name}`;
    this.audio.playHeartChime();
    this.spawnBurst('heart', _tmpPos.set(this.playerPos.x, this.playerPos.y + 1.55, this.playerPos.z), 7);
    this.pushHUD(true);
  }

  public triggerNearbyInteract(): void {
    if (this.worldMode === 'city') {
      if (this.activeCityVehicleId !== null) {
        this.exitCityVehicle();
        return;
      }
      if (this.activeCitySitId !== null) {
        this.standUp();
        return;
      }
      if (!this.nearbyPrompt) return;
      if (this.nearbyPrompt.id.startsWith('city_extra_')) {
        const eid = this.nearbyPrompt.id.replace('city_extra_', '');
        const ex = this.cityWorld?.extraSpots.find((s) => s.id === eid);
        if (ex) {
          this.cityFoodReaction = ex.message;
          this.moodLabel = ex.message;
          this.audio.playHeartChime();
          this.spawnBurst('spark', _tmpPos.set(this.playerPos.x, this.playerPos.y + 1.5, this.playerPos.z), 8);
          this.pushHUD(true);
        }
        return;
      }
      if (this.nearbyPrompt.id.startsWith('city_sit_')) {
        const spotId = this.nearbyPrompt.id.replace('city_sit_', '');
        this.sitAtCitySpot(spotId);
        return;
      }
      if (this.nearbyPrompt.id.startsWith('city_veh_')) {
        const vid = this.nearbyPrompt.id.replace('city_veh_', '') as VehicleId;
        this.enterCityVehicle(vid);
        return;
      }
      if (this.nearbyPrompt.id === 'pickup_partner') {
        this.pickUpPartner();
        return;
      }
      return;
    }
    if (this.activeCarId !== null) {
      this.exitCar();
      return;
    }
    if (!this.nearbyPrompt) return;
    const id = this.nearbyPrompt.id;
    if (id === 'car_lambo') {
      this.enterCarDate('lambo');
      return;
    } else if (id === 'car_thar') {
      this.enterCarDate('thar');
      return;
    } else if (id === 'car_bmw') {
      this.enterCarDate('bmw');
      return;
    } else if (id === 'pool_loungers') {
      this.sitPoolLoungers();
      return;
    } else if (id === 'pool') {
      this.swimTogether();
      return;
    } else if (id === 'pond_table') {
      if (this.playerActivity === 'sit_pond_table_l') this.standUp();
      else this.sitPondTableTogether();
      return;
    }
    const act = id as InteractablePoint['action'];
    if (act === 'almira_boy') {
      this.openAlmira('boy');
    } else if (act === 'almira_girl') {
      this.openAlmira('girl');
    } else if (act === 'sofa') {
      if (this.playerActivity === 'sit_sofa_l' || this.playerActivity === 'watch_tv') this.standUp();
      else this.sitOnSofa();
    } else if (act === 'tv') {
      this.cycleTVChannel();
    } else if (act === 'fireplace') {
      this.toggleFireplace();
    } else if (act === 'bed') {
      if (this.playerActivity === 'sleep_l') this.wakeToBed();
      else if (this.isBedSitting(this.playerActivity)) this.standUp();
      else this.sitOnBed('bed_sit_edge');
    } else if (act === 'dining') {
      if (this.playerActivity === 'sit_dining_l') this.standUp();
      else this.sitDiningTogether();
    } else if (act === 'jukebox') {
      this.toggleMusic();
    } else if (act === 'door') {
      this.toggleDoor();
    } else if (act === 'window_bench') {
      if (this.playerActivity === 'sit_bench_window') this.standUp();
      else this.sitAtAnchor('sit_bench_window');
    } else if (act === 'garden_bench') {
      if (this.playerActivity === 'sit_bench_garden') this.standUp();
      else this.sitAtAnchor('sit_bench_garden');
    } else if (act === 'campfire') {
      if (this.playerActivity === 'sit_stump_l') this.standUp();
      else this.sitAtAnchor('sit_stump_l');
    }
  }

  // === INTERNAL HELPERS ===
  private isBedSitting(act: ActivityType): boolean {
    return (
      act === 'bed_sit_edge' ||
      act === 'bed_sit_lean' ||
      act === 'bed_sit_cross' ||
      act === 'bed_sit_kneel' ||
      act === 'bed_both_hands' ||
      act === 'bed_side_hug' ||
      act === 'bed_talk'
    );
  }

  private isSitting(act: ActivityType): boolean {
    return (
      act === 'sit_floor' ||
      this.isBedSitting(act) ||
      act === 'sit_sofa_l' ||
      act === 'sit_sofa_r' ||
      act === 'watch_tv' ||
      act === 'sit_dining_l' ||
      act === 'sit_dining_r' ||
      act === 'sit_pond_table_l' ||
      act === 'sit_pond_table_r' ||
      act === 'lounger_l' ||
      act === 'lounger_r' ||
      act === 'sit_bench_window' ||
      act === 'sit_bench_garden' ||
      act === 'sit_stump_l' ||
      act === 'sit_stump_r'
    );
  }

  private isInsideHouse(x: number, z: number): boolean {
    return x > -9.2 && x < 9.2 && z > -7.2 && z < 7.25;
  }

  private getZoneLabel(x: number, z: number): string {
    if (this.worldMode === 'city' && this.cityWorld) {
      return this.cityWorld.getZoneLabel(x, z);
    }
    if (this.activeCarId !== null) return 'Scenic Road';
    if (this.playerActivity === 'swim_l') return 'Swimming Pool';
    if (!this.isInsideHouse(x, z)) {
      if (Math.hypot(x - this.world.pondTableCenter.x, z - this.world.pondTableCenter.z) < 4.5) return 'Pool Lounge';
      const pb = this.world.pool.bounds;
      if (x > pb.deckMinX - 0.5 && x < pb.deckMaxX + 0.5 && z > pb.deckMinZ - 0.5 && z < pb.deckMaxZ + 0.5) return 'Swimming Pool';
      if (Math.hypot(x - -6.8, z - 15.4) < 5.5) return 'Campfire Patio';
      if (x > -24.5 && x < -10.5 && z > -2 && z < 10) return 'Parking';
      if (z > 23 || z < -20.5 || x < -28.5 || x > 28.5) return 'Scenic Road';
      if (z >= 7.2 && z <= 10.2 && Math.abs(x) <= 4.6) return 'Front Porch';
      return 'Garden';
    }
    if (x < 0.8 && z >= -1.8) return 'Living Lounge';
    if (x < 0.8 && z < -1.8) return 'Kitchen & Dining';
    if (x >= 0.8 && z < 0.4) return 'Master Bedroom';
    return 'Music & Study';
  }

  private resolveCollisions(pos: THREE.Vector3, radius = 0.36): void {
    if (this.worldMode === 'city' && this.cityWorld) {
      // On Mall upper floors (2F–4F), keep player & partner cleanly inside the floor perimeter walls!
      if (this.mallFloor > 1 && this.isInsideMall(pos.x, pos.z)) {
        pos.x = THREE.MathUtils.clamp(pos.x, 9.25, 27.75);
        pos.z = THREE.MathUtils.clamp(pos.z, -33.25, -6.75);
        return;
      }
      // Vast open pink blossom park to the West (-420m) & dense city to the East (+88m); endless highway along Z!
      const inParkZone = Math.abs(pos.z) < 225 && pos.x < -30;
      const inCityCore = Math.abs(pos.z) < 118;
      const minX = inParkZone || inCityCore ? -420 : -8.5;
      const maxX = inCityCore ? 88 : 8.5;
      pos.x = THREE.MathUtils.clamp(pos.x, minX, maxX);
      for (let pass = 0; pass < 2; pass++) {
        for (const c of this.cityWorld.colliders) {
          const cx = THREE.MathUtils.clamp(pos.x, c.minX, c.maxX);
          const cz = THREE.MathUtils.clamp(pos.z, c.minZ, c.maxZ);
          const dx = pos.x - cx;
          const dz = pos.z - cz;
          const dSq = dx * dx + dz * dz;
          if (dSq < radius * radius) {
            const d = Math.sqrt(dSq);
            if (d > 0.0001) {
              pos.x += (dx / d) * (radius - d);
              pos.z += (dz / d) * (radius - d);
            } else {
              // Push cleanly out of the nearest thick-object edge instead of teleporting inside
              const dl = Math.abs(pos.x - c.minX);
              const dr = Math.abs(c.maxX - pos.x);
              const dt = Math.abs(pos.z - c.minZ);
              const db = Math.abs(c.maxZ - pos.z);
              const m = Math.min(dl, dr, dt, db);
              if (m === dl) pos.x = c.minX - radius;
              else if (m === dr) pos.x = c.maxX + radius;
              else if (m === dt) pos.z = c.minZ - radius;
              else pos.z = c.maxZ + radius;
            }
          }
        }
      }
      return;
    }

    // Clamp outdoor perimeter inside rolling hills surrounding the scenic road loop
    pos.x = THREE.MathUtils.clamp(pos.x, -36, 36);
    pos.z = THREE.MathUtils.clamp(pos.z, -28, 31);

    const pushOut = (c: ColliderBox) => {
      const closestX = THREE.MathUtils.clamp(pos.x, c.minX, c.maxX);
      const closestZ = THREE.MathUtils.clamp(pos.z, c.minZ, c.maxZ);
      const dx = pos.x - closestX;
      const dz = pos.z - closestZ;
      const dSq = dx * dx + dz * dz;
      if (dSq < radius * radius) {
        const d = Math.sqrt(dSq);
        if (d > 0.0001) {
          pos.x += (dx / d) * (radius - d);
          pos.z += (dz / d) * (radius - d);
        } else {
          pos.z += radius;
        }
      }
    };

    for (const c of this.house.colliders) {
      if (c.minX > c.maxX) continue; // disabled open door
      pushOut(c);
    }

    // Keep walking players cleanly out of the deep recessed swimming pool (enter via E / Pool button!)
    const pb = this.world.pool.bounds;
    const pad = 0.25;
    if (pos.x > pb.minX - pad && pos.x < pb.maxX + pad && pos.z > pb.minZ - pad && pos.z < pb.maxZ + pad) {
      const dL = Math.abs(pos.x - (pb.minX - pad));
      const dR = Math.abs(pb.maxX + pad - pos.x);
      const dT = Math.abs(pos.z - (pb.minZ - pad));
      const dB = Math.abs(pb.maxZ + pad - pos.z);
      const m = Math.min(dL, dR, dT, dB);
      if (m === dL) pos.x = pb.minX - pad;
      else if (m === dR) pos.x = pb.maxX + pad;
      else if (m === dT) pos.z = pb.minZ - pad;
      else pos.z = pb.maxZ + pad;
    }

    // Soft push-out around parked cars so walking around the lot feels solid
    if (this.activeCarId === null) {
      for (const c of this.world.cars) {
        const dx = pos.x - c.group.position.x;
        const dz = pos.z - c.group.position.z;
        const dSq = dx * dx + dz * dz;
        const minR = 1.65;
        if (dSq < minR * minR && dSq > 0.0001) {
          const d = Math.sqrt(dSq);
          pos.x += (dx / d) * (minR - d);
          pos.z += (dz / d) * (minR - d);
        }
      }
    }
  }

  private spawnBurst(
    type: 'heart' | 'spark' | 'note' | 'zzz' | 'exclaim' | 'anger' | 'tear',
    origin: THREE.Vector3,
    count: number
  ): void {
    const tex =
      type === 'heart'
        ? this.heartTex
        : type === 'spark'
          ? this.sparkTex
          : type === 'note'
            ? this.noteTex
            : type === 'exclaim'
              ? this.exclaimTex
              : type === 'anger'
                ? this.angerTex
                : type === 'tear'
                  ? this.tearTex
                  : this.zzzTex;
    let spawned = 0;
    for (let i = 0; i < this.particlePool.length && spawned < count; i++) {
      const p = this.particlePool[i];
      if (p.active) continue;
      p.active = true;
      p.life = 0;
      p.maxLife = 1.3 + Math.random() * 0.7;
      const spread = type === 'zzz' ? 0.35 : 0.85;
      p.sprite.material.map = tex;
      p.sprite.material.opacity = 1;
      p.sprite.visible = true;
      p.sprite.position.set(
        origin.x + (Math.random() - 0.5) * spread,
        origin.y + (type === 'zzz' ? 1.0 : 1.7 + Math.random() * 0.35),
        origin.z + (Math.random() - 0.5) * spread
      );
      p.baseScale = type === 'heart' ? 0.44 : type === 'zzz' ? 0.36 : 0.34;
      p.sprite.scale.setScalar(p.baseScale);
      p.vx = (Math.random() - 0.5) * (type === 'zzz' ? 0.25 : 0.7);
      p.vy = 0.75 + Math.random() * 0.7;
      p.vz = (Math.random() - 0.5) * (type === 'zzz' ? 0.25 : 0.7);
      spawned++;
    }
  }

  private spawnDirectedHeart(from: THREE.Vector3, to: THREE.Vector3): void {
    const dx = to.x - from.x;
    const dz = to.z - from.z;
    let spawned = 0;
    for (let i = 0; i < this.particlePool.length && spawned < 4; i++) {
      const p = this.particlePool[i];
      if (p.active) continue;
      p.active = true;
      p.life = -spawned * 0.14;
      p.maxLife = 1.25;
      p.sprite.material.map = this.heartTex;
      p.sprite.material.opacity = 0;
      p.sprite.visible = true;
      p.sprite.position.set(from.x, from.y + 1.65, from.z);
      p.baseScale = 0.4;
      p.vx = dx * 0.9;
      p.vy = 0.32 + spawned * 0.08;
      p.vz = dz * 0.9;
      spawned++;
    }
  }

  private updateParticles(dt: number): void {
    for (let i = 0; i < this.particlePool.length; i++) {
      const p = this.particlePool[i];
      if (!p.active) continue;
      p.life += dt;
      if (p.life < 0) continue;
      if (p.life >= p.maxLife) {
        p.active = false;
        p.sprite.visible = false;
        continue;
      }
      const t = p.life / p.maxLife;
      p.sprite.position.x += p.vx * dt;
      p.sprite.position.y += p.vy * dt;
      p.sprite.position.z += p.vz * dt;
      p.vy *= 0.985;
      p.sprite.material.opacity = 1 - t * t;
      p.sprite.scale.setScalar(p.baseScale * (0.85 + Math.sin(t * Math.PI) * 0.35));
    }
  }

  private applyLightingForPreset(preset: TimePreset, lerpRate: number): void {
    const configs: Record<
      TimePreset,
      { sky: string; fog: number; sunCol: string; sunInt: number; hemiSky: string; hemiGnd: string; hemiInt: number; night: number; sunPos: [number, number, number] }
    > = {
      dawn: { sky: '#e6b8a2', fog: 0.012, sunCol: '#ffd0a6', sunInt: 1.55, hemiSky: '#e0cde6', hemiGnd: '#6b6054', hemiInt: 0.98, night: 0.35, sunPos: [28, 12, -16] },
      day: { sky: '#9ecbe8', fog: 0.01, sunCol: '#fff2d6', sunInt: 2.0, hemiSky: '#cce6ff', hemiGnd: '#6d7b52', hemiInt: 1.18, night: 0.0, sunPos: [18, 28, 16] },
      golden: { sky: '#e0a070', fog: 0.0125, sunCol: '#ffb36b', sunInt: 1.85, hemiSky: '#f0be9f', hemiGnd: '#5e5344', hemiInt: 0.95, night: 0.55, sunPos: [-28, 12, 10] },
      night: { sky: '#182136', fog: 0.015, sunCol: '#7ea2d9', sunInt: 0.62, hemiSky: '#405685', hemiGnd: '#222836', hemiInt: 0.62, night: 1.0, sunPos: [-20, 22, -16] },
    };
    const cfg = configs[preset];
    const bg = this.scene.background as THREE.Color;
    bg.lerp(_colorTmp.set(cfg.sky), lerpRate);
    (this.scene.fog as THREE.FogExp2).color.copy(bg);
    (this.scene.fog as THREE.FogExp2).density = THREE.MathUtils.lerp(
      (this.scene.fog as THREE.FogExp2).density,
      cfg.fog,
      lerpRate
    );
    this.sunLight.color.lerp(_colorTmp.set(cfg.sunCol), lerpRate);
    this.sunLight.intensity = THREE.MathUtils.lerp(this.sunLight.intensity, cfg.sunInt, lerpRate);
    this.sunLight.position.lerp(_vecB.set(cfg.sunPos[0], cfg.sunPos[1], cfg.sunPos[2]), lerpRate);
    this.hemiLight.color.lerp(_colorTmp.set(cfg.hemiSky), lerpRate);
    this.hemiLight.groundColor.lerp(_colorTmp.set(cfg.hemiGnd), lerpRate);
    this.hemiLight.intensity = THREE.MathUtils.lerp(this.hemiLight.intensity, cfg.hemiInt, lerpRate);
    this.currentTimeNightFactor = THREE.MathUtils.lerp(this.currentTimeNightFactor, cfg.night, lerpRate);
  }

  private tick = (): void => {
    if (this.disposed) return;
    const dt = Math.min(this.clock.getDelta(), 0.05);
    this.elapsed += dt;

    // 1. Lighting & mood transition
    this.applyLightingForPreset(this.timePreset, Math.min(1, dt * 3.0));

    // 2. Player Movement (WASD / Arrows / Virtual Joystick / Click-to-Move)
    let inputX = this.joystickX;
    let inputZ = this.joystickY;
    if (this.keys['KeyW'] || this.keys['ArrowUp']) inputZ -= 1;
    if (this.keys['KeyS'] || this.keys['ArrowDown']) inputZ += 1;
    if (this.keys['KeyA'] || this.keys['ArrowLeft']) inputX -= 1;
    if (this.keys['KeyD'] || this.keys['ArrowRight']) inputX += 1;

    const inputMag = Math.hypot(inputX, inputZ);
    const movingWithKeys = inputMag > 0.08;
    const activeCar = this.worldMode === 'home' && this.activeCarId !== null ? this.getCar(this.activeCarId) : undefined;
    const activeCityVeh =
      this.worldMode === 'city' && this.activeCityVehicleId !== null
        ? this.getCityVehicle(this.activeCityVehicleId)
        : undefined;

    if (activeCityVeh) {
      // === OPEN WORLD CITY VEHICLE PHYSICS (Endless Straight Highway + Bikes + Cycles!) ===
      this.clickMoveTarget = null;
      const throttle = -inputZ;
      const steerInput = -inputX;
      const maxSp = activeCityVeh.maxSpeed;
      const braking =
        (throttle < -0.1 && this.carSpeed > 0.8) || (throttle > 0.1 && this.carSpeed < -0.8);

      if (Math.abs(throttle) > 0.06) {
        const accelRate = braking ? activeCityVeh.accel * 2.0 : activeCityVeh.accel;
        this.carSpeed += throttle * accelRate * dt;
        this.carSpeed = THREE.MathUtils.clamp(this.carSpeed, -maxSp * 0.35, maxSp);
      } else {
        this.carSpeed = THREE.MathUtils.damp(this.carSpeed, 0, 2.0, dt);
        if (Math.abs(this.carSpeed) < 0.06) this.carSpeed = 0;
      }

      this.carSteer = THREE.MathUtils.damp(this.carSteer, steerInput * 0.48, 9.5, dt);

      if (Math.abs(this.carSpeed) > 0.15) {
        const speedFactor = Math.min(1, Math.abs(this.carSpeed) / 4.2);
        const dirSign = this.carSpeed >= 0 ? 1 : -1;
        activeCityVeh.group.rotation.y +=
          dirSign * this.carSteer * activeCityVeh.turnRate * speedFactor * dt;
      }

      const yaw = activeCityVeh.group.rotation.y;
      const prevX = activeCityVeh.group.position.x;
      const prevZ = activeCityVeh.group.position.z;
      activeCityVeh.group.position.x += Math.sin(yaw) * this.carSpeed * dt;
      activeCityVeh.group.position.z += Math.cos(yaw) * this.carSpeed * dt;

      // Wide open endless highway along Z, full left/right city grid & vast blossom park west!
      const inParkZone = Math.abs(activeCityVeh.group.position.z) < 225 && activeCityVeh.group.position.x < -30;
      const inCityCore = Math.abs(activeCityVeh.group.position.z) < 118;
      const minX = inParkZone || inCityCore ? -415 : -6.2;
      const maxX = inCityCore ? 82 : 6.2;
      activeCityVeh.group.position.x = THREE.MathUtils.clamp(
        activeCityVeh.group.position.x,
        minX,
        maxX
      );
      if (this.cityWorld) {
        for (const c of this.cityWorld.colliders) {
          const pad = activeCityVeh.kind === 'car' ? 1.5 : 0.75;
          const cx = THREE.MathUtils.clamp(activeCityVeh.group.position.x, c.minX - pad, c.maxX + pad);
          const cz = THREE.MathUtils.clamp(activeCityVeh.group.position.z, c.minZ - pad, c.maxZ + pad);
          const dx = activeCityVeh.group.position.x - cx;
          const dz = activeCityVeh.group.position.z - cz;
          if (Math.abs(dx) < 0.01 && Math.abs(dz) < 0.01) {
            const dL = Math.abs(activeCityVeh.group.position.x - (c.minX - pad));
            const dR = Math.abs(c.maxX + pad - activeCityVeh.group.position.x);
            const dT = Math.abs(activeCityVeh.group.position.z - (c.minZ - pad));
            const dB = Math.abs(c.maxZ + pad - activeCityVeh.group.position.z);
            const m = Math.min(dL, dR, dT, dB);
            if (m === dL) activeCityVeh.group.position.x = c.minX - pad;
            else if (m === dR) activeCityVeh.group.position.x = c.maxX + pad;
            else if (m === dT) activeCityVeh.group.position.z = c.minZ - pad;
            else activeCityVeh.group.position.z = c.maxZ + pad;
            this.carSpeed *= 0.28;
          }
        }
      }

      this.cityDistanceMeters += Math.hypot(
        activeCityVeh.group.position.x - prevX,
        activeCityVeh.group.position.z - prevZ
      );

      // Dynamic wheel spin, steering & sporty lean on bike / cycle
      activeCityVeh.frontWheelPivots.forEach((p) => {
        p.rotation.y = this.carSteer;
      });
      const wheelSpin = (this.carSpeed * dt) / Math.max(0.25, activeCityVeh.wheelRadius);
      activeCityVeh.wheels.forEach((w) => {
        w.rotation.x += wheelSpin;
      });
      if (activeCityVeh.pedalPivot) {
        activeCityVeh.pedalPivot.rotation.x += wheelSpin * 0.72;
      }
      if (activeCityVeh.kind === 'bike' || activeCityVeh.kind === 'cycle') {
        const lean = -this.carSteer * Math.min(1, Math.abs(this.carSpeed) / 9) * 0.42;
        activeCityVeh.tiltGroup.rotation.z = THREE.MathUtils.damp(
          activeCityVeh.tiltGroup.rotation.z,
          lean,
          8,
          dt
        );
      }
      const baseTail = this.timePreset === 'night' ? 2.4 : 0.85;
      activeCityVeh.taillightMat.emissiveIntensity = braking ? 3.8 : baseTail;

      const cosY = Math.cos(yaw);
      const sinY = Math.sin(yaw);
      const dS = activeCityVeh.driverSeat;
      const pS = activeCityVeh.passengerSeat;
      this.playerPos.set(
        activeCityVeh.group.position.x + dS.x * cosY + dS.z * sinY,
        activeCityVeh.group.position.y + dS.y,
        activeCityVeh.group.position.z - dS.x * sinY + dS.z * cosY
      );
      this.playerYaw = yaw;
      this.playerSpeed = activeCityVeh.kind === 'cycle' ? Math.abs(this.carSpeed) : 0;

      if (this.cityVehicleWithPartner && !this.partnerDroppedOff) {
        this.partnerPos.set(
          activeCityVeh.group.position.x + pS.x * cosY + pS.z * sinY,
          activeCityVeh.group.position.y + pS.y,
          activeCityVeh.group.position.z - pS.x * sinY + pS.z * cosY
        );
        this.partnerYaw = yaw;
        this.partnerSpeed = 0;
      }
    } else if (activeCar) {
      // === CAR DATE DRIVING PHYSICS ===
      this.clickMoveTarget = null;
      const throttle = -inputZ; // W / Up = +1, S / Down = -1
      const steerInput = -inputX; // A / Left = +1 (turn left -> +yaw), D / Right = -1
      const maxSp = activeCar.maxSpeed;
      const braking = (throttle < -0.1 && this.carSpeed > 0.8) || (throttle > 0.1 && this.carSpeed < -0.8);

      if (Math.abs(throttle) > 0.06) {
        const accelRate = braking ? activeCar.accel * 1.9 : activeCar.accel;
        this.carSpeed += throttle * accelRate * dt;
        this.carSpeed = THREE.MathUtils.clamp(this.carSpeed, -maxSp * 0.42, maxSp);
      } else {
        this.carSpeed = THREE.MathUtils.damp(this.carSpeed, 0, 2.2, dt);
        if (Math.abs(this.carSpeed) < 0.06) this.carSpeed = 0;
      }

      this.carSteer = THREE.MathUtils.damp(this.carSteer, steerInput * 0.52, 9.0, dt);

      if (Math.abs(this.carSpeed) > 0.15) {
        const speedFactor = Math.min(1, Math.abs(this.carSpeed) / 3.6);
        const dirSign = this.carSpeed >= 0 ? 1 : -1;
        activeCar.group.rotation.y += dirSign * this.carSteer * activeCar.turnRate * speedFactor * dt;
      }

      const yaw = activeCar.group.rotation.y;
      activeCar.group.position.x += Math.sin(yaw) * this.carSpeed * dt;
      activeCar.group.position.z += Math.cos(yaw) * this.carSpeed * dt;

      // Clamp to scenic road perimeter
      activeCar.group.position.x = THREE.MathUtils.clamp(activeCar.group.position.x, -34.5, 34.5);
      activeCar.group.position.z = THREE.MathUtils.clamp(activeCar.group.position.z, -26.5, 29.0);

      // Keep car gently outside the house footprint
      const hxMin = -11.4;
      const hxMax = 11.4;
      const hzMin = -9.2;
      const hzMax = 11.2;
      const cx = activeCar.group.position.x;
      const cz = activeCar.group.position.z;
      if (cx > hxMin && cx < hxMax && cz > hzMin && cz < hzMax) {
        const dL = Math.abs(cx - hxMin);
        const dR = Math.abs(hxMax - cx);
        const dT = Math.abs(cz - hzMin);
        const dB = Math.abs(hzMax - cz);
        const m = Math.min(dL, dR, dT, dB);
        if (m === dL) activeCar.group.position.x = hxMin;
        else if (m === dR) activeCar.group.position.x = hxMax;
        else if (m === dT) activeCar.group.position.z = hzMin;
        else activeCar.group.position.z = hzMax;
        this.carSpeed *= 0.25;
      }

      // Keep car cleanly outside the luxury swimming pool deck & pergola patio
      const pb = this.world.pool.bounds;
      const pkMinX = pb.deckMinX - 1.1;
      const pkMaxX = pb.deckMaxX + 1.1;
      const pkMinZ = pb.deckMinZ - 1.1;
      const pkMaxZ = pb.deckMaxZ + 1.1;
      const ccx = activeCar.group.position.x;
      const ccz = activeCar.group.position.z;
      if (ccx > pkMinX && ccx < pkMaxX && ccz > pkMinZ && ccz < pkMaxZ) {
        const dL = Math.abs(ccx - pkMinX);
        const dR = Math.abs(pkMaxX - ccx);
        const dT = Math.abs(ccz - pkMinZ);
        const dB = Math.abs(pkMaxZ - ccz);
        const m = Math.min(dL, dR, dT, dB);
        if (m === dL) activeCar.group.position.x = pkMinX;
        else if (m === dR) activeCar.group.position.x = pkMaxX;
        else if (m === dT) activeCar.group.position.z = pkMinZ;
        else activeCar.group.position.z = pkMaxZ;
        this.carSpeed *= 0.25;
      }
      const ptDx = activeCar.group.position.x - this.world.pondTableCenter.x;
      const ptDz = activeCar.group.position.z - this.world.pondTableCenter.z;
      const ptDist = Math.hypot(ptDx, ptDz);
      if (ptDist < 3.6 && ptDist > 0.01) {
        activeCar.group.position.x = this.world.pondTableCenter.x + (ptDx / ptDist) * 3.6;
        activeCar.group.position.z = this.world.pondTableCenter.z + (ptDz / ptDist) * 3.6;
        this.carSpeed *= 0.35;
      }

      // Animate wheel steering & tire spin + brake lights
      activeCar.frontWheelPivots.forEach((p) => {
        p.rotation.y = this.carSteer;
      });
      const wheelSpin = (this.carSpeed * dt) / 0.38;
      activeCar.wheels.forEach((w) => {
        w.rotation.x += wheelSpin;
      });
      const baseTail = this.timePreset === 'night' ? 2.2 : 0.85;
      activeCar.taillightMat.emissiveIntensity = braking ? 3.8 : baseTail;

      // Keep both partners snugly seated inside the moving car
      const cosY = Math.cos(yaw);
      const sinY = Math.sin(yaw);
      const dS = activeCar.driverSeat;
      const pS = activeCar.passengerSeat;
      this.playerPos.set(
        activeCar.group.position.x + dS.x * cosY + dS.z * sinY,
        activeCar.group.position.y + dS.y,
        activeCar.group.position.z - dS.x * sinY + dS.z * cosY
      );
      this.partnerPos.set(
        activeCar.group.position.x + pS.x * cosY + pS.z * sinY,
        activeCar.group.position.y + pS.y,
        activeCar.group.position.z - pS.x * sinY + pS.z * cosY
      );
      this.playerYaw = yaw;
      this.partnerYaw = yaw;
      this.playerSpeed = 0;
      this.partnerSpeed = 0;

      // Romantic drifting hearts while cruising together
      if (Math.abs(this.carSpeed) > 1.8) {
        this.carHeartTimer -= dt;
        if (this.carHeartTimer <= 0) {
          this.spawnBurst(
            'heart',
            _tmpPos.set(activeCar.group.position.x, activeCar.group.position.y + 0.55, activeCar.group.position.z),
            1
          );
          this.carHeartTimer = 1.15;
        }
      }
    } else if (this.playerActivity === 'swim_l') {
      // Free-swimming inside the recessed 3D swimming pool!
      this.clickMoveTarget = null;
      const pb = this.world.pool.bounds;
      if (movingWithKeys) {
        const forwardX = -Math.sin(this.camYaw);
        const forwardZ = -Math.cos(this.camYaw);
        const rightX = Math.cos(this.camYaw);
        const rightZ = -Math.sin(this.camYaw);
        let mx = forwardX * -inputZ + rightX * inputX;
        let mz = forwardZ * -inputZ + rightZ * inputX;
        const len = Math.hypot(mx, mz);
        if (len > 0.001) {
          mx /= len;
          mz /= len;
        }
        const swimSp = 2.65;
        this.playerSpeed = THREE.MathUtils.damp(this.playerSpeed, swimSp, 8, dt);
        this.playerPos.x = THREE.MathUtils.clamp(this.playerPos.x + mx * this.playerSpeed * dt, pb.minX + 0.72, pb.maxX - 0.72);
        this.playerPos.z = THREE.MathUtils.clamp(this.playerPos.z + mz * this.playerSpeed * dt, pb.minZ + 0.72, pb.maxZ - 0.72);
        this.playerPos.y = -0.92;
        const targetYaw = Math.atan2(mx, mz);
        let diff = targetYaw - this.playerYaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        this.playerYaw += diff * Math.min(1, dt * 8);
      } else {
        this.playerSpeed = THREE.MathUtils.damp(this.playerSpeed, 0, 7, dt);
        this.playerPos.y = -0.92;
      }
      // Subtle sparkling splash droplets while swimming
      this.particleSpawnTimer -= dt;
      if (this.particleSpawnTimer <= 0 && (this.playerSpeed > 0.3 || Math.random() > 0.65)) {
        this.spawnBurst('spark', _tmpPos.set(this.playerPos.x, 0.05, this.playerPos.z), 1);
        this.particleSpawnTimer = this.playerSpeed > 0.3 ? 0.45 : 1.5;
      }
    } else {
      if (movingWithKeys) {
        this.clickMoveTarget = null;
        if (this.isSitting(this.playerActivity) || this.playerActivity === 'sleep_l' || this.playerActivity === 'cook_stove') {
          this.standUp();
        }
        if (this.activeEmote !== 'none' && this.activeEmote !== 'holdhands') {
          this.activeEmote = 'none';
          this.emotePartnerSync = false;
          this.emoteGlideActive = false;
        }
      }

      let moveX = 0;
      let moveZ = 0;
      const sprint = this.keys['ShiftLeft'] || this.keys['ShiftRight'] || inputMag > 0.88;
      const speedFactor = Math.min(1, Math.max(0.25, inputMag));
      const targetMaxSpeed = (sprint ? 5.8 : 3.6) * (this.joystickX !== 0 || this.joystickY !== 0 ? speedFactor : 1);

      if (movingWithKeys) {
        // Camera-relative movement direction
        const forwardX = -Math.sin(this.camYaw);
        const forwardZ = -Math.cos(this.camYaw);
        const rightX = Math.cos(this.camYaw);
        const rightZ = -Math.sin(this.camYaw);
        moveX = forwardX * -inputZ + rightX * inputX;
        moveZ = forwardZ * -inputZ + rightZ * inputX;
        const len = Math.hypot(moveX, moveZ);
        if (len > 0.001) {
          moveX /= len;
          moveZ /= len;
        }
      } else if (
        this.clickMoveTarget &&
        this.playerActivity !== 'sleep_l' &&
        this.playerActivity !== 'cook_stove' &&
        !this.isSitting(this.playerActivity)
      ) {
        const dx = this.clickMoveTarget.x - this.playerPos.x;
        const dz = this.clickMoveTarget.z - this.playerPos.z;
        const dist = Math.hypot(dx, dz);
        if (dist > 0.25) {
          moveX = dx / dist;
          moveZ = dz / dist;
        } else {
          this.clickMoveTarget = null;
        }
      }

      if (
        this.activeEmote === 'none' &&
        !this.isSitting(this.playerActivity) &&
        this.playerActivity !== 'sleep_l' &&
        this.playerActivity !== 'cook_stove'
      ) {
        const desiredSpeed = Math.hypot(moveX, moveZ) > 0.01 ? targetMaxSpeed : 0;
        this.playerSpeed = THREE.MathUtils.damp(this.playerSpeed, desiredSpeed, 12, dt);

        if (desiredSpeed > 0) {
          this.playerPos.x += moveX * this.playerSpeed * dt;
          this.playerPos.z += moveZ * this.playerSpeed * dt;
          const targetYaw = Math.atan2(moveX, moveZ);
          let diff = targetYaw - this.playerYaw;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          this.playerYaw += diff * Math.min(1, dt * 11);
          this.resolveCollisions(this.playerPos);

          this.stepTimer -= dt;
          if (this.stepTimer <= 0 && this.playerGrounded) {
            this.audio.playFootstep(this.isInsideHouse(this.playerPos.x, this.playerPos.z));
            this.stepTimer = sprint ? 0.27 : 0.4;
          }
        }

        // Gravity / Jump
        const groundY = this.getCityGroundY(this.playerPos.x, this.playerPos.z);
        if (!this.playerGrounded) {
          this.playerVelY -= 16 * dt;
          this.playerPos.y += this.playerVelY * dt;
          if (this.playerPos.y <= groundY) {
            this.playerPos.y = groundY;
            this.playerVelY = 0;
            this.playerGrounded = true;
          }
        } else if (this.worldMode === 'city' && this.isInsideMall(this.playerPos.x, this.playerPos.z)) {
          this.playerPos.y = groundY;
        }
      } else {
        this.playerSpeed = 0;
      }
    }

    // 3. Emote Choreo Timer, Smooth Approach Glide & Slow Dance Orbit
    if (this.activeEmote !== 'none') {
      this.emoteTime += dt;
      this.particleSpawnTimer -= dt;

      if (this.emoteGlideActive) {
        const glideLambda = 11;
        this.playerPos.x = THREE.MathUtils.damp(this.playerPos.x, this.emotePlayerTarget.x, glideLambda, dt);
        this.playerPos.z = THREE.MathUtils.damp(this.playerPos.z, this.emotePlayerTarget.z, glideLambda, dt);
        this.partnerPos.x = THREE.MathUtils.damp(this.partnerPos.x, this.emotePartnerTarget.x, glideLambda, dt);
        this.partnerPos.z = THREE.MathUtils.damp(this.partnerPos.z, this.emotePartnerTarget.z, glideLambda, dt);

        let pDiff = this.emotePlayerYawTarget - this.playerYaw;
        while (pDiff > Math.PI) pDiff -= Math.PI * 2;
        while (pDiff < -Math.PI) pDiff += Math.PI * 2;
        this.playerYaw += pDiff * Math.min(1, dt * 12);

        let ptDiff = this.emotePartnerYawTarget - this.partnerYaw;
        while (ptDiff > Math.PI) ptDiff -= Math.PI * 2;
        while (ptDiff < -Math.PI) ptDiff += Math.PI * 2;
        this.partnerYaw += ptDiff * Math.min(1, dt * 12);

        const pRem = Math.hypot(
          this.emotePlayerTarget.x - this.playerPos.x,
          this.emotePlayerTarget.z - this.playerPos.z
        );
        const ptRem = Math.hypot(
          this.emotePartnerTarget.x - this.partnerPos.x,
          this.emotePartnerTarget.z - this.partnerPos.z
        );
        this.playerSpeed = Math.min(2.6, pRem * 5.5);
        this.partnerSpeed = Math.min(2.6, ptRem * 5.5);

        if ((pRem < 0.035 && ptRem < 0.035) || this.emoteTime > 0.5) {
          this.playerPos.x = this.emotePlayerTarget.x;
          this.playerPos.z = this.emotePlayerTarget.z;
          this.partnerPos.x = this.emotePartnerTarget.x;
          this.partnerPos.z = this.emotePartnerTarget.z;
          this.playerYaw = this.emotePlayerYawTarget;
          this.partnerYaw = this.emotePartnerYawTarget;
          this.playerSpeed = 0;
          this.partnerSpeed = 0;
          this.emoteGlideActive = false;
          this.emoteGlideEnd = this.emoteTime;
        }
      } else if (this.activeEmote === 'slowdance') {
        const ang = this.danceStartYaw + Math.max(0, this.emoteTime - this.emoteGlideEnd) * 0.65;
        const r = 0.34;
        this.playerPos.set(this.danceCenter.x - Math.sin(ang) * r, this.danceCenter.y, this.danceCenter.z - Math.cos(ang) * r);
        this.partnerPos.set(this.danceCenter.x + Math.sin(ang) * r, this.danceCenter.y, this.danceCenter.z + Math.cos(ang) * r);
        this.playerYaw = Math.atan2(this.partnerPos.x - this.playerPos.x, this.partnerPos.z - this.playerPos.z);
        this.partnerYaw = this.playerYaw + Math.PI;
        if (this.particleSpawnTimer <= 0) {
          this.spawnBurst('note', this.danceCenter, 1);
          this.particleSpawnTimer = 0.65;
        }
      }

      if (
        (this.activeEmote === 'hug' ||
          this.activeEmote === 'kiss' ||
          this.activeEmote === 'foreheadkiss' ||
          this.activeEmote === 'cheekkiss' ||
          this.activeEmote === 'propose' ||
          this.activeEmote === 'shy' ||
          this.activeEmote === 'blush' ||
          this.activeEmote === 'heartarms' ||
          this.activeEmote === 'pathead' ||
          this.activeEmote === 'piggyback' ||
          this.activeEmote === 'cuddle' ||
          this.activeEmote === 'sleep_hug' ||
          this.activeEmote === 'sleep_shoulder') &&
        this.particleSpawnTimer <= 0
      ) {
        if (this.playerActivity === 'sleep_l') {
          this.spawnBurst('heart', _tmpPos.set(5.2, this.playerPos.y + 0.05, this.playerPos.z - 1.35), 1);
        } else {
          this.spawnBurst('heart', this.playerPos, 1);
        }
        this.particleSpawnTimer = this.playerActivity === 'sleep_l' ? 0.95 : 0.65;
      } else if (
        (this.activeEmote === 'groove' || this.activeEmote === 'spin' || this.activeEmote === 'sing') &&
        this.particleSpawnTimer <= 0
      ) {
        this.spawnBurst('note', this.danceCenter, 1);
        this.particleSpawnTimer = 0.6;
      }

      if (this.emoteTime >= this.emoteDuration) {
        this.activeEmote = 'none';
        this.emotePartnerSync = false;
        this.emoteGlideActive = false;
        this.moodLabel =
          this.playerActivity === 'sleep_l'
            ? 'Sleeping Peacefully'
            : this.isSitting(this.playerActivity)
            ? 'Relaxing Together'
            : 'At Home Together';
      }
    }

    // Smooth bed X & Z positioning so heads rest on pillows and partners hug face-to-face accurately
    if (this.playerActivity === 'sleep_l') {
      const bL = this.house.seats.sleep_l;
      const bR = this.house.seats.sleep_r;
      const targetLX =
        this.activeEmote === 'sleep_hug' ? 4.96 : this.activeEmote === 'sleep_shoulder' ? 4.84 : bL.x;
      const targetRX =
        this.activeEmote === 'sleep_hug' ? 5.44 : this.activeEmote === 'sleep_shoulder' ? 5.34 : bR.x;
      const targetLZ = bL.z;
      const targetRZ = this.activeEmote === 'sleep_shoulder' ? bR.z + 0.14 : bR.z;
      this.playerPos.x = THREE.MathUtils.damp(this.playerPos.x, targetLX, 8.5, dt);
      this.partnerPos.x = THREE.MathUtils.damp(this.partnerPos.x, targetRX, 8.5, dt);
      this.playerPos.z = THREE.MathUtils.damp(this.playerPos.z, targetLZ, 8.5, dt);
      this.partnerPos.z = THREE.MathUtils.damp(this.partnerPos.z, targetRZ, 8.5, dt);
    }

    // Cooking workflow timer & auto-serve warm dinner at table
    if (this.isCooking) {
      this.cookTimer -= dt;
      this.cookParticleTimer -= dt;
      if (this.cookParticleTimer <= 0) {
        this.spawnBurst('spark', _tmpPos.set(-4.35, 1.32, -6.28), 1);
        if (Math.random() > 0.45) {
          this.spawnBurst('heart', this.partnerPos, 1);
        }
        this.cookParticleTimer = 0.55;
      }
      if (this.cookTimer <= 0) {
        this.isCooking = false;
        this.dinnerServed = true;
        this.sitDiningTogether();
        this.moodLabel = 'Serving Warm Dinner!';
        this.audio.playHeartChime();
        this.spawnBurst('heart', new THREE.Vector3(-5.1, 1.15, -3.7), 9);
        this.pushHUD(true);
      }
    }

    // 4. Partner AI (Hold Hands / Follow / Dropped Off in City / Autonomous Home Roaming)
    if (!activeCar && !activeCityVeh) {
      if (this.worldMode === 'city' && this.partnerDroppedOff) {
        this.partnerSpeed = 0;
        this.partnerActivity = 'idle';
      } else if (this.worldMode === 'city' && this.activeCitySitId !== null) {
        this.partnerSpeed = 0;
        this.partnerActivity = 'sit_bench_garden';
      } else {
        this.updatePartnerAI(dt);
      }
    }

    // Ambient Zzz when sleeping (offset toward pillows/heads)
    if (this.playerActivity === 'sleep_l') {
      this.zzzTimer -= dt;
      if (this.zzzTimer <= 0) {
        this.spawnBurst('zzz', _tmpPos.set(this.playerPos.x, this.playerPos.y - 0.1, this.playerPos.z - 1.55), 1);
        this.spawnBurst('zzz', _tmpPos.set(this.partnerPos.x, this.partnerPos.y - 0.1, this.partnerPos.z - 1.55), 1);
        this.zzzTimer = 1.35;
      }
    } else if (this.musicOn) {
      this.zzzTimer -= dt;
      if (this.zzzTimer <= 0) {
        this.spawnBurst('note', _tmpPos.set(7.95, 0.2, 5.45), 1);
        this.zzzTimer = 1.5;
      }
    }

    // 5. Auto-open front door when walking near it
    const doorDist = Math.hypot(this.playerPos.x - 0, this.playerPos.z - 7.2);
    if (doorDist < 1.8 && !this.doorOpen) {
      this.doorOpen = true;
      this.audio.playDoor();
    }

    // 6. Sync Character Transforms & Poses
    this.player.root.position.copy(this.playerPos);
    this.player.root.rotation.y = this.playerYaw;
    this.player.updatePose({
      activity: this.playerActivity,
      emote: this.activeEmote,
      emoteTime: this.emoteTime,
      isPartner: false,
      speed: this.playerSpeed,
      elapsed: this.elapsed,
      isGrounded: this.playerGrounded,
      isHoldingHands: this.isHoldingHands,
      isEating: this.isEating,
      dt,
    });

    this.partner.root.position.copy(this.partnerPos);
    this.partner.root.rotation.y = this.partnerYaw;
    this.partner.updatePose({
      activity: this.partnerActivity,
      emote: this.emotePartnerSync ? this.activeEmote : 'none',
      emoteTime: this.emoteTime,
      isPartner: true,
      speed: this.partnerSpeed,
      elapsed: this.elapsed,
      isGrounded: true,
      isHoldingHands: this.isHoldingHands,
      isEating: this.isEating,
      dt,
    });

    // 7. Update active world (Home Mode vs Open World City Mode)
    if (this.worldMode === 'city' && this.cityWorld) {
      this.cityWorld.update(dt, this.elapsed, this.timePreset, this.playerPos.z);
    } else {
      const playerInside = this.isInsideHouse(this.playerPos.x, this.playerPos.z);
      const sleepEmote: 'none' | 'sleep_hug' | 'sleep_shoulder' =
        this.activeEmote === 'sleep_hug' || this.activeEmote === 'sleep_shoulder'
          ? this.activeEmote
          : 'none';
      const dBoyAlm = Math.hypot(
        this.playerPos.x - this.house.almiras.boy.standSpot.x,
        this.playerPos.z - this.house.almiras.boy.standSpot.z
      );
      const dGirlAlmPartner = Math.hypot(
        this.partnerPos.x - this.house.almiras.girl.standSpot.x,
        this.partnerPos.z - this.house.almiras.girl.standSpot.z
      );
      const openAlmira: 'boy' | 'girl' | null =
        this.wardrobeOpen ?? (dBoyAlm < 2.2 ? 'boy' : dGirlAlmPartner < 2.0 ? 'girl' : null);

      const activeDish = getVegDishById(this.activeDishId);
      this.house.update(dt, this.elapsed, {
        tvChannel: this.tvChannel,
        lightsOn: this.lightsOn,
        fireplaceOn: this.fireplaceOn,
        musicOn: this.musicOn,
        doorOpen: this.doorOpen,
        roofMode: this.roofMode,
        playerInside,
        timeNightFactor: this.currentTimeNightFactor,
        isCooking: this.isCooking,
        dinnerServed: this.dinnerServed,
        activeDish: activeDish
          ? {
              dishColor: activeDish.dishColor,
              sideColor: activeDish.sideColor,
              garnishColor: activeDish.garnishColor,
              plateStyle: activeDish.plateStyle,
            }
          : null,
        isSleeping: this.playerActivity === 'sleep_l',
        sleepEmote,
        openAlmira,
      });
      this.world.update(dt, this.elapsed, this.timePreset);
    }
    this.updateParticles(dt);

    // 8. Check nearby interactable prompt
    if (this.worldMode === 'city' && this.cityWorld) {
      if (activeCityVeh || this.activeCitySitId !== null) {
        this.nearbyPrompt = null;
      } else {
        let bestId: string | null = null;
        let bestLabel = '';
        let closestDist = Infinity;
        for (const s of this.cityWorld.sitSpots) {
          if (Math.abs(this.playerPos.y - (s.seatA.y - 0.44)) > 2.2) continue;
          const ds = Math.hypot(this.playerPos.x - s.x, this.playerPos.z - s.z);
          if (ds < s.radius && ds < closestDist) {
            closestDist = ds;
            bestId = `city_sit_${s.id}`;
            bestLabel = s.label;
          }
        }
        for (const ex of this.cityWorld.extraSpots) {
          if (Math.abs(this.playerPos.y - ex.y) > 2.2) continue;
          const de = Math.hypot(this.playerPos.x - ex.x, this.playerPos.z - ex.z);
          if (de < ex.radius && de < closestDist) {
            closestDist = de;
            bestId = `city_extra_${ex.id}`;
            bestLabel = ex.label;
          }
        }
        for (const v of this.cityWorld.vehicles) {
          if (this.playerPos.y > 2.2) continue;
          const dv = Math.hypot(this.playerPos.x - v.group.position.x, this.playerPos.z - v.group.position.z);
          if (dv < 3.4 && dv < closestDist) {
            closestDist = dv;
            bestId = `city_veh_${v.id}`;
            bestLabel = `Ride ${v.label}`;
          }
        }
        if (this.partnerDroppedOff) {
          const dp = Math.hypot(this.playerPos.x - this.partnerPos.x, this.playerPos.z - this.partnerPos.z);
          if (dp < 3.2 && dp < closestDist) {
            bestId = 'pickup_partner';
            bestLabel = `Pick Up ${this.partner.getAppearance().name}`;
          }
        }
        this.nearbyPrompt = bestId ? { id: bestId, label: bestLabel, key: 'E' } : null;
      }
    } else if (activeCar || this.wardrobeOpen !== null) {
      this.nearbyPrompt = null;
    } else {
      let bestId: string | null = null;
      let bestLabel = '';
      let closestDist = Infinity;

      for (const pt of this.house.interactables) {
        const d = Math.hypot(this.playerPos.x - pt.x, this.playerPos.z - pt.z);
        if (d < pt.radius && d < closestDist) {
          closestDist = d;
          bestId = pt.action;
          bestLabel = pt.label;
          if (pt.action === 'bed') {
            bestLabel =
              this.playerActivity === 'sleep_l'
                ? 'Wake Up'
                : this.isBedSitting(this.playerActivity)
                ? 'Stand Up'
                : 'Sit on Bed';
          } else if (pt.action === 'sofa') {
            bestLabel = this.playerActivity === 'sit_sofa_l' || this.playerActivity === 'watch_tv' ? 'Stand Up' : 'Sit Together';
          } else if (pt.action === 'dining') {
            bestLabel = this.playerActivity === 'sit_dining_l' ? 'Stand Up' : this.dinnerServed ? 'Enjoy Dinner' : 'Sit to Dine';
          } else if (pt.action === 'door') {
            bestLabel = this.doorOpen ? 'Close Door' : 'Open Door';
          } else if (pt.action === 'almira_boy') {
            bestLabel = 'His Almira (Boy Only)';
          } else if (pt.action === 'almira_girl') {
            bestLabel = 'Send Maya to Almira';
          }
        }
      }

      // Luxury 3D Swimming Pool & Umbrella Sun Loungers prompt
      const pb = this.world.pool.bounds;
      const dLoungers = Math.hypot(
        this.playerPos.x - this.world.pool.center.x,
        this.playerPos.z - (pb.deckMinZ + 0.72)
      );
      if (this.playerActivity === 'swim_l') {
        bestId = 'pool';
        bestLabel = 'Exit Pool';
        closestDist = 0;
      } else if (this.playerActivity === 'lounger_l') {
        bestId = 'pool_loungers';
        bestLabel = 'Stand Up';
        closestDist = 0;
      } else if (dLoungers < 3.05 && dLoungers < closestDist) {
        closestDist = dLoungers;
        bestId = 'pool_loungers';
        bestLabel = 'Sit on Loungers';
      } else if (
        this.playerPos.x > pb.deckMinX - 0.8 &&
        this.playerPos.x < pb.deckMaxX + 0.8 &&
        this.playerPos.z > pb.deckMinZ - 0.8 &&
        this.playerPos.z < pb.deckMaxZ + 0.8
      ) {
        const dPool = Math.hypot(
          this.playerPos.x - this.world.pool.center.x,
          this.playerPos.z - this.world.pool.center.z
        );
        if (dPool < closestDist + 3.0) {
          closestDist = Math.min(closestDist, 1.5);
          bestId = 'pool';
          bestLabel = 'Swim Together';
        }
      }

      // Poolside pergola lounge sitting table
      const dPondTable = Math.hypot(
        this.playerPos.x - this.world.pondTableCenter.x,
        this.playerPos.z - this.world.pondTableCenter.z
      );
      if (dPondTable < 2.95 && dPondTable < closestDist) {
        closestDist = dPondTable;
        bestId = 'pond_table';
        bestLabel = this.playerActivity === 'sit_pond_table_l' ? 'Stand Up' : 'Pool Lounge Table';
      }

      // Parked Lamborghini, Thar & BMW
      for (const c of this.world.cars) {
        const dCar = Math.hypot(this.playerPos.x - c.group.position.x, this.playerPos.z - c.group.position.z);
        if (dCar < 3.25 && dCar < closestDist) {
          closestDist = dCar;
          bestId = `car_${c.id}`;
          bestLabel = `Drive ${c.label}`;
        }
      }

      this.nearbyPrompt = bestId ? { id: bestId, label: bestLabel, key: 'E' } : null;
    }

    // 9. Smooth Third-Person Camera Update
    this.updateCamera(dt);

    // 10. Render frame & push dirty-checked throttled HUD state
    this.renderer.render(this.scene, this.camera);
    if (this.elapsed - this.lastHudPush > 0.22) {
      this.pushHUD(false);
    }

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  private updatePartnerAI(dt: number): void {
    if (this.wardrobeOpen !== null) {
      this.partnerSpeed = 0;
      return;
    }
    if (this.activeEmote !== 'none' && this.emotePartnerSync) {
      if (!this.emoteGlideActive) {
        this.partnerSpeed = 0;
      }
      return;
    }
    if (
      this.isSitting(this.partnerActivity) ||
      this.partnerActivity === 'sleep_r' ||
      this.partnerActivity === 'cook_watch'
    ) {
      this.partnerSpeed = 0;
      return;
    }

    if (this.partnerActivity === 'swim_r') {
      const pb = this.world.pool.bounds;
      const dx = this.playerPos.x - this.partnerPos.x;
      const dz = this.playerPos.z - this.partnerPos.z;
      const dist = Math.hypot(dx, dz);
      if (dist > 1.85) {
        this.partnerSpeed = THREE.MathUtils.damp(this.partnerSpeed, 2.25, 8, dt);
        this.partnerPos.x = THREE.MathUtils.clamp(this.partnerPos.x + (dx / dist) * this.partnerSpeed * dt, pb.minX + 0.72, pb.maxX - 0.72);
        this.partnerPos.z = THREE.MathUtils.clamp(this.partnerPos.z + (dz / dist) * this.partnerSpeed * dt, pb.minZ + 0.72, pb.maxZ - 0.72);
        const lookYaw = Math.atan2(dx, dz);
        let diff = lookYaw - this.partnerYaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        this.partnerYaw += diff * Math.min(1, dt * 6);
      } else {
        this.partnerSpeed = THREE.MathUtils.damp(this.partnerSpeed, 0, 7, dt);
        const lookYaw = Math.atan2(dx, dz);
        let diff = lookYaw - this.partnerYaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        this.partnerYaw += diff * Math.min(1, dt * 4);
      }
      this.partnerPos.y = -0.92;
      return;
    }

    let targetX = this.partnerPos.x;
    let targetZ = this.partnerPos.z;
    let desiredDist = 1.6;

    if (this.isHoldingHands) {
      // Exact +X side vector matches player's right arm (armR) clasping partner's left arm (armL)!
      const sideX = Math.cos(this.playerYaw);
      const sideZ = -Math.sin(this.playerYaw);
      targetX = this.playerPos.x + sideX * 0.96;
      targetZ = this.playerPos.z + sideZ * 0.96;
      desiredDist = 0.06;
    } else if (this.partnerFollow) {
      targetX = this.playerPos.x;
      targetZ = this.playerPos.z;
      desiredDist = 1.75;
    } else {
      // Free roam inside the cozy house & garden
      if (!this.partnerRoamTarget) {
        this.partnerRoamWait -= dt;
        if (this.partnerRoamWait <= 0) {
          const spots = [
            new THREE.Vector3(-4.8, 0, 2.2), // living room
            new THREE.Vector3(-5.0, 0, -2.5), // kitchen
            new THREE.Vector3(4.5, 0, -2.0), // bedroom doorway
            new THREE.Vector3(6.8, 0, 4.4), // music corner
            new THREE.Vector3(0.5, 0, 12.2), // front walkway
          ];
          this.partnerRoamTarget = spots[Math.floor(Math.random() * spots.length)];
          this.partnerRoamWait = 3.5 + Math.random() * 3.0;
        }
      }
      if (this.partnerRoamTarget) {
        targetX = this.partnerRoamTarget.x;
        targetZ = this.partnerRoamTarget.z;
        desiredDist = 0.35;
      }
    }

    const dx = targetX - this.partnerPos.x;
    const dz = targetZ - this.partnerPos.z;
    const dist = Math.hypot(dx, dz);

    if (dist > desiredDist) {
      const sp = this.isHoldingHands ? Math.min(5.8, Math.max(0.4, dist * 5.0)) : dist > 3.5 ? 4.4 : 2.9;
      this.partnerSpeed = THREE.MathUtils.damp(this.partnerSpeed, sp, 10, dt);
      this.partnerPos.x += (dx / dist) * this.partnerSpeed * dt;
      this.partnerPos.z += (dz / dist) * this.partnerSpeed * dt;
      this.resolveCollisions(this.partnerPos);
      // Strict almira rule: keep girl partner respectfully out of His Almira corner when walking/roaming
      if (this.partnerPos.x > 6.55 && this.partnerPos.z > -4.0 && this.partnerPos.z < -1.0) {
        this.partnerPos.x = 6.55;
      }

      const moveYaw = this.isHoldingHands && this.playerSpeed > 0.2 ? this.playerYaw : Math.atan2(dx, dz);
      let diff = moveYaw - this.partnerYaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.partnerYaw += diff * Math.min(1, dt * (this.isHoldingHands ? 12 : 9));
    } else {
      this.partnerSpeed = THREE.MathUtils.damp(this.partnerSpeed, 0, 10, dt);
      if (!this.partnerFollow && this.partnerRoamTarget) {
        this.partnerRoamTarget = null;
      }
      // Look gently toward player when standing close
      if (this.partnerFollow && !this.isHoldingHands) {
        const lookYaw = Math.atan2(this.playerPos.x - this.partnerPos.x, this.playerPos.z - this.partnerPos.z);
        let diff = lookYaw - this.partnerYaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        this.partnerYaw += diff * Math.min(1, dt * 4);
      } else if (this.isHoldingHands) {
        let diff = this.playerYaw - this.partnerYaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        this.partnerYaw += diff * Math.min(1, dt * 8);
      }
    }
  }

  private updateCamera(dt: number): void {
    if (this.camMode === 'cinema') {
      this.camYaw += dt * 0.24;
      this.camDist = 13.5;
      this.camPitch = 0.44;
    }

    // Center camera gently between both partners (or smoothly chase active car / city vehicle!)
    const activeCar = this.worldMode === 'home' && this.activeCarId !== null ? this.getCar(this.activeCarId) : undefined;
    const activeCityVeh =
      this.worldMode === 'city' && this.activeCityVehicleId !== null
        ? this.getCityVehicle(this.activeCityVehicleId)
        : undefined;
    let focusX = this.playerPos.x;
    let focusZ = this.playerPos.z;
    let focusY =
      this.playerActivity === 'sleep_l' ? 1.05 : this.playerActivity === 'swim_l' ? 0.45 : 1.38;
    let dist = this.camDist;
    let pitch = this.camPitch;

    if (activeCityVeh) {
      focusX = activeCityVeh.group.position.x;
      focusZ = activeCityVeh.group.position.z;
      focusY = activeCityVeh.kind === 'car' ? 1.25 : 1.48;
      dist =
        activeCityVeh.kind === 'car'
          ? THREE.MathUtils.clamp(dist, 8.8, 14.5)
          : THREE.MathUtils.clamp(dist, 6.2, 11.2);
      pitch = THREE.MathUtils.clamp(pitch, 0.18, 0.62);
      if (Math.abs(this.carSpeed) > 0.8 && !this.pointerDown && this.camMode !== 'cinema') {
        const behindYaw = activeCityVeh.group.rotation.y + Math.PI;
        let diff = behindYaw - this.camYaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        this.camYaw += diff * Math.min(1, dt * 4.5);
      }
    } else if (activeCar) {
      focusX = activeCar.group.position.x;
      focusZ = activeCar.group.position.z;
      focusY = 1.08;
      dist = THREE.MathUtils.clamp(dist, 8.2, 12.8);
      pitch = THREE.MathUtils.clamp(pitch, 0.24, 0.65);
      // Gently swing chase camera behind car while driving if user isn't dragging camera
      if (Math.abs(this.carSpeed) > 0.8 && !this.pointerDown && this.camMode !== 'cinema') {
        const behindYaw = activeCar.group.rotation.y + Math.PI;
        let diff = behindYaw - this.camYaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        this.camYaw += diff * Math.min(1, dt * 3.8);
      }
    } else if (this.wardrobeOpen !== null) {
      // Flattering live dressing close-up right in front of the open 3D Almira!
      const actorPos = this.wardrobeOpen === 'boy' ? this.playerPos : this.partnerPos;
      focusX = actorPos.x + (this.wardrobeOpen === 'boy' ? 0.48 : -0.48);
      focusZ = actorPos.z;
      focusY = 1.25;
      dist = 4.65;
      pitch = 0.22;
    } else {
      if (
        this.activeEmote !== 'none' ||
        this.isHoldingHands ||
        this.isSitting(this.playerActivity) ||
        this.isCooking ||
        this.playerActivity === 'sleep_l' ||
        this.playerActivity === 'swim_l'
      ) {
        focusX = (this.playerPos.x + this.partnerPos.x) * 0.5;
        focusZ = (this.playerPos.z + this.partnerPos.z) * 0.5;
      }

      if (
        this.activeEmote === 'hug' ||
        this.activeEmote === 'sidehug' ||
        this.activeEmote === 'kiss' ||
        this.activeEmote === 'cheekkiss' ||
        this.activeEmote === 'foreheadkiss' ||
        this.activeEmote === 'propose' ||
        this.activeEmote === 'handshake'
      ) {
        dist = Math.min(dist, 4.4);
        pitch = 0.22;
      } else if (
        this.activeEmote === 'scold' ||
        this.activeEmote === 'angry' ||
        this.activeEmote === 'sad' ||
        this.activeEmote === 'happy' ||
        this.activeEmote === 'laugh'
      ) {
        // Pulled-back side-angled two-shot so BOTH partners clearly see each other's full reaction!
        dist = Math.max(dist, 5.9);
        pitch = 0.26;
        if (!this.pointerDown && this.camMode !== 'cinema') {
          const sideYaw = this.danceStartYaw + Math.PI * 0.5;
          let diff = sideYaw - this.camYaw;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          this.camYaw += diff * Math.min(1, dt * 3.2);
        }
      } else if (this.isBedSitting(this.playerActivity)) {
        // Keep every bed sitting/couple pose unobstructed & clearly framed from the foot of the bed!
        focusY = 1.24;
        dist = THREE.MathUtils.clamp(dist, 4.4, 6.2);
        pitch = THREE.MathUtils.clamp(pitch, 0.24, 0.56);
      } else if (this.activeEmote === 'sleep_hug' || this.activeEmote === 'sleep_shoulder') {
        dist = Math.min(dist, 5.1);
        pitch = 0.72;
      } else if (this.isCooking) {
        dist = Math.min(dist, 7.0);
      }

      if (this.playerActivity === 'sleep_l') {
        focusZ -= 0.85; // Shift focus slightly north toward chests & pillows instead of feet
      }
    }
    _camTarget.set(focusX, focusY, focusZ);

    const horiz = Math.cos(pitch) * dist;
    _camDesired.set(
      focusX + Math.sin(this.camYaw) * horiz,
      focusY + Math.sin(pitch) * dist,
      focusZ + Math.cos(this.camYaw) * horiz
    );

    const lambda = 12.0;
    this.smoothCamPos.x = THREE.MathUtils.damp(this.smoothCamPos.x, _camDesired.x, lambda, dt);
    this.smoothCamPos.y = THREE.MathUtils.damp(this.smoothCamPos.y, _camDesired.y, lambda, dt);
    this.smoothCamPos.z = THREE.MathUtils.damp(this.smoothCamPos.z, _camDesired.z, lambda, dt);

    this.smoothCamTarget.x = THREE.MathUtils.damp(this.smoothCamTarget.x, _camTarget.x, lambda, dt);
    this.smoothCamTarget.y = THREE.MathUtils.damp(this.smoothCamTarget.y, _camTarget.y, lambda, dt);
    this.smoothCamTarget.z = THREE.MathUtils.damp(this.smoothCamTarget.z, _camTarget.z, lambda, dt);

    this.camera.position.copy(this.smoothCamPos);
    this.camera.lookAt(this.smoothCamTarget);
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private pushHUD(force: boolean): void {
    const zone = this.getZoneLabel(this.playerPos.x, this.playerPos.z);
    const carSpeedKmh = Math.round(Math.abs(this.carSpeed) * 6.5);
    const activeCityVeh =
      this.worldMode === 'city' && this.activeCityVehicleId !== null
        ? this.getCityVehicle(this.activeCityVehicleId)
        : undefined;
    const activeCitySit =
      this.worldMode === 'city' && this.activeCitySitId !== null
        ? this.cityWorld?.sitSpots.find((s) => s.id === this.activeCitySitId)
        : undefined;
    const distanceKm = Number((this.cityDistanceMeters / 1000).toFixed(2));
    const pxr = Math.round(this.playerPos.x);
    const pzr = Math.round(this.playerPos.z);
    const promptKey = this.nearbyPrompt ? `${this.nearbyPrompt.id}:${this.nearbyPrompt.label}` : '';
    const inMall = this.worldMode === 'city' && this.isInsideMall(this.playerPos.x, this.playerPos.z);
    const activeCityFoodPlace = activeCitySit?.foodPlace ?? null;
    const stateKey = `${this.worldMode}|${zone}|${this.timePreset}|${this.tvChannel}|${this.lightsOn}|${this.fireplaceOn}|${this.musicOn}|${this.doorOpen}|${this.roofMode}|${this.camMode}|${this.partnerFollow}|${this.activeEmote}|${this.playerActivity}|${this.isHoldingHands}|${this.bedTalkLine ?? ''}|${this.isCooking}|${this.dinnerServed}|${this.activeDishId ?? ''}|${this.isEating}|${this.eatReactionLine ?? ''}|${this.wardrobeOpen ?? ''}|${this.buildMode}|${this.selectedBlock}|${this.placedBlocks.length}|${this.activeCarId ?? ''}|${this.activeCityVehicleId ?? ''}|${this.cityVehicleWithPartner}|${this.partnerDroppedOff}|${this.activeCitySitId ?? ''}|${this.cityTalkLine ?? ''}|${inMall}|${this.mallFloor}|${activeCityFoodPlace ?? ''}|${this.activeCityDishId ?? ''}|${this.cityFoodReaction ?? ''}|${distanceKm}|${pxr},${pzr}|${carSpeedKmh}|${promptKey}|${this.moodLabel}|${this.errorMessage ?? ''}`;
    if (!force && stateKey === this.lastHudKey) return;
    this.lastHudKey = stateKey;
    this.lastHudPush = this.elapsed;

    this.onHUDUpdate({
      zone,
      timePreset: this.timePreset,
      tvChannel: this.tvChannel,
      lightsOn: this.lightsOn,
      fireplaceOn: this.fireplaceOn,
      musicOn: this.musicOn,
      doorOpen: this.doorOpen,
      roofMode: this.roofMode,
      cameraMode: this.camMode,
      partnerFollow: this.partnerFollow,
      activeEmote: this.activeEmote,
      playerActivity: this.playerActivity,
      partnerActivity: this.partnerActivity,
      isHoldingHands: this.isHoldingHands,
      isSleeping: this.playerActivity === 'sleep_l',
      bedTalkLine: this.bedTalkLine,
      isSwimming: this.playerActivity === 'swim_l',
      isCooking: this.isCooking,
      dinnerServed: this.dinnerServed,
      activeDishId: this.activeDishId,
      isEating: this.isEating,
      eatReactionLine: this.eatReactionLine,
      wardrobeOpen: this.wardrobeOpen,
      activeCar: this.activeCarId,
      carSpeedKmh,
      worldMode: this.worldMode,
      activeVehicle: activeCityVeh
        ? {
            id: activeCityVeh.id,
            kind: activeCityVeh.kind,
            label: activeCityVeh.label,
            speedKmh: carSpeedKmh,
            withPartner: this.cityVehicleWithPartner && !this.partnerDroppedOff,
          }
        : null,
      partnerWithPlayer: !this.partnerDroppedOff,
      partnerPlaceLabel: '',
      playerWorldPos: { x: this.playerPos.x, z: this.playerPos.z, yaw: this.playerYaw },
      partnerWorldPos: { x: this.partnerPos.x, z: this.partnerPos.z },
      cityPlaces: this.cityWorld
        ? this.cityWorld.landmarks.map((l) => ({ id: l.id, label: l.label, x: l.x, z: l.z }))
        : [],
      distanceKm,
      activeCitySitLabel: activeCitySit ? activeCitySit.place : null,
      cityTalkLine: activeCitySit ? this.cityTalkLine : null,
      inMall,
      mallFloor: this.mallFloor,
      activeCityFoodPlace,
      activeCityDishId: this.activeCityDishId,
      cityFoodReaction: this.cityFoodReaction,
      buildMode: this.buildMode,
      selectedBlock: this.selectedBlock,
      placedBlockCount: this.placedBlocks.length,
      nearbyPrompt: this.nearbyPrompt,
      playerName: this.player.getAppearance().name,
      partnerName: this.partner.getAppearance().name,
      moodLabel: this.moodLabel,
      errorMessage: this.errorMessage,
    });
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);

    const dom = this.renderer.domElement;
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    dom.removeEventListener('pointerdown', this.handlePointerDown);
    dom.removeEventListener('pointermove', this.handlePointerMove);
    dom.removeEventListener('pointerup', this.handlePointerUp);
    dom.removeEventListener('pointercancel', this.handlePointerCancel);
    dom.removeEventListener('wheel', this.handleWheel);
    dom.removeEventListener('contextmenu', this.handleContextMenu);
    dom.removeEventListener('webglcontextlost', this.handleContextLost);
    dom.removeEventListener('webglcontextrestored', this.handleContextRestored);

    this.particlePool.forEach((p) => {
      this.scene.remove(p.sprite);
      p.sprite.material.dispose();
    });
    this.particlePool.length = 0;

    this.heartTex.dispose();
    this.sparkTex.dispose();
    this.noteTex.dispose();
    this.zzzTex.dispose();
    this.exclaimTex.dispose();
    this.angerTex.dispose();
    this.tearTex.dispose();
    this.scene.remove(this.buildReticle);
    this.buildReticleGeo.dispose();
    this.buildReticleMat.dispose();
    this.blockBoxGeo.dispose();
    Object.values(this.blockMaterials).forEach((m) => m.dispose());

    this.player.dispose();
    this.partner.dispose();
    this.house.dispose();
    this.world.dispose();
    this.cityWorld?.dispose();
    this.textures.dispose();
    this.audio.dispose();

    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
