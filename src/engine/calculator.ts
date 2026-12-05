import {
  ARTIFACT_SETS,
  getSetDefinition,
  type ArtifactSetBonus,
  type ArtifactSetDefinition,
} from '../data/artifactSets';
import {
  getObjectivesForCharacter,
  HUTAO_CA_TABLE,
  HUTAO_E_HP_TO_ATK_TABLE,
  HUTAO_Q_HIGH_HP_TABLE,
  HUTAO_Q_LOW_HP_TABLE,
  resolveCharacterSkillOption,
  ZHONGLI_E_SHIELD_TABLE,
  ZHONGLI_Q_TABLE,
} from '../data/characters';
import type { SkillScalingStat, SkillTalentSlot } from '../data/skillCatalog';
import { checkSet4Eligibility } from '../data/setEligibility';
import { computeTeamSynergy, type ComputedTeamSynergy } from '../data/teammates';
import {
  ELEMENT_DMG_STAT,
  type ActiveCharacterProfile,
  type Artifact,
  type CombatConfig,
  type ConstrainedStatKey,
  type ElementType,
  type EvaluationBreakdown,
  type FinalStats,
  type ObjectiveId,
  type ReactionMode,
  type StatConstraint,
  type StatKey,
} from './types';

export interface StatBag {
  hp: number;
  hp_: number;
  atk: number;
  atk_: number;
  def: number;
  def_: number;
  em: number;
  er_: number;
  cr_: number;
  cd_: number;
  pyro_dmg_: number;
  hydro_dmg_: number;
  electro_dmg_: number;
  cryo_dmg_: number;
  anemo_dmg_: number;
  geo_dmg_: number;
  dendro_dmg_: number;
  phys_dmg_: number;
  na_ca_dmg_: number;
  skill_dmg_: number;
  burst_dmg_: number;
  all_dmg_: number;
  shield_strength_: number;
  reaction_bonus_: number;
}

export function createEmptyStatBag(): StatBag {
  return {
    hp: 0,
    hp_: 0,
    atk: 0,
    atk_: 0,
    def: 0,
    def_: 0,
    em: 0,
    er_: 0,
    cr_: 0,
    cd_: 0,
    pyro_dmg_: 0,
    hydro_dmg_: 0,
    electro_dmg_: 0,
    cryo_dmg_: 0,
    anemo_dmg_: 0,
    geo_dmg_: 0,
    dendro_dmg_: 0,
    phys_dmg_: 0,
    na_ca_dmg_: 0,
    skill_dmg_: 0,
    burst_dmg_: 0,
    all_dmg_: 0,
    shield_strength_: 0,
    reaction_bonus_: 0,
  };
}

export function addStatToBag(bag: StatBag, key: StatKey, value: number): void {
  switch (key) {
    case 'hp':
      bag.hp += value;
      break;
    case 'hp_':
      bag.hp_ += value;
      break;
    case 'atk':
      bag.atk += value;
      break;
    case 'atk_':
      bag.atk_ += value;
      break;
    case 'def':
      bag.def += value;
      break;
    case 'def_':
      bag.def_ += value;
      break;
    case 'em':
      bag.em += value;
      break;
    case 'er_':
      bag.er_ += value;
      break;
    case 'cr_':
      bag.cr_ += value;
      break;
    case 'cd_':
      bag.cd_ += value;
      break;
    case 'pyro_dmg_':
      bag.pyro_dmg_ += value;
      break;
    case 'hydro_dmg_':
      bag.hydro_dmg_ += value;
      break;
    case 'electro_dmg_':
      bag.electro_dmg_ += value;
      break;
    case 'cryo_dmg_':
      bag.cryo_dmg_ += value;
      break;
    case 'anemo_dmg_':
      bag.anemo_dmg_ += value;
      break;
    case 'geo_dmg_':
      bag.geo_dmg_ += value;
      break;
    case 'dendro_dmg_':
      bag.dendro_dmg_ += value;
      break;
    case 'phys_dmg_':
      bag.phys_dmg_ += value;
      break;
    default:
      break;
  }
}

export function getElementDmgFromBag(bag: StatBag, element: ElementType): number {
  switch (element) {
    case 'pyro':
      return bag.pyro_dmg_;
    case 'hydro':
      return bag.hydro_dmg_;
    case 'electro':
      return bag.electro_dmg_;
    case 'cryo':
      return bag.cryo_dmg_;
    case 'anemo':
      return bag.anemo_dmg_;
    case 'geo':
      return bag.geo_dmg_;
    case 'dendro':
      return bag.dendro_dmg_;
  }
}

