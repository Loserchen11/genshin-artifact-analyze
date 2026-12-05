import {
  ELEMENT_DMG_STAT,
  ELEMENT_LABELS,
  type ActiveCharacterProfile,
  type CombatConfig,
  type ObjectiveDefinition,
  type ObjectiveId,
  type StatConstraint,
} from '../engine/types';
import { CHARACTER_SKILL_CATALOG, type CharacterSkillOption } from './skillCatalog';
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

export function resolveCharacterSkillOption(
  character: ActiveCharacterProfile,
  objectiveId: ObjectiveId,
): CharacterSkillOption | undefined {
  const catalog = CHARACTER_SKILL_CATALOG[character.name];
  if (catalog) {
    const matched = catalog.find((s) => s.id === objectiveId);
    if (matched) return matched;
  }

  // Generic skill fallback for any other character outside the 12-character bespoke table
  if (objectiveId === 'skill_na' || objectiveId === 'skill_e' || objectiveId === 'skill_q') {
    const scaling: 'atk' | 'hp' | 'def' = HP_DPS_NAMES.has(character.name)
      ? 'hp'
      : DEF_DPS_NAMES.has(character.name)
        ? 'def'
        : 'atk';
    const baseAtLv10 =
      scaling === 'hp'
        ? objectiveId === 'skill_q'
          ? 0.65
          : 0.45
        : objectiveId === 'skill_q'
          ? 6.5
          : objectiveId === 'skill_e'
            ? 3.2
            : 2.2;
    const multipliers: Record<number, number> = {};
    for (let lv = 1; lv <= 15; lv++) {
      // Standard Genshin talent growth curve (~55% at Lv1 to 100% at Lv10 to ~128% at Lv15)
      multipliers[lv] = Number((baseAtLv10 * (0.5 + lv * 0.05)).toFixed(4));
    }
    return {
      id: objectiveId,
      slot: objectiveId === 'skill_na' ? 'NA' : objectiveId === 'skill_e' ? 'E' : 'Q',
      label:
        objectiveId === 'skill_na'
          ? '普通攻击 / 重击伤害'
          : objectiveId === 'skill_e'
            ? '元素战技 (E) 伤害'
            : '元素爆发 (Q) 伤害',
      shortLabel: objectiveId === 'skill_na' ? '普攻/重击' : objectiveId === 'skill_e' ? 'E技能伤害' : 'Q大招伤害',
      summary: `按${objectiveId === 'skill_na' ? '普攻' : objectiveId === 'skill_e' ? 'E' : 'Q'}天赋等级计算技能总期望伤害`,
      scaling,
      ignoreElemDmg: LUNAR_STAR_DIRECT_NAMES.has(character.name),
      multipliers,
    };
  }
  return undefined;
}

