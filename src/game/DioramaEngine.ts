import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { getMusicTrackForLevel, SoundEngine } from './audio';
import { LEVELS } from './levels';
import {
  AimArcRig,
  BirdRig,
  ButterflyRig,
  CheckpointRig,
  ChestRig,
  createAimArcModel,
  createArchBlockGroup,
  createBeveledBlockGeometry,
  createBiomeWeatherParticles,
  createCheckpointModel,
  createChestModel,
  createCoinModel,
  createCrackedWallModel,
  createDioramaBlock,
  createGemModel,
  createGolemModel,
  createGroundedPromontory,
  createGroundedWorldBackdrop,
  createHeroModel,
  createLadderModel,
  createLiftRailsModel,
  createNpcModel,
  createPropModel,
  createRelicModel,
  createRuneConduitModel,
  createRunestoneModel,
  createSelectionRingModel,
  createSliderTrackModel,
  createSproutModel,
  createSwitchModel,
  createTurnstileWheelModel,
  createWalkTargetModel,
  createWarpDoorModel,
  FireflyItem,
  GolemRig,
  HeroRig,
  NpcRig,
  WaterfallBead,
  WeatherMote,
} from './models';
import { createProceduralTextures, ProceduralTextureSet } from './textures';
import {
  CardinalDir,
  CheckpointDef,
  ChestDef,
  CrackedWallDef,
  GameSettings,
  HoverHintState,
  LadderDef,
  LevelDef,
  LiftDef,
  NpcDef,
  SliderDef,
  StageHudSnapshot,
  StaticBlockDef,
  TurnstileDef,
  TutorialChecklist,
  WarpDoorDef,
} from './types';

// Reusable module-scoped math helpers (zero GC in render loop)
const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _rayDir = new THREE.Vector3();
const _pointerNdc = new THREE.Vector2();

const DIR_VEC: Record<CardinalDir, { x: number; z: number }> = {
  N: { x: 0, z: -1 },
  S: { x: 0, z: 1 },
  E: { x: 1, z: 0 },
  W: { x: -1, z: 0 },
};

interface LiftRuntime {
  def: LiftDef;
  group: THREE.Group;
  targetRaised: boolean;
  currentTopY: number;
  highlightMats: THREE.MeshStandardMaterial[];
}

interface SliderRuntime {
  def: SliderDef;
  group: THREE.Group;
  targetAtEnd: boolean;
  currentX: number;
  currentZ: number;
  highlightMats: THREE.MeshStandardMaterial[];
}

interface TurnstileRuntime {
  def: TurnstileDef;
  group: THREE.Group;
  wheelMesh: THREE.Group;
  rotationIndex: number;
  currentAngle: number;
  targetAngle: number;
  highlightMats: THREE.MeshStandardMaterial[];
}

interface ConduitRuntime {
  switchId: string;
  nodeMats: THREE.MeshStandardMaterial[];
  /** -1 = idle, 0..1 = pulse traveling from switch to mechanism */
  pulseProgress: number;
  pendingTrigger: boolean;
}

interface SwitchRuntime {
  id: string;
  x: number;
  y: number;
  z: number;
  style: 'plate' | 'lever';
  group: THREE.Group;
  pressed: boolean;
  playerWasOn: boolean;
}

interface ChestRuntime {
  def: ChestDef;
  rig: ChestRig;
  opened: boolean;
  openAnim: number;
  highlightMats: THREE.MeshStandardMaterial[];
}

interface SproutRuntime {
  id: string;
  x: number;
  y: number;
  z: number;
  reward: 'coins' | 'gem' | 'runestone';
  gemId?: string;
  group: THREE.Group;
  plucked: boolean;
  pluckAnim: number;
  regrowTimer: number;
}

interface ThrownStoneRuntime {
  mesh: THREE.Group;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  life: number;
}

interface GemRuntime {
  id: string;
  index: number;
  x: number;
  y: number;
  z: number;
  group: THREE.Group;
  collected: boolean;
  visible: boolean;
  popTimer: number;
  /** If true, auto-collects joyfully once popTimer finishes (used for chest gems!) */
  autoCollectAfterPop: boolean;
}

interface CoinRuntime {
  id: string;
  x: number;
  y: number;
  z: number;
  group: THREE.Group;
  collected: boolean;
}

interface PatrolRuntime {
  rig: GolemRig;
  waypoints: Array<{ x: number; y: number; z: number }>;
  speed: number;
  segIndex: number;
  segProgress: number;
  forward: boolean;
  x: number;
  y: number;
  z: number;
  stunTimer: number;
}

interface WarpDoorRuntime {
  def: WarpDoorDef;
  group: THREE.Group;
  keystoneMat: THREE.MeshStandardMaterial;
  standX: number;
  standZ: number;
}

interface CrackedWallRuntime {
  def: CrackedWallDef;
  group: THREE.Group;
  crackMat: THREE.MeshStandardMaterial;
  broken: boolean;
}

interface CheckpointRuntime {
  def: CheckpointDef;
  rig: CheckpointRig;
  activated: boolean;
  unfurlAnim: number;
}

interface NpcRuntime {
  def: NpcDef;
  rig: NpcRig;
  greeted: boolean;
}

interface PropCollider {
  x: number;
  y: number;
  z: number;
  radius: number;
}

interface ParticleItem {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
  gravity: number;
  baseScale: number;
}

export interface EngineCallbacks {
  onHudUpdate: (snapshot: StageHudSnapshot) => void;
  onStageClear: (snapshot: StageHudSnapshot) => void;
  onContextLost: (lost: boolean) => void;
}

function detectSoftwareWebGL(): boolean {
  const gl = document.createElement('canvas').getContext('webgl2');
  if (!gl) return true;
  const ext = gl.getExtension('WEBGL_debug_renderer_info');
  const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
  const gpu = String(gl.getParameter(param));
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
}

export class DioramaEngine {
  private container: HTMLElement;
  private callbacks: EngineCallbacks;
  private sound = new SoundEngine();
  private isSoftwareGl: boolean;

  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private textures: ProceduralTextureSet;
  private envRenderTarget: THREE.WebGLRenderTarget;

  // Lights
  private keyLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private rimLight: THREE.DirectionalLight;

  // Shared geometries & materials
  private beveledBlockGeo: THREE.BufferGeometry;
  private grassCapGeo: THREE.BufferGeometry;
  private blockMaterials: Record<string, THREE.Material>;
  private waterMaterial: THREE.MeshStandardMaterial;

  // Scene hierarchy
  private levelGroup = new THREE.Group();
  private backdropGroup: THREE.Group | null = null;
  private clouds: THREE.Group[] = [];
  private birds: BirdRig[] = [];
  private fireflies: FireflyItem[] = [];
  private butterflies: ButterflyRig[] = [];
  private waterfalls: WaterfallBead[] = [];
  private floatingIsles: THREE.Group[] = [];
  private treeCrowns: THREE.Object3D[] = [];
  private hangingVines: THREE.Object3D[] = [];
  private waterwheels: Array<{ obj: THREE.Object3D; x: number; y: number; z: number }> = [];
  private floatingBooks: THREE.Object3D[] = [];
  private fountainJets: THREE.Object3D[] = [];
  private windmillSails: THREE.Object3D[] = [];
  private selectionRing: THREE.Group;
  private aimArc: AimArcRig;
  private walkTargetMesh: THREE.Mesh;
  private walkTargetPos: THREE.Vector3 | null = null;
  private walkableMeshes: THREE.Object3D[] = [];
  private weatherMotes: WeatherMote[] = [];
  private waterSplashTimer = 0;
  private solidOccluderMeshes: THREE.Object3D[] = [];
  private clickableObjects: THREE.Object3D[] = [];
  private banners: THREE.Object3D[] = [];
  private flames: THREE.Object3D[] = [];

  // Hero & runtime gameplay state
  private hero: HeroRig;
  private currentLevel: LevelDef = LEVELS[0];
  private staticBlocksMap = new Map<string, StaticBlockDef[]>();
  private lifts: LiftRuntime[] = [];
  private sliders: SliderRuntime[] = [];
  private turnstiles: TurnstileRuntime[] = [];
  private conduits: ConduitRuntime[] = [];
  private switches: SwitchRuntime[] = [];
  private chests: ChestRuntime[] = [];
  private sprouts: SproutRuntime[] = [];
  private gems: GemRuntime[] = [];
  private coins: CoinRuntime[] = [];
  private patrols: PatrolRuntime[] = [];
  private warpDoors: WarpDoorRuntime[] = [];
  private crackedWalls: CrackedWallRuntime[] = [];
  private checkpoint: CheckpointRuntime | null = null;
  private checkpointReached = false;
  private respawnPos = new THREE.Vector3();
  private npcs: NpcRuntime[] = [];
  private activeNpcSpeech: { name: string; line: string } | null = null;
  private propColliders: PropCollider[] = [];
  private relicGroup: THREE.Group | null = null;
  private photoMode = false;
  private virtualInput = { x: 0, z: 0 };

  // Particle pool
  private particles: ParticleItem[] = [];
  private particleGroup = new THREE.Group();

  // Player kinematics
  private playerPos = new THREE.Vector3();
  private lastSafePos = new THREE.Vector3();
  private playerVelY = 0;
  private playerYaw = Math.PI;
  private onGround = true;
  private walkCycle = 0;
  private idleTime = 0;
  private movedDistanceAccum = 0;
  private stepTimer = 0;
  private squashTimer = 0;
  private bumpCooldown = 0;
  private bumpCount = 0;
  private holdingRunestone = false;
  private thrownStones: ThrownStoneRuntime[] = [];
  private ledgeHesitationTimer = 0;
  private headlampOn = false;
  private manualTorchOverride: boolean | null = null;

  // Ladder state
  private activeLadder: LadderDef | null = null;
  private ladderProgress = 0;
  private ladderRungSoundAccum = 0;

  // Game mode, tutorial progress & timers
  private playMode: 'opening' | 'playing' | 'cleared' = 'opening';
  private openingOrbitAngle = 0;
  private elapsedSeconds = 0;
  private coinCount = 0;
  private clearCelebrateTimer = 0;
  private toastMessage: string | null = null;
  private toastTimer = 0;
  private lastHudPush = 0;
  private tutorial: TutorialChecklist = {
    moved: false,
    orbited: false,
    slidBlock: false,
    openedChest: false,
    climbedLadder: false,
    usedLift: false,
  };

  // Camera orbit targets (damped snap rotation, close-up follow & stage intro pan)
  private targetOrbitYawOffset = 0;
  private isResettingCamera = false;
  private cameraCloseUp = false;
  private introPanTimer = 0;
  private readonly introPanDuration = 2.1;
  private introCamStart = new THREE.Vector3();
  private introTargetStart = new THREE.Vector3();
  private desiredCamPos = new THREE.Vector3();
  private desiredCamTarget = new THREE.Vector3();

  // Input state & hover tooltips
  private keys = new Set<string>();
  private pointerDownPos = { x: 0, y: 0 };
  private raycaster = new THREE.Raycaster();
  private hoveredMechanismId: string | null = null;
  private hoverHint: HoverHintState | null = null;
  private lastHoverCheck = 0;
  private lastOcclusionCheck = 0;
  private playerOccluded = false;

  // Loop handles
  private frameId = 0;
  private disposed = false;
  private lastTickTime = performance.now();

  constructor(container: HTMLElement, callbacks: EngineCallbacks) {
    this.container = container;
    this.callbacks = callbacks;
    this.isSoftwareGl = detectSoftwareWebGL();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();

    // Studio environment reflection (RoomEnvironment on every device)
    const pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    this.envRenderTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = this.envRenderTarget.texture;
    pmremGenerator.dispose();

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    this.camera = new THREE.PerspectiveCamera(38, width / height, 0.2, 220);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = !this.isSoftwareGl;
    this.controls.dampingFactor = 0.08;
    this.controls.enablePan = false;
    this.controls.minPolarAngle = 0.26;
    this.controls.maxPolarAngle = 1.24;
    this.controls.minDistance = 8.0;
    this.controls.maxDistance = 24.0;
    this.controls.rotateSpeed = 0.85;
    this.controls.addEventListener('start', () => {
      this.isResettingCamera = false;
      this.introPanTimer = 0;
      this.targetOrbitYawOffset = 0;
      if (this.playMode === 'playing' && !this.tutorial.orbited) {
        this.tutorial.orbited = true;
        this.pushHudSnapshot(true);
      }
    });

    // 3-Point Warm/Cool Lighting Rig
    this.hemiLight = new THREE.HemisphereLight(0x99ccff, 0x695443, 1.0);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(0xfff0cc, 2.25);
    this.keyLight.castShadow = !this.isSoftwareGl;
    this.keyLight.shadow.mapSize.width = 2048;
    this.keyLight.shadow.mapSize.height = 2048;
    this.keyLight.shadow.camera.near = 2;
    this.keyLight.shadow.camera.far = 48;
    const d = 11;
    this.keyLight.shadow.camera.left = -d;
    this.keyLight.shadow.camera.right = d;
    this.keyLight.shadow.camera.top = d;
    this.keyLight.shadow.camera.bottom = -d;
    this.keyLight.shadow.bias = -0.0004;
    this.keyLight.shadow.normalBias = 0.025;
    this.scene.add(this.keyLight);
    this.scene.add(this.keyLight.target);

    this.rimLight = new THREE.DirectionalLight(0xffcc80, 0.78);
    this.rimLight.position.set(-10, 9, -12);
    this.scene.add(this.rimLight);

    // Procedural Textures & Materials
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.textures = createProceduralTextures(maxAniso);

    this.beveledBlockGeo = createBeveledBlockGeometry(0.99, 1.0, 0.99, 0.045);
    this.grassCapGeo = createBeveledBlockGeometry(1.035, 0.22, 1.035, 0.055);

    this.waterMaterial = new THREE.MeshStandardMaterial({
      map: this.textures.waterSurface,
      color: 0x35c7e8,
      emissive: 0x0b4c6b,
      emissiveIntensity: 0.2,
      roughness: 0.16,
      metalness: 0.14,
      transparent: true,
      opacity: 0.9,
    });

    this.blockMaterials = {
      grassBase: new THREE.MeshStandardMaterial({
        map: this.textures.grassSide,
        bumpMap: this.textures.stoneBump,
        bumpScale: 0.03,
        roughness: 0.88,
        metalness: 0.0,
      }),
      grassCap: new THREE.MeshStandardMaterial({
        map: this.textures.grassTop,
        roughness: 0.78,
        metalness: 0.0,
      }),
      stone: new THREE.MeshStandardMaterial({
        map: this.textures.stoneBlock,
        bumpMap: this.textures.stoneBump,
        bumpScale: 0.04,
        roughness: 0.78,
        metalness: 0.04,
      }),
      sandstone: new THREE.MeshStandardMaterial({
        map: this.textures.sandstoneBlock,
        bumpMap: this.textures.stoneBump,
        bumpScale: 0.04,
        roughness: 0.74,
        metalness: 0.03,
      }),
      mossStone: new THREE.MeshStandardMaterial({
        map: this.textures.mossStoneBlock,
        bumpMap: this.textures.stoneBump,
        bumpScale: 0.04,
        roughness: 0.82,
        metalness: 0.03,
      }),
      darkSlate: new THREE.MeshStandardMaterial({
        map: this.textures.darkSlateBlock,
        bumpMap: this.textures.stoneBump,
        bumpScale: 0.04,
        roughness: 0.68,
        metalness: 0.08,
      }),
      wood: new THREE.MeshStandardMaterial({
        map: this.textures.woodPlank,
        roughness: 0.72,
        metalness: 0.04,
      }),
      ruin: new THREE.MeshStandardMaterial({
        map: this.textures.mossStoneBlock,
        roughness: 0.84,
      }),
      water: this.waterMaterial,
    };

    // Hero, 3D hover selection ring, runestone aiming arc, click-to-walk marker & particle pool
    this.hero = createHeroModel(this.textures, this.isSoftwareGl);
    this.selectionRing = createSelectionRingModel();
    this.selectionRing.visible = false;
    this.aimArc = createAimArcModel();
    this.walkTargetMesh = createWalkTargetModel();
    this.scene.add(this.levelGroup);
    this.scene.add(this.hero.root);
    this.scene.add(this.selectionRing);
    this.scene.add(this.aimArc.group);
    this.scene.add(this.walkTargetMesh);
    this.scene.add(this.particleGroup);
    this.initParticlePool();

    // Boot into live orbiting Storybook Opening over Stage 1
    this.loadLevel(0, 'opening');

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.bindEvents();
    this.lastTickTime = performance.now();
    this.startLoop();
  }

  private initParticlePool() {
    const geo = new THREE.SphereGeometry(0.08, 8, 6);
    for (let i = 0; i < 56; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0xffe478,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.visible = false;
      this.particleGroup.add(mesh);
      this.particles.push({
        mesh,
        vel: new THREE.Vector3(),
        life: 0,
        maxLife: 0.6,
        gravity: 8,
        baseScale: 1,
      });
    }
  }

  private spawnBurst(x: number, y: number, z: number, colorHex: number, count = 10, speed = 2.8) {
    let spawned = 0;
    for (let i = 0; i < this.particles.length && spawned < count; i++) {
      const p = this.particles[i];
      if (p.life > 0) continue;
      p.life = 0.45 + Math.random() * 0.35;
      p.maxLife = p.life;
      p.gravity = 7.5;
      p.baseScale = 0.7 + Math.random() * 0.7;
      p.mesh.position.set(x, y, z);
      const angle = Math.random() * Math.PI * 2;
      const spd = speed * (0.45 + Math.random() * 0.65);
      p.vel.set(Math.cos(angle) * spd, speed * (0.7 + Math.random() * 0.6), Math.sin(angle) * spd);
      (p.mesh.material as THREE.MeshBasicMaterial).color.setHex(colorHex);
      (p.mesh.material as THREE.MeshBasicMaterial).opacity = 1;
      p.mesh.visible = true;
      spawned++;
    }
  }

  private columnKey(x: number, z: number): string {
    return `${x},${z}`;
  }

