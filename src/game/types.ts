export type BlockMaterialType =
  | 'grass'
  | 'stone'
  | 'sandstone'
  | 'wood'
  | 'water'
  | 'ruin'
  | 'mossStone'
  | 'darkSlate';

export type CardinalDir = 'N' | 'S' | 'E' | 'W';

export type WorldBiome = 'meadow' | 'river' | 'aqueduct' | 'twilight';

export interface StaticBlockDef {
  x: number;
  y: number;
  z: number;
  material: BlockMaterialType;
  kind?: 'solid' | 'archX' | 'archZ' | 'water';
}

export interface LadderDef {
  id: string;
  x: number;
  z: number;
  yBottom: number;
  yTop: number;
  facing: CardinalDir;
}

export interface LiftDef {
  id: string;
  tiles: Array<{ x: number; z: number }>;
  lowY: number;
  highY: number;
  initialRaised: boolean;
  color: 'azure' | 'amber';
  clickable: boolean;
  linkedSwitchId?: string;
}

export interface SliderDef {
  id: string;
  startX: number;
  startZ: number;
  endX: number;
  endZ: number;
  topY: number;
  initialAtEnd: boolean;
  color: 'amber' | 'azure';
  clickable: boolean;
  linkedSwitchId?: string;
}

export interface TurnstileDef {
  id: string;
  pivotX: number;
  pivotZ: number;
  topY: number;
  armOffsets: Array<{ dx: number; dz: number }>;
  initialRotationIndex: number;
  color: 'amber' | 'azure';
  clickable: boolean;
  linkedSwitchId?: string;
}

export interface SwitchDef {
  id: string;
  x: number;
  y: number;
  z: number;
  color: 'azure' | 'amber';
  style: 'plate' | 'lever';
  conduitPath?: Array<{ x: number; y: number; z: number }>;
}

export interface ChestDef {
  id: string;
  x: number;
  y: number;
  z: number;
  rotationY: number;
  reward: 'coins' | 'gem';
  gemId?: string;
}

export interface SproutDef {
  id: string;
  x: number;
  y: number;
  z: number;
  reward: 'coins' | 'gem' | 'runestone';
  gemId?: string;
}

export interface GemDef {
  id: string;
  x: number;
  y: number;
  z: number;
  hiddenInSproutId?: string;
  hiddenInChestId?: string;
  hint?: string;
}

export interface CoinDef {
  id: string;
  x: number;
  y: number;
  z: number;
}

export interface PatrolDef {
  id: string;
  waypoints: Array<{ x: number; y: number; z: number }>;
  speed: number;
}

export interface PropDef {
  kind:
    | 'pine'
    | 'oak'
    | 'lantern'
    | 'brazier'
    | 'mushroom'
    | 'banner'
    | 'crystal'
    | 'signpost'
    | 'obelisk'
    | 'waterwheel'
    | 'portcullis'
    | 'stainedGlass'
    | 'spellbookStand'
    | 'battlement'
    | 'flowerbed'
    | 'hedge'
    | 'fence'
    | 'fountain'
    | 'windmill';
  x: number;
  y: number;
  z: number;
  offsetX?: number;
  offsetZ?: number;
  rotationY?: number;
  scale?: number;
  color?: number;
  colliderRadius?: number;
}

export interface WarpDoorDef {
  id: string;
  pairId: string;
  /** Grid coordinate of the solid block the door is mounted onto */
  x: number;
  /** Floor Y where the player stands in front of the door */
  y: number;
  z: number;
  /** Outward face direction the door opens toward */
  facing: CardinalDir;
  color: 'amber' | 'azure';
}

export interface CrackedWallDef {
  id: string;
  x: number;
  /** Floor Y where the cracked wall sits (blocks space from y to y+1) */
  y: number;
  z: number;
  reward?: 'coins' | 'gem';
  gemId?: string;
}

export interface CheckpointDef {
  id: string;
  x: number;
  y: number;
  z: number;
}

export interface NpcDef {
  id: string;
  kind: 'scribe' | 'owl' | 'baker';
  name: string;
  x: number;
  y: number;
  z: number;
  facingY: number;
  lines: string[];
}

export interface BonusObjectiveDef {
  id: string;
  label: string;
  kind: 'allGems' | 'coinsAtLeast' | 'noBumps' | 'openAllChests';
  target?: number;
}

export interface LevelAtmosphere {
  skyTop: string;
  skyHorizon: string;
  fogColor: string;
  sunColor: number;
  sunIntensity: number;
  sunPosition: [number, number, number];
  hemiSky: number;
  hemiGround: number;
  hemiIntensity: number;
  rimColor: number;
  rimIntensity: number;
  isTwilight?: boolean;
  biome: WorldBiome;
}

export interface LevelDef {
  id: string;
  index: number;
  name: string;
  subtitle: string;
  goalSummary: string;
  bonusObjective: BonusObjectiveDef;
  isTutorial?: boolean;
  themeLabel: string;
  spawn: { x: number; y: number; z: number; facingY: number };
  relic: { x: number; y: number; z: number };
  cameraCenter: [number, number, number];
  defaultOrbitYaw: number;
  defaultOrbitPitch: number;
  defaultDistance: number;
  atmosphere: LevelAtmosphere;
  blocks: StaticBlockDef[];
  ladders: LadderDef[];
  lifts: LiftDef[];
  sliders: SliderDef[];
  turnstiles: TurnstileDef[];
  switches: SwitchDef[];
  chests: ChestDef[];
  sprouts: SproutDef[];
  gems: GemDef[];
  coins: CoinDef[];
  patrols: PatrolDef[];
  props: PropDef[];
  warpDoors?: WarpDoorDef[];
  crackedWalls?: CrackedWallDef[];
  checkpoint?: CheckpointDef;
  npcs?: NpcDef[];
}

export interface HoverHintState {
  label: string;
  x: number;
  y: number;
}

export interface TutorialChecklist {
  moved: boolean;
  orbited: boolean;
  slidBlock: boolean;
  openedChest: boolean;
  climbedLadder: boolean;
  usedLift: boolean;
}

export interface GameSettings {
  volume: number; // 0..1
  muted: boolean;
  musicEnabled: boolean;
  cameraSensitivity: number; // 0.4..1.8
  invertOrbit: boolean;
  showGuidance: boolean;
  showTouchPad: boolean;
}

export interface StageHudSnapshot {
  levelId: string;
  levelIndex: number;
  levelName: string;
  gemsCollected: boolean[];
  coins: number;
  elapsedSeconds: number;
  headlampOn: boolean;
  holdingRunestone: boolean;
  cameraCloseUp: boolean;
  photoMode: boolean;
  checkpointReached: boolean;
  cleared: boolean;
  bonusCompleted: boolean;
  bonusLabel: string;
  npcSpeech: { name: string; line: string } | null;
  interactPrompt: string | null;
  toastMessage: string | null;
  hoverHint: HoverHintState | null;
  tutorial: TutorialChecklist;
}

export interface SavedProgress {
  clearedLevels: Record<
    string,
    { bestGems: number; bestTime: number; bestCoins: number; bonusCleared?: boolean }
  >;
  totalCoins: number;
}
