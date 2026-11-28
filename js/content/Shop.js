import {
  TUNING,
  fieldRocks,
  spawnDelay,
  tapDamage as tapDamageAt,
  tapInterval as tapIntervalAt,
  probeDamage as probeDamageAt,
  probeHull as probeHullAt,
  probeSpeed as probeSpeedAt,
  probeSlots,
  haulerSpeed as haulerSpeedAt,
  fieldSize,
  manualLaunchDelay as manualLaunchDelayAt
} from '../sim/Tuning.js';

function u(def) {
  return {
    maxLevel: 25,
    scale: 1.28,
    permanent: false,
    group: 'General',
    requires: null,
    hidden: false,
    ...def
  };
}

export const BASE_SHARDS = 2;

export function richnessMult(level) {
  return 1 + Math.max(0, level) * 0.5;
}

export function shardsOnBreak(richnessLevel, yieldCount = BASE_SHARDS) {
  return Math.max(1, Math.round(yieldCount * richnessMult(richnessLevel)));
}

export const TAB_META = [
  { id: 'tap', label: 'Laser' },
  { id: 'fleet', label: 'Drills' },
  { id: 'haul', label: 'Haul' },
  { id: 'scan', label: 'Survey' },
  { id: 'sector', label: 'Claim' }
];

export const GROUP_BLURBS = {
  'Laser Kit': 'Tap a rock. Shards fall when it breaks. Early Shards can knock some loose while you are still shooting.',
  'Lucky Shots': 'Bonus laser tricks: lucky hits, splash, and combos.',
  'Big Laser': 'Late laser toys. Locked until the basic laser is upgraded.',
  Drills: 'Drills bounce off walls for free. Hitting a rock wears them down.',
  Logistics: 'Launch drills for you, and wait less between buys. You still pay the launch fee every time.',
  'Lucky Drills': 'Lucky hits for drills. Separate from the laser.',
  'Drill Extras': 'Homing, a splash ram, and extra launches.',
  Haulers: 'The gold ships that pick up shards and dump them at REFINERY.',
  'The Pad': 'How much they carry, how fast they dump, and how close they must get.',
  Payday: 'How many shards drop, and how much each shard is worth. Better Pay (Claim) is the pad rate — a different thing.',
  'The Field': 'How many rocks, how fast they show up, and how big the square is.',
  Shortcuts: 'Faster trips home, extra cargo, stronger magnet near the pad.',
  'Keep Forever': 'These stay when you warp to a new sector. Buy them before you leave.'
};

