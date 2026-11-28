import { TUNING, hpMult as sectorHpMult, launchFee, fieldSize } from './Tuning.js';
import { UPGRADE_BY_ID, UPGRADE_DEFS } from '../content/Shop.js';
import { getSector } from '../content/Rocks.js';

export function derivedStats(upgrades, sectorLevel, event = null) {
  const sector = getSector(sectorLevel);
  const lv = (id) => upgrades[id] || 0;
  const autoLevel = lv('auto_launch');
  const discount = UPGRADE_BY_ID.cheaper_launches.effect(lv('cheaper_launches'));
  const eventId = event && event.ttl > 0 ? event.id : null;
  const payEvent = eventId === 'gold_rush' ? 2.15 : eventId === 'quiet' ? 1.45 : 1;
  const spawnEvent =
    eventId === 'meteor' ? 0.42 : eventId === 'dense' ? 0.55 : eventId === 'quiet' ? 1.55 : 1;
  const chipEvent = eventId === 'aftershock' ? 1.85 : 1;
  const returnEvent = eventId === 'tailwind' ? 1.35 : 1;
  const bounceEvent = eventId === 'cushion' ? 0.035 : 0;
  const bankEvent = eventId === 'cushion' ? 0.22 : 0;
  const probeCritEvent = eventId === 'deadeye' ? 0.12 : 0;
  const rareEvent = eventId === 'quiet' ? 0.18 : eventId === 'gold_rush' ? 0.08 : 0;
  const baseCap = UPGRADE_BY_ID.bigger_load.effect(lv('bigger_load'));
  const compress = UPGRADE_BY_ID.squeeze_more_in.effect(lv('squeeze_more_in'));
  return {
    maxDrones: UPGRADE_BY_ID.drone_license.effect(lv('drone_license')),
    droneDamage: UPGRADE_BY_ID.harder_hits.effect(lv('harder_hits')),
    droneMaxHp:
      UPGRADE_BY_ID.tougher_drill.effect(lv('tougher_drill')) +
      UPGRADE_BY_ID.forever_drill_health.effect(lv('forever_drill_health')),
    droneSpeed:
      UPGRADE_BY_ID.faster_drills.effect(lv('faster_drills')) +
      UPGRADE_BY_ID.forever_drill_speed.effect(lv('forever_drill_speed')),
    launchDiscount: discount,
    launchCost: launchFee(0, discount),
    autoLaunchEnabled: autoLevel > 0,
    autoDeployInterval: UPGRADE_BY_ID.auto_launch.effect(autoLevel),
    recoilFrac: UPGRADE_BY_ID.softer_wear.effect(lv('softer_wear')),
    wallDamp: Math.min(0.995, UPGRADE_BY_ID.bouncy_armor.effect(lv('bouncy_armor')) + bounceEvent),
    extraLaunchChance: UPGRADE_BY_ID.two_at_once.effect(lv('two_at_once')),
    scrapRebate: UPGRADE_BY_ID.scrap_refund.effect(lv('scrap_refund')),
    hullRegen: UPGRADE_BY_ID.self_repair.effect(lv('self_repair')),
    guidance: UPGRADE_BY_ID.homing.effect(lv('homing')),
    chainFrac: UPGRADE_BY_ID.jump_hit.effect(lv('jump_hit')),
    probeRadius: UPGRADE_BY_ID.heavy_nose.effect(lv('heavy_nose')),
    probeCrit: Math.min(
      0.58,
      UPGRADE_BY_ID.lucky_drill_hits.effect(lv('lucky_drill_hits')) +
        UPGRADE_BY_ID.forever_lucky_drills.effect(lv('forever_lucky_drills')) +
        probeCritEvent
    ),
    probeCritMult: UPGRADE_BY_ID.harder_lucky_hits.effect(lv('harder_lucky_hits')),
    bankShot: lv('rebound') > 0 ? UPGRADE_BY_ID.rebound.effect(lv('rebound')) + bankEvent : 0,
    manualLaunchDelay: UPGRADE_BY_ID.quicker_buy.effect(lv('quicker_buy')),
    tapDamage:
      UPGRADE_BY_ID.laser_power.effect(lv('laser_power')) +
      UPGRADE_BY_ID.forever_laser.effect(lv('forever_laser')),
    tapInterval: UPGRADE_BY_ID.faster_shots.effect(lv('faster_shots')),
    tapRadius: UPGRADE_BY_ID.easier_aim.effect(lv('easier_aim')),
    chipLeakChance: UPGRADE_BY_ID.early_shards.effect(lv('early_shards')),
    tapChipCount:
      lv('early_shards') <= 0
        ? 0
        : 1 +
          Math.floor((lv('early_shards') - 1) / 6) +
          (eventId === 'aftershock' && lv('early_shards') > 0 ? 1 : 0),
    tapChipMult: (lv('early_shards') <= 0 ? 0 : 0.4 + (lv('early_shards') - 1) * 0.12) * chipEvent,
    tapCrit: UPGRADE_BY_ID.lucky_hits.effect(lv('lucky_hits')),
    tapCritMult: UPGRADE_BY_ID.harder_lucky_laser.effect(lv('harder_lucky_laser')),
    tapSplash: UPGRADE_BY_ID.shockwave.effect(lv('shockwave')),
    tapCombo: UPGRADE_BY_ID.combo_bonus.effect(lv('combo_bonus')),
    comboWindow: UPGRADE_BY_ID.combo_window.effect(lv('combo_window')),
    windUp: UPGRADE_BY_ID.wind_up.effect(lv('wind_up')),
    windUpCap: lv('wind_up') <= 0 ? 0 : Math.min(1.45, 0.22 + lv('wind_up') * 0.08),
    tapSoften: UPGRADE_BY_ID.tough_rock_laser.effect(lv('tough_rock_laser')),
    luckyChip: UPGRADE_BY_ID.extra_shard.effect(lv('extra_shard')),
    overchargeEvery: UPGRADE_BY_ID.charged_shot.effect(lv('charged_shot')),
    overchargeMult: UPGRADE_BY_ID.overcharge_power.effect(lv('overcharge_power')),
    splashRadius: UPGRADE_BY_ID.wider_shockwave.effect(lv('wider_shockwave')),
    multiHit: UPGRADE_BY_ID.two_rocks.effect(lv('two_rocks')),
    maxAsteroids: Math.min(TUNING.fieldCap, UPGRADE_BY_ID.more_rocks.effect(lv('more_rocks'))),
    asteroidSpawnDelay: Math.max(
      0.16,
      UPGRADE_BY_ID.rocks_sooner.effect(lv('rocks_sooner')) * spawnEvent
    ),
    oreValueMult: UPGRADE_BY_ID.better_ore.effect(lv('better_ore')),
    payMult: UPGRADE_BY_ID.better_pay.effect(lv('better_pay')) * payEvent,
    richVeins:
      UPGRADE_BY_ID.richness.effect(lv('richness')) * UPGRADE_BY_ID.fracture_plan.effect(lv('fracture_plan')),
    rareShift: UPGRADE_BY_ID.rarer_rocks.effect(lv('rarer_rocks')) + rareEvent,
    scanLevel: UPGRADE_BY_ID.rock_scanner.effect(lv('rock_scanner')),
    eliteChance:
      UPGRADE_BY_ID.claim_elites.effect(lv('claim_elites')) + (eventId === 'apex' ? 0.2 : 0),
    maxCollectors: UPGRADE_BY_ID.more_haulers.effect(lv('more_haulers')),
    collectorSpeed: UPGRADE_BY_ID.faster_haulers.effect(lv('faster_haulers')),
    magnetRadius:
      UPGRADE_BY_ID.magnet_reach.effect(lv('magnet_reach')) +
      UPGRADE_BY_ID.forever_magnet.effect(lv('forever_magnet')),
    cargoCapacity:
      Math.max(2, Math.floor(baseCap * (1 + compress))) +
      UPGRADE_BY_ID.forever_cargo.effect(lv('forever_cargo')),
    unloadPerSec: UPGRADE_BY_ID.faster_dump.effect(lv('faster_dump')),
    depotRadius: UPGRADE_BY_ID.bigger_dump_zone.effect(lv('bigger_dump_zone')),
    valueSeek: UPGRADE_BY_ID.grab_the_rich_ones.effect(lv('grab_the_rich_ones')),
    returnBoost: UPGRADE_BY_ID.rush_home.effect(lv('rush_home')) * returnEvent,
    depotPull: UPGRADE_BY_ID.magnet_at_the_pad.effect(lv('magnet_at_the_pad')),
    steerRate: UPGRADE_BY_ID.tighter_turns.effect(lv('tighter_turns')),
    driftSpeed: UPGRADE_BY_ID.faster_drift.effect(lv('faster_drift')),
    salvageKeep: UPGRADE_BY_ID.keep_cash_on_warp.effect(lv('keep_cash_on_warp')),
    stipend: UPGRADE_BY_ID.warp_bonus_cash.effect(lv('warp_bonus_cash')),
    unlockCut: UPGRADE_BY_ID.cheaper_next_sector.effect(lv('cheaper_next_sector')),
    offlineEff: UPGRADE_BY_ID.night_shift.effect(lv('night_shift')),
    sectorMult: sector.incomeMult,
    hpMult: sectorHpMult(sector.incomeMult),
    width: fieldSize(lv('bigger_field')),
    height: fieldSize(lv('bigger_field')),
    sector,
    eventId
  };
}