export function getElementDmgFromBonus(bonus: ArtifactSetBonus | undefined, element: ElementType): number {
  if (!bonus) return 0;
  switch (element) {
    case 'pyro':
      return bonus.pyro_dmg_ ?? 0;
    case 'hydro':
      return bonus.hydro_dmg_ ?? 0;
    case 'electro':
      return bonus.electro_dmg_ ?? 0;
    case 'cryo':
      return bonus.cryo_dmg_ ?? 0;
    case 'anemo':
      return bonus.anemo_dmg_ ?? 0;
    case 'geo':
      return bonus.geo_dmg_ ?? 0;
    case 'dendro':
      return bonus.dendro_dmg_ ?? 0;
  }
}

export function computeResMultiplier(resistancePercent: number): number {
  const r = resistancePercent / 100;
  if (r < 0) return 1 - r / 2;
  if (r < 0.75) return 1 - r;
  return 1 / (1 + 4 * r);
}

export function computeDefMultiplier(
  charLevel: number,
  enemyLevel: number,
  defShredPercent: number,
): number {
  const shred = Math.max(0, Math.min(1, defShredPercent / 100));
  const c = charLevel + 100;
  const e = (enemyLevel + 100) * (1 - shred);
  return c / (c + e);
}

export function computeAmpMultiplier(
  baseFactor: number,
  em: number,
  reactionBonus: number,
): number {
  const emBonus = (2.78 * em) / (em + 1400);
  return baseFactor * (1 + emBonus + reactionBonus);
}

export function computeVaporizeMultiplier(em: number, reactionBonus: number): number {
  return computeAmpMultiplier(1.5, em, reactionBonus);
}

export interface StaticContext {
  character: ActiveCharacterProfile;
  element: ElementType;
  objectiveId: ObjectiveId;
  synergy: ComputedTeamSynergy;
  reactionMode: ReactionMode;
  skillMultiplier: number;
  skillScaling: SkillScalingStat;
  skillSlot: SkillTalentSlot | null;
  ignoreElemDmg: boolean;
  baseHP: number;
  baseATK: number;
  baseDEF: number;
  baseBag: StatBag;
  basePanelCR: number; // Base 5% + ascension CR + weapon CR (excludes combat/teammate CR)
  baseElemDmg: number;
  isHutao: boolean;
  isZhongli: boolean;
  homaRatio: number;
  scarletRatio: number;
  hutaoERatio: number;
  hutaoCAMult: number;
  hutaoQMult: number;
  zhongliShieldBase: number;
  zhongliShieldHpPct: number;
  zhongliQMult: number;
  defMult: number;
  elemResMult: number;
}

