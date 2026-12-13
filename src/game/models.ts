import * as THREE from 'three';
import { ProceduralTextureSet } from './textures';
import { BlockMaterialType, CardinalDir, PropDef, WorldBiome } from './types';

export interface HeroRig {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  headGroup: THREE.Group;
  plumeGroup: THREE.Group;
  capeGroup: THREE.Group;
  backpackGroup: THREE.Group;
  torchGroup: THREE.Group;
  torchFlame: THREE.Mesh;
  heldRunestone: THREE.Group;
  victoryCrown: THREE.Group;
  leftFoot: THREE.Group;
  rightFoot: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  lampCone: THREE.Mesh;
  lampBulbMat: THREE.MeshStandardMaterial;
  lampLight: THREE.SpotLight;
  lampAmbient: THREE.PointLight;
  contactShadow: THREE.Mesh;
  occlusionHalo: THREE.Mesh;
}

export interface ChestRig {
  root: THREE.Group;
  lidPivot: THREE.Group;
  glowBeam: THREE.Mesh;
  lockMat: THREE.MeshStandardMaterial;
}

export interface GolemRig {
  root: THREE.Group;
  body: THREE.Group;
  leftFoot: THREE.Mesh;
  rightFoot: THREE.Mesh;
}

export interface BirdRig {
  group: THREE.Group;
  leftWing: THREE.Mesh;
  rightWing: THREE.Mesh;
  orbitRadius: number;
  orbitSpeed: number;
  baseAngle: number;
  baseY: number;
  flapPhase: number;
}

export interface FireflyItem {
  mesh: THREE.Mesh;
  baseX: number;
  baseY: number;
  baseZ: number;
  phase: number;
  speed: number;
  radius: number;
}

export interface ButterflyRig {
  group: THREE.Group;
  leftWing: THREE.Mesh;
  rightWing: THREE.Mesh;
  centerX: number;
  centerY: number;
  centerZ: number;
  phase: number;
  radius: number;
}

export interface WaterfallBead {
  mesh: THREE.Mesh;
  topY: number;
  fallHeight: number;
  phase: number;
  speed: number;
}

export interface AimArcRig {
  group: THREE.Group;
  beads: THREE.Mesh[];
  ring: THREE.Mesh;
}

export interface CheckpointRig {
  root: THREE.Group;
  flagPivot: THREE.Group;
  flagMat: THREE.MeshStandardMaterial;
  ringMat: THREE.MeshBasicMaterial;
}

export interface NpcRig {
  root: THREE.Group;
  body: THREE.Group;
  head: THREE.Group;
  rightArm: THREE.Group;
  leftArm: THREE.Group;
  bubbleDot: THREE.Mesh;
}

export interface WeatherMote {
  mesh: THREE.Mesh;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  spin: number;
  phase: number;
}

/** Subtly beveled chunky diorama block (width 1, height 1, depth 1, centered at origin) */
export function createBeveledBlockGeometry(
  width = 1,
  height = 1,
  depth = 1,
  bevel = 0.045,
): THREE.BufferGeometry {
  const innerW = Math.max(0.05, width - bevel * 2);
  const innerH = Math.max(0.05, depth - bevel * 2);
  const r = Math.min(bevel * 1.15, innerW * 0.25, innerH * 0.25);

  const shape = new THREE.Shape();
  const hw = innerW / 2;
  const hh = innerH / 2;
  shape.moveTo(-hw + r, -hh);
  shape.lineTo(hw - r, -hh);
  shape.quadraticCurveTo(hw, -hh, hw, -hh + r);
  shape.lineTo(hw, hh - r);
  shape.quadraticCurveTo(hw, hh, hw - r, hh);
  shape.lineTo(-hw + r, hh);
  shape.quadraticCurveTo(-hw, hh, -hw, hh - r);
  shape.lineTo(-hw, -hh + r);
  shape.quadraticCurveTo(-hw, -hh, -hw + r, -hh);

  const extrudeDepth = Math.max(0.05, height - bevel * 2);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: extrudeDepth,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
    curveSegments: 3,
  });

  geo.rotateX(-Math.PI / 2);
  geo.translate(0, -extrudeDepth / 2, 0);

  const pos = geo.attributes.position;
  const norm = geo.attributes.normal;
  const uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    const nx = Math.abs(norm.getX(i));
    const ny = Math.abs(norm.getY(i));
    const nz = Math.abs(norm.getZ(i));
    const px = pos.getX(i);
    const py = pos.getY(i);
    const pz = pos.getZ(i);
    if (ny >= nx && ny >= nz) {
      uv.setXY(i, (px + width / 2) / width, (pz + depth / 2) / depth);
    } else if (nx >= nz) {
      uv.setXY(i, (pz + depth / 2) / depth, (py + height / 2) / height);
    } else {
      uv.setXY(i, (px + width / 2) / width, (py + height / 2) / height);
    }
  }
  uv.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

/** Pointed Gothic Fantasy Stone Archway (open passage along X or Z, solid walkway on top) */
export function createArchBlockGroup(
  axis: 'X' | 'Z',
  mat: THREE.Material,
  trimMat: THREE.Material,
): THREE.Group {
  const group = new THREE.Group();
  const pillarGeo = createBeveledBlockGeometry(0.24, 1.0, 0.98, 0.028);
  const lintelGeo = createBeveledBlockGeometry(1.0, 0.24, 1.0, 0.03);
  const keystoneGeo = createBeveledBlockGeometry(0.2, 0.18, 1.05, 0.02);

  const leftPillar = new THREE.Mesh(pillarGeo, mat);
  leftPillar.position.set(-0.38, 0, 0);
  leftPillar.castShadow = true;
  leftPillar.receiveShadow = true;

  const rightPillar = new THREE.Mesh(pillarGeo, mat);
  rightPillar.position.set(0.38, 0, 0);
  rightPillar.castShadow = true;
  rightPillar.receiveShadow = true;

  const lintel = new THREE.Mesh(lintelGeo, mat);
  lintel.position.set(0, 0.38, 0);
  lintel.castShadow = true;
  lintel.receiveShadow = true;

  const keystone = new THREE.Mesh(keystoneGeo, trimMat);
  keystone.position.set(0, 0.34, 0);
  keystone.castShadow = true;
  keystone.receiveShadow = true;

  const runeDotMat = new THREE.MeshStandardMaterial({
    color: 0xffdf8c,
    emissive: 0xe69f2e,
    emissiveIntensity: 0.75,
    roughness: 0.2,
  });
  [-0.528, 0.528].forEach((rz) => {
    const rune = new THREE.Mesh(new THREE.OctahedronGeometry(0.042, 0), runeDotMat);
    rune.position.set(0, 0.34, rz);
    group.add(rune);
  });

  const haunchGeo = new THREE.BoxGeometry(0.2, 0.2, 0.96);
  const h1 = new THREE.Mesh(haunchGeo, mat);
  h1.position.set(-0.24, 0.23, 0);
  h1.rotation.z = Math.PI / 5;
  const h2 = new THREE.Mesh(haunchGeo, mat);
  h2.position.set(0.24, 0.23, 0);
  h2.rotation.z = -Math.PI / 5;

  group.add(leftPillar, rightPillar, lintel, keystone, h1, h2);

  if (axis === 'X') {
    group.rotation.y = Math.PI / 2;
  }
  return group;
}

