import {
  buildSetBonusTable,
  buildStaticContext,
  computeAmpMultiplier,
  computeVaporizeMultiplier,
  evaluateBuild,
  packArtifact,
  type PackedArtifact,
  type SetBonusTableEntry,
  type StaticContext,
} from './calculator';
import {
  SLOT_KEYS,
  type Artifact,
  type BuildCandidate,
  type OptimizationRequest,
  type OptimizationResult,
  type OptimizationStats,
  type SetFilterConfig,
  type SlotKey,
  type StatConstraint,
} from './types';

export interface OptimizationProgress {
  percent: number;
  evaluated: number;
  prunedNodes: number;
}

type ActiveField =
  | 'hp'
  | 'hp_'
  | 'atk'
  | 'atk_'
  | 'def'
  | 'def_'
  | 'em'
  | 'er_'
  | 'cr_'
  | 'cd_'
  | 'elem_dmg_';

interface DominanceProfile {
  posFields: ActiveField[];
  negFields: ActiveField[];
  relevantSetIds: Set<number>;
}

function buildDominanceProfile(
  ctx: StaticContext,
  constraints: readonly StatConstraint[],
  setFilter: SetFilterConfig,
  setTable: readonly SetBonusTableEntry[],
  keyToId: Map<string, number>,
): DominanceProfile {
  const posSet = new Set<ActiveField>();
  const negSet = new Set<ActiveField>();

  const addForObjective = () => {
    switch (ctx.objectiveId) {
      case 'zhongli_max_hp':
      case 'zhongli_shield':
      case 'universal_max_hp':
        posSet.add('hp');
        posSet.add('hp_');
        break;
      case 'universal_max_atk':
        posSet.add('atk');
        posSet.add('atk_');
        if (ctx.isHutao || ctx.homaRatio > 0) {
          posSet.add('hp');
          posSet.add('hp_');
        }
        if (ctx.scarletRatio > 0) posSet.add('em');
        break;
      case 'universal_max_def':
        posSet.add('def');
        posSet.add('def_');
        break;
      case 'universal_max_em':
        posSet.add('em');
        break;
      case 'universal_max_er':
        posSet.add('er_');
        break;
      case 'zhongli_burst':
        posSet.add('hp');
        posSet.add('hp_');
        posSet.add('atk');
        posSet.add('atk_');
        posSet.add('cr_');
        posSet.add('cd_');
        posSet.add('elem_dmg_');
        posSet.add('er_');
        break;
      case 'hutao_ca_vape':
      case 'hutao_q_vape':
        posSet.add('hp');
        posSet.add('hp_');
        posSet.add('atk');
        posSet.add('atk_');
        posSet.add('em');
        posSet.add('cr_');
        posSet.add('cd_');
        posSet.add('elem_dmg_');
        if (ctx.objectiveId === 'hutao_q_vape') posSet.add('er_');
        break;
      case 'hutao_ca_raw':
        posSet.add('hp');
        posSet.add('hp_');
        posSet.add('atk');
        posSet.add('atk_');
        posSet.add('cr_');
        posSet.add('cd_');
        posSet.add('elem_dmg_');
        if (ctx.scarletRatio > 0) posSet.add('em');
        break;
      case 'hutao_ca_crit':
        posSet.add('hp');
        posSet.add('hp_');
        posSet.add('atk');
        posSet.add('atk_');
        posSet.add('em');
        posSet.add('cd_');
        posSet.add('elem_dmg_');
        break;
      case 'skill_na':
      case 'skill_e':
      case 'skill_e_combo':
      case 'skill_q':
        if (ctx.skillScaling === 'hp') {
          posSet.add('hp');
          posSet.add('hp_');
        } else if (ctx.skillScaling === 'def') {
          posSet.add('def');
          posSet.add('def_');
        } else {
          posSet.add('atk');
          posSet.add('atk_');
          if (ctx.isHutao || ctx.homaRatio > 0) {
            posSet.add('hp');
            posSet.add('hp_');
          }
          if (ctx.scarletRatio > 0) posSet.add('em');
        }
        posSet.add('cr_');
        posSet.add('cd_');
        if (!ctx.ignoreElemDmg) posSet.add('elem_dmg_');
        if (ctx.skillSlot === 'Q') posSet.add('er_'); // Emblem 4pc converts ER -> Burst DMG
        if (ctx.reactionMode !== 'none') posSet.add('em');
        break;
      case 'universal_atk_dps':
        posSet.add('atk');
        posSet.add('atk_');
        posSet.add('cr_');
        posSet.add('cd_');
        if (!ctx.ignoreElemDmg) posSet.add('elem_dmg_');
        posSet.add('er_'); // Emblem 4pc
        if (ctx.isHutao || ctx.homaRatio > 0) {
          posSet.add('hp');
          posSet.add('hp_');
        }
        if (ctx.reactionMode !== 'none' || ctx.scarletRatio > 0) posSet.add('em');
        break;
      case 'universal_hp_dps':
        posSet.add('hp');
        posSet.add('hp_');
        posSet.add('cr_');
        posSet.add('cd_');
        if (!ctx.ignoreElemDmg) posSet.add('elem_dmg_');
        posSet.add('er_');
        if (ctx.reactionMode !== 'none') posSet.add('em');
        break;
      case 'universal_def_dps':
        posSet.add('def');
        posSet.add('def_');
        posSet.add('cr_');
        posSet.add('cd_');
        if (!ctx.ignoreElemDmg) posSet.add('elem_dmg_');
        posSet.add('er_');
        if (ctx.reactionMode !== 'none') posSet.add('em');
        break;
    }
  };

  addForObjective();

  const addFieldsForConstraint = (target: Set<ActiveField>, stat: StatConstraint['stat']) => {
    switch (stat) {
      case 'hp':
        target.add('hp');
        target.add('hp_');
        break;
      case 'atk':
        target.add('atk');
        target.add('atk_');
        if (ctx.isHutao || ctx.homaRatio > 0) {
          target.add('hp');
          target.add('hp_');
        }
        if (ctx.scarletRatio > 0) target.add('em');
        break;
      case 'def':
        target.add('def');
        target.add('def_');
        break;
      case 'em':
        target.add('em');
        break;
      case 'er_':
        target.add('er_');
        break;
      case 'cr_':
        target.add('cr_');
        break;
      case 'cd_':
        target.add('cd_');
        break;
    }
  };

  for (const c of constraints) {
    if (!c.enabled) continue;
    if (c.op === '>=') {
      addFieldsForConstraint(posSet, c.stat);
    } else {
      addFieldsForConstraint(negSet, c.stat);
    }
  }

  const relevantSetIds = new Set<number>();
  if (setFilter.mode === '4pc' && setFilter.set4Key) {
    const id = keyToId.get(setFilter.set4Key);
    if (id) relevantSetIds.add(id);
  }
  if (setFilter.mode === '2pc2pc') {
    if (setFilter.set2AKey) {
      const id = keyToId.get(setFilter.set2AKey);
      if (id) relevantSetIds.add(id);
    }
    if (setFilter.set2BKey) {
      const id = keyToId.get(setFilter.set2BKey);
      if (id) relevantSetIds.add(id);
    }
  }

  const allActive = new Set<ActiveField>([...posSet, ...negSet]);
  const isSkillObjective =
    ctx.objectiveId === 'skill_na' ||
    ctx.objectiveId === 'skill_e' ||
    ctx.objectiveId === 'skill_e_combo' ||
    ctx.objectiveId === 'skill_q';
  const isUniversalDps =
    ctx.objectiveId === 'universal_atk_dps' ||
    ctx.objectiveId === 'universal_hp_dps' ||
    ctx.objectiveId === 'universal_def_dps';
  const caresShield = ctx.objectiveId === 'zhongli_shield';
  const caresBurst =
    isUniversalDps ||
    (isSkillObjective && ctx.skillSlot === 'Q') ||
    ctx.objectiveId === 'zhongli_burst' ||
    ctx.objectiveId === 'hutao_q_vape';
  const caresSkill = isUniversalDps || (isSkillObjective && ctx.skillSlot === 'E');
  const caresNaCa =
    isUniversalDps ||
    (isSkillObjective && (ctx.skillSlot === 'NA' || ctx.skillSlot === 'E')) ||
    ctx.objectiveId === 'hutao_ca_vape' ||
    ctx.objectiveId === 'hutao_ca_raw' ||
    ctx.objectiveId === 'hutao_ca_crit';
  const caresAllDmg =
    isUniversalDps ||
    isSkillObjective ||
    ctx.objectiveId === 'zhongli_burst' ||
    ctx.objectiveId === 'hutao_ca_vape' ||
    ctx.objectiveId === 'hutao_ca_raw' ||
    ctx.objectiveId === 'hutao_q_vape' ||
    ctx.objectiveId === 'hutao_ca_crit';
  const caresReact =
    ((isUniversalDps || isSkillObjective) && ctx.reactionMode !== 'none') ||
    ctx.objectiveId === 'hutao_ca_vape' ||
    ctx.objectiveId === 'hutao_q_vape' ||
    ctx.objectiveId === 'hutao_ca_crit';

  for (let id = 1; id < setTable.length; id++) {
    const s = setTable[id];
    const hasRelevantBonus =
      (allActive.has('hp_') && s.b2_hp_ > 0) ||
      (allActive.has('atk_') && (s.b2_atk_ > 0 || s.b4_atk_ > 0)) ||
      (allActive.has('def_') && (s.b2_def_ > 0 || s.b4_def_ > 0)) ||
      (allActive.has('em') && (s.b2_em > 0 || s.b4_em > 0)) ||
      (allActive.has('er_') && s.b2_er_ > 0) ||
      (allActive.has('cr_') && s.b4_cr_ > 0) ||
      (allActive.has('elem_dmg_') && (s.b2_elem > 0 || s.b4_elem > 0)) ||
      (caresShield && (s.b2_shield > 0 || s.b4_shield > 0)) ||
      (caresBurst && (s.b2_burst > 0 || s.b4_burst > 0 || s.b4_emblem)) ||
      (caresSkill && (s.b2_skill > 0 || s.b4_skill > 0)) ||
      (caresNaCa && (s.b2_naca > 0 || s.b4_naca > 0)) ||
      (caresAllDmg && (s.b2_all > 0 || s.b4_all > 0)) ||
      (caresReact && s.b4_react > 0);
    if (hasRelevantBonus) {
      relevantSetIds.add(id);
    }
  }

  return {
    posFields: Array.from(posSet),
    negFields: Array.from(negSet),
    relevantSetIds,
  };
}