export function buildStaticContext(
  character: ActiveCharacterProfile,
  objectiveId: ObjectiveId,
  combat: CombatConfig,
  showcaseRoster: readonly ActiveCharacterProfile[] = [],
): StaticContext {
  const isHutao = character.specializedProfile === 'hutao';
  const isZhongli = character.specializedProfile === 'zhongli';
  const refIdx = combat.weaponRefinement - 1;
  const activeConstellation = combat.constellation ?? character.constellation ?? 0;
  const synergy = computeTeamSynergy(
    character,
    combat.teammates ?? [],
    showcaseRoster,
    activeConstellation,
  );

  const baseHP = character.baseHP;
  const baseATK = character.baseATK + combat.weaponBaseATK;
  const baseDEF = character.baseDEF;

  const bag = createEmptyStatBag();
  bag.cr_ += 5;
  bag.cd_ += 50;
  bag.er_ += 100;
  if (character.ascensionStat) {
    addStatToBag(bag, character.ascensionStat.key, character.ascensionStat.value);
  }
  if (combat.weaponSubstat) {
    addStatToBag(bag, combat.weaponSubstat.key, combat.weaponSubstat.value);
  }
  const basePanelCR = bag.cr_;

  // Known weapon passives (when matched by Enka or template)
  let homaRatio = 0;
  let scarletRatio = 0;
  const wid = combat.weaponId;
  if (wid === 'staff_of_homa') {
    bag.hp_ += 20 + refIdx * 5;
    homaRatio = 0.008 + refIdx * 0.002 + (combat.below50HP ? 0.01 + refIdx * 0.0025 : 0);
  } else if (wid === 'dragons_bane') {
    if (character.element === 'pyro' || character.element === 'hydro') {
      bag.all_dmg_ += 20 + refIdx * 4;
    }
  } else if (wid === 'deathmatch') {
    bag.atk_ += 24 + refIdx * 6;
  } else if (wid === 'staff_of_the_scarlet_sands') {
    scarletRatio = 0.52 + refIdx * 0.13 + (0.28 + refIdx * 0.07);
  } else if (wid === 'vortex_vanquisher') {
    bag.shield_strength_ += 20 + refIdx * 5;
    bag.atk_ += 40 + refIdx * 10;
  }

  // Specialized character innate buffs
  if (isHutao && combat.below50HP) {
    bag.pyro_dmg_ += 33;
  }
  if (isZhongli) {
    bag.shield_strength_ += Math.max(0, Math.min(5, combat.zhongliA1Stacks)) * 5;
  }

  // Apply automatic Team Synergy buffs (resonances + teammate skills & constellations)
  bag.hp_ += synergy.hp_;
  bag.atk += synergy.atk;
  bag.atk_ += synergy.atk_;
  bag.def += synergy.def;
  bag.def_ += synergy.def_;
  bag.em += synergy.em;
  bag.cr_ += synergy.cr_;
  bag.cd_ += synergy.cd_;
  addStatToBag(bag, ELEMENT_DMG_STAT[character.element], synergy.elemDmg_);
  bag.all_dmg_ += synergy.allDmg_;
  bag.shield_strength_ += synergy.shieldStrength_;

  // Manual resonance checkboxes (only add if not already activated by team squad to prevent double-counting)
  if (combat.hydroResonance && !synergy.hasHydroResonance) bag.hp_ += 25;
  if (combat.pyroResonance && !synergy.hasPyroResonance) bag.atk_ += 25;
  if (combat.geoResonance && !synergy.hasGeoResonance) {
    bag.all_dmg_ += 15;
    bag.shield_strength_ += 15;
  }
  bag.atk += combat.teamFlatATK;
  bag.atk_ += combat.teamATKPercent;
  bag.em += combat.teamEM;
  bag.all_dmg_ += combat.teamDmgBonus;
  bag.cr_ += combat.teamCritRate;
  bag.cd_ += combat.teamCritDmg;

  const hutaoERatio = HUTAO_E_HP_TO_ATK_TABLE[combat.talentE] ?? HUTAO_E_HP_TO_ATK_TABLE[10];
  const hutaoCAMult = HUTAO_CA_TABLE[combat.talentNA] ?? HUTAO_CA_TABLE[10];
  const hutaoQMult = combat.below50HP
    ? (HUTAO_Q_LOW_HP_TABLE[combat.talentQ] ?? HUTAO_Q_LOW_HP_TABLE[10])
    : (HUTAO_Q_HIGH_HP_TABLE[combat.talentQ] ?? HUTAO_Q_HIGH_HP_TABLE[10]);

  const zhongliShield = ZHONGLI_E_SHIELD_TABLE[combat.talentE] ?? ZHONGLI_E_SHIELD_TABLE[10];
  const zhongliQMult = ZHONGLI_Q_TABLE[combat.talentQ] ?? ZHONGLI_Q_TABLE[10];

  const defMult = computeDefMultiplier(
    combat.characterLevel,
    combat.enemyLevel,
    combat.enemyDefShred,
  );
  const manualZhongliShred =
    combat.zhongliResShred && !(combat.teammates ?? []).some((t) => t.id === '钟离') ? 20 : 0;
  const manualGeoShred =
    character.element === 'geo' && combat.geoResonance && !synergy.hasGeoResonance ? 20 : 0;
  const elemRes = combat.enemyBaseRes - synergy.resShred_ - manualZhongliShred - manualGeoShred;

  const resolvedSkill = resolveCharacterSkillOption(character, objectiveId);
  let skillMultiplier = Math.max(0.1, (combat.skillMultiplierPercent || 200) / 100);
  let skillScaling: SkillScalingStat =
    objectiveId === 'universal_hp_dps'
      ? 'hp'
      : objectiveId === 'universal_def_dps'
        ? 'def'
        : 'atk';
  let skillSlot: SkillTalentSlot | null = null;
  let ignoreElemDmg = Boolean(combat.ignoreElemDmg);

  if (resolvedSkill) {
    skillScaling = resolvedSkill.scaling;
    skillSlot = resolvedSkill.slot;
    ignoreElemDmg = resolvedSkill.ignoreElemDmg;
    const rawLv =
      resolvedSkill.slot === 'NA'
        ? combat.talentNA
        : resolvedSkill.slot === 'E'
          ? combat.talentE
          : combat.talentQ;
    const clampedLv = Math.max(1, Math.min(15, Math.round(rawLv || 9)));
    skillMultiplier = resolvedSkill.multipliers[clampedLv] ?? resolvedSkill.multipliers[10] ?? 2.0;

    // 兹白 2 命：灵驹飞踏第二段获得额外 +550% 防御力加成
    if (
      character.name === '兹白' &&
      activeConstellation >= 2 &&
      (objectiveId === 'skill_e' || objectiveId === 'skill_e_combo')
    ) {
      skillMultiplier += 5.5;
    }
  }

  return {
    character,
    element: character.element,
    objectiveId,
    synergy,
    reactionMode: combat.reactionMode,
    skillMultiplier,
    skillScaling,
    skillSlot,
    ignoreElemDmg,
    baseHP,
    baseATK,
    baseDEF,
    baseBag: bag,
    basePanelCR,
    baseElemDmg: getElementDmgFromBag(bag, character.element),
    isHutao,
    isZhongli,
    homaRatio,
    scarletRatio,
    hutaoERatio,
    hutaoCAMult,
    hutaoQMult,
    zhongliShieldBase: zhongliShield.base,
    zhongliShieldHpPct: zhongliShield.hpPct,
    zhongliQMult,
    defMult,
    elemResMult: computeResMultiplier(elemRes),
  };
}

