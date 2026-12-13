import { BlockMaterialType, LevelDef, StaticBlockDef } from './types';

function addBoxBlocks(
  blocks: StaticBlockDef[],
  x0: number,
  x1: number,
  y: number,
  z0: number,
  z1: number,
  material: BlockMaterialType,
  exclude?: (x: number, z: number) => boolean,
) {
  for (let x = x0; x <= x1; x++) {
    for (let z = z0; z <= z1; z++) {
      if (exclude && exclude(x, z)) continue;
      blocks.push({ x, y, z, material, kind: material === 'water' ? 'water' : 'solid' });
    }
  }
}

/** Stage 1 (Guided Tutorial): Squire's Courtyard — sunlit hilltop training bastion */
function buildStage1Tutorial(): LevelDef {
  const blocks: StaticBlockDef[] = [];

  addBoxBlocks(
    blocks,
    0,
    5,
    0,
    0,
    5,
    'grass',
    (x, z) => (x === 4 && z >= 2) || (x === 5 && z >= 2 && z <= 3),
  );
  blocks.push({ x: 4, y: 0, z: 2, material: 'water', kind: 'water' });
  blocks.push({ x: 4, y: 0, z: 3, material: 'water', kind: 'water' });
  blocks.push({ x: 4, y: 0, z: 4, material: 'water', kind: 'water' });
  blocks.push({ x: 4, y: 0, z: 5, material: 'water', kind: 'water' });
  blocks.push({ x: 5, y: 0, z: 2, material: 'water', kind: 'water' });
  blocks.push({ x: 5, y: 0, z: 3, material: 'water', kind: 'water' });
  blocks.push({ x: 5, y: 0, z: 4, material: 'mossStone', kind: 'solid' });
  blocks.push({ x: 5, y: 0, z: 5, material: 'mossStone', kind: 'solid' });

  blocks.push({ x: 1, y: 1, z: 0, material: 'sandstone', kind: 'solid' });
  blocks.push({ x: 1, y: 1, z: 1, material: 'sandstone', kind: 'solid' });
  blocks.push({ x: 1, y: 1, z: 2, material: 'sandstone', kind: 'solid' });
  blocks.push({ x: 2, y: 1, z: 1, material: 'sandstone', kind: 'archZ' });
  blocks.push({ x: 2, y: 1, z: 2, material: 'sandstone', kind: 'archZ' });
  blocks.push({ x: 3, y: 1, z: 0, material: 'sandstone', kind: 'solid' });
  blocks.push({ x: 3, y: 1, z: 1, material: 'sandstone', kind: 'solid' });

  blocks.push({ x: 3, y: 2, z: 0, material: 'stone', kind: 'solid' });
  blocks.push({ x: 3, y: 2, z: 1, material: 'stone', kind: 'solid' });

  return {
    id: 'squires-courtyard',
    index: 0,
    name: "Squire's Courtyard",
    subtitle: 'Learn the knight’s craft: spin the keep, slide rune blocks, open chests, and reclaim the Lost Crown.',
    goalSummary: 'Reclaim the Lost Crown atop the bastion (optional: 3 Gems)',
    bonusObjective: { id: 't1_bonus', label: 'Collect all 3 Super-Gems', kind: 'allGems' },
    isTutorial: true,
    themeLabel: 'Sunlit Meadow Keep',
    spawn: { x: 1, y: 1, z: 4, facingY: Math.PI },
    relic: { x: 3, y: 3, z: 0 },
    cameraCenter: [2.5, 1.4, 2.5],
    defaultOrbitYaw: Math.PI * 0.2,
    defaultOrbitPitch: 0.54,
    defaultDistance: 13.0,
    atmosphere: {
      skyTop: '#2d70c4',
      skyHorizon: '#d9ecfa',
      fogColor: '#cae2f2',
      sunColor: 0xfff3d4,
      sunIntensity: 2.3,
      sunPosition: [12, 18, 10],
      hemiSky: 0x9cd2ff,
      hemiGround: 0x6e5946,
      hemiIntensity: 1.04,
      rimColor: 0xffd28a,
      rimIntensity: 0.8,
      biome: 'meadow',
    },
    blocks,
    ladders: [{ id: 't1_ladder_keep', x: 1, z: 2, yBottom: 1, yTop: 2, facing: 'S' }],
    lifts: [
      {
        id: 't1_lift_azure',
        tiles: [{ x: 3, z: 2 }],
        lowY: 2,
        highY: 3,
        initialRaised: true,
        color: 'azure',
        clickable: true,
        linkedSwitchId: 't1_switch_azure',
      },
    ],
    sliders: [
      {
        id: 't1_slider_bridge',
        startX: 4,
        startZ: 2,
        endX: 4,
        endZ: 5,
        topY: 1,
        initialAtEnd: false,
        color: 'amber',
        clickable: true,
      },
    ],
    turnstiles: [],
    switches: [
      {
        id: 't1_switch_azure',
        x: 2,
        y: 2,
        z: 2,
        color: 'azure',
        style: 'plate',
        conduitPath: [
          { x: 2, y: 2, z: 2 },
          { x: 3, y: 2, z: 2 },
        ],
      },
    ],
    chests: [
      {
        id: 't1_chest_bastion',
        x: 5,
        y: 1,
        z: 4,
        rotationY: 0,
        reward: 'gem',
        gemId: 't1_gem_1',
      },
    ],
    sprouts: [{ id: 't1_sprout_gem', x: 1, y: 2, z: 0, reward: 'gem', gemId: 't1_gem_3' }],
    gems: [
      { id: 't1_gem_1', x: 5, y: 1, z: 4, hiddenInChestId: 't1_chest_bastion', hint: 'Slide the amber rune block to cross the brook and open the chest' },
      { id: 't1_gem_2', x: 2, y: 1, z: 0, hint: 'Spin the camera behind the keep and walk under the gothic archway' },
      { id: 't1_gem_3', x: 1, y: 2, z: 0, hiddenInSproutId: 't1_sprout_gem', hint: 'Climb the wooden ladder and pluck the glowing sprout on the rear balcony' },
    ],
    coins: [
      { id: 't1_c1', x: 1, y: 1, z: 3 },
      { id: 't1_c2', x: 2, y: 1, z: 4 },
      { id: 't1_c3', x: 3, y: 1, z: 5 },
      { id: 't1_c4', x: 1, y: 2, z: 1 },
      { id: 't1_c5', x: 3, y: 3, z: 1 },
    ],
    patrols: [],
    props: [
      { kind: 'portcullis', x: 2, y: 1, z: 2, colliderRadius: 0 },
      { kind: 'battlement', x: 3, y: 3, z: 0, offsetZ: -0.4, colliderRadius: 0 },
      { kind: 'oak', x: 0, y: 1, z: 5, offsetX: -0.2, offsetZ: 0.2, scale: 0.98, colliderRadius: 0.26 },
      { kind: 'pine', x: 0, y: 1, z: 0, offsetX: -0.2, offsetZ: -0.2, scale: 0.92, colliderRadius: 0.25 },
      { kind: 'flowerbed', x: 1, y: 1, z: 5, offsetX: -0.22, offsetZ: 0.24, colliderRadius: 0 },
      { kind: 'flowerbed', x: 2, y: 1, z: 5, offsetX: 0.18, offsetZ: 0.26, colliderRadius: 0 },
      { kind: 'flowerbed', x: 4, y: 1, z: 0, offsetX: -0.1, offsetZ: -0.2, colliderRadius: 0 },
      { kind: 'fence', x: 0, y: 1, z: 4, offsetX: -0.42, rotationY: Math.PI / 2, colliderRadius: 0 },
      { kind: 'fence', x: 0, y: 1, z: 1, offsetX: -0.42, rotationY: Math.PI / 2, colliderRadius: 0 },
      { kind: 'brazier', x: 0, y: 1, z: 3, offsetX: -0.26, offsetZ: 0, scale: 0.9, colliderRadius: 0.22 },
      { kind: 'brazier', x: 3, y: 1, z: 3, offsetX: 0.26, offsetZ: 0.22, scale: 0.9, colliderRadius: 0.22 },
      { kind: 'banner', x: 3, y: 3, z: 1, offsetX: 0.3, offsetZ: 0.26, rotationY: -Math.PI / 2, color: 0xc9323a, colliderRadius: 0.14 },
      { kind: 'obelisk', x: 5, y: 1, z: 0, offsetX: 0.18, offsetZ: -0.18, scale: 0.86, colliderRadius: 0.22 },
      { kind: 'mushroom', x: 0, y: 1, z: 2, offsetX: -0.28, offsetZ: 0, scale: 0.88, colliderRadius: 0 },
    ],
    npcs: [
      {
        id: 't1_npc_scribe',
        kind: 'scribe',
        name: 'Scribe Barnaby',
        x: 2,
        y: 1,
        z: 5,
        facingY: Math.PI,
        lines: [
          'Welcome, Sir Bram! Drag or press Q/E to spin the courtyard, and click glowing blocks to slide them!',
        ],
      },
    ],
  };
}