function paretoPruneSlot(
  items: PackedArtifact[],
  profile: DominanceProfile,
): PackedArtifact[] {
  if (items.length <= 1) return items;

  const { posFields, negFields, relevantSetIds } = profile;
  const bothFields = posFields.filter((f) => negFields.includes(f));
  const purePosFields = posFields.filter((f) => !negFields.includes(f));
  const pureNegFields = negFields.filter((f) => !posFields.includes(f));

  const buckets = new Map<number, PackedArtifact[]>();
  for (const item of items) {
    const effSetId = relevantSetIds.has(item.setId) ? item.setId : 0;
    let list = buckets.get(effSetId);
    if (!list) {
      list = [];
      buckets.set(effSetId, list);
    }
    list.push(item);
  }

  const kept: PackedArtifact[] = [];
  const EPS = 1e-9;

  for (const bucket of buckets.values()) {
    const n = bucket.length;
    const dominated = new Uint8Array(n);

    for (let i = 0; i < n; i++) {
      if (dominated[i]) continue;
      const a = bucket[i];
      for (let j = i + 1; j < n; j++) {
        if (dominated[j]) continue;
        const b = bucket[j];

        let bothEqual = true;
        for (let k = 0; k < bothFields.length; k++) {
          const f = bothFields[k];
          if (Math.abs(a[f] - b[f]) > EPS) {
            bothEqual = false;
            break;
          }
        }
        if (!bothEqual) continue;

        let aBetterOrEq = true;
        let bBetterOrEq = true;
        let aStrictlyBetter = false;
        let bStrictlyBetter = false;

        for (let k = 0; k < purePosFields.length; k++) {
          const f = purePosFields[k];
          const diff = a[f] - b[f];
          if (diff < -EPS) {
            aBetterOrEq = false;
            bStrictlyBetter = true;
          } else if (diff > EPS) {
            bBetterOrEq = false;
            aStrictlyBetter = true;
          }
          if (!aBetterOrEq && !bBetterOrEq) break;
        }

        if (aBetterOrEq || bBetterOrEq) {
          for (let k = 0; k < pureNegFields.length; k++) {
            const f = pureNegFields[k];
            const diff = b[f] - a[f];
            if (diff < -EPS) {
              aBetterOrEq = false;
              bStrictlyBetter = true;
            } else if (diff > EPS) {
              bBetterOrEq = false;
              aStrictlyBetter = true;
            }
            if (!aBetterOrEq && !bBetterOrEq) break;
          }
        }

        if (aBetterOrEq && (aStrictlyBetter || !bStrictlyBetter)) {
          dominated[j] = 1;
        } else if (bBetterOrEq && bStrictlyBetter) {
          dominated[i] = 1;
          break;
        }
      }
    }

    for (let i = 0; i < n; i++) {
      if (!dominated[i]) kept.push(bucket[i]);
    }
  }

  return kept;
}

interface OptimisticSetBonus {
  hp_: number;
  atk_: number;
  def_: number;
  em: number;
  er_: number;
  cr_: number;
  elem_dmg_: number;
  na_ca_dmg_: number;
  skill_dmg_: number;
  burst_dmg_: number;
  all_dmg_: number;
  shield_strength_: number;
  reaction_bonus_: number;
  canHaveEmblem4: boolean;
}