/** Tactile diorama block with overhanging mossy woodland turf cap */
export function createDioramaBlock(
  materialType: BlockMaterialType,
  mats: Record<string, THREE.Material>,
  beveledGeo: THREE.BufferGeometry,
  grassCapGeo: THREE.BufferGeometry,
): THREE.Object3D {
  if (materialType === 'grass') {
    const g = new THREE.Group();
    const base = new THREE.Mesh(beveledGeo, mats.grassBase);
    base.castShadow = true;
    base.receiveShadow = true;
    const cap = new THREE.Mesh(grassCapGeo, mats.grassCap);
    cap.position.y = 0.42;
    cap.castShadow = true;
    cap.receiveShadow = true;
    g.add(base, cap);
    return g;
  }

  const mat = mats[materialType] || mats.stone;
  const mesh = new THREE.Mesh(beveledGeo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/** Sculpted Miniature Fantasy Knight Hero: Sir Bram (beveled great-helm, curved ribbon plume, tassets, quartered shield, sheathed sword & auto-igniting torch!) */
export function createHeroModel(textures: ProceduralTextureSet, isSoftwareGl: boolean): HeroRig {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  // Calibrated PBR knight armor, heraldry & fabric materials
  const steelMat = new THREE.MeshStandardMaterial({
    color: 0xd8e1eb,
    roughness: 0.24,
    metalness: 0.84,
  });
  const darkSteelMat = new THREE.MeshStandardMaterial({
    color: 0x566273,
    roughness: 0.36,
    metalness: 0.74,
  });
  const visorInteriorMat = new THREE.MeshStandardMaterial({
    color: 0x151821,
    roughness: 0.92,
    metalness: 0.0,
  });
  const eyeGlowMat = new THREE.MeshStandardMaterial({
    color: 0xfff7dc,
    emissive: 0xffd76e,
    emissiveIntensity: 1.4,
    roughness: 0.12,
  });
  const goldTrimMat = new THREE.MeshStandardMaterial({
    color: 0xebb944,
    roughness: 0.22,
    metalness: 0.88,
  });
  const surcoatMat = new THREE.MeshStandardMaterial({
    color: 0x1e4d8f, // royal knight cobalt blue
    roughness: 0.82,
    metalness: 0.0,
  });
  const scarletMat = new THREE.MeshStandardMaterial({
    color: 0xc93038, // heraldic crimson plume & cape
    roughness: 0.76,
    metalness: 0.02,
  });
  const leatherMat = new THREE.MeshStandardMaterial({
    color: 0x633b22,
    roughness: 0.74,
    metalness: 0.06,
  });
  const woodMat = new THREE.MeshStandardMaterial({
    color: 0x7a4824,
    roughness: 0.82,
  });
  const lampBulbMat = new THREE.MeshStandardMaterial({
    color: 0xfff0a6,
    emissive: 0xff8c1a,
    emissiveIntensity: 2.3,
    roughness: 0.14,
    metalness: 0.05,
  });

  // 1. Armored Steel Sabatons & Articulated Greaves (chunky knight boots!)
  const makeFoot = (xOffset: number): THREE.Group => {
    const fg = new THREE.Group();
    fg.position.set(xOffset, 0.12, 0);
    const boot = new THREE.Mesh(createBeveledBlockGeometry(0.16, 0.11, 0.25, 0.036), steelMat);
    boot.position.set(0, -0.05, 0.04);
    boot.castShadow = true;
    const toeCap = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), goldTrimMat);
    toeCap.scale.set(0.95, 0.65, 0.9);
    toeCap.position.set(0, -0.06, 0.135);
    const kneeGuard = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.088, 0.065, 10), darkSteelMat);
    kneeGuard.position.set(0, 0.03, 0.01);
    fg.add(boot, toeCap, kneeGuard);
    return fg;
  };
  const leftFoot = makeFoot(-0.11);
  const rightFoot = makeFoot(0.11);
  bodyPivot.add(leftFoot, rightFoot);

  // 2. Layered Steel Cuirass, Royal Cobalt Tabard, Armored Tassets & Sheathed Sword
  const cuirass = new THREE.Mesh(new THREE.CylinderGeometry(0.185, 0.215, 0.28, 12), steelMat);
  cuirass.position.y = 0.28;
  cuirass.castShadow = true;
  bodyPivot.add(cuirass);

  // Front & back cobalt heraldic tabard cloth
  const tabard = new THREE.Mesh(createBeveledBlockGeometry(0.22, 0.28, 0.39, 0.025), surcoatMat);
  tabard.position.set(0, 0.25, 0);
  tabard.castShadow = true;
  bodyPivot.add(tabard);

  // Golden heraldic crest emblem on chest tabard
  const chestCrest = new THREE.Mesh(new THREE.OctahedronGeometry(0.052, 0), goldTrimMat);
  chestCrest.scale.set(1, 1.18, 0.4);
  chestCrest.position.set(0, 0.29, 0.2);
  bodyPivot.add(chestCrest);

  // Flared steel hip tassets (armored skirt plates!)
  [-0.175, 0.175].forEach((tx) => {
    const tasset = new THREE.Mesh(createBeveledBlockGeometry(0.11, 0.13, 0.24, 0.02), darkSteelMat);
    tasset.position.set(tx, 0.17, 0);
    tasset.rotation.z = tx > 0 ? 0.22 : -0.22;
    tasset.castShadow = true;
    bodyPivot.add(tasset);
  });

  // Studded leather sword belt + brass buckle
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.205, 0.215, 0.055, 14), leatherMat);
  belt.position.y = 0.21;
  bodyPivot.add(belt);

  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.072, 0.05), goldTrimMat);
  buckle.position.set(0, 0.21, 0.208);
  bodyPivot.add(buckle);

  // Miniature sheathed knight's broadsword strapped at left hip!
  const scabbardGroup = new THREE.Group();
  scabbardGroup.position.set(-0.22, 0.2, 0.04);
  scabbardGroup.rotation.x = 0.65;
  scabbardGroup.rotation.z = 0.18;
  const scabbard = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.018, 0.3, 8), leatherMat);
  scabbard.position.y = -0.14;
  const chape = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.06, 6), goldTrimMat);
  chape.rotation.x = Math.PI;
  chape.position.y = -0.31;
  const crossguard = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.022, 0.028), goldTrimMat);
  crossguard.position.y = 0.01;
  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.018, 0.08, 8), scarletMat);
  grip.position.y = 0.055;
  const pommel = new THREE.Mesh(new THREE.OctahedronGeometry(0.028, 0), goldTrimMat);
  pommel.position.y = 0.105;
  scabbardGroup.add(scabbard, chape, crossguard, grip, pommel);
  bodyPivot.add(scabbardGroup);

  // 3. Fluttering Scarlet Knight's Cape
  const capeGroup = new THREE.Group();
  capeGroup.position.set(0, 0.4, -0.15);
  bodyPivot.add(capeGroup);

  const capeShape = new THREE.Shape();
  capeShape.moveTo(-0.16, 0);
  capeShape.lineTo(0.16, 0);
  capeShape.lineTo(0.22, -0.31);
  capeShape.lineTo(0, -0.35);
  capeShape.lineTo(-0.22, -0.31);
  capeShape.closePath();
  const capeMesh = new THREE.Mesh(
    new THREE.ExtrudeGeometry(capeShape, { depth: 0.022, bevelEnabled: false }),
    scarletMat,
  );
  capeMesh.position.set(0, 0, -0.02);
  capeMesh.rotation.x = 0.22;
  capeMesh.castShadow = true;
  capeGroup.add(capeMesh);

  // 4. Layered Flared Steel Pauldrons & Articulated Gauntlet Arms
  const makeArm = (side: number): THREE.Group => {
    const ag = new THREE.Group();
    ag.position.set(side * 0.23, 0.37, 0);

    const pauldronUpper = new THREE.Mesh(new THREE.SphereGeometry(0.112, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.65), steelMat);
    pauldronUpper.scale.set(1.12, 0.92, 1.12);
    pauldronUpper.position.y = 0.01;
    pauldronUpper.castShadow = true;

    const pauldronRim = new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.016, 8, 16), goldTrimMat);
    pauldronRim.rotation.x = Math.PI / 2;
    pauldronRim.position.y = -0.02;

    const vambrace = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.058, 0.14, 10), darkSteelMat);
    vambrace.position.set(side * 0.032, -0.11, 0.015);
    vambrace.rotation.z = side * 0.26;

    const gauntlet = new THREE.Mesh(createBeveledBlockGeometry(0.095, 0.095, 0.1, 0.025), steelMat);
    gauntlet.position.set(side * 0.058, -0.185, 0.03);
    gauntlet.castShadow = true;

    ag.add(pauldronUpper, pauldronRim, vambrace, gauntlet);
    return ag;
  };
  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);
  bodyPivot.add(leftArm, rightArm);

  // 5. Classic Medieval Knight's Auto-Torch held cleanly in Right Gauntlet (only shown in dark vaults/twilight!)
  const torchGroup = new THREE.Group();
  torchGroup.position.set(0.06, -0.185, 0.09);
  torchGroup.rotation.x = 0.45;
  rightArm.add(torchGroup);

  const torchHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.018, 0.34, 8), woodMat);
  torchHandle.position.y = 0.08;
  const torchCup = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.032, 0.075, 8), darkSteelMat);
  torchCup.position.y = 0.25;
  const torchFlame = new THREE.Mesh(new THREE.OctahedronGeometry(0.072, 0), lampBulbMat);
  torchFlame.scale.set(0.82, 1.48, 0.82);
  torchFlame.position.y = 0.35;
  torchGroup.add(torchHandle, torchCup, torchFlame);

  // Soft warm volumetric torch glow halo + Spot/Point lights (active ONLY when torch is lit!)
  const coneGeo = new THREE.SphereGeometry(0.24, 12, 10);
  const coneMat = new THREE.MeshBasicMaterial({
    color: 0xffc666,
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const lampCone = new THREE.Mesh(coneGeo, coneMat);
  lampCone.position.y = 0.36;
  torchGroup.add(lampCone);

  const lampLight = new THREE.SpotLight(0xffcf78, isSoftwareGl ? 3.8 : 5.4, 8.2, Math.PI / 3.4, 0.72, 1.45);
  lampLight.position.set(0, 0.38, 0.05);
  const lampTarget = new THREE.Object3D();
  lampTarget.position.set(0, 0.05, 3.0);
  torchGroup.add(lampTarget);
  lampLight.target = lampTarget;
  torchGroup.add(lampLight);

  const lampAmbient = new THREE.PointLight(0xffb854, 2.2, 4.4, 1.6);
  lampAmbient.position.set(0, 0.4, 0.12);
  torchGroup.add(lampAmbient);

  // 6. Heavy Adventurer Pack + Quartered Heraldic Heater Shield (explaining why Sir Bram can't jump!)
  const backpackGroup = new THREE.Group();
  backpackGroup.position.set(0, 0.3, -0.23);
  bodyPivot.add(backpackGroup);

  const packBody = new THREE.Mesh(createBeveledBlockGeometry(0.3, 0.27, 0.17, 0.04), leatherMat);
  packBody.castShadow = true;
  backpackGroup.add(packBody);

  const bedroll = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.34, 12), surcoatMat);
  bedroll.rotation.z = Math.PI / 2;
  bedroll.position.set(0, 0.17, 0);
  bedroll.castShadow = true;
  backpackGroup.add(bedroll);

  // Quartered Royal Cobalt & Crimson Heater Shield strapped onto the pack!
  const shieldShape = new THREE.Shape();
  shieldShape.moveTo(-0.18, 0.19);
  shieldShape.lineTo(0.18, 0.19);
  shieldShape.lineTo(0.18, -0.02);
  shieldShape.quadraticCurveTo(0.145, -0.17, 0, -0.24);
  shieldShape.quadraticCurveTo(-0.145, -0.17, -0.18, -0.02);
  shieldShape.closePath();

  const shieldGeo = new THREE.ExtrudeGeometry(shieldShape, {
    depth: 0.04,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.015,
    bevelSegments: 2,
  });
  const shieldFace = new THREE.Mesh(shieldGeo, surcoatMat);
  shieldFace.position.set(0, 0.0, -0.135);
  shieldFace.castShadow = true;
  backpackGroup.add(shieldFace);

  // Heraldic crimson quarter panels & gilded cross on shield face
  const q1 = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.16, 0.015), scarletMat);
  q1.position.set(-0.08, 0.09, -0.142);
  const q2 = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.15, 0.015), scarletMat);
  q2.position.set(0.075, -0.07, -0.142);
  const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.38, 0.022), goldTrimMat);
  crossV.position.set(0, -0.01, -0.146);
  const crossH = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.042, 0.022), goldTrimMat);
  crossH.position.set(0, 0.02, -0.146);
  const shieldBoss = new THREE.Mesh(new THREE.OctahedronGeometry(0.056, 0), goldTrimMat);
  shieldBoss.scale.set(1, 1.15, 0.45);
  shieldBoss.position.set(0, 0.02, -0.16);
  backpackGroup.add(q1, q2, crossV, crossH, shieldBoss);

  // 7. Sculpted Beveled Knight's Great-Helm + Angled Visor Ridge + Curved Ribbon Scarlet Plume!
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.55, 0.02);
  bodyPivot.add(headGroup);

  // Faceted octagonal medieval helm crown & tapered cheek guard (not a plain sphere!)
  const helmLower = new THREE.Mesh(new THREE.CylinderGeometry(0.242, 0.215, 0.22, 10), steelMat);
  helmLower.position.set(0, 0.02, 0);
  helmLower.castShadow = true;
  headGroup.add(helmLower);

  const helmCrown = new THREE.Mesh(new THREE.SphereGeometry(0.242, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.52), steelMat);
  helmCrown.scale.set(1.0, 0.82, 1.04);
  helmCrown.position.set(0, 0.125, 0);
  helmCrown.castShadow = true;
  headGroup.add(helmCrown);

  // Center raised helm ridge running front-to-back
  const helmRidge = new THREE.Mesh(createBeveledBlockGeometry(0.055, 0.07, 0.42, 0.014), goldTrimMat);
  helmRidge.position.set(0, 0.285, 0);
  headGroup.add(helmRidge);

  // Brass riveted crown band & gorget neck trim
  const helmBand = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.02, 8, 20), goldTrimMat);
  helmBand.rotation.x = Math.PI / 2;
  helmBand.position.set(0, 0.12, 0);
  headGroup.add(helmBand);

  // Sculpted angled visor brow & dark visor opening with warm gleaming eyes
  const visorBrow = new THREE.Mesh(createBeveledBlockGeometry(0.36, 0.065, 0.14, 0.018), goldTrimMat);
  visorBrow.position.set(0, 0.088, 0.205);
  visorBrow.rotation.x = 0.16;
  headGroup.add(visorBrow);

  const visorCheek = new THREE.Mesh(createBeveledBlockGeometry(0.32, 0.072, 0.11, 0.018), darkSteelMat);
  visorCheek.position.set(0, -0.052, 0.195);
  headGroup.add(visorCheek);

  const visorSlit = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.092, 0.07), visorInteriorMat);
  visorSlit.position.set(0, 0.018, 0.215);
  headGroup.add(visorSlit);

  // Expressive warm knight eyes gleaming inside the visor shadow
  [-0.064, 0.064].forEach((ex) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 8), eyeGlowMat);
    eye.scale.set(0.85, 1.28, 0.45);
    eye.position.set(ex, 0.018, 0.252);
    headGroup.add(eye);
  });

  // Sculpted Flowing Curved Ribbon Scarlet Plume (replaces sphere-puffs!)
  const plumeGroup = new THREE.Group();
  plumeGroup.position.set(0, 0.31, -0.01);
  headGroup.add(plumeGroup);

  const plumeSocket = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.058, 0.075, 8), goldTrimMat);
  plumeGroup.add(plumeSocket);

  const plumeShape = new THREE.Shape();
  plumeShape.moveTo(0.03, 0.02);
  plumeShape.quadraticCurveTo(0.08, 0.24, -0.1, 0.27);
  plumeShape.quadraticCurveTo(-0.34, 0.28, -0.4, -0.08);
  plumeShape.quadraticCurveTo(-0.32, -0.18, -0.25, -0.06);
  plumeShape.quadraticCurveTo(-0.22, 0.12, -0.06, 0.12);
  plumeShape.quadraticCurveTo(-0.02, 0.08, -0.03, 0.02);
  plumeShape.closePath();

  const plumeGeo = new THREE.ExtrudeGeometry(plumeShape, {
    depth: 0.065,
    bevelEnabled: true,
    bevelThickness: 0.022,
    bevelSize: 0.018,
    bevelSegments: 2,
  });
  plumeGeo.rotateY(Math.PI / 2);
  plumeGeo.translate(-0.032, 0, 0);
  const plumeRibbon = new THREE.Mesh(plumeGeo, scarletMat);
  plumeRibbon.castShadow = true;
  plumeGroup.add(plumeRibbon);

  // 8. Pluckable Glowing Runestone carried overhead when Sir Bram plucks a Runestone Sprout!
  const heldRunestone = createRunestoneModel();
  heldRunestone.position.set(0, 0.96, 0.08);
  heldRunestone.visible = false;
  bodyPivot.add(heldRunestone);

  // 9. Miniature Gleaming Lost Crown hoisted proudly overhead during Victory Celebration!
  const victoryCrown = createHoistedCrownModel();
  victoryCrown.position.set(0, 1.02, 0.04);
  victoryCrown.visible = false;
  bodyPivot.add(victoryCrown);

  // Soft grounded contact shadow
  const shadowMat = new THREE.MeshBasicMaterial({
    map: textures.contactShadow,
    transparent: true,
    opacity: 0.54,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const contactShadow = new THREE.Mesh(new THREE.PlaneGeometry(0.74, 0.74), shadowMat);
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.025;
  root.add(contactShadow);

  // Subtle silhouette indicator when occluded behind walls or inside archways
  const haloMat = new THREE.MeshBasicMaterial({
    color: 0xffe07d,
    transparent: true,
    opacity: 0.0,
    depthTest: false,
    depthWrite: false,
  });
  const occlusionHalo = new THREE.Mesh(new THREE.RingGeometry(0.25, 0.32, 24), haloMat);
  occlusionHalo.position.y = 0.5;
  occlusionHalo.renderOrder = 20;
  root.add(occlusionHalo);

  return {
    root,
    bodyPivot,
    headGroup,
    plumeGroup,
    capeGroup,
    backpackGroup,
    torchGroup,
    torchFlame,
    heldRunestone,
    victoryCrown,
    leftFoot,
    rightFoot,
    leftArm,
    rightArm,
    lampCone,
    lampBulbMat,
    lampLight,
    lampAmbient,
    contactShadow,
    occlusionHalo,
  };
}

/** Throwable Glowing Arcane Runestone (Sir Bram's puzzle projectile!) */
export function createRunestoneModel(): THREE.Group {
  const g = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0x45536b,
    roughness: 0.65,
    metalness: 0.18,
  });
  const runeMat = new THREE.MeshStandardMaterial({
    color: 0x6ceeff,
    emissive: 0x22c8f0,
    emissiveIntensity: 1.4,
    roughness: 0.16,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xf2c44d,
    roughness: 0.24,
    metalness: 0.85,
  });

  const core = new THREE.Mesh(new THREE.DodecahedronGeometry(0.16, 0), stoneMat);
  core.castShadow = true;
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.165, 0.022, 8, 16), goldMat);
  const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.095, 0), runeMat);
  gem.position.y = 0.02;
  g.add(core, band, gem);
  return g;
}

/** Compact Jewel-Studded Crown hoisted overhead by Sir Bram on Stage Clear */
function createHoistedCrownModel(): THREE.Group {
  const spinner = new THREE.Group();
  const velvetMat = new THREE.MeshStandardMaterial({ color: 0xa8202c, roughness: 0.88 });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xffd24a,
    emissive: 0xd98a12,
    emissiveIntensity: 0.48,
    roughness: 0.18,
    metalness: 0.9,
    side: THREE.DoubleSide,
  });
  const rubyMat = new THREE.MeshStandardMaterial({ color: 0xff2e58, emissive: 0xcc1438, emissiveIntensity: 0.9 });
  const sapphireMat = new THREE.MeshStandardMaterial({ color: 0x36c8ff, emissive: 0x1680cc, emissiveIntensity: 0.9 });

  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), velvetMat);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.19, 0.13, 14, 1, true), goldMat);
  spinner.add(cap, band);

  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const spire = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.18, 4), goldMat);
    spire.position.set(Math.cos(a) * 0.21, 0.11, Math.sin(a) * 0.21);
    const jewel = new THREE.Mesh(new THREE.OctahedronGeometry(0.036, 0), i % 2 === 0 ? rubyMat : sapphireMat);
    jewel.position.set(Math.cos(a) * 0.22, 0, Math.sin(a) * 0.22);
    spinner.add(spire, jewel);
  }
  return spinner;
}

/** Crisp 3D Hover Selection Halo shown around interactive Rune Blocks, Lifts, Wheels & Chests */
export function createSelectionRingModel(): THREE.Group {
  const g = new THREE.Group();
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0xffe066,
    transparent: true,
    opacity: 0.85,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.56, 0.68, 24), ringMat);
  ring.rotation.x = -Math.PI / 2;
  g.add(ring);
  g.visible = false;
  return g;
}