/** Stage 2 (NEW!): Emerald Terraces — grand 8x8 royal hilltop botanical gardens with fountain, windmill & Runestone toss! */
function buildStage2EmeraldTerraces(): LevelDef {
  const blocks: StaticBlockDef[] = [];

  // Layer y=0 (walkable y=1): Expansive 8x8 sunlit palace lawn with koi pond separating East Pavilion (6..7, 5..7)
  addBoxBlocks(
    blocks,
    0,
    7,
    0,
    0,
    7,
    'grass',
    (x, z) => (x === 5 && z >= 4) || (x >= 6 && z === 4),
  );
  for (let z = 4; z <= 7; z++) {
    blocks.push({ x: 5, y: 0, z, material: 'water', kind: 'water' });
  }
  blocks.push({ x: 6, y: 0, z: 4, material: 'water', kind: 'water' });
  blocks.push({ x: 7, y: 0, z: 4, material: 'water', kind: 'water' });

  // Layer y=1 (walkable y=2): Grand Mid-Terrace Garden Promenade at x=1..6, z=1..3
  // Vaulted garden arch tunnel along x=3, z=1..3; Azure lift shaft at (5, 2)
  addBoxBlocks(
    blocks,
    1,
    6,
    1,
    1,
    3,
    'grass',
    (x, z) => x === 3 || (x === 5 && z === 2),
  );
  blocks.push({ x: 3, y: 1, z: 1, material: 'sandstone', kind: 'archZ' });
  blocks.push({ x: 3, y: 1, z: 2, material: 'sandstone', kind: 'archZ' });
  blocks.push({ x: 3, y: 1, z: 3, material: 'sandstone', kind: 'archZ' });

  // Layer y=2 (walkable y=3): Upper Royal Conservatory Terrace (x=4..6, z=1 and x=6, z=2)
  blocks.push({ x: 4, y: 2, z: 1, material: 'sandstone', kind: 'solid' });
  blocks.push({ x: 5, y: 2, z: 1, material: 'sandstone', kind: 'solid' });
  blocks.push({ x: 6, y: 2, z: 1, material: 'sandstone', kind: 'solid' });
  blocks.push({ x: 6, y: 2, z: 2, material: 'grass', kind: 'solid' });

  return {
    id: 'emerald-terraces',
    index: 1,
    name: 'Emerald Terraces',
    subtitle: 'Stroll the hilltop rose gardens, toss glowing runestones to stun Sentinels, and ascend to the Windmill Crown.',
    goalSummary: 'Reclaim the Lost Crown atop the upper garden terrace',
    bonusObjective: { id: 'g2_bonus', label: 'Collect 8 or more Gold Coins', kind: 'coinsAtLeast', target: 8 },
    themeLabel: 'Royal Botanical Gardens',
    spawn: { x: 1, y: 1, z: 6, facingY: Math.PI },
    relic: { x: 4, y: 3, z: 1 },
    cameraCenter: [3.5, 1.5, 3.5],
    defaultOrbitYaw: Math.PI * 0.22,
    defaultOrbitPitch: 0.54,
    defaultDistance: 15.6,
    atmosphere: {
      skyTop: '#2978c9',
      skyHorizon: '#dff2e8',
      fogColor: '#cde8dd',
      sunColor: 0xfff5d6,
      sunIntensity: 2.35,
      sunPosition: [14, 20, 12],
      hemiSky: 0xa6e0ff,
      hemiGround: 0x567346,
      hemiIntensity: 1.08,
      rimColor: 0xffd98a,
      rimIntensity: 0.78,
      biome: 'meadow',
    },
    blocks,
    ladders: [{ id: 'g2_ladder_west', x: 1, z: 3, yBottom: 1, yTop: 2, facing: 'S' }],
    lifts: [
      {
        id: 'g2_lift_conservatory',
        tiles: [{ x: 5, z: 2 }],
        lowY: 2,
        highY: 3,
        initialRaised: true,
        color: 'azure',
        clickable: true,
        linkedSwitchId: 'g2_switch_garden',
      },
    ],
    sliders: [
      {
        id: 'g2_slider_pond',
        startX: 5,
        startZ: 4,
        endX: 5,
        endZ: 6,
        topY: 1,
        initialAtEnd: false,
        color: 'amber',
        clickable: true,
      },
    ],
    turnstiles: [],
    switches: [
      {
        id: 'g2_switch_garden',
        x: 2,
        y: 2,
        z: 2,
        color: 'azure',
        style: 'plate',
        conduitPath: [
          { x: 2, y: 2, z: 2 },
          { x: 3, y: 2, z: 2 },
          { x: 4, y: 2, z: 2 },
          { x: 5, y: 2, z: 2 },
        ],
      },
    ],
    chests: [
      {
        id: 'g2_chest_pavilion',
        x: 7,
        y: 1,
        z: 6,
        rotationY: -Math.PI / 2,
        reward: 'gem',
        gemId: 'g2_gem_1',
      },
    ],
    sprouts: [
      { id: 'g2_sprout_rune', x: 2, y: 1, z: 4, reward: 'runestone' },
      { id: 'g2_sprout_gem', x: 6, y: 3, z: 2, reward: 'gem', gemId: 'g2_gem_3' },
      { id: 'g2_sprout_coins', x: 1, y: 2, z: 1, reward: 'coins' },
    ],
    gems: [
      { id: 'g2_gem_1', x: 7, y: 1, z: 6, hiddenInChestId: 'g2_chest_pavilion', hint: 'Slide the amber garden bridge across the koi pond to open the Pavilion chest' },
      { id: 'g2_gem_2', x: 3, y: 1, z: 0, hint: 'Pluck a Runestone, walk under the rose archway, and bonk or dodge the North Sentinel' },
      { id: 'g2_gem_3', x: 6, y: 3, z: 2, hiddenInSproutId: 'g2_sprout_gem', hint: 'Ride the Azure Lift up to the conservatory and pluck the glowing east sprout' },
    ],
    coins: [
      { id: 'g2_c1', x: 1, y: 1, z: 5 },
      { id: 'g2_c2', x: 3, y: 1, z: 5 },
      { id: 'g2_c3', x: 4, y: 1, z: 6 },
      { id: 'g2_c4', x: 6, y: 1, z: 7 },
      { id: 'g2_c5', x: 2, y: 2, z: 3 },
      { id: 'g2_c6', x: 4, y: 2, z: 3 },
      { id: 'g2_c7', x: 5, y: 3, z: 1 },
      { id: 'g2_c8', x: 1, y: 1, z: 0 },
      { id: 'g2_c9', x: 5, y: 1, z: 0 },
    ],
    patrols: [
      {
        id: 'g2_sentinel_north',
        waypoints: [
          { x: 1, y: 1, z: 0 },
          { x: 6, y: 1, z: 0 },
        ],
        speed: 1.3,
      },
    ],
    props: [
      { kind: 'fountain', x: 3, y: 1, z: 6, colliderRadius: 0.34 },
      { kind: 'windmill', x: 6, y: 3, z: 1, offsetX: 0.16, offsetZ: -0.18, scale: 0.95, colliderRadius: 0.24 },
      { kind: 'portcullis', x: 3, y: 1, z: 3, colliderRadius: 0 },
      { kind: 'battlement', x: 4, y: 3, z: 1, offsetZ: -0.4, colliderRadius: 0 },
      { kind: 'battlement', x: 5, y: 3, z: 1, offsetZ: -0.4, colliderRadius: 0 },
      { kind: 'hedge', x: 0, y: 1, z: 6, offsetX: -0.34, rotationY: Math.PI / 2, colliderRadius: 0 },
      { kind: 'hedge', x: 0, y: 1, z: 5, offsetX: -0.34, rotationY: Math.PI / 2, colliderRadius: 0 },
      { kind: 'hedge', x: 2, y: 1, z: 7, offsetZ: 0.36, colliderRadius: 0 },
      { kind: 'hedge', x: 4, y: 1, z: 7, offsetZ: 0.36, colliderRadius: 0 },
      { kind: 'fence', x: 6, y: 1, z: 5, offsetZ: -0.38, colliderRadius: 0 },
      { kind: 'oak', x: 0, y: 1, z: 7, offsetX: -0.2, offsetZ: 0.2, scale: 1.02, colliderRadius: 0.26 },
      { kind: 'oak', x: 0, y: 1, z: 1, offsetX: -0.22, offsetZ: -0.15, scale: 0.95, colliderRadius: 0.25 },
      { kind: 'pine', x: 7, y: 1, z: 0, offsetX: 0.2, offsetZ: -0.2, scale: 0.94, colliderRadius: 0.24 },
      { kind: 'pine', x: 7, y: 1, z: 2, offsetX: 0.22, offsetZ: 0, scale: 0.9, colliderRadius: 0.24 },
      { kind: 'flowerbed', x: 2, y: 1, z: 6, offsetX: 0.1, offsetZ: 0.18, colliderRadius: 0 },
      { kind: 'flowerbed', x: 4, y: 1, z: 5, offsetX: -0.12, offsetZ: -0.16, colliderRadius: 0 },
      { kind: 'flowerbed', x: 6, y: 1, z: 7, offsetX: -0.18, offsetZ: 0.2, colliderRadius: 0 },
      { kind: 'flowerbed', x: 2, y: 2, z: 1, offsetX: -0.14, offsetZ: -0.22, colliderRadius: 0 },
      { kind: 'flowerbed', x: 6, y: 2, z: 3, offsetX: 0.18, offsetZ: 0.2, colliderRadius: 0 },
      { kind: 'lantern', x: 4, y: 1, z: 4, offsetX: -0.24, offsetZ: -0.2, colliderRadius: 0.16 },
      { kind: 'banner', x: 4, y: 3, z: 1, offsetX: -0.32, offsetZ: 0.28, color: 0x204d8c, colliderRadius: 0.14 },
    ],
    checkpoint: { id: 'g2_checkpoint', x: 4, y: 2, z: 2 },
    crackedWalls: [{ id: 'g2_cracked_west', x: 0, y: 1, z: 2, reward: 'coins' }],
    npcs: [
      {
        id: 'g2_npc_baker',
        kind: 'baker',
        name: 'Baker Pip',
        x: 0,
        y: 1,
        z: 4,
        facingY: Math.PI / 2,
        lines: [
          'Fresh windmill scones! Pluck a blue Runestone to shatter that cracked stone north of me—or bonk the Sentinel!',
        ],
      },
    ],
  };
}