export function getObjectivesForCharacter(char: ActiveCharacterProfile): ObjectiveDefinition[] {
  const elemDmgKey = ELEMENT_DMG_STAT[char.element];
  const elemLabel = ELEMENT_LABELS[char.element];
  const list: ObjectiveDefinition[] = [];

  // 1. Bespoke Hu Tao / Zhongli kits
  if (char.specializedProfile === 'hutao') {
    list.push(
      {
        id: 'hutao_ca_vape',
        name: '开E重击 · 蒸发期望伤害',
        shortName: 'E重击蒸发',
        description: '胡桃开E半血重击蒸发总伤（含生命转攻击上限、半血火伤与蒸发系数）。',
        unit: '伤害',
        relevantStats: ['hp', 'hp_', 'atk', 'atk_', 'em', 'cr_', 'cd_', 'pyro_dmg_'],
      },
      {
        id: 'hutao_ca_raw',
        name: '开E重击 · 纯火期望伤害',
        shortName: 'E重击纯火',
        description: '胡桃开E半血不触发蒸发时的重击伤害。',
        unit: '伤害',
        relevantStats: ['hp', 'hp_', 'atk', 'atk_', 'cr_', 'cd_', 'pyro_dmg_'],
      },
      {
        id: 'hutao_q_vape',
        name: '元素爆发 · 安神秘法（蒸发期望）',
        shortName: 'Q安神秘法',
        description: '开E状态下大招触发蒸发反应的伤害。',
        unit: '伤害',
        relevantStats: ['hp', 'hp_', 'atk', 'atk_', 'em', 'cr_', 'cd_', 'pyro_dmg_', 'er_'],
      },
    );
  } else if (char.specializedProfile === 'zhongli') {
    list.push(
      {
        id: 'zhongli_shield',
        name: '元素战技 · 玉璋护盾吸收量',
        shortName: 'E玉璋护盾',
        description: '按 E 技能等级、生命上限与护盾强效计算护盾总吸收量。',
        unit: '护盾',
        relevantStats: ['hp', 'hp_'],
      },
      {
        id: 'zhongli_burst',
        name: '元素爆发 · 天星总伤',
        shortName: 'Q天星伤害',
        description: '按 Q 技能等级与 33% 生命值附加岩伤计算大招总期望伤害。',
        unit: '伤害',
        relevantStats: ['hp', 'hp_', 'atk', 'atk_', 'cr_', 'cd_', 'geo_dmg_', 'er_'],
      },
    );
  } else {
    // 2. Real character skills from gi.nanoka.cc (NO abstract "倍率函数" jargon!)
    const bespokeSkills = CHARACTER_SKILL_CATALOG[char.name];
    if (bespokeSkills && bespokeSkills.length > 0) {
      if (HP_SUPPORT_NAMES.has(char.name)) {
        list.push({
          id: 'universal_max_hp',
          name: '辅助练度 · 生命值上限（治疗/天赋增益）',
          shortName: '最大生命',
          description: '优先堆高角色生命值上限，最大化治疗量与生命转化辅助增益。',
          unit: 'HP',
          relevantStats: ['hp', 'hp_'],
        });
      }
      for (const sk of bespokeSkills) {
        const stats =
          sk.scaling === 'def'
            ? (['def', 'def_', 'cr_', 'cd_', ...(sk.ignoreElemDmg ? [] : [elemDmgKey]), 'em'] as ObjectiveDefinition['relevantStats'])
            : sk.scaling === 'hp'
              ? (['hp', 'hp_', 'cr_', 'cd_', ...(sk.ignoreElemDmg ? [] : [elemDmgKey]), 'em'] as ObjectiveDefinition['relevantStats'])
              : (['atk', 'atk_', 'cr_', 'cd_', ...(sk.ignoreElemDmg ? [] : [elemDmgKey]), 'em'] as ObjectiveDefinition['relevantStats']);
        list.push({
          id: sk.id,
          name: sk.label,
          shortName: sk.shortLabel,
          description: sk.summary,
          unit: '伤害',
          relevantStats: stats,
        });
      }
    } else {
      // Generic skill options for any other Genshin character
      const primaryStat = HP_DPS_NAMES.has(char.name)
        ? (['hp', 'hp_'] as const)
        : DEF_DPS_NAMES.has(char.name)
          ? (['def', 'def_'] as const)
          : (['atk', 'atk_'] as const);
      const baseRel = [...primaryStat, 'cr_', 'cd_', elemDmgKey, 'em'] as ObjectiveDefinition['relevantStats'];
      list.push(
        {
          id: 'skill_e',
          name: `元素战技 (E) · ${elemLabel}伤总期望`,
          shortName: 'E技能总伤',
          description: '按当前 E 技能等级计算元素战技总期望伤害。',
          unit: '伤害',
          relevantStats: baseRel,
        },
        {
          id: 'skill_q',
          name: `元素爆发 (Q) · ${elemLabel}伤总期望`,
          shortName: 'Q大招总伤',
          description: '按当前 Q 技能等级计算元素爆发总期望伤害。',
          unit: '伤害',
          relevantStats: [...baseRel, 'er_'],
        },
        {
          id: 'skill_na',
          name: `普通攻击 / 重击 · ${elemLabel}伤总期望`,
          shortName: '普攻/重击',
          description: '按当前普攻天赋等级计算站场输出期望伤害。',
          unit: '伤害',
          relevantStats: baseRel,
        },
      );
    }
  }

  // 3. Secondary pure-stat support objectives (placed in compact dropdown in UI)
  const supportExtras: ObjectiveDefinition[] = [
    {
      id: 'universal_max_hp',
      name: '辅助面板 · 最大生命值',
      shortName: '最大生命',
      description: '最大化生命值上限（适合纯奶妈/盾辅/生命拐）。',
      unit: 'HP',
      relevantStats: ['hp', 'hp_'],
    },
    {
      id: 'universal_max_atk',
      name: '辅助面板 · 最大攻击力',
      shortName: '最大攻击',
      description: '最大化实战攻击力（适合申鹤/闲云等攻击拐）。',
      unit: 'ATK',
      relevantStats: ['atk', 'atk_'],
    },
    {
      id: 'universal_max_def',
      name: '辅助面板 · 最大防御力',
      shortName: '最大防御',
      description: '最大化防御力（适合云堇/希诺宁等防御拐）。',
      unit: 'DEF',
      relevantStats: ['def', 'def_'],
    },
    {
      id: 'universal_max_em',
      name: '辅助面板 · 最大元素精通',
      shortName: '最大精通',
      description: '最大化元素精通（适合万叶/纳西妲/砂糖/久岐忍）。',
      unit: '精通',
      relevantStats: ['em'],
    },
    {
      id: 'universal_max_er',
      name: '辅助面板 · 最大元素充能效率',
      shortName: '最大充能',
      description: '优先堆高充能效率以保障大招循环。',
      unit: '%',
      relevantStats: ['er_'],
    },
  ];

  const existingIds = new Set(list.map((o) => o.id));
  for (const extra of supportExtras) {
    if (!existingIds.has(extra.id)) {
      list.push(extra);
    }
  }

  return list;
}