/** Openable Iron-Banded Fantasy Treasure Chest with Hinged Lid & Golden Light Beam */
export function createChestModel(): ChestRig {
  const root = new THREE.Group();

  const oakMat = new THREE.MeshStandardMaterial({ color: 0x7d4522, roughness: 0.74 });
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x454a57, roughness: 0.38, metalness: 0.75 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xf2c44d, roughness: 0.22, metalness: 0.88 });
  const lockMat = new THREE.MeshStandardMaterial({
    color: 0xffd75e,
    emissive: 0xffa81c,
    emissiveIntensity: 0.55,
    roughness: 0.22,
    metalness: 0.82,
  });

  const baseBox = new THREE.Mesh(createBeveledBlockGeometry(0.62, 0.32, 0.44, 0.03), oakMat);
  baseBox.position.y = 0.16;
  baseBox.castShadow = true;
  baseBox.receiveShadow = true;
  root.add(baseBox);

  [-0.22, 0.22].forEach((bx) => {
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.33, 0.46), ironMat);
    band.position.set(bx, 0.165, 0);
    root.add(band);
  });

  const goldBed = new THREE.Mesh(
    new THREE.BoxGeometry(0.54, 0.04, 0.36),
    new THREE.MeshStandardMaterial({
      color: 0xffd24c,
      emissive: 0xffae1f,
      emissiveIntensity: 0.9,
      roughness: 0.25,
    }),
  );
  goldBed.position.y = 0.29;
  root.add(goldBed);

  const lidPivot = new THREE.Group();
  lidPivot.position.set(0, 0.31, -0.21);
  root.add(lidPivot);

  const lidVault = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.22, 0.62, 14, 1, false, 0, Math.PI),
    oakMat,
  );
  lidVault.rotation.z = Math.PI / 2;
  lidVault.position.set(0, 0, 0.21);
  lidVault.castShadow = true;
  lidPivot.add(lidVault);

  [-0.22, 0.22].forEach((bx) => {
    const lidBand = new THREE.Mesh(
      new THREE.CylinderGeometry(0.228, 0.228, 0.06, 14, 1, false, 0, Math.PI),
      ironMat,
    );
    lidBand.rotation.z = Math.PI / 2;
    lidBand.position.set(bx, 0, 0.21);
    lidPivot.add(lidBand);
  });

  const clasp = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.13, 0.06), lockMat);
  clasp.position.set(0, -0.02, 0.43);
  lidPivot.add(clasp);

  const keyhole = new THREE.Mesh(new THREE.OctahedronGeometry(0.036, 0), goldMat);
  keyhole.position.set(0, -0.02, 0.465);
  lidPivot.add(keyhole);

  const beamGeo = new THREE.ConeGeometry(0.42, 1.35, 16, 1, true);
  beamGeo.translate(0, 0.68, 0);
  const beamMat = new THREE.MeshBasicMaterial({
    color: 0xffe484,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  });
  const glowBeam = new THREE.Mesh(beamGeo, beamMat);
  glowBeam.position.y = 0.28;
  root.add(glowBeam);

  return { root, lidPivot, glowBeam, lockMat };
}

/** Radiant Faceted Arcane Relic Gem */
export function createGemModel(index: number, isSoftwareGl: boolean): THREE.Group {
  const group = new THREE.Group();
  const palette = [0x2ee6a6, 0x38d9ff, 0xc973ff];
  const color = palette[index % palette.length];

  const gemMat = new THREE.MeshPhysicalMaterial({
    color,
    emissive: color,
    emissiveIntensity: 0.38,
    roughness: 0.1,
    metalness: 0.12,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
    transmission: isSoftwareGl ? 0 : 0.25,
    ior: 1.8,
  });

  const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.26, 0), gemMat);
  crystal.scale.set(0.95, 1.32, 0.95);
  crystal.position.y = 0.48;
  crystal.castShadow = true;
  group.add(crystal);

  const ringMat = new THREE.MeshStandardMaterial({
    color: 0xffd764,
    roughness: 0.22,
    metalness: 0.88,
  });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.022, 8, 24), ringMat);
  ring.position.y = 0.48;
  ring.rotation.x = Math.PI / 3;
  group.add(ring);

  return group;
}

/** Knight's Stage Goal: Jewel-Studded Lost Crown of the Realm hovering above a Crimson Velvet Cushion Dais! */
export function createRelicModel(): THREE.Group {
  const group = new THREE.Group();

  const daisMat = new THREE.MeshStandardMaterial({ color: 0xd9cbb0, roughness: 0.68, metalness: 0.05 });
  const dais = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.48, 0.14, 8), daisMat);
  dais.position.y = 0.07;
  dais.receiveShadow = true;
  group.add(dais);

  // Plush Royal Crimson Velvet Cushion on the dais
  const velvetMat = new THREE.MeshStandardMaterial({ color: 0xa8202c, roughness: 0.88, metalness: 0.0 });
  const cushion = new THREE.Mesh(createBeveledBlockGeometry(0.5, 0.14, 0.5, 0.045), velvetMat);
  cushion.position.y = 0.2;
  cushion.castShadow = true;
  group.add(cushion);

  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xffd24a,
    emissive: 0xd98a12,
    emissiveIntensity: 0.42,
    roughness: 0.18,
    metalness: 0.9,
  });
  // Corner gold tassels on the velvet cushion
  [
    [-0.24, -0.24],
    [0.24, -0.24],
    [-0.24, 0.24],
    [0.24, 0.24],
  ].forEach(([tx, tz]) => {
    const tassel = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 6), goldMat);
    tassel.position.set(tx, 0.18, tz);
    group.add(tassel);
  });

  // Subtle vertical golden beacon column so players immediately spot the Lost Crown
  const beaconGeo = new THREE.CylinderGeometry(0.18, 0.34, 2.7, 16, 1, true);
  beaconGeo.translate(0, 1.45, 0);
  const beaconMat = new THREE.MeshBasicMaterial({
    color: 0xffe48c,
    transparent: true,
    opacity: 0.12,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  });
  const beacon = new THREE.Mesh(beaconGeo, beaconMat);
  beacon.name = 'relicBeacon';
  group.add(beacon);

  const rubyMat = new THREE.MeshPhysicalMaterial({
    color: 0xff2e58,
    emissive: 0xcc1438,
    emissiveIntensity: 0.85,
    roughness: 0.1,
    clearcoat: 1.0,
  });
  const sapphireMat = new THREE.MeshPhysicalMaterial({
    color: 0x36c8ff,
    emissive: 0x1680cc,
    emissiveIntensity: 0.85,
    roughness: 0.1,
    clearcoat: 1.0,
  });
  const emeraldMat = new THREE.MeshPhysicalMaterial({
    color: 0x2ee698,
    emissive: 0x129960,
    emissiveIntensity: 0.85,
    roughness: 0.1,
    clearcoat: 1.0,
  });

  // Hovering Royal Golden Crown Spinner
  const spinner = new THREE.Group();
  spinner.name = 'relicSpinner';
  spinner.position.y = 0.66;

  // Inner royal velvet cap inside the crown
  const innerCap = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), velvetMat);
  innerCap.position.y = -0.02;
  spinner.add(innerCap);

  // Heavy gilded crown circlet band
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.23, 0.16, 16, 1, true), goldMat);
  band.material = new THREE.MeshStandardMaterial({
    color: 0xffd24a,
    emissive: 0xd98a12,
    emissiveIntensity: 0.42,
    roughness: 0.18,
    metalness: 0.9,
    side: THREE.DoubleSide,
  });
  band.castShadow = true;
  spinner.add(band);

  const lowerRim = new THREE.Mesh(new THREE.TorusGeometry(0.235, 0.026, 8, 24), goldMat);
  lowerRim.rotation.x = Math.PI / 2;
  lowerRim.position.y = -0.07;
  spinner.add(lowerRim);

  // 6 regal fleur-de-lis crown spires + alternating ruby/sapphire/emerald jewels!
  const jewelMats = [rubyMat, sapphireMat, emeraldMat];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const sx = Math.cos(a) * 0.255;
    const sz = Math.sin(a) * 0.255;

    const spire = new THREE.Mesh(new THREE.ConeGeometry(0.068, 0.22, 4), goldMat);
    spire.position.set(sx, 0.14, sz);
    spire.rotation.y = -a;
    spire.castShadow = true;
    spinner.add(spire);

    const pearl = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 6), goldMat);
    pearl.position.set(sx, 0.255, sz);
    spinner.add(pearl);

    const jewel = new THREE.Mesh(new THREE.OctahedronGeometry(0.048, 0), jewelMats[i % 3]);
    jewel.position.set(Math.cos(a) * 0.265, 0.0, Math.sin(a) * 0.265);
    spinner.add(jewel);
  }

  // Crown apex golden orb & cross finial
  const apexOrb = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), goldMat);
  apexOrb.position.y = 0.23;
  const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.12, 0.028), goldMat);
  crossV.position.y = 0.32;
  const crossH = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.028, 0.028), goldMat);
  crossH.position.y = 0.34;
  spinner.add(apexOrb, crossV, crossH);

  group.add(spinner);
  return group;
}

export function createCoinModel(): THREE.Group {
  const group = new THREE.Group();
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xffd23f,
    emissive: 0xd98a00,
    emissiveIntensity: 0.2,
    roughness: 0.2,
    metalness: 0.85,
  });
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.055, 16), goldMat);
  disc.rotation.x = Math.PI / 2;
  disc.position.y = 0.36;
  disc.castShadow = true;

  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.135, 0.02, 8, 16), goldMat);
  rim.position.y = 0.36;

  group.add(disc, rim);
  return group;
}

export function createSproutModel(reward: 'coins' | 'gem' | 'runestone'): THREE.Group {
  const group = new THREE.Group();

  const moundMat = new THREE.MeshStandardMaterial({ color: 0x5c3f2b, roughness: 0.92 });
  const mound = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 8), moundMat);
  mound.scale.set(1.15, 0.42, 1.15);
  mound.position.y = 0.04;
  group.add(mound);

  const isGem = reward === 'gem';
  const isRune = reward === 'runestone';
  const leafMat = new THREE.MeshStandardMaterial({
    color: isGem ? 0x3de0b4 : isRune ? 0x4ca8e8 : 0x52bd6e,
    emissive: isGem ? 0x168068 : isRune ? 0x16528a : 0x104020,
    emissiveIntensity: isGem ? 0.38 : isRune ? 0.36 : 0.15,
    roughness: 0.45,
  });

  const foliage = new THREE.Group();
  foliage.name = 'sproutLeaves';
  foliage.position.y = 0.08;
  for (let i = 0; i < 4; i++) {
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), leafMat);
    leaf.scale.set(0.65, 1.65, 0.35);
    const angle = (i * Math.PI) / 2 + 0.4;
    leaf.position.set(Math.cos(angle) * 0.09, 0.14, Math.sin(angle) * 0.09);
    leaf.rotation.y = -angle;
    leaf.rotation.z = -0.55;
    leaf.castShadow = true;
    foliage.add(leaf);
  }

  if (isRune) {
    const stone = createRunestoneModel();
    stone.scale.setScalar(0.75);
    stone.position.y = 0.19;
    foliage.add(stone);
  } else {
    const bud = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.075, 0),
      new THREE.MeshStandardMaterial({
        color: isGem ? 0x7affea : 0xffe46b,
        emissive: isGem ? 0x2de6c4 : 0xffb830,
        emissiveIntensity: 0.9,
        roughness: 0.22,
      }),
    );
    bud.position.y = 0.24;
    foliage.add(bud);
  }

  group.add(foliage);
  return group;
}

export function createLadderModel(height: number, facing: CardinalDir): THREE.Group {
  const group = new THREE.Group();

  const railMat = new THREE.MeshStandardMaterial({ color: 0x7a4a28, roughness: 0.78 });
  const rungMat = new THREE.MeshStandardMaterial({ color: 0xa86e3e, roughness: 0.72 });
  const ropeMat = new THREE.MeshStandardMaterial({ color: 0xd9c396, roughness: 0.9 });

  const railGeo = new THREE.CylinderGeometry(0.042, 0.046, height + 0.12, 8);
  [-0.22, 0.22].forEach((rx) => {
    const rail = new THREE.Mesh(railGeo, railMat);
    rail.position.set(rx, height / 2 + 0.04, 0);
    rail.castShadow = true;
    group.add(rail);
  });

  const rungCount = Math.max(3, Math.round(height * 3.5));
  const rungGeo = new THREE.CylinderGeometry(0.032, 0.032, 0.48, 8);
  rungGeo.rotateZ(Math.PI / 2);

  for (let i = 0; i < rungCount; i++) {
    const ry = 0.22 + (i / (rungCount - 1)) * (height - 0.34);
    const rung = new THREE.Mesh(rungGeo, rungMat);
    rung.position.set(0, ry, 0.015);
    rung.castShadow = true;
    group.add(rung);

    if (i === 0 || i === rungCount - 1) {
      [-0.22, 0.22].forEach((rx) => {
        const knot = new THREE.Mesh(new THREE.TorusGeometry(0.048, 0.014, 6, 10), ropeMat);
        knot.position.set(rx, ry, 0.01);
        group.add(knot);
      });
    }
  }

  const rotMap: Record<CardinalDir, number> = {
    S: 0,
    N: Math.PI,
    E: Math.PI / 2,
    W: -Math.PI / 2,
  };
  group.rotation.y = rotMap[facing];

  return group;
}

export function createLiftRailsModel(x: number, z: number, lowY: number, highY: number, color: 'azure' | 'amber'): THREE.Group {
  const group = new THREE.Group();
  const height = highY - lowY + 0.95;
  const railMat = new THREE.MeshStandardMaterial({ color: 0x8f7342, roughness: 0.35, metalness: 0.72 });
  const capMat = new THREE.MeshStandardMaterial({
    color: color === 'azure' ? 0x6ceeff : 0xffd76e,
    emissive: color === 'azure' ? 0x22b8e6 : 0xe08a18,
    emissiveIntensity: 0.75,
    roughness: 0.2,
  });

  const railGeo = new THREE.CylinderGeometry(0.036, 0.036, height, 8);
  const corners = [
    [-0.48, -0.48],
    [0.48, -0.48],
    [-0.48, 0.48],
    [0.48, 0.48],
  ];
  for (const [cx, cz] of corners) {
    const rail = new THREE.Mesh(railGeo, railMat);
    rail.position.set(x + cx, lowY - 0.9 + height / 2, z + cz);
    group.add(rail);

    const marker = new THREE.Mesh(new THREE.OctahedronGeometry(0.055, 0), capMat);
    marker.position.set(x + cx, highY + 0.06, z + cz);
    group.add(marker);
  }
  return group;
}