/** Stage 3: Runestone Keep — hilltop sandstone fortress overlooking the emerald valley */
function buildStage3RunestoneKeep(): LevelDef {
  const blocks: StaticBlockDef[] = [];

  addBoxBlocks(
    blocks,
    0,
    6,
    0,
    0,
    6,
    'grass',
    (x, z) => (x === 5 && z >= 4 && z <= 6) || (x === 6 && z >= 4),
  );
  blocks.push({ x: 5, y: 0, z: 4, material: 'water', kind: 'water' });
  blocks.push({ x: 5, y: 0, z: 5, material: 'water', kind: 'water' });
  blocks.push({ x: 5, y: 0, z: 6, material: 'water', kind: 'water' });
  blocks.push({ x: 6, y: 0, z: 4, material: 'water', kind: 'water' });
  blocks.push({ x: 6, y: 0, z: 5, material: 'mossStone', kind: 'solid' });
  blocks.push({ x: 6, y: 0, z: 6, material: 'mossStone', kind: 'solid' });

  addBoxBlocks(
    blocks,
    1,
    5,
    1,
    1,
    3,
    'sandstone',
    (x, z) => (x === 3 && z >= 1 && z <= 3) || (x === 4 && z === 3),
  );
  blocks.push({ x: 3, y: 1, z: 1, material: 'sandstone', kind: 'archZ' });
  blocks.push({ x: 3, y: 1, z: 2, material: 'sandstone', kind: 'archZ' });
  blocks.push({ x: 3, y: 1, z: 3, material: 'sandstone', kind: 'archZ' });

  blocks.push({ x: 6, y: 1, z: 1, material: 'mossStone', kind: 'solid' });
  blocks.push({ x: 6, y: 1, z: 2, material: 'mossStone', kind: 'solid' });

  addBoxBlocks(blocks, 4, 5, 2, 1, 2, 'stone');

  return {
    id: 'runestone-keep',
    index: 2,
    name: 'Runestone Keep',
    subtitle: 'Slide the rune bridge to the chest islet, call the keep lift down via the conduit, and reclaim the Lost Crown.',
    goalSummary: 'Reclaim the Lost Crown atop the keep tower',
    bonusObjective: { id: 's1_bonus', label: 'Open all Treasure Chests', kind: 'openAllChests' },
    themeLabel: 'Sunlit Citadel',
    spawn: { x: 1, y: 1, z: 5, facingY: Math.PI },
    relic: { x: 5, y: 3, z: 1 },
    cameraCenter: [3, 1.5, 3],
    defaultOrbitYaw: Math.PI * 0.22,
    defaultOrbitPitch: 0.54,
    defaultDistance: 14.4,
    atmosphere: {
      skyTop: '#2f6cb8',
      skyHorizon: '#d7e8f5',
      fogColor: '#c7dff0',
      sunColor: 0xfff0cc,
      sunIntensity: 2.25,
      sunPosition: [12, 18, 10],
      hemiSky: 0x99ccff,
      hemiGround: 0x695443,
      hemiIntensity: 1.0,
      rimColor: 0xffcc80,
      rimIntensity: 0.78,
      biome: 'meadow',
    },
    blocks,
    ladders: [{ id: 's1_ladder_west', x: 1, z: 3, yBottom: 1, yTop: 2, facing: 'W' }],
    lifts: [
      {
        id: 's1_lift_azure',
        tiles: [{ x: 4, z: 3 }],
        lowY: 2,
        highY: 3,
        initialRaised: true,
        color: 'azure',
        clickable: true,
        linkedSwitchId: 's1_switch_azure',
      },
    ],
    sliders: [
      {
        id: 's1_slider_bridge',
        startX: 5,
        startZ: 4,
        endX: 5,
        endZ: 6,
        topY: 1,
        initialAtEnd: false,
        color: 'amber',
        clickable: true,
      },
    ],
    turnstiles: [],
    switches: [
      {
        id: 's1_switch_azure',
        x: 2,
        y: 2,
        z: 3,
        color: 'azure',
        style: 'plate',
        conduitPath: [
          { x: 2, y: 2, z: 3 },
          { x: 3, y: 2, z: 3 },
          { x: 4, y: 2, z: 3 },
        ],
      },
    ],
    chests: [
      {
        id: 's1_chest_islet',
        x: 6,
        y: 1,
        z: 5,
        rotationY: 0,
        reward: 'gem',
        gemId: 's1_gem_3',
      },
    ],
    sprouts: [{ id: 's1_sprout_coins', x: 1, y: 2, z: 1, reward: 'coins' }],
    gems: [
      { id: 's1_gem_1', x: 3, y: 1, z: 0, hint: 'Walk beneath the pointed stone archway tunnel' },
      { id: 's1_gem_2', x: 6, y: 2, z: 1, hint: 'Drop gently east from the summit crown terrace' },
      { id: 's1_gem_3', x: 6, y: 1, z: 5, hiddenInChestId: 's1_chest_islet', hint: 'Slide the amber rune block to reach the east chest islet' },
    ],
    coins: [
      { id: 's1_c1', x: 3, y: 1, z: 5 },
      { id: 's1_c2', x: 4, y: 1, z: 6 },
      { id: 's1_c3', x: 0, y: 1, z: 4 },
      { id: 's1_c4', x: 2, y: 2, z: 2 },
      { id: 's1_c5', x: 3, y: 2, z: 2 },
      { id: 's1_c6', x: 6, y: 2, z: 2 },
      { id: 's1_c7', x: 4, y: 3, z: 2 },
    ],
    patrols: [],
    props: [
      { kind: 'portcullis', x: 3, y: 1, z: 3, colliderRadius: 0 },
      { kind: 'battlement', x: 5, y: 3, z: 1, offsetZ: -0.4, colliderRadius: 0 },
      { kind: 'battlement', x: 4, y: 3, z: 1, offsetZ: -0.4, colliderRadius: 0 },
      { kind: 'pine', x: 0, y: 1, z: 6, offsetX: -0.22, offsetZ: 0.22, scale: 0.92, colliderRadius: 0.26 },
      { kind: 'oak', x: 0, y: 1, z: 0, offsetX: -0.18, offsetZ: -0.18, scale: 1.0, colliderRadius: 0.28 },
      { kind: 'pine', x: 5, y: 1, z: 0, offsetX: 0.18, offsetZ: -0.18, scale: 0.88, colliderRadius: 0.25 },
      { kind: 'flowerbed', x: 2, y: 1, z: 6, offsetX: 0.1, offsetZ: 0.2, colliderRadius: 0 },
      { kind: 'flowerbed', x: 1, y: 1, z: 0, offsetX: 0.1, offsetZ: -0.2, colliderRadius: 0 },
      { kind: 'fence', x: 3, y: 1, z: 6, offsetZ: 0.38, colliderRadius: 0 },
      { kind: 'brazier', x: 2, y: 1, z: 4, offsetX: -0.26, offsetZ: 0.22, scale: 0.92, colliderRadius: 0.24 },
      { kind: 'brazier', x: 4, y: 1, z: 4, offsetX: 0.24, offsetZ: 0.22, scale: 0.92, colliderRadius: 0.24 },
      { kind: 'obelisk', x: 4, y: 3, z: 1, offsetX: -0.26, offsetZ: -0.24, scale: 0.85, colliderRadius: 0.22 },
      { kind: 'banner', x: 5, y: 3, z: 2, offsetX: 0.3, offsetZ: 0.26, rotationY: -Math.PI / 2, color: 0xc9323a, colliderRadius: 0.14 },
      { kind: 'mushroom', x: 0, y: 1, z: 1, offsetX: -0.28, offsetZ: -0.18, scale: 0.9, colliderRadius: 0 },
      { kind: 'crystal', x: 5, y: 2, z: 3, offsetX: 0.24, offsetZ: 0.24, color: 0x58e2ff, scale: 0.85, colliderRadius: 0.22 },
    ],
    warpDoors: [
      { id: 's3_door_back', pairId: 's3_door_balcony', x: 1, y: 1, z: 1, facing: 'N', color: 'amber' },
      { id: 's3_door_balcony', pairId: 's3_door_back', x: 4, y: 2, z: 2, facing: 'W', color: 'amber' },
    ],
    npcs: [
      {
        id: 's3_npc_owl',
        kind: 'owl',
        name: 'Archivist Hoot',
        x: 0,
        y: 1,
        z: 5,
        facingY: Math.PI / 2,
        lines: [
          'Hoo-hoo! Spin the camera behind the north wall—there is a secret oak door leading straight up to the battlements!',
        ],
      },
    ],
  };
}

