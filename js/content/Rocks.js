/**
 * Rock types, sectors, and belt picks.
 */

export const ASTEROID_TIERS = {
  common: {
    id: 'common',
    name: 'Common',
    baseHp: 20,
    radius: 26,
    color: '#94a3b8',
    yield: 2,
    unitValue: 1.0
  },
  iron: {
    id: 'iron',
    name: 'Iron',
    baseHp: 55,
    radius: 30,
    color: '#78716c',
    yield: 2,
    unitValue: 2.2
  },
  bronze: {
    id: 'bronze',
    name: 'Bronze',
    baseHp: 90,
    radius: 34,
    color: '#d97706',
    yield: 2,
    unitValue: 4.0
  },
  comet: {
    id: 'comet',
    name: 'Comet',
    baseHp: 140,
    radius: 22,
    color: '#b8cfc4',
    yield: 2,
    unitValue: 7.5,
    drift: 42
  },
  silver: {
    id: 'silver',
    name: 'Silver',
    baseHp: 380,
    radius: 42,
    color: '#cbd5e1',
    yield: 2,
    unitValue: 12.0
  },
  gold: {
    id: 'gold',
    name: 'Gold',
    baseHp: 900,
    radius: 46,
    color: '#fbbf24',
    yield: 2,
    unitValue: 28.0
  },
  platinum: {
    id: 'platinum',
    name: 'Platinum',
    baseHp: 1400,
    radius: 44,
    color: '#e2e8f0',
    yield: 2,
    unitValue: 44.0
  },
  dark: {
    id: 'dark',
    name: 'Dark Matter',
    baseHp: 2000,
    radius: 52,
    color: '#a855f7',
    yield: 2,
    unitValue: 50.0
  },
  void: {
    id: 'void',
    name: 'Voidglass',
    baseHp: 5200,
    radius: 60,
    color: '#6b8f7a',
    yield: 2,
    unitValue: 140.0
  },
  horizon: {
    id: 'horizon',
    name: 'Horizon Shard',
    baseHp: 9800,
    radius: 68,
    color: '#fb7185',
    yield: 2,
    unitValue: 260.0
  }
};

export const SECTORS = [
  {
    level: 1,
    name: 'Alpha Sector',
    short: 'Alpha',
    lore: 'A quiet gravel claim. Tap everything. Do not waste a drill yet.',
    tint: 'rgba(56, 189, 248, 0.055)',
    unlock: 0,
    width: 400,
    height: 400,
    incomeMult: 1.0,
    tiers: [
      { id: 'common', weight: 0.86 },
      { id: 'iron', weight: 0.14 }
    ]
  },
  {
    level: 2,
    name: 'Beta Sector',
    short: 'Beta',
    lore: 'Bronze shows up. Hauler capacity starts to matter.',
    tint: 'rgba(217, 119, 6, 0.06)',
    unlock: 3500,
    width: 560,
    height: 560,
    incomeMult: 2.4,
    tiers: [
      { id: 'common', weight: 0.42 },
      { id: 'iron', weight: 0.28 },
      { id: 'bronze', weight: 0.3 }
    ]
  },
  {
    level: 3,
    name: 'Gamma Sector',
    short: 'Gamma',
    lore: 'Comets cut the field. Guidance kits earn their keep.',
    tint: 'rgba(34, 211, 238, 0.07)',
    unlock: 85000,
    width: 720,
    height: 720,
    incomeMult: 6.5,
    tiers: [
      { id: 'iron', weight: 0.22 },
      { id: 'bronze', weight: 0.36 },
      { id: 'comet', weight: 0.16 },
      { id: 'silver', weight: 0.26 }
    ]
  },
  {
    level: 4,
    name: 'Delta Reach',
    short: 'Delta',
    lore: 'Gold belts. Auto-launch is no longer a luxury.',
    tint: 'rgba(245, 158, 11, 0.07)',
    unlock: 720000,
    width: 900,
    height: 900,
    incomeMult: 16.0,
    tiers: [
      { id: 'bronze', weight: 0.16 },
      { id: 'silver', weight: 0.34 },
      { id: 'comet', weight: 0.14 },
      { id: 'gold', weight: 0.36 }
    ]
  },
  {
    level: 5,
    name: 'Kuiper Yard',
    short: 'Kuiper',
    lore: 'Buy Keep Forever upgrades before you warp.',
    tint: 'rgba(168, 85, 247, 0.08)',
    unlock: 6500000,
    width: 1040,
    height: 1040,
    incomeMult: 38.0,
    tiers: [
      { id: 'silver', weight: 0.16 },
      { id: 'gold', weight: 0.28 },
      { id: 'platinum', weight: 0.3 },
      { id: 'dark', weight: 0.26 }
    ]
  },
  {
    level: 6,
    name: 'Deep Space',
    short: 'Deep',
    lore: 'Voidglass sings when it breaks. Bring extra drill health.',
    tint: 'rgba(34, 211, 238, 0.09)',
    unlock: 42000000,
    width: 1180,
    height: 1180,
    incomeMult: 95.0,
    tiers: [
      { id: 'gold', weight: 0.12 },
      { id: 'platinum', weight: 0.22 },
      { id: 'dark', weight: 0.38 },
      { id: 'void', weight: 0.28 }
    ]
  },
  {
    level: 7,
    name: 'Event Horizon',
    short: 'Horizon',
    lore: 'The company letterhead still looks official out here. Barely.',
    tint: 'rgba(244, 63, 94, 0.08)',
    unlock: 280000000,
    width: 1320,
    height: 1320,
    incomeMult: 240.0,
    tiers: [
      { id: 'dark', weight: 0.22 },
      { id: 'void', weight: 0.48 },
      { id: 'horizon', weight: 0.3 }
    ]
  },
  {
    level: 8,
    name: 'Singularity Claim',
    short: 'Singular',
    lore: 'If the pad is still lit, keep hauling. Physics is a suggestion.',
    tint: 'rgba(99, 102, 241, 0.1)',
    unlock: 1800000000,
    width: 1480,
    height: 1480,
    incomeMult: 620.0,
    tiers: [
      { id: 'void', weight: 0.4 },
      { id: 'horizon', weight: 0.6 }
    ]
  }
];

export function getSector(sectorLevel) {
  return SECTORS.find((s) => s.level === sectorLevel) || SECTORS[0];
}

export function pickAsteroidTier(sectorLevel, rareBias = 0) {
  const sector = getSector(sectorLevel);
  const weights = sector.tiers.map((entry, index) => {
    const lateBoost = index / Math.max(1, sector.tiers.length - 1);
    return Math.max(0.02, entry.weight + rareBias * lateBoost);
  });
  const sum = weights.reduce((a, b) => a + b, 0);
  let roll = Math.random() * sum;
  for (let i = 0; i < sector.tiers.length; i++) {
    roll -= weights[i];
    if (roll <= 0) {
      return ASTEROID_TIERS[sector.tiers[i].id];
    }
  }
  return ASTEROID_TIERS[sector.tiers[sector.tiers.length - 1].id];
}