export function createSliderTrackModel(
  startX: number,
  startZ: number,
  endX: number,
  endZ: number,
  topY: number,
  color: 'amber' | 'azure',
): THREE.Group {
  const group = new THREE.Group();
  const dx = endX - startX;
  const dz = endZ - startZ;
  const len = Math.hypot(dx, dz) + 0.82;
  const midX = (startX + endX) / 2;
  const midZ = (startZ + endZ) / 2;
  const angle = Math.atan2(dx, dz);

  const railMat = new THREE.MeshStandardMaterial({ color: 0xb08b46, roughness: 0.32, metalness: 0.78 });
  const glowMat = new THREE.MeshStandardMaterial({
    color: color === 'amber' ? 0xffd76e : 0x6ceeff,
    emissive: color === 'amber' ? 0xd98614 : 0x1ea8d9,
    emissiveIntensity: 0.65,
    roughness: 0.25,
  });

  const track = new THREE.Group();
  track.position.set(midX, topY - 0.26, midZ);
  track.rotation.y = angle;

  [-0.36, 0.36].forEach((rx) => {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.1, len), railMat);
    rail.position.set(rx, 0, 0);
    track.add(rail);
  });

  const strip = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.05, len - 0.2), glowMat);
  strip.position.y = -0.02;
  track.add(strip);

  [-len / 2, len / 2].forEach((ez) => {
    const stop = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.14, 0.1), railMat);
    stop.position.set(0, 0.02, ez);
    track.add(stop);
  });

  group.add(track);
  return group;
}

export function createRuneConduitModel(
  path: Array<{ x: number; y: number; z: number }>,
  color: 'azure' | 'amber',
): { group: THREE.Group; nodeMats: THREE.MeshStandardMaterial[] } {
  const group = new THREE.Group();
  const nodeMats: THREE.MeshStandardMaterial[] = [];
  const accentHex = color === 'azure' ? 0x5be8ff : 0xffcc52;
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0x736044,
    roughness: 0.45,
    metalness: 0.6,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  for (let i = 0; i < path.length - 1; i++) {
    const a = path[i];
    const b = path[i + 1];
    const dx = b.x - a.x;
    const dz = b.z - a.z;
    const dist = Math.hypot(dx, dz);
    const angle = Math.atan2(dx, dz);

    const subSteps = 2;
    for (let s = 0; s < subSteps; s++) {
      const t = (s + 0.5) / subSteps;
      const px = a.x + dx * t;
      const py = Math.max(a.y, b.y) + 0.025;
      const pz = a.z + dz * t;

      const mat = new THREE.MeshStandardMaterial({
        color: accentHex,
        emissive: accentHex,
        emissiveIntensity: 0.35,
        roughness: 0.25,
        metalness: 0.2,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      });
      nodeMats.push(mat);

      const segGroup = new THREE.Group();
      segGroup.position.set(px, py, pz);
      segGroup.rotation.y = angle;

      const channel = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.02, dist / subSteps + 0.04), trimMat);
      const glow = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.028, dist / subSteps - 0.05), mat);
      glow.position.y = 0.008;
      segGroup.add(channel, glow);
      group.add(segGroup);
    }
  }

  return { group, nodeMats };
}

export function createTurnstileWheelModel(color: 'amber' | 'azure'): THREE.Group {
  const group = new THREE.Group();
  const accentHex = color === 'amber' ? 0xf5a623 : 0x33c3f0;

  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xe5b84b,
    roughness: 0.26,
    metalness: 0.82,
  });
  const handleMat = new THREE.MeshStandardMaterial({
    color: accentHex,
    emissive: accentHex,
    emissiveIntensity: 0.45,
    roughness: 0.28,
    metalness: 0.25,
  });

  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.35, 12), brassMat);
  post.position.y = 0.17;
  post.castShadow = true;
  group.add(post);

  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.048, 10, 24), brassMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.36;
  rim.castShadow = true;
  group.add(rim);

  for (let i = 0; i < 4; i++) {
    const angle = (i * Math.PI) / 2;
    const spoke = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.66, 8), brassMat);
    spoke.rotation.z = Math.PI / 2;
    spoke.rotation.y = angle;
    spoke.position.y = 0.36;
    group.add(spoke);

    const knob = new THREE.Mesh(new THREE.OctahedronGeometry(0.075, 0), handleMat);
    knob.position.set(Math.cos(angle) * 0.38, 0.36, Math.sin(angle) * 0.38);
    knob.castShadow = true;
    group.add(knob);
  }

  const gemCap = new THREE.Mesh(new THREE.OctahedronGeometry(0.12, 0), handleMat);
  gemCap.position.y = 0.46;
  group.add(gemCap);

  return group;
}

export function createSwitchModel(color: 'azure' | 'amber', style: 'plate' | 'lever'): THREE.Group {
  const group = new THREE.Group();
  const accentHex = color === 'azure' ? 0x38d9ff : 0xffb838;

  const baseMat = new THREE.MeshStandardMaterial({ color: 0x4f4e52, roughness: 0.68, metalness: 0.24 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xdcb14d, roughness: 0.26, metalness: 0.82 });
  const glowMat = new THREE.MeshStandardMaterial({
    color: accentHex,
    emissive: accentHex,
    emissiveIntensity: 0.65,
    roughness: 0.24,
    metalness: 0.3,
  });

  if (style === 'plate') {
    const frame = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.43, 0.07, 8), baseMat);
    frame.position.y = 0.035;
    frame.receiveShadow = true;
    const brassRing = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.022, 8, 8), brassMat);
    brassRing.rotation.x = Math.PI / 2;
    brassRing.position.y = 0.072;
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.3, 0.08, 8), glowMat);
    pad.name = 'switchPad';
    pad.position.y = 0.08;
    pad.castShadow = true;
    group.add(frame, brassRing, pad);
  } else {
    const pedestal = new THREE.Mesh(createBeveledBlockGeometry(0.42, 0.2, 0.42, 0.04), baseMat);
    pedestal.position.y = 0.1;
    pedestal.castShadow = true;
    const armPivot = new THREE.Group();
    armPivot.name = 'leverArm';
    armPivot.position.y = 0.18;
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.42, 8), brassMat);
    rod.position.y = 0.2;
    const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.1, 0), glowMat);
    orb.position.y = 0.44;
    armPivot.add(rod, orb);
    armPivot.rotation.z = 0.42;
    group.add(pedestal, armPivot);
  }

  return group;
}

export function createGolemModel(): GolemRig {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x626b7e, roughness: 0.78, metalness: 0.12 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0xc99c47, roughness: 0.3, metalness: 0.78 });
  const visorMat = new THREE.MeshStandardMaterial({
    color: 0xffd15c,
    emissive: 0xff9a1a,
    emissiveIntensity: 1.7,
    roughness: 0.15,
  });

  const footGeo = createBeveledBlockGeometry(0.18, 0.14, 0.24, 0.025);
  const leftFoot = new THREE.Mesh(footGeo, stoneMat);
  leftFoot.position.set(-0.14, 0.07, 0);
  leftFoot.castShadow = true;

  const rightFoot = new THREE.Mesh(footGeo, stoneMat);
  rightFoot.position.set(0.14, 0.07, 0);
  rightFoot.castShadow = true;
  root.add(leftFoot, rightFoot);

  const torso = new THREE.Mesh(createBeveledBlockGeometry(0.46, 0.42, 0.36, 0.05), stoneMat);
  torso.position.y = 0.34;
  torso.castShadow = true;
  body.add(torso);

  [-0.25, 0.25].forEach((sx) => {
    const pauldron = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), trimMat);
    pauldron.scale.set(1.0, 0.78, 1.0);
    pauldron.position.set(sx, 0.46, 0);
    pauldron.castShadow = true;
    body.add(pauldron);
  });

  const helm = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.22, 8), stoneMat);
  helm.position.y = 0.62;
  helm.castShadow = true;
  body.add(helm);

  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.065, 0.05), visorMat);
  visor.position.set(0, 0.61, 0.175);
  body.add(visor);

  const crown = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.022, 6, 16), trimMat);
  crown.rotation.x = Math.PI / 2;
  crown.position.y = 0.72;
  body.add(crown);

  return { root, body, leftFoot, rightFoot };
}

