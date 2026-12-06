import { buildStaticContext, evaluateBuild } from './calculator';
import type {
  ActiveCharacterProfile,
  Artifact,
  CombatConfig,
  EvaluationBreakdown,
  ObjectiveId,
  StatKey,
} from './types';

export interface SubstatRollMeta {
  key: StatKey;
  label: string;
  shortLabel: string;
  avgRoll: number; // Standard 5★ average substat roll value
  isPercent: boolean;
  color: string;
}

export const STANDARD_SUBSTAT_ROLLS: Record<
  'cr_' | 'cd_' | 'atk_' | 'hp_' | 'def_' | 'em' | 'er_' | 'atk' | 'hp' | 'def',
  SubstatRollMeta
> = {
  cr_: {
    key: 'cr_',
    label: '暴击率',
    shortLabel: '暴击',
    avgRoll: 3.3,
    isPercent: true,
    color: '#d97706', // Warm amber/gold
  },
  cd_: {
    key: 'cd_',
    label: '暴击伤害',
    shortLabel: '暴伤',
    avgRoll: 6.6,
    isPercent: true,
    color: '#dc2626', // Crimson red
  },
  atk_: {
    key: 'atk_',
    label: '攻击力%',
    shortLabel: '大攻击',
    avgRoll: 4.95,
    isPercent: true,
    color: '#ea580c', // Deep orange
  },
  hp_: {
    key: 'hp_',
    label: '生命值%',
    shortLabel: '大生命',
    avgRoll: 4.95,
    isPercent: true,
    color: '#16a34a', // Emerald green
  },
  def_: {
    key: 'def_',
    label: '防御力%',
    shortLabel: '大防御',
    avgRoll: 6.2,
    isPercent: true,
    color: '#ca8a04', // Geo ochre
  },
  em: {
    key: 'em',
    label: '元素精通',
    shortLabel: '精通',
    avgRoll: 19.8,
    isPercent: false,
    color: '#0d9488', // Teal
  },
  er_: {
    key: 'er_',
    label: '元素充能%',
    shortLabel: '充能',
    avgRoll: 5.5,
    isPercent: true,
    color: '#7c3aed', // Electro violet
  },
  atk: {
    key: 'atk',
    label: '小攻击',
    shortLabel: '小攻击',
    avgRoll: 16.5,
    isPercent: false,
    color: '#9a3412',
  },
  hp: {
    key: 'hp',
    label: '小生命',
    shortLabel: '小生命',
    avgRoll: 253.9,
    isPercent: false,
    color: '#15803d',
  },
  def: {
    key: 'def',
    label: '小防御',
    shortLabel: '小防御',
    avgRoll: 19.7,
    isPercent: false,
    color: '#854d0e',
  },
};

export interface StatGainSeries {
  key: StatKey;
  label: string;
  shortLabel: string;
  avgRoll: number;
  isPercent: boolean;
  color: string;
  /** Relative gain (%) for +0, +1, ..., +maxRolls standard substat rolls */
  gainsPct: number[];
  /** Absolute score delta for +1 standard substat roll */
  oneRollDelta: number;
  /** Relative gain (%) for +1 standard substat roll */
  oneRollPct: number;
  /** Normalized share (%) among all tracked stats for +1 roll */
  oneRollSharePct: number;
  /** How many standard substat rolls of this stat exist on current 5 artifacts (substats only) */
  currentSubRolls: number;
  /** Whether this stat hits a hard cap (e.g. Crit Rate >= 100% or Emblem ER cap) */
  isCapped: boolean;
}

export interface DiagnosisInsight {
  tone: 'info' | 'tip' | 'warn';
  title: string;
  detail: string;
}

export interface StatGainAnalysis {
  baseScore: number;
  maxRolls: number;
  series: StatGainSeries[];
  totalEffectiveSubRolls: number;
  insights: DiagnosisInsight[];
}

type TrackableKey = keyof typeof STANDARD_SUBSTAT_ROLLS;