function computeOptimisticSetBonus(
  slots: PackedArtifact[][],
  setTable: readonly SetBonusTableEntry[],
): OptimisticSetBonus {
  const numSets = setTable.length;
  const slotPresence = new Uint8Array(numSets);
  for (let s = 0; s < 5; s++) {
    const seen = new Uint8Array(numSets);
    const list = slots[s];
    for (let i = 0; i < list.length; i++) {
      const sid = list[i].setId;
      if (sid > 0 && !seen[sid]) {
        seen[sid] = 1;
        slotPresence[sid]++;
      }
    }
  }

  const maxStat = (
    get2: (e: SetBonusTableEntry) => number,
    get4: (e: SetBonusTableEntry) => number,
  ): number => {
    let best4 = 0;
    let top2A = 0;
    let top2B = 0;
    for (let id = 1; id < numSets; id++) {
      const cnt = slotPresence[id];
      if (cnt < 2) continue;
      const e = setTable[id];
      const v2 = get2(e);
      if (v2 > top2A) {
        top2B = top2A;
        top2A = v2;
      } else if (v2 > top2B) {
        top2B = v2;
      }
      if (cnt >= 4) {
        const v4 = v2 + get4(e);
        if (v4 > best4) best4 = v4;
      }
    }
    return Math.max(best4, top2A + top2B);
  };

  let canHaveEmblem4 = false;
  for (let id = 1; id < numSets; id++) {
    if (slotPresence[id] >= 4 && setTable[id].b4_emblem) {
      canHaveEmblem4 = true;
      break;
    }
  }

  return {
    hp_: maxStat((e) => e.b2_hp_, () => 0),
    atk_: maxStat((e) => e.b2_atk_, (e) => e.b4_atk_),
    def_: maxStat((e) => e.b2_def_, (e) => e.b4_def_),
    em: maxStat((e) => e.b2_em, (e) => e.b4_em),
    er_: maxStat((e) => e.b2_er_, () => 0),
    cr_: maxStat(() => 0, (e) => e.b4_cr_),
    elem_dmg_: maxStat((e) => e.b2_elem, (e) => e.b4_elem),
    na_ca_dmg_: maxStat((e) => e.b2_naca, (e) => e.b4_naca),
    skill_dmg_: maxStat((e) => e.b2_skill, (e) => e.b4_skill),
    burst_dmg_: maxStat((e) => e.b2_burst, (e) => e.b4_burst),
    all_dmg_: maxStat((e) => e.b2_all, (e) => e.b4_all),
    shield_strength_: maxStat((e) => e.b2_shield, (e) => e.b4_shield),
    reaction_bonus_: maxStat(() => 0, (e) => e.b4_react),
    canHaveEmblem4,
  };
}

function heuristicSortScore(a: PackedArtifact, ctx: StaticContext): number {
  switch (ctx.objectiveId) {
    case 'zhongli_max_hp':
    case 'zhongli_shield':
    case 'universal_max_hp':
      return a.hp_ * 150 + a.hp;
    case 'universal_max_atk':
      return a.atk_ * 15 + a.atk;
    case 'universal_max_def':
      return a.def_ * 15 + a.def;
    case 'universal_max_em':
      return a.em;
    case 'universal_max_er':
      return a.er_;
    case 'skill_na':
    case 'skill_e':
    case 'skill_e_combo':
    case 'skill_q': {
      const elemW = ctx.ignoreElemDmg ? 0 : 1.5;
      if (ctx.skillScaling === 'hp') {
        return a.cr_ * 2.2 + a.cd_ * 1.1 + a.elem_dmg_ * elemW + a.hp_ * 1.2 + a.hp * 0.006;
      }
      if (ctx.skillScaling === 'def') {
        return a.cr_ * 2.2 + a.cd_ * 1.1 + a.elem_dmg_ * elemW + a.def_ * 1.2 + a.def * 0.08;
      }
      return (
        a.cr_ * 2.4 +
        a.cd_ * 1.2 +
        a.elem_dmg_ * elemW +
        a.em * (ctx.reactionMode !== 'none' ? 0.35 : 0.05) +
        a.atk_ * 1.1 +
        a.atk * 0.06
      );
    }
    case 'universal_hp_dps':
      return a.cr_ * 2.2 + a.cd_ * 1.1 + a.elem_dmg_ * 1.5 + a.hp_ * 1.2 + a.hp * 0.006;
    case 'universal_def_dps':
      return a.cr_ * 2.2 + a.cd_ * 1.1 + a.elem_dmg_ * 1.5 + a.def_ * 1.2 + a.def * 0.08;
    default:
      return (
        a.cr_ * 2.4 +
        a.cd_ * 1.2 +
        a.elem_dmg_ * 1.6 +
        a.em * 0.35 +
        a.atk_ * 1.0 +
        a.hp_ * 0.6
      );
  }
}