export function createPropModel(
  kind: PropDef['kind'],
  colorOverride?: number,
  textures?: ProceduralTextureSet,
): THREE.Group {
  const g = new THREE.Group();

  if (kind === 'pine') {
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c3b24, roughness: 0.9 });
    const leafDarkMat = new THREE.MeshStandardMaterial({ color: colorOverride ?? 0x226142, roughness: 0.78 });
    const leafLightMat = new THREE.MeshStandardMaterial({ color: colorOverride ?? 0x358c5d, roughness: 0.72 });
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.115, 0.38, 7), trunkMat);
    trunk.position.y = 0.19;
    trunk.castShadow = true;
    g.add(trunk);

    // Flared mossy root spurs so tree feels anchored, not a plain stick
    for (let r = 0; r < 3; r++) {
      const a = (r / 3) * Math.PI * 2;
      const root = new THREE.Mesh(new THREE.ConeGeometry(0.048, 0.18, 5), trunkMat);
      root.position.set(Math.cos(a) * 0.08, 0.04, Math.sin(a) * 0.08);
      root.rotation.z = -Math.cos(a) * 0.9;
      root.rotation.x = Math.sin(a) * 0.9;
      g.add(root);
    }

    const crownGroup = new THREE.Group();
    crownGroup.name = 'treeCrown';
    crownGroup.position.y = 0.32;
    [
      [0.36, 0.4, 0.09, leafDarkMat, 0.1],
      [0.29, 0.36, 0.31, leafLightMat, 0.5],
      [0.21, 0.33, 0.51, leafDarkMat, 0.9],
      [0.12, 0.25, 0.69, leafLightMat, 1.3],
    ].forEach(([r, h, y, mat, rot]) => {
      const cone = new THREE.Mesh(
        new THREE.ConeGeometry(r as number, h as number, 7),
        mat as THREE.Material,
      );
      cone.position.y = y as number;
      cone.rotation.y = rot as number;
      cone.castShadow = true;
      crownGroup.add(cone);
    });
    g.add(crownGroup);
  } else if (kind === 'oak') {
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x69452c, roughness: 0.9 });
    const leafMainMat = new THREE.MeshStandardMaterial({ color: colorOverride ?? 0x3b8f54, roughness: 0.75 });
    const leafTipMat = new THREE.MeshStandardMaterial({ color: 0x62b868, roughness: 0.72 });
    const blossomMat = new THREE.MeshStandardMaterial({ color: 0xffe48c, roughness: 0.5 });

    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.13, 0.46, 7), trunkMat);
    trunk.position.y = 0.23;
    trunk.castShadow = true;
    g.add(trunk);

    for (let r = 0; r < 3; r++) {
      const a = (r / 3) * Math.PI * 2 + 0.4;
      const root = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.2, 5), trunkMat);
      root.position.set(Math.cos(a) * 0.09, 0.045, Math.sin(a) * 0.09);
      root.rotation.z = -Math.cos(a) * 0.95;
      root.rotation.x = Math.sin(a) * 0.95;
      g.add(root);
    }

    const crownGroup = new THREE.Group();
    crownGroup.name = 'treeCrown';
    crownGroup.position.y = 0.42;
    const puffs: Array<[number, number, number, number, boolean]> = [
      [0, 0.2, 0, 0.27, false],
      [-0.17, 0.14, 0.1, 0.19, true],
      [0.18, 0.15, -0.08, 0.2, false],
      [-0.08, 0.24, -0.15, 0.18, true],
      [0.1, 0.28, 0.13, 0.17, true],
      [0.02, 0.37, 0.02, 0.19, false],
    ];
    puffs.forEach(([x, y, z, r, light]) => {
      const p = new THREE.Mesh(
        new THREE.DodecahedronGeometry(r, 1),
        light ? leafTipMat : leafMainMat,
      );
      p.position.set(x, y, z);
      p.castShadow = true;
      crownGroup.add(p);
    });
    // Tiny storybook golden fruit / blossoms nestled in foliage
    [
      [0.19, 0.2, 0.15],
      [-0.18, 0.22, 0.12],
      [0.04, 0.36, 0.19],
    ].forEach(([fx, fy, fz]) => {
      const f = new THREE.Mesh(new THREE.SphereGeometry(0.036, 6, 6), blossomMat);
      f.position.set(fx, fy, fz);
      crownGroup.add(f);
    });
    g.add(crownGroup);
  } else if (kind === 'waterwheel') {
    // Signature Landmark: Turning Timber Waterwheel with iron rims, buckets & splashing foam!
    const timberMat = new THREE.MeshStandardMaterial({ color: 0x7c4a26, roughness: 0.78 });
    const darkTimberMat = new THREE.MeshStandardMaterial({ color: 0x543118, roughness: 0.85 });
    const ironMat = new THREE.MeshStandardMaterial({ color: 0x3f4552, roughness: 0.36, metalness: 0.78 });
    const brassMat = new THREE.MeshStandardMaterial({ color: 0xdeb24e, roughness: 0.25, metalness: 0.84 });

    // Timber mounting axle & bracket
    const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.65, 10), ironMat);
    axle.rotation.z = Math.PI / 2;
    axle.position.set(-0.18, 0.42, 0);
    g.add(axle);

    const spinner = new THREE.Group();
    spinner.name = 'waterwheelSpinner';
    spinner.position.set(0.04, 0.42, 0);

    // Outer & inner wooden wheel rims
    [-0.12, 0.12].forEach((ox) => {
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.052, 8, 24), timberMat);
      rim.rotation.y = Math.PI / 2;
      rim.position.x = ox;
      rim.castShadow = true;
      spinner.add(rim);

      const ironBand = new THREE.Mesh(new THREE.TorusGeometry(0.81, 0.018, 6, 24), ironMat);
      ironBand.rotation.y = Math.PI / 2;
      ironBand.position.x = ox;
      spinner.add(ironBand);
    });

    // Center hub + brass cap
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.32, 12), darkTimberMat);
    hub.rotation.z = Math.PI / 2;
    const cap = new THREE.Mesh(new THREE.OctahedronGeometry(0.09, 0), brassMat);
    cap.position.x = 0.18;
    spinner.add(hub, cap);

    // 8 radial timber spokes + 12 paddle buckets!
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.48, 0.07), darkTimberMat);
      spoke.rotation.x = a;
      spinner.add(spoke);
    }
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const paddle = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.055, 0.19), timberMat);
      paddle.position.set(0, Math.sin(a) * 0.78, Math.cos(a) * 0.78);
      paddle.rotation.x = -a + 0.35;
      paddle.castShadow = true;
      spinner.add(paddle);
    }

    g.add(spinner);
  } else if (kind === 'portcullis') {
    // Signature Landmark: Castle Stone Gatehouse Frame with Raised Iron Portcullis & Heraldic Shield!
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0xbcae98, roughness: 0.8 });
    const ironMat = new THREE.MeshStandardMaterial({ color: 0x393f4d, roughness: 0.36, metalness: 0.8 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xebb944, roughness: 0.24, metalness: 0.86 });
    const crimsonMat = new THREE.MeshStandardMaterial({ color: 0xb82e38, roughness: 0.68 });

    // Ornate raised iron grate teeth tucked neatly above the walking arch (clear passage underneath!)
    const barCross = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.045, 0.05), ironMat);
    barCross.position.set(0, 0.82, 0.49);
    g.add(barCross);
    [-0.24, -0.12, 0, 0.12, 0.24].forEach((bx) => {
      const spike = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.008, 0.22, 6), ironMat);
      spike.position.set(bx, 0.77, 0.49);
      g.add(spike);
    });

    // Heraldic crimson & gold crest medallion on the lintel
    const shield = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.09, 0.05, 6), crimsonMat);
    shield.rotation.x = Math.PI / 2;
    shield.position.set(0, 0.96, 0.51);
    const boss = new THREE.Mesh(new THREE.OctahedronGeometry(0.055, 0), goldMat);
    boss.position.set(0, 0.96, 0.545);
    g.add(shield, boss);

    // Three miniature crenellated stone merlons crowning the gatehouse
    [-0.34, 0, 0.34].forEach((mx) => {
      const merlon = new THREE.Mesh(createBeveledBlockGeometry(0.22, 0.18, 0.18, 0.022), stoneMat);
      merlon.position.set(mx, 1.09, 0.43);
      merlon.castShadow = true;
      g.add(merlon);
    });
  } else if (kind === 'stainedGlass') {
    // Signature Landmark: Tall Gothic Cathedral Lancet Arch with Glowing Rose Stained-Glass Window!
    const slateMat = new THREE.MeshStandardMaterial({ color: 0x4b5268, roughness: 0.74, metalness: 0.14 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xf2c44d, roughness: 0.22, metalness: 0.88 });
    const glassMat = new THREE.MeshStandardMaterial({
      map: textures?.stainedGlass ?? null,
      color: 0xffffff,
      emissive: 0xffd27a,
      emissiveMap: textures?.stainedGlass ?? null,
      emissiveIntensity: 0.95,
      roughness: 0.18,
      metalness: 0.05,
      side: THREE.DoubleSide,
    });

    // Side gothic stone pilasters
    [-0.46, 0.46].forEach((px) => {
      const col = new THREE.Mesh(createBeveledBlockGeometry(0.16, 1.55, 0.18, 0.02), slateMat);
      col.position.set(px, 0.78, 0);
      col.castShadow = true;
      g.add(col);
      const finial = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.28, 6), goldMat);
      finial.position.set(px, 1.68, 0);
      g.add(finial);
    });

    // Pointed gothic stone arch crown
    const archL = new THREE.Mesh(createBeveledBlockGeometry(0.15, 0.62, 0.2, 0.02), slateMat);
    archL.position.set(-0.22, 1.68, 0);
    archL.rotation.z = -0.68;
    const archR = new THREE.Mesh(createBeveledBlockGeometry(0.15, 0.62, 0.2, 0.02), slateMat);
    archR.position.set(0.22, 1.68, 0);
    archR.rotation.z = 0.68;
    const apex = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), goldMat);
    apex.position.set(0, 1.98, 0);
    g.add(archL, archR, apex);

    // Luminous stained-glass window pane + golden mullion bar
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(0.76, 1.48), glassMat);
    pane.position.set(0, 0.84, 0);
    const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.04, 1.45, 0.04), slateMat);
    mullion.position.set(0, 0.82, 0);
    g.add(pane, mullion);
  } else if (kind === 'spellbookStand') {
    // Signature Landmark: Arcane Brass Lectern with Hovering Animated Grimoire!
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x6b3d20, roughness: 0.75 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xebb944, roughness: 0.24, metalness: 0.86 });
    const coverMat = new THREE.MeshStandardMaterial({ color: 0x5c2b8a, roughness: 0.55 });
    const pageMat = new THREE.MeshStandardMaterial({
      color: 0xfff3d4,
      emissive: 0xffd275,
      emissiveIntensity: 0.5,
      roughness: 0.6,
    });

    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.2, 0.1, 8), goldMat);
    base.position.y = 0.05;
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.06, 0.5, 8), woodMat);
    stem.position.y = 0.34;
    stem.castShadow = true;
    const desk = new THREE.Mesh(createBeveledBlockGeometry(0.36, 0.05, 0.28, 0.01), woodMat);
    desk.position.set(0, 0.6, 0);
    desk.rotation.x = 0.35;
    g.add(base, stem, desk);

    const bookGroup = new THREE.Group();
    bookGroup.name = 'floatingBook';
    bookGroup.position.set(0, 0.82, 0);
    bookGroup.rotation.x = 0.3;

    const leftPage = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.025, 0.24), pageMat);
    leftPage.position.set(-0.1, 0.02, 0);
    leftPage.rotation.z = 0.22;
    const rightPage = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.025, 0.24), pageMat);
    rightPage.position.set(0.1, 0.02, 0);
    rightPage.rotation.z = -0.22;
    const leftCov = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.02, 0.26), coverMat);
    leftCov.position.set(-0.1, 0, 0);
    leftCov.rotation.z = 0.24;
    const rightCov = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.02, 0.26), coverMat);
    rightCov.position.set(0.1, 0, 0);
    rightCov.rotation.z = -0.24;
    const runeHalo = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.012, 6, 20), goldMat);
    runeHalo.rotation.x = Math.PI / 2;
    runeHalo.position.y = -0.08;
    bookGroup.add(leftPage, rightPage, leftCov, rightCov, runeHalo);
    g.add(bookGroup);
  } else if (kind === 'battlement') {
    // Crisp sculpted miniature castle parapet merlons for wall edges
    const stoneMat = new THREE.MeshStandardMaterial({
      color: colorOverride ?? 0xc4b8a5,
      roughness: 0.8,
      metalness: 0.04,
    });
    const capMat = new THREE.MeshStandardMaterial({ color: 0xd9cebc, roughness: 0.72 });
    [-0.28, 0.28].forEach((mx) => {
      const m = new THREE.Mesh(createBeveledBlockGeometry(0.26, 0.24, 0.16, 0.02), stoneMat);
      m.position.set(mx, 0.12, 0);
      m.castShadow = true;
      m.receiveShadow = true;
      const cap = new THREE.Mesh(createBeveledBlockGeometry(0.29, 0.05, 0.19, 0.012), capMat);
      cap.position.set(mx, 0.25, 0);
      g.add(m, cap);
    });
    const embrasure = new THREE.Mesh(createBeveledBlockGeometry(0.32, 0.1, 0.14, 0.015), stoneMat);
    embrasure.position.set(0, 0.05, 0);
    g.add(embrasure);
  } else if (kind === 'lantern') {
    const ironMat = new THREE.MeshStandardMaterial({ color: 0x353945, roughness: 0.38, metalness: 0.76 });
    const glowMat = new THREE.MeshStandardMaterial({
      color: 0xffe89e,
      emissive: 0xffb32b,
      emissiveIntensity: 1.9,
      roughness: 0.15,
    });
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.13, 0.1, 8), ironMat);
    base.position.y = 0.05;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.042, 0.72, 8), ironMat);
    pole.position.y = 0.42;
    pole.castShadow = true;
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.038, 0.038), ironMat);
    arm.position.set(0.09, 0.76, 0);
    const globe = new THREE.Mesh(new THREE.OctahedronGeometry(0.09, 0), glowMat);
    globe.position.set(0.18, 0.64, 0);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.08, 6), ironMat);
    cap.position.set(0.18, 0.74, 0);
    g.add(base, pole, arm, globe, cap);
  } else if (kind === 'brazier') {
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0x6e6961, roughness: 0.8 });
    const ironMat = new THREE.MeshStandardMaterial({ color: 0x3a3d47, roughness: 0.42, metalness: 0.75 });
    const flameMat = new THREE.MeshStandardMaterial({
      color: 0xffdd70,
      emissive: 0xff771a,
      emissiveIntensity: 2.0,
      roughness: 0.2,
    });
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.18, 0.32, 8), stoneMat);
    ped.position.y = 0.16;
    ped.castShadow = true;
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.12, 0.14, 8), ironMat);
    bowl.position.y = 0.38;
    bowl.castShadow = true;
    const flame = new THREE.Mesh(new THREE.OctahedronGeometry(0.12, 0), flameMat);
    flame.name = 'brazierFlame';
    flame.scale.set(0.85, 1.35, 0.85);
    flame.position.y = 0.52;
    g.add(ped, bowl, flame);
  } else if (kind === 'obelisk') {
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0x6f7587, roughness: 0.74, metalness: 0.12 });
    const runeMat = new THREE.MeshStandardMaterial({
      color: colorOverride ?? 0x5be8ff,
      emissive: colorOverride ?? 0x1ea8d9,
      emissiveIntensity: 1.2,
      roughness: 0.2,
    });
    const base = new THREE.Mesh(createBeveledBlockGeometry(0.36, 0.14, 0.36, 0.025), stoneMat);
    base.position.y = 0.07;
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, 0.72, 4), stoneMat);
    shaft.rotation.y = Math.PI / 4;
    shaft.position.y = 0.48;
    shaft.castShadow = true;
    const tip = new THREE.Mesh(new THREE.OctahedronGeometry(0.085, 0), runeMat);
    tip.position.y = 0.94;
    g.add(base, shaft, tip);
  } else if (kind === 'mushroom') {
    const stemMat = new THREE.MeshStandardMaterial({ color: 0xe6e0d4, roughness: 0.8 });
    const capMat = new THREE.MeshStandardMaterial({
      color: colorOverride ?? 0x4db8c9,
      emissive: colorOverride ?? 0x1c6978,
      emissiveIntensity: 0.35,
      roughness: 0.45,
    });
    [
      [0, 0.18, 0, 0.95],
      [0.14, 0.12, 0.06, 0.65],
      [-0.12, 0.1, -0.08, 0.55],
    ].forEach(([mx, h, mz, s]) => {
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.04 * s, 0.055 * s, h, 8), stemMat);
      stem.position.set(mx, h / 2, mz);
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.12 * s, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.6), capMat);
      cap.position.set(mx, h, mz);
      cap.castShadow = true;
      g.add(stem, cap);
    });
  } else if (kind === 'banner') {
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x6b472b, roughness: 0.7 });
    const clothMat = new THREE.MeshStandardMaterial({
      color: colorOverride ?? 0xc9323a,
      roughness: 0.85,
      side: THREE.DoubleSide,
    });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xf2c14e, roughness: 0.25, metalness: 0.82 });
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.03, 0.92, 8), poleMat);
    pole.position.y = 0.46;
    pole.castShadow = true;
    const finial = new THREE.Mesh(new THREE.OctahedronGeometry(0.055, 0), goldMat);
    finial.position.y = 0.94;
    const flagShape = new THREE.Shape();
    flagShape.moveTo(0, 0);
    flagShape.lineTo(0.42, -0.06);
    flagShape.lineTo(0.32, -0.15);
    flagShape.lineTo(0.42, -0.24);
    flagShape.lineTo(0, -0.28);
    flagShape.closePath();
    const flag = new THREE.Mesh(new THREE.ShapeGeometry(flagShape), clothMat);
    flag.name = 'bannerFlag';
    flag.position.set(0.02, 0.88, 0);
    g.add(pole, finial, flag);
  } else if (kind === 'crystal') {
    const cMat = new THREE.MeshPhysicalMaterial({
      color: colorOverride ?? 0x58e2ff,
      emissive: colorOverride ?? 0x1b8cb5,
      emissiveIntensity: 0.55,
      roughness: 0.14,
      metalness: 0.1,
      clearcoat: 1.0,
    });
    [
      [0, 0.28, 0, 0.1, 0.56, 0.1, -0.05],
      [0.13, 0.18, 0.07, 0.075, 0.36, -0.28, 0.2],
      [-0.11, 0.16, -0.06, 0.07, 0.32, 0.25, -0.22],
    ].forEach(([x, y, z, r, h, rx, rz]) => {
      const shard = new THREE.Mesh(new THREE.ConeGeometry(r, h, 6), cMat);
      shard.position.set(x, y, z);
      shard.rotation.set(rx, 0, rz);
      shard.castShadow = true;
      g.add(shard);
    });
  } else if (kind === 'signpost') {
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x7d4e2a, roughness: 0.82 });
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.046, 0.5, 8), woodMat);
    post.position.y = 0.25;
    post.castShadow = true;
    const board = new THREE.Mesh(createBeveledBlockGeometry(0.38, 0.18, 0.055, 0.014), woodMat);
    board.position.set(0.03, 0.42, 0);
    board.castShadow = true;
    g.add(post, board);
  } else if (kind === 'flowerbed') {
    // Lush storybook meadow wildflowers nestled in clover tufts (walk-through friendly!)
    const tuftMat = new THREE.MeshStandardMaterial({ color: 0x3b914d, roughness: 0.8 });
    const bloomColors = [0xffe054, 0xf25c78, 0xa87cff, 0xfff6d4];
    const tuft = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), tuftMat);
    tuft.scale.set(1.25, 0.36, 1.1);
    tuft.position.y = 0.04;
    g.add(tuft);
    const offsets: Array<[number, number, number]> = [
      [-0.12, 0.11, -0.07],
      [0.11, 0.12, -0.05],
      [0.02, 0.14, 0.1],
      [-0.08, 0.1, 0.11],
      [0.14, 0.1, 0.09],
    ];
    offsets.forEach(([fx, fy, fz], idx) => {
      const mat = new THREE.MeshStandardMaterial({
        color: colorOverride ?? bloomColors[idx % bloomColors.length],
        emissive: colorOverride ?? bloomColors[idx % bloomColors.length],
        emissiveIntensity: 0.14,
        roughness: 0.45,
      });
      const petal = new THREE.Mesh(new THREE.DodecahedronGeometry(0.052, 0), mat);
      petal.position.set(fx, fy, fz);
      g.add(petal);
    });
  } else if (kind === 'hedge') {
    // Manicured castle courtyard boxwood hedge on carved limestone curb
    const curbMat = new THREE.MeshStandardMaterial({ color: 0xc2b6a1, roughness: 0.8 });
    const bushMat = new THREE.MeshStandardMaterial({ color: colorOverride ?? 0x2f7d47, roughness: 0.78 });
    const roseMat = new THREE.MeshStandardMaterial({ color: 0xf05872, roughness: 0.5 });
    const curb = new THREE.Mesh(createBeveledBlockGeometry(0.86, 0.11, 0.24, 0.02), curbMat);
    curb.position.y = 0.055;
    curb.receiveShadow = true;
    const body = new THREE.Mesh(createBeveledBlockGeometry(0.8, 0.32, 0.22, 0.05), bushMat);
    body.position.y = 0.24;
    body.castShadow = true;
    body.receiveShadow = true;
    g.add(curb, body);
    [-0.25, 0.05, 0.28].forEach((rx) => {
      const rose = new THREE.Mesh(new THREE.SphereGeometry(0.034, 6, 6), roseMat);
      rose.position.set(rx, 0.37, 0.1);
      g.add(rose);
    });
  } else if (kind === 'fence') {
    // Rustic carved oak post-and-rail meadow fence
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x7c4e2a, roughness: 0.82 });
    const ironMat = new THREE.MeshStandardMaterial({ color: 0x454a57, roughness: 0.4, metalness: 0.75 });
    [-0.38, 0.38].forEach((px) => {
      const post = new THREE.Mesh(createBeveledBlockGeometry(0.09, 0.36, 0.09, 0.015), woodMat);
      post.position.set(px, 0.18, 0);
      post.castShadow = true;
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.03, 0.1), ironMat);
      cap.position.set(px, 0.37, 0);
      g.add(post, cap);
    });
    [0.14, 0.28].forEach((ry) => {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.048, 0.045), woodMat);
      rail.position.set(0, ry, 0);
      rail.castShadow = true;
      g.add(rail);
    });
  } else if (kind === 'fountain') {
    // Tiered carved sandstone garden fountain with animated sparkling water spout!
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0xd1c4ae, roughness: 0.72 });
    const waterMat = new THREE.MeshStandardMaterial({
      color: 0x4ce0ff,
      emissive: 0x1680ad,
      emissiveIntensity: 0.35,
      roughness: 0.14,
      transparent: true,
      opacity: 0.88,
    });
    const basin = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.46, 0.22, 12), stoneMat);
    basin.position.y = 0.11;
    basin.castShadow = true;
    basin.receiveShadow = true;
    const pool = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.05, 12), waterMat);
    pool.position.y = 0.21;
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.13, 0.44, 10), stoneMat);
    pillar.position.y = 0.34;
    const upperBowl = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.1, 0.1, 10), stoneMat);
    upperBowl.position.y = 0.56;
    const jet = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), waterMat);
    jet.name = 'fountainJet';
    jet.scale.set(0.85, 1.5, 0.85);
    jet.position.y = 0.72;
    g.add(basin, pool, pillar, upperBowl, jet);
  } else if (kind === 'windmill') {
    // Storybook medieval stone-and-timber windmill landmark with turning sails!
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0xc9bca6, roughness: 0.8 });
    const roofMat = new THREE.MeshStandardMaterial({ color: 0x9e343c, roughness: 0.68 });
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x6e4324, roughness: 0.82 });
    const sailMat = new THREE.MeshStandardMaterial({ color: 0xfff5db, roughness: 0.78, side: THREE.DoubleSide });
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.34, 0.96, 10), stoneMat);
    tower.position.y = 0.48;
    tower.castShadow = true;
    const roof = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.38, 10), roofMat);
    roof.position.y = 1.14;
    roof.castShadow = true;
    g.add(tower, roof);

    const sails = new THREE.Group();
    sails.name = 'windmillSails';
    sails.position.set(0, 0.86, 0.27);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.12, 8), woodMat);
    hub.rotation.x = Math.PI / 2;
    sails.add(hub);
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      const arm = new THREE.Group();
      arm.rotation.z = a;
      const spar = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.58, 0.032), woodMat);
      spar.position.y = 0.28;
      const cloth = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.44), sailMat);
      cloth.position.set(0.08, 0.34, 0.01);
      arm.add(spar, cloth);
      sails.add(arm);
    }
    g.add(sails);
  }

  return g;
}