export function getDefaultObjectiveForCharacter(char: ActiveCharacterProfile): ObjectiveId {
  if (char.specializedProfile === 'hutao') return 'hutao_ca_vape';
  if (char.specializedProfile === 'zhongli') return 'zhongli_shield';
  if (HP_SUPPORT_NAMES.has(char.name)) return 'universal_max_hp';
  if (DEF_SUPPORT_NAMES.has(char.name)) return 'universal_max_def';
  if (EM_SUPPORT_NAMES.has(char.name)) return 'universal_max_em';

  const bespoke = CHARACTER_SKILL_CATALOG[char.name];
  if (bespoke && bespoke.length > 0) {
    return bespoke[0].id;
  }
  return 'skill_e';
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
    constellation: char.constellation ?? 0,
    talentNA: char.talents.normal || 9,
    talentE: char.talents.skill || 9,
    talentQ: char.talents.burst || 9,
    weaponId: char.weapon.matchedWeaponId,
    weaponName: char.weapon.name,
    weaponLevel: char.weapon.level || 90,
    weaponBaseATK: char.weapon.baseATK,
    weaponSubstat: char.weapon.substat,
    weaponRefinement: char.weapon.refinement || 1,
    reactionMode,
    skillMultiplierPercent: HP_DPS_NAMES.has(char.name) ? 100 : 200,
    ignoreElemDmg: LUNAR_STAR_DIRECT_NAMES.has(char.name),
    below50HP: char.specializedProfile === 'hutao',
    zhongliA1Stacks: char.specializedProfile === 'zhongli' ? 3 : 0,
    teammates,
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

/**
 * Requirement 4: Default constraint is ONLY "Crit Rate <= 100% (No Overflow)"!
 */
export function createDefaultConstraintsForCharacter(char: ActiveCharacterProfile): StatConstraint[] {
  return [
    {
      id: `c_${char.id}_no_cr_overflow`,
      stat: 'cr_',
      op: '<=',
      value: 100,
      enabled: true,
    },
  ];
}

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