function applyBonusObject(bag: StatBag, b: ArtifactSetBonus): boolean {
  if (b.hp_) bag.hp_ += b.hp_;
  if (b.atk_) bag.atk_ += b.atk_;
  if (b.def_) bag.def_ += b.def_;
  if (b.em) bag.em += b.em;
  if (b.er_) bag.er_ += b.er_;
  if (b.cr_) bag.cr_ += b.cr_;
  if (b.pyro_dmg_) bag.pyro_dmg_ += b.pyro_dmg_;
  if (b.hydro_dmg_) bag.hydro_dmg_ += b.hydro_dmg_;
  if (b.electro_dmg_) bag.electro_dmg_ += b.electro_dmg_;
  if (b.cryo_dmg_) bag.cryo_dmg_ += b.cryo_dmg_;
  if (b.anemo_dmg_) bag.anemo_dmg_ += b.anemo_dmg_;
  if (b.geo_dmg_) bag.geo_dmg_ += b.geo_dmg_;
  if (b.dendro_dmg_) bag.dendro_dmg_ += b.dendro_dmg_;
  if (b.phys_dmg_) bag.phys_dmg_ += b.phys_dmg_;
  if (b.na_ca_dmg_) bag.na_ca_dmg_ += b.na_ca_dmg_;
  if (b.skill_dmg_) bag.skill_dmg_ += b.skill_dmg_;
  if (b.burst_dmg_) bag.burst_dmg_ += b.burst_dmg_;
  if (b.all_dmg_) bag.all_dmg_ += b.all_dmg_;
  if (b.shield_strength_) bag.shield_strength_ += b.shield_strength_;
  if (b.reaction_bonus_) bag.reaction_bonus_ += b.reaction_bonus_;
  return Boolean(b.emblemBurstFromER);
}

export function applySetBonusToBag(
  bag: StatBag,
  setDef: ArtifactSetDefinition,
  count: number,
  character?: ActiveCharacterProfile,
  synergy?: ComputedTeamSynergy,
): boolean {
  let hasEmblem4 = false;
  if (count >= 2 && setDef.bonus2) {
    if (applyBonusObject(bag, setDef.bonus2)) hasEmblem4 = true;
  }
  if (count >= 4 && setDef.bonus4) {
    const elig =
      character && synergy
        ? checkSet4Eligibility(setDef.key, character, synergy)
        : { eligible: true };
    if (elig.eligible) {
      const effectiveB4: ArtifactSetBonus =
        elig.overrideCr_ !== undefined
          ? { ...setDef.bonus4, cr_: elig.overrideCr_ }
          : setDef.bonus4;
      if (applyBonusObject(bag, effectiveB4)) hasEmblem4 = true;
    }
  }
  return hasEmblem4;
}

export function checkConstraintsOnStats(
  stats: Pick<FinalStats, ConstrainedStatKey>,
  constraints: readonly StatConstraint[],
): boolean {
  for (let i = 0; i < constraints.length; i++) {
    const c = constraints[i];
    if (!c.enabled) continue;
    const val = stats[c.stat];
    if (c.op === '>=' ? val < c.value - 1e-6 : val > c.value + 1e-6) {
      return false;
    }
  }
  return true;
}