interface StatBounds {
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

function buildSuffixBounds(slots: PackedArtifact[][]): {
  suffixMax: StatBounds[];
  suffixMin: StatBounds[];
} {
  const zero = (): StatBounds => ({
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
    elem_dmg_: 0,
  });

  const suffixMax: StatBounds[] = Array.from({ length: 6 }, zero);
  const suffixMin: StatBounds[] = Array.from({ length: 6 }, zero);

  for (let s = 4; s >= 0; s--) {
    const list = slots[s];
    if (list.length === 0) continue;
    let maxHp = -Infinity, maxHp_ = -Infinity, maxAtk = -Infinity, maxAtk_ = -Infinity;
    let maxDef = -Infinity, maxDef_ = -Infinity, maxEm = -Infinity, maxEr_ = -Infinity;
    let maxCr_ = -Infinity, maxCd_ = -Infinity, maxElem = -Infinity;

    let minHp = Infinity, minHp_ = Infinity, minAtk = Infinity, minAtk_ = Infinity;
    let minDef = Infinity, minDef_ = Infinity, minEm = Infinity, minEr_ = Infinity;
    let minCr_ = Infinity, minCd_ = Infinity, minElem = Infinity;

    for (let i = 0; i < list.length; i++) {
      const a = list[i];
      if (a.hp > maxHp) maxHp = a.hp;
      if (a.hp_ > maxHp_) maxHp_ = a.hp_;
      if (a.atk > maxAtk) maxAtk = a.atk;
      if (a.atk_ > maxAtk_) maxAtk_ = a.atk_;
      if (a.def > maxDef) maxDef = a.def;
      if (a.def_ > maxDef_) maxDef_ = a.def_;
      if (a.em > maxEm) maxEm = a.em;
      if (a.er_ > maxEr_) maxEr_ = a.er_;
      if (a.cr_ > maxCr_) maxCr_ = a.cr_;
      if (a.cd_ > maxCd_) maxCd_ = a.cd_;
      if (a.elem_dmg_ > maxElem) maxElem = a.elem_dmg_;

      if (a.hp < minHp) minHp = a.hp;
      if (a.hp_ < minHp_) minHp_ = a.hp_;
      if (a.atk < minAtk) minAtk = a.atk;
      if (a.atk_ < minAtk_) minAtk_ = a.atk_;
      if (a.def < minDef) minDef = a.def;
      if (a.def_ < minDef_) minDef_ = a.def_;
      if (a.em < minEm) minEm = a.em;
      if (a.er_ < minEr_) minEr_ = a.er_;
      if (a.cr_ < minCr_) minCr_ = a.cr_;
      if (a.cd_ < minCd_) minCd_ = a.cd_;
      if (a.elem_dmg_ < minElem) minElem = a.elem_dmg_;
    }

    const nextMax = suffixMax[s + 1];
    suffixMax[s] = {
      hp: maxHp + nextMax.hp,
      hp_: maxHp_ + nextMax.hp_,
      atk: maxAtk + nextMax.atk,
      atk_: maxAtk_ + nextMax.atk_,
      def: maxDef + nextMax.def,
      def_: maxDef_ + nextMax.def_,
      em: maxEm + nextMax.em,
      er_: maxEr_ + nextMax.er_,
      cr_: maxCr_ + nextMax.cr_,
      cd_: maxCd_ + nextMax.cd_,
      elem_dmg_: maxElem + nextMax.elem_dmg_,
    };

    const nextMin = suffixMin[s + 1];
    suffixMin[s] = {
      hp: minHp + nextMin.hp,
      hp_: minHp_ + nextMin.hp_,
      atk: minAtk + nextMin.atk,
      atk_: minAtk_ + nextMin.atk_,
      def: minDef + nextMin.def,
      def_: minDef_ + nextMin.def_,
      em: minEm + nextMin.em,
      er_: minEr_ + nextMin.er_,
      cr_: minCr_ + nextMin.cr_,
      cd_: minCd_ + nextMin.cd_,
      elem_dmg_: minElem + nextMin.elem_dmg_,
    };
  }

  return { suffixMax, suffixMin };
}

function evaluateScoreNumeric(
  ctx: StaticContext,
  totalHP: number,
  totalATK: number,
  totalDEF: number,
  totalEM: number,
  totalER: number,
  totalCR: number,
  totalCD: number,
  elemDmg: number,
  naCaDmg: number,
  skillDmg: number,
  burstDmg: number,
  allDmg: number,
  shieldStr: number,
  reactBonus: number,
): number {
  switch (ctx.objectiveId) {
    case 'zhongli_max_hp':
    case 'universal_max_hp':
      return totalHP;
    case 'universal_max_atk':
      return totalATK;
    case 'universal_max_def':
      return totalDEF;
    case 'universal_max_em':
      return totalEM;
    case 'universal_max_er':
      return totalER;
    case 'zhongli_shield':
      return (ctx.zhongliShieldBase + totalHP * ctx.zhongliShieldHpPct) * 1.5 * (1 + shieldStr / 100);
    case 'zhongli_burst': {
      const baseDmg = totalATK * ctx.zhongliQMult + totalHP * 0.33;
      const dmgMult = 1 + (elemDmg + burstDmg + allDmg) / 100;
      const effCR = totalCR < 0 ? 0 : totalCR > 100 ? 1 : totalCR / 100;
      const critMult = 1 + effCR * (totalCD / 100);
      return baseDmg * dmgMult * critMult * ctx.defMult * ctx.elemResMult;
    }
    case 'hutao_ca_vape': {
      const baseDmg = totalATK * ctx.hutaoCAMult;
      const dmgMult = 1 + (elemDmg + naCaDmg + allDmg) / 100;
      const reactMult = computeVaporizeMultiplier(totalEM, reactBonus);
      const effCR = totalCR < 0 ? 0 : totalCR > 100 ? 1 : totalCR / 100;
      const critMult = 1 + effCR * (totalCD / 100);
      return baseDmg * dmgMult * reactMult * critMult * ctx.defMult * ctx.elemResMult;
    }
    case 'hutao_ca_raw': {
      const baseDmg = totalATK * ctx.hutaoCAMult;
      const dmgMult = 1 + (elemDmg + naCaDmg + allDmg) / 100;
      const effCR = totalCR < 0 ? 0 : totalCR > 100 ? 1 : totalCR / 100;
      const critMult = 1 + effCR * (totalCD / 100);
      return baseDmg * dmgMult * critMult * ctx.defMult * ctx.elemResMult;
    }
    case 'hutao_q_vape': {
      const baseDmg = totalATK * ctx.hutaoQMult;
      const dmgMult = 1 + (elemDmg + burstDmg + allDmg) / 100;
      const reactMult = computeVaporizeMultiplier(totalEM, reactBonus);
      const effCR = totalCR < 0 ? 0 : totalCR > 100 ? 1 : totalCR / 100;
      const critMult = 1 + effCR * (totalCD / 100);
      return baseDmg * dmgMult * reactMult * critMult * ctx.defMult * ctx.elemResMult;
    }
    case 'hutao_ca_crit': {
      const baseDmg = totalATK * ctx.hutaoCAMult;
      const dmgMult = 1 + (elemDmg + naCaDmg + allDmg) / 100;
      const reactMult = computeVaporizeMultiplier(totalEM, reactBonus);
      const critMult = 1 + totalCD / 100;
      return baseDmg * dmgMult * reactMult * critMult * ctx.defMult * ctx.elemResMult;
    }
    case 'skill_na':
    case 'skill_e':
    case 'skill_e_combo':
    case 'skill_q':
    case 'universal_atk_dps':
    case 'universal_hp_dps':
    case 'universal_def_dps': {
      const scalingStat =
        ctx.skillScaling === 'hp'
          ? totalHP
          : ctx.skillScaling === 'def'
            ? totalDEF
            : totalATK;
      const baseDmg = scalingStat * ctx.skillMultiplier;
      const specificBucket =
        ctx.skillSlot === 'NA'
          ? naCaDmg
          : ctx.skillSlot === 'E'
            ? skillDmg >= naCaDmg
              ? skillDmg
              : naCaDmg
            : ctx.skillSlot === 'Q'
              ? burstDmg
              : naCaDmg >= skillDmg
                ? naCaDmg >= burstDmg
                  ? naCaDmg
                  : burstDmg
                : skillDmg >= burstDmg
                  ? skillDmg
                  : burstDmg;
      const effectiveElem = ctx.ignoreElemDmg ? 0 : elemDmg;
      const dmgMult = 1 + (effectiveElem + specificBucket + allDmg) / 100;
      const reactMult =
        ctx.reactionMode === 'amp_2_0'
          ? computeAmpMultiplier(2.0, totalEM, reactBonus)
          : ctx.reactionMode === 'amp_1_5'
            ? computeAmpMultiplier(1.5, totalEM, reactBonus)
            : 1;
      const effCR = totalCR < 0 ? 0 : totalCR > 100 ? 1 : totalCR / 100;
      const critMult = 1 + effCR * (totalCD / 100);
      return baseDmg * dmgMult * reactMult * critMult * ctx.defMult * ctx.elemResMult;
    }
  }
}

export function runOptimization(
  request: OptimizationRequest,
  onProgress?: (progress: OptimizationProgress) => void,
): OptimizationResult {
  const t0 = performance.now();
  const ctx = buildStaticContext(
    request.character,
    request.objectiveId,
    request.combat,
    request.showcaseRoster,
  );
  const { keyToId, table: setTable } = buildSetBonusTable(request.character, ctx.synergy);
  const enabledConstraints = request.constraints.filter((c) => c.enabled);

  const bySlotRaw: Record<SlotKey, Artifact[]> = {
    flower: [],
    plume: [],
    sands: [],
    goblet: [],
    circlet: [],
  };
  for (const art of request.artifacts) {
    bySlotRaw[art.slotKey].push(art);
  }

  const slotCountsBefore: Record<SlotKey, number> = {
    flower: bySlotRaw.flower.length,
    plume: bySlotRaw.plume.length,
    sands: bySlotRaw.sands.length,
    goblet: bySlotRaw.goblet.length,
    circlet: bySlotRaw.circlet.length,
  };

  const rawCombinations =
    slotCountsBefore.flower *
    slotCountsBefore.plume *
    slotCountsBefore.sands *
    slotCountsBefore.goblet *
    slotCountsBefore.circlet;

  const filteredPacked: PackedArtifact[][] = SLOT_KEYS.map((slot) => {
    const allowedMain =
      slot === 'sands'
        ? request.mainStatFilters.sands
        : slot === 'goblet'
          ? request.mainStatFilters.goblet
          : slot === 'circlet'
            ? request.mainStatFilters.circlet
            : [];
    const allowedSet = allowedMain.length > 0 ? new Set(allowedMain) : null;
    const list: PackedArtifact[] = [];
    for (const art of bySlotRaw[slot]) {
      if (art.level < request.minLevel) continue;
      if (allowedSet && !allowedSet.has(art.mainStatKey)) continue;
      list.push(packArtifact(art, list.length, keyToId, request.character.element));
    }
    return list;
  });

  const slotCountsAfterFilter: Record<SlotKey, number> = {
    flower: filteredPacked[0].length,
    plume: filteredPacked[1].length,
    sands: filteredPacked[2].length,
    goblet: filteredPacked[3].length,
    circlet: filteredPacked[4].length,
  };

  let workingSlots = filteredPacked;
  let paretoPrunedPieces = 0;

  if (request.useParetoPruning) {
    const profile = buildDominanceProfile(
      ctx,
      enabledConstraints,
      request.setFilter,
      setTable,
      keyToId,
    );
    workingSlots = filteredPacked.map((slotList) => {
      const pruned = paretoPruneSlot(slotList, profile);
      paretoPrunedPieces += slotList.length - pruned.length;
      return pruned;
    });
  }

  for (let s = 0; s < 5; s++) {
    workingSlots[s].sort((a, b) => heuristicSortScore(b, ctx) - heuristicSortScore(a, ctx));
  }

  const slotCountsAfterPareto: Record<SlotKey, number> = {
    flower: workingSlots[0].length,
    plume: workingSlots[1].length,
    sands: workingSlots[2].length,
    goblet: workingSlots[3].length,
    circlet: workingSlots[4].length,
  };

  if (workingSlots.some((s) => s.length === 0)) {
    return {
      topBuilds: [],
      stats: {
        rawCombinations,
        slotCountsBefore,
        slotCountsAfterFilter,
        slotCountsAfterPareto,
        paretoPrunedPieces,
        evaluatedCombinations: 0,
        validCombinations: 0,
        branchPrunedNodes: 0,
        elapsedMs: performance.now() - t0,
      },
    };
  }

  const [flowers, plumes, sandsList, goblets, circlets] = workingSlots;
  const { suffixMax, suffixMin } = buildSuffixBounds(workingSlots);
  const optSet = computeOptimisticSetBonus(workingSlots, setTable);

  const setMode = request.setFilter.mode;
  const req4Id =
    setMode === '4pc' && request.setFilter.set4Key
      ? (keyToId.get(request.setFilter.set4Key) ?? -1)
      : 0;
  const req2AId =
    setMode === '2pc2pc' && request.setFilter.set2AKey
      ? (keyToId.get(request.setFilter.set2AKey) ?? -1)
      : 0;
  const req2BId =
    setMode === '2pc2pc' && request.setFilter.set2BKey
      ? (keyToId.get(request.setFilter.set2BKey) ?? -1)
      : 0;

  if (req4Id === -1 || req2AId === -1 || req2BId === -1) {
    return {
      topBuilds: [],
      stats: {
        rawCombinations,
        slotCountsBefore,
        slotCountsAfterFilter,
        slotCountsAfterPareto,
        paretoPrunedPieces,
        evaluatedCombinations: 0,
        validCombinations: 0,
        branchPrunedNodes: 0,
        elapsedMs: performance.now() - t0,
      },
    };
  }

  const minHP = getTightestMin(enabledConstraints, 'hp');
  const maxHP = getTightestMax(enabledConstraints, 'hp');
  const minATK = getTightestMin(enabledConstraints, 'atk');
  const maxATK = getTightestMax(enabledConstraints, 'atk');
  const minDEF = getTightestMin(enabledConstraints, 'def');
  const maxDEF = getTightestMax(enabledConstraints, 'def');
  const minEM = getTightestMin(enabledConstraints, 'em');
  const maxEM = getTightestMax(enabledConstraints, 'em');
  const minER = getTightestMin(enabledConstraints, 'er_');
  const maxER = getTightestMax(enabledConstraints, 'er_');
  const minCR = getTightestMin(enabledConstraints, 'cr_');
  const maxCR = getTightestMax(enabledConstraints, 'cr_');
  const minCD = getTightestMin(enabledConstraints, 'cd_');
  const maxCD = getTightestMax(enabledConstraints, 'cd_');
  const hasAnyConstraint = enabledConstraints.length > 0;

  const topK = Math.max(1, request.topK);
  const topScores: number[] = [];
  const topCombos: [PackedArtifact, PackedArtifact, PackedArtifact, PackedArtifact, PackedArtifact][] = [];
  let thresholdScore = -Infinity;

  const baseBag = ctx.baseBag;
  const baseHP = ctx.baseHP;
  const baseATK = ctx.baseATK;
  const baseDEF = ctx.baseDEF;
  const baseElemDmg = ctx.baseElemDmg;
  const isHutao = ctx.isHutao;
  const hutaoERatio = ctx.hutaoERatio;
  const hutaoECap = baseATK * 4;
  const homaRatio = ctx.homaRatio;
  const scarletRatio = ctx.scarletRatio;
  const useBnB = request.useBranchAndBound;

  let evaluatedCombinations = 0;
  let validCombinations = 0;
  let branchPrunedNodes = 0;

  const canBranchSucceed = (
    nextSlot: number,
    curHp: number,
    curHp_: number,
    curAtk: number,
    curAtk_: number,
    curDef: number,
    curDef_: number,
    curEm: number,
    curEr_: number,
    curCr_: number,
    curCd_: number,
    curElem: number,
  ): boolean => {
    const sMax = suffixMax[nextSlot];
    const sMin = suffixMin[nextSlot];

    const ubHp = baseHP * (1 + (curHp_ + sMax.hp_ + optSet.hp_) / 100) + curHp + sMax.hp;
    const ubEm = curEm + sMax.em + optSet.em;
    const ubEr = curEr_ + sMax.er_ + optSet.er_;
    const ubCr = curCr_ + sMax.cr_ + optSet.cr_;
    const ubCd = curCd_ + sMax.cd_;
    const ubDef = baseDEF * (1 + (curDef_ + sMax.def_ + optSet.def_) / 100) + curDef + sMax.def;

    let ubEAtk = 0;
    if (isHutao) {
      const rawE = ubHp * hutaoERatio;
      ubEAtk = rawE > hutaoECap ? hutaoECap : rawE;
    }
    const ubHoma = homaRatio > 0 ? ubHp * homaRatio : 0;
    const ubScarlet = scarletRatio > 0 ? ubEm * scarletRatio : 0;
    const ubAtk =
      baseATK * (1 + (curAtk_ + sMax.atk_ + optSet.atk_) / 100) +
      curAtk +
      sMax.atk +
      ubEAtk +
      ubHoma +
      ubScarlet;

    if (hasAnyConstraint) {
      if (minHP !== -Infinity && ubHp < minHP - 1e-6) return false;
      if (minATK !== -Infinity && ubAtk < minATK - 1e-6) return false;
      if (minDEF !== -Infinity && ubDef < minDEF - 1e-6) return false;
      if (minEM !== -Infinity && ubEm < minEM - 1e-6) return false;
      if (minER !== -Infinity && ubEr < minER - 1e-6) return false;
      if (minCR !== -Infinity && ubCr < minCR - 1e-6) return false;
      if (minCD !== -Infinity && ubCd < minCD - 1e-6) return false;

      const lbHp = baseHP * (1 + (curHp_ + sMin.hp_) / 100) + curHp + sMin.hp;
      if (maxHP !== Infinity && lbHp > maxHP + 1e-6) return false;
      const lbEm = curEm + sMin.em;
      if (maxEM !== Infinity && lbEm > maxEM + 1e-6) return false;
      const lbEr = curEr_ + sMin.er_;
      if (maxER !== Infinity && lbEr > maxER + 1e-6) return false;
      const lbCr = curCr_ + sMin.cr_;
      if (maxCR !== Infinity && lbCr > maxCR + 1e-6) return false;
      const lbCd = curCd_ + sMin.cd_;
      if (maxCD !== Infinity && lbCd > maxCD + 1e-6) return false;
      const lbDef = baseDEF * (1 + (curDef_ + sMin.def_) / 100) + curDef + sMin.def;
      if (maxDEF !== Infinity && lbDef > maxDEF + 1e-6) return false;

      if (maxATK !== Infinity) {
        let lbEAtk = 0;
        if (isHutao) {
          const rawE = lbHp * hutaoERatio;
          lbEAtk = rawE > hutaoECap ? hutaoECap : rawE;
        }
        const lbHoma = homaRatio > 0 ? lbHp * homaRatio : 0;
        const lbScarlet = scarletRatio > 0 ? lbEm * scarletRatio : 0;
        const lbAtk =
          baseATK * (1 + (curAtk_ + sMin.atk_) / 100) +
          curAtk +
          sMin.atk +
          lbEAtk +
          lbHoma +
          lbScarlet;
        if (lbAtk > maxATK + 1e-6) return false;
      }
    }

    if (thresholdScore > -Infinity) {
      const ubBurst =
        baseBag.burst_dmg_ +
        optSet.burst_dmg_ +
        (optSet.canHaveEmblem4 ? Math.min(75, ubEr * 0.25) : 0);
      const ubScore = evaluateScoreNumeric(
        ctx,
        ubHp,
        ubAtk,
        ubDef,
        ubEm,
        ubEr,
        ubCr,
        ubCd,
        curElem + sMax.elem_dmg_ + optSet.elem_dmg_,
        baseBag.na_ca_dmg_ + optSet.na_ca_dmg_,
        baseBag.skill_dmg_ + optSet.skill_dmg_,
        ubBurst,
        baseBag.all_dmg_ + optSet.all_dmg_,
        baseBag.shield_strength_ + optSet.shield_strength_,
        baseBag.reaction_bonus_ + optSet.reaction_bonus_,
      );
      if (ubScore <= thresholdScore + 1e-7) return false;
    }

    return true;
  };

  const canSetFilterSucceed = (
    c4: number,
    c2A: number,
    c2B: number,
    remSlots: number,
  ): boolean => {
    if (setMode === '4pc') {
      if (req4Id > 0) return c4 + remSlots >= 4;
      return true;
    }
    if (setMode === '2pc2pc') {
      if (req2AId > 0 && req2BId > 0 && req2AId !== req2BId) {
        const needA = Math.max(0, 2 - c2A);
        const needB = Math.max(0, 2 - c2B);
        return needA + needB <= remSlots;
      }
      if (req2AId > 0) return c2A + remSlots >= 2;
      if (req2BId > 0) return c2B + remSlots >= 2;
    }
    return true;
  };

  const nF = flowers.length;
  const nP = plumes.length;
  const nS = sandsList.length;
  const nG = goblets.length;
  const nC = circlets.length;
  const setCountsBuf = new Uint8Array(setTable.length);

  for (let iF = 0; iF < nF; iF++) {
    const f = flowers[iF];
    if (onProgress && (iF === 0 || iF % Math.max(1, Math.floor(nF / 20)) === 0)) {
      onProgress({
        percent: Math.round((iF / nF) * 100),
        evaluated: evaluatedCombinations,
        prunedNodes: branchPrunedNodes,
      });
    }

    const fHp = baseBag.hp + f.hp;
    const fHp_ = baseBag.hp_ + f.hp_;
    const fAtk = baseBag.atk + f.atk;
    const fAtk_ = baseBag.atk_ + f.atk_;
    const fDef = baseBag.def + f.def;
    const fDef_ = baseBag.def_ + f.def_;
    const fEm = baseBag.em + f.em;
    const fEr_ = baseBag.er_ + f.er_;
    const fCr_ = baseBag.cr_ + f.cr_;
    const fCd_ = baseBag.cd_ + f.cd_;
    const fElem = baseElemDmg + f.elem_dmg_;

    const c4F = req4Id > 0 && f.setId === req4Id ? 1 : 0;
    const c2AF = req2AId > 0 && f.setId === req2AId ? 1 : 0;
    const c2BF = req2BId > 0 && f.setId === req2BId ? 1 : 0;

    for (let iP = 0; iP < nP; iP++) {
      const p = plumes[iP];
      const c4P = c4F + (req4Id > 0 && p.setId === req4Id ? 1 : 0);
      const c2AP = c2AF + (req2AId > 0 && p.setId === req2AId ? 1 : 0);
      const c2BP = c2BF + (req2BId > 0 && p.setId === req2BId ? 1 : 0);
      if (setMode !== 'any' && !canSetFilterSucceed(c4P, c2AP, c2BP, 3)) {
        branchPrunedNodes += nS * nG * nC;
        continue;
      }

      const pHp = fHp + p.hp;
      const pHp_ = fHp_ + p.hp_;
      const pAtk = fAtk + p.atk;
      const pAtk_ = fAtk_ + p.atk_;
      const pDef = fDef + p.def;
      const pDef_ = fDef_ + p.def_;
      const pEm = fEm + p.em;
      const pEr_ = fEr_ + p.er_;
      const pCr_ = fCr_ + p.cr_;
      const pCd_ = fCd_ + p.cd_;
      const pElem = fElem + p.elem_dmg_;

      if (
        useBnB &&
        !canBranchSucceed(2, pHp, pHp_, pAtk, pAtk_, pDef, pDef_, pEm, pEr_, pCr_, pCd_, pElem)
      ) {
        branchPrunedNodes += nS * nG * nC;
        continue;
      }

      for (let iS = 0; iS < nS; iS++) {
        const s = sandsList[iS];
        const c4S = c4P + (req4Id > 0 && s.setId === req4Id ? 1 : 0);
        const c2AS = c2AP + (req2AId > 0 && s.setId === req2AId ? 1 : 0);
        const c2BS = c2BP + (req2BId > 0 && s.setId === req2BId ? 1 : 0);
        if (setMode !== 'any' && !canSetFilterSucceed(c4S, c2AS, c2BS, 2)) {
          branchPrunedNodes += nG * nC;
          continue;
        }

        const sHp = pHp + s.hp;
        const sHp_ = pHp_ + s.hp_;
        const sAtk = pAtk + s.atk;
        const sAtk_ = pAtk_ + s.atk_;
        const sDef = pDef + s.def;
        const sDef_ = pDef_ + s.def_;
        const sEm = pEm + s.em;
        const sEr_ = pEr_ + s.er_;
        const sCr_ = pCr_ + s.cr_;
        const sCd_ = pCd_ + s.cd_;
        const sElem = pElem + s.elem_dmg_;

        if (
          useBnB &&
          !canBranchSucceed(3, sHp, sHp_, sAtk, sAtk_, sDef, sDef_, sEm, sEr_, sCr_, sCd_, sElem)
        ) {
          branchPrunedNodes += nG * nC;
          continue;
        }

        for (let iG = 0; iG < nG; iG++) {
          const g = goblets[iG];
          const c4G = c4S + (req4Id > 0 && g.setId === req4Id ? 1 : 0);
          const c2AG = c2AS + (req2AId > 0 && g.setId === req2AId ? 1 : 0);
          const c2BG = c2BS + (req2BId > 0 && g.setId === req2BId ? 1 : 0);
          if (setMode !== 'any' && !canSetFilterSucceed(c4G, c2AG, c2BG, 1)) {
            branchPrunedNodes += nC;
            continue;
          }

          const gHp = sHp + g.hp;
          const gHp_ = sHp_ + g.hp_;
          const gAtk = sAtk + g.atk;
          const gAtk_ = sAtk_ + g.atk_;
          const gDef = sDef + g.def;
          const gDef_ = sDef_ + g.def_;
          const gEm = sEm + g.em;
          const gEr_ = sEr_ + g.er_;
          const gCr_ = sCr_ + g.cr_;
          const gCd_ = sCd_ + g.cd_;
          const gElem = sElem + g.elem_dmg_;

          if (
            useBnB &&
            !canBranchSucceed(4, gHp, gHp_, gAtk, gAtk_, gDef, gDef_, gEm, gEr_, gCr_, gCd_, gElem)
          ) {
            branchPrunedNodes += nC;
            continue;
          }

          const sidF = f.setId;
          const sidP = p.setId;
          const sidS = s.setId;
          const sidG = g.setId;

          for (let iC = 0; iC < nC; iC++) {
            const c = circlets[iC];
            const sidC = c.setId;

            if (setMode !== 'any') {
              if (setMode === '4pc') {
                if (req4Id > 0) {
                  if (c4G + (sidC === req4Id ? 1 : 0) < 4) continue;
                } else {
                  if (sidF > 0) setCountsBuf[sidF]++;
                  if (sidP > 0) setCountsBuf[sidP]++;
                  if (sidS > 0) setCountsBuf[sidS]++;
                  if (sidG > 0) setCountsBuf[sidG]++;
                  if (sidC > 0) setCountsBuf[sidC]++;
                  const hasAny4 =
                    (sidF > 0 && setCountsBuf[sidF] >= 4) ||
                    (sidP > 0 && setCountsBuf[sidP] >= 4);
                  setCountsBuf[sidF] = 0;
                  setCountsBuf[sidP] = 0;
                  setCountsBuf[sidS] = 0;
                  setCountsBuf[sidG] = 0;
                  setCountsBuf[sidC] = 0;
                  if (!hasAny4) continue;
                }
              } else if (setMode === '2pc2pc') {
                if (req2AId > 0 && req2BId > 0 && req2AId !== req2BId) {
                  if (c2AG + (sidC === req2AId ? 1 : 0) < 2) continue;
                  if (c2BG + (sidC === req2BId ? 1 : 0) < 2) continue;
                } else {
                  if (sidF > 0) setCountsBuf[sidF]++;
                  if (sidP > 0) setCountsBuf[sidP]++;
                  if (sidS > 0) setCountsBuf[sidS]++;
                  if (sidG > 0) setCountsBuf[sidG]++;
                  if (sidC > 0) setCountsBuf[sidC]++;
                  let twoCount = 0;
                  const okReqA = req2AId === 0 || setCountsBuf[req2AId] >= 2;
                  const okReqB = req2BId === 0 || setCountsBuf[req2BId] >= 2;
                  if (sidF > 0 && setCountsBuf[sidF] >= 2) {
                    twoCount++;
                    setCountsBuf[sidF] = 0;
                  }
                  if (sidP > 0 && setCountsBuf[sidP] >= 2) {
                    twoCount++;
                    setCountsBuf[sidP] = 0;
                  }
                  if (sidS > 0 && setCountsBuf[sidS] >= 2) {
                    twoCount++;
                    setCountsBuf[sidS] = 0;
                  }
                  if (sidG > 0 && setCountsBuf[sidG] >= 2) {
                    twoCount++;
                    setCountsBuf[sidG] = 0;
                  }
                  if (sidC > 0 && setCountsBuf[sidC] >= 2) {
                    twoCount++;
                    setCountsBuf[sidC] = 0;
                  }
                  setCountsBuf[sidF] = 0;
                  setCountsBuf[sidP] = 0;
                  setCountsBuf[sidS] = 0;
                  setCountsBuf[sidG] = 0;
                  setCountsBuf[sidC] = 0;
                  if (!okReqA || !okReqB || twoCount < 2) continue;
                }
              }
            }

            evaluatedCombinations++;

            if (sidF > 0) setCountsBuf[sidF]++;
            if (sidP > 0) setCountsBuf[sidP]++;
            if (sidS > 0) setCountsBuf[sidS]++;
            if (sidG > 0) setCountsBuf[sidG]++;
            if (sidC > 0) setCountsBuf[sidC]++;

            let bHp_ = 0;
            let bAtk_ = 0;
            let bDef_ = 0;
            let bEm = 0;
            let bEr_ = 0;
            let bCr_ = 0;
            let bElem = 0;
            let bNaCa = 0;
            let bSkill = 0;
            let bBurst = 0;
            let bAll = 0;
            let bShield = 0;
            let bReact = 0;
            let hasEmblem4 = false;

            const applySetId = (sid: number) => {
              if (sid === 0) return;
              const cnt = setCountsBuf[sid];
              if (cnt >= 2) {
                const entry = setTable[sid];
                bHp_ += entry.b2_hp_;
                bAtk_ += entry.b2_atk_;
                bDef_ += entry.b2_def_;
                bEm += entry.b2_em;
                bEr_ += entry.b2_er_;
                bElem += entry.b2_elem;
                bNaCa += entry.b2_naca;
                bSkill += entry.b2_skill;
                bBurst += entry.b2_burst;
                bAll += entry.b2_all;
                bShield += entry.b2_shield;
                if (cnt >= 4) {
                  bAtk_ += entry.b4_atk_;
                  bDef_ += entry.b4_def_;
                  bEm += entry.b4_em;
                  bCr_ += entry.b4_cr_;
                  bElem += entry.b4_elem;
                  bNaCa += entry.b4_naca;
                  bSkill += entry.b4_skill;
                  bBurst += entry.b4_burst;
                  bAll += entry.b4_all;
                  bShield += entry.b4_shield;
                  bReact += entry.b4_react;
                  if (entry.b4_emblem) hasEmblem4 = true;
                }
              }
              setCountsBuf[sid] = 0;
            };

            applySetId(sidF);
            applySetId(sidP);
            applySetId(sidS);
            applySetId(sidG);
            applySetId(sidC);

            const totalHP = baseHP * (1 + (gHp_ + c.hp_ + bHp_) / 100) + gHp + c.hp;
            if (hasAnyConstraint && (totalHP < minHP - 1e-6 || totalHP > maxHP + 1e-6)) continue;

            const totalDEF = baseDEF * (1 + (gDef_ + c.def_ + bDef_) / 100) + gDef + c.def;
            if (hasAnyConstraint && (totalDEF < minDEF - 1e-6 || totalDEF > maxDEF + 1e-6)) continue;

            const totalEM = gEm + c.em + bEm;
            if (hasAnyConstraint && (totalEM < minEM - 1e-6 || totalEM > maxEM + 1e-6)) continue;

            const totalER = gEr_ + c.er_ + bEr_;
            if (hasAnyConstraint && (totalER < minER - 1e-6 || totalER > maxER + 1e-6)) continue;

            const totalCR = gCr_ + c.cr_ + bCr_;
            if (hasAnyConstraint && (totalCR < minCR - 1e-6 || totalCR > maxCR + 1e-6)) continue;

            const totalCD = gCd_ + c.cd_;
            if (hasAnyConstraint && (totalCD < minCD - 1e-6 || totalCD > maxCD + 1e-6)) continue;

            let eAtk = 0;
            if (isHutao) {
              const rawE = totalHP * hutaoERatio;
              eAtk = rawE > hutaoECap ? hutaoECap : rawE;
            }
            const homaAtk = homaRatio > 0 ? totalHP * homaRatio : 0;
            const scarletAtk = scarletRatio > 0 ? totalEM * scarletRatio : 0;
            const totalATK =
              baseATK * (1 + (gAtk_ + c.atk_ + bAtk_) / 100) +
              gAtk +
              c.atk +
              eAtk +
              homaAtk +
              scarletAtk;

            if (hasAnyConstraint && (totalATK < minATK - 1e-6 || totalATK > maxATK + 1e-6)) continue;

            validCombinations++;

            const burstDmg =
              baseBag.burst_dmg_ + bBurst + (hasEmblem4 ? Math.min(75, totalER * 0.25) : 0);

            const score = evaluateScoreNumeric(
              ctx,
              totalHP,
              totalATK,
              totalDEF,
              totalEM,
              totalER,
              totalCR,
              totalCD,
              gElem + c.elem_dmg_ + bElem,
              baseBag.na_ca_dmg_ + bNaCa,
              baseBag.skill_dmg_ + bSkill,
              burstDmg,
              baseBag.all_dmg_ + bAll,
              baseBag.shield_strength_ + bShield,
              baseBag.reaction_bonus_ + bReact,
            );

            if (score > thresholdScore) {
              let pos = topScores.length;
              while (pos > 0 && topScores[pos - 1] < score) {
                pos--;
              }
              topScores.splice(pos, 0, score);
              topCombos.splice(pos, 0, [f, p, s, g, c]);
              if (topScores.length > topK) {
                topScores.pop();
                topCombos.pop();
              }
              if (topScores.length === topK) {
                thresholdScore = topScores[topK - 1];
              }
            }
          }
        }
      }
    }
  }

  const topBuilds: BuildCandidate[] = topCombos.map((combo) => {
    const arts: [Artifact, Artifact, Artifact, Artifact, Artifact] = [
      combo[0].artifact,
      combo[1].artifact,
      combo[2].artifact,
      combo[3].artifact,
      combo[4].artifact,
    ];
    return {
      artifacts: arts,
      evaluation: evaluateBuild(
        request.character,
        request.objectiveId,
        request.combat,
        arts,
        request.showcaseRoster,
      ),
    };
  });

  if (onProgress) {
    onProgress({
      percent: 100,
      evaluated: evaluatedCombinations,
      prunedNodes: branchPrunedNodes,
    });
  }

  const stats: OptimizationStats = {
    rawCombinations,
    slotCountsBefore,
    slotCountsAfterFilter,
    slotCountsAfterPareto,
    paretoPrunedPieces,
    evaluatedCombinations,
    validCombinations,
    branchPrunedNodes,
    elapsedMs: performance.now() - t0,
  };

  return { topBuilds, stats };
}

function getTightestMin(
  constraints: readonly StatConstraint[],
  stat: StatConstraint['stat'],
): number {
  let minVal = -Infinity;
  for (const c of constraints) {
    if (c.enabled && c.stat === stat && c.op === '>=' && c.value > minVal) {
      minVal = c.value;
    }
  }
  return minVal;
}

function getTightestMax(
  constraints: readonly StatConstraint[],
  stat: StatConstraint['stat'],
): number {
  let maxVal = Infinity;
  for (const c of constraints) {
    if (c.enabled && c.stat === stat && c.op === '<=' && c.value < maxVal) {
      maxVal = c.value;
    }
  }
  return maxVal;
}