  public loadLevel(index: number, mode: 'opening' | 'playing' = 'playing') {
    const level = LEVELS[Math.max(0, Math.min(LEVELS.length - 1, index))];
    this.currentLevel = level;
    this.playMode = mode;
    this.controls.enabled = mode === 'playing';
    this.openingOrbitAngle = level.defaultOrbitYaw - 0.35;
    this.elapsedSeconds = 0;
    this.coinCount = 0;
    this.clearCelebrateTimer = 0;
    this.activeLadder = null;
    this.bumpCooldown = 0;
    this.bumpCount = 0;
    this.holdingRunestone = false;
    this.thrownStones = [];
    this.ledgeHesitationTimer = 0;
    this.introPanTimer = 0;
    this.photoMode = false;
    this.controls.minDistance = 8.0;
    this.walkTargetPos = null;
    this.walkTargetMesh.visible = false;
    this.aimArc.group.visible = false;
    this.checkpointReached = false;
    this.activeNpcSpeech = null;
    this.hero.heldRunestone.visible = false;
    this.hero.victoryCrown.visible = false;
    this.selectionRing.visible = false;
    this.manualTorchOverride = null;
    this.idleTime = 0;
    this.movedDistanceAccum = 0;
    this.hoveredMechanismId = null;
    this.hoverHint = null;
    this.toastMessage = null;
    this.toastTimer = 0;
    this.tutorial = {
      moved: false,
      orbited: false,
      slidBlock: false,
      openedChest: false,
      climbedLadder: false,
      usedLift: false,
    };

    while (this.levelGroup.children.length > 0) {
      const child = this.levelGroup.children[0];
      this.levelGroup.remove(child);
    }
    if (this.backdropGroup) {
      this.scene.remove(this.backdropGroup);
      this.backdropGroup = null;
    }

    this.staticBlocksMap.clear();
    this.lifts = [];
    this.sliders = [];
    this.turnstiles = [];
    this.conduits = [];
    this.switches = [];
    this.chests = [];
    this.sprouts = [];
    this.gems = [];
    this.coins = [];
    this.patrols = [];
    this.warpDoors = [];
    this.crackedWalls = [];
    this.checkpoint = null;
    this.npcs = [];
    this.propColliders = [];
    this.solidOccluderMeshes = [];
    this.walkableMeshes = [];
    this.clickableObjects = [];
    this.banners = [];
    this.flames = [];
    this.treeCrowns = [];
    this.hangingVines = [];
    this.waterwheels = [];
    this.floatingBooks = [];
    this.fountainJets = [];
    this.windmillSails = [];
    this.weatherMotes = [];
    this.clouds = [];
    this.birds = [];
    this.fireflies = [];
    this.butterflies = [];
    this.waterfalls = [];
    this.floatingIsles = [];
    this.relicGroup = null;

    // Configure atmosphere & lights
    const atm = level.atmosphere;
    this.scene.fog = new THREE.FogExp2(atm.fogColor, 0.0115);
    this.keyLight.color.setHex(atm.sunColor);
    this.keyLight.intensity = atm.sunIntensity;
    this.keyLight.position.set(...atm.sunPosition);
    this.keyLight.target.position.set(...level.cameraCenter);
    this.hemiLight.color.setHex(atm.hemiSky);
    this.hemiLight.groundColor.setHex(atm.hemiGround);
    this.hemiLight.intensity = atm.hemiIntensity;
    this.rimLight.color.setHex(atm.rimColor);
    this.rimLight.intensity = atm.rimIntensity;

    // Expansive Grounded Fantasy World Landscape (emerald valleys, lakes, villages, viaducts, alpine mountains)
    const backdrop = createGroundedWorldBackdrop(
      atm.skyTop,
      atm.skyHorizon,
      level.cameraCenter,
      atm.biome,
      this.waterMaterial,
    );
    this.backdropGroup = backdrop.group;
    this.clouds = backdrop.clouds;
    this.birds = backdrop.birds;
    this.fireflies = backdrop.fireflies;
    this.butterflies = backdrop.butterflies;
    this.waterfalls = backdrop.waterfalls;
    this.floatingIsles = backdrop.floatingIsles;
    this.scene.add(this.backdropGroup);

    // Build static blocks + compute island footprint for sculpted rocky underside
    let minX = Infinity;
    let maxX = -Infinity;
    let minZ = Infinity;
    let maxZ = -Infinity;
    for (const blk of level.blocks) {
      if (blk.y === 0) {
        if (blk.x < minX) minX = blk.x;
        if (blk.x > maxX) maxX = blk.x;
        if (blk.z < minZ) minZ = blk.z;
        if (blk.z > maxZ) maxZ = blk.z;
      }
      const key = this.columnKey(blk.x, blk.z);
      const list = this.staticBlocksMap.get(key) || [];
      list.push(blk);
      this.staticBlocksMap.set(key, list);

      if (blk.kind === 'water') {
        const wGeo = new THREE.BoxGeometry(1.0, 0.72, 1.0);
        const wMesh = new THREE.Mesh(wGeo, this.waterMaterial);
        wMesh.position.set(blk.x, blk.y + 0.36, blk.z);
        wMesh.receiveShadow = true;
        this.levelGroup.add(wMesh);
      } else if (blk.kind === 'archX' || blk.kind === 'archZ') {
        const mat = this.blockMaterials[blk.material] || this.blockMaterials.sandstone;
        const arch = createArchBlockGroup(blk.kind === 'archX' ? 'X' : 'Z', mat, this.blockMaterials.stone);
        arch.position.set(blk.x, blk.y + 0.5, blk.z);
        this.levelGroup.add(arch);
        this.solidOccluderMeshes.push(arch);
        this.walkableMeshes.push(arch);
      } else {
        const mesh = createDioramaBlock(
          blk.material,
          this.blockMaterials,
          this.beveledBlockGeo,
          this.grassCapGeo,
        );
        mesh.position.set(blk.x, blk.y + 0.5, blk.z);
        this.levelGroup.add(mesh);
        this.walkableMeshes.push(mesh);
        if (blk.y >= 1) {
          this.solidOccluderMeshes.push(mesh);
        }
      }
    }

    // Mount grounded terraced cliffside promontory descending seamlessly into the valley floor or highland lake!
    if (isFinite(minX)) {
      const promontory = createGroundedPromontory(minX, maxX, minZ, maxZ, atm.biome);
      this.levelGroup.add(promontory);
      promontory.traverse((child) => {
        if (child.name === 'hangingVine') this.hangingVines.push(child);
      });
    }

    // Build Ladders
    for (const lad of level.ladders) {
      const height = lad.yTop - lad.yBottom;
      const ladGroup = createLadderModel(height, lad.facing);
      const dir = DIR_VEC[lad.facing];
      ladGroup.position.set(lad.x + dir.x * 0.52, lad.yBottom, lad.z + dir.z * 0.52);
      this.levelGroup.add(ladGroup);
    }

    // Build Clickable Rune Lifts + Visible Vertical Bronze Guide Rails!
    for (const liftDef of level.lifts) {
      const lg = new THREE.Group();
      const highlightMats: THREE.MeshStandardMaterial[] = [];
      const tex = liftDef.color === 'azure' ? this.textures.runeLiftAzure : this.textures.runeLiftAmber;
      const emissiveHex = liftDef.color === 'azure' ? 0x1a95cc : 0xc97218;

      const mat = new THREE.MeshStandardMaterial({
        map: tex,
        emissive: emissiveHex,
        emissiveIntensity: 0.32,
        roughness: 0.32,
        metalness: 0.22,
      });
      highlightMats.push(mat);

      const pillarHeight = liftDef.highY - liftDef.lowY + 1.0;
      const pillarGeo = createBeveledBlockGeometry(0.92, pillarHeight, 0.92, 0.042);

      for (const tile of liftDef.tiles) {
        // Static bronze corner guide rails showing exact lift travel range!
        const rails = createLiftRailsModel(tile.x, tile.z, liftDef.lowY, liftDef.highY, liftDef.color);
        this.levelGroup.add(rails);

        const block = new THREE.Mesh(pillarGeo, mat);
        block.position.set(tile.x, -pillarHeight / 2, tile.z);
        block.castShadow = true;
        block.receiveShadow = true;
        block.userData.mechanismType = 'lift';
        block.userData.mechanismId = liftDef.id;
        if (liftDef.clickable) {
          block.layers.enable(1);
          this.clickableObjects.push(block);
        }
        lg.add(block);
      }

      const startY = liftDef.initialRaised ? liftDef.highY : liftDef.lowY;
      lg.position.y = startY;
      this.levelGroup.add(lg);
      this.lifts.push({
        def: liftDef,
        group: lg,
        targetRaised: liftDef.initialRaised,
        currentTopY: startY,
        highlightMats,
      });
    }

    // Build Clickable Horizontal Sliding Rune Blocks + Visible Bronze Rail Tracks!
    for (const slDef of level.sliders) {
      const track = createSliderTrackModel(slDef.startX, slDef.startZ, slDef.endX, slDef.endZ, slDef.topY, slDef.color);
      this.levelGroup.add(track);

      const sg = new THREE.Group();
      const highlightMats: THREE.MeshStandardMaterial[] = [];
      const tex = slDef.color === 'amber' ? this.textures.runeSliderAmber : this.textures.runeSliderAzure;
      const emissiveHex = slDef.color === 'amber' ? 0xd47e1c : 0x1a95cc;

      const mat = new THREE.MeshStandardMaterial({
        map: tex,
        emissive: emissiveHex,
        emissiveIntensity: 0.35,
        roughness: 0.3,
        metalness: 0.24,
      });
      highlightMats.push(mat);

      const block = new THREE.Mesh(createBeveledBlockGeometry(0.94, 0.56, 0.94, 0.045), mat);
      block.position.y = -0.28;
      block.castShadow = true;
      block.receiveShadow = true;
      block.userData.mechanismType = 'slider';
      block.userData.mechanismId = slDef.id;
      if (slDef.clickable) {
        block.layers.enable(1);
        this.clickableObjects.push(block);
      }
      sg.add(block);

      // Brass side pull-handles signaling horizontal slide affordance
      const brassMat = new THREE.MeshStandardMaterial({ color: 0xf0c454, roughness: 0.24, metalness: 0.85 });
      [-0.49, 0.49].forEach((side) => {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.024, 8, 16), brassMat);
        ring.rotation.y = Math.PI / 2;
        ring.position.set(side, -0.26, 0);
        ring.userData.mechanismType = 'slider';
        ring.userData.mechanismId = slDef.id;
        if (slDef.clickable) {
          ring.layers.enable(1);
          this.clickableObjects.push(ring);
        }
        sg.add(ring);
      });

      const curX = slDef.initialAtEnd ? slDef.endX : slDef.startX;
      const curZ = slDef.initialAtEnd ? slDef.endZ : slDef.startZ;
      sg.position.set(curX, slDef.topY, curZ);
      this.levelGroup.add(sg);