export function zeroUpgrades({ keepPermanent = false, current } = {}) {
  const upgrades = {};
  for (const def of UPGRADE_DEFS) {
    if (keepPermanent && def.permanent && current) {
      upgrades[def.id] = current[def.id] || 0;
    } else {
      upgrades[def.id] = 0;
    }
  }
  return upgrades;
}

export function mergeUpgrades(raw) {
  const upgrades = zeroUpgrades();
  if (!raw || typeof raw !== 'object') {
    return upgrades;
  }
  for (const id of Object.keys(upgrades)) {
    const n = Number(raw[id]);
    if (Number.isFinite(n) && n > 0) {
      upgrades[id] = Math.max(0, Math.floor(n));
    }
  }
  return upgrades;
}

export function applyTuningToUpgrades() {
  const density = UPGRADE_BY_ID.more_rocks;
  density.baseCost = TUNING.densityBaseCost;
  density.scale = TUNING.densityScale;
  density.maxLevel = Math.max(1, TUNING.fieldCap - TUNING.startRocks);
  const spawn = UPGRADE_BY_ID.rocks_sooner;
  spawn.baseCost = TUNING.spawnBaseCost;
  spawn.scale = TUNING.spawnScale;
  spawn.maxLevel = TUNING.spawnMaxLevel;
  const fleet = UPGRADE_BY_ID.drone_license;
  fleet.maxLevel = Math.max(1, TUNING.probeCap);
  const burst = UPGRADE_BY_ID.quicker_buy;
  burst.baseCost = TUNING.manualLaunchBaseCost;
  burst.scale = TUNING.manualLaunchScale;
  burst.maxLevel = TUNING.manualLaunchMaxLevel;
  const survey = UPGRADE_BY_ID.bigger_field;
  survey.baseCost = TUNING.surveyBaseCost;
  survey.scale = TUNING.surveyScale;
  survey.maxLevel = TUNING.surveyMaxLevel;
}

export function sectorUnlockNeed(sector, stats) {
  return Math.floor(sector.unlock * (1 - (stats?.unlockCut || 0)));
}

applyTuningToUpgrades();
