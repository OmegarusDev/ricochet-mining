/** Compatibility barrel. Prefer Shop.js, Rocks.js, and Stats.js directly. */
export {
  BASE_SHARDS,
  richnessMult,
  shardsOnBreak,
  TAB_META,
  GROUP_BLURBS,
  UPGRADE_DEFS,
  UPGRADE_BY_ID,
  upgradeCost,
  requirementList,
  isUnlocked,
  requirementText,
  groupedUpgrades
} from '../content/Shop.js';
export { ASTEROID_TIERS, SECTORS, getSector, pickAsteroidTier } from '../content/Rocks.js';
export {
  derivedStats,
  zeroUpgrades,
  mergeUpgrades,
  applyTuningToUpgrades,
  sectorUnlockNeed
} from '../sim/Stats.js';