/** Grounded Terraced Rocky Hilltop / Cliff Foundation seating each kingdom naturally into the landscape (NOT floating!) */
export function createGroundedPromontory(
  minX: number,
  maxX: number,
  minZ: number,
  maxZ: number,
  biome: WorldBiome,
): THREE.Group {
  const group = new THREE.Group();
  const cx = (minX + maxX) / 2;
  const cz = (minZ + maxZ) / 2;
  const spanX = maxX - minX + 1;
  const spanZ = maxZ - minZ + 1;
  const isTwilight = biome === 'twilight';
  const isWaterBiome = biome === 'river' || biome === 'aqueduct';

  const cliffMat = new THREE.MeshStandardMaterial({
    color: isTwilight ? 0x42475c : isWaterBiome ? 0x6c6e6a : 0x7b6d5c,
    roughness: 0.92,
    metalness: 0.04,
  });
  const deepCliffMat = new THREE.MeshStandardMaterial({
    color: isTwilight ? 0x2d3245 : isWaterBiome ? 0x525754 : 0x5f5447,
    roughness: 0.94,
  });
  const slopeGrassMat = new THREE.MeshStandardMaterial({
    color: isTwilight ? 0x2d544f : biome === 'aqueduct' ? 0x3b7d54 : 0x4b9950,
    roughness: 0.84,
  });
  const treeMat = new THREE.MeshStandardMaterial({
    color: isTwilight ? 0x214a46 : 0x2c7246,
    roughness: 0.82,
  });
  const vineMat = new THREE.MeshStandardMaterial({
    color: isTwilight ? 0x2b695e : 0x3a854c,
    roughness: 0.82,
  });

  // Broad, sturdy outward-flaring bedrock tiers descending cleanly into the ground/river below!
  const tier1 = new THREE.Mesh(
    createBeveledBlockGeometry(spanX + 0.55, 1.35, spanZ + 0.55, 0.14),
    cliffMat,
  );
  tier1.position.set(cx, -0.68, cz);
  tier1.receiveShadow = true;
  group.add(tier1);

  const tier2 = new THREE.Mesh(
    createBeveledBlockGeometry(spanX + 1.9, 1.5, spanZ + 1.9, 0.22),
    deepCliffMat,
  );
  tier2.position.set(cx, -1.95, cz);
  tier2.receiveShadow = true;
  group.add(tier2);

  // Broad grassy/mossy foothill apron grounding the citadel seamlessly into the valley floor!
  if (!isWaterBiome) {
    const foothill = new THREE.Mesh(
      new THREE.CylinderGeometry(
        Math.max(spanX, spanZ) * 0.68,
        Math.max(spanX, spanZ) * 1.18,
        2.1,
        12,
      ),
      slopeGrassMat,
    );
    foothill.position.set(cx, -2.85, cz);
    foothill.receiveShadow = true;
    group.add(foothill);
  } else {
    // Mossy wet shoreline rocks meeting the sparkling valley river/lake!
    const shore = new THREE.Mesh(
      new THREE.CylinderGeometry(
        Math.max(spanX, spanZ) * 0.64,
        Math.max(spanX, spanZ) * 0.86,
        1.4,
        12,
      ),
      cliffMat,
    );
    shore.position.set(cx, -2.25, cz);
    shore.receiveShadow = true;
    group.add(shore);
  }

  // Sculpted natural cliff buttress boulders & nestled hillside pines around the outer skirt
  const buttressCount = 12;
  for (let i = 0; i < buttressCount; i++) {
    const a = (i / buttressCount) * Math.PI * 2 + 0.22;
    const rx = cx + Math.cos(a) * (spanX * 0.54 + 0.35);
    const rz = cz + Math.sin(a) * (spanZ * 0.54 + 0.35);
    const bh = 1.6 + (i % 3) * 0.55;
    const br = 0.78 + (i % 2) * 0.32;
    const rock = new THREE.Mesh(
      new THREE.DodecahedronGeometry(br, 0),
      i % 2 === 0 ? cliffMat : deepCliffMat,
    );
    rock.scale.set(1.15, bh / (br * 1.4), 1.15);
    rock.position.set(rx, -1.55 - (i % 2) * 0.35, rz);
    rock.rotation.y = i * 0.9;
    rock.receiveShadow = true;
    group.add(rock);

    // Grassy shoulder cap + miniature rooted cliffside pine tree
    if (i % 2 === 0) {
      const shelf = new THREE.Mesh(new THREE.CylinderGeometry(br * 0.95, br * 1.1, 0.34, 7), slopeGrassMat);
      shelf.position.set(rx + Math.cos(a) * 0.45, -1.65, rz + Math.sin(a) * 0.45);
      group.add(shelf);

      const pine = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.25, 7), treeMat);
      pine.position.set(rx + Math.cos(a) * 0.55, -0.95, rz + Math.sin(a) * 0.55);
      pine.castShadow = true;
      group.add(pine);
    }
  }

  // Gentle hanging ivy vines hugging the upper stone cliff lip
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + 0.1;
    const vx = cx + Math.cos(a) * (spanX * 0.5 + 0.14);
    const vz = cz + Math.sin(a) * (spanZ * 0.5 + 0.14);
    const len = 0.65 + (i % 3) * 0.32;
    const vinePivot = new THREE.Group();
    vinePivot.name = 'hangingVine';
    vinePivot.position.set(vx, 0.04, vz);

    const strand = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.014, len, 5), vineMat);
    strand.position.y = -len / 2;
    vinePivot.add(strand);
    for (let l = 0; l < 3; l++) {
      const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.052, 6, 5), vineMat);
      leaf.scale.set(1.2, 0.55, 0.8);
      leaf.position.set(l % 2 === 0 ? 0.04 : -0.04, -0.18 - l * (len * 0.28), 0);
      vinePivot.add(leaf);
    }
    group.add(vinePivot);
  }

  return group;
}