/** Stage 4: Elderwood Mill — riverside cliff millhouse spanning a crystal valley river */
function buildStage4ElderwoodMill(): LevelDef {
  const blocks: StaticBlockDef[] = [];

  addBoxBlocks(blocks, 0, 2, 0, 0, 7, 'grass');
  addBoxBlocks(blocks, 3, 5, 0, 0, 7, 'water');
  addBoxBlocks(blocks, 6, 7, 0, 0, 7, 'grass');

  addBoxBlocks(blocks, 1, 2, 1, 1, 4, 'wood');

  blocks.push({ x: 4, y: 0, z: 1, material: 'mossStone', kind: 'solid' });
  blocks.push({ x: 4, y: 1, z: 1, material: 'mossStone', kind: 'solid' });
  blocks.push({ x: 4, y: 0, z: 5, material: 'mossStone', kind: 'solid' });
  blocks.push({ x: 4, y: 1, z: 5, material: 'mossStone', kind: 'solid' });
  blocks.push({ x: 5, y: 0, z: 5, material: 'stone', kind: 'solid' });
  blocks.push({ x: 4, y: 0, z: 3, material: 'mossStone', kind: 'solid' });

  addBoxBlocks(
    blocks,
    6,
    7,
    1,
    2,
    4,
    'sandstone',
    (x, z) => (x === 6 && (z === 3 || z === 4)) || (x === 7 && z === 3) || (x === 6 && z === 2),
  );
  blocks.push({ x: 6, y: 1, z: 3, material: 'sandstone', kind: 'archZ' });
  blocks.push({ x: 6, y: 1, z: 4, material: 'sandstone', kind: 'archZ' });

  blocks.push({ x: 7, y: 1, z: 1, material: 'stone', kind: 'solid' });
  blocks.push({ x: 7, y: 2, z: 1, material: 'stone', kind: 'solid' });
  blocks.push({ x: 7, y: 2, z: 2, material: 'stone', kind: 'solid' });

  return {
    id: 'elderwood-mill',
    index: 3,
    name: 'Elderwood Mill',
    subtitle: 'Rotate the brass river bridge, unlock the pier chest, and cross to the East belfry crown.',
    goalSummary: 'Cross the mana river to reclaim the East belfry Crown',
    bonusObjective: { id: 's2_bonus', label: 'Collect all 3 Super-Gems', kind: 'allGems' },
    themeLabel: 'River & Mill Gorge',
    spawn: { x: 1, y: 1, z: 6, facingY: Math.PI },
    relic: { x: 7, y: 3, z: 1 },
    cameraCenter: [3.5, 1.6, 3.5],
    defaultOrbitYaw: Math.PI * 0.18,
    defaultOrbitPitch: 0.56,
    defaultDistance: 15.2,
    atmosphere: {
      skyTop: '#26789c',
      skyHorizon: '#cdebe8',
      fogColor: '#bfe3df',
      sunColor: 0xfff2d4,
      sunIntensity: 2.2,
      sunPosition: [14, 19, 12],
      hemiSky: 0x99e0eb,
      hemiGround: 0x4d5e45,
      hemiIntensity: 1.05,
      rimColor: 0xffdf99,
      rimIntensity: 0.72,
      biome: 'river',
    },
    blocks,
    ladders: [
      { id: 's2_ladder_west', x: 1, z: 4, yBottom: 1, yTop: 2, facing: 'S' },
      { id: 's2_ladder_east', x: 7, z: 4, yBottom: 1, yTop: 2, facing: 'S' },
    ],
    lifts: [
      {
        id: 's2_lift_belfry',
        tiles: [{ x: 7, z: 3 }],
        lowY: 2,
        highY: 3,
        initialRaised: false,
        color: 'azure',
        clickable: true,
      },
    ],
    sliders: [],
    turnstiles: [
      {
        id: 's2_turnstile_bridge',
        pivotX: 4,
        pivotZ: 3,
        topY: 2,
        armOffsets: [
          { dx: 0, dz: 0 },
          { dx: -1, dz: 0 },
          { dx: 1, dz: 0 },
        ],
        initialRotationIndex: 1,
        color: 'amber',
        clickable: true,
        linkedSwitchId: 's2_switch_mill',
      },
    ],
    switches: [
      {
        id: 's2_switch_mill',
        x: 1,
        y: 2,
        z: 1,
        color: 'amber',
        style: 'lever',
        conduitPath: [
          { x: 1, y: 2, z: 1 },
          { x: 2, y: 2, z: 1 },
          { x: 2, y: 2, z: 2 },
          { x: 2, y: 2, z: 3 },
        ],
      },
    ],
    chests: [
      {
        id: 's2_chest_pier',
        x: 4,
        y: 2,
        z: 1,
        rotationY: 0,
        reward: 'gem',
        gemId: 's2_gem_1',
      },
    ],
    sprouts: [
      { id: 's2_sprout_gem', x: 0, y: 1, z: 0, reward: 'gem', gemId: 's2_gem_3' },
      { id: 's2_sprout_coins', x: 4, y: 2, z: 5, reward: 'coins' },
    ],
    gems: [
      { id: 's2_gem_1', x: 4, y: 2, z: 1, hiddenInChestId: 's2_chest_pier', hint: 'Rotate the river bridge North to open the stone pier chest' },
      { id: 's2_gem_2', x: 6, y: 1, z: 2, hint: 'Walk under the East gothic stone archway' },
      { id: 's2_gem_3', x: 0, y: 1, z: 0, hiddenInSproutId: 's2_sprout_gem', hint: 'Wrap behind the timber millhouse to pluck the hidden sprout' },
    ],
    coins: [
      { id: 's2_c1', x: 0, y: 1, z: 4 },
      { id: 's2_c2', x: 0, y: 1, z: 2 },
      { id: 's2_c3', x: 2, y: 2, z: 3 },
      { id: 's2_c4', x: 6, y: 2, z: 3 },
      { id: 's2_c5', x: 6, y: 1, z: 5 },
      { id: 's2_c6', x: 7, y: 3, z: 2 },
      { id: 's2_c7', x: 2, y: 1, z: 6 },
    ],
    patrols: [],
    props: [
      { kind: 'waterwheel', x: 2, y: 1, z: 2, offsetX: 0.56, offsetZ: 0, scale: 1.08, colliderRadius: 0 },
      { kind: 'battlement', x: 7, y: 3, z: 1, offsetZ: -0.4, colliderRadius: 0 },
      { kind: 'oak', x: 0, y: 1, z: 7, offsetX: -0.2, offsetZ: 0.2, scale: 1.0, colliderRadius: 0.28 },
      { kind: 'pine', x: 2, y: 1, z: 0, offsetX: 0.16, offsetZ: -0.2, scale: 0.92, colliderRadius: 0.25 },
      { kind: 'pine', x: 6, y: 1, z: 7, offsetX: -0.15, offsetZ: 0.2, scale: 0.96, colliderRadius: 0.25 },
      { kind: 'fence', x: 1, y: 1, z: 7, offsetZ: 0.38, colliderRadius: 0 },
      { kind: 'flowerbed', x: 0, y: 1, z: 5, offsetX: -0.2, offsetZ: 0.1, colliderRadius: 0 },
      { kind: 'flowerbed', x: 7, y: 1, z: 6, offsetX: 0.15, offsetZ: 0.15, colliderRadius: 0 },
      { kind: 'lantern', x: 2, y: 2, z: 4, offsetX: 0.28, offsetZ: 0.28, rotationY: -Math.PI / 2, colliderRadius: 0.18 },
      { kind: 'lantern', x: 6, y: 2, z: 4, offsetX: -0.28, offsetZ: 0.28, rotationY: Math.PI / 2, colliderRadius: 0.18 },
      { kind: 'banner', x: 7, y: 3, z: 2, offsetX: 0.3, offsetZ: 0.28, rotationY: 0.6, color: 0x204d8c, colliderRadius: 0.14 },
      { kind: 'mushroom', x: 1, y: 1, z: 0, offsetX: 0.22, offsetZ: -0.22, scale: 0.9, colliderRadius: 0 },
      { kind: 'crystal', x: 6, y: 1, z: 0, offsetX: -0.18, offsetZ: -0.2, color: 0x3ad8ff, colliderRadius: 0.22 },
      { kind: 'obelisk', x: 7, y: 1, z: 7, offsetX: 0.2, offsetZ: 0.2, scale: 0.88, colliderRadius: 0.22 },
    ],
    checkpoint: { id: 's4_checkpoint', x: 6, y: 1, z: 6 },
    warpDoors: [
      { id: 's4_door_mill', pairId: 's4_door_east', x: 2, y: 1, z: 1, facing: 'N', color: 'azure' },
      { id: 's4_door_east', pairId: 's4_door_mill', x: 7, y: 1, z: 1, facing: 'N', color: 'azure' },
    ],
    npcs: [
      {
        id: 's4_npc_baker',
        kind: 'baker',
        name: 'Miller Pip',
        x: 0,
        y: 1,
        z: 6,
        facingY: Math.PI / 2,
        lines: [
          'The old waterwheel turns smoothly today! Check behind the timber millhouse—rumor says a secret river door hides there.',
        ],
      },
    ],
  };
}

