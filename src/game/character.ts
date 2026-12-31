import * as THREE from 'three';
import { OutfitConfig } from './outfits';
import { ActivityType, EmoteType, PartnerAppearance } from './types';

function makeNameSprite(name: string, tintHex: string): THREE.Sprite {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, c.width, c.height);

  ctx.font = '600 28px "Plus Jakarta Sans", sans-serif';
  const metrics = ctx.measureText(name);
  const pw = Math.min(230, Math.max(88, metrics.width + 36));
  const x = (c.width - pw) / 2;

  ctx.fillStyle = 'rgba(18, 21, 27, 0.78)';
  ctx.beginPath();
  ctx.roundRect(x, 12, pw, 40, 20);
  ctx.fill();

  ctx.strokeStyle = tintHex;
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#f8f6f2';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(name, c.width / 2, 33);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;

  const mat = new THREE.SpriteMaterial({
    map: tex,
    transparent: true,
    depthWrite: false,
    sizeAttenuation: true,
  });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(1.1, 0.275, 1);
  sprite.position.set(0, 2.28, 0);
  return sprite;
}

export interface CharacterPoseParams {
  activity: ActivityType;
  emote: EmoteType;
  emoteTime: number;
  isPartner: boolean; // role B for mirrored asymmetric emotes (handshake, holdhands, slowdance, hug, kiss)
  speed: number;
  elapsed: number;
  isGrounded: boolean;
  isHoldingHands: boolean;
  isEating?: boolean;
  dt: number;
}

export class VoxelCharacter {
  public readonly root: THREE.Group;
  private readonly bodyPivot: THREE.Group;
  private readonly torsoGroup: THREE.Group;
  private readonly headPivot: THREE.Group;
  private readonly hairGroup: THREE.Group;
  private readonly armLShoulder: THREE.Group;
  private readonly armLElbow: THREE.Group;
  private readonly armRShoulder: THREE.Group;
  private readonly armRElbow: THREE.Group;
  private readonly legLHip: THREE.Group;
  private readonly legLKnee: THREE.Group;
  private readonly legRHip: THREE.Group;
  private readonly legRKnee: THREE.Group;
  private readonly eyeL: THREE.Mesh;
  private readonly eyeR: THREE.Mesh;
  private readonly lashL: THREE.Mesh;
  private readonly lashR: THREE.Mesh;
  private readonly browL: THREE.Mesh;
  private readonly browR: THREE.Mesh;
  private readonly blushL: THREE.Mesh;
  private readonly blushR: THREE.Mesh;
  private readonly mouth: THREE.Mesh;
  private readonly mouthMat: THREE.MeshStandardMaterial;
  private readonly shadowMesh: THREE.Mesh;
  private readonly micPropR: THREE.Group;
  private readonly micPropL: THREE.Group;
  private readonly ringBoxProp: THREE.Group;
  private readonly spoonProp: THREE.Group;
  private readonly torsoMesh: THREE.Mesh;
  private readonly collarMesh: THREE.Mesh;
  private readonly hemMesh: THREE.Mesh;
  private readonly stripeMesh: THREE.Mesh;
  private readonly shinL: THREE.Mesh;
  private readonly shinR: THREE.Mesh;
  private readonly cuffL: THREE.Mesh;
  private readonly cuffR: THREE.Mesh;
  private readonly upperArmL: THREE.Mesh;
  private readonly upperArmR: THREE.Mesh;
  private readonly outfitTorsoGroup: THREE.Group;
  private readonly outfitSkirtGroup: THREE.Group;
  private readonly outfitHeadGroup: THREE.Group;
  private readonly outfitWristGroup: THREE.Group;
  private outfitDynamicMats: THREE.Material[] = [];
  private currentOutfitKey = '';
  private isGirlLook = false;
  private nameSprite: THREE.Sprite;

  private skinMat: THREE.MeshStandardMaterial;
  private hairMat: THREE.MeshStandardMaterial;
  private shirtMat: THREE.MeshStandardMaterial;
  private accentMat: THREE.MeshStandardMaterial;
  private pantsMat: THREE.MeshStandardMaterial;
  private shoeMat: THREE.MeshStandardMaterial;
  private eyeMat: THREE.MeshStandardMaterial;
  private blushMat: THREE.MeshStandardMaterial;
  private propMats: THREE.Material[] = [];

  private blinkTimer = Math.random() * 3 + 1.5;
  private blinkAmount = 0;
  private walkPhase = 0;
  private currentAppearance: PartnerAppearance;
  private readonly accentRingColor: string;
  private contactShadowTex: THREE.Texture;

  constructor(appearance: PartnerAppearance, contactShadowTex: THREE.Texture, accentRingColor: string) {
    this.currentAppearance = { ...appearance };
    this.accentRingColor = accentRingColor;
    this.contactShadowTex = contactShadowTex;

    this.root = new THREE.Group();
    this.bodyPivot = new THREE.Group();
    this.root.add(this.bodyPivot);

    // Contact shadow right on floor
    this.shadowMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(0.95, 0.95),
      new THREE.MeshBasicMaterial({
        map: contactShadowTex,
        transparent: true,
        depthWrite: false,
        opacity: 0.48,
      })
    );
    this.shadowMesh.rotation.x = -Math.PI / 2;
    this.shadowMesh.position.y = 0.025;
    this.root.add(this.shadowMesh);

    // Shared PBR materials with subtle roughness variation
    this.skinMat = new THREE.MeshStandardMaterial({ color: appearance.skin, roughness: 0.72, metalness: 0.0 });
    this.hairMat = new THREE.MeshStandardMaterial({ color: appearance.hair, roughness: 0.85, metalness: 0.04 });
    this.shirtMat = new THREE.MeshStandardMaterial({ color: appearance.shirt, roughness: 0.9, metalness: 0.02 });
    this.accentMat = new THREE.MeshStandardMaterial({ color: appearance.shirtAccent, roughness: 0.88, metalness: 0.0 });
    this.pantsMat = new THREE.MeshStandardMaterial({ color: appearance.pants, roughness: 0.92, metalness: 0.0 });
    this.shoeMat = new THREE.MeshStandardMaterial({ color: appearance.shoes, roughness: 0.55, metalness: 0.08 });
    this.eyeMat = new THREE.MeshStandardMaterial({ color: appearance.eyes, roughness: 0.2, metalness: 0.05 });
    this.blushMat = new THREE.MeshStandardMaterial({
      color: '#eb7a8d',
      roughness: 0.8,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });

    // === LEGS (pelvis at y = 0.74) ===
    const makeLeg = (side: -1 | 1) => {
      const hip = new THREE.Group();
      hip.position.set(side * 0.135, 0.74, 0);

      const thigh = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.37, 0.25), this.pantsMat);
      thigh.position.y = -0.185;
      thigh.castShadow = true;
      thigh.receiveShadow = true;
      hip.add(thigh);

      const knee = new THREE.Group();
      knee.position.set(0, -0.37, 0);
      hip.add(knee);

      const shin = new THREE.Mesh(new THREE.BoxGeometry(0.23, 0.26, 0.24), this.pantsMat);
      shin.position.y = -0.13;
      shin.castShadow = true;
      shin.receiveShadow = true;
      knee.add(shin);

      const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.12, 0.31), this.shoeMat);
      shoe.position.set(0, -0.31, 0.03);
      shoe.castShadow = true;
      shoe.receiveShadow = true;
      knee.add(shoe);

      return { hip, knee, shin };
    };

    const legL = makeLeg(-1);
    const legR = makeLeg(1);
    this.legLHip = legL.hip;
    this.legLKnee = legL.knee;
    this.shinL = legL.shin;
    this.legRHip = legR.hip;
    this.legRKnee = legR.knee;
    this.shinR = legR.shin;
    this.bodyPivot.add(this.legLHip, this.legRHip);

    // Skirt / drape container (attached to bodyPivot below waist y=0.74)
    this.outfitSkirtGroup = new THREE.Group();
    this.outfitSkirtGroup.position.set(0, 0.74, 0);
    this.bodyPivot.add(this.outfitSkirtGroup);

    // === TORSO (waist pivot at y = 0.74) ===
    this.torsoGroup = new THREE.Group();
    this.torsoGroup.position.set(0, 0.74, 0);
    this.bodyPivot.add(this.torsoGroup);

    this.torsoMesh = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.66, 0.28), this.shirtMat);
    this.torsoMesh.position.y = 0.33;
    this.torsoMesh.castShadow = true;
    this.torsoMesh.receiveShadow = true;
    this.torsoGroup.add(this.torsoMesh);

    // Collar / hoodie accent detail
    this.collarMesh = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.1, 0.31), this.accentMat);
    this.collarMesh.position.set(0, 0.62, 0.01);
    this.collarMesh.castShadow = true;
    this.torsoGroup.add(this.collarMesh);

    // Hem trim
    this.hemMesh = new THREE.Mesh(new THREE.BoxGeometry(0.53, 0.08, 0.295), this.accentMat);
    this.hemMesh.position.set(0, 0.04, 0);
    this.torsoGroup.add(this.hemMesh);

    // Subtle chest emblem / pocket stripe
    this.stripeMesh = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.1, 0.025), this.accentMat);
    this.stripeMesh.position.set(-0.13, 0.44, 0.145);
    this.torsoGroup.add(this.stripeMesh);

    this.outfitTorsoGroup = new THREE.Group();
    this.torsoGroup.add(this.outfitTorsoGroup);

    // === ARMS (2-segment articulated: shoulder -> upper -> elbow -> forearm/hand) ===
    const makeArm = (side: -1 | 1) => {
      const shoulder = new THREE.Group();
      shoulder.position.set(side * 0.365, 0.59, 0);

      const upper = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.32, 0.22), this.shirtMat);
      upper.position.y = -0.14;
      upper.castShadow = true;
      upper.receiveShadow = true;
      shoulder.add(upper);

      const elbow = new THREE.Group();
      elbow.position.set(0, -0.30, 0);
      shoulder.add(elbow);

      const cuff = new THREE.Mesh(new THREE.BoxGeometry(0.215, 0.13, 0.225), this.accentMat);
      cuff.position.y = -0.065;
      cuff.castShadow = true;
      elbow.add(cuff);

      const hand = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 0.19), this.skinMat);
      hand.position.y = -0.21;
      hand.castShadow = true;
      hand.receiveShadow = true;
      elbow.add(hand);

      return { shoulder, elbow, upper, cuff };
    };

    const armL = makeArm(-1);
    const armR = makeArm(1);
    this.armLShoulder = armL.shoulder;
    this.armLElbow = armL.elbow;
    this.upperArmL = armL.upper;
    this.cuffL = armL.cuff;
    this.armRShoulder = armR.shoulder;
    this.armRElbow = armR.elbow;
    this.upperArmR = armR.upper;
    this.cuffR = armR.cuff;
    this.torsoGroup.add(this.armLShoulder, this.armRShoulder);

    this.outfitWristGroup = new THREE.Group();
    this.armLElbow.add(this.outfitWristGroup);

    // Pre-allocated lightweight emote props (hidden by default — zero draw calls when inactive)
    const micHandleMat = new THREE.MeshStandardMaterial({ color: '#242933', roughness: 0.45, metalness: 0.4 });
    const micHeadMat = new THREE.MeshStandardMaterial({
      color: '#cfd6e0',
      emissive: '#ffd580',
      emissiveIntensity: 0.25,
      roughness: 0.25,
      metalness: 0.75,
    });
    const buildMic = () => {
      const g = new THREE.Group();
      const handle = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.2, 0.055), micHandleMat);
      handle.position.y = -0.02;
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 0.09), micHeadMat);
      head.position.y = 0.1;
      g.add(handle, head);
      g.position.set(0, -0.26, 0.12);
      g.rotation.x = Math.PI * 0.35;
      g.visible = false;
      return g;
    };
    this.micPropR = buildMic();
    this.micPropL = buildMic();
    this.armRElbow.add(this.micPropR);
    this.armLElbow.add(this.micPropL);

    const boxMat = new THREE.MeshStandardMaterial({ color: '#7a1f36', roughness: 0.8 });
    const diamondMat = new THREE.MeshStandardMaterial({
      color: '#f2fbff',
      emissive: '#b8e8ff',
      emissiveIntensity: 1.5,
      roughness: 0.1,
      metalness: 0.9,
    });
    this.ringBoxProp = new THREE.Group();
    const rBase = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 0.14), boxMat);
    const rLid = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.09, 0.03), boxMat);
    rLid.position.set(0, 0.08, -0.06);
    const gem = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.06), diamondMat);
    gem.position.set(0, 0.07, 0);
    gem.rotation.set(0.4, 0.78, 0.4);
    this.ringBoxProp.add(rBase, rLid, gem);
    this.ringBoxProp.position.set(-0.08, -0.28, 0.1);
    this.ringBoxProp.visible = false;
    this.armRElbow.add(this.ringBoxProp);

    const woodSpoonMat = new THREE.MeshStandardMaterial({ color: '#c4925e', roughness: 0.78 });
    this.spoonProp = new THREE.Group();
    const sHandle = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.36, 0.03), woodSpoonMat);
    sHandle.position.y = 0.02;
    const sHead = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.12, 0.04), woodSpoonMat);
    sHead.position.y = 0.2;
    this.spoonProp.add(sHandle, sHead);
    this.spoonProp.position.set(0, -0.28, 0.12);
    this.spoonProp.rotation.x = Math.PI * 0.42;
    this.spoonProp.visible = false;
    this.armRElbow.add(this.spoonProp);

    this.propMats.push(micHandleMat, micHeadMat, boxMat, diamondMat, woodSpoonMat);

    // === HEAD ===
    this.headPivot = new THREE.Group();
    this.headPivot.position.set(0, 0.68, 0);
    this.torsoGroup.add(this.headPivot);

    const headMesh = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.52, 0.52), this.skinMat);
    headMesh.position.y = 0.26;
    headMesh.castShadow = true;
    headMesh.receiveShadow = true;
    this.headPivot.add(headMesh);

    // Ears
    const earGeo = new THREE.BoxGeometry(0.06, 0.13, 0.1);
    const earL = new THREE.Mesh(earGeo, this.skinMat);
    earL.position.set(-0.27, 0.24, -0.02);
    const earR = new THREE.Mesh(earGeo, this.skinMat);
    earR.position.set(0.27, 0.24, -0.02);
    this.headPivot.add(earL, earR);

    // Eyes (+ sclera + sparkling catchlights)
    const scleraMat = new THREE.MeshStandardMaterial({ color: '#faf8f4', roughness: 0.35 });
    const sparkMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.1, emissive: '#ffffff', emissiveIntensity: 0.45 });
    const lashMat = new THREE.MeshStandardMaterial({ color: '#1b1414', roughness: 0.55 });
    const eyeGeo = new THREE.BoxGeometry(0.078, 0.094, 0.02);
    const scleraGeo = new THREE.BoxGeometry(0.118, 0.098, 0.015);
    const scL = new THREE.Mesh(scleraGeo, scleraMat);
    scL.position.set(-0.115, 0.255, 0.26);
    const scR = new THREE.Mesh(scleraGeo, scleraMat);
    scR.position.set(0.115, 0.255, 0.26);
    this.headPivot.add(scL, scR);

    this.eyeL = new THREE.Mesh(eyeGeo, this.eyeMat);
    this.eyeL.position.set(-0.115, 0.255, 0.266);
    this.eyeR = new THREE.Mesh(eyeGeo, this.eyeMat);
    this.eyeR.position.set(0.115, 0.255, 0.266);
    const catchGeo = new THREE.BoxGeometry(0.024, 0.026, 0.012);
    const catchL = new THREE.Mesh(catchGeo, sparkMat);
    catchL.position.set(-0.018, 0.022, 0.01);
    const catchR = new THREE.Mesh(catchGeo, sparkMat);
    catchR.position.set(-0.018, 0.022, 0.01);
    this.eyeL.add(catchL);
    this.eyeR.add(catchR);
    this.headPivot.add(this.eyeL, this.eyeR);

    // Delicate winged eyelashes (shown cleanly on girl look)
    const lashGeo = new THREE.BoxGeometry(0.128, 0.02, 0.02);
    this.lashL = new THREE.Mesh(lashGeo, lashMat);
    this.lashL.position.set(-0.122, 0.308, 0.269);
    this.lashL.rotation.z = 0.08;
    this.lashR = new THREE.Mesh(lashGeo, lashMat);
    this.lashR.position.set(0.122, 0.308, 0.269);
    this.lashR.rotation.z = -0.08;
    this.headPivot.add(this.lashL, this.lashR);

    // Expressive eyebrows
    const browGeo = new THREE.BoxGeometry(0.115, 0.026, 0.02);
    this.browL = new THREE.Mesh(browGeo, this.hairMat);
    this.browL.position.set(-0.115, 0.345, 0.268);
    this.browR = new THREE.Mesh(browGeo, this.hairMat);
    this.browR.position.set(0.115, 0.345, 0.268);
    this.headPivot.add(this.browL, this.browR);

    // Rosy blush cheeks
    const blushGeo = new THREE.BoxGeometry(0.095, 0.045, 0.015);
    this.blushL = new THREE.Mesh(blushGeo, this.blushMat);
    this.blushL.position.set(-0.175, 0.175, 0.264);
    this.blushR = new THREE.Mesh(blushGeo, this.blushMat);
    this.blushR.position.set(0.175, 0.175, 0.264);
    this.headPivot.add(this.blushL, this.blushR);

    // Mouth (switches to softer rosy tint on girl look)
    this.isGirlLook = appearance.outfit?.gender === 'girl';
    this.mouthMat = new THREE.MeshStandardMaterial({
      color: this.isGirlLook ? '#cf697c' : '#a8635a',
      roughness: this.isGirlLook ? 0.42 : 0.7,
    });
    this.mouth = new THREE.Mesh(new THREE.BoxGeometry(0.105, 0.032, 0.016), this.mouthMat);
    this.mouth.position.set(0, 0.135, 0.264);
    this.headPivot.add(this.mouth);
    this.propMats.push(scleraMat, sparkMat, lashMat, this.mouthMat);
    this.lashL.visible = this.isGirlLook;
    this.lashR.visible = this.isGirlLook;
    if (this.isGirlLook) {
      this.browL.scale.y = 0.72;
      this.browR.scale.y = 0.72;
    }

    // Hair Group
    this.hairGroup = new THREE.Group();
    this.headPivot.add(this.hairGroup);
    this.rebuildHair(appearance.hairStyle);

    // Head accessories group (glasses, earrings, bindi)
    this.outfitHeadGroup = new THREE.Group();
    this.headPivot.add(this.outfitHeadGroup);

    // Apply initial advanced 3D layered outfit
    if (appearance.outfit) {
      this.rebuildOutfit(appearance.outfit);
    }

    // Name sprite
    this.nameSprite = makeNameSprite(appearance.name, accentRingColor);
    this.root.add(this.nameSprite);
  }

  private rebuildHair(style: PartnerAppearance['hairStyle']): void {
    while (this.hairGroup.children.length > 0) {
      const child = this.hairGroup.children[0];
      this.hairGroup.remove(child);
      if (child instanceof THREE.Mesh) {
        child.geometry.dispose();
        if (child.material !== this.hairMat && child.material instanceof THREE.Material) {
          child.material.dispose();
        }
      }
    }

    const addHair = (
      w: number,
      h: number,
      d: number,
      x: number,
      y: number,
      z: number,
      rx = 0,
      ry = 0,
      rz = 0,
      mat: THREE.Material = this.hairMat
    ) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      m.position.set(x, y, z);
      m.rotation.set(rx, ry, rz);
      m.castShadow = true;
      m.receiveShadow = true;
      this.hairGroup.add(m);
    };

    const ribbonMat = () =>
      new THREE.MeshStandardMaterial({ color: '#f29eb3', roughness: 0.52, metalness: 0.08 });
    const pearlMat = () =>
      new THREE.MeshStandardMaterial({ color: '#fff5ee', roughness: 0.25, metalness: 0.25 });

    // Crown cap
    addHair(0.56, 0.14, 0.56, 0, 0.5, 0);
    // Back upper hair
    addHair(0.56, 0.34, 0.12, 0, 0.31, -0.25);

    if (style === 'short') {
      addHair(0.56, 0.08, 0.12, 0, 0.41, 0.25);
      addHair(0.08, 0.24, 0.32, -0.26, 0.36, -0.06);
      addHair(0.08, 0.24, 0.32, 0.26, 0.36, -0.06);
    } else if (style === 'swept') {
      addHair(0.36, 0.12, 0.14, -0.08, 0.42, 0.25);
      addHair(0.24, 0.08, 0.14, 0.15, 0.44, 0.25);
      addHair(0.18, 0.1, 0.26, -0.1, 0.58, 0.06);
      addHair(0.09, 0.28, 0.44, -0.265, 0.34, -0.04);
      addHair(0.09, 0.28, 0.44, 0.265, 0.34, -0.04);
    } else if (style === 'bob') {
      // Soft modern Korean bob with airy side-swept bangs
      addHair(0.26, 0.11, 0.12, -0.15, 0.42, 0.255, 0, 0, 0.1);
      addHair(0.26, 0.11, 0.12, 0.15, 0.42, 0.255, 0, 0, -0.1);
      addHair(0.1, 0.5, 0.46, -0.265, 0.21, -0.01);
      addHair(0.1, 0.5, 0.46, 0.265, 0.21, -0.01);
      addHair(0.56, 0.26, 0.14, 0, 0.06, -0.245);
    } else if (style === 'bun') {
      addHair(0.26, 0.09, 0.12, -0.14, 0.43, 0.255, 0, 0, 0.12);
      addHair(0.26, 0.09, 0.12, 0.14, 0.43, 0.255, 0, 0, -0.12);
      addHair(0.09, 0.28, 0.4, -0.26, 0.33, -0.05);
      addHair(0.09, 0.28, 0.4, 0.26, 0.33, -0.05);
      addHair(0.26, 0.24, 0.22, 0, 0.48, -0.34);
      addHair(0.12, 0.06, 0.08, 0, 0.58, -0.27, 0, 0, 0, ribbonMat());
    } else if (style === 'long') {
      // Pretty straight flowing long hair cascading well past shoulders + pearl pin
      addHair(0.28, 0.12, 0.12, -0.16, 0.43, 0.255, 0, 0, 0.14);
      addHair(0.28, 0.12, 0.12, 0.16, 0.43, 0.255, 0, 0, -0.14);
      // Soft face-framing front strands
      addHair(0.085, 0.44, 0.1, -0.255, 0.16, 0.22, 0, 0, -0.04);
      addHair(0.085, 0.44, 0.1, 0.255, 0.16, 0.22, 0, 0, 0.04);
      // Side drapes past ears & shoulders
      addHair(0.1, 0.62, 0.34, -0.275, 0.14, -0.02);
      addHair(0.1, 0.62, 0.34, 0.275, 0.14, -0.02);
      // Long lush back waterfall reaching mid-back
      addHair(0.58, 0.52, 0.16, 0, -0.05, -0.265);
      addHair(0.52, 0.36, 0.14, 0, -0.34, -0.285);
      // Tiny dainty shoulder-forward ends
      addHair(0.11, 0.26, 0.14, -0.24, -0.18, 0.11);
      addHair(0.11, 0.26, 0.14, 0.24, -0.18, 0.11);
      // Pearl hair clip accent on right temple
      addHair(0.09, 0.036, 0.036, 0.22, 0.42, 0.295, 0, 0, -0.14, pearlMat());
    } else if (style === 'wavy') {
      // Soft voluminous wavy long hair with gentle layered cascades
      addHair(0.28, 0.12, 0.12, -0.15, 0.43, 0.258, 0, 0, 0.15);
      addHair(0.28, 0.12, 0.12, 0.15, 0.43, 0.258, 0, 0, -0.15);
      // Cheek-framing wavy tendrils
      addHair(0.09, 0.28, 0.1, -0.265, 0.24, 0.21, 0, 0, 0.08);
      addHair(0.09, 0.28, 0.1, 0.265, 0.24, 0.21, 0, 0, -0.08);
      addHair(0.1, 0.28, 0.12, -0.285, 0.01, 0.17, 0, 0, -0.1);
      addHair(0.1, 0.28, 0.12, 0.285, 0.01, 0.17, 0, 0, 0.1);
      // Layered side waves
      addHair(0.12, 0.56, 0.36, -0.29, 0.16, -0.04, 0, 0, 0.05);
      addHair(0.12, 0.56, 0.36, 0.29, 0.16, -0.04, 0, 0, -0.05);
      // Volumetric stepped wavy back curtain
      addHair(0.62, 0.32, 0.17, 0, 0.04, -0.265, 0.06, 0, 0);
      addHair(0.66, 0.28, 0.18, 0, -0.18, -0.29, -0.06, 0, 0);
      addHair(0.56, 0.28, 0.16, 0, -0.38, -0.275, 0.08, 0, 0);
    } else if (style === 'ponytail') {
      // Chic high sleek ponytail with pink silk scrunchie & soft front wisps
      addHair(0.27, 0.1, 0.12, -0.14, 0.43, 0.25, 0, 0, 0.12);
      addHair(0.27, 0.1, 0.12, 0.14, 0.43, 0.25, 0, 0, -0.12);
      addHair(0.075, 0.34, 0.08, -0.255, 0.21, 0.22);
      addHair(0.075, 0.34, 0.08, 0.255, 0.21, 0.22);
      addHair(0.09, 0.28, 0.42, -0.265, 0.33, -0.04);
      addHair(0.09, 0.28, 0.42, 0.265, 0.33, -0.04);
      // Silk hair ribbon tie
      addHair(0.16, 0.11, 0.12, 0, 0.44, -0.31, 0, 0, 0, ribbonMat());
      // Long swinging ponytail cascade
      addHair(0.22, 0.34, 0.18, 0, 0.33, -0.4, 0.22, 0, 0);
      addHair(0.24, 0.44, 0.17, 0, -0.02, -0.45, 0.1, 0, 0);
      addHair(0.18, 0.22, 0.14, 0, -0.28, -0.46, 0.05, 0, 0);
    } else if (style === 'halfup') {
      // Princess half-up long locks with cute bow clip at back
      addHair(0.28, 0.11, 0.12, -0.15, 0.43, 0.255, 0, 0, 0.12);
      addHair(0.28, 0.11, 0.12, 0.15, 0.43, 0.255, 0, 0, -0.12);
      addHair(0.085, 0.42, 0.1, -0.255, 0.17, 0.22);
      addHair(0.085, 0.42, 0.1, 0.255, 0.17, 0.22);
      addHair(0.1, 0.54, 0.32, -0.275, 0.16, -0.03);
      addHair(0.1, 0.54, 0.32, 0.275, 0.16, -0.03);
      addHair(0.58, 0.52, 0.15, 0, -0.05, -0.265);
      addHair(0.52, 0.34, 0.14, 0, -0.34, -0.285);
      // Gathered half-up bow clip in back
      const bow = ribbonMat();
      addHair(0.24, 0.09, 0.08, 0, 0.35, -0.32, 0, 0, 0, bow);
      addHair(0.08, 0.18, 0.04, -0.05, 0.24, -0.32, 0, 0, 0.18, bow);
      addHair(0.08, 0.18, 0.04, 0.05, 0.24, -0.32, 0, 0, -0.18, bow);
    }
  }

  private clearGroup(g: THREE.Group): void {
    while (g.children.length > 0) {
      const child = g.children[0];
      g.remove(child);
      if (child instanceof THREE.Mesh) {
        child.geometry.dispose();
      } else if (child instanceof THREE.Group) {
        this.clearGroup(child);
      }
    }
  }

  private rebuildOutfit(outfit: OutfitConfig): void {
    this.clearGroup(this.outfitTorsoGroup);
    this.clearGroup(this.outfitSkirtGroup);
    this.clearGroup(this.outfitHeadGroup);
    this.outfitDynamicMats.forEach((m) => m.dispose());
    this.outfitDynamicMats = [];

    const trackMat = (m: THREE.MeshStandardMaterial) => {
      this.outfitDynamicMats.push(m);
      return m;
    };
    const addPart = (
      parent: THREE.Object3D,
      geo: THREE.BufferGeometry,
      mat: THREE.Material,
      x: number,
      y: number,
      z: number,
      rx = 0,
      ry = 0,
      rz = 0
    ) => {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, z);
      m.rotation.set(rx, ry, rz);
      m.castShadow = true;
      m.receiveShadow = true;
      parent.add(m);
      return m;
    };

    const topMat = this.shirtMat;
    const accMat = this.accentMat;
    const botMat = this.pantsMat;
    const metalGold = trackMat(new THREE.MeshStandardMaterial({ color: '#e5be62', roughness: 0.22, metalness: 0.88 }));
    const darkMetal = trackMat(new THREE.MeshStandardMaterial({ color: '#1b1f27', roughness: 0.28, metalness: 0.65 }));
    const beltLeather = trackMat(new THREE.MeshStandardMaterial({ color: '#2b1e16', roughness: 0.55, metalness: 0.1 }));
    const lensMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#111824', roughness: 0.08, metalness: 0.85, transparent: true, opacity: 0.82 })
    );
    const whiteShirtMat = trackMat(new THREE.MeshStandardMaterial({ color: '#f5f3ee', roughness: 0.82 }));
    const dupMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: outfit.dupattaColor ?? outfit.accentColor,
        roughness: 0.72,
        metalness: 0.08,
        side: THREE.DoubleSide,
      })
    );
    const zariMat = trackMat(
      new THREE.MeshStandardMaterial({ color: outfit.accentColor, roughness: 0.34, metalness: 0.55 })
    );

    // Sync base material colors from outfit config
    this.shirtMat.color.set(outfit.topColor);
    this.accentMat.color.set(outfit.accentColor);
    this.pantsMat.color.set(outfit.bottomColor);
    this.shoeMat.color.set(outfit.shoeColor);

    // Default torso & sleeve states
    const isCropped =
      outfit.topStyle === 'crop_top' ||
      outfit.topStyle === 'saree_blouse' ||
      outfit.topStyle === 'lehenga_choli';
    const isSleeveless = outfit.topStyle === 'sundress_top';
    const isShortSleeve =
      isCropped ||
      outfit.topStyle === 'casual_tee' ||
      outfit.topStyle === 'polo' ||
      outfit.topStyle === 'sundress_top';

    this.collarMesh.visible = outfit.topStyle === 'casual_tee' || outfit.topStyle === 'hoodie' || outfit.topStyle === 'polo';
    this.hemMesh.visible = !isCropped && outfit.topStyle !== 'blazer_suit' && outfit.topStyle !== 'kurta';
    this.stripeMesh.visible = outfit.topStyle === 'casual_tee' || outfit.topStyle === 'polo';

    // Short / bare arm sleeves for crop tops, blouses, tees, sundresses
    this.upperArmL.material = isSleeveless ? this.skinMat : topMat;
    this.upperArmR.material = isSleeveless ? this.skinMat : topMat;
    this.cuffL.material = isShortSleeve ? this.skinMat : accMat;
    this.cuffR.material = isShortSleeve ? this.skinMat : accMat;

    // Lower leg skin visibility for shorts & pleated mini skirt
    const bareShins = outfit.bottomStyle === 'shorts' || outfit.bottomStyle === 'mini_skirt';
    this.shinL.material = bareShins ? this.skinMat : botMat;
    this.shinR.material = bareShins ? this.skinMat : botMat;

    // === TORSO SILHOUETTE ===
    if (isCropped) {
      // Exposed real skin midriff band at waist (y = 0 .. 0.24) + cropped top/choli blouse above!
      this.torsoMesh.scale.set(0.96, 0.62, 0.94);
      this.torsoMesh.position.y = 0.455;
      addPart(this.outfitTorsoGroup, new THREE.BoxGeometry(0.47, 0.25, 0.245), this.skinMat, 0, 0.125, 0);
      // Fitted embroidered hem band on crop top / choli blouse
      addPart(this.outfitTorsoGroup, new THREE.BoxGeometry(0.51, 0.055, 0.275), zariMat, 0, 0.255, 0);
      // Cute neckline trim
      addPart(this.outfitTorsoGroup, new THREE.BoxGeometry(0.3, 0.05, 0.285), zariMat, 0, 0.61, 0.01);
    } else {
      this.torsoMesh.scale.set(1, 1, 1);
      this.torsoMesh.position.y = 0.33;
    }

    // Update feminine face polish cleanly when switching outfits
    this.isGirlLook = outfit.gender === 'girl';
    this.lashL.visible = this.isGirlLook;
    this.lashR.visible = this.isGirlLook;
    this.browL.scale.y = this.isGirlLook ? 0.72 : 1;
    this.browR.scale.y = this.isGirlLook ? 0.72 : 1;
    this.mouthMat.color.set(this.isGirlLook ? '#cf697c' : '#a8635a');
    this.mouthMat.roughness = this.isGirlLook ? 0.42 : 0.7;

    // Boy's crisp dress shirt & girl's aesthetic tucked shirt
    if (outfit.topStyle === 'dress_shirt' || outfit.topStyle === 'tucked_shirt') {
      const isTucked = outfit.topStyle === 'tucked_shirt';
      addPart(this.outfitTorsoGroup, new THREE.BoxGeometry(0.44, 0.085, 0.305), topMat, 0, 0.62, 0.01);
      // Folded left & right collar lapels
      addPart(this.outfitTorsoGroup, new THREE.BoxGeometry(0.14, 0.1, 0.045), accMat, -0.1, 0.59, 0.155, 0.1, 0, -0.38);
      addPart(this.outfitTorsoGroup, new THREE.BoxGeometry(0.14, 0.1, 0.045), accMat, 0.1, 0.59, 0.155, 0.1, 0, 0.38);
      // Center button placket & tiny buttons
      addPart(this.outfitTorsoGroup, new THREE.BoxGeometry(0.058, 0.56, 0.02), accMat, 0, 0.3, 0.146);
      for (let i = 0; i < 4; i++) {
        addPart(
          this.outfitTorsoGroup,
          new THREE.BoxGeometry(0.026, 0.026, 0.026),
          isTucked ? metalGold : darkMetal,
          0,
          0.48 - i * 0.12,
          0.158
        );
      }
      if (!isTucked) {
        addPart(this.outfitTorsoGroup, new THREE.BoxGeometry(0.12, 0.1, 0.022), accMat, -0.15, 0.42, 0.148);
      } else {
        // Tailored waist tuck fold for aesthetic Korean tucked-shirt silhouette
        addPart(this.outfitTorsoGroup, new THREE.BoxGeometry(0.51, 0.055, 0.285), botMat, 0, 0.01, 0);
      }
    }

    // Trendy aesthetic oversized open shirt layered over white inner tee
    if (outfit.topStyle === 'oversized_shirt') {
      addPart(this.outfitTorsoGroup, new THREE.BoxGeometry(0.24, 0.62, 0.036), whiteShirtMat, 0, 0.31, 0.136);
      addPart(this.outfitTorsoGroup, new THREE.BoxGeometry(0.17, 0.72, 0.048), topMat, -0.175, 0.26, 0.144);
      addPart(this.outfitTorsoGroup, new THREE.BoxGeometry(0.17, 0.72, 0.048), topMat, 0.175, 0.26, 0.144);
      // Dropped relaxed back hem
      addPart(this.outfitTorsoGroup, new THREE.BoxGeometry(0.54, 0.2, 0.05), topMat, 0, -0.04, -0.135);
      // Open lapels
      addPart(this.outfitTorsoGroup, new THREE.BoxGeometry(0.13, 0.11, 0.042), topMat, -0.13, 0.6, 0.16, 0.12, 0, -0.32);
      addPart(this.outfitTorsoGroup, new THREE.BoxGeometry(0.13, 0.11, 0.042), topMat, 0.13, 0.6, 0.16, 0.12, 0, 0.32);
      // Cute pocket detail
      addPart(this.outfitTorsoGroup, new THREE.BoxGeometry(0.11, 0.1, 0.022), accMat, 0.165, 0.42, 0.164);
    }

    // Tailored waist accent for wide-leg & cargo pants
    if (outfit.bottomStyle === 'wide_pants') {
      addPart(this.outfitTorsoGroup, new THREE.BoxGeometry(0.53, 0.08, 0.295), botMat, 0, -0.015, 0);
      addPart(this.outfitTorsoGroup, new THREE.BoxGeometry(0.04, 0.1, 0.025), accMat, -0.13, -0.02, 0.15);
      addPart(this.outfitTorsoGroup, new THREE.BoxGeometry(0.04, 0.1, 0.025), accMat, 0.13, -0.02, 0.15);
    } else if (outfit.bottomStyle === 'cargo_pants') {
      addPart(this.outfitTorsoGroup, new THREE.BoxGeometry(0.53, 0.085, 0.3), botMat, 0, -0.01, 0);
      addPart(this.outfitTorsoGroup, new THREE.BoxGeometry(0.55, 0.055, 0.31), beltLeather, 0, 0.02, 0);
      addPart(this.outfitTorsoGroup, new THREE.BoxGeometry(0.09, 0.075, 0.03), metalGold, 0, 0.02, 0.16);
    }

    // Boy's & girl's luxury blazer suit / tuxedo
    if (outfit.topStyle === 'blazer_suit') {
      // Crisp white inner dress shirt V
      addPart(this.outfitTorsoGroup, new THREE.BoxGeometry(0.19, 0.46, 0.04), whiteShirtMat, 0, 0.42, 0.135);
      // Structured left & right suit jacket lapels
      addPart(this.outfitTorsoGroup, new THREE.BoxGeometry(0.15, 0.52, 0.055), topMat, -0.15, 0.36, 0.142, 0, 0, -0.12);
      addPart(this.outfitTorsoGroup, new THREE.BoxGeometry(0.15, 0.52, 0.055), topMat, 0.15, 0.36, 0.142, 0, 0, 0.12);
      // Gold/silk pocket square
      addPart(this.outfitTorsoGroup, new THREE.BoxGeometry(0.09, 0.055, 0.026), accMat, 0.17, 0.46, 0.16);
      // Blazer bottom flared hem below waist
      addPart(this.outfitTorsoGroup, new THREE.BoxGeometry(0.55, 0.18, 0.305), topMat, 0, -0.05, 0);
      // Double cuff buttons
      addPart(this.outfitTorsoGroup, new THREE.BoxGeometry(0.035, 0.035, 0.03), metalGold, 0, 0.16, 0.155);
    }

    // Necktie (for tuxedo or dress shirt!)
    if (outfit.hasTie) {
      addPart(this.outfitTorsoGroup, new THREE.BoxGeometry(0.085, 0.07, 0.04), accMat, 0, 0.56, 0.162);
      addPart(this.outfitTorsoGroup, new THREE.BoxGeometry(0.068, 0.38, 0.03), accMat, 0, 0.35, 0.162);
    }

    // Leather biker jacket
    if (outfit.topStyle === 'leather_jacket') {
      addPart(this.outfitTorsoGroup, new THREE.BoxGeometry(0.18, 0.58, 0.032), whiteShirtMat, 0, 0.32, 0.136);
      addPart(this.outfitTorsoGroup, new THREE.BoxGeometry(0.17, 0.58, 0.05), topMat, -0.17, 0.32, 0.142);
      addPart(this.outfitTorsoGroup, new THREE.BoxGeometry(0.17, 0.58, 0.05), topMat, 0.17, 0.32, 0.142);
      // Metallic silver zipper strip
      addPart(this.outfitTorsoGroup, new THREE.BoxGeometry(0.025, 0.52, 0.025), accMat, 0.085, 0.3, 0.164);
      // Asymmetric collar lapel
      addPart(this.outfitTorsoGroup, new THREE.BoxGeometry(0.18, 0.1, 0.04), topMat, -0.14, 0.59, 0.162, 0.12, 0, -0.25);
    }

    // Cozy hoodie crest & front pocket
    if (outfit.topStyle === 'hoodie') {
      addPart(this.outfitTorsoGroup, new THREE.BoxGeometry(0.46, 0.18, 0.18), topMat, 0, 0.62, -0.15);
      addPart(this.outfitTorsoGroup, new THREE.BoxGeometry(0.32, 0.17, 0.04), accMat, 0, 0.18, 0.148);
      addPart(this.outfitTorsoGroup, new THREE.BoxGeometry(0.025, 0.22, 0.025), accMat, -0.08, 0.5, 0.155);
      addPart(this.outfitTorsoGroup, new THREE.BoxGeometry(0.025, 0.22, 0.025), accMat, 0.08, 0.5, 0.155);
    }

    // Boy's royal longline Kurta
    if (outfit.topStyle === 'kurta') {
      addPart(this.outfitTorsoGroup, new THREE.BoxGeometry(0.34, 0.11, 0.3), zariMat, 0, 0.63, 0.01);
      addPart(this.outfitTorsoGroup, new THREE.BoxGeometry(0.075, 0.32, 0.03), zariMat, 0, 0.44, 0.15);
      // Flowing kurta lower skirt reaching upper thighs
      addPart(this.outfitTorsoGroup, new THREE.BoxGeometry(0.56, 0.44, 0.31), topMat, 0, -0.19, 0);
      addPart(this.outfitTorsoGroup, new THREE.BoxGeometry(0.57, 0.06, 0.32), zariMat, 0, -0.39, 0);
    }

    // Girl's Anarkali Kurti flared tunic
    if (outfit.topStyle === 'kurti') {
      addPart(this.outfitTorsoGroup, new THREE.BoxGeometry(0.28, 0.14, 0.04), zariMat, 0, 0.52, 0.146);
      const flare = addPart(
        this.outfitTorsoGroup,
        new THREE.CylinderGeometry(0.26, 0.38, 0.46, 10),
        topMat,
        0,
        -0.18,
        0
      );
      flare.scale.set(1.06, 1, 0.72);
      const fTrim = addPart(
        this.outfitTorsoGroup,
        new THREE.CylinderGeometry(0.38, 0.395, 0.06, 10),
        zariMat,
        0,
        -0.4,
        0
      );
      fTrim.scale.set(1.06, 1, 0.72);
    }

    // Evening gown sculpted bodice & cinched waist belt
    if (outfit.topStyle === 'gown_bodice' || outfit.topStyle === 'sundress_top') {
      addPart(this.outfitTorsoGroup, new THREE.BoxGeometry(0.53, 0.07, 0.295), zariMat, 0, 0.05, 0);
      addPart(this.outfitTorsoGroup, new THREE.BoxGeometry(0.3, 0.06, 0.29), accMat, 0, 0.62, 0.005);
    }

    // Belt with brass buckle (dress pants / chinos / high-waist pants)
    if (outfit.hasBelt) {
      addPart(this.outfitTorsoGroup, new THREE.BoxGeometry(0.54, 0.075, 0.3), beltLeather, 0, 0.02, 0);
      addPart(this.outfitTorsoGroup, new THREE.BoxGeometry(0.11, 0.09, 0.03), metalGold, 0, 0.02, 0.155);
    }

    // === 3D SLEEK MODERN SAREE PALLU DRAPE / DUPATTA ===
    if (outfit.hasDupatta && outfit.topStyle === 'saree_blouse') {
      // Sleek youthful pre-pleated chiffon diagonal pallu over left shoulder
      addPart(this.outfitTorsoGroup, new THREE.BoxGeometry(0.19, 0.66, 0.036), dupMat, -0.03, 0.31, 0.156, 0, 0, 0.44);
      addPart(this.outfitTorsoGroup, new THREE.BoxGeometry(0.032, 0.66, 0.042), zariMat, 0.055, 0.31, 0.162, 0, 0, 0.44);
      // Light shoulder fold
      addPart(this.outfitTorsoGroup, new THREE.BoxGeometry(0.18, 0.048, 0.32), dupMat, -0.17, 0.665, 0.0);
      // Flowing slim back chiffon pallu panel
      addPart(this.outfitTorsoGroup, new THREE.BoxGeometry(0.22, 0.88, 0.036), dupMat, -0.16, 0.2, -0.17, 0.08, 0, 0.07);
      addPart(this.outfitTorsoGroup, new THREE.BoxGeometry(0.225, 0.06, 0.042), zariMat, -0.16, -0.21, -0.195, 0.08, 0, 0.07);
    } else if (outfit.hasDupatta && outfit.topStyle === 'lehenga_choli') {
      // Light sheer dupatta gracefully draped around shoulders & waist
      addPart(this.outfitTorsoGroup, new THREE.BoxGeometry(0.17, 0.5, 0.034), dupMat, -0.18, 0.35, 0.152, 0, 0, 0.24);
      addPart(this.outfitTorsoGroup, new THREE.BoxGeometry(0.54, 0.055, 0.036), dupMat, 0, 0.07, 0.158);
      addPart(this.outfitTorsoGroup, new THREE.BoxGeometry(0.2, 0.62, 0.034), dupMat, -0.21, 0.26, -0.17, 0.08, 0, 0);
    }

    // === 3D SKIRTS & SAREE LOWER DRAPE (attached to outfitSkirtGroup at waist y = 0.74) ===
    if (outfit.bottomStyle === 'saree_drape') {
      // Sweeping fitted silk saree wrap with front pleat panel + gold zari border hem
      const wrap = addPart(
        this.outfitSkirtGroup,
        new THREE.CylinderGeometry(0.265, 0.32, 0.68, 12),
        botMat,
        0,
        -0.34,
        0
      );
      wrap.scale.set(1.06, 1, 0.68);
      // Front center pleated drape detail
      addPart(this.outfitSkirtGroup, new THREE.BoxGeometry(0.18, 0.68, 0.05), dupMat, 0.02, -0.34, 0.18);
      // Thick gleaming gold zari bottom border
      const zariHem = addPart(
        this.outfitSkirtGroup,
        new THREE.CylinderGeometry(0.312, 0.328, 0.09, 12),
        zariMat,
        0,
        -0.63,
        0
      );
      zariHem.scale.set(1.06, 1, 0.68);
      // Subtle waistband shimmer
      addPart(this.outfitSkirtGroup, new THREE.BoxGeometry(0.52, 0.05, 0.29), zariMat, 0, 0.0, 0);
    } else if (outfit.bottomStyle === 'lehenga_skirt') {
      // Lush royal flared A-line lehenga skirt with dual gold zari mirror borders!
      const sk = addPart(
        this.outfitSkirtGroup,
        new THREE.CylinderGeometry(0.26, 0.5, 0.68, 14),
        botMat,
        0,
        -0.34,
        0
      );
      sk.scale.set(1.04, 1, 0.85);
      const b1 = addPart(
        this.outfitSkirtGroup,
        new THREE.CylinderGeometry(0.45, 0.505, 0.1, 14),
        zariMat,
        0,
        -0.62,
        0
      );
      b1.scale.set(1.04, 1, 0.85);
      const b2 = addPart(
        this.outfitSkirtGroup,
        new THREE.CylinderGeometry(0.35, 0.375, 0.045, 14),
        zariMat,
        0,
        -0.32,
        0
      );
      b2.scale.set(1.04, 1, 0.85);
      addPart(this.outfitSkirtGroup, new THREE.BoxGeometry(0.52, 0.06, 0.295), zariMat, 0, 0.0, 0);
    } else if (outfit.bottomStyle === 'gown_skirt') {
      const sk = addPart(
        this.outfitSkirtGroup,
        new THREE.CylinderGeometry(0.255, 0.48, 0.72, 14),
        botMat,
        0,
        -0.35,
        0
      );
      sk.scale.set(1.02, 1, 0.88);
      const hemG = addPart(
        this.outfitSkirtGroup,
        new THREE.CylinderGeometry(0.46, 0.485, 0.06, 14),
        zariMat,
        0,
        -0.68,
        0
      );
      hemG.scale.set(1.02, 1, 0.88);
    } else if (outfit.bottomStyle === 'mini_skirt' || outfit.bottomStyle === 'sundress_skirt') {
      const h = outfit.bottomStyle === 'mini_skirt' ? 0.36 : 0.5;
      const rBot = outfit.bottomStyle === 'mini_skirt' ? 0.39 : 0.43;
      const sk = addPart(
        this.outfitSkirtGroup,
        new THREE.CylinderGeometry(0.26, rBot, h, 12),
        botMat,
        0,
        -h / 2,
        0
      );
      sk.scale.set(1.04, 1, 0.78);
      const hem = addPart(
        this.outfitSkirtGroup,
        new THREE.CylinderGeometry(rBot - 0.02, rBot + 0.01, 0.045, 12),
        accMat,
        0,
        -h + 0.02,
        0
      );
      hem.scale.set(1.04, 1, 0.78);
    }

    // === ACCESSORIES ===
    // Metallic wristwatch on left wrist
    this.clearGroup(this.outfitWristGroup);
    if (outfit.hasWatch) {
      addPart(this.outfitWristGroup, new THREE.BoxGeometry(0.215, 0.055, 0.215), metalGold, 0, -0.14, 0);
      addPart(this.outfitWristGroup, new THREE.BoxGeometry(0.08, 0.07, 0.03), darkMetal, 0, -0.14, 0.11);
    }

    // Gold / silver pendant chain necklace
    if (outfit.hasChain) {
      addPart(this.outfitTorsoGroup, new THREE.BoxGeometry(0.22, 0.028, 0.03), metalGold, 0, 0.55, 0.155);
      addPart(this.outfitTorsoGroup, new THREE.BoxGeometry(0.055, 0.055, 0.032), metalGold, 0, 0.49, 0.16);
    }

    // Stylish sunglasses / spectacles
    if (outfit.hasGlasses) {
      addPart(this.outfitHeadGroup, new THREE.BoxGeometry(0.175, 0.095, 0.026), lensMat, -0.115, 0.265, 0.276);
      addPart(this.outfitHeadGroup, new THREE.BoxGeometry(0.175, 0.095, 0.026), lensMat, 0.115, 0.265, 0.276);
      addPart(this.outfitHeadGroup, new THREE.BoxGeometry(0.06, 0.022, 0.024), metalGold, 0, 0.28, 0.278);
      addPart(this.outfitHeadGroup, new THREE.BoxGeometry(0.54, 0.022, 0.024), metalGold, 0, 0.312, 0.274);
    }

    // Traditional Jhumka / Hoop Earrings
    if (outfit.hasEarrings) {
      addPart(this.outfitHeadGroup, new THREE.BoxGeometry(0.04, 0.1, 0.04), metalGold, -0.29, 0.16, -0.01);
      addPart(this.outfitHeadGroup, new THREE.BoxGeometry(0.04, 0.1, 0.04), metalGold, 0.29, 0.16, -0.01);
      addPart(this.outfitHeadGroup, new THREE.SphereGeometry(0.042, 6, 6), metalGold, -0.29, 0.095, -0.01);
      addPart(this.outfitHeadGroup, new THREE.SphereGeometry(0.042, 6, 6), metalGold, 0.29, 0.095, -0.01);
    }

    // Traditional Crimson/Gold Forehead Bindi
    if (outfit.hasBindi) {
      const bindiMat = trackMat(new THREE.MeshStandardMaterial({ color: '#c41e3a', roughness: 0.4 }));
      addPart(this.outfitHeadGroup, new THREE.BoxGeometry(0.045, 0.045, 0.018), bindiMat, 0, 0.365, 0.272);
    }

    this.currentOutfitKey = JSON.stringify(outfit);
  }

  public applyAppearance(appearance: PartnerAppearance): void {
    this.skinMat.color.set(appearance.skin);
    this.hairMat.color.set(appearance.hair);
    this.shirtMat.color.set(appearance.shirt);
    this.accentMat.color.set(appearance.shirtAccent);
    this.pantsMat.color.set(appearance.pants);
    this.shoeMat.color.set(appearance.shoes);
    this.eyeMat.color.set(appearance.eyes);

    if (appearance.hairStyle !== this.currentAppearance.hairStyle) {
      this.rebuildHair(appearance.hairStyle);
    }
    if (appearance.outfit) {
      const nextKey = JSON.stringify(appearance.outfit);
      if (nextKey !== this.currentOutfitKey) {
        this.rebuildOutfit(appearance.outfit);
      }
    }
    if (appearance.name !== this.currentAppearance.name) {
      this.root.remove(this.nameSprite);
      if (this.nameSprite.material.map) this.nameSprite.material.map.dispose();
      this.nameSprite.material.dispose();
      this.nameSprite = makeNameSprite(appearance.name, this.accentRingColor);
      this.root.add(this.nameSprite);
    }
    this.currentAppearance = { ...appearance };
  }

  public getAppearance(): PartnerAppearance {
    return { ...this.currentAppearance };
  }

  public setNameVisible(visible: boolean): void {
    this.nameSprite.visible = visible;
  }

  public updatePose(p: CharacterPoseParams): void {
    const { activity, emote, emoteTime, isPartner, speed, elapsed, isHoldingHands, isEating = false, dt } = p;
    const damp = (cur: number, target: number, lambda = 10) =>
      THREE.MathUtils.damp(cur, target, lambda, Math.min(dt, 0.05));

    // Blink / Wink logic
    const isSleeping = activity === 'sleep_l' || activity === 'sleep_r';
    const isKissing = emote === 'kiss' || emote === 'foreheadkiss' || emote === 'cheekkiss';
    const isHugging = emote === 'hug' || emote === 'sidehug' || emote === 'cuddle' || emote === 'piggyback';
    const isWinking = emote === 'wink' && !isPartner;

    if (
      isSleeping ||
      isKissing ||
      (emote === 'pathead' && isPartner) ||
      (emote === 'blush' && Math.sin(emoteTime * 3.0) > 0.1) ||
      (emote === 'shy' && Math.sin(emoteTime * 2.2) > 0.35) ||
      (isHugging && Math.sin(emoteTime * 1.6) > -0.2)
    ) {
      this.blinkAmount = damp(this.blinkAmount, 1, 14);
    } else {
      this.blinkTimer -= dt;
      if (this.blinkTimer <= 0) {
        this.blinkTimer = 2.6 + Math.random() * 2.8;
      }
      const blinking = this.blinkTimer < 0.14;
      this.blinkAmount = damp(this.blinkAmount, blinking ? 1 : 0, 24);
    }
    const eyeScaleY = Math.max(0.14, 1 - this.blinkAmount * 0.88);
    this.eyeL.scale.y = eyeScaleY;
    this.eyeR.scale.y = isWinking ? damp(this.eyeR.scale.y, 0.14, 22) : eyeScaleY;

    // Blush intensity
    const blushTarget =
      emote === 'blush' ||
      emote === 'shy' ||
      emote === 'kiss' ||
      emote === 'foreheadkiss' ||
      emote === 'cheekkiss' ||
      emote === 'blowkiss' ||
      emote === 'hug' ||
      emote === 'sidehug' ||
      emote === 'cuddle' ||
      emote === 'sleep_hug' ||
      emote === 'sleep_shoulder' ||
      emote === 'heartarms' ||
      emote === 'propose' ||
      emote === 'slowdance' ||
      emote === 'boop' ||
      emote === 'piggyback' ||
      emote === 'wink' ||
      emote === 'happy' ||
      emote === 'angry' ||
      (emote === 'scold' && isPartner) ||
      activity === 'cook_watch' ||
      activity === 'bed_talk' ||
      activity === 'bed_both_hands' ||
      activity === 'bed_side_hug' ||
      (emote === 'pathead' && isPartner)
        ? 0.88
        : isHoldingHands ||
          activity === 'cook_stove' ||
          activity === 'drive_car' ||
          activity === 'ride_car' ||
          activity === 'swim_l' ||
          activity === 'swim_r' ||
          activity === 'bed_sit_edge' ||
          activity === 'bed_sit_lean' ||
          activity === 'bed_sit_cross' ||
          activity === 'bed_sit_kneel'
        ? 0.46
        : this.isGirlLook
        ? 0.28
        : 0;
    this.blushMat.opacity = damp(this.blushMat.opacity, blushTarget, 8);

    // Mouth morph (subtle width/height expression)
    if (isKissing || (emote === 'blowkiss' && !isPartner)) {
      this.mouth.scale.set(0.5, 1.55, 1);
    } else if (
      emote === 'laugh' ||
      emote === 'happy' ||
      emote === 'cheer' ||
      emote === 'highfive' ||
      emote === 'wave' ||
      emote === 'jumpjoy' ||
      emote === 'groove' ||
      emote === 'heartarms' ||
      emote === 'spin'
    ) {
      const laughPulse =
        emote === 'laugh'
          ? 1.35 + Math.abs(Math.sin(emoteTime * 14)) * 0.65
          : emote === 'happy'
          ? 1.48 + Math.sin(emoteTime * 6.0) * 0.14
          : 1.42;
      this.mouth.scale.set(1.28, laughPulse, 1);
    } else if (emote === 'scold' && !isPartner) {
      const talkPulse = 1.05 + Math.abs(Math.sin(emoteTime * 16)) * 0.85;
      this.mouth.scale.set(0.95, talkPulse, 1);
    } else if (emote === 'angry') {
      this.mouth.scale.set(1.18, 0.68, 1);
    } else if (emote === 'sad') {
      this.mouth.scale.set(0.84, 0.72, 1);
    } else if (activity === 'bed_talk') {
      const chatPulse = 0.85 + Math.abs(Math.sin(elapsed * (isPartner ? 9.5 : 8.2) + (isPartner ? 1.8 : 0))) * 0.8;
      this.mouth.scale.set(1.08, chatPulse, 1);
    } else if (activity === 'bed_both_hands' || activity === 'bed_side_hug') {
      this.mouth.scale.set(1.22, 1.32, 1);
    } else if (isEating && (activity === 'sit_dining_l' || activity === 'sit_dining_r')) {
      const chew = 0.8 + Math.abs(Math.sin(elapsed * 7.5 + (isPartner ? 1.3 : 0))) * 0.55;
      this.mouth.scale.set(0.95, chew, 1);
    } else if (emote === 'sing') {
      const singPulse = 1.15 + Math.abs(Math.sin(emoteTime * 8.5)) * 0.9;
      this.mouth.scale.set(0.85, singPulse, 1);
    } else if (emote === 'propose' && isPartner) {
      this.mouth.scale.set(0.75, 1.85, 1);
    } else if (emote === 'shy' || emote === 'blush' || (emote === 'scold' && isPartner)) {
      this.mouth.scale.set(0.7, 0.8, 1);
    } else {
      this.mouth.scale.set(1, 1, 1);
    }

    // Target joint angles
    let bodyY = 0;
    let bodyRotX = 0;
    let bodyRotY = 0;
    let bodyRotZ = 0;
    let torsoRotX = 0;
    let torsoRotY = 0;
    let torsoRotZ = 0;
    let headRotX = 0;
    let headRotY = 0;
    let headRotZ = 0;

    let armLX = 0, armLY = 0, armLZ = -0.05;
    let elbowLX = -0.08, elbowLZ = 0;
    let armRX = 0, armRY = 0, armRZ = 0.05;
    let elbowRX = -0.08, elbowRZ = 0;

    let legLX = 0, kneeLX = 0;
    let legRX = 0, kneeRX = 0;

    // Gentle idle breathing
    const breath = Math.sin(elapsed * 2.1 + (isPartner ? 1.1 : 0));
    torsoRotX += breath * 0.015;
    armLZ -= breath * 0.012;
    armRZ += breath * 0.012;

    const isFloorSitting = activity === 'sit_floor';
    const isBedSitting =
      activity === 'bed_sit_edge' ||
      activity === 'bed_sit_lean' ||
      activity === 'bed_sit_cross' ||
      activity === 'bed_sit_kneel' ||
      activity === 'bed_both_hands' ||
      activity === 'bed_side_hug' ||
      activity === 'bed_talk';
    const isSitting =
      isFloorSitting ||
      isBedSitting ||
      activity === 'sit_sofa_l' ||
      activity === 'sit_sofa_r' ||
      activity === 'watch_tv' ||
      activity === 'sit_dining_l' ||
      activity === 'sit_dining_r' ||
      activity === 'sit_pond_table_l' ||
      activity === 'sit_pond_table_r' ||
      activity === 'sit_bench_window' ||
      activity === 'sit_bench_garden' ||
      activity === 'sit_stump_l' ||
      activity === 'sit_stump_r';

    if (isSleeping) {
      // Root sits at mattress top (y = 0.74). bodyPivot rotated -Math.PI/2 around X
      // puts spine (+Y) pointing north (-Z) toward headboard, front (+Z) pointing UP (+Y).
      // Applying bodyRotY FIRST (Euler XYZ) rolls character around their spine onto their side!
      bodyRotX = -Math.PI / 2;
      const bedBreath = Math.sin(elapsed * 1.9 + (isPartner ? 0.6 : 0));
      if (emote === 'sleep_hug') {
        // Both partners lie on their sides facing directly inward, arms wrapped warmly around each other
        bodyY = 0.27;
        bodyRotY = isPartner ? -1.48 : 1.48;
        torsoRotX = 0.08 + bedBreath * 0.02;
        headRotX = 0.14 + bedBreath * 0.025;
        headRotY = isPartner ? 0.1 : -0.1;
        headRotZ = 0;
        if (!isPartner) {
          // Player (west, facing east): armL is top arm draping over partner, armR is bottom arm tucked under
          armLX = -1.48;
          armLY = 0.22;
          armLZ = -0.16;
          elbowLX = -1.08;
          armRX = -1.16;
          armRY = -0.14;
          armRZ = -0.18;
          elbowRX = -0.88;
        } else {
          // Partner (east, facing west): armR is top arm draping over player, armL is bottom arm tucked under
          armRX = -1.48;
          armRY = -0.22;
          armRZ = 0.16;
          elbowRX = -1.08;
          armLX = -1.16;
          armLY = 0.14;
          armLZ = 0.18;
          elbowLX = -0.88;
        }
        legLX = -0.34;
        kneeLX = 0.54;
        legRX = -0.16;
        kneeRX = 0.34;
      } else if (emote === 'sleep_shoulder') {
        if (!isPartner) {
          // Player lies on back turned tenderly toward partner, right arm (+X side) cradling partner's shoulders
          bodyY = 0.17;
          bodyRotY = 0.18;
          torsoRotX = 0.02 + bedBreath * 0.018;
          headRotX = 0.12;
          headRotY = 0.34;
          headRotZ = -0.06;
          armLX = -0.42;
          armLY = 0;
          armLZ = -0.2;
          elbowLX = -0.82;
          armRX = -0.56;
          armRY = 0.25;
          armRZ = 1.22;
          elbowRX = -0.62;
          legLX = 0.04;
          legRX = 0.0;
          kneeLX = 0.14;
          kneeRX = 0.1;
        } else {
          // Partner rolls onto left side, cheek resting gently onto player's right shoulder, arm draped across chest
          bodyY = 0.24;
          bodyRotY = -1.18;
          torsoRotX = 0.08 + bedBreath * 0.02;
          headRotX = 0.18 + bedBreath * 0.02;
          headRotY = -0.22;
          headRotZ = -0.12;
          armRX = -1.36;
          armRY = -0.28;
          armRZ = 0.14;
          elbowRX = -0.96;
          armLX = -0.85;
          armLY = 0.14;
          armLZ = 0.14;
          elbowLX = -0.82;
          legLX = -0.28;
          kneeLX = 0.46;
          legRX = -0.12;
          kneeRX = 0.26;
        }
      } else {
        // Regular peaceful sleep flat on back, resting on mattress & pillow
        bodyY = 0.17;
        bodyRotY = isPartner ? -0.1 : 0.1;
        torsoRotX = bedBreath * 0.02;
        headRotX = 0.1;
        headRotY = isPartner ? -0.24 : 0.24;
        armLX = -0.14;
        armLZ = -0.16;
        elbowLX = -0.32;
        armRX = -0.14;
        armRZ = 0.16;
        elbowRX = -0.32;
        legLX = 0.03;
        legRX = -0.02;
        kneeLX = 0.12;
        kneeRX = 0.08;
      }
      this.shadowMesh.visible = false;
      this.nameSprite.position.y = 1.02;
    } else if (activity === 'cook_stove') {
      this.shadowMesh.visible = true;
      this.nameSprite.position.y = 2.28;
      const stir = Math.sin(elapsed * 6.5);
      const stirC = Math.cos(elapsed * 6.5);
      bodyY = Math.abs(stir) * 0.035;
      torsoRotX = 0.1;
      torsoRotY = stir * 0.08;
      headRotX = 0.18;
      headRotY = stir * 0.08;
      armRX = -1.15 + stirC * 0.18;
      armRY = 0.15 + stir * 0.22;
      elbowRX = -0.68;
      armLX = -0.95;
      armLY = 0.12;
      elbowLX = -0.72;
    } else if (activity === 'cook_watch') {
      this.shadowMesh.visible = true;
      this.nameSprite.position.y = 2.28;
      const clap = Math.sin(elapsed * 7.2);
      bodyY = Math.abs(clap) * 0.06;
      torsoRotZ = Math.sin(elapsed * 3.0) * 0.06;
      headRotZ = 0.12;
      headRotX = 0.05;
      armLX = -1.05;
      armLY = 0.35 + clap * 0.12;
      elbowLX = -0.98;
      armRX = -1.05;
      armRY = -0.35 - clap * 0.12;
      elbowRX = -0.98;
    } else if (activity === 'drive_car' || activity === 'ride_car') {
      // Seated snugly inside car cabin with partner smiling warmly beside you
      this.shadowMesh.visible = false;
      this.nameSprite.position.y = 1.62;
      bodyY = -0.62;
      legLX = -Math.PI * 0.48;
      legRX = -Math.PI * 0.48;
      kneeLX = Math.PI * 0.44;
      kneeRX = Math.PI * 0.44;
      if (activity === 'drive_car') {
        armLX = -1.1;
        armLZ = 0.22;
        elbowLX = -0.45;
        armRX = -1.1;
        armRZ = -0.22;
        elbowRX = -0.45;
        headRotY = Math.sin(elapsed * 0.8) * 0.08;
      } else {
        const vibe = Math.sin(elapsed * 2.4);
        torsoRotZ = vibe * 0.04;
        headRotY = -0.32 + vibe * 0.08; // looks lovingly over at driver!
        armLX = -0.38;
        elbowLX = -0.62;
        armRX = -0.38;
        elbowRX = -0.62;
      }
    } else if (activity === 'ride_bike' || activity === 'pillion_bike') {
      // Sport motorbike riding pose (driver leans forward gripping handlebars; pillion hugs driver's waist!)
      this.shadowMesh.visible = false;
      this.nameSprite.position.y = 1.72;
      bodyY = -0.58;
      if (activity === 'ride_bike') {
        torsoRotX = 0.28;
        headRotX = -0.22;
        armLX = -1.16;
        armLZ = -0.18;
        elbowLX = -0.28;
        armRX = -1.16;
        armRZ = 0.18;
        elbowRX = -0.28;
        legLX = -0.95;
        legRX = -0.95;
        kneeLX = 1.38;
        kneeRX = 1.38;
      } else {
        torsoRotX = 0.2;
        headRotX = -0.12;
        headRotY = Math.sin(elapsed * 1.4) * 0.12;
        armLX = -1.08;
        armLZ = 0.16;
        elbowLX = -0.62;
        elbowLZ = 0.35;
        armRX = -1.08;
        armRZ = -0.16;
        elbowRX = -0.62;
        elbowRZ = -0.35;
        legLX = -0.92;
        legRX = -0.92;
        kneeLX = 1.32;
        kneeRX = 1.32;
      }
    } else if (activity === 'ride_cycle' || activity === 'pillion_cycle') {
      // Classic bicycle riding pose with smooth pedaling legs scaled to speed!
      this.shadowMesh.visible = false;
      this.nameSprite.position.y = 1.75;
      bodyY = -0.62;
      if (activity === 'ride_cycle') {
        const pedal = elapsed * (Math.abs(speed) > 0.3 ? Math.max(4, Math.abs(speed) * 1.3) : 0);
        torsoRotX = 0.16;
        headRotX = -0.12;
        armLX = -1.02;
        armLZ = -0.16;
        elbowLX = -0.25;
        armRX = -1.02;
        armRZ = 0.16;
        elbowRX = -0.25;
        legLX = -0.95 + Math.sin(pedal) * 0.42;
        legRX = -0.95 - Math.sin(pedal) * 0.42;
        kneeLX = 1.05 + Math.cos(pedal) * 0.38;
        kneeRX = 1.05 - Math.cos(pedal) * 0.38;
      } else {
        const vibe = Math.sin(elapsed * 2.2);
        torsoRotX = 0.08;
        torsoRotZ = vibe * 0.03;
        headRotY = vibe * 0.14;
        armLX = -0.82;
        armLZ = 0.14;
        elbowLX = -0.65;
        armRX = -0.82;
        armRZ = -0.14;
        elbowRX = -0.65;
        legLX = -1.08;
        legRX = -1.08;
        kneeLX = 1.25;
        kneeRX = 1.25;
      }
    } else if (activity === 'lounger_l' || activity === 'lounger_r') {
      // Relaxing resort sun lounger recline under the pool umbrella!
      this.shadowMesh.visible = false;
      this.nameSprite.position.y = 1.62;
      bodyY = -0.6;
      torsoRotX = -0.46 + breath * 0.02;
      headRotX = 0.28;
      headRotY = (activity === 'lounger_l' ? 0.18 : -0.18) + Math.sin(elapsed * 0.9 + (isPartner ? 1.2 : 0)) * 0.08;
      legLX = -Math.PI * 0.49;
      legRX = -Math.PI * 0.49;
      kneeLX = 0.06;
      kneeRX = 0.08;
      // Arms casually behind head or resting along armrests
      armLX = -2.25;
      armLZ = -0.48;
      elbowLX = -1.35;
      armRX = -2.25;
      armRZ = 0.48;
      elbowRX = -1.35;
    } else if (activity === 'swim_l' || activity === 'swim_r') {
      // Real 3D swimming inside the sparkling pool basin!
      this.shadowMesh.visible = false;
      const bob = Math.sin(elapsed * 2.7 + (isPartner ? 1.1 : 0)) * 0.055;
      const moving = speed > 0.25;
      const stroke = elapsed * (moving ? 5.6 : 2.6) + (isPartner ? 1.3 : 0);
      if (moving) {
        // Horizontal freestyle stroke + flutter kick
        this.nameSprite.position.y = 1.65;
        bodyY = 0.04 + bob * 0.6;
        bodyRotX = 0.92;
        headRotX = -0.82;
        armLX = -1.6 + Math.cos(stroke) * 1.1;
        armLZ = -0.28 + Math.sin(stroke) * 0.35;
        elbowLX = -0.35 - Math.max(0, Math.sin(stroke)) * 0.55;
        armRX = -1.6 + Math.cos(stroke + Math.PI) * 1.1;
        armRZ = 0.28 + Math.sin(stroke + Math.PI) * 0.35;
        elbowRX = -0.35 - Math.max(0, Math.sin(stroke + Math.PI)) * 0.55;
        legLX = Math.sin(stroke * 2.1) * 0.38;
        legRX = -Math.sin(stroke * 2.1) * 0.38;
        kneeLX = 0.22;
        kneeRX = 0.22;
      } else {
        // Relaxed treading water, shoulders right at water surface, arms gently sculling
        this.nameSprite.position.y = 2.12;
        bodyY = bob;
        torsoRotX = 0.05;
        torsoRotZ = Math.sin(stroke * 0.6) * 0.04;
        headRotX = -0.06;
        headRotY = Math.sin(elapsed * 1.2 + (isPartner ? 1.4 : 0)) * 0.14;
        armLX = -0.55 + Math.sin(stroke) * 0.24;
        armLZ = -0.55 - Math.cos(stroke) * 0.18;
        elbowLX = -0.45;
        armRX = -0.55 - Math.sin(stroke) * 0.24;
        armRZ = 0.55 + Math.cos(stroke) * 0.18;
        elbowRX = -0.45;
        legLX = Math.sin(stroke * 1.5) * 0.32;
        legRX = -Math.sin(stroke * 1.5) * 0.32;
        kneeLX = 0.34;
        kneeRX = 0.34;
      }
    } else {
      this.shadowMesh.visible = true;
      this.nameSprite.position.y = isFloorSitting ? 1.62 : isSitting ? 1.68 : 2.28;

      if (isSitting) {
        if (activity === 'bed_sit_edge') {
          // Upright natural human edge-of-bed sit with legs dangling comfortably off mattress!
          bodyY = -0.6;
          legLX = -Math.PI * 0.48;
          legRX = -Math.PI * 0.48;
          kneeLX = Math.PI * 0.48 + Math.sin(elapsed * 2.1 + (isPartner ? 1.4 : 0)) * 0.08;
          kneeRX = Math.PI * 0.48 - Math.sin(elapsed * 2.1 + (isPartner ? 1.4 : 0)) * 0.08;
          torsoRotX = 0.04;
          headRotY = isPartner ? -0.22 : 0.22;
          armLX = -0.18;
          armLZ = -0.2;
          elbowLX = -0.28;
          armRX = -0.18;
          armRZ = 0.2;
          elbowRX = -0.28;
        } else if (activity === 'bed_sit_lean') {
          // Leaning cozily back against headboard & pillows, legs stretched straight forward on duvet!
          bodyY = -0.6;
          torsoRotX = -0.24 + breath * 0.015;
          headRotX = 0.16;
          headRotY = isPartner ? -0.18 : 0.18;
          legLX = -Math.PI * 0.48;
          legRX = -Math.PI * 0.48;
          kneeLX = 0.08;
          kneeRX = 0.12;
          armLX = -0.35;
          armLZ = -0.22;
          elbowLX = -0.55;
          armRX = -0.35;
          armRZ = 0.22;
          elbowRX = -0.55;
        } else if (activity === 'bed_sit_cross') {
          // Relaxed human cross-legged / tucked lounge sit facing slightly inward toward partner
          bodyY = -0.59;
          torsoRotX = 0.06;
          torsoRotZ = isPartner ? -0.04 : 0.04;
          headRotY = isPartner ? -0.12 : 0.12;
          headRotZ = isPartner ? -0.08 : 0.08;
          legLX = -1.36;
          legRX = -1.24;
          kneeLX = 1.42;
          kneeRX = 1.28;
          armLX = -0.45;
          armLZ = 0.1;
          elbowLX = -0.78;
          armRX = -0.45;
          armRZ = -0.1;
          elbowRX = -0.78;
        } else if (activity === 'bed_sit_kneel') {
          // Cozy upright sitting on folded knees / heels facing warmly inward
          bodyY = -0.52;
          torsoRotX = 0.04;
          headRotY = isPartner ? -0.18 : 0.18;
          headRotZ = isPartner ? -0.06 : 0.06;
          legLX = -0.22;
          legRX = -0.22;
          kneeLX = 2.05;
          kneeRX = 2.05;
          armLX = -0.46;
          armLZ = -0.12;
          elbowLX = -0.52;
          armRX = -0.46;
          armRZ = 0.12;
          elbowRX = -0.52;
        } else if (activity === 'bed_both_hands') {
          // Sitting face-to-face close on the bed holding BOTH hands warmly!
          const sway = Math.sin(elapsed * 2.1) * 0.04;
          bodyY = -0.59;
          torsoRotX = 0.14;
          torsoRotZ = (isPartner ? -sway : sway);
          headRotX = 0.05;
          headRotZ = isPartner ? -0.12 : 0.12;
          legLX = -1.32;
          legRX = -1.26;
          kneeLX = 1.38;
          kneeRX = 1.32;
          armLX = -1.24;
          armLZ = 0.08;
          elbowLX = -0.34 + sway * 1.4;
          elbowLZ = 0.08;
          armRX = -1.24;
          armRZ = -0.08;
          elbowRX = -0.34 - sway * 1.4;
          elbowRZ = -0.08;
        } else if (activity === 'bed_side_hug') {
          // TRUE one-person side hug on bed:
          // Player's right arm (+X) reaches SIDEWAYS & BEHIND partner's back (+Z=0 -> +Y/+X -> -Z back)
          // and hooks gently forward onto her far shoulder; partner leans head warmly on his shoulder!
          const sway = Math.sin(elapsed * 1.9) * 0.025;
          bodyY = -0.6;
          legLX = -Math.PI * 0.48;
          legRX = -Math.PI * 0.48;
          kneeLX = 0.14;
          kneeRX = 0.16;
          if (!isPartner) {
            torsoRotX = -0.04;
            torsoRotY = 0.14;
            torsoRotZ = -0.05 + sway;
            headRotY = 0.24;
            headRotZ = -0.14;
            // Right arm sweeps sideways (+X) and behind her back (-Z), curling forward onto her far shoulder
            armRX = 0.02;
            armRY = 0.48;
            armRZ = 1.54;
            elbowRX = -1.26;
            elbowRZ = -0.12;
            // Left arm rests relaxed on lap
            armLX = -0.34;
            armLZ = -0.14;
            elbowLX = -0.58;
          } else {
            torsoRotX = -0.04;
            torsoRotY = 0.14;
            torsoRotZ = 0.16 + sway;
            headRotY = -0.22;
            headRotZ = 0.26;
            // Inner left arm wraps across (-X) over his waist/chest
            armLX = -0.94;
            armLZ = -0.44;
            elbowLX = -0.34;
            elbowLZ = -0.62;
            // Right arm rests cozy on lap
            armRX = -0.34;
            armRZ = 0.14;
            elbowRX = -0.58;
          }
        } else if (activity === 'bed_talk') {
          // Warm pillow-talk animation facing each other on bed with animated hand gestures & nods!
          const talk = Math.sin(elapsed * 5.2 + (isPartner ? 2.1 : 0));
          const nod = Math.sin(elapsed * 3.1 + (isPartner ? 0.9 : 0));
          bodyY = -0.59;
          torsoRotX = 0.12 + nod * 0.03;
          headRotX = 0.06 + nod * 0.08;
          headRotZ = Math.sin(elapsed * 2.4 + (isPartner ? 1.5 : 0)) * 0.1;
          legLX = -1.32;
          legRX = -1.26;
          kneeLX = 1.38;
          kneeRX = 1.3;
          if (!isPartner) {
            armRX = -0.95 + talk * 0.22;
            armRY = 0.18;
            elbowRX = -0.82 + talk * 0.18;
            armLX = -0.52;
            elbowLX = -0.68;
          } else {
            armLX = -0.95 - talk * 0.22;
            armLY = -0.18;
            elbowLX = -0.82 - talk * 0.18;
            armRX = -0.52;
            elbowRX = -0.68;
          }
        } else if (isFloorSitting) {
          bodyY = -0.58;
          legLX = -Math.PI * 0.48;
          legRX = -Math.PI * 0.48;
          kneeLX = Math.PI * 0.12;
          kneeRX = Math.PI * 0.12;
          armLX = -0.28;
          armRX = -0.28;
          elbowLX = -0.45;
          elbowRX = -0.45;
          torsoRotX = -0.04;
        } else {
          // Pelvis at y=0.74, thigh half-thickness=0.125 -> bodyY=-0.615 seats thighs flush on chair surface
          bodyY = -0.615;
          legLX = -Math.PI * 0.48;
          legRX = -Math.PI * 0.48;
          kneeLX = Math.PI * 0.48;
          kneeRX = Math.PI * 0.48;
          if (
            activity === 'sit_dining_l' ||
            activity === 'sit_dining_r' ||
            activity === 'sit_pond_table_l' ||
            activity === 'sit_pond_table_r'
          ) {
            if (isEating && (activity === 'sit_dining_l' || activity === 'sit_dining_r')) {
              // Happy spoon-scooping & biting dining animation!
              const bitePhase = (elapsed * 0.95 + (isPartner ? 0.45 : 0)) % 1;
              const lift = bitePhase < 0.4 ? bitePhase / 0.4 : bitePhase < 0.72 ? 1 : (1 - bitePhase) / 0.28;
              torsoRotX = 0.14 - lift * 0.08;
              headRotX = 0.14 - lift * 0.1 + Math.sin(elapsed * 6.5) * 0.03;
              armRX = -0.78 - lift * 0.62;
              armRZ = 0.16 - lift * 0.12;
              elbowRX = -0.62 - lift * 0.85;
              elbowRZ = -lift * 0.22;
              armLX = -0.72;
              armLZ = -0.14;
              elbowLX = -0.64;
            } else {
              const chat = Math.sin(elapsed * 2.2 + (isPartner ? 1.6 : 0));
              torsoRotX = 0.08 + chat * 0.02;
              headRotX = 0.08;
              headRotY = chat * 0.08;
              armLX = -0.82;
              armLZ = -0.14;
              elbowLX = -0.72 + Math.max(0, chat) * 0.12;
              armRX = -0.86;
              armRZ = 0.14;
              elbowRX = -0.76 - Math.max(0, -chat) * 0.14;
            }
          } else {
            armLX = -0.26;
            armRX = -0.26;
            elbowLX = -0.68;
            elbowRX = -0.68;
          }
        }
        if (activity === 'watch_tv') {
          headRotX = -0.08 + Math.sin(elapsed * 0.7) * 0.03;
          headRotY = Math.sin(elapsed * 0.5 + (isPartner ? 1 : 0)) * 0.12;
        }
        // Hold hands warmly while sitting side-by-side anywhere (sofa, bed, loungers, floor, window, campfire)!
        if (isHoldingHands && emote === 'none') {
          const gentle = Math.sin(elapsed * 1.9) * 0.03;
          const wideReach =
            activity === 'sit_sofa_l' || activity === 'sit_sofa_r' || activity === 'watch_tv'
              ? 0.56
              : activity === 'bed_sit_edge' || activity === 'bed_sit_lean'
                ? 0.36
                : 0.28;
          torsoRotZ = (isPartner ? -0.07 : 0.07) + gentle;
          headRotZ = isPartner ? -0.08 : 0.08;
          if (!isPartner) {
            armRX = -0.34;
            armRZ = wideReach;
            elbowRX = -0.26;
            elbowRZ = 0.04;
            headRotY = 0.24;
          } else {
            armLX = -0.34;
            armLZ = -wideReach;
            elbowLX = -0.26;
            elbowLZ = -0.04;
            headRotY = -0.24;
          }
        }
        if (emote === 'cuddle') {
          torsoRotZ = isPartner ? -0.18 : 0.18;
          headRotZ = isPartner ? -0.24 : 0.24;
          armLX = isPartner ? -0.8 : -0.35;
          armRX = isPartner ? -0.35 : -0.8;
          armLZ = isPartner ? 0.3 : -0.1;
          armRZ = isPartner ? 0.1 : -0.3;
          elbowLX = -0.9;
          elbowRX = -0.9;
        }
      } else if (speed > 0.15) {
        // Walking / Sprint stride cycle
        this.walkPhase += dt * (speed > 4.2 ? 12.5 : 8.5);
        const s = Math.sin(this.walkPhase);
        const c = Math.abs(Math.cos(this.walkPhase));
        const stride = Math.min(1, speed / 3.2);
        bodyY = c * 0.055 * stride;
        legLX = s * 0.68 * stride;
        legRX = -s * 0.68 * stride;
        kneeLX = Math.max(0, -Math.sin(this.walkPhase + 0.4)) * 0.58 * stride;
        kneeRX = Math.max(0, Math.sin(this.walkPhase + 0.4)) * 0.58 * stride;

        armLX = -s * 0.56 * stride;
        armRX = s * 0.56 * stride;
        elbowLX = -0.22 - Math.max(0, -s) * 0.28;
        elbowRX = -0.22 - Math.max(0, s) * 0.28;
        torsoRotX = 0.04 * stride;
        torsoRotY = s * 0.08 * stride;

        if (isHoldingHands) {
          const swing = Math.sin(this.walkPhase) * 0.10 * stride;
          if (!isPartner) {
            armRX = -0.26 + swing;
            armRZ = 0.28;
            elbowRX = -0.22;
            elbowRZ = 0.04;
          } else {
            armLX = -0.26 + swing;
            armLZ = -0.28;
            elbowLX = -0.22;
            elbowLZ = -0.04;
          }
        }
      } else if (isHoldingHands && emote === 'none') {
        const sway = Math.sin(elapsed * 1.8) * 0.03;
        torsoRotZ = (isPartner ? -0.03 : 0.03) + sway;
        if (!isPartner) {
          armRX = -0.26;
          armRZ = 0.28;
          elbowRX = -0.22;
          elbowRZ = 0.04;
          headRotY = 0.22;
        } else {
          armLX = -0.26;
          armLZ = -0.28;
          elbowLX = -0.22;
          elbowLZ = -0.04;
          headRotY = -0.22;
        }
      }

      // === CHOREOGRAPHED EMOTES ===
      if (emote === 'hug') {
        // Warm realistic embrace: forearms bend horizontally inward (elbowLZ / elbowRZ)
        // to wrap snugly around partner's back/shoulders instead of pointing upward!
        const reach = Math.min(1, emoteTime / 0.55);
        const sway = Math.sin(emoteTime * 2.5) * 0.045 * reach;
        torsoRotX = 0.12 * reach;
        torsoRotY = 0.16 * reach; // both shift right shoulder gently forward so heads sit cheek-to-cheek
        torsoRotZ = isPartner ? sway : -sway;
        headRotX = 0.05 * reach;
        headRotY = isPartner ? -0.16 * reach : 0.16 * reach;
        headRotZ = isPartner ? -0.20 * reach : 0.20 * reach;
        if (!isPartner) {
          // Higher wrap around partner's shoulders
          armLX = -1.52 * reach;
          armLZ = -0.20 * reach;
          elbowLX = -0.22 * reach;
          elbowLZ = 0.96 * reach;
          armRX = -1.48 * reach;
          armRZ = 0.20 * reach;
          elbowRX = -0.22 * reach;
          elbowRZ = -0.96 * reach;
        } else {
          // Cozy lower wrap around player's waist/back
          armLX = -1.24 * reach;
          armLZ = -0.22 * reach;
          elbowLX = -0.20 * reach;
          elbowLZ = 0.98 * reach;
          armRX = -1.24 * reach;
          armRZ = 0.22 * reach;
          elbowRX = -0.20 * reach;
          elbowRZ = -0.98 * reach;
        }
        bodyY = Math.sin(emoteTime * 2.5) * 0.018 * reach;
      } else if (emote === 'sidehug') {
        // Standing one-person side hug: player wraps right arm behind partner's back onto her far shoulder,
        // partner leans softly onto his shoulder and tucks inner arm across his waist!
        const reach = Math.min(1, emoteTime / 0.5);
        const sway = Math.sin(emoteTime * 2.2) * 0.03 * reach;
        if (!isPartner) {
          torsoRotY = 0.14 * reach;
          torsoRotZ = (-0.05 + sway) * reach;
          headRotY = 0.24 * reach;
          headRotZ = -0.14 * reach;
          // Right arm sweeps sideways (+X) behind partner's back (-Z) and curls forward onto far shoulder
          armRX = 0.02 * reach;
          armRY = 0.48 * reach;
          armRZ = 1.54 * reach;
          elbowRX = -1.26 * reach;
          elbowRZ = -0.12 * reach;
          // Left arm relaxes gently down
          armLX = -0.1 * reach;
          armLZ = -0.12 * reach;
          elbowLX = -0.18 * reach;
        } else {
          torsoRotY = 0.14 * reach;
          torsoRotZ = (0.16 + sway) * reach;
          headRotY = -0.22 * reach;
          headRotZ = 0.26 * reach;
          // Inner left arm wraps across (-X) over his waist/chest
          armLX = -0.94 * reach;
          armLZ = -0.44 * reach;
          elbowLX = -0.34 * reach;
          elbowLZ = -0.62 * reach;
          // Right arm relaxes gently down
          armRX = -0.08 * reach;
          armRZ = 0.12 * reach;
          elbowRX = -0.16 * reach;
        }
        bodyY = Math.sin(emoteTime * 2.2) * 0.012 * reach;
      } else if (emote === 'kiss') {
        // Exact lip-to-lip contact with tender horizontal cheek/waist/shoulder cradling
        const lean = Math.sin(Math.min(1, emoteTime / 0.72) * Math.PI * 0.5);
        const pulse = Math.sin(Math.max(0, emoteTime - 0.72) * 2.0) * 0.015;
        torsoRotX = (0.08 + pulse) * lean;
        torsoRotY = 0;
        headRotX = (-0.04 + pulse) * lean;
        headRotZ = (isPartner ? -0.16 : 0.16) * lean;
        if (!isPartner) {
          // Left hand cradles partner's cheek, right arm hugs waist horizontally
          armLX = -1.68 * lean;
          armLZ = -0.14 * lean;
          elbowLX = -0.28 * lean;
          elbowLZ = 0.86 * lean;
          armRX = -1.30 * lean;
          armRZ = 0.22 * lean;
          elbowRX = -0.22 * lean;
          elbowRZ = -0.92 * lean;
        } else {
          // Both hands softly rest on player's shoulders
          armLX = -1.54 * lean;
          armLZ = -0.12 * lean;
          elbowLX = -0.32 * lean;
          elbowLZ = 0.72 * lean;
          armRX = -1.54 * lean;
          armRZ = 0.12 * lean;
          elbowRX = -0.32 * lean;
          elbowRZ = -0.72 * lean;
        }
      } else if (emote === 'foreheadkiss') {
        const lean = Math.sin(Math.min(1, emoteTime / 0.62) * Math.PI * 0.5);
        if (!isPartner) {
          // Gently taller leaning down with hands cradling partner's back/waist horizontally
          bodyY = 0.07 * lean;
          torsoRotX = 0.14 * lean;
          headRotX = 0.22 * lean;
          armLX = -1.36 * lean;
          armLZ = -0.18 * lean;
          elbowLX = -0.24 * lean;
          elbowLZ = 0.88 * lean;
          armRX = -1.36 * lean;
          armRZ = 0.18 * lean;
          elbowRX = -0.24 * lean;
          elbowRZ = -0.88 * lean;
        } else {
          // Eyes closed smiling warmly, forearms cradling player's shoulders/chest
          torsoRotX = 0.04 * lean;
          headRotX = -0.10 * lean;
          headRotZ = 0.15 * lean;
          armLX = -1.18 * lean;
          armLZ = -0.14 * lean;
          elbowLX = -0.28 * lean;
          elbowLZ = 0.84 * lean;
          armRX = -1.18 * lean;
          armRZ = 0.14 * lean;
          elbowRX = -0.28 * lean;
          elbowRZ = -0.84 * lean;
        }
      } else if (emote === 'blowkiss') {
        if (!isPartner) {
          if (emoteTime < 0.75) {
            const p1 = emoteTime / 0.75;
            armRX = -1.45 * p1;
            armRY = 0.32 * p1;
            elbowRX = -1.45 * p1;
            headRotX = -0.06 * p1;
          } else {
            const p2 = Math.min(1, (emoteTime - 0.75) / 0.5);
            armRX = -1.45 + 0.18 * p2;
            armRY = 0.32 * (1 - p2);
            elbowRX = -1.45 + 1.15 * p2;
            torsoRotX = 0.12 * p2;
          }
          armLX = 0.08;
          armLZ = -0.12;
        } else {
          // Partner blushes & reacts warmly touching cheek
          const react = Math.min(1, Math.max(0, (emoteTime - 0.5) / 0.6));
          torsoRotZ = Math.sin(emoteTime * 2.5) * 0.05 * react;
          headRotZ = 0.18 * react;
          headRotY = 0.16 * react;
          armLX = -1.18 * react;
          armLZ = -0.12 * react;
          elbowLX = -1.2 * react;
        }
      } else if (emote === 'shy') {
        // Adorable shy pose: shoulders inward, hands fidgeting by chest/face, peeking glance
        const fidget = Math.sin(emoteTime * 5.2) * 0.09;
        const sway = Math.sin(emoteTime * 2.4) * 0.07;
        torsoRotX = 0.09;
        torsoRotZ = sway;
        torsoRotY = isPartner ? -0.22 : 0.24;
        headRotX = 0.22;
        headRotY = (isPartner ? 0.34 : -0.34) + Math.sin(emoteTime * 1.9) * 0.08;
        headRotZ = isPartner ? -0.18 : 0.18;
        // Hands raised shyly near chin/chest
        armLX = -1.15 + fidget * 0.4;
        armLY = 0.42;
        armLZ = 0.12;
        elbowLX = -1.25 - fidget * 0.5;
        armRX = -1.15 - fidget * 0.4;
        armRY = -0.42;
        armRZ = -0.12;
        elbowRX = -1.25 + fidget * 0.5;
        kneeLX = 0.14;
        kneeRX = 0.22;
        bodyY = -0.04 + Math.abs(sway) * 0.25;
      } else if (emote === 'pathead') {
        if (!isPartner) {
          const pat = Math.sin(emoteTime * 7.8) * 0.14;
          torsoRotX = 0.08;
          armRX = -1.85 + pat;
          armRY = -0.08;
          elbowRX = -0.42 + pat * 0.5;
          headRotX = 0.06;
        } else {
          const bounce = Math.sin(emoteTime * 7.8) * 0.05;
          bodyY = -0.05 + bounce * 0.3;
          headRotX = 0.18 + bounce;
          headRotZ = 0.16;
          armLX = -0.55;
          armLZ = -0.12;
          elbowLX = -0.9;
          armRX = -0.55;
          armRZ = 0.12;
          elbowRX = -0.9;
        }
      } else if (emote === 'laugh') {
        const shake = Math.sin(emoteTime * 14.5) * 0.08;
        const hop = Math.abs(Math.sin(emoteTime * 7.2)) * 0.12;
        bodyY = hop;
        torsoRotX = -0.18 + shake * 1.4;
        torsoRotZ = Math.sin(emoteTime * 5.2) * 0.07;
        headRotX = -0.22 - shake;
        armLX = -0.82;
        armLY = 0.42;
        elbowLX = -1.15;
        armRX = -0.82;
        armRY = -0.42;
        elbowRX = -1.15;
      } else if (emote === 'handshake') {
        const pump = Math.sin(emoteTime * 8.0) * 0.2 * (emoteTime > 0.35 ? 1 : 0);
        torsoRotX = 0.08;
        torsoRotY = -0.15;
        headRotX = 0.1 + pump * 0.28;
        armRX = -1.24 + pump;
        armRY = 0.16;
        armRZ = -0.05;
        elbowRX = -0.48 + pump * 0.38;
        armLX = 0.1;
        armLZ = -0.14;
      } else if (emote === 'wave') {
        const wave = Math.sin(emoteTime * 9.5) * 0.34;
        armRX = -2.45;
        armRZ = 0.48;
        elbowRX = -0.45 + wave;
        torsoRotZ = -0.06;
        headRotZ = 0.08;
        headRotY = Math.sin(emoteTime * 3) * 0.1;
      } else if (emote === 'highfive') {
        const t = emoteTime;
        if (t < 0.4) {
          const p1 = t / 0.4;
          armRX = -0.6 * p1;
          elbowRX = -1.2 * p1;
          bodyY = -0.06 * p1;
        } else if (t < 0.85) {
          bodyY = Math.sin(((t - 0.4) / 0.45) * Math.PI) * 0.36;
          armRX = -2.4;
          armRZ = 0.15;
          elbowRX = -0.22;
          headRotX = -0.18;
        } else {
          armRX = -1.5;
          elbowRX = -0.45;
        }
      } else if (emote === 'slowdance') {
        const waltz = Math.sin(emoteTime * 2.4);
        bodyY = Math.abs(Math.sin(emoteTime * 2.4)) * 0.035;
        torsoRotZ = waltz * 0.08;
        headRotZ = isPartner ? -0.14 : 0.14;
        if (!isPartner) {
          armLX = -1.35;
          armLZ = -0.58;
          elbowLX = -0.52;
          armRX = -1.18;
          armRY = -0.42;
          elbowRX = -0.82;
        } else {
          armRX = -1.35;
          armRZ = 0.58;
          elbowRX = -0.52;
          armLX = -1.22;
          armLY = 0.42;
          elbowLX = -0.82;
        }
        legLX = waltz * 0.16;
        legRX = -waltz * 0.16;
      } else if (emote === 'cheekkiss') {
        const lean = Math.sin(Math.min(1, emoteTime / 0.55) * Math.PI * 0.5);
        if (!isPartner) {
          torsoRotX = 0.10 * lean;
          torsoRotY = 0.16 * lean;
          headRotX = 0.04 * lean;
          headRotY = -0.14 * lean;
          headRotZ = 0.14 * lean;
          armLX = -1.42 * lean;
          armLZ = -0.16 * lean;
          elbowLX = -0.24 * lean;
          elbowLZ = 0.88 * lean;
          armRX = -1.24 * lean;
          armRZ = 0.20 * lean;
          elbowRX = -0.20 * lean;
          elbowRZ = -0.82 * lean;
        } else {
          torsoRotZ = -0.06 * lean;
          headRotY = 0.42 * lean;
          headRotZ = -0.14 * lean;
          armLX = -1.16 * lean;
          armLZ = -0.14 * lean;
          elbowLX = -0.28 * lean;
          elbowLZ = 0.84 * lean;
          armRX = -1.16 * lean;
          armRZ = 0.14 * lean;
          elbowRX = -0.28 * lean;
          elbowRZ = -0.84 * lean;
        }
      } else if (emote === 'propose') {
        const t = Math.min(1, emoteTime / 0.6);
        if (!isPartner) {
          // One-knee dramatic proposal holding ring box forward
          bodyY = -0.38 * t;
          legLX = -1.1 * t;
          kneeLX = 1.15 * t;
          legRX = 0.55 * t;
          kneeRX = 1.35 * t;
          torsoRotX = 0.12 * t;
          headRotX = -0.22 * t;
          armLX = -1.35 * t;
          armLY = 0.22 * t;
          elbowLX = -0.62 * t;
          armRX = -1.35 * t;
          armRY = -0.22 * t;
          elbowRX = -0.62 * t;
        } else {
          // Partner surprised gasp with hands pressed near mouth + tiny happy bounce
          const bounce = Math.abs(Math.sin(Math.max(0, emoteTime - 0.6) * 6)) * 0.07;
          bodyY = bounce;
          torsoRotX = -0.06 * t;
          headRotX = 0.16 * t;
          armLX = -1.45 * t;
          armLY = 0.44 * t;
          elbowLX = -1.35 * t;
          armRX = -1.45 * t;
          armRY = -0.44 * t;
          elbowRX = -1.35 * t;
        }
      } else if (emote === 'blush') {
        const wiggle = Math.sin(emoteTime * 7.0) * 0.07;
        torsoRotZ = wiggle;
        headRotZ = wiggle * 1.4;
        headRotX = 0.12;
        armLX = -1.38;
        armLY = 0.34;
        elbowLX = -1.42;
        armRX = -1.38;
        armRY = -0.34;
        elbowRX = -1.42;
        bodyY = Math.abs(wiggle) * 0.3;
      } else if (emote === 'heartarms') {
        const pulse = Math.sin(emoteTime * 4.5) * 0.05;
        bodyY = Math.abs(Math.sin(emoteTime * 4.5)) * 0.08;
        armLX = -2.65;
        armLZ = -0.58 + pulse;
        elbowLX = -1.38;
        armRX = -2.65;
        armRZ = 0.58 - pulse;
        elbowRX = -1.38;
        headRotX = -0.08;
      } else if (emote === 'boop') {
        const t = emoteTime;
        if (!isPartner) {
          const poke = t < 0.6 ? Math.sin((t / 0.6) * Math.PI) : 0;
          torsoRotX = 0.18 * poke;
          armRX = -1.55 * Math.min(1, t / 0.35);
          armRY = 0.08;
          elbowRX = -0.25 + (1 - poke) * 0.35;
          headRotZ = -0.14;
        } else {
          const recoil = t > 0.25 ? Math.sin(Math.min(1, (t - 0.25) / 0.4) * Math.PI) : 0;
          torsoRotX = -0.16 * recoil;
          headRotX = -0.22 * recoil;
          headRotZ = 0.18 * recoil;
          armLX = -0.8 * recoil;
          elbowLX = -1.2 * recoil;
          armRX = -0.8 * recoil;
          elbowRX = -1.2 * recoil;
        }
      } else if (emote === 'piggyback') {
        const bounce = Math.abs(Math.sin(emoteTime * 6.0)) * 0.09;
        if (!isPartner) {
          bodyY = bounce - 0.08;
          torsoRotX = 0.24;
          armLX = 0.32;
          elbowLX = -0.95;
          armRX = 0.32;
          elbowRX = -0.95;
          kneeLX = 0.28;
          kneeRX = 0.28;
        } else {
          bodyY = 0.42 + bounce * 1.1;
          torsoRotX = 0.2;
          headRotZ = 0.14;
          armLX = -1.42;
          armLY = 0.35;
          elbowLX = -1.05;
          armRX = -1.42;
          armRY = -0.35;
          elbowRX = -1.05;
          legLX = -0.85;
          kneeLX = 1.1;
          legRX = -0.85;
          kneeRX = 1.1;
        }
      } else if (emote === 'fistbump') {
        const t = emoteTime;
        const punch = t < 0.42 ? Math.min(1, t / 0.32) : Math.max(0.35, 1 - (t - 0.42) * 1.4);
        const pop = t > 0.4 && t < 0.72 ? Math.sin(((t - 0.4) / 0.32) * Math.PI) : 0;
        torsoRotX = 0.1 * punch - 0.08 * pop;
        torsoRotY = -0.22;
        armRX = -1.48 * punch;
        armRY = 0.18;
        elbowRX = -0.2 + pop * -0.45;
        bodyY = pop * 0.09;
      } else if (emote === 'bow') {
        const dip = Math.sin(Math.min(1, emoteTime / 0.7) * Math.PI * 0.5);
        torsoRotX = 0.78 * dip;
        headRotX = 0.26 * dip;
        armLX = 0.08 * dip;
        armLZ = -0.08;
        armRX = 0.08 * dip;
        armRZ = 0.08;
        bodyY = -0.05 * dip;
      } else if (emote === 'salute') {
        const lift = Math.min(1, emoteTime / 0.32);
        torsoRotX = -0.04;
        headRotX = -0.04;
        armRX = -1.85 * lift;
        armRY = 0.48 * lift;
        armRZ = 0.25 * lift;
        elbowRX = -1.62 * lift;
        armLX = 0.04;
        armLZ = -0.04;
      } else if (emote === 'wink') {
        const tilt = Math.min(1, emoteTime / 0.35);
        if (!isPartner) {
          headRotZ = -0.22 * tilt;
          headRotY = -0.1 * tilt;
          torsoRotZ = -0.07 * tilt;
          armRX = -1.45 * tilt;
          elbowRX = -0.18;
          armLX = -0.35 * tilt;
          elbowLX = -0.6 * tilt;
        } else {
          headRotZ = 0.18 * tilt;
          armLX = -1.05 * tilt;
          armLY = 0.28 * tilt;
          elbowLX = -1.15 * tilt;
        }
      } else if (emote === 'jumpjoy') {
        const cycle = Math.abs(Math.sin(emoteTime * 6.5));
        bodyY = cycle * 0.55;
        armLX = -2.85;
        armLZ = -0.52 - cycle * 0.28;
        armRX = -2.85;
        armRZ = 0.52 + cycle * 0.28;
        elbowLX = -0.15;
        elbowRX = -0.15;
        legLX = -cycle * 0.25;
        legRX = -cycle * 0.25;
        kneeLX = cycle * 0.48;
        kneeRX = cycle * 0.48;
        headRotX = -0.16;
      } else if (emote === 'spin') {
        const spinAng = emoteTime * Math.PI * 2.2;
        torsoRotY = spinAng;
        headRotY = Math.sin(emoteTime * 3) * 0.12;
        bodyY = Math.abs(Math.sin(emoteTime * 5.5)) * 0.14;
        armLX = -1.4;
        armLZ = -0.95;
        armRX = -1.4;
        armRZ = 0.95;
        elbowLX = -0.2;
        elbowRX = -0.2;
        legLX = Math.sin(emoteTime * 6) * 0.2;
        legRX = -Math.sin(emoteTime * 6) * 0.2;
      } else if (emote === 'groove') {
        const beat = Math.sin(emoteTime * 6.8);
        const dir = isPartner ? -1 : 1;
        bodyY = Math.abs(beat) * 0.12;
        torsoRotZ = beat * 0.16 * dir;
        torsoRotY = beat * 0.28 * dir;
        headRotZ = -beat * 0.15 * dir;
        armLX = -1.2 + beat * 0.55 * dir;
        armLZ = -0.35;
        elbowLX = -0.85;
        armRX = -1.2 - beat * 0.55 * dir;
        armRZ = 0.35;
        elbowRX = -0.85;
        legLX = beat * 0.26;
        legRX = -beat * 0.26;
      } else if (emote === 'dab') {
        const hold = Math.min(1, emoteTime / 0.28);
        const dir = isPartner ? -1 : 1;
        torsoRotX = 0.16 * hold;
        torsoRotY = -0.25 * dir * hold;
        headRotX = 0.42 * hold;
        headRotY = -0.58 * dir * hold;
        if (!isPartner) {
          armLX = -1.78 * hold;
          armLY = 0.92 * hold;
          elbowLX = -1.15 * hold;
          armRX = -1.75 * hold;
          armRZ = 1.05 * hold;
          elbowRX = -0.08;
        } else {
          armRX = -1.78 * hold;
          armRY = -0.92 * hold;
          elbowRX = -1.15 * hold;
          armLX = -1.75 * hold;
          armLZ = -1.05 * hold;
          elbowLX = -0.08;
        }
      } else if (emote === 'sing') {
        const sway = Math.sin(emoteTime * 3.8);
        const beat = Math.abs(Math.sin(emoteTime * 7.6));
        bodyY = beat * 0.08;
        torsoRotZ = sway * 0.1;
        torsoRotX = -0.05 + beat * 0.05;
        headRotX = -0.14 + Math.sin(emoteTime * 5.2) * 0.06;
        headRotZ = -sway * 0.14;
        if (!isPartner) {
          // Holding mic up near mouth with expressive open left hand
          armRX = -1.62;
          armRY = 0.42;
          elbowRX = -1.52;
          armLX = -0.82 - beat * 0.25;
          armLZ = -0.45;
          elbowLX = -0.68;
        } else {
          // Duet harmony: partner holds mic with left hand & sways along
          armLX = -1.58;
          armLY = -0.42;
          elbowLX = -1.48;
          armRX = -0.78 - beat * 0.22;
          armRZ = 0.42;
          elbowRX = -0.68;
        }
        legLX = sway * 0.1;
        legRX = -sway * 0.1;
      } else if (emote === 'scold') {
        if (!isPartner) {
          // Firm scolding pose: left hand on hip, right arm pointing & wagging sternly!
          const wag = Math.sin(emoteTime * 11.5) * 0.22;
          torsoRotX = 0.18;
          torsoRotZ = Math.sin(emoteTime * 5.8) * 0.05;
          headRotX = 0.08;
          headRotY = Math.sin(emoteTime * 4.5) * 0.12;
          armLX = -0.25;
          armLZ = -0.58;
          elbowLX = -1.25;
          armRX = -1.52 + wag * 0.45;
          armRY = 0.12;
          elbowRX = -0.28 + wag;
        } else {
          // Sheepish guilt reaction: lowered head, fidgeting hands, gentle sway
          const sway = Math.sin(emoteTime * 3.8) * 0.05;
          torsoRotX = 0.16;
          torsoRotZ = sway;
          headRotX = 0.34;
          headRotY = Math.sin(emoteTime * 2.2) * 0.16;
          armLX = -0.9;
          armLY = 0.35;
          elbowLX = -1.1;
          armRX = -1.45;
          armRY = -0.25;
          elbowRX = -1.5;
        }
      } else if (emote === 'angry') {
        // Crossed arms, annoyed foot tap / shoulder huff, leaning slightly back
        const huff = Math.sin(emoteTime * 9.0) * 0.05;
        torsoRotX = -0.06;
        torsoRotZ = huff;
        headRotX = -0.06;
        headRotY = (isPartner ? -0.28 : 0.28) + Math.sin(emoteTime * 3.5) * 0.08;
        armLX = -1.08;
        armLY = 0.62;
        armLZ = 0.22;
        elbowLX = -1.35;
        armRX = -1.08;
        armRY = -0.62;
        armRZ = -0.22;
        elbowRX = -1.35;
        bodyY = Math.abs(Math.sin(emoteTime * 7.5)) * 0.04;
      } else if (emote === 'sad') {
        if (!isPartner) {
          // Drooping shoulders, wiping eyes slowly, downcast gaze
          const wipe = Math.sin(emoteTime * 4.2) * 0.12;
          bodyY = -0.06;
          torsoRotX = 0.22;
          headRotX = 0.34;
          headRotZ = 0.12;
          armLX = -1.26;
          armLY = 0.36;
          elbowLX = -1.42 + wipe;
          armRX = -1.26;
          armRY = -0.36;
          elbowRX = -1.42 - wipe;
        } else {
          // Partner gently leans in to comfort with soothing arm reach
          const pat = Math.sin(emoteTime * 3.8) * 0.08;
          torsoRotX = 0.14;
          headRotX = 0.12;
          headRotZ = -0.16;
          armRX = -1.18 + pat;
          armRY = 0.28;
          elbowRX = -0.62;
          armLX = -0.45;
          elbowLX = -0.58;
        }
      } else if (emote === 'happy') {
        // Radiant cheerful joy bounce with swaying arms & upbeat shoulder wiggle!
        const bop = Math.abs(Math.sin(emoteTime * 6.8));
        const sway = Math.sin(emoteTime * 4.2);
        bodyY = bop * 0.2;
        torsoRotZ = sway * 0.11;
        headRotZ = -sway * 0.14;
        headRotX = -0.1;
        armLX = -1.55 + Math.sin(emoteTime * 8.4) * 0.26;
        armLZ = -0.42;
        elbowLX = -0.92;
        armRX = -1.55 - Math.sin(emoteTime * 8.4) * 0.26;
        armRZ = 0.42;
        elbowRX = -0.92;
        legLX = sway * 0.12;
        legRX = -sway * 0.12;
      } else if (emote === 'cheer') {
        const hop = Math.abs(Math.sin(emoteTime * 7.5));
        bodyY = hop * 0.42;
        armLX = -2.75 + Math.sin(emoteTime * 11) * 0.18;
        armRX = -2.75 - Math.sin(emoteTime * 11) * 0.18;
        armLZ = -0.28;
        armRZ = 0.28;
        elbowLX = -0.25;
        elbowRX = -0.25;
        legLX = hop * 0.22;
        legRX = -hop * 0.18;
        kneeLX = hop * 0.35;
        kneeRX = hop * 0.35;
        headRotX = -0.14;
      }
    }

    // Smooth exponential damping across all joints
    this.bodyPivot.position.y = damp(this.bodyPivot.position.y, bodyY, 12);
    this.bodyPivot.rotation.x = damp(this.bodyPivot.rotation.x, bodyRotX, 10);
    this.bodyPivot.rotation.y = damp(this.bodyPivot.rotation.y, bodyRotY, 10);
    this.bodyPivot.rotation.z = damp(this.bodyPivot.rotation.z, bodyRotZ, 10);

    this.torsoGroup.rotation.x = damp(this.torsoGroup.rotation.x, torsoRotX, 11);
    this.torsoGroup.rotation.y = damp(this.torsoGroup.rotation.y, torsoRotY, 11);
    this.torsoGroup.rotation.z = damp(this.torsoGroup.rotation.z, torsoRotZ, 11);

    this.headPivot.rotation.x = damp(this.headPivot.rotation.x, headRotX, 11);
    this.headPivot.rotation.y = damp(this.headPivot.rotation.y, headRotY, 11);
    this.headPivot.rotation.z = damp(this.headPivot.rotation.z, headRotZ, 11);

    this.armLShoulder.rotation.x = damp(this.armLShoulder.rotation.x, armLX, 13);
    this.armLShoulder.rotation.y = damp(this.armLShoulder.rotation.y, armLY, 13);
    this.armLShoulder.rotation.z = damp(this.armLShoulder.rotation.z, armLZ, 13);
    this.armLElbow.rotation.x = damp(this.armLElbow.rotation.x, elbowLX, 13);
    this.armLElbow.rotation.z = damp(this.armLElbow.rotation.z, elbowLZ, 13);

    this.armRShoulder.rotation.x = damp(this.armRShoulder.rotation.x, armRX, 13);
    this.armRShoulder.rotation.y = damp(this.armRShoulder.rotation.y, armRY, 13);
    this.armRShoulder.rotation.z = damp(this.armRShoulder.rotation.z, armRZ, 13);
    this.armRElbow.rotation.x = damp(this.armRElbow.rotation.x, elbowRX, 13);
    this.armRElbow.rotation.z = damp(this.armRElbow.rotation.z, elbowRZ, 13);

    this.legLHip.rotation.x = damp(this.legLHip.rotation.x, legLX, 13);
    this.legLKnee.rotation.x = damp(this.legLKnee.rotation.x, kneeLX, 13);
    this.legRHip.rotation.x = damp(this.legRHip.rotation.x, legRX, 13);
    this.legRKnee.rotation.x = damp(this.legRKnee.rotation.x, kneeRX, 13);

    // Expressive eyebrow heights & tilts
    let browY = 0.345;
    let browTilt = 0;
    if (emote === 'angry' || (emote === 'scold' && !isPartner)) {
      browY = 0.324;
      browTilt = -0.36;
    } else if (emote === 'sad' || (emote === 'scold' && isPartner)) {
      browY = 0.344;
      browTilt = 0.36;
    } else if (emote === 'shy' || emote === 'blush' || emote === 'propose') {
      browY = 0.352;
      browTilt = 0.26;
    } else if (
      emote === 'laugh' ||
      emote === 'happy' ||
      emote === 'cheer' ||
      emote === 'highfive' ||
      emote === 'jumpjoy' ||
      emote === 'spin' ||
      emote === 'groove' ||
      emote === 'sing' ||
      activity === 'bed_talk' ||
      activity === 'bed_both_hands' ||
      activity === 'bed_side_hug'
    ) {
      browY = 0.368;
      browTilt = -0.08;
    } else if (emote === 'kiss' || emote === 'foreheadkiss' || emote === 'cheekkiss' || emote === 'hug' || emote === 'sidehug' || emote === 'cuddle' || emote === 'heartarms') {
      browY = 0.336;
      browTilt = 0.14;
    } else if (emote === 'salute' || emote === 'dab' || emote === 'fistbump') {
      browY = 0.334;
      browTilt = -0.18;
    } else if (isSleeping) {
      browY = 0.326;
      browTilt = 0.04;
    }
    this.browL.position.y = damp(this.browL.position.y, browY, 12);
    this.browR.position.y = damp(this.browR.position.y, browY + (isWinking ? -0.022 : 0), 12);
    this.browL.rotation.z = damp(this.browL.rotation.z, browTilt, 12);
    this.browR.rotation.z = damp(this.browR.rotation.z, -browTilt, 12);

    // Toggle lightweight 3D emote & cooking props
    this.micPropR.visible = emote === 'sing' && !isPartner;
    this.micPropL.visible = emote === 'sing' && isPartner;
    this.ringBoxProp.visible = emote === 'propose' && !isPartner;
    this.spoonProp.visible =
      (activity === 'cook_stove' && !isPartner) ||
      (isEating && (activity === 'sit_dining_l' || activity === 'sit_dining_r'));

    // Keep long skirts/sarees neatly tucked when sitting on chairs/loungers, sleeping, driving, or swimming
    const tuckSkirt =
      isSitting ||
      isSleeping ||
      activity === 'lounger_l' ||
      activity === 'lounger_r' ||
      activity === 'drive_car' ||
      activity === 'ride_car' ||
      activity === 'swim_l' ||
      activity === 'swim_r';
    this.outfitSkirtGroup.rotation.x = damp(this.outfitSkirtGroup.rotation.x, tuckSkirt ? -Math.PI * 0.44 : 0, 12);
    this.outfitSkirtGroup.scale.y = damp(this.outfitSkirtGroup.scale.y, tuckSkirt ? 0.55 : 1, 12);
    this.outfitSkirtGroup.visible = !isSleeping && activity !== 'swim_l' && activity !== 'swim_r';
  }

  public dispose(): void {
    this.root.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
      }
    });
    this.skinMat.dispose();
    this.hairMat.dispose();
    this.shirtMat.dispose();
    this.accentMat.dispose();
    this.pantsMat.dispose();
    this.shoeMat.dispose();
    this.eyeMat.dispose();
    this.blushMat.dispose();
    this.propMats.forEach((m) => m.dispose());
    this.outfitDynamicMats.forEach((m) => m.dispose());
    if (this.nameSprite.material.map) this.nameSprite.material.map.dispose();
    this.nameSprite.material.dispose();
    void this.contactShadowTex;
  }
}
