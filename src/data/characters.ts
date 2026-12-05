import {
  ELEMENT_DMG_STAT,
  ELEMENT_LABELS,
  type ActiveCharacterProfile,
  type CombatConfig,
  type ObjectiveDefinition,
  type ObjectiveId,
  type StatConstraint,
} from '../engine/types';
import { getDefaultTeamForCharacter } from './teammates';

export const ZHONGLI_E_SHIELD_TABLE: Record<number, { base: number; hpPct: number }> = {
  1: { base: 1232, hpPct: 0.128 },
  6: { base: 1951, hpPct: 0.1792 },
  7: { base: 2126, hpPct: 0.192 },
  8: { base: 2311, hpPct: 0.2048 },
  9: { base: 2506, hpPct: 0.2176 },
  10: { base: 2712, hpPct: 0.2304 },
  11: { base: 2929, hpPct: 0.2432 },
  12: { base: 3156, hpPct: 0.256 },
  13: { base: 3395, hpPct: 0.272 },
};

export const ZHONGLI_Q_TABLE: Record<number, number> = {
  1: 4.0108,
  6: 6.3968,
  7: 7.0496,
  8: 7.7024,
  9: 8.3468,
  10: 8.9968,
  11: 9.6468,
  12: 10.2968,
  13: 10.8408,
};

export const HUTAO_CA_TABLE: Record<number, number> = {
  1: 1.3596,
  6: 1.8695,
  7: 2.0086,
  8: 2.1476,
  9: 2.2867,
  10: 2.4257,
  11: 2.5648,
};

export const HUTAO_E_HP_TO_ATK_TABLE: Record<number, number> = {
  1: 0.0384,
  6: 0.0506,
  7: 0.0536,
  8: 0.0566,
  9: 0.0596,
  10: 0.0626,
  11: 0.0655,
  12: 0.0685,
  13: 0.0715,
};

export const HUTAO_Q_LOW_HP_TABLE: Record<number, number> = {
  1: 3.7909,
  6: 4.9616,
  7: 5.2648,
  8: 5.568,
  9: 5.8712,
  10: 6.1744,
  11: 6.4776,
  12: 6.7808,
  13: 7.084,
};

export const HUTAO_Q_HIGH_HP_TABLE: Record<number, number> = {
  1: 3.0327,
  6: 3.9693,
  7: 4.2118,
  8: 4.4544,
  9: 4.697,
  10: 4.9395,
  11: 5.1821,
  12: 5.4246,
  13: 5.6672,
};

const HP_DPS_NAMES = new Set(['那维莱特', '夜兰', '芙宁娜', '玛拉妮', '珊瑚宫心海']);
const HP_SUPPORT_NAMES = new Set([
  '钟离',
  '妮露',
  '白术',
  '迪奥娜',
  '莱依拉',
  '瑶瑶',
  '希格雯',
  '夏沃蕾',
  '沃雅妮莎',
]);
const DEF_DPS_NAMES = new Set(['荒泷一斗', '千织', '阿贝多', '诺艾尔', '兹白', '莉奈娅']);
const DEF_SUPPORT_NAMES = new Set(['希诺宁', '云堇', '五郎', '卡齐娜']);
const EM_SUPPORT_NAMES = new Set(['枫原万叶', '纳西妲', '砂糖', '久岐忍', '茜特菈莉', '蓝砚']);
const LUNAR_STAR_DIRECT_NAMES = new Set(['桑多涅', '奥黛塔', '兹白', '莉奈娅']);
const AMP_REACTION_DPS_NAMES = new Set([
  '胡桃',
  '阿蕾奇诺',
  '玛薇卡',
  '香菱',
  '宵宫',
  '林尼',
  '迪卢克',
  '可莉',
  '嘉明',
  '玛拉妮',
  '达达利亚',
  '甘雨',
  '莱欧斯利',
]);