export const UPGRADE_DEFS = [
  u({
    id: 'laser_power',
    name: 'Laser Power',
    tab: 'tap',
    group: 'Laser Kit',
    baseCost: 8,
    scale: 1.24,
    maxLevel: 80,
    effect: (level) => tapDamageAt(level),
    describe: (level) => `Laser damage: ${tapDamageAt(level)}`
  }),
  u({
    id: 'faster_shots',
    name: 'Faster Shots',
    tab: 'tap',
    group: 'Laser Kit',
    baseCost: 14,
    scale: 1.3,
    maxLevel: 30,
    effect: (level) => tapIntervalAt(level),
    describe: (level) => `Wait between shots: ${tapIntervalAt(level).toFixed(2)} s`
  }),
  u({
    id: 'easier_aim',
    name: 'Easier Aim',
    tab: 'tap',
    group: 'Laser Kit',
    baseCost: 18,
    scale: 1.32,
    maxLevel: 18,
    effect: (level) => 36 + level * 9,
    describe: (level) => `You can miss by more (reach ${36 + level * 9})`
  }),
  u({
    id: 'wind_up',
    name: 'Wind-Up',
    tab: 'tap',
    group: 'Laser Kit',
    requires: { id: 'faster_shots', level: 1 },
    baseCost: 26,
    scale: 1.3,
    maxLevel: 16,
    effect: (level) => (level <= 0 ? 0 : level * 0.09),
    describe: (level) =>
      level <= 0
        ? 'Wait after the meter fills — the next shot hits harder'
        : `Hold the ready meter: +${(level * 9).toFixed(0)}%/s · cap +${Math.round(
            Math.min(1.45, 0.22 + level * 0.08) * 100
          )}%`
  }),
  u({
    id: 'early_shards',
    name: 'Early Shards',
    tab: 'tap',
    group: 'Laser Kit',
    requires: { id: 'laser_power', level: 1 },
    baseCost: 20,
    scale: 1.33,
    maxLevel: 22,
    effect: (level) => (level <= 0 ? 0 : Math.min(0.64, 0.11 + (level - 1) * 0.025)),
    describe: (level) =>
      level <= 0
        ? 'Off — shards only drop when a rock breaks'
        : `${(Math.min(0.64, 0.11 + (level - 1) * 0.025) * 100).toFixed(0)}% chance while shooting · ${
            1 + Math.floor((level - 1) / 6)
          } shard${1 + Math.floor((level - 1) / 6) === 1 ? '' : 's'} · each worth ×${(
            0.4 +
            (level - 1) * 0.12
          ).toFixed(2)}`
  }),
  u({
    id: 'lucky_hits',
    name: 'Lucky Hits',
    tab: 'tap',
    group: 'Lucky Shots',
    baseCost: 40,
    scale: 1.36,
    maxLevel: 20,
    effect: (level) => Math.min(0.58, level * 0.028),
    describe: (level) => `Lucky hit chance: ${(Math.min(0.58, level * 0.028) * 100).toFixed(1)}%`
  }),
  u({
    id: 'harder_lucky_laser',
    name: 'Harder Lucky Lasers',
    tab: 'tap',
    group: 'Lucky Shots',
    requires: { id: 'lucky_hits', level: 2 },
    baseCost: 95,
    scale: 1.38,
    maxLevel: 16,
    effect: (level) => 2.6 + level * 0.16,
    describe: (level) => `Lucky laser hits deal ${Math.round((2.6 + level * 0.16) * 100)}%`
  }),
  u({
    id: 'shockwave',
    name: 'Shockwave',
    tab: 'tap',
    group: 'Lucky Shots',
    baseCost: 55,
    scale: 1.38,
    maxLevel: 15,
    effect: (level) => Math.min(0.72, level * 0.046),
    describe: (level) => `Nearby rocks take ${(Math.min(0.72, level * 0.046) * 100).toFixed(0)}% extra`
  }),
  u({
    id: 'combo_bonus',
    name: 'Combo Bonus',
    tab: 'tap',
    group: 'Lucky Shots',
    baseCost: 70,
    scale: 1.4,
    maxLevel: 12,
    effect: (level) => 0.07 + level * 0.042,
    describe: (level) => `Each tap in a row: +${((0.07 + level * 0.042) * 100).toFixed(0)}%`
  }),
  u({
    id: 'combo_window',
    name: 'Combo Window',
    tab: 'tap',
    group: 'Lucky Shots',
    requires: { id: 'combo_bonus', level: 1 },
    baseCost: 85,
    scale: 1.36,
    maxLevel: 12,
    effect: (level) => 1.4 + level * 0.22,
    describe: (level) => `Keep a combo for ${(1.4 + level * 0.22).toFixed(1)} s`
  }),
  u({
    id: 'tough_rock_laser',
    name: 'Tough-Rock Laser',
    tab: 'tap',
    group: 'Big Laser',
    requires: { id: 'laser_power', level: 4 },
    baseCost: 95,
    scale: 1.37,
    maxLevel: 16,
    effect: (level) => 1 + level * 0.07,
    describe: (level) => `Extra vs big rocks: ×${(1 + level * 0.07).toFixed(2)}`
  }),
  u({
    id: 'extra_shard',
    name: 'Extra Shard',
    tab: 'tap',
    group: 'Big Laser',
    requires: { id: 'early_shards', level: 3 },
    baseCost: 110,
    scale: 1.39,
    maxLevel: 14,
    effect: (level) => Math.min(0.7, level * 0.048),
    describe: (level) =>
      level <= 0
        ? 'Sometimes drops one more shard when Early Shards already popped one'
        : `${(Math.min(0.7, level * 0.048) * 100).toFixed(0)}% chance of a bonus shard`
  }),
  u({
    id: 'charged_shot',
    name: 'Charged Shot',
    tab: 'tap',
    group: 'Big Laser',
    requires: { id: 'faster_shots', level: 4 },
    baseCost: 130,
    scale: 1.41,
    maxLevel: 12,
    effect: (level) => (level <= 0 ? 0 : Math.max(4, 11 - level)),
    describe: (level) =>
      level <= 0 ? 'Every so often, a huge blast' : `Huge blast every ${Math.max(4, 11 - level)} shots (×3.1)`
  }),
  u({
    id: 'overcharge_power',
    name: 'Overcharge Power',
    tab: 'tap',
    group: 'Big Laser',
    requires: { id: 'charged_shot', level: 1 },
    baseCost: 210,
    scale: 1.42,
    maxLevel: 10,
    effect: (level) => 3.1 + level * 0.28,
    describe: (level) => `Charged blasts deal ×${(3.1 + level * 0.28).toFixed(2)}`
  }),
  u({
    id: 'wider_shockwave',
    name: 'Wider Shockwave',
    tab: 'tap',
    group: 'Big Laser',
    requires: { id: 'shockwave', level: 2 },
    baseCost: 150,
    scale: 1.4,
    maxLevel: 10,
    effect: (level) => 58 + level * 10,
    describe: (level) => `Shockwave reach: ${58 + level * 10}`
  }),
  u({
    id: 'two_rocks',
    name: 'Two Rocks',
    tab: 'tap',
    group: 'Big Laser',
    requires: { id: 'easier_aim', level: 5 },
    baseCost: 180,
    scale: 1.44,
    maxLevel: 8,
    effect: (level) => Math.min(0.85, level * 0.1),
    describe: (level) => `Second rock takes ${(Math.min(0.85, level * 0.1) * 100).toFixed(0)}%`
  }),

  u({
    id: 'drone_license',
    name: 'Drone License',
    tab: 'fleet',
    group: 'Drills',
    baseCost: 22,
    scale: 1.88,
    maxLevel: TUNING.probeCap,
    effect: (level) => probeSlots(level),
    describe: (level) => `Drills you can fly at once: ${probeSlots(level)}`
  }),
  u({
    id: 'harder_hits',
    name: 'Harder Hits',
    tab: 'fleet',
    group: 'Drills',
    baseCost: 18,
    scale: 1.23,
    maxLevel: 80,
    effect: (level) => probeDamageAt(level),
    describe: (level) => `Drill damage: ${probeDamageAt(level)}`
  }),
  u({
    id: 'tougher_drill',
    name: 'Tougher Drill',
    tab: 'fleet',
    group: 'Drills',
    baseCost: 20,
    scale: 1.27,
    maxLevel: 40,
    effect: (level) => probeHullAt(level),
    describe: (level) => `Health: ${probeHullAt(level)}`
  }),
  u({
    id: 'faster_drills',
    name: 'Faster Drills',
    tab: 'fleet',
    group: 'Drills',
    baseCost: 24,
    scale: 1.2,
    maxLevel: 32,
    effect: (level) => probeSpeedAt(level),
    describe: (level) => `Speed: ${probeSpeedAt(level)}`
  }),
  u({
    id: 'cheaper_launches',
    name: 'Cheaper Launches',
    tab: 'fleet',
    group: 'Drills',
    baseCost: 40,
    scale: 1.38,
    maxLevel: 18,
    effect: (level) => Math.min(0.72, level * 0.04),
    describe: (level) => `Launch fee −${(Math.min(0.72, level * 0.04) * 100).toFixed(0)}%`
  }),
  u({
    id: 'softer_wear',
    name: 'Softer Wear',
    tab: 'fleet',
    group: 'Drills',
    baseCost: 32,
    scale: 1.33,
    maxLevel: 16,
    effect: (level) => Math.max(0.28, 1 - level * 0.045),
    describe: (level) =>
      level <= 0
        ? "Take the rock's full punch"
        : `Take ${(Math.max(0.28, 1 - level * 0.045) * 100).toFixed(0)}% of the rock's punch`
  }),
  u({
    id: 'bouncy_armor',
    name: 'Bouncy Armor',
    tab: 'fleet',
    group: 'Drills',
    baseCost: 28,
    scale: 1.31,
    maxLevel: 14,
    effect: (level) => Math.min(0.995, 0.92 + level * 0.0055),
    describe: (level) => `After a wall, keep ${(Math.min(0.995, 0.92 + level * 0.0055) * 100).toFixed(1)}% speed`
  }),
  u({
    id: 'lucky_drill_hits',
    name: 'Lucky Drill Hits',
    tab: 'fleet',
    group: 'Lucky Drills',
    requires: { id: 'harder_hits', level: 3 },
    baseCost: 210,
    scale: 1.36,
    maxLevel: 20,
    effect: (level) => (level <= 0 ? 0 : Math.min(0.48, 0.07 + (level - 1) * 0.021)),
    describe: (level) =>
      level <= 0
        ? 'Off — drills have no lucky hits (laser lucky hits stay separate)'
        : `Lucky drill chance: ${(Math.min(0.48, 0.07 + (level - 1) * 0.021) * 100).toFixed(0)}%`
  }),
  u({
    id: 'harder_lucky_hits',
    name: 'Harder Lucky Hits',
    tab: 'fleet',
    group: 'Lucky Drills',
    requires: { id: 'lucky_drill_hits', level: 2 },
    baseCost: 280,
    scale: 1.4,
    maxLevel: 16,
    effect: (level) => 1.85 + level * 0.15,
    describe: (level) => `Lucky drill hits deal ${Math.round((1.85 + level * 0.15) * 100)}%`
  }),
  u({
    id: 'rebound',
    name: 'Rebound',
    tab: 'fleet',
    group: 'Lucky Drills',
    requires: { id: 'bouncy_armor', level: 1 },
    baseCost: 165,
    scale: 1.34,
    maxLevel: 14,
    effect: (level) => (level <= 0 ? 0 : Math.min(0.92, 0.18 + (level - 1) * 0.056)),
    describe: (level) =>
      level <= 0
        ? 'After a wall bounce, the next rock hit hits harder'
        : `After a wall: +${(Math.min(0.92, 0.18 + (level - 1) * 0.056) * 100).toFixed(0)}% damage for 0.5s`
  }),
  u({
    id: 'auto_launch',
    name: 'Auto Launch',
    tab: 'fleet',
    group: 'Logistics',
    requires: { id: 'drone_license', level: 3 },
    baseCost: 980,
    scale: 1.58,
    maxLevel: 16,
    effect: (level) => (level <= 0 ? 0 : Math.max(0.4, 11 - (level - 1) * 0.65)),
    describe: (level) =>
      level <= 0
        ? 'Locked until Drone License 3 — still pays each launch'
        : `Launches a drill every ${Math.max(0.4, 11 - (level - 1) * 0.65).toFixed(2)} s (still pays)`
  }),
  u({
    id: 'quicker_buy',
    name: 'Quicker Buy',
    tab: 'fleet',
    group: 'Logistics',
    requires: { id: 'drone_license', level: 2 },
    baseCost: TUNING.manualLaunchBaseCost,
    scale: TUNING.manualLaunchScale,
    maxLevel: TUNING.manualLaunchMaxLevel,
    effect: (level) => manualLaunchDelayAt(level),
    describe: (level) => `Wait after you buy a drill: ${manualLaunchDelayAt(level).toFixed(2)} s`
  }),
  u({
    id: 'two_at_once',
    name: 'Two At Once',
    tab: 'fleet',
    group: 'Drill Extras',
    requires: { id: 'cheaper_launches', level: 5 },
    baseCost: 4200,
    scale: 1.72,
    maxLevel: 8,
    effect: (level) => Math.min(0.5, level * 0.06),
    describe: (level) =>
      `${(Math.min(0.5, level * 0.06) * 100).toFixed(0)}% chance of a second drill (half the next fee)`
  }),
  u({
    id: 'scrap_refund',
    name: 'Scrap Refund',
    tab: 'fleet',
    group: 'Drill Extras',
    requires: { id: 'tougher_drill', level: 3 },
    baseCost: 160,
    scale: 1.35,
    maxLevel: 14,
    effect: (level) => Math.min(0.55, level * 0.04),
    describe: (level) =>
      `When a drill dies, get back ${(Math.min(0.55, level * 0.04) * 100).toFixed(0)}% of that fleet slot's fee`
  }),
  u({
    id: 'self_repair',
    name: 'Self-Repair',
    tab: 'fleet',
    group: 'Drill Extras',
    requires: { id: 'tougher_drill', level: 5 },
    baseCost: 260,
    scale: 1.4,
    maxLevel: 12,
    effect: (level) => level * 1.8,
    describe: (level) => `Heals ${(level * 1.8).toFixed(1)} health per second`
  }),
  u({
    id: 'homing',
    name: 'Homing',
    tab: 'fleet',
    group: 'Drill Extras',
    requires: { id: 'faster_drills', level: 4 },
    baseCost: 240,
    scale: 1.38,
    maxLevel: 12,
    effect: (level) => Math.min(0.55, level * 0.045),
    describe: (level) => `Steers toward rocks: ${(Math.min(0.55, level * 0.045) * 100).toFixed(0)}%`
  }),
  u({
    id: 'jump_hit',
    name: 'Jump Hit',
    tab: 'fleet',
    group: 'Drill Extras',
    requires: { id: 'harder_hits', level: 6 },
    baseCost: 300,
    scale: 1.42,
    maxLevel: 10,
    effect: (level) => Math.min(0.6, level * 0.055),
    describe: (level) => `A nearby rock takes ${(Math.min(0.6, level * 0.055) * 100).toFixed(0)}% extra`
  }),
  u({
    id: 'heavy_nose',
    name: 'Heavy Nose',
    tab: 'fleet',
    group: 'Drill Extras',
    requires: { id: 'bouncy_armor', level: 2 },
    baseCost: 190,
    scale: 1.34,
    maxLevel: 12,
    effect: (level) => 8 + level * 0.45,
    describe: (level) => `Bigger drill (easier rams): ${(8 + level * 0.45).toFixed(1)}`
  }),

  u({
    id: 'more_haulers',
    name: 'More Haulers',
    tab: 'haul',
    group: 'Haulers',
    baseCost: 70,
    scale: 1.52,
    maxLevel: 12,
    effect: (level) => 1 + level,
    describe: (level) => `Haulers you own: ${1 + level}`
  }),
  u({
    id: 'faster_haulers',
    name: 'Faster Haulers',
    tab: 'haul',
    group: 'Haulers',
    baseCost: 30,
    scale: 1.22,
    maxLevel: 30,
    effect: (level) => haulerSpeedAt(level),
    describe: (level) => `Speed: ${haulerSpeedAt(level)}`
  }),
  u({
    id: 'magnet_reach',
    name: 'Magnet Reach',
    tab: 'haul',
    group: 'Haulers',
    baseCost: 52,
    scale: 1.28,
    maxLevel: 20,
    effect: (level) => 38 + level * 13,
    describe: (level) => `Pick-up reach: ${38 + level * 13}`
  }),
  u({
    id: 'tighter_turns',
    name: 'Tighter Turns',
    tab: 'haul',
    group: 'Haulers',
    requires: { id: 'faster_haulers', level: 2 },
    baseCost: 85,
    scale: 1.3,
    maxLevel: 14,
    effect: (level) => 7 + level * 1.1,
    describe: (level) => `How fast they turn: ${(7 + level * 1.1).toFixed(1)}`
  }),
  u({
    id: 'bigger_load',
    name: 'Bigger Load',
    tab: 'haul',
    group: 'The Pad',
    baseCost: 34,
    scale: 1.34,
    maxLevel: 24,
    effect: (level) => 2 + level * 2,
    describe: (level) => `Carries ${2 + level * 2} shards`
  }),
  u({
    id: 'faster_dump',
    name: 'Faster Dump',
    tab: 'haul',
    group: 'The Pad',
    baseCost: 40,
    scale: 1.3,
    maxLevel: 18,
    effect: (level) => 5 + level * 5,
    describe: (level) => `Dumps ${5 + level * 5} shards/s at the pad`
  }),
  u({
    id: 'bigger_dump_zone',
    name: 'Bigger Dump Zone',
    tab: 'haul',
    group: 'The Pad',
    baseCost: 48,
    scale: 1.32,
    maxLevel: 12,
    effect: (level) => 28 + level * 8,
    describe: (level) => `Can dump this far from REFINERY: ${28 + level * 8}`
  }),
  u({
    id: 'grab_the_rich_ones',
    name: 'Grab The Rich Ones',
    tab: 'haul',
    group: 'The Pad',
    baseCost: 95,
    scale: 1.45,
    maxLevel: 8,
    effect: (level) => Math.min(1, level * 0.14),
    describe: (level) => `Prefer pricey shards: ${(Math.min(1, level * 0.14) * 100).toFixed(0)}%`
  }),
  u({
    id: 'squeeze_more_in',
    name: 'Squeeze More In',
    tab: 'haul',
    group: 'Shortcuts',
    requires: { id: 'bigger_load', level: 4 },
    baseCost: 160,
    scale: 1.4,
    maxLevel: 12,
    effect: (level) => level * 0.1,
    describe: (level) => `Extra space: +${Math.round(level * 10)}%`
  }),
  u({
    id: 'rush_home',
    name: 'Rush Home',
    tab: 'haul',
    group: 'Shortcuts',
    requires: { id: 'faster_haulers', level: 3 },
    baseCost: 120,
    scale: 1.34,
    maxLevel: 12,
    effect: (level) => 1 + level * 0.09,
    describe: (level) => `Faster when heading to dump: ×${(1 + level * 0.09).toFixed(2)}`
  }),
  u({
    id: 'magnet_at_the_pad',
    name: 'Magnet At The Pad',
    tab: 'haul',
    group: 'Shortcuts',
    requires: { id: 'magnet_reach', level: 3 },
    baseCost: 140,
    scale: 1.36,
    maxLevel: 10,
    effect: (level) => level * 0.16,
    describe: (level) => `Stronger magnet near REFINERY: +${Math.round(level * 16)}%`
  }),
  u({
    id: 'better_ore',
    name: 'Better Ore',
    tab: 'haul',
    group: 'Payday',
    baseCost: 48,
    scale: 1.38,
    maxLevel: 80,
    effect: (level) => 1 + level * 0.32,
    describe: (level) => `Ore on the field is worth ×${(1 + level * 0.32).toFixed(2)}`
  }),
  u({
    id: 'richness',
    name: 'Richness',
    tab: 'haul',
    group: 'Payday',
    baseCost: 68,
    scale: 1.36,
    maxLevel: 15,
    effect: (level) => richnessMult(level),
    describe: (level) => `${shardsOnBreak(level)} shards when a rock breaks`
  }),
  u({
    id: 'rarer_rocks',
    name: 'Rarer Rocks',
    tab: 'scan',
    group: 'The Field',
    baseCost: 85,
    scale: 1.42,
    maxLevel: 10,
    effect: (level) => Math.min(0.38, level * 0.038),
    describe: (level) =>
      level <= 0
        ? 'Normal mix of rocks'
        : `Fancy rocks +${(Math.min(0.38, level * 0.038) * 100).toFixed(0)}%`
  }),
  u({
    id: 'rock_scanner',
    name: 'Rock Scanner',
    tab: 'scan',
    group: 'The Field',
    baseCost: 55,
    scale: 1.55,
    maxLevel: 4,
    effect: (level) => level,
    describe: (level) =>
      level <= 0
        ? 'HP bars only after you chip a rock'
        : level === 1
          ? 'Always show rock HP'
          : level === 2
            ? 'HP + rock names'
            : level === 3
              ? 'HP, names, and shard value'
              : 'Full readout: HP, name, value, and bite'
  }),
  u({
    id: 'claim_elites',
    name: 'Claim Elites',
    tab: 'scan',
    group: 'The Field',
    requires: { id: 'more_rocks', level: 2 },
    baseCost: 260,
    scale: 1.44,
    maxLevel: 12,
    effect: (level) => 0.014 + level * 0.022,
    describe: (level) =>
      `Elite rocks: ${((0.014 + level * 0.022) * 100).toFixed(1)}% · fat HP, fat payout`
  }),
  u({
    id: 'fracture_plan',
    name: 'Fracture Plan',
    tab: 'haul',
    group: 'Payday',
    hidden: true,
    requires: { id: 'richness', level: 2 },
    baseCost: 170,
    scale: 1.38,
    maxLevel: 10,
    effect: (level) => 1 + level * 0.12,
    describe: (level) => `Extra shards: ×${(1 + level * 0.12).toFixed(2)}`
  }),
  u({
    id: 'more_rocks',
    name: 'More Rocks',
    tab: 'scan',
    group: 'The Field',
    baseCost: TUNING.densityBaseCost,
    scale: TUNING.densityScale,
    maxLevel: TUNING.fieldCap - TUNING.startRocks,
    effect: (level) => fieldRocks(level),
    describe: (level) => `Rocks on the field: ${fieldRocks(level)} / ${TUNING.fieldCap}`
  }),
  u({
    id: 'rocks_sooner',
    name: 'Rocks Sooner',
    tab: 'scan',
    group: 'The Field',
    baseCost: TUNING.spawnBaseCost,
    scale: TUNING.spawnScale,
    maxLevel: TUNING.spawnMaxLevel,
    effect: (level) => spawnDelay(level),
    describe: (level) => `New rock every ${spawnDelay(level).toFixed(2)} s`
  }),
  u({
    id: 'bigger_field',
    name: 'Bigger Field',
    tab: 'scan',
    group: 'The Field',
    baseCost: TUNING.surveyBaseCost,
    scale: TUNING.surveyScale,
    maxLevel: TUNING.surveyMaxLevel,
    effect: (level) => fieldSize(level),
    describe: (level) => `Field size: ${fieldSize(level)}×${fieldSize(level)}`
  }),
  u({
    id: 'faster_drift',
    name: 'Faster Drift',
    tab: 'scan',
    group: 'The Field',
    requires: { id: 'more_rocks', level: 3 },
    baseCost: 150,
    scale: 1.4,
    maxLevel: 8,
    effect: (level) => level * 12,
    describe: (level) =>
      level <= 0 ? 'Rocks drift at their normal speed' : `Rocks drift faster: +${level * 12}`
  }),

  u({
    id: 'keep_cash_on_warp',
    name: 'Keep Cash On Warp',
    tab: 'sector',
    group: 'Keep Forever',
    permanent: true,
    baseCost: 1200,
    scale: 1.55,
    maxLevel: 10,
    effect: (level) => Math.min(0.55, level * 0.055),
    describe: (level) => `Keep ${(Math.min(0.55, level * 0.055) * 100).toFixed(0)}% of your cash when you warp`
  }),
  u({
    id: 'forever_laser',
    name: 'Forever Laser',
    tab: 'sector',
    group: 'Keep Forever',
    permanent: true,
    baseCost: 1500,
    scale: 1.48,
    maxLevel: 15,
    effect: (level) => level * 2,
    describe: (level) => `Laser damage that survives warps: +${level * 2}`
  }),
  u({
    id: 'forever_cargo',
    name: 'Forever Cargo',
    tab: 'sector',
    group: 'Keep Forever',
    permanent: true,
    baseCost: 1800,
    scale: 1.5,
    maxLevel: 8,
    effect: (level) => level,
    describe: (level) => `Extra cargo that survives warps: +${level}`
  }),
  u({
    id: 'night_shift',
    name: 'Night Shift',
    tab: 'sector',
    group: 'Keep Forever',
    permanent: true,
    baseCost: 2000,
    scale: 1.52,
    maxLevel: 12,
    effect: (level) => (level <= 0 ? 0.1 : 0.28 + level * 0.055),
    describe: (level) =>
      `Earn this much while the game is closed: ${((level <= 0 ? 0.1 : 0.28 + level * 0.055) * 100).toFixed(0)}%`
  }),
  u({
    id: 'warp_bonus_cash',
    name: 'Warp Bonus Cash',
    tab: 'sector',
    group: 'Keep Forever',
    permanent: true,
    baseCost: 2200,
    scale: 1.6,
    maxLevel: 8,
    effect: (level) => Math.floor(20 * Math.pow(2.1, level)),
    describe: (level) =>
      level <= 0
        ? 'No extra cash when you warp'
        : `Cash gift on warp: $${Math.floor(20 * Math.pow(2.1, level)).toLocaleString('en-US')}`
  }),
  u({
    id: 'forever_drill_health',
    name: 'Forever Drill Health',
    tab: 'sector',
    group: 'Keep Forever',
    permanent: true,
    baseCost: 2400,
    scale: 1.5,
    maxLevel: 12,
    effect: (level) => level * 8,
    describe: (level) => `Drill health that survives warps: +${level * 8}`
  }),
  u({
    id: 'forever_drill_speed',
    name: 'Forever Drill Speed',
    tab: 'sector',
    group: 'Keep Forever',
    permanent: true,
    baseCost: 2600,
    scale: 1.5,
    maxLevel: 12,
    effect: (level) => level * 6,
    describe: (level) => `Drill speed that survives warps: +${level * 6}`
  }),
  u({
    id: 'forever_lucky_drills',
    name: 'Forever Lucky Drills',
    tab: 'sector',
    group: 'Keep Forever',
    permanent: true,
    baseCost: 2600,
    scale: 1.52,
    maxLevel: 12,
    effect: (level) => level * 0.012,
    describe: (level) => `Lucky drill chance that survives warps: +${(level * 1.2).toFixed(1)}%`
  }),
  u({
    id: 'forever_magnet',
    name: 'Forever Magnet',
    tab: 'sector',
    group: 'Keep Forever',
    permanent: true,
    baseCost: 2500,
    scale: 1.48,
    maxLevel: 10,
    effect: (level) => level * 5,
    describe: (level) => `Magnet reach that survives warps: +${level * 5}`
  }),
  u({
    id: 'better_pay',
    name: 'Better Pay',
    tab: 'sector',
    group: 'Keep Forever',
    permanent: true,
    baseCost: 2800,
    scale: 1.54,
    maxLevel: 12,
    effect: (level) => 1 + level * 0.08,
    describe: (level) => `REFINERY pays ×${(1 + level * 0.08).toFixed(2)} per ore`
  }),
  u({
    id: 'cheaper_next_sector',
    name: 'Cheaper Next Sector',
    tab: 'sector',
    group: 'Keep Forever',
    permanent: true,
    baseCost: 3000,
    scale: 1.56,
    maxLevel: 8,
    effect: (level) => Math.min(0.4, level * 0.05),
    describe: (level) => `Need ${(Math.min(0.4, level * 0.05) * 100).toFixed(0)}% less ore to unlock the next sector`
  })
];