/** Rich Grounded Fantasy Landscape Backdrop: Rolling Emerald Valleys, Sparkling Lakes & Rivers, Stone Villages, Viaducts, Alpine Mountains, Birds & Butterflies */
export function createGroundedWorldBackdrop(
  skyTopHex: string,
  skyHorizonHex: string,
  center: [number, number, number],
  biome: WorldBiome,
  waterMaterial: THREE.MeshStandardMaterial,
): {
  group: THREE.Group;
  clouds: THREE.Group[];
  birds: BirdRig[];
  fireflies: FireflyItem[];
  butterflies: ButterflyRig[];
  waterfalls: WaterfallBead[];
  floatingIsles: THREE.Group[];
} {
  const group = new THREE.Group();
  const isTwilight = biome === 'twilight';
  const isWaterBiome = biome === 'river' || biome === 'aqueduct';

  // 1. Painterly Gradient Fantasy Sky Dome
  const skyGeo = new THREE.SphereGeometry(135, 24, 16);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      topColor: { value: new THREE.Color(skyTopHex) },
      horizonColor: { value: new THREE.Color(skyHorizonHex) },
    },
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 horizonColor;
      varying vec3 vWorldPos;
      void main() {
        float h = normalize(vWorldPos).y;
        float t = smoothstep(-0.14, 0.58, h);
        gl_FragColor = vec4(mix(horizonColor, topColor, t), 1.0);
      }
    `,
  });
  group.add(new THREE.Mesh(skyGeo, skyMat));

  // 2. Warm Sun / Twilight Moon Disc in the sky
  const celestialMat = new THREE.MeshBasicMaterial({
    color: isTwilight ? 0xffd28c : 0xfff8d6,
    fog: false,
  });
  const celestial = new THREE.Mesh(new THREE.SphereGeometry(3.8, 16, 12), celestialMat);
  celestial.position.set(isTwilight ? -52 : 46, 36, -48);
  group.add(celestial);

  // 3. CONTINUOUS GROUNDED WORLD FLOOR (Sunlit Emerald Valley Floor OR Sparkling Valley Lake!)
  const valleyGrassColor = isTwilight ? 0x263847 : biome === 'aqueduct' ? 0x3b7852 : 0x4b944f;
  const valleyGrassMat = new THREE.MeshStandardMaterial({
    color: valleyGrassColor,
    roughness: 0.92,
    metalness: 0.0,
  });
  const hillMidMat = new THREE.MeshStandardMaterial({
    color: isTwilight ? 0x314057 : 0x3d824b,
    roughness: 0.9,
  });
  const hillLightMat = new THREE.MeshStandardMaterial({
    color: isTwilight ? 0x3c4d63 : 0x5aa656,
    roughness: 0.88,
  });

  if (isWaterBiome) {
    // Crystal-clear expansive highland lake / river valley surrounding the cliffside!
    const lakePlane = new THREE.Mesh(new THREE.CircleGeometry(118, 48), waterMaterial);
    lakePlane.rotation.x = -Math.PI / 2;
    lakePlane.position.set(center[0], -2.15, center[2]);
    lakePlane.receiveShadow = true;
    group.add(lakePlane);
  } else {
    // Broad sunlit rolling valley basin + winding glistening moat/river ring around the citadel hill!
    const valleyFloor = new THREE.Mesh(new THREE.CircleGeometry(120, 48), valleyGrassMat);
    valleyFloor.rotation.x = -Math.PI / 2;
    valleyFloor.position.set(center[0], -3.65, center[2]);
    valleyFloor.receiveShadow = true;
    group.add(valleyFloor);

    const riverRing = new THREE.Mesh(new THREE.RingGeometry(8.2, 12.8, 44), waterMaterial);
    riverRing.rotation.x = -Math.PI / 2;
    riverRing.position.set(center[0], -3.52, center[2]);
    riverRing.receiveShadow = true;
    group.add(riverRing);
  }

  // 4. Rolling Grounded Hills, Forested Ridges, Medieval Villages & Distant Aqueducts encircling the Kingdom!
  const keepStoneMat = new THREE.MeshStandardMaterial({ color: isTwilight ? 0x7b7e92 : 0xc9bea9, roughness: 0.8 });
  const plasterMat = new THREE.MeshStandardMaterial({ color: isTwilight ? 0x9b9aa8 : 0xf4ebd6, roughness: 0.85 });
  const roofBlueMat = new THREE.MeshStandardMaterial({ color: 0x2c4e8a, roughness: 0.65 });
  const roofCrimsonMat = new THREE.MeshStandardMaterial({ color: 0xa83b42, roughness: 0.65 });
  const pineMat = new THREE.MeshStandardMaterial({ color: isTwilight ? 0x204242 : 0x286942, roughness: 0.85 });
  const warmWindowMat = new THREE.MeshBasicMaterial({ color: 0xffd97a });
  const waterfallMat = new THREE.MeshBasicMaterial({
    color: 0x9df0ff,
    transparent: true,
    opacity: 0.72,
  });
  const foamMat = new THREE.MeshStandardMaterial({ color: 0xfffaf2, roughness: 0.9 });

  const waterfalls: WaterfallBead[] = [];
  const baseFloorY = isWaterBiome ? -2.2 : -3.65;

  // Inner rolling hills (14 sculpted grassy knolls rising smoothly out of the valley floor/lake)
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2 + 0.18;
    const dist = 20 + (i % 3) * 5.5;
    const hx = center[0] + Math.cos(a) * dist;
    const hz = center[2] + Math.sin(a) * dist;
    const rad = 7.2 + (i % 3) * 2.8;
    const height = 2.6 + (i % 4) * 1.45;

    const hill = new THREE.Mesh(
      new THREE.SphereGeometry(rad, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.52),
      i % 2 === 0 ? hillLightMat : hillMidMat,
    );
    hill.scale.set(1.25, height / rad, 1.05);
    hill.position.set(hx, baseFloorY - 0.25, hz);
    hill.rotation.y = a;
    hill.receiveShadow = true;
    group.add(hill);

    // Woodland pine clusters seated solidly on each hill!
    for (let t = 0; t < 4; t++) {
      const ta = a + (t - 1.5) * 0.55;
      const tr = rad * 0.42;
      const tx = hx + Math.cos(ta) * tr;
      const tz = hz + Math.sin(ta) * tr;
      const treeH = 1.45 + ((i + t) % 3) * 0.45;
      const tree = new THREE.Mesh(new THREE.ConeGeometry(0.52, treeH, 7), pineMat);
      tree.position.set(tx, baseFloorY + height * 0.62 + treeH * 0.35, tz);
      group.add(tree);
    }

    // Place grounded medieval landmarks on alternating hills: castles, villages, aqueducts & cliff waterfalls!
    const crestY = baseFloorY + height - 0.15;
    if (i === 1 || i === 8) {
      // Distant Hilltop Castle Keep rooted on its ridge
      const castle = new THREE.Group();
      castle.position.set(hx, crestY, hz);
      castle.lookAt(center[0], crestY, center[2]);
      const keep = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.0, 2.0), keepStoneMat);
      keep.position.y = 1.0;
      const t1 = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.72, 3.2, 8), keepStoneMat);
      t1.position.set(-1.1, 1.6, -0.5);
      const r1 = new THREE.Mesh(new THREE.ConeGeometry(0.82, 1.4, 8), i === 1 ? roofBlueMat : roofCrimsonMat);
      r1.position.set(-1.1, 3.85, -0.5);
      const t2 = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.58, 2.5, 8), keepStoneMat);
      t2.position.set(1.15, 1.25, 0.6);
      const r2 = new THREE.Mesh(new THREE.ConeGeometry(0.68, 1.15, 8), i === 1 ? roofCrimsonMat : roofBlueMat);
      r2.position.set(1.15, 3.05, 0.6);
      castle.add(keep, t1, r1, t2, r2);
      if (isTwilight) {
        const win = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.45, 0.1), warmWindowMat);
        win.position.set(0, 1.2, 1.02);
        castle.add(win);
      }
      group.add(castle);
    } else if (i === 4 || i === 11) {
      // Charming Storybook Hillside Village (3 cozy medieval cottages!)
      const village = new THREE.Group();
      village.position.set(hx, crestY, hz);
      village.lookAt(center[0], crestY, center[2]);
      [
        [-1.3, 0, 0.4, roofCrimsonMat, 0.25],
        [0.4, 0.15, -0.6, roofBlueMat, -0.2],
        [1.5, -0.05, 0.7, roofCrimsonMat, 0.4],
      ].forEach(([cxOff, cyOff, czOff, rMat, rot]) => {
        const house = new THREE.Group();
        house.position.set(cxOff as number, cyOff as number, czOff as number);
        house.rotation.y = rot as number;
        const walls = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.85, 0.95), plasterMat);
        walls.position.y = 0.42;
        const roof = new THREE.Mesh(new THREE.ConeGeometry(0.88, 0.72, 4), rMat as THREE.Material);
        roof.rotation.y = Math.PI / 4;
        roof.position.y = 1.18;
        house.add(walls, roof);
        if (isTwilight) {
          const glow = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 0.06), warmWindowMat);
          glow.position.set(0, 0.45, 0.48);
          house.add(glow);
        }
        village.add(house);
      });
      group.add(village);
    } else if (i === 6 || i === 13) {
      // Grand Grounded Stone Viaduct / Aqueduct Arch Bridge spanning the foothills + Waterfall!
      const viaduct = new THREE.Group();
      viaduct.position.set(hx, baseFloorY, hz);
      viaduct.lookAt(center[0], baseFloorY, center[2]);
      [-2.2, 0, 2.2].forEach((px) => {
        const pier = new THREE.Mesh(new THREE.BoxGeometry(0.7, height + 2.2, 0.9), keepStoneMat);
        pier.position.set(px, (height + 2.2) / 2, 0);
        viaduct.add(pier);
      });
      const deck = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.55, 1.05), keepStoneMat);
      deck.position.set(0, height + 2.15, 0);
      viaduct.add(deck);

      // Cascading valley waterfall pouring from the stone aqueduct into the valley below!
      const fallH = height + 2.0;
      const ribbon = new THREE.Mesh(new THREE.BoxGeometry(0.55, fallH, 0.14), waterfallMat);
      ribbon.position.set(1.1, fallH / 2, 0.55);
      viaduct.add(ribbon);

      for (let b = 0; b < 4; b++) {
        const bead = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), foamMat);
        bead.position.set(1.1 + (b % 2 === 0 ? -0.14 : 0.14), fallH, 0.62);
        viaduct.add(bead);
        waterfalls.push({
          mesh: bead,
          topY: fallH,
          fallHeight: fallH,
          phase: b / 4 + i * 0.17,
          speed: 0.48,
        });
      }
      group.add(viaduct);
    }
  }

  // 5. Majestic Layered Horizon Mountain Ranges (360° real alpine panorama!)
  const mtnBaseMat = new THREE.MeshStandardMaterial({
    color: isTwilight ? 0x453e61 : 0x6f96b8,
    roughness: 0.96,
    metalness: 0.0,
  });
  const snowCapMat = new THREE.MeshStandardMaterial({
    color: isTwilight ? 0xc29cb0 : 0xf2f7fc,
    roughness: 0.9,
  });
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2 + 0.12;
    const dist = 62 + (i % 3) * 10;
    const h = 18 + (i % 4) * 6;
    const r = 13 + (i % 3) * 4.5;
    const mx = center[0] + Math.cos(a) * dist;
    const mz = center[2] + Math.sin(a) * dist;
    const peak = new THREE.Mesh(new THREE.ConeGeometry(r, h, 7), mtnBaseMat);
    peak.position.set(mx, baseFloorY + h * 0.44, mz);
    peak.rotation.y = i * 0.65;
    group.add(peak);

    if (h >= 24) {
      const cap = new THREE.Mesh(new THREE.ConeGeometry(r * 0.34, h * 0.32, 7), snowCapMat);
      cap.position.set(mx, baseFloorY + h * 0.78, mz);
      cap.rotation.y = i * 0.65;
      group.add(cap);
    }
  }

  // 6. Drifting Multi-Puff Storybook Clouds high above the valley
  const cloudMat = new THREE.MeshStandardMaterial({
    color: isTwilight ? 0xf7d4bf : 0xfffaf2,
    roughness: 0.95,
    metalness: 0.0,
    emissive: isTwilight ? 0xd17e5c : 0xffe4c4,
    emissiveIntensity: 0.16,
  });

  const clouds: THREE.Group[] = [];
  const cloudConfigs = [
    { angle: 0.35, dist: 28, y: 8.6, scale: 1.35 },
    { angle: 1.25, dist: 34, y: 6.2, scale: 1.55 },
    { angle: 2.15, dist: 26, y: 9.8, scale: 1.1 },
    { angle: 3.15, dist: 32, y: 7.4, scale: 1.65 },
    { angle: 4.25, dist: 29, y: 8.9, scale: 1.3 },
    { angle: 5.25, dist: 35, y: 6.5, scale: 1.5 },
  ];

  cloudConfigs.forEach((cfg) => {
    const cg = new THREE.Group();
    const puffs: Array<[number, number, number, number]> = [
      [0, 0, 0, 1.25],
      [-1.0, -0.15, 0.2, 0.9],
      [1.05, -0.1, -0.15, 0.95],
      [0.35, 0.45, 0.1, 0.8],
      [-0.45, 0.35, -0.2, 0.72],
    ];
    puffs.forEach(([x, y, z, r]) => {
      const m = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), cloudMat);
      m.position.set(x, y, z);
      m.scale.set(1.2, 0.72, 1.0);
      cg.add(m);
    });
    cg.scale.setScalar(cfg.scale);
    cg.position.set(center[0] + Math.cos(cfg.angle) * cfg.dist, cfg.y, center[2] + Math.sin(cfg.angle) * cfg.dist);
    cg.userData.orbitAngle = cfg.angle;
    cg.userData.orbitDist = cfg.dist;
    cg.userData.baseY = cfg.y;
    cg.userData.speed = 0.012 + (cfg.scale - 1) * 0.008;
    group.add(cg);
    clouds.push(cg);
  });

  // 7. Circling Flock of Storybook Sky-Birds (animated flapping wings!)
  const birds: BirdRig[] = [];
  const birdMat = new THREE.MeshStandardMaterial({ color: 0xfffaf0, roughness: 0.7 });
  const wingGeo = new THREE.BoxGeometry(0.28, 0.025, 0.12);
  wingGeo.translate(0.14, 0, 0);
  const wingGeoL = new THREE.BoxGeometry(0.28, 0.025, 0.12);
  wingGeoL.translate(-0.14, 0, 0);

  for (let i = 0; i < 6; i++) {
    const bg = new THREE.Group();
    const body = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.24, 6), birdMat);
    body.rotation.x = Math.PI / 2;
    const rightWing = new THREE.Mesh(wingGeo, birdMat);
    const leftWing = new THREE.Mesh(wingGeoL, birdMat);
    bg.add(body, leftWing, rightWing);
    group.add(bg);

    birds.push({
      group: bg,
      leftWing,
      rightWing,
      orbitRadius: 10.5 + (i % 3) * 2.6,
      orbitSpeed: 0.26 + (i % 2) * 0.08,
      baseAngle: (i / 6) * Math.PI * 2,
      baseY: 5.8 + (i % 3) * 1.15,
      flapPhase: i * 1.4,
    });
  }

  // 8. Hovering Golden Fireflies / Enchanted Motes
  const fireflies: FireflyItem[] = [];
  const ffGeo = new THREE.SphereGeometry(0.042, 6, 6);
  const ffMat = new THREE.MeshBasicMaterial({
    color: isTwilight ? 0xffe478 : 0xfff6b8,
    transparent: true,
    opacity: 0.85,
  });
  for (let i = 0; i < 16; i++) {
    const angle = (i / 16) * Math.PI * 2;
    const dist = 3.0 + (i % 4) * 1.35;
    const bx = center[0] + Math.cos(angle) * dist;
    const by = 1.4 + (i % 3) * 0.95;
    const bz = center[2] + Math.sin(angle) * dist;
    const m = new THREE.Mesh(ffGeo, ffMat);
    m.position.set(bx, by, bz);
    group.add(m);
    fireflies.push({
      mesh: m,
      baseX: bx,
      baseY: by,
      baseZ: bz,
      phase: i * 1.1,
      speed: 0.8 + (i % 3) * 0.35,
      radius: 0.35 + (i % 2) * 0.25,
    });
  }

  // 9. Fluttering Woodland Butterflies
  const butterflies: ButterflyRig[] = [];
  const bColors = [0xffcf54, 0x6ce8ff, 0xff85b8];
  const bWingGeoR = new THREE.BoxGeometry(0.11, 0.015, 0.09);
  bWingGeoR.translate(0.055, 0, 0);
  const bWingGeoL = new THREE.BoxGeometry(0.11, 0.015, 0.09);
  bWingGeoL.translate(-0.055, 0, 0);

  for (let i = 0; i < 5; i++) {
    const bMat = new THREE.MeshBasicMaterial({ color: bColors[i % bColors.length] });
    const bg = new THREE.Group();
    const lw = new THREE.Mesh(bWingGeoL, bMat);
    const rw = new THREE.Mesh(bWingGeoR, bMat);
    bg.add(lw, rw);
    group.add(bg);

    const a = (i / 5) * Math.PI * 2 + 0.5;
    butterflies.push({
      group: bg,
      leftWing: lw,
      rightWing: rw,
      centerX: center[0] + Math.cos(a) * 2.8,
      centerY: 1.9 + (i % 2) * 0.85,
      centerZ: center[2] + Math.sin(a) * 2.8,
      phase: i * 1.7,
      radius: 0.85,
    });
  }

  return { group, clouds, birds, fireflies, butterflies, waterfalls, floatingIsles: [] };
}

/** Pre-allocated 3D Parabolic Aiming Arc + Impact Reticle for Glowing Runestone throws (zero GC in loop) */
export function createAimArcModel(): AimArcRig {
  const group = new THREE.Group();
  const beads: THREE.Mesh[] = [];
  const beadGeo = new THREE.SphereGeometry(0.055, 8, 6);
  for (let i = 0; i < 10; i++) {
    const t = i / 9;
    const mat = new THREE.MeshBasicMaterial({
      color: i % 2 === 0 ? 0x6ef0ff : 0xffe073,
      transparent: true,
      opacity: 0.9 - t * 0.28,
      depthWrite: false,
    });
    const bead = new THREE.Mesh(beadGeo, mat);
    bead.scale.setScalar(1.05 - t * 0.32);
    group.add(bead);
    beads.push(bead);
  }
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.24, 0.34, 24),
    new THREE.MeshBasicMaterial({
      color: 0x70f2ff,
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  ring.rotation.x = -Math.PI / 2;
  group.add(ring);
  group.visible = false;
  return { group, beads, ring };
}

/** Subtle Golden Ripple Ring for Click-to-Walk Destination */
export function createWalkTargetModel(): THREE.Mesh {
  const mesh = new THREE.Mesh(
    new THREE.RingGeometry(0.18, 0.28, 24),
    new THREE.MeshBasicMaterial({
      color: 0xffe478,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.visible = false;
  return mesh;
}

/** Hidden Backside Secret Oak Warp Door mounted on a stone block face */
export function createWarpDoorModel(facing: CardinalDir, color: 'amber' | 'azure'): {
  group: THREE.Group;
  keystoneMat: THREE.MeshStandardMaterial;
} {
  const group = new THREE.Group();
  const accentHex = color === 'amber' ? 0xf5aa27 : 0x35c9f5;

  const stoneFrameMat = new THREE.MeshStandardMaterial({ color: 0x9c9282, roughness: 0.84 });
  const oakMat = new THREE.MeshStandardMaterial({ color: 0x6b4122, roughness: 0.76 });
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x3a3f4a, roughness: 0.45, metalness: 0.72 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xf2c652, roughness: 0.25, metalness: 0.85 });
  const keystoneMat = new THREE.MeshStandardMaterial({
    color: accentHex,
    emissive: accentHex,
    emissiveIntensity: 0.9,
    roughness: 0.25,
    metalness: 0.2,
  });

  // Stone arched surround protruding slightly from wall face
  const frameL = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.74, 0.14), stoneFrameMat);
  frameL.position.set(-0.27, 0.37, 0.04);
  const frameR = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.74, 0.14), stoneFrameMat);
  frameR.position.set(0.27, 0.37, 0.04);
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.12, 0.15), stoneFrameMat);
  lintel.position.set(0, 0.76, 0.04);

  // Recessed oak plank door leaf
  const doorLeaf = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.7, 0.08), oakMat);
  doorLeaf.position.set(0, 0.35, 0.02);
  doorLeaf.castShadow = true;

  // Iron strap hinges & brass ring handle
  [-0.14, 0.18].forEach((hy) => {
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.04, 0.095), ironMat);
    strap.position.set(0, 0.35 + hy, 0.025);
    group.add(strap);
  });
  const knob = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.012, 6, 12), brassMat);
  knob.position.set(0.13, 0.34, 0.075);

  // Glowing arcane rune keystone above the arch (matches paired exit door!)
  const keystone = new THREE.Mesh(new THREE.OctahedronGeometry(0.085, 0), keystoneMat);
  keystone.position.set(0, 0.79, 0.11);

  group.add(frameL, frameR, lintel, doorLeaf, knob, keystone);

  const rotMap: Record<CardinalDir, number> = {
    S: 0,
    N: Math.PI,
    E: Math.PI / 2,
    W: -Math.PI / 2,
  };
  group.rotation.y = rotMap[facing];

  return { group, keystoneMat };
}

/** Cracked Masonry Block hiding treasures or shortcuts — shatters when hit by a thrown Runestone! */
export function createCrackedWallModel(): { group: THREE.Group; crackMat: THREE.MeshStandardMaterial } {
  const group = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0xa89275,
    roughness: 0.88,
    metalness: 0.04,
  });
  const crackMat = new THREE.MeshStandardMaterial({
    color: 0xffc857,
    emissive: 0xe68419,
    emissiveIntensity: 0.75,
    roughness: 0.35,
  });

  const block = new THREE.Mesh(createBeveledBlockGeometry(0.95, 0.96, 0.95, 0.05), stoneMat);
  block.position.y = 0.48;
  block.castShadow = true;
  block.receiveShadow = true;
  group.add(block);

  // Glowing zigzag fissure scars on all 4 vertical faces so players immediately spot it from any orbit angle!
  const crackGeo1 = new THREE.BoxGeometry(0.56, 0.055, 0.04);
  const crackGeo2 = new THREE.BoxGeometry(0.36, 0.05, 0.04);
  [
    [0, 0.48, 0.47, 0],
    [0, 0.48, -0.47, Math.PI],
    [0.47, 0.48, 0, Math.PI / 2],
    [-0.47, 0.48, 0, -Math.PI / 2],
  ].forEach(([cx, cy, cz, ry]) => {
    const face = new THREE.Group();
    face.position.set(cx, cy, cz);
    face.rotation.y = ry;
    const c1 = new THREE.Mesh(crackGeo1, crackMat);
    c1.rotation.z = 0.48;
    const c2 = new THREE.Mesh(crackGeo2, crackMat);
    c2.position.set(0.06, -0.14, 0);
    c2.rotation.z = -0.62;
    const c3 = new THREE.Mesh(crackGeo2, crackMat);
    c3.position.set(-0.08, 0.16, 0);
    c3.rotation.z = -0.5;
    face.add(c1, c2, c3);
    group.add(face);
  });

  return { group, crackMat };
}

/** Mid-Stage Royal Knight's Checkpoint Banner (unfurls in gleaming gold when Sir Bram passes!) */
export function createCheckpointModel(): CheckpointRig {
  const root = new THREE.Group();

  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x8a877d, roughness: 0.8 });
  const poleMat = new THREE.MeshStandardMaterial({ color: 0xdcb14d, roughness: 0.3, metalness: 0.78 });
  const flagMat = new THREE.MeshStandardMaterial({
    color: 0x6e6963,
    emissive: 0x000000,
    emissiveIntensity: 0,
    roughness: 0.72,
    side: THREE.DoubleSide,
  });

  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, 0.12, 8), stoneMat);
  plinth.position.y = 0.06;
  plinth.receiveShadow = true;

  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.04, 1.15, 8), poleMat);
  pole.position.y = 0.64;
  pole.castShadow = true;

  const finial = new THREE.Mesh(new THREE.OctahedronGeometry(0.085, 0), poleMat);
  finial.position.y = 1.24;

  const flagPivot = new THREE.Group();
  flagPivot.position.set(0.03, 1.04, 0);
  const flag = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.28, 0.03), flagMat);
  flag.position.set(0.24, -0.04, 0);
  flag.castShadow = true;
  flagPivot.add(flag);
  // Start furled/drooping until activated!
  flagPivot.scale.set(0.32, 0.55, 1);
  flagPivot.rotation.z = -0.95;

  const ringMat = new THREE.MeshBasicMaterial({
    color: 0xf7d052,
    transparent: true,
    opacity: 0.32,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.32, 0.4, 24), ringMat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.025;

  root.add(plinth, pole, finial, flagPivot, ring);
  return { root, flagPivot, flagMat, ringMat };
}

/** Friendly Miniature Storybook NPCs: Royal Scribe, Great Owl, and Village Baker! */
export function createNpcModel(kind: 'scribe' | 'owl' | 'baker'): NpcRig {
  const root = new THREE.Group();
  const body = new THREE.Group();
  const head = new THREE.Group();
  const rightArm = new THREE.Group();
  const leftArm = new THREE.Group();

  const skinMat = new THREE.MeshStandardMaterial({ color: 0xf6cfb0, roughness: 0.65 });
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x1e1612 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xf0be44, roughness: 0.28, metalness: 0.78 });

  if (kind === 'owl') {
    // Perched Great Owl Archivist with tiny golden spectacles!
    const postMat = new THREE.MeshStandardMaterial({ color: 0x6b4524, roughness: 0.8 });
    const featherMat = new THREE.MeshStandardMaterial({ color: 0x7c5940, roughness: 0.85 });
    const bellyMat = new THREE.MeshStandardMaterial({ color: 0xeadac2, roughness: 0.88 });
    const beakMat = new THREE.MeshStandardMaterial({ color: 0xf2a524, roughness: 0.5 });

    const perch = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 0.42, 8), postMat);
    perch.position.y = 0.21;
    perch.castShadow = true;
    root.add(perch);

    body.position.y = 0.42;
    const torso = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), featherMat);
    torso.scale.set(1, 1.18, 0.92);
    torso.position.y = 0.22;
    torso.castShadow = true;
    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), bellyMat);
    belly.position.set(0, 0.2, 0.1);
    body.add(torso, belly);

    // Flapping owl wings
    const wingGeo = new THREE.SphereGeometry(0.14, 8, 6);
    wingGeo.scale(0.35, 1.1, 0.8);
    leftArm.position.set(-0.21, 0.26, 0);
    leftArm.add(new THREE.Mesh(wingGeo, featherMat));
    rightArm.position.set(0.21, 0.26, 0);
    rightArm.add(new THREE.Mesh(wingGeo, featherMat));
    body.add(leftArm, rightArm);

    head.position.set(0, 0.46, 0);
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 10), featherMat);
    const tuftL = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.12, 5), featherMat);
    tuftL.position.set(-0.11, 0.14, 0.02);
    tuftL.rotation.z = 0.35;
    const tuftR = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.12, 5), featherMat);
    tuftR.position.set(0.11, 0.14, 0.02);
    tuftR.rotation.z = -0.35;
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.09, 5), beakMat);
    beak.rotation.x = Math.PI / 2;
    beak.position.set(0, -0.02, 0.17);
    [-0.065, 0.065].forEach((ex) => {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.032, 6, 6), eyeMat);
      eye.position.set(ex, 0.03, 0.14);
      const spec = new THREE.Mesh(new THREE.TorusGeometry(0.048, 0.009, 6, 12), goldMat);
      spec.position.set(ex, 0.03, 0.155);
      head.add(eye, spec);
    });
    head.add(skull, tuftL, tuftR, beak);
    body.add(head);
    root.add(body);
  } else {
    // Storybook Humanoid NPC: Royal Scribe (emerald robes & scroll) OR Village Baker (apron & chef's toque)
    const isScribe = kind === 'scribe';
    const robeMat = new THREE.MeshStandardMaterial({
      color: isScribe ? 0x246b52 : 0xc4513b,
      roughness: 0.78,
    });
    const trimMat = new THREE.MeshStandardMaterial({
      color: isScribe ? 0xe5b84b : 0xfbf5e6,
      roughness: 0.72,
    });

    const robe = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.25, 0.54, 10), robeMat);
    robe.position.y = 0.27;
    robe.castShadow = true;
    const apron = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.38, 0.08), trimMat);
    apron.position.set(0, 0.25, 0.16);
    body.add(robe, apron);

    // Arms
    const armGeo = new THREE.CylinderGeometry(0.048, 0.045, 0.24, 8);
    armGeo.translate(0, -0.1, 0);
    leftArm.position.set(-0.2, 0.48, 0);
    leftArm.add(new THREE.Mesh(armGeo, robeMat));
    rightArm.position.set(0.2, 0.48, 0);
    rightArm.add(new THREE.Mesh(armGeo, robeMat));

    // Signature handheld prop (parchment scroll or crusty baguette!)
    const propMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.036, 0.036, 0.24, 8),
      new THREE.MeshStandardMaterial({ color: isScribe ? 0xf5e3b3 : 0xd69645, roughness: 0.78 }),
    );
    propMesh.rotation.z = Math.PI / 3;
    propMesh.position.set(0.02, -0.2, 0.08);
    leftArm.add(propMesh);
    body.add(leftArm, rightArm);

    // Cheerful storybook head + signature hat
    head.position.set(0, 0.65, 0);
    const face = new THREE.Mesh(new THREE.SphereGeometry(0.165, 12, 10), skinMat);
    face.castShadow = true;
    head.add(face);
    [-0.055, 0.055].forEach((ex) => {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.022, 6, 6), eyeMat);
      eye.position.set(ex, 0.02, 0.15);
      head.add(eye);
    });

    if (isScribe) {
      // Velvet scholar's beret + feather
      const beret = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.14, 0.1, 10), robeMat);
      beret.position.set(0, 0.14, -0.01);
      beret.rotation.z = 0.12;
      const quill = new THREE.Mesh(new THREE.ConeGeometry(0.026, 0.22, 5), trimMat);
      quill.position.set(0.14, 0.22, 0);
      quill.rotation.z = -0.35;
      head.add(beret, quill);
    } else {
      // Puffy pleated baker's toque!
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.08, 10), trimMat);
      band.position.y = 0.13;
      const puff = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), trimMat);
      puff.scale.set(1.1, 0.82, 1.1);
      puff.position.y = 0.24;
      head.add(band, puff);
    }

    body.add(head);
    root.add(body);
  }

  // Tiny floating golden exclamation / storybook gem indicator hovering above NPC
  const bubbleDot = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.068, 0),
    new THREE.MeshBasicMaterial({ color: 0xffe473 }),
  );
  bubbleDot.position.set(0, 1.18, 0);
  root.add(bubbleDot);

  return { root, body, head, rightArm, leftArm, bubbleDot };
}

/** Biome-Specific Ambient Weather Particles: Blossom Petals, Golden Pollen, Rising Lake Mist & Twilight Stardust */
export function createBiomeWeatherParticles(
  biome: WorldBiome,
  center: [number, number, number],
): { group: THREE.Group; motes: WeatherMote[] } {
  const group = new THREE.Group();
  const motes: WeatherMote[] = [];
  const count = biome === 'aqueduct' ? 22 : 28;

  const petalColors = [0xffb8cf, 0xffe3a3, 0xffd4e2, 0xfff4d4];
  const geo =
    biome === 'meadow'
      ? new THREE.PlaneGeometry(0.11, 0.075)
      : biome === 'aqueduct'
      ? new THREE.SphereGeometry(0.16, 7, 6)
      : new THREE.OctahedronGeometry(0.048, 0);

  for (let i = 0; i < count; i++) {
    const color =
      biome === 'meadow'
        ? petalColors[i % petalColors.length]
        : biome === 'river'
        ? 0xfff1a6
        : biome === 'aqueduct'
        ? 0xdff7ff
        : 0x99d9ff;

    const mat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: biome === 'aqueduct' ? 0.24 : biome === 'twilight' ? 0.82 : 0.78,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(geo, mat);
    const x = center[0] + (Math.random() - 0.5) * 14;
    const y = 0.8 + Math.random() * 5.8;
    const z = center[2] + (Math.random() - 0.5) * 14;
    mesh.position.set(x, y, z);
    group.add(mesh);

    motes.push({
      mesh,
      x,
      y,
      z,
      vx: biome === 'meadow' ? 0.35 + Math.random() * 0.28 : (Math.random() - 0.5) * 0.28,
      vy:
        biome === 'meadow'
          ? -(0.32 + Math.random() * 0.22)
          : biome === 'aqueduct'
          ? 0.24 + Math.random() * 0.18
          : (Math.random() - 0.5) * 0.14,
      vz: biome === 'meadow' ? 0.16 + Math.random() * 0.2 : (Math.random() - 0.5) * 0.26,
      spin: 1.2 + Math.random() * 2.2,
      phase: Math.random() * Math.PI * 2,
    });
  }

  return { group, motes };
}