export function getObjectivesForCharacter(char: ActiveCharacterProfile): ObjectiveDefinition[] {
  const elemDmgKey = ELEMENT_DMG_STAT[char.element];
  const elemLabel = ELEMENT_LABELS[char.element];
  const list: ObjectiveDefinition[] = [];

  // Specialized objectives when character has bespoke kit modeling
  if (char.specializedProfile === 'hutao') {
    list.push(
      {
        id: 'hutao_ca_vape',
        name: '开E重击 · 蒸发期望伤害',
        shortName: '重击蒸发期望',
        description: '胡桃专属模型：统筹生命转攻击(含400%白字上限)、双爆、精通蒸发1.5x与半血火伤。',
        unit: '伤害',
        relevantStats: ['hp', 'hp_', 'atk', 'atk_', 'em', 'cr_', 'cd_', 'pyro_dmg_'],
      },
      {
        id: 'hutao_ca_raw',
        name: '开E重击 · 纯火期望伤害',
        shortName: '重击纯火期望',
        description: '胡桃专属模型：不触发蒸发反应时的开E重击期望伤害。',
        unit: '伤害',
        relevantStats: ['hp', 'hp_', 'atk', 'atk_', 'cr_', 'cd_', 'pyro_dmg_'],
      },
      {
        id: 'hutao_q_vape',
        name: '安神秘法 (Q) · 蒸发期望伤害',
        shortName: 'Q蒸发期望',
        description: '开E状态下元素爆发触发 1.5x 蒸发反应的期望伤害。',
        unit: '伤害',
        relevantStats: ['hp', 'hp_', 'atk', 'atk_', 'em', 'cr_', 'cd_', 'pyro_dmg_', 'er_'],
      },
      {
        id: 'hutao_ca_crit',
        name: '开E重击 · 蒸发暴击大数字',
        shortName: '蒸发暴击',
        description: '最大化单次重击蒸发暴击伤害，建议搭配暴击率下限阈值使用。',
        unit: '伤害',
        relevantStats: ['hp', 'hp_', 'atk', 'atk_', 'em', 'cd_', 'pyro_dmg_'],
      },
    );
  } else if (char.specializedProfile === 'zhongli') {
    list.push(
      {
        id: 'zhongli_shield',
        name: '玉璋护盾等效吸收量',
        shortName: '护盾吸收量',
        description: '钟离专属模型：综合生命上限、护盾强效（千岩4/逆飞2/受击层数）与岩盾150%全吸收。',
        unit: '护盾',
        relevantStats: ['hp', 'hp_'],
      },
      {
        id: 'zhongli_max_hp',
        name: '最大生命值（纯盾辅）',
        shortName: '最大生命',
        description: '纯粹最大化角色生命值上限，可配合充能/暴击阈值约束。',
        unit: 'HP',
        relevantStats: ['hp', 'hp_'],
      },
      {
        id: 'zhongli_burst',
        name: '天星 (Q) 期望伤害',
        shortName: '天星期望',
        description: '副C向：计入大招倍率与固有天赋 33% 生命值转化岩伤，平衡生命、双爆与攻击。',
        unit: '伤害',
        relevantStats: ['hp', 'hp_', 'atk', 'atk_', 'cr_', 'cd_', 'geo_dmg_', 'er_'],
      },
    );
  }

  // Universal objectives available for ALL imported showcase characters
  list.push(
    {
      id: 'universal_atk_dps',
      name: `攻击倍率 · ${elemLabel}伤期望输出`,
      shortName: `${elemLabel}伤期望(攻)`,
      description: `通用攻击主C/副C模型：综合攻击力、双爆、${elemLabel}元素伤害加成、套装与可选增幅反应（蒸发/融化）。`,
      unit: '伤害',
      relevantStats: ['atk', 'atk_', 'cr_', 'cd_', elemDmgKey, 'em'],
    },
    {
      id: 'universal_hp_dps',
      name: `生命倍率 · ${elemLabel}伤期望输出`,
      shortName: `${elemLabel}伤期望(生)`,
      description: `生命主C/副C模型（如那维莱特/夜兰/芙宁娜/玛拉妮）：综合生命上限、双爆、${elemLabel}伤与可选反应。`,
      unit: '伤害',
      relevantStats: ['hp', 'hp_', 'cr_', 'cd_', elemDmgKey, 'em'],
    },
    {
      id: 'universal_def_dps',
      name: `防御倍率 · ${elemLabel}伤期望输出`,
      shortName: `${elemLabel}伤期望(防)`,
      description: `防御倍率角色模型（如一斗/千织/阿贝多/诺艾尔）：综合防御力、双爆与${elemLabel}元素伤害加成。`,
      unit: '伤害',
      relevantStats: ['def', 'def_', 'cr_', 'cd_', elemDmgKey],
    },
    {
      id: 'universal_max_hp',
      name: '最大生命值（辅助/奶妈/盾辅）',
      shortName: '最大生命',
      description: '最大化角色生命上限，可自由添加充能/暴击等阈值约束。',
      unit: 'HP',
      relevantStats: ['hp', 'hp_'],
    },
    {
      id: 'universal_max_atk',
      name: '最大攻击力（攻击拐/治疗）',
      shortName: '最大攻击',
      description: '最大化实战攻击力（如申鹤/闲云/班尼特输出向），可配充能阈值。',
      unit: 'ATK',
      relevantStats: ['atk', 'atk_'],
    },
    {
      id: 'universal_max_def',
      name: '最大防御力（防御拐/岩辅）',
      shortName: '最大防御',
      description: '最大化防御力（如希诺宁/云堇/五郎），可配充能/暴击阈值。',
      unit: 'DEF',
      relevantStats: ['def', 'def_'],
    },
    {
      id: 'universal_max_em',
      name: '最大元素精通（剧变/精通拐）',
      shortName: '最大精通',
      description: '最大化元素精通（如万叶/纳西妲/砂糖/久岐忍），可配充能阈值。',
      unit: '精通',
      relevantStats: ['em'],
    },
    {
      id: 'universal_max_er',
      name: '最大元素充能效率',
      shortName: '最大充能',
      description: '优先堆高充能效率，可搭配生命/暴击等阈值限制。',
      unit: '%',
      relevantStats: ['er_'],
    },
  );

  // Deduplicate zhongli_max_hp vs universal_max_hp
  if (char.specializedProfile === 'zhongli') {
    return list.filter((o) => o.id !== 'universal_max_hp');
  }
  return list;
}