const UPGRADE_HELP = {
  laser_power: 'How hard each laser shot hits. Higher damage breaks rocks in fewer taps.',
  faster_shots: 'How long you wait after a shot before you can fire again. Lower is faster.',
  easier_aim: 'How close your tap needs to be to a rock. Bigger number means you can miss by more.',
  wind_up: 'After the shot meter fills, waiting a beat winds up bonus damage on the next laser. Rewards the slow early rate of fire.',
  harder_lucky_laser: 'How hard a lucky laser hit is, once Lucky Hits is on. Separate from lucky drill hits.',
  combo_window: 'How long you can wait between taps before a combo resets.',
  overcharge_power: 'How hard the huge Charged Shot blast is.',
  rock_scanner: 'Readouts over rocks: HP, then names, then shard value, then how hard they bite drills.',
  claim_elites: 'Chance for a marked elite rock. Elites have more HP and drop richer shards. Haul them.',
  early_shards: 'Shards can fall off while you are still shooting, not only when the rock breaks. Those shards are worth a bit less.',
  lucky_hits: 'Chance for a laser hit to be a lucky hit and deal extra damage. Separate from lucky drill hits.',
  shockwave: 'Part of the laser damage also hits rocks next to the one you tapped.',
  combo_bonus: 'Each tap in a row makes the laser hit a little harder. Miss, and the streak resets.',
  tough_rock_laser: 'Extra laser damage against the really tough rocks.',
  extra_shard: 'When Early Shards already knocks a shard loose, this can drop one more.',
  charged_shot: 'Every so many laser shots, one of them is a huge blast.',
  wider_shockwave: 'How far the shockwave reaches after you have Shockwave.',
  two_rocks: 'A second nearby rock takes part of the shot. Needs Easier Aim first.',
  drone_license: 'Each level is a license to fly one more drill at the same time.',
  harder_hits: 'How hard a drill hits a rock. Does not change how hard the rock hits back.',
  tougher_drill: 'How much health a drill has. Each level is +5%. Rocks wear it down. Walls do not.',
  faster_drills: 'How fast drills fly.',
  cheaper_launches: 'Makes each drill launch cheaper.',
  softer_wear: 'How much of a rock\'s punch a drill takes. Lower lasts longer. Does not make your hits weaker.',
  bouncy_armor: 'How much speed a drill keeps after bouncing off a wall. Walls never cost health.',
  lucky_drill_hits: 'Chance for a drill hit to be a lucky hit. Laser lucky hits are a different upgrade.',
  harder_lucky_hits: 'How hard a lucky drill hit is, once Lucky Drill Hits is on.',
  rebound: 'After a wall bounce, the next rock hit deals bonus damage for a short moment.',
  auto_launch: 'Launches a drill on its own whenever a license is free. You still pay the launch fee every time.',
  quicker_buy: 'Shortens the wait after you buy a drill before you can buy another.',
  two_at_once: 'Chance to launch a second drill with the first, at half the next launch fee. Late and expensive.',
  scrap_refund: 'When a drill dies, you get this percent of that fleet slot\'s launch fee back — the cost of the drill you just lost, not a cheaper one.',
  self_repair: 'Flying drills slowly heal.',
  homing: 'Drills steer toward rocks.',
  jump_hit: 'After ramming a rock, a nearby rock also takes part of the hit. The drill does not teleport.',
  heavy_nose: 'A bigger drill is easier to ram into rocks.',
  more_haulers: 'How many gold haulers you own. They pick up shards and dump them at REFINERY by themselves.',
  faster_haulers: 'How fast haulers fly to shards and back to REFINERY.',
  magnet_reach: 'How far away a hauler can grab a shard.',
  tighter_turns: 'How quickly haulers turn. Helps them line up dumps and pickups.',
  bigger_load: 'How many shards one hauler can carry before it must dump at REFINERY.',
  faster_dump: 'How fast a hauler empties shards once it is on the REFINERY pad.',
  bigger_dump_zone: 'How close a hauler has to be to REFINERY before it can dump.',
  grab_the_rich_ones: 'Haulers prefer the shards that are worth more money.',
  squeeze_more_in: 'Extra cargo space on top of Bigger Load.',
  rush_home: 'Haulers fly faster when they are heading back to dump.',
  magnet_at_the_pad: 'Stronger magnet when a hauler is near REFINERY.',
  better_ore: 'The shards themselves are worth more on the field. Same dump rate — richer ore.',
  richness: 'Every rock starts at 2 shards. Richness adds more shards when the rock breaks.',
  rarer_rocks: 'New rocks are more likely to be the fancy kinds that pay more per shard. Not more shards — better shards.',
  fracture_plan: 'Hidden leftover from older saves. Extra shards stacked on Richness.',
  more_rocks: 'How many rocks can be on the field at once.',
  rocks_sooner: 'How quickly a new rock shows up after one leaves.',
  bigger_field: 'Grows the square field. Bigger field, more room to fly — the walls move out.',
  faster_drift: 'Rocks drift faster. More motion, easier to miss if you are sloppy.',
  keep_cash_on_warp: 'Keep this percent of your cash when you warp to the next sector. Stays forever.',
  forever_laser: 'Extra laser damage that stays when you warp.',
  forever_cargo: 'Extra cargo space that stays when you warp.',
  night_shift: 'How much you still earn while the game is closed. Starts low until you buy it. Stays forever.',
  warp_bonus_cash: 'A cash gift when you warp to a new sector. Stays forever.',
  forever_drill_health: 'Extra drill health that stays when you warp.',
  forever_drill_speed: 'Extra drill speed that stays when you warp.',
  forever_lucky_drills: 'Extra lucky-drill chance that stays when you warp.',
  forever_magnet: 'Extra magnet reach that stays when you warp.',
  better_pay: 'The pad pays more for every piece of ore you dump. Does not change the ore. Stays when you warp.',
  cheaper_next_sector: 'You need less total ore before the next sector unlocks. Stays forever.'
};