export function evaluateBuild(
  character: ActiveCharacterProfile,
  objectiveId: ObjectiveId,
  combat: CombatConfig,
  artifacts: readonly Artifact[],
  showcaseRoster: readonly ActiveCharacterProfile[] = [],
): EvaluationBreakdown {
  const ctx = buildStaticContext(character, objectiveId, combat, showcaseRoster);
  const bag: StatBag = { ...ctx.baseBag };

  let artifactCR = 0;
  const setCounts = new Map<string, number>();
  for (const art of artifacts) {
    addStatToBag(bag, art.mainStatKey, art.mainStatValue);
    if (art.mainStatKey === 'cr_') artifactCR += art.mainStatValue;
    for (const sub of art.substats) {
      addStatToBag(bag, sub.key, sub.value);
      if (sub.key === 'cr_') artifactCR += sub.value;
    }
    if (art.setKey && art.setKey !== 'Other') {
      setCounts.set(art.setKey, (setCounts.get(art.setKey) ?? 0) + 1);
    }
  }

  const activeSets: { setKey: string; count: 2 | 4 }[] = [];
  const activeBuffNotes = [...ctx.synergy.notes];
  let hasEmblem4 = false;
  for (const [setKey, count] of setCounts.entries()) {
    if (count >= 2) {
      const def = getSetDefinition(setKey);
      const elig4 =
        count >= 4 ? checkSet4Eligibility(setKey, character, ctx.synergy) : { eligible: false };
      const tier: 2 | 4 = count >= 4 && elig4.eligible ? 4 : 2;
      activeSets.push({ setKey, count: tier });
      if (applySetBonusToBag(bag, def, count, character, ctx.synergy)) {
        hasEmblem4 = true;
      }
      if (tier === 4 && def.bonus4) {
        const cr4 = elig4.overrideCr_ ?? def.bonus4.cr_;
        if (cr4 && cr4 > 0) {
          activeBuffNotes.push({
            source: `${def.shortName}4件套`,
            effect: `实战暴击率 +${cr4}%`,
          });
        }
      }
    }
  }
  activeSets.sort((a, b) => b.count - a.count);

  const totalHP = ctx.baseHP * (1 + bag.hp_ / 100) + bag.hp;
  const totalDEF = ctx.baseDEF * (1 + bag.def_ / 100) + bag.def;
  const totalEM = bag.em;
  const totalER = bag.er_;

  const homaBonusATK = ctx.homaRatio > 0 ? totalHP * ctx.homaRatio : 0;
  const scarletBonusATK = ctx.scarletRatio > 0 ? totalEM * ctx.scarletRatio : 0;
  let eBonusATK = 0;
  let eBonusATKCapped = false;
  if (ctx.isHutao) {
    const rawE = totalHP * ctx.hutaoERatio;
    const cap = ctx.baseATK * 4;
    if (rawE > cap) {
      eBonusATK = cap;
      eBonusATKCapped = true;
    } else {
      eBonusATK = rawE;
    }
  }

  if (hasEmblem4) {
    bag.burst_dmg_ += Math.min(75, totalER * 0.25);
  }

  const totalATK =
    ctx.baseATK * (1 + bag.atk_ / 100) + bag.atk + homaBonusATK + scarletBonusATK + eBonusATK;

  const elementDmg_ = getElementDmgFromBag(bag, character.element);
  const panelCr_ = ctx.basePanelCR + artifactCR;
  const combatBonusCr_ = Math.max(0, bag.cr_ - panelCr_);
  const maxUsefulPanelCr_ = Math.max(0, 100 - combatBonusCr_);

  const finalStats: FinalStats = {
    baseHP: ctx.baseHP,
    baseATK: ctx.baseATK,
    baseDEF: ctx.baseDEF,
    hp: totalHP,
    atk: totalATK,
    def: totalDEF,
    em: totalEM,
    er_: totalER,
    cr_: bag.cr_,
    panelCr_,
    combatBonusCr_,
    maxUsefulPanelCr_,
    cd_: bag.cd_,
    elementDmg_,
    pyro_dmg_: bag.pyro_dmg_,
    hydro_dmg_: bag.hydro_dmg_,
    electro_dmg_: bag.electro_dmg_,
    cryo_dmg_: bag.cryo_dmg_,
    anemo_dmg_: bag.anemo_dmg_,
    geo_dmg_: bag.geo_dmg_,
    dendro_dmg_: bag.dendro_dmg_,
    phys_dmg_: bag.phys_dmg_,
    na_ca_dmg_: bag.na_ca_dmg_,
    skill_dmg_: bag.skill_dmg_,
    burst_dmg_: bag.burst_dmg_,
    all_dmg_: bag.all_dmg_,
    shield_strength_: bag.shield_strength_,
    reaction_bonus_: bag.reaction_bonus_,
    eBonusATK,
    eBonusATKCapped,
    homaBonusATK,
    scarletBonusATK,
  };

  const objectives = getObjectivesForCharacter(character);
  const objDef = objectives.find((o) => o.id === objectiveId) ?? objectives[0];

  const effCR = Math.max(0, Math.min(1, finalStats.cr_ / 100));
  const critMult = 1 + effCR * (finalStats.cd_ / 100);
  const fullCritMult = 1 + finalStats.cd_ / 100;

  // Pure stat maximization objectives
  if (objectiveId === 'universal_max_hp' || objectiveId === 'zhongli_max_hp') {
    const shieldAbsorption = ctx.isZhongli
      ? (ctx.zhongliShieldBase + totalHP * ctx.zhongliShieldHpPct) *
        1.5 *
        (1 + finalStats.shield_strength_ / 100)
      : undefined;
    return {
      score: totalHP,
      objectiveId,
      objectiveLabel: objDef.name,
      unit: objDef.unit,
      stats: finalStats,
      activeSets,
      activeBuffNotes,
      moonsignLevel: ctx.synergy.moonsignLevel,
      shieldAbsorption,
    };
  }

  if (objectiveId === 'universal_max_atk') {
    return {
      score: totalATK,
      objectiveId,
      objectiveLabel: objDef.name,
      unit: objDef.unit,
      stats: finalStats,
      activeSets,
      activeBuffNotes,
      moonsignLevel: ctx.synergy.moonsignLevel,
    };
  }

  if (objectiveId === 'universal_max_def') {
    return {
      score: totalDEF,
      objectiveId,
      objectiveLabel: objDef.name,
      unit: objDef.unit,
      stats: finalStats,
      activeSets,
      activeBuffNotes,
      moonsignLevel: ctx.synergy.moonsignLevel,
    };
  }

  if (objectiveId === 'universal_max_em') {
    return {
      score: totalEM,
      objectiveId,
      objectiveLabel: objDef.name,
      unit: objDef.unit,
      stats: finalStats,
      activeSets,
      activeBuffNotes,
      moonsignLevel: ctx.synergy.moonsignLevel,
    };
  }

  if (objectiveId === 'universal_max_er') {
    return {
      score: totalER,
      objectiveId,
      objectiveLabel: objDef.name,
      unit: objDef.unit,
      stats: finalStats,
      activeSets,
      activeBuffNotes,
      moonsignLevel: ctx.synergy.moonsignLevel,
    };
  }

  if (objectiveId === 'zhongli_shield') {
    const shieldAbsorption =
      (ctx.zhongliShieldBase + totalHP * ctx.zhongliShieldHpPct) *
      1.5 *
      (1 + finalStats.shield_strength_ / 100);
    return {
      score: shieldAbsorption,
      objectiveId,
      objectiveLabel: objDef.name,
      unit: objDef.unit,
      stats: finalStats,
      activeSets,
      activeBuffNotes,
      moonsignLevel: ctx.synergy.moonsignLevel,
      shieldAbsorption,
    };
  }

  if (objectiveId === 'zhongli_burst') {
    const baseDamage = totalATK * ctx.zhongliQMult + totalHP * 0.33;
    const dmgMultiplier = 1 + (elementDmg_ + finalStats.burst_dmg_ + finalStats.all_dmg_) / 100;
    const nonCritDamage = baseDamage * dmgMultiplier * ctx.defMult * ctx.elemResMult;
    const critDamage = nonCritDamage * fullCritMult;
    const expectedDamage = nonCritDamage * critMult;
    const shieldAbsorption =
      (ctx.zhongliShieldBase + totalHP * ctx.zhongliShieldHpPct) *
      1.5 *
      (1 + finalStats.shield_strength_ / 100);
    return {
      score: expectedDamage,
      objectiveId,
      objectiveLabel: objDef.name,
      unit: objDef.unit,
      stats: finalStats,
      activeSets,
      activeBuffNotes,
      moonsignLevel: ctx.synergy.moonsignLevel,
      baseDamage,
      dmgMultiplier,
      critMultiplier: critMult,
      reactionMultiplier: 1,
      defMultiplier: ctx.defMult,
      resMultiplier: ctx.elemResMult,
      nonCritDamage,
      critDamage,
      expectedDamage,
      shieldAbsorption,
    };
  }

  if (
    objectiveId === 'hutao_ca_vape' ||
    objectiveId === 'hutao_ca_raw' ||
    objectiveId === 'hutao_q_vape' ||
    objectiveId === 'hutao_ca_crit'
  ) {
    const isBurst = objectiveId === 'hutao_q_vape';
    const isVape = objectiveId !== 'hutao_ca_raw';
    const baseDamage = totalATK * (isBurst ? ctx.hutaoQMult : ctx.hutaoCAMult);
    const dmgMultiplier =
      1 +
      (elementDmg_ +
        (isBurst ? finalStats.burst_dmg_ : finalStats.na_ca_dmg_) +
        finalStats.all_dmg_) /
        100;
    const reactionMultiplier = isVape
      ? computeVaporizeMultiplier(totalEM, finalStats.reaction_bonus_)
      : 1;
    const nonCritDamage =
      baseDamage * dmgMultiplier * reactionMultiplier * ctx.defMult * ctx.elemResMult;
    const critDamage = nonCritDamage * fullCritMult;
    const expectedDamage = nonCritDamage * critMult;
    const score = objectiveId === 'hutao_ca_crit' ? critDamage : expectedDamage;
    return {
      score,
      objectiveId,
      objectiveLabel: objDef.name,
      unit: objDef.unit,
      stats: finalStats,
      activeSets,
      activeBuffNotes,
      moonsignLevel: ctx.synergy.moonsignLevel,
      baseDamage,
      dmgMultiplier,
      critMultiplier: objectiveId === 'hutao_ca_crit' ? fullCritMult : critMult,
      reactionMultiplier,
      defMultiplier: ctx.defMult,
      resMultiplier: ctx.elemResMult,
      nonCritDamage,
      critDamage,
      expectedDamage,
    };
  }

  // Real Character Skill Objectives (skill_na / skill_e / skill_e_combo / skill_q) & Legacy Universal DPS
  const scalingStat =
    ctx.skillScaling === 'hp'
      ? totalHP
      : ctx.skillScaling === 'def'
        ? totalDEF
        : totalATK;
  const baseDamage = scalingStat * ctx.skillMultiplier;
  const specificDmg =
    ctx.skillSlot === 'NA'
      ? finalStats.na_ca_dmg_
      : ctx.skillSlot === 'E'
        ? Math.max(finalStats.skill_dmg_, finalStats.na_ca_dmg_)
        : ctx.skillSlot === 'Q'
          ? finalStats.burst_dmg_
          : Math.max(finalStats.na_ca_dmg_, finalStats.skill_dmg_, finalStats.burst_dmg_);
  const effectiveElemDmg = ctx.ignoreElemDmg ? 0 : elementDmg_;
  const dmgMultiplier = 1 + (effectiveElemDmg + specificDmg + finalStats.all_dmg_) / 100;
  const reactionMultiplier =
    ctx.reactionMode === 'amp_2_0'
      ? computeAmpMultiplier(2.0, totalEM, finalStats.reaction_bonus_)
      : ctx.reactionMode === 'amp_1_5'
        ? computeAmpMultiplier(1.5, totalEM, finalStats.reaction_bonus_)
        : 1;
  const nonCritDamage =
    baseDamage * dmgMultiplier * reactionMultiplier * ctx.defMult * ctx.elemResMult;
  const critDamage = nonCritDamage * fullCritMult;
  const expectedDamage = nonCritDamage * critMult;

  return {
    score: expectedDamage,
    objectiveId,
    objectiveLabel: objDef.name,
    unit: objDef.unit,
    stats: finalStats,
    activeSets,
    activeBuffNotes,
    moonsignLevel: ctx.synergy.moonsignLevel,
    baseDamage,
    dmgMultiplier,
    critMultiplier: critMult,
    reactionMultiplier,
    defMultiplier: ctx.defMult,
    resMultiplier: ctx.elemResMult,
    nonCritDamage,
    critDamage,
    expectedDamage,
  };
}