      this.sliders.push({
        def: slDef,
        group: sg,
        targetAtEnd: slDef.initialAtEnd,
        currentX: curX,
        currentZ: curZ,
        highlightMats,
      });
    }

    // Build Clickable Rotating Turnstile Bridges
    for (const tsDef of level.turnstiles) {
      const tg = new THREE.Group();
      tg.position.set(tsDef.pivotX, tsDef.topY, tsDef.pivotZ);

      const highlightMats: THREE.MeshStandardMaterial[] = [];
      const deckMat = new THREE.MeshStandardMaterial({
        map: this.textures.woodPlank,
        emissive: tsDef.color === 'amber' ? 0x6b3a08 : 0x0b4c6e,
        emissiveIntensity: 0.18,
        roughness: 0.62,
        metalness: 0.08,
      });
      highlightMats.push(deckMat);

      const deckGeo = createBeveledBlockGeometry(0.96, 0.26, 0.96, 0.035);
      for (const arm of tsDef.armOffsets) {
        const plank = new THREE.Mesh(deckGeo, deckMat);
        plank.position.set(arm.dx, -0.13, arm.dz);
        plank.castShadow = true;
        plank.receiveShadow = true;
        plank.userData.mechanismType = 'turnstile';
        plank.userData.mechanismId = tsDef.id;
        if (tsDef.clickable) {
          plank.layers.enable(1);
          this.clickableObjects.push(plank);
        }
        tg.add(plank);
      }

      const wheel = createTurnstileWheelModel(tsDef.color);
      wheel.traverse((child) => {
        if ((child as THREE.Mesh).isMesh) {
          child.userData.mechanismType = 'turnstile';
          child.userData.mechanismId = tsDef.id;
          if (tsDef.clickable) {
            child.layers.enable(1);
            this.clickableObjects.push(child);
          }
          const m = (child as THREE.Mesh).material as THREE.MeshStandardMaterial;
          if (m && m.emissive) highlightMats.push(m);
        }
      });
      tg.add(wheel);

      const initAngle = (tsDef.initialRotationIndex * Math.PI) / 2;
      tg.rotation.y = initAngle;
      this.levelGroup.add(tg);

      this.turnstiles.push({
        def: tsDef,
        group: tg,
        wheelMesh: wheel,
        rotationIndex: tsDef.initialRotationIndex,
        currentAngle: initAngle,
        targetAngle: initAngle,
        highlightMats,
      });
    }

    // Build Switches + Visible Glowing Inlaid Floor Rune Conduits!
    for (const swDef of level.switches) {
      const sg = createSwitchModel(swDef.color, swDef.style);
      sg.position.set(swDef.x, swDef.y, swDef.z);
      this.levelGroup.add(sg);

      if (swDef.conduitPath && swDef.conduitPath.length >= 2) {
        const conduit = createRuneConduitModel(swDef.conduitPath, swDef.color);
        this.levelGroup.add(conduit.group);
        this.conduits.push({
          switchId: swDef.id,
          nodeMats: conduit.nodeMats,
          pulseProgress: -1,
          pendingTrigger: false,
        });
      }

      this.switches.push({
        id: swDef.id,
        x: swDef.x,
        y: swDef.y,
        z: swDef.z,
        style: swDef.style,
        group: sg,
        pressed: false,
        playerWasOn: false,
      });
    }

    // Build Interactive Openable Treasure Chests (with solid colliders & click support!)
    for (const chDef of level.chests) {
      const rig = createChestModel();
      rig.root.position.set(chDef.x, chDef.y, chDef.z);
      rig.root.rotation.y = chDef.rotationY;

      const highlightMats: THREE.MeshStandardMaterial[] = [rig.lockMat];
      rig.root.traverse((child) => {
        if ((child as THREE.Mesh).isMesh) {
          child.userData.mechanismType = 'chest';
          child.userData.mechanismId = chDef.id;
          child.layers.enable(1);
          this.clickableObjects.push(child);
        }
      });

      this.levelGroup.add(rig.root);
      this.propColliders.push({ x: chDef.x, y: chDef.y, z: chDef.z, radius: 0.34 });

      this.chests.push({
        def: chDef,
        rig,
        opened: false,
        openAnim: 0,
        highlightMats,
      });
    }

    // Build Pluckable Glow-Sprouts & Regrowing Runestone Sprouts
    for (const spDef of level.sprouts) {
      const spg = createSproutModel(spDef.reward);
      spg.position.set(spDef.x, spDef.y, spDef.z);
      this.levelGroup.add(spg);
      this.sprouts.push({
        id: spDef.id,
        x: spDef.x,
        y: spDef.y,
        z: spDef.z,
        reward: spDef.reward,
        gemId: spDef.gemId,
        group: spg,
        plucked: false,
        pluckAnim: 0,
        regrowTimer: 0,
      });
    }

    // Build 3 Super-Gems
    level.gems.forEach((gemDef, idx) => {
      const gg = createGemModel(idx, this.isSoftwareGl);
      gg.position.set(gemDef.x, gemDef.y, gemDef.z);
      const isVisible = !gemDef.hiddenInSproutId && !gemDef.hiddenInChestId;
      gg.visible = isVisible;
      this.levelGroup.add(gg);
      this.gems.push({
        id: gemDef.id,
        index: idx,
        x: gemDef.x,
        y: gemDef.y,
        z: gemDef.z,
        group: gg,
        collected: false,
        visible: isVisible,
        popTimer: 0,
        autoCollectAfterPop: false,
      });
    });

    // Build Coins
    for (const cDef of level.coins) {
      const cg = createCoinModel();
      cg.position.set(cDef.x, cDef.y, cDef.z);
      this.levelGroup.add(cg);
      this.coins.push({
        id: cDef.id,
        x: cDef.x,
        y: cDef.y,
        z: cDef.z,
        group: cg,
        collected: false,
      });
    }

    // Build Golden Arcane Chalice Relic
    this.relicGroup = createRelicModel();
    this.relicGroup.position.set(level.relic.x, level.relic.y, level.relic.z);
    this.levelGroup.add(this.relicGroup);

    // Build Patrol Runic Stone Sentinels
    for (const pDef of level.patrols) {
      const rig = createGolemModel();
      const start = pDef.waypoints[0];
      rig.root.position.set(start.x, start.y, start.z);
      this.levelGroup.add(rig.root);
      this.patrols.push({
        rig,
        waypoints: pDef.waypoints,
        speed: pDef.speed,
        segIndex: 0,
        segProgress: 0,
        forward: true,
        x: start.x,
        y: start.y,
        z: start.z,
        stunTimer: 0,
      });
    }

    // Build Fantasy Props & Signature Stage Landmarks + Register Solid Colliders (Zero Phasing!)
    for (const prop of level.props) {
      const pg = createPropModel(prop.kind, prop.color, this.textures);
      const px = prop.x + (prop.offsetX ?? 0);
      const pz = prop.z + (prop.offsetZ ?? 0);
      pg.position.set(px, prop.y, pz);
      if (prop.rotationY) pg.rotation.y = prop.rotationY;
      if (prop.scale) pg.scale.setScalar(prop.scale);
      this.levelGroup.add(pg);

      const flag = pg.getObjectByName('bannerFlag');
      if (flag) this.banners.push(flag);
      const flame = pg.getObjectByName('brazierFlame');
      if (flame) this.flames.push(flame);
      const crown = pg.getObjectByName('treeCrown');
      if (crown) this.treeCrowns.push(crown);
      const wheel = pg.getObjectByName('waterwheelSpinner');
      if (wheel) this.waterwheels.push({ obj: wheel, x: px, y: prop.y, z: pz });
      const book = pg.getObjectByName('floatingBook');
      if (book) this.floatingBooks.push(book);
      const fJet = pg.getObjectByName('fountainJet');
      if (fJet) this.fountainJets.push(fJet);
      const wSails = pg.getObjectByName('windmillSails');
      if (wSails) this.windmillSails.push(wSails);

      const radius = prop.colliderRadius ?? 0.22;
      if (radius > 0) {
        this.propColliders.push({ x: px, y: prop.y, z: pz, radius });
      }
    }

    // Build Hidden Backside Oak Warp Doors
    for (const dDef of level.warpDoors ?? []) {
      const { group: dg, keystoneMat } = createWarpDoorModel(dDef.facing, dDef.color);
      const dir = DIR_VEC[dDef.facing];
      dg.position.set(dDef.x + dir.x * 0.505, dDef.y, dDef.z + dir.z * 0.505);
      dg.traverse((child) => {
        if ((child as THREE.Mesh).isMesh) {
          child.userData.mechanismType = 'door';
          child.userData.mechanismId = dDef.id;
          child.layers.enable(1);
          this.clickableObjects.push(child);
        }
      });
      this.levelGroup.add(dg);
      this.warpDoors.push({
        def: dDef,
        group: dg,
        keystoneMat,
        standX: dDef.x + dir.x * 0.92,
        standZ: dDef.z + dir.z * 0.92,
      });
    }

    // Build Cracked Breakable Masonry Walls
    for (const cwDef of level.crackedWalls ?? []) {
      const { group: cg, crackMat } = createCrackedWallModel();
      cg.position.set(cwDef.x, cwDef.y, cwDef.z);
      this.levelGroup.add(cg);
      this.crackedWalls.push({ def: cwDef, group: cg, crackMat, broken: false });
    }

    // Build Mid-Stage Royal Checkpoint Banner
    if (level.checkpoint) {
      const cpRig = createCheckpointModel();
      cpRig.root.position.set(level.checkpoint.x, level.checkpoint.y, level.checkpoint.z);
      this.levelGroup.add(cpRig.root);
      this.checkpoint = { def: level.checkpoint, rig: cpRig, activated: false, unfurlAnim: 0 };
    }

    // Build Friendly Miniature Storybook NPCs (Scribe, Great Owl, Baker)
    for (const nDef of level.npcs ?? []) {
      const nRig = createNpcModel(nDef.kind);
      nRig.root.position.set(nDef.x, nDef.y, nDef.z);
      nRig.root.rotation.y = nDef.facingY;
      this.levelGroup.add(nRig.root);
      this.propColliders.push({ x: nDef.x, y: nDef.y, z: nDef.z, radius: 0.28 });
      this.npcs.push({ def: nDef, rig: nRig, greeted: false });
    }

    // Build Biome-Specific Floating Weather Ambiance (petals, golden pollen, lake mist, stardust)
    const weather = createBiomeWeatherParticles(atm.biome, level.cameraCenter);
    this.levelGroup.add(weather.group);
    this.weatherMotes = weather.motes;

    // Position Sir Bram the Knight
    this.playerPos.set(level.spawn.x, level.spawn.y, level.spawn.z);
    this.lastSafePos.copy(this.playerPos);
    this.respawnPos.set(level.spawn.x, level.spawn.y, level.spawn.z);
    this.playerVelY = 0;
    this.playerYaw = mode === 'opening' ? 0.55 : level.spawn.facingY;
    this.onGround = true;
    this.hero.root.position.copy(this.playerPos);
    this.hero.root.rotation.y = this.playerYaw;
    this.hero.bodyPivot.scale.set(1, 1, 1);

    // Auto-Torch: off in sunlit kingdoms, automatically lit on twilight stages or dark tunnels
    this.setHeadlamp(Boolean(level.atmosphere.isTwilight), true);

    if (mode === 'opening') {
      const [cx, cy, cz] = level.cameraCenter;
      const dist = level.defaultDistance - 0.55;
      const pitch = 0.39;
      const horiz = Math.cos(pitch) * dist;
      this.controls.target.set(cx - 1.15, cy + 0.42, cz);
      this.camera.position.set(
        cx - 1.15 + Math.sin(this.openingOrbitAngle) * horiz,
        cy + 0.42 + Math.sin(pitch) * dist,
        cz + Math.cos(this.openingOrbitAngle) * horiz,
      );
      this.controls.update();
      this.sound.playMusicTrack('opening');
    } else {
      this.resetCamera(true);
      this.startIntroPan();
      this.sound.playMusicTrack(getMusicTrackForLevel(level.id));
    }
    this.pushHudSnapshot(true);
  }

  /** Smooth 2.1s Captain-Toad-style stage intro pan sweeping from the Lost Crown to the full kingdom */
  private startIntroPan() {
    const lvl = this.currentLevel;
    const rx = lvl.relic.x;
    const ry = lvl.relic.y + 0.55;
    const rz = lvl.relic.z;
    const yaw = lvl.defaultOrbitYaw - 0.55;
    const closeDist = 7.4;
    this.introTargetStart.set(rx, ry, rz);
    this.introCamStart.set(
      rx + Math.sin(yaw) * closeDist * 0.84,
      ry + closeDist * 0.54,
      rz + Math.cos(yaw) * closeDist * 0.84,
    );
    this.camera.position.copy(this.introCamStart);
    this.controls.target.copy(this.introTargetStart);
    this.controls.update();
    this.introPanTimer = this.introPanDuration;
    this.isResettingCamera = false;
  }

  /** Transitions from Storybook Opening smoothly into playable gameplay */
  public beginQuest(stageIndex?: number) {
    const targetIdx = stageIndex ?? this.currentLevel.index;
    const targetLevel = LEVELS[Math.max(0, Math.min(LEVELS.length - 1, targetIdx))];
    this.sound.playQuestStart();
    if (targetIdx !== this.currentLevel.index || this.playMode === 'cleared') {
      this.loadLevel(targetIdx, 'playing');
    } else {
      this.playMode = 'playing';
      this.playerYaw = this.currentLevel.spawn.facingY;
      this.controls.enabled = true;
      this.resetCamera(false);
      this.sound.playMusicTrack(getMusicTrackForLevel(targetLevel.id));
      this.pushHudSnapshot(true);
    }
  }

  public returnToOpening() {
    this.playMode = 'opening';
    this.photoMode = false;
    this.controls.minDistance = 8.0;
    this.controls.enabled = false;
    this.hoverHint = null;
    this.hoveredMechanismId = null;
    this.activeNpcSpeech = null;
    this.walkTargetPos = null;
    this.walkTargetMesh.visible = false;
    this.aimArc.group.visible = false;
    this.keys.clear();
    const dx = this.camera.position.x - (this.currentLevel.cameraCenter[0] - 1.15);
    const dz = this.camera.position.z - this.currentLevel.cameraCenter[2];
    this.openingOrbitAngle = Math.atan2(dx, dz);
    this.sound.playMusicTrack('opening');
    this.pushHudSnapshot(true);
  }

  /** Live 3D Stage Preview on the Title Screen when exploring the Kingdom Atlas */
  public previewStageOnOpening(index: number) {
    if (this.playMode !== 'opening') return;
    if (index < 0 || index >= LEVELS.length || index === this.currentLevel.index) return;
    this.loadLevel(index, 'opening');
  }

  /** Cozy Photo / Inspection Mode: freezes gameplay hazards while allowing close-up 360° orbit */
  public setPhotoMode(on: boolean) {
    if (this.playMode !== 'playing') return;
    this.photoMode = on;
    this.controls.minDistance = on ? 5.2 : 8.0;
    this.introPanTimer = 0;
    if (on) {
      this.hoverHint = null;
      this.hoveredMechanismId = null;
      this.selectionRing.visible = false;
      this.walkTargetPos = null;
      this.walkTargetMesh.visible = false;
      this.aimArc.group.visible = false;
      this.keys.clear();
    }
    this.pushHudSnapshot(true);
  }

  public setVirtualInput(x: number, z: number) {
    this.virtualInput.x = Math.max(-1, Math.min(1, x));
    this.virtualInput.z = Math.max(-1, Math.min(1, z));
    if (Math.hypot(x, z) > 0.1) {
      this.walkTargetPos = null;
      this.walkTargetMesh.visible = false;
      this.introPanTimer = 0;
    }
  }

  public applySettings(settings: GameSettings) {
    this.sound.setVolume(settings.volume);
    this.sound.setMuted(settings.muted);
    this.sound.setMusicEnabled(settings.musicEnabled);
    this.controls.rotateSpeed = (settings.invertOrbit ? -1 : 1) * 0.85 * settings.cameraSensitivity;
  }

  public resetStage() {
    this.loadLevel(this.currentLevel.index, 'playing');
    this.sound.playSwitch();
  }

  public setMuted(muted: boolean) {
    this.sound.setMuted(muted);
  }

  private isPlayerInDarkZone(): boolean {
    if (this.currentLevel.atmosphere.isTwilight) return true;
    const gx = Math.round(this.playerPos.x);
    const gz = Math.round(this.playerPos.z);
    const col = this.staticBlocksMap.get(this.columnKey(gx, gz));
    if (!col) return false;
    for (const blk of col) {
      if ((blk.kind === 'archX' || blk.kind === 'archZ') && Math.abs(this.playerPos.y - blk.y) < 0.45) {
        return true;
      }
    }
    return false;
  }

  public setHeadlamp(on: boolean, silent = false) {
    this.headlampOn = on;
    this.hero.torchGroup.visible = on && !this.activeLadder;
    this.hero.lampCone.visible = on;
    this.hero.lampLight.intensity = on ? (this.isSoftwareGl ? 3.5 : 5.4) : 0;
    this.hero.lampAmbient.intensity = on ? 1.55 : 0;
    this.hero.lampBulbMat.emissiveIntensity = on ? 2.4 : 0.08;
    if (!silent) {
      this.sound.playLampToggle(on);
      this.pushHudSnapshot(true);
    }
  }

  public toggleHeadlamp() {
    const next = !this.headlampOn;
    this.manualTorchOverride = next;
    this.setHeadlamp(next, false);
  }

  public rotateCameraBy(deltaRadians: number) {
    if (this.playMode === 'opening') return;
    this.isResettingCamera = false;
    this.targetOrbitYawOffset += deltaRadians;
    if (!this.tutorial.orbited) {
      this.tutorial.orbited = true;
      this.pushHudSnapshot(true);
    }
  }

  public resetCamera(immediate = false) {
    const lvl = this.currentLevel;
    const [cx, cy, cz] = lvl.cameraCenter;
    this.desiredCamTarget.set(cx, cy, cz);
    const dist = lvl.defaultDistance;
    const pitch = lvl.defaultOrbitPitch;
    const yaw = lvl.defaultOrbitYaw;
    const horiz = Math.cos(pitch) * dist;
    this.desiredCamPos.set(
      cx + Math.sin(yaw) * horiz,
      cy + Math.sin(pitch) * dist,
      cz + Math.cos(yaw) * horiz,
    );

    if (immediate) {
      this.controls.target.copy(this.desiredCamTarget);
      this.camera.position.copy(this.desiredCamPos);
      this.controls.update();
      this.isResettingCamera = false;
    } else {
      this.introPanTimer = 0;
      this.cameraCloseUp = false;
      this.isResettingCamera = true;
    }
    this.targetOrbitYawOffset = 0;
  }

  public toggleCameraZoom() {
    if (this.playMode !== 'playing') return;
    this.introPanTimer = 0;
    this.isResettingCamera = false;
    this.cameraCloseUp = !this.cameraCloseUp;
    this.showToast(this.cameraCloseUp ? 'Close-Up Follow Camera (Z)' : 'Diorama Overview Camera (Z)', 2.0);
    if (!this.cameraCloseUp) {
      this.resetCamera(false);
    }
    this.pushHudSnapshot(true);
  }

  public showSpyglassHint() {
    if (this.playMode !== 'playing') return;
    const nextGemDef = this.currentLevel.gems.find((gDef) => {
      const runtime = this.gems.find((rg) => rg.id === gDef.id);
      return runtime && !runtime.collected;
    });
    this.sound.playSwitch();
    if (nextGemDef) {
      this.showToast(`Spyglass Clue: ${nextGemDef.hint}`, 4.6);
    } else {
      this.showToast('All 3 Super-Gems found — claim the Lost Crown!', 3.4);
    }
  }

  private evaluateBonusCompleted(): boolean {
    const bonus = this.currentLevel.bonusObjective;
    if (bonus.kind === 'allGems') {
      return this.gems.length > 0 && this.gems.every((g) => g.collected);
    }
    if (bonus.kind === 'coinsAtLeast') {
      return this.coinCount >= (bonus.target ?? 8);
    }
    if (bonus.kind === 'noBumps') {
      return this.bumpCount === 0;
    }
    if (bonus.kind === 'openAllChests') {
      return this.chests.length > 0 && this.chests.every((c) => c.opened);
    }
    return false;
  }

  private showToast(msg: string, duration = 2.6) {
    this.toastMessage = msg;
    this.toastTimer = duration;
    this.pushHudSnapshot(true);
  }

  private activateLift(lift: LiftRuntime) {
    lift.targetRaised = !lift.targetRaised;
    if (!this.tutorial.usedLift) {
      this.tutorial.usedLift = true;
      this.pushHudSnapshot(true);
    }
    this.sound.playMechanism();
    const first = lift.def.tiles[0];
    this.spawnBurst(
      first.x,
      lift.currentTopY + 0.15,
      first.z,
      lift.def.color === 'azure' ? 0x5be8ff : 0xffcc52,
      10,
      2.4,
    );
  }

  private activateSlider(slider: SliderRuntime) {
    slider.targetAtEnd = !slider.targetAtEnd;
    if (!this.tutorial.slidBlock) {
      this.tutorial.slidBlock = true;
      this.pushHudSnapshot(true);
    }
    this.sound.playMechanism();
    this.spawnBurst(
      slider.currentX,
      slider.def.topY + 0.15,
      slider.currentZ,
      slider.def.color === 'amber' ? 0xffcc52 : 0x5be8ff,
      10,
      2.4,
    );
  }

  private activateTurnstile(ts: TurnstileRuntime) {
    const playerOnThis = this.isPointOnTurnstile(this.playerPos.x, this.playerPos.y, this.playerPos.z, ts);
    ts.rotationIndex = (ts.rotationIndex + 1) % 4;
    ts.targetAngle += Math.PI / 2;
    this.sound.playMechanism();
    this.spawnBurst(
      ts.def.pivotX,
      ts.def.topY + 0.35,
      ts.def.pivotZ,
      ts.def.color === 'amber' ? 0xffcc52 : 0x5be8ff,
      10,
      2.6,
    );
    if (playerOnThis) {
      const dx = this.playerPos.x - ts.def.pivotX;
      const dz = this.playerPos.z - ts.def.pivotZ;
      if (Math.hypot(dx, dz) < 0.5) {
        this.playerPos.x = ts.def.pivotX;
        this.playerPos.z = ts.def.pivotZ;
      }
    }
  }

  private openChest(chest: ChestRuntime) {
    if (chest.opened) return;
    chest.opened = true;
    chest.openAnim = 0.001;
    this.squashTimer = 0.2;
    this.tutorial.openedChest = true;
    this.sound.playTug();
    this.sound.playChestOpen();
    this.spawnBurst(chest.def.x, chest.def.y + 0.55, chest.def.z, 0xffdc64, 16, 3.4);

    if (chest.def.reward === 'coins') {
      this.coinCount += 8;
      this.showToast('Treasure Chest opened: +8 Gold Coins!');
    } else if (chest.def.reward === 'gem' && chest.def.gemId) {
      const gem = this.gems.find((g) => g.id === chest.def.gemId);
      if (gem && !gem.collected) {
        gem.visible = true;
        gem.group.visible = true;
        gem.popTimer = 0.65;
        gem.autoCollectAfterPop = true;
        this.spawnBurst(chest.def.x, chest.def.y + 0.7, chest.def.z, 0x3ef0b4, 18, 3.8);
        this.showToast('Treasure Chest opened: Super-Gem found!');
      }
    }
    this.pushHudSnapshot(true);
  }

  /** Fires traveling magic pulse along the inlaid floor conduit; triggers linked mechanism on arrival! */
  private fireSwitchConduit(switchId: string) {
    const conduit = this.conduits.find((c) => c.switchId === switchId);
    if (conduit) {
      conduit.pulseProgress = 0;
      conduit.pendingTrigger = true;
      this.sound.playConduitPulse();
    } else {
      this.executeLinkedMechanism(switchId);
    }
  }

  private executeLinkedMechanism(switchId: string) {
    for (const lift of this.lifts) {
      if (lift.def.linkedSwitchId === switchId) this.activateLift(lift);
    }
    for (const slider of this.sliders) {
      if (slider.def.linkedSwitchId === switchId) this.activateSlider(slider);
    }
    for (const ts of this.turnstiles) {
      if (ts.def.linkedSwitchId === switchId) this.activateTurnstile(ts);
    }
  }

  private throwRunestone() {
    if (!this.holdingRunestone) return;
    this.holdingRunestone = false;
    this.hero.heldRunestone.visible = false;
    this.squashTimer = 0.16;
    this.sound.playThrow();

    const mesh = createRunestoneModel();
    const pos = new THREE.Vector3(
      this.playerPos.x + Math.sin(this.playerYaw) * 0.28,
      this.playerPos.y + 0.86,
      this.playerPos.z + Math.cos(this.playerYaw) * 0.28,
    );
    const vel = new THREE.Vector3(
      Math.sin(this.playerYaw) * 5.8,
      3.55,
      Math.cos(this.playerYaw) * 5.8,
    );
    mesh.position.copy(pos);
    this.levelGroup.add(mesh);
    this.thrownStones.push({ mesh, pos, vel, life: 2.4 });
    this.spawnBurst(pos.x, pos.y, pos.z, 0x7ae8ff, 6, 2.0);
    this.pushHudSnapshot(true);
  }

  private useWarpDoor(door: WarpDoorRuntime) {
    const dest = this.warpDoors.find((d) => d.def.id === door.def.pairId);
    if (!dest) return;
    const fxColor = door.def.color === 'amber' ? 0xffcf54 : 0x5be2ff;
    this.sound.playWarpDoor();
    this.spawnBurst(door.standX, door.def.y + 0.5, door.standZ, fxColor, 14, 3.0);
    this.playerPos.set(dest.standX, dest.def.y, dest.standZ);
    this.lastSafePos.copy(this.playerPos);
    const outDir = DIR_VEC[dest.def.facing];
    this.playerYaw = Math.atan2(outDir.x, outDir.z);
    this.playerVelY = 0;
    this.onGround = true;
    this.walkTargetPos = null;
    this.walkTargetMesh.visible = false;
    this.squashTimer = 0.22;
    this.spawnBurst(dest.standX, dest.def.y + 0.55, dest.standZ, fxColor, 16, 3.4);
    this.showToast('Stepped through secret doorway!');
  }

  public triggerPrimaryInteraction() {
    if (this.playMode !== 'playing' || this.photoMode || this.activeLadder) return;

    // 0. Toss held Glowing Runestone!
    if (this.holdingRunestone) {
      this.throwRunestone();
      return;
    }

    // 0.5. Step through nearby Secret Backside Warp Door!
    for (const door of this.warpDoors) {
      const dist = Math.hypot(this.playerPos.x - door.standX, this.playerPos.z - door.standZ);
      if (dist < 0.85 && Math.abs(this.playerPos.y - door.def.y) < 0.55) {
        this.useWarpDoor(door);
        return;
      }
    }

    // 1. Open nearby Treasure Chest!
    for (const ch of this.chests) {
      if (ch.opened) continue;
      const dist = Math.hypot(this.playerPos.x - ch.def.x, this.playerPos.z - ch.def.z);
      if (dist < 1.3 && Math.abs(this.playerPos.y - ch.def.y) < 0.55) {
        this.openChest(ch);
        return;
      }
    }

    // 2. Pluck nearby Glow-Sprout or Throwing Runestone Sprout
    for (const sp of this.sprouts) {
      if (sp.plucked) continue;
      const dist = Math.hypot(this.playerPos.x - sp.x, this.playerPos.z - sp.z);
      if (dist < 0.88 && Math.abs(this.playerPos.y - sp.y) < 0.45) {
        sp.plucked = true;
        sp.pluckAnim = 0.01;
        this.squashTimer = 0.2;
        this.sound.playTug();
        this.sound.playPluck();
        if (sp.reward === 'runestone') {
          this.holdingRunestone = true;
          this.hero.heldRunestone.visible = true;
          sp.regrowTimer = 4.2;
          this.spawnBurst(sp.x, sp.y + 0.35, sp.z, 0x5be2ff, 12, 3.2);
          this.showToast('Glowing Runestone plucked! Press Space to toss it.');
        } else if (sp.reward === 'coins') {
          this.spawnBurst(sp.x, sp.y + 0.3, sp.z, 0x74eb9b, 10, 3.0);
          this.coinCount += 5;
          this.sound.playCoin();
          this.spawnBurst(sp.x, sp.y + 0.5, sp.z, 0xffd54a, 10, 3.4);
          this.showToast('+5 Gold Coins plucked!');
        } else if (sp.reward === 'gem' && sp.gemId) {
          this.spawnBurst(sp.x, sp.y + 0.3, sp.z, 0x74eb9b, 10, 3.0);
          const gem = this.gems.find((g) => g.id === sp.gemId);
          if (gem && !gem.collected) {
            gem.visible = true;
            gem.group.visible = true;
            gem.popTimer = 0.55;
            this.spawnBurst(sp.x, sp.y + 0.6, sp.z, 0x3ef0b4, 14, 3.6);
            this.showToast('Hidden Super-Gem uncovered!');
          }
        }
        this.pushHudSnapshot(true);
        return;
      }
    }

    // 3. Pull nearby Arcane Lever
    for (const sw of this.switches) {
      if (sw.style !== 'lever') continue;
      const dist = Math.hypot(this.playerPos.x - sw.x, this.playerPos.z - sw.z);
      if (dist < 0.98 && Math.abs(this.playerPos.y - sw.y) < 0.5) {
        sw.pressed = !sw.pressed;
        this.sound.playSwitch();
        this.fireSwitchConduit(sw.id);
        return;
      }
    }

    // 4. Activate nearby Sliding Rune Block
    for (const sl of this.sliders) {
      if (!sl.def.clickable) continue;
      const dist = Math.hypot(this.playerPos.x - sl.currentX, this.playerPos.z - sl.currentZ);
      if (dist < 1.3 && Math.abs(this.playerPos.y - sl.def.topY) < 0.6) {
        this.activateSlider(sl);
        return;
      }
    }

    // 5. Activate nearby Clickable Rune Lift
    for (const lift of this.lifts) {
      if (!lift.def.clickable) continue;
      for (const tile of lift.def.tiles) {
        const dist = Math.hypot(this.playerPos.x - tile.x, this.playerPos.z - tile.z);
        if (dist < 1.1 && Math.abs(this.playerPos.y - lift.currentTopY) < 0.65) {
          this.activateLift(lift);
          return;
        }
      }
    }

    // 6. Activate nearby Rotating Turnstile Bridge
    for (const ts of this.turnstiles) {
      if (!ts.def.clickable) continue;
      const dist = Math.hypot(this.playerPos.x - ts.def.pivotX, this.playerPos.z - ts.def.pivotZ);
      if (dist < 1.65 && Math.abs(this.playerPos.y - ts.def.topY) < 0.65) {
        this.activateTurnstile(ts);
        return;
      }
    }
  }

  private getCurrentInteractPrompt(): string | null {
    if (this.playMode !== 'playing' || this.photoMode || this.activeLadder) return null;

    if (this.holdingRunestone) {
      return 'Press Space to Toss Glowing Runestone';
    }

    for (const door of this.warpDoors) {
      if (
        Math.hypot(this.playerPos.x - door.standX, this.playerPos.z - door.standZ) < 0.85 &&
        Math.abs(this.playerPos.y - door.def.y) < 0.55
      ) {
        return 'Press Space or Click to Enter Secret Door';
      }
    }

    for (const ch of this.chests) {
      if (!ch.opened && Math.hypot(this.playerPos.x - ch.def.x, this.playerPos.z - ch.def.z) < 1.3 && Math.abs(this.playerPos.y - ch.def.y) < 0.55) {
        return 'Press Space or Click to Open Treasure Chest';
      }
    }
    for (const sp of this.sprouts) {
      if (!sp.plucked && Math.hypot(this.playerPos.x - sp.x, this.playerPos.z - sp.z) < 0.88 && Math.abs(this.playerPos.y - sp.y) < 0.45) {
        return sp.reward === 'runestone'
          ? 'Press Space to Pluck Throwing Runestone'
          : 'Press Space to Pluck Moon-Sprout';
      }
    }
    for (const sw of this.switches) {
      if (sw.style === 'lever' && Math.hypot(this.playerPos.x - sw.x, this.playerPos.z - sw.z) < 0.98 && Math.abs(this.playerPos.y - sw.y) < 0.5) {
        return 'Press Space to Pull Arcane Lever';
      }
    }
    for (const sl of this.sliders) {
      if (sl.def.clickable && Math.hypot(this.playerPos.x - sl.currentX, this.playerPos.z - sl.currentZ) < 1.25 && Math.abs(this.playerPos.y - sl.def.topY) < 0.5) {
        return 'Click Block or Press Space to Slide Rune Bridge';
      }
    }
    for (const lift of this.lifts) {
      if (!lift.def.clickable) continue;
      for (const tile of lift.def.tiles) {
        if (Math.hypot(this.playerPos.x - tile.x, this.playerPos.z - tile.z) < 0.82 && Math.abs(this.playerPos.y - lift.currentTopY) < 0.4) {
          return lift.targetRaised ? 'Click Lift or Press Space to Lower' : 'Click Lift or Press Space to Raise';
        }
      }
    }
    for (const ts of this.turnstiles) {
      if (!ts.def.clickable) continue;
      if (Math.hypot(this.playerPos.x - ts.def.pivotX, this.playerPos.z - ts.def.pivotZ) < 1.28 && Math.abs(this.playerPos.y - ts.def.topY) < 0.45) {
        return 'Click Wheel or Press Space to Rotate Bridge';
      }
    }
    return null;
  }

  private getHoverLabel(mechanismType: string, mechanismId: string): string | null {
    if (mechanismType === 'lift') {
      const lift = this.lifts.find((l) => l.def.id === mechanismId);
      if (!lift) return null;
      return lift.targetRaised ? 'Click to Lower Rune Lift' : 'Click to Raise Rune Lift';
    }
    if (mechanismType === 'slider') {
      return 'Click to Slide Rune Block';
    }
    if (mechanismType === 'turnstile') {
      return 'Click to Rotate Bridge 90°';
    }
    if (mechanismType === 'chest') {
      const ch = this.chests.find((c) => c.def.id === mechanismId);
      if (!ch || ch.opened) return null;
      const dist = Math.hypot(this.playerPos.x - ch.def.x, this.playerPos.z - ch.def.z);
      return dist < 1.35 && Math.abs(this.playerPos.y - ch.def.y) < 0.55
        ? 'Click to Open Treasure Chest'
        : 'Treasure Chest (Walk closer to open)';
    }
    if (mechanismType === 'door') {
      const door = this.warpDoors.find((d) => d.def.id === mechanismId);
      if (!door) return null;
      const dist = Math.hypot(this.playerPos.x - door.standX, this.playerPos.z - door.standZ);
      return dist < 1.15 && Math.abs(this.playerPos.y - door.def.y) < 0.55
        ? 'Click to Enter Secret Door'
        : 'Secret Doorway (Walk closer to enter)';
    }
    return null;
  }

  private isPointOnTurnstile(px: number, py: number, pz: number, ts: TurnstileRuntime): boolean {
    if (Math.abs(py - ts.def.topY) > 0.35) return false;
    const relX = px - ts.def.pivotX;
    const relZ = pz - ts.def.pivotZ;
    const cosA = Math.cos(-ts.currentAngle);
    const sinA = Math.sin(-ts.currentAngle);
    const lx = relX * cosA + relZ * sinA;
    const lz = -relX * sinA + relZ * cosA;
    for (const arm of ts.def.armOffsets) {
      if (Math.abs(lx - arm.dx) <= 0.52 && Math.abs(lz - arm.dz) <= 0.52) {
        return true;
      }
    }
    return false;
  }

  /** Returns highest walkable surface <= maxY at world (wx, wz), or null if water/void */
  private sampleWalkableFloor(wx: number, wz: number, maxY: number): number | null {
    const gx = Math.round(wx);
    const gz = Math.round(wz);
    let bestY: number | null = null;

    // 1. Static blocks
    const col = this.staticBlocksMap.get(this.columnKey(gx, gz));
    if (col) {
      for (const blk of col) {
        if (blk.kind === 'water') continue;
        const topY = blk.y + 1;
        if (topY <= maxY + 0.24) {
          const blockedAbove = col.some(
            (other) => other.y === blk.y + 1 && other.kind !== 'archX' && other.kind !== 'archZ' && other.kind !== 'water',
          );
          if (!blockedAbove) {
            if (bestY === null || topY > bestY) bestY = topY;
          }
        }
      }
    }

    // 2. Dynamic Lifts
    for (const lift of this.lifts) {
      for (const tile of lift.def.tiles) {
        if (Math.abs(wx - tile.x) <= 0.52 && Math.abs(wz - tile.z) <= 0.52) {
          if (lift.currentTopY <= maxY + 0.28) {
            if (bestY === null || lift.currentTopY > bestY) bestY = lift.currentTopY;
          }
        }
      }
    }

    // 3. Dynamic Horizontal Slider Rune Blocks
    for (const sl of this.sliders) {
      if (Math.abs(wx - sl.currentX) <= 0.53 && Math.abs(wz - sl.currentZ) <= 0.53) {
        if (sl.def.topY <= maxY + 0.26) {
          if (bestY === null || sl.def.topY > bestY) bestY = sl.def.topY;
        }
      }
    }

    // 4. Dynamic Turnstile Bridges
    for (const ts of this.turnstiles) {
      const relX = wx - ts.def.pivotX;
      const relZ = wz - ts.def.pivotZ;
      const cosA = Math.cos(-ts.currentAngle);
      const sinA = Math.sin(-ts.currentAngle);
      const lx = relX * cosA + relZ * sinA;
      const lz = -relX * sinA + relZ * cosA;
      for (const arm of ts.def.armOffsets) {
        if (Math.abs(lx - arm.dx) <= 0.52 && Math.abs(lz - arm.dz) <= 0.52) {
          if (ts.def.topY <= maxY + 0.26) {
            if (bestY === null || ts.def.topY > bestY) bestY = ts.def.topY;
          }
        }
      }
    }

    return bestY;
  }

  /** Checks static walls, lift sides, AND solid prop/chest colliders so Bram never phases through objects! */
  private isSolidWallAt(wx: number, py: number, wz: number): boolean {
    const r = 0.24;

    // 1. Solid prop & treasure chest cylindrical colliders!
    for (const col of this.propColliders) {
      if (Math.abs(py - col.y) < 0.72) {
        const dist = Math.hypot(wx - col.x, wz - col.z);
        if (dist < col.radius + r * 0.85) {
          return true;
        }
      }
    }

    // 2. Static blocks & arch pillars
    const sampleOffsets = [
      [0, 0],
      [r, 0],
      [-r, 0],
      [0, r],
      [0, -r],
    ];

    for (const [ox, oz] of sampleOffsets) {
      const sx = wx + ox;
      const sz = wz + oz;
      const gx = Math.round(sx);
      const gz = Math.round(sz);

      const col = this.staticBlocksMap.get(this.columnKey(gx, gz));
      if (col) {
        for (const blk of col) {
          if (blk.kind === 'water') continue;
          if (py < blk.y + 0.78 && py + 0.72 > blk.y + 0.08) {
            if (blk.kind === 'archX') {
              if (Math.abs(sz - blk.z) > 0.27) return true;
            } else if (blk.kind === 'archZ') {
              if (Math.abs(sx - blk.x) > 0.27) return true;
            } else {
              return true;
            }
          }
        }
      }

      // Dynamic lift sides
      for (const lift of this.lifts) {
        for (const tile of lift.def.tiles) {
          if (Math.abs(sx - tile.x) < 0.48 && Math.abs(sz - tile.z) < 0.48) {
            if (py < lift.currentTopY - 0.24) return true;
          }
        }
      }

      // Intact Cracked Masonry Walls (solid until shattered by a thrown Runestone!)
      for (const cw of this.crackedWalls) {
        if (cw.broken) continue;
        if (Math.abs(sx - cw.def.x) < 0.49 && Math.abs(sz - cw.def.z) < 0.49) {
          if (py < cw.def.y + 0.85 && py + 0.72 > cw.def.y + 0.05) return true;
        }
      }
    }

    return false;
  }

  /** Determines the surface texture under Sir Bram's sabatons for tactile surface-aware footsteps */
  private sampleSurfaceMaterial(wx: number, wy: number, wz: number): 'grass' | 'stone' | 'wood' {
    for (const ts of this.turnstiles) {
      if (this.isPointOnTurnstile(wx, wy, wz, ts)) return 'wood';
    }
    const gx = Math.round(wx);
    const gz = Math.round(wz);
    const col = this.staticBlocksMap.get(this.columnKey(gx, gz));
    if (col) {
      let bestBlk: StaticBlockDef | null = null;
      for (const blk of col) {
        if (blk.kind === 'water') continue;
        const topY = blk.y + 1;
        if (topY <= wy + 0.28 && (!bestBlk || topY > bestBlk.y + 1)) {
          bestBlk = blk;
        }
      }
      if (bestBlk) {
        if (bestBlk.material === 'grass') return 'grass';
        if (bestBlk.material === 'wood') return 'wood';
      }
    }
    return 'stone';
  }

  private tryStartLadder(moveDirX: number, moveDirZ: number): boolean {
    if (!this.onGround) return false;
    if (Math.hypot(moveDirX, moveDirZ) < 0.2) return false;

    for (const lad of this.currentLevel.ladders) {
      const dir = DIR_VEC[lad.facing];

      const bottomX = lad.x + dir.x * 0.85;
      const bottomZ = lad.z + dir.z * 0.85;
      const distBottom = Math.hypot(this.playerPos.x - bottomX, this.playerPos.z - bottomZ);
      if (distBottom < 0.48 && Math.abs(this.playerPos.y - lad.yBottom) < 0.25) {
        if (moveDirX * -dir.x + moveDirZ * -dir.z > 0.4) {
          if (this.holdingRunestone) {
            this.holdingRunestone = false;
            this.hero.heldRunestone.visible = false;
          }
          this.activeLadder = lad;
          this.ladderProgress = lad.yBottom + 0.08;
          this.playerPos.set(lad.x + dir.x * 0.62, this.ladderProgress, lad.z + dir.z * 0.62);
          this.playerYaw = Math.atan2(-dir.x, -dir.z);
          if (!this.tutorial.climbedLadder) {
            this.tutorial.climbedLadder = true;
            this.pushHudSnapshot(true);
          }
          this.sound.playLadderRung();
          return true;
        }
      }

      const distTop = Math.hypot(this.playerPos.x - lad.x, this.playerPos.z - lad.z);
      if (distTop < 0.56 && Math.abs(this.playerPos.y - lad.yTop) < 0.25) {
        if (moveDirX * dir.x + moveDirZ * dir.z > 0.52) {
          if (this.holdingRunestone) {
            this.holdingRunestone = false;
            this.hero.heldRunestone.visible = false;
          }
          this.activeLadder = lad;
          this.ladderProgress = lad.yTop - 0.12;
          this.playerPos.set(lad.x + dir.x * 0.62, this.ladderProgress, lad.z + dir.z * 0.62);
          this.playerYaw = Math.atan2(-dir.x, -dir.z);
          if (!this.tutorial.climbedLadder) {
            this.tutorial.climbedLadder = true;
            this.pushHudSnapshot(true);
          }
          this.sound.playLadderRung();
          return true;
        }
      }
    }

    return false;
  }

  private updateMechanisms(dt: number, elapsed: number) {
    // 1. Glowing Inlaid Rune Conduits (traveling energy pulse from switch -> mechanism!)
    for (const cond of this.conduits) {
      const n = cond.nodeMats.length;
      if (cond.pulseProgress >= 0) {
        cond.pulseProgress += dt * 2.8;
        for (let i = 0; i < n; i++) {
          const nodePos = i / Math.max(1, n - 1);
          const dist = Math.abs(cond.pulseProgress - nodePos);
          cond.nodeMats[i].emissiveIntensity = dist < 0.28 ? 2.4 : 0.65;
        }
        if (cond.pulseProgress >= 1.05) {
          if (cond.pendingTrigger) {
            cond.pendingTrigger = false;
            this.executeLinkedMechanism(cond.switchId);
          }
          if (cond.pulseProgress >= 1.45) {
            cond.pulseProgress = -1;
          }
        }
      } else {
        // Gentle idle breathing glow along the inlaid floor conduit
        const idleGlow = 0.28 + Math.sin(elapsed * 2.4) * 0.1;
        for (let i = 0; i < n; i++) {
          cond.nodeMats[i].emissiveIntensity = THREE.MathUtils.damp(cond.nodeMats[i].emissiveIntensity, idleGlow, 6, dt);
        }
      }
    }

    // 2. Lifts
    for (const lift of this.lifts) {
      const targetY = lift.targetRaised ? lift.def.highY : lift.def.lowY;
      const prevY = lift.currentTopY;
      const wasMoving = Math.abs(prevY - targetY) >= 0.006;
      lift.currentTopY = THREE.MathUtils.damp(lift.currentTopY, targetY, 7.5, dt);
      if (Math.abs(lift.currentTopY - targetY) < 0.006) {
        lift.currentTopY = targetY;
        if (wasMoving) this.sound.playSnap();
      }
      lift.group.position.y = lift.currentTopY;

      const deltaY = lift.currentTopY - prevY;
      if (Math.abs(deltaY) > 0.0001 && !this.activeLadder) {
        const onThisLift = lift.def.tiles.some(
          (t) =>
            Math.abs(this.playerPos.x - t.x) <= 0.52 &&
            Math.abs(this.playerPos.z - t.z) <= 0.52 &&
            Math.abs(this.playerPos.y - prevY) < 0.25,
        );
        if (onThisLift) {
          this.playerPos.y += deltaY;
          this.onGround = true;
          this.playerVelY = 0;
        }
      }

      const isHovered = this.hoveredMechanismId === lift.def.id;
      const pulse = isHovered ? 0.95 : 0.3 + Math.sin(elapsed * 3.0) * 0.08;
      for (const m of lift.highlightMats) {
        m.emissiveIntensity = THREE.MathUtils.damp(m.emissiveIntensity, pulse, 10, dt);
      }
    }

    // 3. Horizontal Slider Rune Blocks
    for (const sl of this.sliders) {
      const targetX = sl.targetAtEnd ? sl.def.endX : sl.def.startX;
      const targetZ = sl.targetAtEnd ? sl.def.endZ : sl.def.startZ;
      const prevX = sl.currentX;
      const prevZ = sl.currentZ;
      const wasMoving = Math.hypot(prevX - targetX, prevZ - targetZ) >= 0.008;

      sl.currentX = THREE.MathUtils.damp(sl.currentX, targetX, 6.8, dt);
      sl.currentZ = THREE.MathUtils.damp(sl.currentZ, targetZ, 6.8, dt);
      if (Math.hypot(sl.currentX - targetX, sl.currentZ - targetZ) < 0.008) {
        sl.currentX = targetX;
        sl.currentZ = targetZ;
        if (wasMoving) this.sound.playSnap();
      }

      sl.group.position.set(sl.currentX, sl.def.topY, sl.currentZ);

      // Carry Bram horizontally if riding on top of the sliding block!
      const dx = sl.currentX - prevX;
      const dz = sl.currentZ - prevZ;
      if ((Math.abs(dx) > 0.0001 || Math.abs(dz) > 0.0001) && !this.activeLadder) {
        if (
          Math.abs(this.playerPos.x - prevX) <= 0.53 &&
          Math.abs(this.playerPos.z - prevZ) <= 0.53 &&
          Math.abs(this.playerPos.y - sl.def.topY) < 0.25
        ) {
          this.playerPos.x += dx;
          this.playerPos.z += dz;
        }
      }

      const isHovered = this.hoveredMechanismId === sl.def.id;
      const pulse = isHovered ? 0.95 : 0.34 + Math.sin(elapsed * 3.2) * 0.09;
      for (const m of sl.highlightMats) {
        m.emissiveIntensity = THREE.MathUtils.damp(m.emissiveIntensity, pulse, 10, dt);
      }
    }

    // 4. Turnstile Bridges
    for (const ts of this.turnstiles) {
      const prevAngle = ts.currentAngle;
      ts.currentAngle = THREE.MathUtils.damp(ts.currentAngle, ts.targetAngle, 7.5, dt);
      if (Math.abs(ts.currentAngle - ts.targetAngle) < 0.002) ts.currentAngle = ts.targetAngle;
      ts.group.rotation.y = ts.currentAngle;

      const deltaAngle = ts.currentAngle - prevAngle;
      if (Math.abs(deltaAngle) > 0.0001 && !this.activeLadder) {
        if (this.isPointOnTurnstile(this.playerPos.x, this.playerPos.y, this.playerPos.z, ts)) {
          const rx = this.playerPos.x - ts.def.pivotX;
          const rz = this.playerPos.z - ts.def.pivotZ;
          const c = Math.cos(deltaAngle);
          const s = Math.sin(deltaAngle);
          this.playerPos.x = ts.def.pivotX + rx * c + rz * s;
          this.playerPos.z = ts.def.pivotZ - rx * s + rz * c;
          this.playerYaw += deltaAngle;
        }
      }

      const isHovered = this.hoveredMechanismId === ts.def.id;
      for (const m of ts.highlightMats) {
        m.emissiveIntensity = THREE.MathUtils.damp(m.emissiveIntensity, isHovered ? 0.78 : 0.22, 10, dt);
      }
    }

    // 5. Switches (Floor Plates & Levers)
    for (const sw of this.switches) {
      if (sw.style === 'plate') {
        const onPlate =
          Math.hypot(this.playerPos.x - sw.x, this.playerPos.z - sw.z) < 0.45 &&
          Math.abs(this.playerPos.y - sw.y) < 0.25;
        if (onPlate && !sw.playerWasOn && this.playMode === 'playing') {
          sw.pressed = !sw.pressed;
          this.sound.playSwitch();
          this.fireSwitchConduit(sw.id);
        }
        sw.playerWasOn = onPlate;
        const pad = sw.group.getObjectByName('switchPad');
        if (pad) {
          pad.position.y = THREE.MathUtils.damp(pad.position.y, onPlate ? 0.045 : 0.085, 14, dt);
        }
      } else {
        const arm = sw.group.getObjectByName('leverArm');
        if (arm) {
          arm.rotation.z = THREE.MathUtils.damp(arm.rotation.z, sw.pressed ? -0.45 : 0.45, 12, dt);
        }
      }
    }

    // 6. Openable Treasure Chests lid & light pillar animation
    for (const ch of this.chests) {
      if (ch.opened) {
        ch.openAnim = Math.min(1, ch.openAnim + dt * 3.2);
        const eased = 1 - Math.pow(1 - ch.openAnim, 3);
        ch.rig.lidPivot.rotation.x = -eased * 1.95;
        const beamMat = ch.rig.glowBeam.material as THREE.MeshBasicMaterial;
        beamMat.opacity = ch.openAnim < 0.85 ? eased * 0.34 : Math.max(0.08, (1 - ch.openAnim) * 1.6);
      } else {
        const isHovered = this.hoveredMechanismId === ch.def.id;
        ch.rig.lockMat.emissiveIntensity = THREE.MathUtils.damp(
          ch.rig.lockMat.emissiveIntensity,
          isHovered ? 1.5 : 0.55 + Math.sin(elapsed * 3.5) * 0.18,
          10,
          dt,
        );
      }
    }

    // 7. Pulsing glow on Warp Door keystones & Cracked Masonry fissures
    for (const door of this.warpDoors) {
      const isHovered = this.hoveredMechanismId === door.def.id;
      door.keystoneMat.emissiveIntensity = isHovered ? 2.1 : 0.85 + Math.sin(elapsed * 3.4) * 0.25;
    }
    for (const cw of this.crackedWalls) {
      if (!cw.broken) {
        cw.crackMat.emissiveIntensity = 0.65 + Math.sin(elapsed * 4.2 + cw.def.x) * 0.28;
      }
    }

    // 8. 3D Golden Hover Selection Ring framing hovered interactive mechanisms, chests & doors
    let ringVisible = false;
    if (this.playMode === 'playing' && !this.photoMode && this.hoveredMechanismId) {
      const id = this.hoveredMechanismId;
      const sl = this.sliders.find((s) => s.def.id === id);
      if (sl) {
        this.selectionRing.position.set(sl.currentX, sl.def.topY + 0.03, sl.currentZ);
        ringVisible = true;
      } else {
        const lift = this.lifts.find((l) => l.def.id === id);
        if (lift && lift.def.tiles.length > 0) {
          let sx = 0;
          let sz = 0;
          for (const t of lift.def.tiles) {
            sx += t.x;
            sz += t.z;
          }
          this.selectionRing.position.set(sx / lift.def.tiles.length, lift.currentTopY + 0.03, sz / lift.def.tiles.length);
          ringVisible = true;
        } else {
          const ts = this.turnstiles.find((t) => t.def.id === id);
          if (ts) {
            this.selectionRing.position.set(ts.def.pivotX, ts.def.topY + 0.03, ts.def.pivotZ);
            ringVisible = true;
          } else {
            const ch = this.chests.find((c) => c.def.id === id && !c.opened);
            if (ch) {
              this.selectionRing.position.set(ch.def.x, ch.def.y + 0.03, ch.def.z);
              ringVisible = true;
            } else {
              const door = this.warpDoors.find((d) => d.def.id === id);
              if (door) {
                this.selectionRing.position.set(door.standX, door.def.y + 0.03, door.standZ);
                ringVisible = true;
              }
            }
          }
        }
      }
    }
    this.selectionRing.visible = ringVisible;
    if (ringVisible) {
      this.selectionRing.rotation.y = elapsed * 1.35;
      const pulseScale = 1 + Math.sin(elapsed * 5.2) * 0.045;
      this.selectionRing.scale.setScalar(pulseScale);
    }
  }

  private updateKnightIdle(dt: number, elapsed: number) {
    this.idleTime += dt;
    // Steady breathing, breeze-fluttering scarlet plume & knight cape
    this.hero.bodyPivot.rotation.z = THREE.MathUtils.damp(this.hero.bodyPivot.rotation.z, 0, 12, dt);
    this.hero.bodyPivot.position.y = Math.sin(elapsed * 2.4) * 0.014;
    this.hero.leftFoot.rotation.x = THREE.MathUtils.damp(this.hero.leftFoot.rotation.x, 0, 12, dt);
    this.hero.rightFoot.rotation.x = THREE.MathUtils.damp(this.hero.rightFoot.rotation.x, 0, 12, dt);
    this.hero.leftFoot.position.y = 0.12;
    this.hero.rightFoot.position.y = 0.12;
    this.hero.backpackGroup.rotation.z = THREE.MathUtils.damp(this.hero.backpackGroup.rotation.z, 0, 10, dt);

    // Gentle wind flutter on plume & cape
    this.hero.plumeGroup.rotation.x = Math.sin(elapsed * 3.1) * 0.07;
    this.hero.plumeGroup.rotation.z = Math.cos(elapsed * 2.3) * 0.06;
    this.hero.capeGroup.rotation.x = 0.06 + Math.sin(elapsed * 2.6) * 0.07;

    // Periodic curious helmet look-around
    const lookCycle = this.idleTime % 7.2;
    let targetHeadYaw = 0;
    let targetHeadRoll = 0;
    if (lookCycle > 1.4 && lookCycle < 2.8) {
      targetHeadYaw = 0.34;
      targetHeadRoll = 0.06;
    } else if (lookCycle > 3.2 && lookCycle < 4.5) {
      targetHeadYaw = -0.32;
      targetHeadRoll = -0.05;
    }
    this.hero.headGroup.rotation.x = THREE.MathUtils.damp(this.hero.headGroup.rotation.x, 0, 10, dt);
    this.hero.headGroup.rotation.y = THREE.MathUtils.damp(this.hero.headGroup.rotation.y, targetHeadYaw, 5.5, dt);
    this.hero.headGroup.rotation.z = THREE.MathUtils.damp(this.hero.headGroup.rotation.z, targetHeadRoll, 5.5, dt);

    // Overhead hold when carrying a Glowing Runestone; medieval torch forward when lit; periodic knight salute otherwise
    if (this.holdingRunestone) {
      this.hero.leftArm.rotation.x = THREE.MathUtils.damp(this.hero.leftArm.rotation.x, -2.62, 12, dt);
      this.hero.rightArm.rotation.x = THREE.MathUtils.damp(this.hero.rightArm.rotation.x, -2.62, 12, dt);
      this.hero.leftArm.rotation.z = THREE.MathUtils.damp(this.hero.leftArm.rotation.z, -0.24, 12, dt);
      this.hero.rightArm.rotation.z = THREE.MathUtils.damp(this.hero.rightArm.rotation.z, 0.24, 12, dt);
      this.hero.heldRunestone.rotation.y = elapsed * 2.2;
    } else if (this.headlampOn) {
      this.hero.rightArm.rotation.x = THREE.MathUtils.damp(
        this.hero.rightArm.rotation.x,
        -0.72 + Math.sin(elapsed * 2.4) * 0.04,
        9,
        dt,
      );
      this.hero.rightArm.rotation.z = THREE.MathUtils.damp(this.hero.rightArm.rotation.z, 0.08, 9, dt);
      this.hero.leftArm.rotation.x = THREE.MathUtils.damp(this.hero.leftArm.rotation.x, 0, 8, dt);
      this.hero.leftArm.rotation.z = THREE.MathUtils.damp(this.hero.leftArm.rotation.z, 0, 10, dt);
    } else {
      const flourishActive = lookCycle > 5.2 && lookCycle < 6.5;
      const targetRightArmX = flourishActive ? -0.95 + Math.sin((lookCycle - 5.2) * 8) * 0.15 : 0;
      const targetRightArmZ = flourishActive ? 0.32 : 0;
      this.hero.rightArm.rotation.x = THREE.MathUtils.damp(this.hero.rightArm.rotation.x, targetRightArmX, 8, dt);
      this.hero.rightArm.rotation.z = THREE.MathUtils.damp(this.hero.rightArm.rotation.z, targetRightArmZ, 8, dt);
      this.hero.leftArm.rotation.x = THREE.MathUtils.damp(this.hero.leftArm.rotation.x, flourishActive ? 0.22 : 0, 8, dt);
      this.hero.leftArm.rotation.z = THREE.MathUtils.damp(this.hero.leftArm.rotation.z, 0, 10, dt);
    }
  }

  private updatePlayer(dt: number, elapsed: number) {
    // Organic flickering medieval torch flame when lit
    if (this.headlampOn) {
      const flick = 0.92 + Math.sin(elapsed * 15.5) * 0.11 + Math.cos(elapsed * 23.0) * 0.05;
      this.hero.torchFlame.scale.set(0.88 * flick, 1.18 * (1.88 - flick * 0.8), 0.88 * flick);
      this.hero.torchFlame.rotation.y = elapsed * 3.8;
      this.hero.lampLight.intensity = (this.isSoftwareGl ? 3.5 : 5.4) * (0.94 + Math.sin(elapsed * 13) * 0.06);
    }

    if (this.playMode === 'opening') {
      this.updateKnightIdle(dt, elapsed);
      this.hero.root.position.copy(this.playerPos);
      this.hero.root.rotation.y = this.playerYaw;
      return;
    }

    if (this.playMode === 'cleared') {
      // Heroic Lost Crown Victory Pose: face camera, hoist the gleaming Lost Crown overhead & cheer!
      this.clearCelebrateTimer += dt;
      this.hero.torchGroup.visible = false;
      const camYaw = Math.atan2(
        this.camera.position.x - this.playerPos.x,
        this.camera.position.z - this.playerPos.z,
      );
      let yawDiff = camYaw - this.hero.root.rotation.y;
      while (yawDiff > Math.PI) yawDiff -= Math.PI * 2;
      while (yawDiff < -Math.PI) yawDiff += Math.PI * 2;
      this.hero.root.rotation.y += yawDiff * Math.min(1, dt * 8);

      const hop = Math.abs(Math.sin(this.clearCelebrateTimer * 5.6)) * 0.16;
      this.hero.bodyPivot.position.y = hop;
      this.hero.bodyPivot.rotation.z = Math.sin(this.clearCelebrateTimer * 5.6) * 0.06;
      this.hero.leftArm.rotation.x = THREE.MathUtils.damp(this.hero.leftArm.rotation.x, -2.58, 12, dt);
      this.hero.rightArm.rotation.x = THREE.MathUtils.damp(this.hero.rightArm.rotation.x, -2.58, 12, dt);
      this.hero.leftArm.rotation.z = THREE.MathUtils.damp(this.hero.leftArm.rotation.z, -0.26, 12, dt);
      this.hero.rightArm.rotation.z = THREE.MathUtils.damp(this.hero.rightArm.rotation.z, 0.26, 12, dt);
      this.hero.victoryCrown.rotation.y = elapsed * 1.8;
      this.hero.victoryCrown.position.y = 1.06 + Math.sin(elapsed * 5.6) * 0.035;
      this.hero.capeGroup.rotation.x = 0.34 + Math.sin(elapsed * 10) * 0.12;
      this.hero.plumeGroup.rotation.x = -0.16 + Math.sin(elapsed * 10) * 0.12;
      this.hero.headGroup.rotation.x = THREE.MathUtils.damp(this.hero.headGroup.rotation.x, -0.1, 8, dt);
      this.hero.headGroup.rotation.y = THREE.MathUtils.damp(this.hero.headGroup.rotation.y, 0, 8, dt);
      return;
    }

    // Automatic torch lighting inside dark gothic archways & twilight towers (unless manually overridden)
    if (this.manualTorchOverride === null) {
      const shouldLight = this.isPlayerInDarkZone();
      if (this.headlampOn !== shouldLight) {
        this.setHeadlamp(shouldLight, false);
      }
    }

    if (this.bumpCooldown > 0) {
      this.bumpCooldown = Math.max(0, this.bumpCooldown - dt);
    }

    let inForward = this.virtualInput.z;
    let inRight = this.virtualInput.x;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) inForward += 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) inForward -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) inRight += 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) inRight -= 1;

    this.camera.getWorldDirection(_v1);
    _v1.y = 0;
    if (_v1.lengthSq() < 0.0001) _v1.set(0, 0, -1);
    _v1.normalize();
    _v2.set(-_v1.z, 0, _v1.x);

    let moveX = _v1.x * inForward + _v2.x * inRight;
    let moveZ = _v1.z * inForward + _v2.z * inRight;
    let moveMag = Math.hypot(moveX, moveZ);
    if (moveMag > 0.05) {
      this.walkTargetPos = null;
      this.walkTargetMesh.visible = false;
      moveX /= moveMag;
      moveZ /= moveMag;
    } else if (this.walkTargetPos && !this.activeLadder) {
      const dx = this.walkTargetPos.x - this.playerPos.x;
      const dz = this.walkTargetPos.z - this.playerPos.z;
      const dist = Math.hypot(dx, dz);
      if (dist < 0.16) {
        this.walkTargetPos = null;
        this.walkTargetMesh.visible = false;
      } else {
        moveX = dx / dist;
        moveZ = dz / dist;
        moveMag = 1;
        this.walkTargetMesh.scale.setScalar(1 + Math.sin(elapsed * 6.5) * 0.12);
      }
    }

    // Expressive Rung-Over-Rung Ladder Climbing Animation
    if (this.activeLadder) {
      this.hero.torchGroup.visible = false;
      const lad = this.activeLadder;
      const dir = DIR_VEC[lad.facing];
      const climbInput = inForward !== 0 ? inForward : -(moveX * dir.x + moveZ * dir.z);
      const climbSpeed = 2.45;
      this.ladderProgress += climbInput * climbSpeed * dt;
      this.playerPos.set(lad.x + dir.x * 0.62, this.ladderProgress, lad.z + dir.z * 0.62);

      if (Math.abs(climbInput) > 0.1) {
        this.walkCycle += dt * 11.5 * Math.sign(climbInput);
        this.ladderRungSoundAccum += Math.abs(climbInput) * dt * climbSpeed;
        if (this.ladderRungSoundAccum > 0.32) {
          this.ladderRungSoundAccum = 0;
          this.sound.playLadderRung();
        }
      }

      const climbWave = Math.sin(this.walkCycle);
      const reachL = Math.max(0, climbWave);
      const reachR = Math.max(0, -climbWave);

      // High alternating gauntlet reaches flared outward so climbing reads unmistakably from behind!
      this.hero.leftArm.rotation.x = -2.1 - reachL * 0.65;
      this.hero.rightArm.rotation.x = -2.1 - reachR * 0.65;
      this.hero.leftArm.rotation.z = -0.35 - reachL * 0.28;
      this.hero.rightArm.rotation.z = 0.35 + reachR * 0.28;

      // High alternating armored boot steps matching opposite gauntlet reach
      this.hero.leftFoot.position.y = 0.12 + reachR * 0.16;
      this.hero.rightFoot.position.y = 0.12 + reachL * 0.16;
      this.hero.leftFoot.rotation.x = -reachR * 0.65;
      this.hero.rightFoot.rotation.x = -reachL * 0.65;

      // Side-to-side hip climb sway, vertical rung pull bounce & trailing plume/cape
      this.hero.bodyPivot.rotation.z = climbWave * 0.16;
      this.hero.bodyPivot.position.y = Math.abs(climbWave) * 0.055;
      this.hero.backpackGroup.rotation.z = -climbWave * 0.12;
      this.hero.headGroup.rotation.x = THREE.MathUtils.damp(this.hero.headGroup.rotation.x, -0.32, 12, dt);
      this.hero.headGroup.rotation.y = THREE.MathUtils.damp(this.hero.headGroup.rotation.y, climbWave * 0.12, 12, dt);
      this.hero.headGroup.rotation.z = THREE.MathUtils.damp(this.hero.headGroup.rotation.z, 0, 12, dt);
      this.hero.capeGroup.rotation.x = 0.22 + Math.abs(climbWave) * 0.12;
      this.hero.plumeGroup.rotation.x = -0.18 + Math.abs(climbWave) * 0.1;

      if (this.ladderProgress >= lad.yTop + 0.04) {
        this.playerPos.set(lad.x, lad.yTop, lad.z);
        this.lastSafePos.copy(this.playerPos);
        this.activeLadder = null;
        this.onGround = true;
        this.hero.torchGroup.visible = this.headlampOn;
        this.sound.playStep();
      } else if (this.ladderProgress <= lad.yBottom - 0.02) {
        this.playerPos.set(lad.x + dir.x * 0.9, lad.yBottom, lad.z + dir.z * 0.9);
        this.lastSafePos.copy(this.playerPos);
        this.activeLadder = null;
        this.onGround = true;
        this.hero.torchGroup.visible = this.headlampOn;
        this.sound.playStep();
      }

      this.hero.root.position.copy(this.playerPos);
      this.hero.root.rotation.y = this.playerYaw;
      this.hero.contactShadow.visible = false;
      return;
    }

    this.hero.torchGroup.visible = this.headlampOn && !this.holdingRunestone;
    this.hero.contactShadow.visible = true;

    if (moveMag > 0.1 && this.tryStartLadder(moveX, moveZ)) {
      return;
    }

    // Grounded No-Jump Horizontal Movement + Cozy 0.18s Ledge Safety Buffer
    const walkSpeed = 3.25;
    let movedDist = 0;

    if (moveMag > 0.05) {
      this.introPanTimer = 0;
      const targetYaw = Math.atan2(moveX, moveZ);
      let diff = targetYaw - this.playerYaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.playerYaw += diff * Math.min(1, dt * 14);

      const stepX = moveX * walkSpeed * dt;
      const stepZ = moveZ * walkSpeed * dt;
      let pressingDropEdge = false;

      const candX = this.playerPos.x + stepX;
      if (!this.isSolidWallAt(candX, this.playerPos.y, this.playerPos.z)) {
        const floorX = this.sampleWalkableFloor(candX, this.playerPos.z, this.playerPos.y);
        if (floorX !== null) {
          const isDropX = this.onGround && floorX < this.playerPos.y - 0.35;
          if (!isDropX || this.ledgeHesitationTimer >= 0.18) {
            this.playerPos.x = candX;
            movedDist += Math.abs(stepX);
          } else {
            pressingDropEdge = true;
          }
        }
      }

      const candZ = this.playerPos.z + stepZ;
      if (!this.isSolidWallAt(this.playerPos.x, this.playerPos.y, candZ)) {
        const floorZ = this.sampleWalkableFloor(this.playerPos.x, candZ, this.playerPos.y);
        if (floorZ !== null) {
          const isDropZ = this.onGround && floorZ < this.playerPos.y - 0.35;
          if (!isDropZ || this.ledgeHesitationTimer >= 0.18) {
            this.playerPos.z = candZ;
            movedDist += Math.abs(stepZ);
          } else {
            pressingDropEdge = true;
          }
        }
      }

      if (pressingDropEdge) {
        this.ledgeHesitationTimer += dt;
      } else {
        this.ledgeHesitationTimer = 0;
      }
    } else {
      this.ledgeHesitationTimer = 0;
    }

    // Gravity & Ledge Drop-Offs
    const floorHere = this.sampleWalkableFloor(this.playerPos.x, this.playerPos.z, this.playerPos.y);
    if (floorHere !== null) {
      if (this.playerPos.y > floorHere + 0.04) {
        this.onGround = false;
        this.playerVelY -= 21 * dt;
        this.playerPos.y += this.playerVelY * dt;
        if (this.playerPos.y <= floorHere) {
          this.playerPos.y = floorHere;
          this.playerVelY = 0;
          this.onGround = true;
          this.squashTimer = 0.22;
          this.sound.playLand();
          this.spawnBurst(this.playerPos.x, this.playerPos.y + 0.08, this.playerPos.z, 0xf2e4c9, 6, 1.6);
        }
      } else {
        this.playerPos.y = THREE.MathUtils.damp(this.playerPos.y, floorHere, 22, dt);
        this.playerVelY = 0;
        this.onGround = true;
        const gx = Math.round(this.playerPos.x);
        const gz = Math.round(this.playerPos.z);
        if (this.sampleWalkableFloor(gx, gz, this.playerPos.y) !== null) {
          this.lastSafePos.set(this.playerPos.x, floorHere, this.playerPos.z);
        }
      }
    } else if (this.playerPos.y < -1.5) {
      this.playerPos.copy(this.lastSafePos);
      this.playerVelY = 0;
      this.onGround = true;
    }

    if (floorHere !== null) {
      const hDiff = Math.max(0, this.playerPos.y - floorHere);
      this.hero.contactShadow.position.y = -hDiff + 0.025;
      this.hero.contactShadow.scale.setScalar(Math.max(0.45, 1 - hDiff * 0.25));
    }

    // Track movement tutorial check-off
    if (movedDist > 0) {
      this.movedDistanceAccum += movedDist;
      if (!this.tutorial.moved && this.movedDistanceAccum > 0.35) {
        this.tutorial.moved = true;
        this.pushHudSnapshot(true);
      }
    }

    // Expressive Miniature Knight March, Drop & Idle Flourish Animations
    if (movedDist > 0.001 && this.onGround) {
      this.idleTime = 0;
      this.walkCycle += dt * 13.5;
      this.stepTimer += dt;
      if (this.stepTimer > 0.26) {
        this.stepTimer = 0;
        this.sound.playStep(this.sampleSurfaceMaterial(this.playerPos.x, this.playerPos.y, this.playerPos.z));
        // Tactile storybook dust puffs kicked up behind Sir Bram's armored sabatons!
        this.spawnBurst(
          this.playerPos.x - Math.sin(this.playerYaw) * 0.14,
          this.playerPos.y + 0.06,
          this.playerPos.z - Math.cos(this.playerYaw) * 0.14,
          0xeadcc2,
          2,
          0.95,
        );
      }
      const waddle = Math.sin(this.walkCycle);
      this.hero.bodyPivot.rotation.z = waddle * 0.085;
      this.hero.bodyPivot.position.y = Math.abs(waddle) * 0.04;
      this.hero.leftFoot.rotation.x = waddle * 0.55;
      this.hero.rightFoot.rotation.x = -waddle * 0.55;
      this.hero.leftFoot.position.y = 0.12 + Math.max(0, -waddle) * 0.04;
      this.hero.rightFoot.position.y = 0.12 + Math.max(0, waddle) * 0.04;
      if (this.holdingRunestone) {
        this.hero.leftArm.rotation.x = THREE.MathUtils.damp(this.hero.leftArm.rotation.x, -2.62, 12, dt);
        this.hero.rightArm.rotation.x = THREE.MathUtils.damp(this.hero.rightArm.rotation.x, -2.62, 12, dt);
        this.hero.leftArm.rotation.z = THREE.MathUtils.damp(this.hero.leftArm.rotation.z, -0.24, 12, dt);
        this.hero.rightArm.rotation.z = THREE.MathUtils.damp(this.hero.rightArm.rotation.z, 0.24, 12, dt);
        this.hero.heldRunestone.rotation.y = elapsed * 2.5;
      } else {
        this.hero.leftArm.rotation.x = -waddle * 0.45;
        this.hero.rightArm.rotation.x = this.headlampOn ? -0.68 + waddle * 0.14 : waddle * 0.45;
        this.hero.leftArm.rotation.z = THREE.MathUtils.damp(this.hero.leftArm.rotation.z, 0, 12, dt);
        this.hero.rightArm.rotation.z = THREE.MathUtils.damp(this.hero.rightArm.rotation.z, this.headlampOn ? 0.08 : 0, 12, dt);
      }
      this.hero.backpackGroup.rotation.z = -waddle * 0.06;
      this.hero.capeGroup.rotation.x = THREE.MathUtils.damp(this.hero.capeGroup.rotation.x, 0.32 + Math.abs(waddle) * 0.12, 10, dt);
      this.hero.plumeGroup.rotation.x = -0.14 + waddle * 0.12;
      this.hero.plumeGroup.rotation.z = -waddle * 0.08;
      this.hero.headGroup.rotation.x = THREE.MathUtils.damp(this.hero.headGroup.rotation.x, 0, 12, dt);
      this.hero.headGroup.rotation.y = THREE.MathUtils.damp(this.hero.headGroup.rotation.y, 0, 12, dt);
      this.hero.headGroup.rotation.z = THREE.MathUtils.damp(this.hero.headGroup.rotation.z, 0, 12, dt);
    } else if (!this.onGround) {
      this.idleTime = 0;
      this.walkCycle += dt * 18;
      this.hero.leftFoot.rotation.x = Math.sin(this.walkCycle) * 0.6;
      this.hero.rightFoot.rotation.x = -Math.sin(this.walkCycle) * 0.6;
      this.hero.leftArm.rotation.z = -0.8;
      this.hero.rightArm.rotation.z = 0.8;
      this.hero.capeGroup.rotation.x = 0.58;
      this.hero.plumeGroup.rotation.x = -0.25;
      this.hero.headGroup.rotation.x = THREE.MathUtils.damp(this.hero.headGroup.rotation.x, 0, 12, dt);
      this.hero.headGroup.rotation.y = THREE.MathUtils.damp(this.hero.headGroup.rotation.y, 0, 12, dt);
    } else {
      this.updateKnightIdle(dt, elapsed);
    }

    if (this.squashTimer > 0) {
      this.squashTimer = Math.max(0, this.squashTimer - dt);
      const t = this.squashTimer / 0.22;
      const sx = 1 + Math.sin(t * Math.PI) * 0.18;
      const sy = 1 - Math.sin(t * Math.PI) * 0.2;
      this.hero.bodyPivot.scale.set(sx, sy, sx);
    } else {
      this.hero.bodyPivot.scale.set(1, 1, 1);
    }

    this.hero.root.position.copy(this.playerPos);
    this.hero.root.rotation.y = this.playerYaw;
    if (this.walkTargetPos && movedDist < 0.0004 && this.ledgeHesitationTimer === 0) {
      this.walkTargetPos = null;
      this.walkTargetMesh.visible = false;
    }
    this.updateAimArc(elapsed);
  }

  /** Live 3D Parabolic Trajectory Preview while Sir Bram hoists a Glowing Runestone overhead */
  private updateAimArc(elapsed: number) {
    if (this.playMode !== 'playing' || !this.holdingRunestone || this.photoMode || this.activeLadder) {
      this.aimArc.group.visible = false;
      return;
    }
    this.aimArc.group.visible = true;
    const x0 = this.playerPos.x + Math.sin(this.playerYaw) * 0.28;
    const y0 = this.playerPos.y + 0.86;
    const z0 = this.playerPos.z + Math.cos(this.playerYaw) * 0.28;
    const vx = Math.sin(this.playerYaw) * 5.8;
    const vy = 3.55;
    const vz = Math.cos(this.playerYaw) * 5.8;
    const g = 13.5;

    let hitT = 0.82;
    let hitX = x0 + vx * hitT;
    let hitY = Math.max(0, y0 + vy * hitT - 0.5 * g * hitT * hitT);
    let hitZ = z0 + vz * hitT;

    for (let step = 1; step <= 26; step++) {
      const t = step * 0.04;
      const sx = x0 + vx * t;
      const sy = y0 + vy * t - 0.5 * g * t * t;
      const sz = z0 + vz * t;
      const fl = this.sampleWalkableFloor(sx, sz, sy + 0.2);
      if ((fl !== null && sy <= fl + 0.08) || this.isSolidWallAt(sx, Math.max(0, sy - 0.1), sz)) {
        hitT = t;
        hitX = sx;
        hitY = fl !== null ? Math.max(fl, sy) : Math.max(0.1, sy);
        hitZ = sz;
        break;
      }
    }

    const n = this.aimArc.beads.length;
    for (let i = 0; i < n; i++) {
      const frac = (i + 0.6) / (n + 0.4);
      const t = frac * hitT;
      const bx = x0 + vx * t;
      const by = y0 + vy * t - 0.5 * g * t * t;
      const bz = z0 + vz * t;
      this.aimArc.beads[i].position.set(bx, by, bz);
    }
    this.aimArc.ring.position.set(hitX, hitY + 0.035, hitZ);
    const pulse = 1 + Math.sin(elapsed * 7) * 0.09;
    this.aimArc.ring.scale.setScalar(pulse);
  }

  private collectGem(gem: GemRuntime) {
    if (gem.collected) return;
    gem.collected = true;
    gem.group.visible = false;
    const totalCollected = this.gems.filter((g) => g.collected).length;
    this.sound.playGem(totalCollected);
    this.spawnBurst(gem.x, gem.y + 0.65, gem.z, 0x3ef0b4, 18, 3.8);
    this.showToast(`Super-Gem ${totalCollected} of 3 collected!`);
    this.pushHudSnapshot(true);
  }

  private updateThrownStones(dt: number) {
    for (let i = this.thrownStones.length - 1; i >= 0; i--) {
      const st = this.thrownStones[i];
      st.life -= dt;
      st.vel.y -= 13.5 * dt;
      st.pos.addScaledVector(st.vel, dt);
      st.mesh.position.copy(st.pos);
      st.mesh.rotation.x += dt * 9.5;
      st.mesh.rotation.y += dt * 6.0;

      let consumed = false;

      // 1. Check hit against patrolling Runic Sentinels -> BONK & Stun for 5s!
      for (const pat of this.patrols) {
        if (Math.hypot(st.pos.x - pat.x, st.pos.z - pat.z) < 0.62 && Math.abs(st.pos.y - (pat.y + 0.45)) < 0.72) {
          pat.stunTimer = 5.0;
          this.sound.playBonk();
          this.spawnBurst(pat.x, pat.y + 0.65, pat.z, 0xffdf66, 16, 3.6);
          this.spawnBurst(pat.x, pat.y + 0.55, pat.z, 0x62e6ff, 10, 2.8);
          this.showToast('Bonk! Runic Sentinel stunned for 5s!');
          consumed = true;
          break;
        }
      }

      // 2. Check hit against switches (distant throw trigger!)
      if (!consumed) {
        for (const sw of this.switches) {
          if (Math.hypot(st.pos.x - sw.x, st.pos.z - sw.z) < 0.56 && Math.abs(st.pos.y - (sw.y + 0.25)) < 0.62) {
            sw.pressed = !sw.pressed;
            this.sound.playSwitch();
            this.fireSwitchConduit(sw.id);
            this.spawnBurst(sw.x, sw.y + 0.3, sw.z, 0x62e6ff, 10, 2.8);
            consumed = true;
            break;
          }
        }
      }

      // 3. Check hit against visible Super-Gems
      if (!consumed) {
        for (const gem of this.gems) {
          if (!gem.collected && gem.visible && Math.hypot(st.pos.x - gem.x, st.pos.z - gem.z) < 0.6 && Math.abs(st.pos.y - (gem.y + 0.45)) < 0.65) {
            this.collectGem(gem);
            consumed = true;
            break;
          }
        }
      }

      // 4. Sweep Coins along arc without stopping the stone
      if (!consumed) {
        for (const coin of this.coins) {
          if (!coin.collected && Math.hypot(st.pos.x - coin.x, st.pos.z - coin.z) < 0.6 && Math.abs(st.pos.y - (coin.y + 0.35)) < 0.65) {
            coin.collected = true;
            coin.group.visible = false;
            this.coinCount += 1;
            this.sound.playCoin();
            this.spawnBurst(coin.x, coin.y + 0.35, coin.z, 0xffd54a, 6, 2.3);
            this.pushHudSnapshot(true);
          }
        }
      }

      // 4.5. Check hit against intact Cracked Masonry Walls -> SHATTER!
      if (!consumed) {
        for (const cw of this.crackedWalls) {
          if (cw.broken) continue;
          if (
            Math.hypot(st.pos.x - cw.def.x, st.pos.z - cw.def.z) < 0.78 &&
            Math.abs(st.pos.y - (cw.def.y + 0.48)) < 0.78
          ) {
            cw.broken = true;
            cw.group.visible = false;
            this.sound.playWallBreak();
            this.spawnBurst(cw.def.x, cw.def.y + 0.5, cw.def.z, 0xc7a372, 18, 3.8);
            this.spawnBurst(cw.def.x, cw.def.y + 0.6, cw.def.z, 0xffe066, 12, 3.2);
            if (cw.def.reward === 'coins') {
              this.coinCount += 6;
              this.sound.playCoin();
              this.showToast('Cracked stone shattered! +6 Gold Coins!');
            } else {
              this.showToast('Cracked stone shattered!');
            }
            this.pushHudSnapshot(true);
            consumed = true;
            break;
          }
        }
      }

      // 5. Check solid walls or ground impact
      if (!consumed) {
        const floor = this.sampleWalkableFloor(st.pos.x, st.pos.z, st.pos.y + 0.15);
        const hitFloor = floor !== null && st.pos.y <= floor + 0.14;
        const hitWall = this.isSolidWallAt(st.pos.x, Math.max(0, st.pos.y - 0.15), st.pos.z);
        if (hitFloor || hitWall || st.life <= 0 || st.pos.y < -3.0) {
          this.sound.playSnap();
          this.spawnBurst(st.pos.x, st.pos.y + 0.08, st.pos.z, 0x7fe8ff, 8, 2.2);
          consumed = true;
        }
      }

      if (consumed) {
        this.levelGroup.remove(st.mesh);
        this.thrownStones.splice(i, 1);
      }
    }
  }

  private updateCollectiblesAndPatrols(dt: number, elapsed: number) {
    // Active thrown Runestone projectiles
    if (this.thrownStones.length > 0) {
      this.updateThrownStones(dt);
    }

    // Sprouts wiggle, pluck pop & automatic Runestone regrowth
    for (const sp of this.sprouts) {
      if (sp.plucked) {
        if (sp.pluckAnim < 1) {
          sp.pluckAnim = Math.min(1, sp.pluckAnim + dt * 4.5);
          const s = Math.max(0.001, 1 - sp.pluckAnim);
          sp.group.scale.set(s, s * 1.4, s);
          sp.group.position.y = sp.y + sp.pluckAnim * 0.45;
          if (sp.pluckAnim >= 1) sp.group.visible = false;
        } else if (sp.reward === 'runestone' && sp.regrowTimer > 0) {
          sp.regrowTimer -= dt;
          if (sp.regrowTimer <= 0) {
            sp.plucked = false;
            sp.pluckAnim = 0;
            sp.group.visible = true;
            sp.group.scale.set(1, 1, 1);
            sp.group.position.y = sp.y;
            this.spawnBurst(sp.x, sp.y + 0.25, sp.z, 0x6ce8ff, 7, 2.0);
          }
        }
      } else {
        const leaves = sp.group.getObjectByName('sproutLeaves');
        if (leaves) leaves.rotation.z = Math.sin(elapsed * 4.2 + sp.x * 2) * 0.12;
      }
    }

    // Super-Gems spin, chest-pop auto-collect, and pickup
    for (const gem of this.gems) {
      if (gem.collected || !gem.visible) continue;
      gem.group.rotation.y = elapsed * (gem.autoCollectAfterPop ? 6.5 : 1.9) + gem.index;
      const popLift = gem.popTimer > 0 ? Math.sin((1 - gem.popTimer / 0.65) * Math.PI) * 0.72 : 0;
      if (gem.popTimer > 0) {
        gem.popTimer = Math.max(0, gem.popTimer - dt);
        if (gem.popTimer === 0 && gem.autoCollectAfterPop) {
          this.collectGem(gem);
          continue;
        }
      }
      gem.group.position.y = gem.y + Math.sin(elapsed * 3.1 + gem.index) * 0.08 + popLift;

      if (this.playMode === 'playing' && !gem.autoCollectAfterPop && gem.popTimer <= 0.2) {
        const d = Math.hypot(this.playerPos.x - gem.x, this.playerPos.z - gem.z);
        if (d < 0.64 && Math.abs(this.playerPos.y - gem.y) < 0.65) {
          this.collectGem(gem);
        }
      }
    }

    // Coins spin & pickup
    for (const coin of this.coins) {
      if (coin.collected) continue;
      coin.group.rotation.y = elapsed * 2.8 + coin.x;
      if (this.playMode === 'playing') {
        const d = Math.hypot(this.playerPos.x - coin.x, this.playerPos.z - coin.z);
        if (d < 0.58 && Math.abs(this.playerPos.y - coin.y) < 0.55) {
          coin.collected = true;
          coin.group.visible = false;
          this.coinCount += 1;
          this.sound.playCoin();
          this.spawnBurst(coin.x, coin.y + 0.35, coin.z, 0xffd54a, 6, 2.3);
          this.pushHudSnapshot(true);
        }
      }
    }

    // Lost Crown of the Realm spin, Sky-Beacon pulse & Stage Clear trigger
    if (this.relicGroup) {
      const spinner = this.relicGroup.getObjectByName('relicSpinner');
      if (spinner) {
        spinner.rotation.y = elapsed * 1.45;
        spinner.position.y = 0.66 + Math.sin(elapsed * 2.6) * 0.085;
      }
      const beacon = this.relicGroup.getObjectByName('relicBeacon') as THREE.Mesh | undefined;
      if (beacon) {
        const bMat = beacon.material as THREE.MeshBasicMaterial;
        bMat.opacity = 0.1 + Math.sin(elapsed * 2.2) * 0.04;
        beacon.rotation.y = elapsed * 0.45;
      }
      if (this.playMode === 'playing') {
        const rx = this.currentLevel.relic.x;
        const ry = this.currentLevel.relic.y;
        const rz = this.currentLevel.relic.z;
        const d = Math.hypot(this.playerPos.x - rx, this.playerPos.z - rz);
        if (d < 0.66 && Math.abs(this.playerPos.y - ry) < 0.65) {
          this.playMode = 'cleared';
          this.clearCelebrateTimer = 0;
          this.hoverHint = null;
          this.selectionRing.visible = false;
          this.holdingRunestone = false;
          this.hero.heldRunestone.visible = false;
          this.hero.victoryCrown.visible = true;
          if (spinner) spinner.visible = false;
          this.sound.playStageClear();
          this.spawnBurst(rx, ry + 0.7, rz, 0xffd54a, 24, 4.4);
          this.spawnBurst(rx, ry + 0.9, rz, 0x5be2ff, 14, 3.6);
          const snap = this.buildHudSnapshot();
          this.callbacks.onHudUpdate(snap);
          this.callbacks.onStageClear(snap);
        }
      }
    }

    // Patrol Runic Stone Sentinels (with Runestone bonk-stun support!)
    for (const pat of this.patrols) {
      if (pat.stunTimer > 0) {
        pat.stunTimer = Math.max(0, pat.stunTimer - dt);
        pat.rig.body.rotation.z = Math.sin(elapsed * 22) * 0.18;
        pat.rig.body.rotation.x = -0.22;
        pat.rig.body.position.y = -0.08;
        continue;
      }
      pat.rig.body.rotation.x = THREE.MathUtils.damp(pat.rig.body.rotation.x, 0, 10, dt);
      pat.rig.body.position.y = THREE.MathUtils.damp(pat.rig.body.position.y, 0, 10, dt);

      const wpA = pat.waypoints[pat.segIndex];
      const nextIdx = pat.forward ? pat.segIndex + 1 : pat.segIndex - 1;
      const wpB = pat.waypoints[nextIdx];
      if (!wpB) continue;

      const segLen = Math.max(0.01, Math.hypot(wpB.x - wpA.x, wpB.z - wpA.z));
      pat.segProgress += (pat.speed * dt) / segLen;
      if (pat.segProgress >= 1) {
        pat.segProgress = 0;
        pat.segIndex = nextIdx;
        if (pat.segIndex >= pat.waypoints.length - 1) pat.forward = false;
        if (pat.segIndex <= 0) pat.forward = true;
      }

      const curA = pat.waypoints[pat.segIndex];
      const curB = pat.waypoints[pat.forward ? pat.segIndex + 1 : pat.segIndex - 1] || curA;
      pat.x = THREE.MathUtils.lerp(curA.x, curB.x, pat.segProgress);
      pat.y = THREE.MathUtils.lerp(curA.y, curB.y, pat.segProgress);
      pat.z = THREE.MathUtils.lerp(curA.z, curB.z, pat.segProgress);

      pat.rig.root.position.set(pat.x, pat.y, pat.z);
      pat.rig.root.rotation.y = Math.atan2(curB.x - curA.x, curB.z - curA.z);
      const w = Math.sin(elapsed * 8.5);
      pat.rig.body.rotation.z = w * 0.07;
      pat.rig.leftFoot.position.z = w * 0.06;
      pat.rig.rightFoot.position.z = -w * 0.06;

      if (this.playMode === 'playing' && this.bumpCooldown <= 0 && !this.activeLadder) {
        const d = Math.hypot(this.playerPos.x - pat.x, this.playerPos.z - pat.z);
        if (d < 0.56 && Math.abs(this.playerPos.y - pat.y) < 0.45) {
          this.bumpCooldown = 1.4;
          this.bumpCount += 1;
          this.holdingRunestone = false;
          this.hero.heldRunestone.visible = false;
          this.walkTargetPos = null;
          this.walkTargetMesh.visible = false;
          this.sound.playBump();
          this.spawnBurst(this.playerPos.x, this.playerPos.y + 0.4, this.playerPos.z, 0xff9b54, 12, 3.0);
          this.playerPos.copy(this.respawnPos);
          this.playerVelY = 0;
          this.showToast(
            this.checkpointReached
              ? 'Bumped by a Sentinel! Returned to Royal Checkpoint.'
              : 'Bumped by a Runic Sentinel! Toss a Runestone to stun it.',
          );
        }
      }
    }

    // Mid-Stage Royal Checkpoint Banner unfurl & activation
    if (this.checkpoint) {
      const cp = this.checkpoint;
      if (!cp.activated && this.playMode === 'playing') {
        const d = Math.hypot(this.playerPos.x - cp.def.x, this.playerPos.z - cp.def.z);
        if (d < 0.85 && Math.abs(this.playerPos.y - cp.def.y) < 0.55) {
          cp.activated = true;
          this.checkpointReached = true;
          this.respawnPos.set(cp.def.x, cp.def.y, cp.def.z);
          cp.rig.flagMat.color.setHex(0xe8a825);
          cp.rig.flagMat.emissive.setHex(0x8c4f0a);
          cp.rig.flagMat.emissiveIntensity = 0.36;
          cp.rig.ringMat.opacity = 0.72;
          this.sound.playCheckpoint();
          this.spawnBurst(cp.def.x, cp.def.y + 0.9, cp.def.z, 0xffdf66, 18, 3.4);
          this.showToast('Royal Checkpoint unfurled!');
          this.pushHudSnapshot(true);
        }
      }
      if (cp.activated) {
        cp.unfurlAnim = Math.min(1, cp.unfurlAnim + dt * 3.5);
        const e = 1 - Math.pow(1 - cp.unfurlAnim, 3);
        cp.rig.flagPivot.scale.set(0.32 + e * 0.68, 0.55 + e * 0.45, 1);
        cp.rig.flagPivot.rotation.z = -0.95 * (1 - e);
        cp.rig.flagPivot.rotation.y = Math.sin(elapsed * 4.2) * 0.24;
      }
    }

    // Friendly Miniature Storybook NPCs: gentle idle bobbing, greeting wave & speech bubble!
    let nextSpeech: { name: string; line: string } | null = null;
    for (const npc of this.npcs) {
      npc.rig.body.position.y = (npc.def.kind === 'owl' ? 0.42 : 0) + Math.sin(elapsed * 2.8 + npc.def.x) * 0.022;
      npc.rig.bubbleDot.position.y = 1.16 + Math.sin(elapsed * 3.8 + npc.def.z) * 0.06;
      npc.rig.bubbleDot.rotation.y = elapsed * 2.4;

      const d = Math.hypot(this.playerPos.x - npc.def.x, this.playerPos.z - npc.def.z);
      const near = this.playMode === 'playing' && d < 2.1 && Math.abs(this.playerPos.y - npc.def.y) < 0.7;
      if (near) {
        if (!npc.greeted) {
          npc.greeted = true;
          this.sound.playNpcChirp();
        }
        nextSpeech = { name: npc.def.name, line: npc.def.lines[0] };
        const angleToHero = Math.atan2(this.playerPos.x - npc.def.x, this.playerPos.z - npc.def.z);
        let relYaw = angleToHero - npc.def.facingY;
        while (relYaw > Math.PI) relYaw -= Math.PI * 2;
        while (relYaw < -Math.PI) relYaw += Math.PI * 2;
        npc.rig.head.rotation.y = THREE.MathUtils.damp(
          npc.rig.head.rotation.y,
          THREE.MathUtils.clamp(relYaw, -0.75, 0.75),
          8,
          dt,
        );
        if (npc.def.kind === 'owl') {
          const flap = Math.sin(elapsed * 12) * 0.42;
          npc.rig.leftArm.rotation.z = 0.25 + flap;
          npc.rig.rightArm.rotation.z = -0.25 - flap;
        } else {
          npc.rig.rightArm.rotation.z = 2.25 + Math.sin(elapsed * 10) * 0.35;
        }
      } else {
        npc.greeted = false;
        npc.rig.head.rotation.y = THREE.MathUtils.damp(npc.rig.head.rotation.y, 0, 5, dt);
        npc.rig.rightArm.rotation.z = THREE.MathUtils.damp(npc.rig.rightArm.rotation.z, 0, 8, dt);
        npc.rig.leftArm.rotation.z = THREE.MathUtils.damp(npc.rig.leftArm.rotation.z, 0, 8, dt);
      }
    }
    const prevName = this.activeNpcSpeech?.name ?? null;
    const nextName = nextSpeech?.name ?? null;
    this.activeNpcSpeech = nextSpeech;
    if (prevName !== nextName) {
      this.pushHudSnapshot(true);
    }
  }

  private updateEnvironmentAndParticles(dt: number, elapsed: number) {
    this.textures.waterSurface.offset.x = (elapsed * 0.08) % 1;
    this.textures.waterSurface.offset.y = Math.sin(elapsed * 0.5) * 0.06;

    const [cx, , cz] = this.currentLevel.cameraCenter;

    // 1. Drifting Storybook Clouds
    for (const c of this.clouds) {
      const a = (c.userData.orbitAngle as number) + elapsed * (c.userData.speed as number);
      const dist = c.userData.orbitDist as number;
      c.position.x = cx + Math.cos(a) * dist;
      c.position.z = cz + Math.sin(a) * dist;
      c.position.y = (c.userData.baseY as number) + Math.sin(elapsed * 0.7 + a) * 0.25;
      c.lookAt(cx, c.position.y, cz);
    }

    // 2. Gently Bobbing Distant Floating Archipelago Islets
    for (const isle of this.floatingIsles) {
      const baseY = isle.userData.baseY as number;
      const phase = isle.userData.bobPhase as number;
      isle.position.y = baseY + Math.sin(elapsed * 0.55 + phase) * 0.28;
    }

    // 3. Cascading Sky-Waterfall Foam Droplets
    for (const wf of this.waterfalls) {
      const t = (elapsed * wf.speed + wf.phase) % 1;
      wf.mesh.position.y = wf.topY - t * wf.fallHeight;
      const s = 0.65 + Math.sin(t * Math.PI) * 0.55;
      wf.mesh.scale.setScalar(s);
    }

    // 4. Circling Flock of Sky-Birds with Flapping Wings
    for (const bird of this.birds) {
      const angle = bird.baseAngle + elapsed * bird.orbitSpeed;
      const bx = cx + Math.cos(angle) * bird.orbitRadius;
      const bz = cz + Math.sin(angle) * bird.orbitRadius;
      const by = bird.baseY + Math.sin(elapsed * 1.4 + bird.flapPhase) * 0.42;
      bird.group.position.set(bx, by, bz);
      // Tangent heading along circular orbit
      bird.group.rotation.y = Math.atan2(-Math.sin(angle), Math.cos(angle));
      bird.group.rotation.z = 0.16;
      const flap = Math.sin(elapsed * 9.5 + bird.flapPhase) * 0.58;
      bird.leftWing.rotation.z = flap;
      bird.rightWing.rotation.z = -flap;
    }

    // 5. Fluttering Woodland Butterflies
    for (const b of this.butterflies) {
      const t = elapsed * 1.35 + b.phase;
      const nx = b.centerX + Math.sin(t) * b.radius;
      const nz = b.centerZ + Math.sin(t * 2) * b.radius * 0.55;
      const ny = b.centerY + Math.cos(t * 2.4) * 0.25;
      const dx = nx - b.group.position.x;
      const dz = nz - b.group.position.z;
      b.group.position.set(nx, ny, nz);
      if (Math.abs(dx) + Math.abs(dz) > 0.0005) {
        b.group.rotation.y = Math.atan2(dx, dz);
      }
      const flap = Math.sin(elapsed * 18 + b.phase) * 0.72;
      b.leftWing.rotation.z = flap;
      b.rightWing.rotation.z = -flap;
    }

    // 6. Drifting Golden Fireflies
    for (const ff of this.fireflies) {
      const t = elapsed * ff.speed + ff.phase;
      ff.mesh.position.set(
        ff.baseX + Math.cos(t) * ff.radius,
        ff.baseY + Math.sin(t * 1.5) * 0.28,
        ff.baseZ + Math.sin(t * 0.85) * ff.radius,
      );
      const pulse = 0.55 + Math.sin(elapsed * 4.5 + ff.phase) * 0.45;
      ff.mesh.scale.setScalar(pulse);
    }

    // 7. Gentle Breeze Sway on Pine & Oak Tree Crowns + Hanging Island Vines
    for (let i = 0; i < this.treeCrowns.length; i++) {
      const crown = this.treeCrowns[i];
      crown.rotation.z = Math.sin(elapsed * 1.9 + i * 1.1) * 0.045;
      crown.rotation.x = Math.cos(elapsed * 1.5 + i * 0.8) * 0.03;
    }

    for (let i = 0; i < this.hangingVines.length; i++) {
      const vine = this.hangingVines[i];
      vine.rotation.z = Math.sin(elapsed * 2.1 + i * 0.9) * 0.09;
      vine.rotation.x = Math.cos(elapsed * 1.6 + i * 1.2) * 0.06;
    }

    // 8. Signature Stage Landmarks: Spinning Waterwheel + Water Foam Splashes & Hovering Spellbooks!
    if (this.waterwheels.length > 0) {
      this.waterSplashTimer += dt;
      const doSplash = this.waterSplashTimer > 0.28;
      if (doSplash) this.waterSplashTimer = 0;
      for (const ww of this.waterwheels) {
        ww.obj.rotation.x -= dt * 1.15;
        if (doSplash) {
          this.spawnBurst(ww.x + 0.14, ww.y - 0.16, ww.z, 0xc7f7ff, 2, 1.35);
        }
      }
    }

    for (let i = 0; i < this.floatingBooks.length; i++) {
      const b = this.floatingBooks[i];
      b.position.y = 0.82 + Math.sin(elapsed * 2.4 + i) * 0.07;
      b.rotation.y = elapsed * 0.9 + i;
    }

    for (let i = 0; i < this.fountainJets.length; i++) {
      const jet = this.fountainJets[i];
      const pulse = 0.92 + Math.sin(elapsed * 7.5 + i * 1.4) * 0.14;
      jet.scale.set(1 / Math.sqrt(pulse), pulse, 1 / Math.sqrt(pulse));
      jet.rotation.y = elapsed * 2.4;
    }

    for (let i = 0; i < this.windmillSails.length; i++) {
      this.windmillSails[i].rotation.z -= dt * 1.35;
    }

    // 8.5. Biome-Specific Weather Ambiance (falling blossom petals, golden pollen, lake mist, twilight stardust)
    for (const m of this.weatherMotes) {
      m.x += (m.vx + Math.sin(elapsed * 1.4 + m.phase) * 0.16) * dt;
      m.y += m.vy * dt;
      m.z += (m.vz + Math.cos(elapsed * 1.2 + m.phase) * 0.14) * dt;
      if (m.y < 0.4) m.y = 6.2;
      if (m.y > 6.5) m.y = 0.6;
      if (m.x > cx + 7.5) m.x = cx - 7.5;
      if (m.x < cx - 7.5) m.x = cx + 7.5;
      if (m.z > cz + 7.5) m.z = cz - 7.5;
      if (m.z < cz - 7.5) m.z = cz + 7.5;
      m.mesh.position.set(m.x, m.y, m.z);
      m.mesh.rotation.x += m.spin * dt;
      m.mesh.rotation.y += m.spin * 0.7 * dt;
    }

    // 9. Fluttering Castle Banners & Flickering Brazier Flames
    for (let i = 0; i < this.banners.length; i++) {
      this.banners[i].rotation.y = Math.sin(elapsed * 3.6 + i) * 0.24;
    }

    for (let i = 0; i < this.flames.length; i++) {
      const f = this.flames[i];
      const s = 0.9 + Math.sin(elapsed * 11 + i * 2.1) * 0.14;
      f.scale.set(0.85 * s, 1.35 * (2 - s * 0.85), 0.85 * s);
      f.rotation.y = elapsed * 2.2 + i;
    }

    for (const p of this.particles) {
      if (p.life <= 0) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.mesh.visible = false;
        continue;
      }
      p.vel.y -= p.gravity * dt;
      p.mesh.position.addScaledVector(p.vel, dt);
      const t = p.life / p.maxLife;
      p.mesh.scale.setScalar(p.baseScale * t);
      (p.mesh.material as THREE.MeshBasicMaterial).opacity = t;
    }
  }

  private updateCamera(dt: number) {
    if (this.playMode === 'opening') {
      this.openingOrbitAngle += dt * 0.2;
      const lvl = this.currentLevel;
      const [cx, cy, cz] = lvl.cameraCenter;
      const focusX = cx - 1.15;
      const focusY = cy + 0.42;
      const dist = lvl.defaultDistance - 0.55;
      const pitch = 0.39;
      const horiz = Math.cos(pitch) * dist;
      const targetX = focusX + Math.sin(this.openingOrbitAngle) * horiz;
      const targetY = focusY + Math.sin(pitch) * dist;
      const targetZ = cz + Math.cos(this.openingOrbitAngle) * horiz;
      this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, targetX, 3.5, dt);
      this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, targetY, 3.5, dt);
      this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, targetZ, 3.5, dt);
      this.controls.target.x = THREE.MathUtils.damp(this.controls.target.x, focusX, 4, dt);
      this.controls.target.y = THREE.MathUtils.damp(this.controls.target.y, focusY, 4, dt);
      this.controls.target.z = THREE.MathUtils.damp(this.controls.target.z, cz, 4, dt);
      this.camera.lookAt(this.controls.target);
      return;
    }

    if (this.playMode === 'cleared') {
      // Joyful Nintendo-style camera zoom framing Sir Bram's victory dance beside the Chalice!
      const rx = this.currentLevel.relic.x;
      const ry = this.currentLevel.relic.y + 0.45;
      const rz = this.currentLevel.relic.z;
      const spin = this.currentLevel.defaultOrbitYaw + this.clearCelebrateTimer * 0.45;
      const zoomDist = 6.2;
      const vx = rx + Math.sin(spin) * zoomDist * 0.85;
      const vy = ry + zoomDist * 0.52;
      const vz = rz + Math.cos(spin) * zoomDist * 0.85;
      this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, vx, 3.8, dt);
      this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, vy, 3.8, dt);
      this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, vz, 3.8, dt);
      this.controls.target.x = THREE.MathUtils.damp(this.controls.target.x, rx, 5, dt);
      this.controls.target.y = THREE.MathUtils.damp(this.controls.target.y, ry, 5, dt);
      this.controls.target.z = THREE.MathUtils.damp(this.controls.target.z, rz, 5, dt);
      this.camera.lookAt(this.controls.target);
      return;
    }

    if (this.introPanTimer > 0) {
      this.introPanTimer = Math.max(0, this.introPanTimer - dt);
      const rawT = 1 - this.introPanTimer / this.introPanDuration;
      const easeT = rawT * rawT * (3 - 2 * rawT);
      this.camera.position.lerpVectors(this.introCamStart, this.desiredCamPos, easeT);
      this.controls.target.lerpVectors(this.introTargetStart, this.desiredCamTarget, easeT);
      this.camera.lookAt(this.controls.target);
      if (this.introPanTimer <= 0) {
        this.controls.update();
      }
      return;
    }

    if (this.isResettingCamera) {
      this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, this.desiredCamPos.x, 6.5, dt);
      this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, this.desiredCamPos.y, 6.5, dt);
      this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, this.desiredCamPos.z, 6.5, dt);
      this.controls.target.x = THREE.MathUtils.damp(this.controls.target.x, this.desiredCamTarget.x, 6.5, dt);
      this.controls.target.y = THREE.MathUtils.damp(this.controls.target.y, this.desiredCamTarget.y, 6.5, dt);
      this.controls.target.z = THREE.MathUtils.damp(this.controls.target.z, this.desiredCamTarget.z, 6.5, dt);
      if (this.camera.position.distanceTo(this.desiredCamPos) < 0.05) {
        this.isResettingCamera = false;
      }
    } else if (this.cameraCloseUp) {
      // Cozy Close-Up Follow Camera tracking Sir Bram while preserving player orbit angle!
      _v1.copy(this.camera.position).sub(this.controls.target);
      const curDist = Math.max(0.1, _v1.length());
      const nextDist = THREE.MathUtils.damp(curDist, 9.2, 5.5, dt);
      _v1.multiplyScalar(nextDist / curDist);
      this.controls.target.x = THREE.MathUtils.damp(this.controls.target.x, this.playerPos.x, 6.2, dt);
      this.controls.target.y = THREE.MathUtils.damp(this.controls.target.y, this.playerPos.y + 0.55, 6.2, dt);
      this.controls.target.z = THREE.MathUtils.damp(this.controls.target.z, this.playerPos.z, 6.2, dt);
      this.camera.position.copy(this.controls.target).add(_v1);
    }

    if (Math.abs(this.targetOrbitYawOffset) > 0.002) {
      const step = this.targetOrbitYawOffset * Math.min(1, dt * 10);
      this.targetOrbitYawOffset -= step;
      _v1.copy(this.camera.position).sub(this.controls.target);
      const c = Math.cos(step);
      const s = Math.sin(step);
      const nx = _v1.x * c - _v1.z * s;
      const nz = _v1.x * s + _v1.z * c;
      this.camera.position.x = this.controls.target.x + nx;
      this.camera.position.z = this.controls.target.z + nz;
    }

    this.controls.update();

    const now = performance.now();
    if (now - this.lastOcclusionCheck > 120) {
      this.lastOcclusionCheck = now;
      _v2.set(this.playerPos.x, this.playerPos.y + 0.45, this.playerPos.z);
      _rayDir.copy(_v2).sub(this.camera.position);
      const distToHero = _rayDir.length();
      if (distToHero > 0.5) {
        _rayDir.divideScalar(distToHero);
        this.raycaster.layers.set(0);
        this.raycaster.set(this.camera.position, _rayDir);
        this.raycaster.far = distToHero - 0.45;
        const hits = this.raycaster.intersectObjects(this.solidOccluderMeshes, true);
        this.playerOccluded = hits.length > 0;
        this.raycaster.far = Infinity;
      }
    }

    const haloMat = this.hero.occlusionHalo.material as THREE.MeshBasicMaterial;
    haloMat.opacity = THREE.MathUtils.damp(haloMat.opacity, this.playerOccluded ? 0.72 : 0.0, 10, dt);
    this.hero.occlusionHalo.lookAt(this.camera.position);
  }

  private buildHudSnapshot(): StageHudSnapshot {
    return {
      levelId: this.currentLevel.id,
      levelIndex: this.currentLevel.index,
      levelName: this.currentLevel.name,
      gemsCollected: this.gems.map((g) => g.collected),
      coins: this.coinCount,
      elapsedSeconds: this.elapsedSeconds,
      headlampOn: this.headlampOn,
      holdingRunestone: this.holdingRunestone,
      cameraCloseUp: this.cameraCloseUp,
      photoMode: this.photoMode,
      checkpointReached: this.checkpointReached,
      cleared: this.playMode === 'cleared',
      bonusCompleted: this.evaluateBonusCompleted(),
      bonusLabel: this.currentLevel.bonusObjective.label,
      npcSpeech: this.activeNpcSpeech,
      interactPrompt: this.getCurrentInteractPrompt(),
      toastMessage: this.toastMessage,
      hoverHint: this.hoverHint,
      tutorial: { ...this.tutorial },
    };
  }

  private pushHudSnapshot(force = false) {
    const now = performance.now();
    if (!force && now - this.lastHudPush < 120) return;
    this.lastHudPush = now;
    this.callbacks.onHudUpdate(this.buildHudSnapshot());
  }

  private onKeyDown = (e: KeyboardEvent) => {
    if (this.playMode !== 'playing') return;
    if (e.code === 'KeyP' && !e.repeat) {
      this.setPhotoMode(!this.photoMode);
      return;
    }
    if (this.photoMode) return;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
      e.preventDefault();
    }
    this.keys.add(e.code);
    if (e.repeat) return;

    if (e.code === 'KeyQ') {
      this.introPanTimer = 0;
      this.rotateCameraBy(Math.PI / 4);
    } else if (e.code === 'KeyE') {
      this.introPanTimer = 0;
      this.rotateCameraBy(-Math.PI / 4);
    } else if (e.code === 'KeyZ') {
      this.toggleCameraZoom();
    } else if (e.code === 'KeyF') {
      this.toggleHeadlamp();
    } else if (e.code === 'KeyR') {
      this.resetStage();
    } else if (e.code === 'Space' || e.code === 'Enter') {
      this.introPanTimer = 0;
      this.triggerPrimaryInteraction();
    }
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.code);
  };

  private updatePointerNdc(e: PointerEvent) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    _pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    _pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  }

  private onPointerDown = (e: PointerEvent) => {
    this.pointerDownPos.x = e.clientX;
    this.pointerDownPos.y = e.clientY;
  };

  private onPointerMove = (e: PointerEvent) => {
    if (this.playMode !== 'playing') return;
    const now = performance.now();
    if (now - this.lastHoverCheck < 40) return;
    this.lastHoverCheck = now;

    this.updatePointerNdc(e);
    this.raycaster.layers.set(1);
    this.raycaster.setFromCamera(_pointerNdc, this.camera);
    const hits = this.raycaster.intersectObjects(this.clickableObjects, false);
    if (hits.length > 0) {
      const { mechanismType, mechanismId } = hits[0].object.userData as {
        mechanismType: string;
        mechanismId: string;
      };
      const label = this.getHoverLabel(mechanismType, mechanismId);
      if (label) {
        this.hoveredMechanismId = mechanismId;
        this.hoverHint = { label, x: e.clientX, y: e.clientY };
        this.renderer.domElement.style.cursor = 'pointer';
        this.pushHudSnapshot(true);
        return;
      }
    }

    if (this.hoveredMechanismId !== null || this.hoverHint !== null) {
      this.hoveredMechanismId = null;
      this.hoverHint = null;
      this.renderer.domElement.style.cursor = 'grab';
      this.pushHudSnapshot(true);
    }
  };

  private onPointerUp = (e: PointerEvent) => {
    if (this.playMode !== 'playing' || this.photoMode) return;
    const dragDist = Math.hypot(e.clientX - this.pointerDownPos.x, e.clientY - this.pointerDownPos.y);
    if (dragDist > 7) return;
    this.introPanTimer = 0;

    this.updatePointerNdc(e);
    this.raycaster.layers.set(1);
    this.raycaster.setFromCamera(_pointerNdc, this.camera);
    const hits = this.raycaster.intersectObjects(this.clickableObjects, false);
    if (hits.length > 0) {
      const { mechanismType, mechanismId } = hits[0].object.userData as {
        mechanismType: string;
        mechanismId: string;
      };
      if (mechanismType === 'lift') {
        const lift = this.lifts.find((l) => l.def.id === mechanismId);
        if (lift) this.activateLift(lift);
      } else if (mechanismType === 'slider') {
        const slider = this.sliders.find((s) => s.def.id === mechanismId);
        if (slider) this.activateSlider(slider);
      } else if (mechanismType === 'turnstile') {
        const ts = this.turnstiles.find((t) => t.def.id === mechanismId);
        if (ts) this.activateTurnstile(ts);
      } else if (mechanismType === 'chest') {
        const ch = this.chests.find((c) => c.def.id === mechanismId);
        if (ch && !ch.opened) {
          const dist = Math.hypot(this.playerPos.x - ch.def.x, this.playerPos.z - ch.def.z);
          if (dist < 1.35 && Math.abs(this.playerPos.y - ch.def.y) < 0.55) {
            this.openChest(ch);
          } else {
            this.showToast('Walk right up to the Treasure Chest to open it!');
          }
        }
      } else if (mechanismType === 'door') {
        const door = this.warpDoors.find((d) => d.def.id === mechanismId);
        if (door) {
          const dist = Math.hypot(this.playerPos.x - door.standX, this.playerPos.z - door.standZ);
          if (dist < 1.15 && Math.abs(this.playerPos.y - door.def.y) < 0.55) {
            this.useWarpDoor(door);
          } else {
            this.showToast('Walk up to the Secret Door to step inside!');
          }
        }
      }
      return;
    }

    // Relaxed One-Hand Click-to-Walk on nearby walkable ground tiles!
    if (!this.activeLadder) {
      this.raycaster.layers.set(0);
      this.raycaster.setFromCamera(_pointerNdc, this.camera);
      const groundHits = this.raycaster.intersectObjects(this.walkableMeshes, true);
      if (groundHits.length > 0) {
        const pt = groundHits[0].point;
        const fl = this.sampleWalkableFloor(pt.x, pt.z, pt.y + 0.35);
        if (fl !== null && Math.hypot(pt.x - this.playerPos.x, pt.z - this.playerPos.z) < 7.5) {
          this.walkTargetPos = new THREE.Vector3(pt.x, fl, pt.z);
          this.walkTargetMesh.position.set(pt.x, fl + 0.03, pt.z);
          this.walkTargetMesh.visible = true;
        }
      }
    }
  };

  private onResize = () => {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
  };

  private onContextLost = (e: Event) => {
    e.preventDefault();
    this.callbacks.onContextLost(true);
  };

  private onContextRestored = () => {
    this.callbacks.onContextLost(false);
  };

  private bindEvents() {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('resize', this.onResize);
    const dom = this.renderer.domElement;
    dom.addEventListener('pointerdown', this.onPointerDown);
    dom.addEventListener('pointermove', this.onPointerMove);
    dom.addEventListener('pointerup', this.onPointerUp);
    dom.addEventListener('webglcontextlost', this.onContextLost);
    dom.addEventListener('webglcontextrestored', this.onContextRestored);
  }

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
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

  private startLoop() {
    const tick = () => {
      if (this.disposed) return;

      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTickTime) / 1000));
      this.lastTickTime = now;
      const elapsed = now / 1000;

      if (this.playMode === 'playing' && !this.photoMode) {
        this.elapsedSeconds += dt;
      }
      if (this.toastTimer > 0) {
        this.toastTimer -= dt;
        if (this.toastTimer <= 0) {
          this.toastMessage = null;
          this.pushHudSnapshot(true);
        }
      }

      if (!this.photoMode) {
        this.updateMechanisms(dt, elapsed);
        this.updatePlayer(dt, elapsed);
        this.updateCollectiblesAndPatrols(dt, elapsed);
      }
      this.updateEnvironmentAndParticles(dt, elapsed);
      this.updateCamera(dt);
      this.pushHudSnapshot(false);

      this.renderer.render(this.scene, this.camera);

      if (this.isSoftwareGl) {
        this.afterDraw(tick);
      } else {
        this.frameId = requestAnimationFrame(tick);
      }
    };

    if (this.isSoftwareGl) {
      this.frameId = window.setTimeout(tick, 16);
    } else {
      this.frameId = requestAnimationFrame(tick);
    }
  }

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);

    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('resize', this.onResize);
    const dom = this.renderer.domElement;
    dom.removeEventListener('pointerdown', this.onPointerDown);
    dom.removeEventListener('pointermove', this.onPointerMove);
    dom.removeEventListener('pointerup', this.onPointerUp);
    dom.removeEventListener('webglcontextlost', this.onContextLost);
    dom.removeEventListener('webglcontextrestored', this.onContextRestored);

    this.sound.dispose();
    this.controls.dispose();
    this.textures.dispose();
    this.envRenderTarget.dispose();
    this.beveledBlockGeo.dispose();
    this.grassCapGeo.dispose();
    Object.values(this.blockMaterials).forEach((m) => m.dispose());

    this.scene.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        mesh.geometry?.dispose();
        if (Array.isArray(mesh.material)) {
          mesh.material.forEach((m) => m.dispose());
        } else {
          mesh.material?.dispose();
        }
      }
    });

    this.renderer.dispose();
    if (dom.parentElement === this.container) {
      this.container.removeChild(dom);
    }
  }
}