function pickCandidateStats(
  character: ActiveCharacterProfile,
  objectiveId: ObjectiveId,
  combat: CombatConfig,
  evaluation: EvaluationBreakdown,
  showcaseRoster: readonly ActiveCharacterProfile[],
): TrackableKey[] {
  const ctx = buildStaticContext(character, objectiveId, combat, showcaseRoster);
  const hasEmblem4 = evaluation.activeSets.some(
    (s) => s.setKey === 'EmblemOfSeveredFate' && s.count === 4,
  );

  // Pure stat maximization objectives
  if (
    objectiveId === 'universal_max_hp' ||
    objectiveId === 'zhongli_max_hp' ||
    objectiveId === 'zhongli_shield'
  ) {
    return ['hp_', 'hp'];
  }
  if (objectiveId === 'universal_max_atk') {
    const list: TrackableKey[] = ['atk_', 'atk'];
    if (ctx.isHutao || ctx.homaRatio > 0) list.push('hp_');
    if (ctx.scarletRatio > 0) list.push('em');
    return list;
  }
  if (objectiveId === 'universal_max_def') {
    return ['def_', 'def'];
  }
  if (objectiveId === 'universal_max_em') {
    return ['em'];
  }
  if (objectiveId === 'universal_max_er') {
    return ['er_'];
  }

  // Bespoke Zhongli / Hu Tao damage objectives
  if (objectiveId === 'zhongli_burst') {
    const list: TrackableKey[] = ['cr_', 'cd_', 'hp_', 'atk_'];
    if (hasEmblem4) list.push('er_');
    return list;
  }
  if (
    objectiveId === 'hutao_ca_vape' ||
    objectiveId === 'hutao_q_vape' ||
    objectiveId === 'hutao_ca_crit'
  ) {
    const list: TrackableKey[] =
      objectiveId === 'hutao_ca_crit'
        ? ['cd_', 'hp_', 'em', 'atk_']
        : ['cr_', 'cd_', 'hp_', 'em', 'atk_'];
    if (objectiveId === 'hutao_q_vape' && hasEmblem4) list.push('er_');
    return list;
  }
  if (objectiveId === 'hutao_ca_raw') {
    const list: TrackableKey[] = ['cr_', 'cd_', 'hp_', 'atk_'];
    if (ctx.scarletRatio > 0) list.push('em');
    return list;
  }

  // Real character skills & universal DPS
  const list: TrackableKey[] = ['cr_', 'cd_'];
  if (ctx.skillScaling === 'hp') {
    list.push('hp_', 'hp');
  } else if (ctx.skillScaling === 'def') {
    list.push('def_', 'def');
  } else {
    list.push('atk_');
    if (ctx.isHutao || ctx.homaRatio > 0) list.push('hp_');
    else list.push('atk');
  }

  if (ctx.reactionMode !== 'none' || ctx.scarletRatio > 0) {
    list.push('em');
  }
  if (hasEmblem4 && (ctx.skillSlot === 'Q' || ctx.skillSlot === null)) {
    list.push('er_');
  }

  return Array.from(new Set(list));
}

function countSubstatRolls(artifacts: readonly Artifact[], key: TrackableKey): number {
  const avg = STANDARD_SUBSTAT_ROLLS[key].avgRoll;
  if (avg <= 0) return 0;
  let total = 0;
  for (const art of artifacts) {
    for (const sub of art.substats) {
      if (sub.key === key) {
        total += sub.value;
      }
    }
  }
  return total / avg;
}