export function getDefaultObjectiveForCharacter(char: ActiveCharacterProfile): ObjectiveId {
  if (char.specializedProfile === 'hutao') return 'hutao_ca_vape';
  if (char.specializedProfile === 'zhongli') return 'zhongli_shield';
  if (HP_DPS_NAMES.has(char.name)) return 'universal_hp_dps';
  if (HP_SUPPORT_NAMES.has(char.name)) return 'universal_max_hp';
  if (DEF_DPS_NAMES.has(char.name)) return 'universal_def_dps';
  if (DEF_SUPPORT_NAMES.has(char.name)) return 'universal_max_def';
  if (EM_SUPPORT_NAMES.has(char.name)) return 'universal_max_em';
  return 'universal_atk_dps';
}

export function createCombatConfigForCharacter(
  char: ActiveCharacterProfile,
  showcaseRoster: readonly ActiveCharacterProfile[] = [],
): CombatConfig {
  const isAmpDps = AMP_REACTION_DPS_NAMES.has(char.name);
  const reactionMode =
    isAmpDps && (char.element === 'pyro' || char.element === 'hydro' || char.element === 'cryo')
      ? char.element === 'hydro'
        ? 'amp_2_0'
        : 'amp_1_5'
      : 'none';

  const teammates = getDefaultTeamForCharacter(char, showcaseRoster);

  return {
    characterLevel: char.level || 90,
    talentNA: char.talents.normal || 9,
    talentE: char.talents.skill || 9,
    talentQ: char.talents.burst || 9,
    weaponId: char.weapon.matchedWeaponId,
    weaponBaseATK: char.weapon.baseATK,
    weaponSubstat: char.weapon.substat,
    weaponRefinement: char.weapon.refinement || 1,
    reactionMode,
    skillMultiplierPercent: HP_DPS_NAMES.has(char.name) ? 100 : 200,
    ignoreElemDmg: LUNAR_STAR_DIRECT_NAMES.has(char.name),
    below50HP: char.specializedProfile === 'hutao',
    zhongliA1Stacks: char.specializedProfile === 'zhongli' ? 3 : 0,
    teammates,
    // Resonances are auto-computed from `teammates`; keep manual override checkboxes off by default
    hydroResonance: false,
    pyroResonance: false,
    geoResonance: false,
    zhongliResShred: false,
    teamFlatATK: 0,
    teamATKPercent: 0,
    teamEM: 0,
    teamDmgBonus: 0,
    teamCritRate: 0,
    teamCritDmg: 0,
    enemyLevel: 90,
    enemyBaseRes: 10,
    enemyDefShred: 0,
  };
}

export function createDefaultConstraintsForCharacter(char: ActiveCharacterProfile): StatConstraint[] {
  if (HP_SUPPORT_NAMES.has(char.name) || DEF_SUPPORT_NAMES.has(char.name) || EM_SUPPORT_NAMES.has(char.name)) {
    return [
      { id: `c_${char.id}_er`, stat: 'er_', op: '>=', value: 140, enabled: false },
      { id: `c_${char.id}_cr`, stat: 'cr_', op: '>=', value: 30, enabled: false },
    ];
  }
  return [
    { id: `c_${char.id}_cr`, stat: 'cr_', op: '>=', value: 65, enabled: false },
    { id: `c_${char.id}_er`, stat: 'er_', op: '>=', value: 120, enabled: false },
  ];
}

/**
 * Fallback template characters (only used if the user imports GOOD JSON without a UID showcase).
 */
export const FALLBACK_TEMPLATE_CHARACTERS: ActiveCharacterProfile[] = [
  {
    id: 'template_hutao',
    name: '胡桃',
    element: 'pyro',
    weaponType: 'polearm',
    rarity: 5,
    level: 90,
    constellation: 0,
    baseHP: 15552,
    baseATK: 106,
    baseDEF: 876,
    ascensionStat: { key: 'cd_', value: 38.4 },
    talents: { normal: 10, skill: 10, burst: 10 },
    weapon: {
      name: '护摩之杖',
      rarity: 5,
      level: 90,
      refinement: 1,
      baseATK: 608,
      substat: { key: 'cd_', value: 66.2 },
      matchedWeaponId: 'staff_of_homa',
    },
    equippedArtifacts: [],
    specializedProfile: 'hutao',
    fromShowcase: false,
  },
  {
    id: 'template_zhongli',
    name: '钟离',
    element: 'geo',
    weaponType: 'polearm',
    rarity: 5,
    level: 90,
    constellation: 0,
    baseHP: 14695,
    baseATK: 251,
    baseDEF: 738,
    ascensionStat: { key: 'geo_dmg_', value: 28.8 },
    talents: { normal: 8, skill: 10, burst: 10 },
    weapon: {
      name: '黑缨枪',
      rarity: 3,
      level: 90,
      refinement: 5,
      baseATK: 354,
      substat: { key: 'hp_', value: 46.9 },
      matchedWeaponId: 'black_tassel',
    },
    equippedArtifacts: [],
    specializedProfile: 'zhongli',
    fromShowcase: false,
  },
];