/**
 * Compact numeric representation of an artifact for ultra-fast combinatorial loops.
 * Extracts the active character's matching elemental DMG bonus into `elem_dmg_`.
 */
export interface PackedArtifact {
  index: number;
  artifact: Artifact;
  setId: number;
  hp: number;
  hp_: number;
  atk: number;
  atk_: number;
  def: number;
  def_: number;
  em: number;
  er_: number;
  cr_: number;
  cd_: number;
  elem_dmg_: number;
}

export interface SetBonusTableEntry {
  key: string;
  b2_hp_: number;
  b2_atk_: number;
  b2_def_: number;
  b2_em: number;
  b2_er_: number;
  b2_elem: number;
  b2_naca: number;
  b2_skill: number;
  b2_burst: number;
  b2_all: number;
  b2_shield: number;
  b4_atk_: number;
  b4_def_: number;
  b4_em: number;
  b4_cr_: number;
  b4_elem: number;
  b4_naca: number;
  b4_skill: number;
  b4_burst: number;
  b4_all: number;
  b4_shield: number;
  b4_react: number;
  b4_emblem: boolean;
}

export function buildSetBonusTable(
  character: ActiveCharacterProfile,
  synergy: ComputedTeamSynergy,
): {
  keyToId: Map<string, number>;
  table: SetBonusTableEntry[];
} {
  const element = character.element;
  const keyToId = new Map<string, number>();
  const table: SetBonusTableEntry[] = [
    {
      key: 'Other',
      b2_hp_: 0,
      b2_atk_: 0,
      b2_def_: 0,
      b2_em: 0,
      b2_er_: 0,
      b2_elem: 0,
      b2_naca: 0,
      b2_skill: 0,
      b2_burst: 0,
      b2_all: 0,
      b2_shield: 0,
      b4_atk_: 0,
      b4_def_: 0,
      b4_em: 0,
      b4_cr_: 0,
      b4_elem: 0,
      b4_naca: 0,
      b4_skill: 0,
      b4_burst: 0,
      b4_all: 0,
      b4_shield: 0,
      b4_react: 0,
      b4_emblem: false,
    },
  ];
  keyToId.set('Other', 0);

  for (const [key, def] of Object.entries(ARTIFACT_SETS)) {
    if (key === 'Other') continue;
    const id = table.length;
    keyToId.set(key, id);
    const elig4 = checkSet4Eligibility(key, character, synergy);
    const b4 = elig4.eligible ? def.bonus4 : undefined;
    const b4Cr = elig4.eligible ? (elig4.overrideCr_ ?? b4?.cr_ ?? 0) : 0;

    table.push({
      key,
      b2_hp_: def.bonus2?.hp_ ?? 0,
      b2_atk_: def.bonus2?.atk_ ?? 0,
      b2_def_: def.bonus2?.def_ ?? 0,
      b2_em: def.bonus2?.em ?? 0,
      b2_er_: def.bonus2?.er_ ?? 0,
      b2_elem: getElementDmgFromBonus(def.bonus2, element),
      b2_naca: def.bonus2?.na_ca_dmg_ ?? 0,
      b2_skill: def.bonus2?.skill_dmg_ ?? 0,
      b2_burst: def.bonus2?.burst_dmg_ ?? 0,
      b2_all: def.bonus2?.all_dmg_ ?? 0,
      b2_shield: def.bonus2?.shield_strength_ ?? 0,
      b4_atk_: b4?.atk_ ?? 0,
      b4_def_: b4?.def_ ?? 0,
      b4_em: b4?.em ?? 0,
      b4_cr_: b4Cr,
      b4_elem: getElementDmgFromBonus(b4, element),
      b4_naca: b4?.na_ca_dmg_ ?? 0,
      b4_skill: b4?.skill_dmg_ ?? 0,
      b4_burst: b4?.burst_dmg_ ?? 0,
      b4_all: b4?.all_dmg_ ?? 0,
      b4_shield: b4?.shield_strength_ ?? 0,
      b4_react: b4?.reaction_bonus_ ?? 0,
      b4_emblem: Boolean(b4?.emblemBurstFromER),
    });
  }

  return { keyToId, table };
}