/** Stage 5 (NEW!): Sunken Aqueduct — grand 8x8 ancient vaulted viaduct rising from a crystal lake! */
function buildStage5SunkenAqueduct(): LevelDef {
  const blocks: StaticBlockDef[] = [];

  // Layer y=0 (walkable y=1): West Quay (0..2), Central Highland Lake Channel (3..5), East Shore (6..7)
  addBoxBlocks(blocks, 0, 2, 0, 0, 7, 'mossStone');
  addBoxBlocks(blocks, 3, 5, 0, 0, 7, 'water');
  addBoxBlocks(blocks, 6, 7, 0, 0, 7, 'mossStone');

  // Stone Aqueduct Piers anchored in the central lake channel
  blocks.push({ x: 4, y: 0, z: 1, material: 'stone', kind: 'solid' });
  blocks.push({ x: 4, y: 1, z: 1, material: 'sandstone', kind: 'solid' });
  blocks.push({ x: 4, y: 0, z: 3, material: 'stone', kind: 'solid' });
  blocks.push({ x: 4, y: 0, z: 5, material: 'stone', kind: 'solid' });
  blocks.push({ x: 4, y: 1, z: 5, material: 'sandstone', kind: 'solid' });

  // Layer y=1 (walkable y=2): West Viaduct Deck (1..2, 1..5) with vaulted arch underpass at (1, 1, 2..3)
  addBoxBlocks(
    blocks,
    1,
    2,
    1,
    1,
    5,
    'sandstone',
    (x, z) => x === 1 && (z === 2 || z === 3),
  );
  blocks.push({ x: 1, y: 1, z: 2, material: 'sandstone', kind: 'archZ' });
  blocks.push({ x: 1, y: 1, z: 3, material: 'sandstone', kind: 'archZ' });

  // East Grand 5-Tile Vaulted Aqueduct Colonnade along x=6, z=1..5 (Sir Bram's torch flares inside!)
  for (let z = 1; z <= 5; z++) {
    blocks.push({ x: 6, y: 1, z, material: 'sandstone', kind: 'archZ' });
  }
  // East Retaining Wall along x=7, z=1..5 (excluding Azure Lift shaft at x=7, z=2)
  blocks.push({ x: 7, y: 1, z: 1, material: 'stone', kind: 'solid' });
  blocks.push({ x: 7, y: 1, z: 3, material: 'stone', kind: 'solid' });
  blocks.push({ x: 7, y: 1, z: 4, material: 'stone', kind: 'solid' });
  blocks.push({ x: 7, y: 1, z: 5, material: 'stone', kind: 'solid' });

  // Layer y=2 (walkable y=3): Aqueduct Summit Crown Sanctuary at (6, 2, 1) and (7, 2, 1)
  blocks.push({ x: 6, y: 2, z: 1, material: 'stone', kind: 'solid' });
  blocks.push({ x: 7, y: 2, z: 1, material: 'stone', kind: 'solid' });

  return {
    id: 'sunken-aqueduct',
    index: 4,
    name: 'Sunken Aqueduct',
    subtitle: 'Ride the sluice block across the lake, explore the dark vaulted colonnade, and ascend the viaduct crown tower.',
    goalSummary: 'Master the rotating viaduct & sluice to reclaim the Aqueduct Crown',
    bonusObjective: { id: 'aq_bonus', label: 'Clear without being bumped by a Sentinel', kind: 'noBumps' },
    themeLabel: 'Highland Lake Viaduct',
    spawn: { x: 1, y: 1, z: 6, facingY: Math.PI },
    relic: { x: 6, y: 3, z: 1 },
    cameraCenter: [3.5, 1.6, 3.5],
    defaultOrbitYaw: Math.PI * 0.2,
    defaultOrbitPitch: 0.55,
    defaultDistance: 15.8,
    atmosphere: {
      skyTop: '#246c9e',
      skyHorizon: '#d4ebf2',
      fogColor: '#c0dfe8',
      sunColor: 0xfff3d9,
      sunIntensity: 2.25,
      sunPosition: [14, 20, 10],
      hemiSky: 0x99dcff,
      hemiGround: 0x465e54,
      hemiIntensity: 1.04,
      rimColor: 0xffe299,
      rimIntensity: 0.76,
      biome: 'aqueduct',
    },
    blocks,
    ladders: [
      { id: 'aq_ladder_west', x: 1, z: 5, yBottom: 1, yTop: 2, facing: 'S' },
      { id: 'aq_ladder_east', x: 7, z: 5, yBottom: 1, yTop: 2, facing: 'S' },
    ],
    lifts: [
      {
        id: 'aq_lift_tower',
        tiles: [{ x: 7, z: 2 }],
        lowY: 2,
        highY: 3,
        initialRaised: true,
        color: 'azure',
        clickable: true,
        linkedSwitchId: 'aq_switch_tower',
      },
    ],
    sliders: [
      {
        id: 'aq_slider_sluice',
        startX: 3,
        startZ: 6,
        endX: 5,
        endZ: 6,
        topY: 1,
        initialAtEnd: false,
        color: 'amber',
        clickable: true,
      },
    ],
    turnstiles: [
      {
        id: 'aq_turnstile_viaduct',
        pivotX: 4,
        pivotZ: 3,
        topY: 2,
        armOffsets: [
          { dx: 0, dz: 0 },
          { dx: -1, dz: 0 },
          { dx: 1, dz: 0 },
        ],
        initialRotationIndex: 0,
        color: 'amber',
        clickable: true,
      },
    ],
    switches: [
      {
        id: 'aq_switch_tower',
        x: 6,
        y: 2,
        z: 5,
        color: 'azure',
        style: 'plate',
        conduitPath: [
          { x: 6, y: 2, z: 5 },
          { x: 7, y: 2, z: 5 },
          { x: 7, y: 2, z: 4 },
          { x: 7, y: 2, z: 3 },
          { x: 7, y: 2, z: 2 },
        ],
      },
    ],
    chests: [
      {
        id: 'aq_chest_pier',
        x: 4,
        y: 2,
        z: 1,
        rotationY: 0,
        reward: 'gem',
        gemId: 'aq_gem_1',
      },
    ],
    sprouts: [
      { id: 'aq_sprout_rune', x: 4, y: 2, z: 5, reward: 'runestone' },
      { id: 'aq_sprout_gem', x: 1, y: 1, z: 0, reward: 'gem', gemId: 'aq_gem_3' },
      { id: 'aq_sprout_coins', x: 2, y: 2, z: 1, reward: 'coins' },
    ],
    gems: [
      { id: 'aq_gem_1', x: 4, y: 2, z: 1, hiddenInChestId: 'aq_chest_pier', hint: 'Rotate the central viaduct bridge North-South to open the North Pier chest' },
      { id: 'aq_gem_2', x: 6, y: 1, z: 0, hint: 'Ride the amber sluice block east and march north through the long stone colonnade' },
      { id: 'aq_gem_3', x: 1, y: 1, z: 0, hiddenInSproutId: 'aq_sprout_gem', hint: 'Walk north along the West Quay beneath the stone arch to pluck the glowing sprout' },
    ],
    coins: [
      { id: 'aq_c1', x: 0, y: 1, z: 4 },
      { id: 'aq_c2', x: 0, y: 1, z: 2 },
      { id: 'aq_c3', x: 2, y: 2, z: 3 },
      { id: 'aq_c4', x: 6, y: 1, z: 3 },
      { id: 'aq_c5', x: 6, y: 1, z: 2 },
      { id: 'aq_c6', x: 7, y: 2, z: 3 },
      { id: 'aq_c7', x: 7, y: 3, z: 1 },
    ],
    patrols: [
      {
        id: 'aq_sentinel_arcade',
        waypoints: [
          { x: 6, y: 2, z: 2 },
          { x: 6, y: 2, z: 4 },
        ],
        speed: 1.35,
      },
    ],
    props: [
      { kind: 'portcullis', x: 6, y: 1, z: 5, colliderRadius: 0 },
      { kind: 'stainedGlass', x: 6, y: 3, z: 1, offsetZ: -0.4, colliderRadius: 0 },
      { kind: 'battlement', x: 7, y: 3, z: 1, offsetZ: -0.4, colliderRadius: 0 },
      { kind: 'fountain', x: 0, y: 1, z: 6, offsetX: -0.1, offsetZ: 0.1, scale: 0.9, colliderRadius: 0.3 },
      { kind: 'pine', x: 0, y: 1, z: 0, offsetX: -0.2, offsetZ: -0.2, scale: 0.94, colliderRadius: 0.25 },
      { kind: 'oak', x: 7, y: 1, z: 7, offsetX: 0.2, offsetZ: 0.2, scale: 0.95, colliderRadius: 0.26 },
      { kind: 'pine', x: 7, y: 1, z: 0, offsetX: 0.22, offsetZ: -0.22, scale: 0.92, colliderRadius: 0.25 },
      { kind: 'flowerbed', x: 0, y: 1, z: 3, offsetX: -0.22, colliderRadius: 0 },
      { kind: 'flowerbed', x: 2, y: 1, z: 7, offsetZ: 0.22, colliderRadius: 0 },
      { kind: 'lantern', x: 2, y: 2, z: 5, offsetX: 0.24, offsetZ: 0.24, colliderRadius: 0.16 },
      { kind: 'brazier', x: 7, y: 1, z: 6, offsetX: 0.25, offsetZ: 0.18, scale: 0.9, colliderRadius: 0.2 },
      { kind: 'banner', x: 6, y: 3, z: 1, offsetX: -0.32, offsetZ: 0.26, color: 0x204d8c, colliderRadius: 0.14 },
      { kind: 'crystal', x: 2, y: 1, z: 0, offsetX: 0.2, offsetZ: -0.2, color: 0x3ad8ff, colliderRadius: 0.2 },
    ],
    checkpoint: { id: 'aq_checkpoint', x: 6, y: 1, z: 6 },
    crackedWalls: [{ id: 'aq_cracked_east', x: 7, y: 2, z: 4, reward: 'coins' }],
    npcs: [
      {
        id: 'aq_npc_scribe',
        kind: 'scribe',
        name: 'Scribe Barnaby',
        x: 0,
        y: 1,
        z: 7,
        facingY: Math.PI * 0.75,
        lines: [
          'Ride the amber sluice block east to reach the checkpoint banner—and toss a Runestone to crack the east aqueduct bricks!',
        ],
      },
    ],
  };
}