export function computeStatGainAnalysis(
  character: ActiveCharacterProfile,
  objectiveId: ObjectiveId,
  combat: CombatConfig,
  artifacts: readonly Artifact[],
  evaluation: EvaluationBreakdown,
  showcaseRoster: readonly ActiveCharacterProfile[] = [],
  maxRolls = 7,
): StatGainAnalysis {
  const baseScore = evaluation.score;
  const candidateKeys = pickCandidateStats(
    character,
    objectiveId,
    combat,
    evaluation,
    showcaseRoster,
  );

  const rawSeries: StatGainSeries[] = [];

  for (const key of candidateKeys) {
    const meta = STANDARD_SUBSTAT_ROLLS[key];
    const gainsPct: number[] = [0];
    let oneRollDelta = 0;

    for (let k = 1; k <= maxRolls; k++) {
      const virtualPiece: Artifact = {
        id: `__stat_gain_${key}_${k}`,
        setKey: 'Other',
        slotKey: 'flower',
        level: 20,
        rarity: 5,
        mainStatKey: key,
        mainStatValue: meta.avgRoll * k,
        substats: [],
        source: 'manual',
      };
      const nextEval = evaluateBuild(
        character,
        objectiveId,
        combat,
        [...artifacts, virtualPiece],
        showcaseRoster,
      );
      const delta = nextEval.score - baseScore;
      const pct = baseScore > 1e-6 ? (delta / baseScore) * 100 : 0;
      gainsPct.push(pct);
      if (k === 1) oneRollDelta = delta;
    }

    const oneRollPct = gainsPct[1] ?? 0;
    const isCapped =
      (key === 'cr_' && evaluation.stats.cr_ >= 99.95) ||
      (key === 'er_' && evaluation.stats.er_ >= 300) ||
      (oneRollPct <= 1e-4 && (gainsPct[maxRolls] ?? 0) <= 1e-4);

    // Keep crit rate even if capped (crucial diagnostic info!), skip completely irrelevant 0-gain secondary flat stats
    if (key !== 'cr_' && (gainsPct[maxRolls] ?? 0) <= 1e-4) {
      continue;
    }

    rawSeries.push({
      key,
      label: meta.label,
      shortLabel: meta.shortLabel,
      avgRoll: meta.avgRoll,
      isPercent: meta.isPercent,
      color: meta.color,
      gainsPct,
      oneRollDelta,
      oneRollPct,
      oneRollSharePct: 0,
      currentSubRolls: countSubstatRolls(artifacts, key),
      isCapped,
    });
  }

  // Sort by +1 roll gain descending (most valuable stat first!)
  rawSeries.sort((a, b) => b.oneRollPct - a.oneRollPct);

  const sumOneRoll = rawSeries.reduce((acc, s) => acc + Math.max(0, s.oneRollPct), 0);
  for (const s of rawSeries) {
    s.oneRollSharePct = sumOneRoll > 1e-6 ? (Math.max(0, s.oneRollPct) / sumOneRoll) * 100 : 0;
  }

  // Count effective substat rolls across primary (non-flat unless pure stat goal) stats
  const isPureStatObj =
    objectiveId === 'universal_max_hp' ||
    objectiveId === 'zhongli_max_hp' ||
    objectiveId === 'zhongli_shield' ||
    objectiveId === 'universal_max_atk' ||
    objectiveId === 'universal_max_def' ||
    objectiveId === 'universal_max_em' ||
    objectiveId === 'universal_max_er';

  const effectiveRollKeys = rawSeries.filter((s) =>
    isPureStatObj ? true : s.key !== 'atk' && s.key !== 'hp' && s.key !== 'def',
  );
  const totalEffectiveSubRolls = effectiveRollKeys.reduce((acc, s) => acc + s.currentSubRolls, 0);

  // Build actionable human-friendly diagnosis insights
  const insights: DiagnosisInsight[] = [];
  const top1 = rawSeries[0];
  const top2 = rawSeries[1];

  if (top1 && top1.oneRollPct > 0.01) {
    const rollUnit = top1.isPercent ? `+${top1.avgRoll}%` : `+${top1.avgRoll}`;
    const secondText =
      top2 && top2.oneRollPct > 0.01
        ? `；其次是「${top2.label}」（每条 +${top2.oneRollPct.toFixed(2)}%）`
        : '';
    insights.push({
      tone: 'tip',
      title: `当前最缺词条：${top1.label}`,
      detail: `每多歪 1 条标准「${top1.label} (${rollUnit})」可带来 +${top1.oneRollPct.toFixed(2)}% 提升${secondText}。`,
    });
  }

  const crSeries = rawSeries.find((s) => s.key === 'cr_');
  const cdSeries = rawSeries.find((s) => s.key === 'cd_');

  if (crSeries) {
    const combatCR = evaluation.stats.cr_;
    const maxUsefulPanel = evaluation.stats.maxUsefulPanelCr_;
    if (combatCR >= 99.5) {
      insights.push({
        tone: 'warn',
        title: '实战暴击率已满（100%）',
        detail:
          evaluation.stats.combatBonusCr_ > 0.05
            ? `当前配队/套装已提供 +${evaluation.stats.combatBonusCr_.toFixed(1)}% 隐藏暴击（面板满暴线 ${maxUsefulPanel.toFixed(1)}%），继续堆暴击收益为 0%，建议将多余暴击换为暴伤或核心主属性。`
            : '实战暴击率已达上限，继续堆暴击收益为 0%，优先替换为暴击伤害或核心主属性。',
      });
    } else if (combatCR >= 93 && crSeries.gainsPct[3] - crSeries.gainsPct[1] < (cdSeries?.oneRollPct ?? 99)) {
      const needRolls = Math.max(1, Math.ceil((100 - combatCR) / 3.3));
      insights.push({
        tone: 'info',
        title: `距离满暴仅差 ${(100 - combatCR).toFixed(1)}%（约 ${needRolls} 条暴击）`,
        detail: `再补 ${needRolls} 条暴击即达 100% 满暴，曲线随后趋平；后续强化重心应转向「${cdSeries?.label ?? '暴击伤害'}」与核心属性。`,
      });
    } else if (cdSeries && crSeries.oneRollPct > cdSeries.oneRollPct * 1.18) {
      const ratio = ((crSeries.oneRollPct / Math.max(0.01, cdSeries.oneRollPct) - 1) * 100).toFixed(0);
      insights.push({
        tone: 'warn',
        title: '双爆配比偏低暴击',
        detail: `当前实战暴击 ${combatCR.toFixed(1)}% / 暴伤 ${evaluation.stats.cd_.toFixed(1)}%，同等词条下补暴击收益比补暴伤高约 +${ratio}%，建议优先补暴击率。`,
      });
    } else if (cdSeries && cdSeries.oneRollPct > crSeries.oneRollPct * 1.18) {
      const ratio = ((cdSeries.oneRollPct / Math.max(0.01, crSeries.oneRollPct) - 1) * 100).toFixed(0);
      insights.push({
        tone: 'info',
        title: '双爆配比偏低暴伤',
        detail: `当前实战暴击 ${combatCR.toFixed(1)}% 较为充足，同等词条下补暴击伤害的收益比暴击高约 +${ratio}%。`,
      });
    }
  }

  // Highlight if EM or main stat (%ATK / %HP / %DEF) is beating Crit!
  if (top1 && top1.key === 'em' && cdSeries && top1.oneRollPct > cdSeries.oneRollPct) {
    insights.push({
      tone: 'info',
      title: '反应精通乘区回报极高',
      detail: `当前增幅反应下，1 条精通 (+19.8) 收益已超过双爆词条，刷圣遗物时可优先关注高精通副词条或精通沙。`,
    });
  } else if (
    top1 &&
    (top1.key === 'atk_' || top1.key === 'hp_' || top1.key === 'def_') &&
    cdSeries &&
    top1.oneRollPct > cdSeries.oneRollPct * 1.05
  ) {
    insights.push({
      tone: 'info',
      title: `${top1.label}收益已反超双爆`,
      detail: `当前面板双爆充足但基础乘区偏低，1 条「${top1.label}」提升高于 1 条暴伤，挑选胚子时不要只看双爆分！`,
    });
  }

  return {
    baseScore,
    maxRolls,
    series: rawSeries,
    totalEffectiveSubRolls,
    insights,
  };
}