export function packArtifact(
  artifact: Artifact,
  index: number,
  keyToId: Map<string, number>,
  element: ElementType,
): PackedArtifact {
  const bag = createEmptyStatBag();
  addStatToBag(bag, artifact.mainStatKey, artifact.mainStatValue);
  for (const sub of artifact.substats) {
    addStatToBag(bag, sub.key, sub.value);
  }
  const targetElemKey = ELEMENT_DMG_STAT[element];
  return {
    index,
    artifact,
    setId: keyToId.get(artifact.setKey) ?? 0,
    hp: bag.hp,
    hp_: bag.hp_,
    atk: bag.atk,
    atk_: bag.atk_,
    def: bag.def,
    def_: bag.def_,
    em: bag.em,
    er_: bag.er_,
    cr_: bag.cr_,
    cd_: bag.cd_,
    elem_dmg_:
      targetElemKey === 'pyro_dmg_'
        ? bag.pyro_dmg_
        : targetElemKey === 'hydro_dmg_'
          ? bag.hydro_dmg_
          : targetElemKey === 'electro_dmg_'
            ? bag.electro_dmg_
            : targetElemKey === 'cryo_dmg_'
              ? bag.cryo_dmg_
              : targetElemKey === 'anemo_dmg_'
                ? bag.anemo_dmg_
                : targetElemKey === 'geo_dmg_'
                  ? bag.geo_dmg_
                  : bag.dendro_dmg_,
  };
}