/** Stage 6: Astral Spire — craggy twilight mountain peak overlooking a moonlit highland valley */
function buildStage6AstralSpire(): LevelDef {
  const blocks: StaticBlockDef[] = [];

  addBoxBlocks(blocks, 0, 7, 0, 0, 7, 'mossStone');

  addBoxBlocks(
    blocks,
    2,
    5,
    1,
    2,
    5,
    'darkSlate',
    (x, z) => (z === 4 && x >= 2 && x <= 4) || (x === 2 && z === 2),
  );
  blocks.push({ x: 2, y: 1, z: 4, material: 'darkSlate', kind: 'archX' });
  blocks.push({ x: 3, y: 1, z: 4, material: 'darkSlate', kind: 'archX' });
  blocks.push({ x: 4, y: 1, z: 4, material: 'darkSlate', kind: 'archX' });

  addBoxBlocks(blocks, 3, 4, 2, 2, 4, 'sandstone');

  blocks.push({ x: 6, y: 1, z: 1, material: 'darkSlate', kind: 'solid' });
  blocks.push({ x: 6, y: 2, z: 1, material: 'sandstone', kind: 'solid' });
  blocks.push({ x: 6, y: 1, z: 3, material: 'darkSlate', kind: 'solid' });

  blocks.push({ x: 3, y: 3, z: 4, material: 'stone', kind: 'solid' });
  blocks.push({ x: 4, y: 3, z: 4, material: 'stone', kind: 'solid' });

  return {
    id: 'astral-spire',
    index: 5,
    name: 'Astral Spire',
    subtitle: 'Let Sir Bram’s torch light the dark stone vault, bonk or slip past the Sentinel, and claim the Summit Crown.',
    goalSummary: 'Ascend the twilight spire to reclaim the Summit Crown',
    bonusObjective: { id: 's3_bonus', label: 'Clear without being bumped by a Sentinel', kind: 'noBumps' },
    themeLabel: 'Twilight Mountain Peak',
    spawn: { x: 1, y: 1, z: 6, facingY: Math.PI },
    relic: { x: 4, y: 4, z: 4 },
    cameraCenter: [3.5, 2.2, 3.5],
    defaultOrbitYaw: -Math.PI * 0.24,
    defaultOrbitPitch: 0.56,
    defaultDistance: 16.0,
    atmosphere: {
      skyTop: '#232652',
      skyHorizon: '#d98f66',
      fogColor: '#825d70',
      sunColor: 0xffb86c,
      sunIntensity: 1.85,
      sunPosition: [-14, 14, 12],
      hemiSky: 0x878cd6,
      hemiGround: 0x453540,
      hemiIntensity: 0.9,
      rimColor: 0xff9b54,
      rimIntensity: 0.92,
      isTwilight: true,
      biome: 'twilight',
    },
    blocks,
    ladders: [
      { id: 's3_ladder_t2', x: 3, z: 5, yBottom: 1, yTop: 2, facing: 'S' },
      { id: 's3_ladder_summit', x: 3, z: 4, yBottom: 3, yTop: 4, facing: 'N' },
    ],
    lifts: [
      {
        id: 's3_lift_azure',
        tiles: [{ x: 2, z: 2 }],
        lowY: 2,
        highY: 3,
        initialRaised: true,
        color: 'azure',
        clickable: true,
        linkedSwitchId: 's3_switch_azure',
      },
    ],
    sliders: [],
    turnstiles: [
      {
        id: 's3_sky_bridge',
        pivotX: 6,
        pivotZ: 3,
        topY: 3,
        armOffsets: [
          { dx: 0, dz: 0 },
          { dx: -1, dz: 0 },
          { dx: 1, dz: 0 },
        ],
        initialRotationIndex: 0,
        color: 'amber',
        clickable: true,
      },
    ],
    switches: [
      {
        id: 's3_switch_azure',
        x: 5,
        y: 2,
        z: 5,
        color: 'azure',
        style: 'plate',
        conduitPath: [
          { x: 5, y: 2, z: 5 },
          { x: 4, y: 2, z: 5 },
          { x: 3, y: 2, z: 5 },
          { x: 2, y: 2, z: 5 },
          { x: 2, y: 2, z: 4 },
          { x: 2, y: 2, z: 3 },
          { x: 2, y: 2, z: 2 },
        ],
      },
    ],
    chests: [
      {
        id: 's3_chest_vault',
        x: 4,
        y: 1,
        z: 4,
        rotationY: -Math.PI / 2,
        reward: 'gem',
        gemId: 's3_gem_1',
      },
    ],
    sprouts: [
      { id: 's3_sprout_gem', x: 1, y: 1, z: 0, reward: 'gem', gemId: 's3_gem_2' },
      { id: 's3_sprout_rune', x: 1, y: 1, z: 2, reward: 'runestone' },
      { id: 's3_sprout_coins', x: 5, y: 2, z: 2, reward: 'coins' },
    ],
    gems: [
      { id: 's3_gem_1', x: 4, y: 1, z: 4, hiddenInChestId: 's3_chest_vault', hint: 'Open the hidden chest inside the West dark stone vault' },
      { id: 's3_gem_2', x: 1, y: 1, z: 0, hiddenInSproutId: 's3_sprout_gem', hint: 'Pluck a Runestone to bonk the North Sentinel, then pluck the North sprout' },
      { id: 's3_gem_3', x: 6, y: 3, z: 1, hint: 'Spin the amber sky bridge to reach the crystal pillar' },
    ],
    coins: [
      { id: 's3_c1', x: 1, y: 1, z: 4 },
      { id: 's3_c2', x: 2, y: 2, z: 4 },
      { id: 's3_c3', x: 2, y: 2, z: 3 },
      { id: 's3_c4', x: 4, y: 3, z: 2 },
      { id: 's3_c5', x: 4, y: 3, z: 3 },
      { id: 's3_c6', x: 3, y: 4, z: 4 },
      { id: 's3_c7', x: 4, y: 1, z: 0 },
    ],
    patrols: [
      {
        id: 's3_sentinel_north',
        waypoints: [
          { x: 2, y: 1, z: 0 },
          { x: 6, y: 1, z: 0 },
        ],
        speed: 1.45,
      },
    ],
    props: [
      { kind: 'stainedGlass', x: 4, y: 4, z: 4, offsetZ: 0.42, colliderRadius: 0 },
      { kind: 'spellbookStand', x: 3, y: 3, z: 2, offsetX: -0.24, offsetZ: -0.24, rotationY: 0.5, colliderRadius: 0.2 },
      { kind: 'battlement', x: 3, y: 4, z: 4, offsetZ: 0.42, color: 0x626b82, colliderRadius: 0 },
      { kind: 'brazier', x: 1, y: 1, z: 5, offsetX: -0.26, offsetZ: 0.24, scale: 0.9, colliderRadius: 0.22 },
      { kind: 'brazier', x: 5, y: 1, z: 6, offsetX: 0.26, offsetZ: 0.22, scale: 0.9, colliderRadius: 0.22 },
      { kind: 'lantern', x: 3, y: 3, z: 2, offsetX: 0.28, offsetZ: -0.28, rotationY: 0.4, colliderRadius: 0.16 },
      { kind: 'crystal', x: 0, y: 1, z: 2, offsetX: -0.2, offsetZ: 0, color: 0x8575ff, colliderRadius: 0.22 },
      { kind: 'crystal', x: 7, y: 1, z: 5, offsetX: 0.2, offsetZ: 0, color: 0x58e2ff, colliderRadius: 0.22 },
      { kind: 'obelisk', x: 7, y: 1, z: 1, offsetX: 0.2, offsetZ: -0.2, color: 0xffa642, scale: 0.9, colliderRadius: 0.22 },
      { kind: 'banner', x: 3, y: 4, z: 4, offsetX: -0.3, offsetZ: -0.28, rotationY: -Math.PI / 4, color: 0xe69f2e, colliderRadius: 0.14 },
      { kind: 'pine', x: 0, y: 1, z: 7, offsetX: -0.2, offsetZ: 0.2, scale: 0.88, color: 0x265954, colliderRadius: 0.25 },
      { kind: 'pine', x: 7, y: 1, z: 0, offsetX: 0.2, offsetZ: -0.2, scale: 0.88, color: 0x265954, colliderRadius: 0.25 },
      { kind: 'mushroom', x: 0, y: 1, z: 5, offsetX: -0.26, offsetZ: 0, color: 0x9b6dff, colliderRadius: 0 },
    ],
    checkpoint: { id: 's6_checkpoint', x: 5, y: 2, z: 3 },
    crackedWalls: [{ id: 's6_cracked_west', x: 0, y: 1, z: 3, reward: 'coins' }],
    warpDoors: [
      { id: 's6_door_north', pairId: 's6_door_mid', x: 4, y: 1, z: 2, facing: 'N', color: 'azure' },
      { id: 's6_door_mid', pairId: 's6_door_north', x: 4, y: 2, z: 3, facing: 'E', color: 'azure' },
    ],
    npcs: [
      {
        id: 's6_npc_owl',
        kind: 'owl',
        name: 'Archivist Hoot',
        x: 2,
        y: 1,
        z: 6,
        facingY: -Math.PI / 2,
        lines: [
          'Hoo-hoo! Smash the cracked masonry on the west flank, or sneak behind the spire to find the secret azure door!',
        ],
      },
    ],
  };
}

export const LEVELS: LevelDef[] = [
  buildStage1Tutorial(),
  buildStage2EmeraldTerraces(),
  buildStage3RunestoneKeep(),
  buildStage4ElderwoodMill(),
  buildStage5SunkenAqueduct(),
  buildStage6AstralSpire(),
];