for (const def of UPGRADE_DEFS) {
  def.help = UPGRADE_HELP[def.id] || def.help || '';
}

export const UPGRADE_BY_ID = Object.fromEntries(UPGRADE_DEFS.map((def) => [def.id, def]));

export function upgradeCost(def, level) {
  return Math.floor(def.baseCost * Math.pow(def.scale, level));
}

export function requirementList(def) {
  if (!def.requires) {
    return [];
  }
  return Array.isArray(def.requires) ? def.requires : [def.requires];
}

export function isUnlocked(def, upgrades) {
  return requirementList(def).every((req) => (upgrades[req.id] || 0) >= req.level);
}

export function requirementText(def) {
  return requirementList(def)
    .map((req) => {
      const other = UPGRADE_BY_ID[req.id];
      return `${other ? other.name : req.id} ${req.level}`;
    })
    .join(', ');
}

export function groupedUpgrades(tab) {
  const groups = [];
  const map = new Map();
  for (const def of UPGRADE_DEFS.filter((item) => item.tab === tab && !item.hidden)) {
    if (!map.has(def.group)) {
      const group = { title: def.group, blurb: GROUP_BLURBS[def.group] || '', items: [] };
      map.set(def.group, group);
      groups.push(group);
    }
    map.get(def.group).items.push(def);
  }
  return groups;
}

