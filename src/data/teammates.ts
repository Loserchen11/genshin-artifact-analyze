import { getSetDefinition } from './artifactSets';
import type { ActiveCharacterProfile, ElementType, WeaponType } from '../engine/types';

export type TeammateSupportSet =
  | 'none'
  | 'TenacityOfTheMillelith'
  | 'NoblesseOblige'
  | 'ScrollOfTheHeroOfCinderCity'
  | 'ViridescentVenerer'
  | 'HeartOfTheFurnace';

export const TEAMMATE_SUPPORT_SET_LABELS: Record<TeammateSupportSet, string> = {
  none: '无辅助4件套（或输出套）',
  TenacityOfTheMillelith: '千岩牢固 4件套（全队攻击 +20%）',
  NoblesseOblige: '昔日宗室之仪 4件套（全队攻击 +20%）',
  ScrollOfTheHeroOfCinderCity: '烬城勇者绘卷 4件套（对应元素伤 +40%）',
  ViridescentVenerer: '翠绿之影 4件套（对应元素减抗 40%）',
  HeartOfTheFurnace: '炉火融炼之心 4件套（全队星烁伤 +50%）',
};

export interface TeammateSlot {
  id: string;
  constellation: number; // 0..6
  fromShowcase?: boolean;
  weaponName?: string;
  weaponRefinement?: 1 | 2 | 3 | 4 | 5;
  talentE?: number; // 1..15
  talentQ?: number; // 1..15
  keyStatValue?: number; // Key scaling stat (HP/ATK/DEF/EM) used for buff calculation
  supportSet?: TeammateSupportSet;
}

export interface TeammateDefinition {
  id: string;
  name: string;
  element: ElementType;
  weaponType: WeaponType;
  defaultConstellation: number;
  defaultWeaponName: string;
  defaultWeaponRefinement: 1 | 2 | 3 | 4 | 5;
  defaultTalentE: number;
  defaultTalentQ: number;
  defaultSupportSet: TeammateSupportSet;
  keyStatLabel?: string; // e.g. '防御力' | '生命值上限' | '元素精通' | '基础攻击力'
  keyStatKind?: 'hp' | 'baseAtk' | 'def' | 'em';
  defaultKeyStatValue?: number;
  isMoonsign?: boolean;
  isNatlan?: boolean;
  isStarReaction?: boolean;
  roleTag: string;
  skillSummary: string;
}

export interface ActiveBuffNote {
  source: string;
  effect: string;
}

export interface ComputedTeamSynergy {
  moonsignLevel: number;
  hasHydroResonance: boolean;
  hasPyroResonance: boolean;
  hasGeoResonance: boolean;
  hasCryoResonance: boolean;
  hasFurina: boolean;
  hasXianyun: boolean;
  hasSuperconduct: boolean;
  hasStarSwirl: boolean;
  hasStarGlint: boolean;
  hasTeamHeartOfFurnace4: boolean;
  hp_: number;
  atk: number;
  atk_: number;
  def: number;
  def_: number;
  em: number;
  cr_: number;
  cd_: number;
  elemDmg_: number;
  allDmg_: number;
  shieldStrength_: number;
  resShred_: number;
  notes: ActiveBuffNote[];
}

export const TEAMMATE_CATALOG: Record<string, TeammateDefinition> = {
  哥伦比娅: {
    id: '哥伦比娅',
    name: '哥伦比娅',
    element: 'hydro',
    weaponType: 'catalyst',
    defaultConstellation: 0,
    defaultWeaponName: '西风秘典',
    defaultWeaponRefinement: 5,
    defaultTalentE: 9,
    defaultTalentQ: 9,
    defaultSupportSet: 'none',
    keyStatLabel: '生命值上限',
    keyStatKind: 'hp',
    defaultKeyStatValue: 35000,
    isMoonsign: true,
    roleTag: '月兆水副C/月曜增伤',
    skillSummary: '月兆+1，按生命上限提供至多+7%月曜基础增伤；2命月结晶场上防+1%生命/擢升+7%；6命月曜暴伤+80%。',
  },
  莉奈娅: {
    id: '莉奈娅',
    name: '莉奈娅',
    element: 'geo',
    weaponType: 'bow',
    defaultConstellation: 0,
    defaultWeaponName: '若水',
    defaultWeaponRefinement: 1,
    defaultTalentE: 10,
    defaultTalentQ: 9,
    defaultSupportSet: 'none',
    keyStatLabel: '防御力',
    keyStatKind: 'def',
    defaultKeyStatValue: 2600,
    isMoonsign: true,
    roleTag: '月兆岩副C/减岩抗/精通',
    skillSummary: '月兆+1，降岩抗15%(满辉30%)，月兆场上角色精通+5%自身防御；2命水岩暴伤+40%；4命场上防+25%。',
  },
  叶洛亚: {
    id: '叶洛亚',
    name: '叶洛亚',
    element: 'geo',
    weaponType: 'polearm',
    defaultConstellation: 6,
    defaultWeaponName: '西风长枪',
    defaultWeaponRefinement: 5,
    defaultTalentE: 9,
    defaultTalentQ: 12,
    defaultSupportSet: 'none',
    keyStatLabel: '元素精通',
    keyStatKind: 'em',
    defaultKeyStatValue: 800,
    isMoonsign: true,
    roleTag: '月兆岩专辅/双爆精通',
    skillSummary: '0命岩伤暴击+5%/暴伤+10%/满辉精通+50；4命场上防+200；6命岩伤暴击+10%/暴伤+30%/满辉精通+80。',
  },
  奥黛塔: {
    id: '奥黛塔',
    name: '奥黛塔',
    element: 'cryo',
    weaponType: 'sword',
    defaultConstellation: 1,
    defaultWeaponName: '苍耀',
    defaultWeaponRefinement: 1,
    defaultTalentE: 10,
    defaultTalentQ: 8,
    defaultSupportSet: 'HeartOfTheFurnace',
    keyStatLabel: '攻击力',
    keyStatKind: 'baseAtk',
    defaultKeyStatValue: 2200,
    isStarReaction: true,
    roleTag: '星烁冰副C/炉火套增伤',
    skillSummary: '按攻击提供至多+14%星烁基础增伤；配炉火4全队星烁+50%；2命降冰雷/冰风抗20%、华彩攻+28%。',
  },
  桑多涅: {
    id: '桑多涅',
    name: '桑多涅',
    element: 'cryo',
    weaponType: 'claymore',
    defaultConstellation: 0,
    defaultWeaponName: '焚曜千阳',
    defaultWeaponRefinement: 1,
    defaultTalentE: 8,
    defaultTalentQ: 10,
    defaultSupportSet: 'none',
    keyStatLabel: '攻击力',
    keyStatKind: 'baseAtk',
    defaultKeyStatValue: 2400,
    isStarReaction: true,
    roleTag: '星超导冰主C/星耀祝礼',
    skillSummary: '开启星超导/星扩散，按攻击提供至多+14%星烁基础增伤；1命全队星烁+30%。',
  },
  沃雅妮莎: {
    id: '沃雅妮莎',
    name: '沃雅妮莎',
    element: 'hydro',
    weaponType: 'catalyst',
    defaultConstellation: 0,
    defaultWeaponName: '讨龙英杰谭',
    defaultWeaponRefinement: 5,
    defaultTalentE: 10,
    defaultTalentQ: 6,
    defaultSupportSet: 'TenacityOfTheMillelith',
    keyStatLabel: '生命值上限',
    keyStatKind: 'hp',
    defaultKeyStatValue: 58000,
    isStarReaction: true,
    roleTag: '冰水减抗/治疗/讨龙',
    skillSummary: 'E按天赋等级降冰水抗（10级30%）；讨龙给下位角色攻+24%~48%；1命全队攻+0.8%生命；2命冰水暴伤+50%。',
  },
  爱可菲: {
    id: '爱可菲',
    name: '爱可菲',
    element: 'cryo',
    weaponType: 'polearm',
    defaultConstellation: 1,
    defaultWeaponName: '护摩之杖',
    defaultWeaponRefinement: 1,
    defaultTalentE: 9,
    defaultTalentQ: 9,
    defaultSupportSet: 'TenacityOfTheMillelith',
    roleTag: '冰水减抗55%/1命冰暴伤',
    skillSummary: '按水冰人数降冰水抗5%/10%/15%/55%；1命全水冰队全队冰伤暴伤+60%。',
  },
  芙宁娜: {
    id: '芙宁娜',
    name: '芙宁娜',
    element: 'hydro',
    weaponType: 'sword',
    defaultConstellation: 0,
    defaultWeaponName: '西风剑',
    defaultWeaponRefinement: 5,
    defaultTalentE: 10,
    defaultTalentQ: 10,
    defaultSupportSet: 'none',
    roleTag: '全队增伤/激活猎人套',
    skillSummary: '按 Q 等级与命座结算满气氛全队增伤（10级0命+75%，1命+100%，3命13级+124%），烧血激活猎人4。',
  },
  希诺宁: {
    id: '希诺宁',
    name: '希诺宁',
    element: 'geo',
    weaponType: 'sword',
    defaultConstellation: 0,
    defaultWeaponName: '岩峰巡歌',
    defaultWeaponRefinement: 1,
    defaultTalentE: 10,
    defaultTalentQ: 8,
    defaultSupportSet: 'ScrollOfTheHeroOfCinderCity',
    isNatlan: true,
    roleTag: '纳塔减抗/勇者套',
    skillSummary: 'E按天赋等级降对应元素抗（10级36%）；配勇者4增伤+40%；2命按元素给高额专属增益。',
  },
  茜特菈莉: {
    id: '茜特菈莉',
    name: '茜特菈莉',
    element: 'cryo',
    weaponType: 'catalyst',
    defaultConstellation: 0,
    defaultWeaponName: '讨龙英杰谭',
    defaultWeaponRefinement: 5,
    defaultTalentE: 9,
    defaultTalentQ: 9,
    defaultSupportSet: 'ScrollOfTheHeroOfCinderCity',
    isNatlan: true,
    roleTag: '融化冰盾/火水减抗',
    skillSummary: '降火水抗20%（2命40%并+250精通）；可配勇者4（+40%增伤）与讨龙。',
  },
  伊安珊: {
    id: '伊安珊',
    name: '伊安珊',
    element: 'electro',
    weaponType: 'polearm',
    defaultConstellation: 6,
    defaultWeaponName: '西风长枪',
    defaultWeaponRefinement: 5,
    defaultTalentE: 9,
    defaultTalentQ: 12,
    defaultSupportSet: 'ScrollOfTheHeroOfCinderCity',
    isNatlan: true,
    roleTag: '纳塔高额攻拐/勇者套',
    skillSummary: 'Q按天赋等级提供高额攻击加成（10~13级约+690~810）；2命+30%攻；6命+25%增伤。',
  },
  班尼特: {
    id: '班尼特',
    name: '班尼特',
    element: 'pyro',
    weaponType: 'sword',
    defaultConstellation: 6,
    defaultWeaponName: '风鹰剑',
    defaultWeaponRefinement: 1,
    defaultTalentE: 6,
    defaultTalentQ: 13,
    defaultSupportSet: 'NoblesseOblige',
    keyStatLabel: '基础攻击力(白字)',
    keyStatKind: 'baseAtk',
    defaultKeyStatValue: 865,
    roleTag: '高额固定攻击/宗室4',
    skillSummary: '按白字攻击与 Q 等级（1命额外+20%）转化固定攻击力；6命额外提供+15%火伤。',
  },
  枫原万叶: {
    id: '枫原万叶',
    name: '枫原万叶',
    element: 'anemo',
    weaponType: 'sword',
    defaultConstellation: 0,
    defaultWeaponName: '苍古自由之誓',
    defaultWeaponRefinement: 1,
    defaultTalentE: 9,
    defaultTalentQ: 9,
    defaultSupportSet: 'ViridescentVenerer',
    keyStatLabel: '元素精通',
    keyStatKind: 'em',
    defaultKeyStatValue: 960,
    roleTag: '元素增伤/风套减抗',
    skillSummary: '每点精通提供 0.04% 对应元素增伤；配风套4减抗40%；2命场上精通+200。',
  },
  八重神子: {
    id: '八重神子',
    name: '八重神子',
    element: 'electro',
    weaponType: 'catalyst',
    defaultConstellation: 1,
    defaultWeaponName: '真语秘匣',
    defaultWeaponRefinement: 1,
    defaultTalentE: 10,
    defaultTalentQ: 9,
    defaultSupportSet: 'none',
    roleTag: '后台挂雷/触发星超导',
    skillSummary: '后台持续挂雷触发超导与星超导（激活超导/星超导体系套装）。',
  },
  夏沃蕾: {
    id: '夏沃蕾',
    name: '夏沃蕾',
    element: 'pyro',
    weaponType: 'polearm',
    defaultConstellation: 6,
    defaultWeaponName: '黑缨枪',
    defaultWeaponRefinement: 5,
    defaultTalentE: 9,
    defaultTalentQ: 6,
    defaultSupportSet: 'NoblesseOblige',
    keyStatLabel: '生命值上限',
    keyStatKind: 'hp',
    defaultKeyStatValue: 40000,
    roleTag: '雷火超载减抗/攻拐',
    skillSummary: '纯雷火队降雷火抗40%、按生命提供至多+40%攻击；6命雷火增伤+60%。',
  },
  玛薇卡: {
    id: '玛薇卡',
    name: '玛薇卡',
    element: 'pyro',
    weaponType: 'claymore',
    defaultConstellation: 0,
    defaultWeaponName: '焚曜千阳',
    defaultWeaponRefinement: 1,
    defaultTalentE: 10,
    defaultTalentQ: 10,
    defaultSupportSet: 'ScrollOfTheHeroOfCinderCity',
    isNatlan: true,
    roleTag: '纳塔副C/基扬戈兹增伤',
    skillSummary: 'Q后场上角色增伤平均+30%；可配勇者4（+40%增伤）。',
  },
  兹白: {
    id: '兹白',
    name: '兹白',
    element: 'geo',
    weaponType: 'sword',
    defaultConstellation: 2,
    defaultWeaponName: '息燧之笛',
    defaultWeaponRefinement: 5,
    defaultTalentE: 10,
    defaultTalentQ: 10,
    defaultSupportSet: 'none',
    keyStatLabel: '防御力',
    keyStatKind: 'def',
    defaultKeyStatValue: 2600,
    isMoonsign: true,
    roleTag: '月兆岩主C/2命月结晶+30%',
    skillSummary: '月兆+1，按防御提供至多+14%月结晶基础增伤；2命全队月结晶+30%。',
  },
  那维莱特: {
    id: '那维莱特',
    name: '那维莱特',
    element: 'hydro',
    weaponType: 'catalyst',
    defaultConstellation: 2,
    defaultWeaponName: '万世流涌大典',
    defaultWeaponRefinement: 1,
    defaultTalentE: 9,
    defaultTalentQ: 9,
    defaultSupportSet: 'none',
    roleTag: '水站场主C/双水共鸣',
    skillSummary: '高频生命值波动叠满芙宁娜气氛值，凑双水共鸣(+25%生命)。',
  },
  丝柯克: {
    id: '丝柯克',
    name: '丝柯克',
    element: 'cryo',
    weaponType: 'sword',
    defaultConstellation: 0,
    defaultWeaponName: '新枝',
    defaultWeaponRefinement: 1,
    defaultTalentE: 10,
    defaultTalentQ: 10,
    defaultSupportSet: 'none',
    roleTag: '冰主C/全水冰战技+1级',
    skillSummary: '全水冰队全队元素战技等级+1。',
  },
  钟离: {
    id: '钟离',
    name: '钟离',
    element: 'geo',
    weaponType: 'polearm',
    defaultConstellation: 0,
    defaultWeaponName: '黑缨枪',
    defaultWeaponRefinement: 5,
    defaultTalentE: 10,
    defaultTalentQ: 9,
    defaultSupportSet: 'TenacityOfTheMillelith',
    roleTag: '全元素减抗20%/岩盾',
    skillSummary: '玉璋护盾全元素与物理减抗20%；可配千岩4（全队攻击+20%）。',
  },
  闲云: {
    id: '闲云',
    name: '闲云',
    element: 'anemo',
    weaponType: 'catalyst',
    defaultConstellation: 0,
    defaultWeaponName: '鹤鸣余音',
    defaultWeaponRefinement: 1,
    defaultTalentE: 8,
    defaultTalentQ: 9,
    defaultSupportSet: 'ViridescentVenerer',
    roleTag: '下落增伤/风套/暴击',
    skillSummary: '开启下落攻击体系，风套减抗40%，满层下落暴击+4%~10%。',
  },
  申鹤: {
    id: '申鹤',
    name: '申鹤',
    element: 'cryo',
    weaponType: 'polearm',
    defaultConstellation: 0,
    defaultWeaponName: '息灾',
    defaultWeaponRefinement: 1,
    defaultTalentE: 10,
    defaultTalentQ: 10,
    defaultSupportSet: 'NoblesseOblige',
    roleTag: '冰伤专辅/减冰抗',
    skillSummary: 'Q按天赋等级降冰抗（10级15%）并+15%冰伤，E提供+15%技能增伤。',
  },
  五郎: {
    id: '五郎',
    name: '五郎',
    element: 'geo',
    weaponType: 'bow',
    defaultConstellation: 6,
    defaultWeaponName: '西风猎弓',
    defaultWeaponRefinement: 5,
    defaultTalentE: 12,
    defaultTalentQ: 9,
    defaultSupportSet: 'NoblesseOblige',
    roleTag: '三岩防御拐/6命岩暴伤',
    skillSummary: '按 E 等级提供固定防御（12级+412）、防御+25%、三岩+15%岩伤；6命岩暴伤+40%。',
  },
  夜兰: {
    id: '夜兰',
    name: '夜兰',
    element: 'hydro',
    weaponType: 'bow',
    defaultConstellation: 0,
    defaultWeaponName: '若水',
    defaultWeaponRefinement: 1,
    defaultTalentE: 9,
    defaultTalentQ: 10,
    defaultSupportSet: 'none',
    roleTag: '后台挂水/平均增伤35%',
    skillSummary: '固有天赋使场上角色伤害逐步提升（平均+35%增伤）。',
  },
  纳西妲: {
    id: '纳西妲',
    name: '纳西妲',
    element: 'dendro',
    weaponType: 'catalyst',
    defaultConstellation: 0,
    defaultWeaponName: '千夜浮梦',
    defaultWeaponRefinement: 1,
    defaultTalentE: 10,
    defaultTalentQ: 9,
    defaultSupportSet: 'none',
    keyStatLabel: '元素精通',
    keyStatKind: 'em',
    defaultKeyStatValue: 900,
    roleTag: '精通拐/后台挂草',
    skillSummary: 'Q领域内按自身精通的25%（上限250）提升场上角色元素精通。',
  },
};

export const TEAMMATE_LIST: TeammateDefinition[] = Object.values(TEAMMATE_CATALOG);

const MOONSIGN_CHAR_NAMES = new Set(['兹白', '哥伦比娅', '莉奈娅', '叶洛亚']);
const STAR_CHAR_NAMES = new Set(['桑多涅', '奥黛塔', '沃雅妮莎']);
const NATLAN_CHAR_NAMES = new Set([
  '玛薇卡',
  '瓦雷莎',
  '希诺宁',
  '茜特菈莉',
  '伊安珊',
  '玛拉妮',
  '恰斯卡',
  '基尼奇',
]);

const DEFAULT_TEAM_NAMES: Record<string, string[]> = {
  兹白: ['哥伦比娅', '莉奈娅', '叶洛亚'],
  莉奈娅: ['兹白', '哥伦比娅', '叶洛亚'],
  桑多涅: ['奥黛塔', '八重神子', '沃雅妮莎'],
  奥黛塔: ['桑多涅', '八重神子', '沃雅妮莎'],
  八重神子: ['桑多涅', '奥黛塔', '沃雅妮莎'],
  那维莱特: ['芙宁娜', '希诺宁', '枫原万叶'],
  芙宁娜: ['那维莱特', '希诺宁', '枫原万叶'],
  丝柯克: ['爱可菲', '芙宁娜', '沃雅妮莎'],
  爱可菲: ['丝柯克', '芙宁娜', '沃雅妮莎'],
  沃雅妮莎: ['丝柯克', '爱可菲', '芙宁娜'],
  玛薇卡: ['茜特菈莉', '希诺宁', '班尼特'],
  瓦雷莎: ['伊安珊', '夏沃蕾', '玛薇卡'],
  胡桃: ['芙宁娜', '夜兰', '钟离'],
  钟离: ['那维莱特', '芙宁娜', '枫原万叶'],
};

const RECOGNIZED_SUPPORT_SETS = new Set<TeammateSupportSet>([
  'TenacityOfTheMillelith',
  'NoblesseOblige',
  'ScrollOfTheHeroOfCinderCity',
  'ViridescentVenerer',
  'HeartOfTheFurnace',
]);

/**
 * Compute an imported showcase character's real panel HP / BaseATK / DEF / EM & active 4pc support set
 * so when they serve as a teammate, their REAL build (not a generic template!) drives the team buff!
 */
export function computeShowcaseTeammateStats(owned: ActiveCharacterProfile): {
  hp: number;
  baseAtk: number;
  atk: number;
  def: number;
  em: number;
  supportSet: TeammateSupportSet;
} {
  let hpFlat = 0, hpPct = 0;
  let atkFlat = 0, atkPct = 0;
  let defFlat = 0, defPct = 0;
  let em = 0;

  const add = (key: string, val: number) => {
    if (key === 'hp') hpFlat += val;
    else if (key === 'hp_') hpPct += val;
    else if (key === 'atk') atkFlat += val;
    else if (key === 'atk_') atkPct += val;
    else if (key === 'def') defFlat += val;
    else if (key === 'def_') defPct += val;
    else if (key === 'em') em += val;
  };

  if (owned.ascensionStat) add(owned.ascensionStat.key, owned.ascensionStat.value);
  if (owned.weapon.substat) add(owned.weapon.substat.key, owned.weapon.substat.value);

  const setCounts = new Map<string, number>();
  for (const art of owned.equippedArtifacts) {
    add(art.mainStatKey, art.mainStatValue);
    for (const s of art.substats) add(s.key, s.value);
    if (art.setKey && art.setKey !== 'Other') {
      setCounts.set(art.setKey, (setCounts.get(art.setKey) ?? 0) + 1);
    }
  }

  let supportSet: TeammateSupportSet = 'none';
  for (const [setKey, cnt] of setCounts.entries()) {
    if (cnt >= 2) {
      const b2 = getSetDefinition(setKey).bonus2;
      if (b2?.hp_) hpPct += b2.hp_;
      if (b2?.atk_) atkPct += b2.atk_;
      if (b2?.def_) defPct += b2.def_;
      if (b2?.em) em += b2.em;
    }
    if (cnt >= 4 && RECOGNIZED_SUPPORT_SETS.has(setKey as TeammateSupportSet)) {
      supportSet = setKey as TeammateSupportSet;
    }
  }

  const baseAtk = owned.baseATK + owned.weapon.baseATK;
  return {
    hp: Math.round(owned.baseHP * (1 + hpPct / 100) + hpFlat),
    baseAtk: Math.round(baseAtk),
    atk: Math.round(baseAtk * (1 + atkPct / 100) + atkFlat),
    def: Math.round(owned.baseDEF * (1 + defPct / 100) + defFlat),
    em: Math.round(em),
    supportSet,
  };
}

export function createTeammateSlot(
  teammateId: string,
  showcaseRoster: readonly ActiveCharacterProfile[] = [],
): TeammateSlot {
  const def = TEAMMATE_CATALOG[teammateId];
  const owned = showcaseRoster.find((c) => c.name === teammateId);

  if (!def) {
    return { id: '', constellation: 0 };
  }

  if (owned) {
    const real = computeShowcaseTeammateStats(owned);
    const keyStatValue =
      def.keyStatKind === 'hp'
        ? real.hp
        : def.keyStatKind === 'def'
          ? real.def
          : def.keyStatKind === 'em'
            ? real.em
            : def.keyStatKind === 'baseAtk'
              ? def.id === '班尼特'
                ? real.baseAtk
                : real.atk
              : undefined;

    return {
      id: def.id,
      constellation: owned.constellation,
      fromShowcase: true,
      weaponName: owned.weapon.name,
      weaponRefinement: owned.weapon.refinement,
      talentE: owned.talents.skill,
      talentQ: owned.talents.burst,
      keyStatValue,
      supportSet: real.supportSet,
    };
  }

  return {
    id: def.id,
    constellation: def.defaultConstellation,
    fromShowcase: false,
    weaponName: def.defaultWeaponName,
    weaponRefinement: def.defaultWeaponRefinement,
    talentE: def.defaultTalentE,
    talentQ: def.defaultTalentQ,
    keyStatValue: def.defaultKeyStatValue,
    supportSet: def.defaultSupportSet,
  };
}

export function getDefaultTeamForCharacter(
  char: ActiveCharacterProfile,
  showcaseRoster: readonly ActiveCharacterProfile[] = [],
): TeammateSlot[] {
  const names = DEFAULT_TEAM_NAMES[char.name] ?? [];
  return names
    .filter((n) => n !== char.name)
    .map((n) => createTeammateSlot(n, showcaseRoster));
}

function clampTalent(lv: number | undefined, fallback: number): number {
  const v = typeof lv === 'number' && Number.isFinite(lv) ? Math.round(lv) : fallback;
  return Math.max(1, Math.min(15, v));
}

/**
 * Compute ALL automatic team resonances, Moonsign/Star synergy flags,
 * teammate skill/constellation/weapon/support-set buffs using REAL showcase or simulated parameters!
 */
export function computeTeamSynergy(
  activeChar: ActiveCharacterProfile,
  teammates: readonly TeammateSlot[],
  _showcaseRoster: readonly ActiveCharacterProfile[] = [],
  activeConstellationOverride?: number,
): ComputedTeamSynergy {
  const validSlots = teammates.filter(
    (t) => t.id && t.id !== activeChar.name && Boolean(TEAMMATE_CATALOG[t.id]),
  );
  const entries = validSlots.map((slot) => ({
    slot,
    def: TEAMMATE_CATALOG[slot.id],
  }));

  const activeConst = activeConstellationOverride ?? activeChar.constellation;

  const elemCounts: Record<ElementType, number> = {
    pyro: 0,
    hydro: 0,
    electro: 0,
    cryo: 0,
    anemo: 0,
    geo: 0,
    dendro: 0,
  };
  elemCounts[activeChar.element]++;
  for (const { def } of entries) {
    elemCounts[def.element]++;
  }

  const totalMembers = 1 + entries.length;
  const hasHydroResonance = elemCounts.hydro >= 2;
  const hasPyroResonance = elemCounts.pyro >= 2;
  const hasGeoResonance = elemCounts.geo >= 2;
  const hasCryoResonance = elemCounts.cryo >= 2;
  const hasFurina = entries.some((d) => d.def.id === '芙宁娜');
  const hasXianyun = entries.some((d) => d.def.id === '闲云');
  const hasSuperconduct = elemCounts.cryo >= 1 && elemCounts.electro >= 1;
  const hasStarSwirl = elemCounts.cryo >= 1 && elemCounts.anemo >= 1;

  let moonsignLevel = MOONSIGN_CHAR_NAMES.has(activeChar.name) ? 1 : 0;
  for (const { def } of entries) {
    if (def.isMoonsign) moonsignLevel++;
  }
  const isAscendantGleam = moonsignLevel >= 2;

  const hasStarGlint =
    STAR_CHAR_NAMES.has(activeChar.name) || entries.some((d) => d.def.isStarReaction);

  const allHydroCryo = totalMembers === 4 && elemCounts.hydro + elemCounts.cryo === 4;
  const allPyroElectro =
    totalMembers >= 2 && elemCounts.pyro + elemCounts.electro === totalMembers;

  const res: ComputedTeamSynergy = {
    moonsignLevel,
    hasHydroResonance,
    hasPyroResonance,
    hasGeoResonance,
    hasCryoResonance,
    hasFurina,
    hasXianyun,
    hasSuperconduct,
    hasStarSwirl,
    hasStarGlint,
    hasTeamHeartOfFurnace4: false,
    hp_: 0,
    atk: 0,
    atk_: 0,
    def: 0,
    def_: 0,
    em: 0,
    cr_: 0,
    cd_: 0,
    elemDmg_: 0,
    allDmg_: 0,
    shieldStrength_: 0,
    resShred_: 0,
    notes: [],
  };

  // 1. Elemental Resonances
  if (hasHydroResonance) {
    res.hp_ += 25;
    res.notes.push({ source: '双水共鸣', effect: '生命值 +25%' });
  }
  if (hasPyroResonance) {
    res.atk_ += 25;
    res.notes.push({ source: '双火共鸣', effect: '攻击力 +25%' });
  }
  if (hasGeoResonance) {
    res.allDmg_ += 15;
    res.shieldStrength_ += 15;
    if (activeChar.element === 'geo') res.resShred_ += 20;
    res.notes.push({
      source: '双岩共鸣',
      effect:
        activeChar.element === 'geo'
          ? '伤害 +15%、护盾强效 +15%、岩抗 -20%'
          : '伤害 +15%、护盾强效 +15%',
    });
  }
  if (hasCryoResonance) {
    res.cr_ += 15;
    res.notes.push({ source: '双冰共鸣', effect: '暴击率 +15%' });
  }

  // 2. Active Character's own team-dependent passives
  if (activeChar.name === '兹白') {
    const otherGeo = elemCounts.geo - 1;
    const otherHydro = elemCounts.hydro;
    if (otherGeo > 0) {
      res.def_ += otherGeo * 15;
      res.notes.push({
        source: '兹白·固有天赋',
        effect: `${otherGeo}名其他岩队友 → 防御力 +${otherGeo * 15}%`,
      });
    }
    if (otherHydro > 0) {
      res.em += otherHydro * 60;
      res.notes.push({
        source: '兹白·固有天赋',
        effect: `${otherHydro}名水队友 → 元素精通 +${otherHydro * 60}`,
      });
    }
    if (activeConst >= 2) {
      res.allDmg_ += 30;
      res.notes.push({ source: '兹白 2命', effect: '月结晶伤害 +30%、灵驹二段附加+550%防御' });
    }
  } else if (activeChar.name === '玛薇卡') {
    res.atk_ += 30;
    res.notes.push({ source: '玛薇卡·固有天赋', effect: '夜魂迸发攻击力 +30%' });
  } else if (activeChar.name === '瓦雷莎') {
    const natlanCount =
      (NATLAN_CHAR_NAMES.has(activeChar.name) ? 1 : 0) +
      entries.filter((d) => d.def.isNatlan).length;
    const atkBonus = natlanCount >= 2 ? 70 : 35;
    res.atk_ += atkBonus;
    res.notes.push({ source: '瓦雷莎·固有天赋', effect: `夜魂迸发攻击力 +${atkBonus}%` });
  }

  // Deduplication flags for non-stackable support 4pc sets & weapons
  const appliedSupportSets = new Set<TeammateSupportSet>();
  let appliedTTDS = false;
  let appliedFreedomSworn = false;

  // 3. Each Teammate's Skill, Constellation, Weapon & Support Set Buffs
  for (const { slot, def } of entries) {
    const c = slot.constellation;
    const lvE = clampTalent(slot.talentE, def.defaultTalentE);
    const lvQ = clampTalent(slot.talentQ, def.defaultTalentQ);
    const keyVal = slot.keyStatValue ?? def.defaultKeyStatValue ?? 0;
    const wName = slot.weaponName ?? def.defaultWeaponName;
    const wRef = slot.weaponRefinement ?? def.defaultWeaponRefinement;
    const supSet = slot.supportSet ?? def.defaultSupportSet;
    const tag = `${def.name} (${c}命${slot.fromShowcase ? '·展柜' : ''})`;
    const parts: string[] = [];

    switch (def.id) {
      case '叶洛亚': {
        if (activeChar.element === 'geo') {
          const cr = c >= 6 ? 10 : 5;
          const cd = c >= 6 ? 30 : 10;
          res.cr_ += cr;
          res.cd_ += cd;
          parts.push(`岩暴击 +${cr}%`, `暴伤 +${cd}%`);
        }
        if (isAscendantGleam) {
          const em = c >= 6 ? 80 : 50;
          res.em += em;
          parts.push(`满辉精通 +${em}`);
        }
        if (c >= 4) {
          res.def += 200;
          parts.push('4命场上防 +200');
        }
        break;
      }

      case '哥伦比娅': {
        if (isAscendantGleam) {
          const baseLunar = Math.min(7, Number(((keyVal / 1000) * 0.2).toFixed(1)));
          if (baseLunar > 0) {
            res.allDmg_ += baseLunar;
            parts.push(`月曜增伤 +${baseLunar}%`);
          }
        }
        if (c >= 2 && isAscendantGleam) {
          if (activeChar.element === 'geo') {
            const defAdd = Math.round(keyVal * 0.01);
            res.def += defAdd;
            parts.push(`2命防 +${defAdd}`);
          } else if (activeChar.element === 'electro') {
            const atkAdd = Math.round(keyVal * 0.01);
            res.atk += atkAdd;
            parts.push(`2命攻 +${atkAdd}`);
          } else {
            const emAdd = Math.round(keyVal * 0.0035);
            res.em += emAdd;
            parts.push(`2命精通 +${emAdd}`);
          }
          res.allDmg_ += 7;
          parts.push('月曜擢升 +7%');
        }
        if (c >= 6 && isAscendantGleam) {
          res.cd_ += 80;
          parts.push('6命暴伤 +80%');
        }
        break;
      }

      case '莉奈娅': {
        if (activeChar.element === 'geo') {
          const shred = isAscendantGleam ? 30 : 15;
          res.resShred_ += shred;
          parts.push(`岩抗 -${shred}%`);
        }
        if (MOONSIGN_CHAR_NAMES.has(activeChar.name) && keyVal > 0) {
          const emGain = Math.round(keyVal * 0.05);
          res.em += emGain;
          parts.push(`精通 +${emGain} (5%×${keyVal}防)`);
        }
        if (isAscendantGleam && activeChar.element === 'geo' && keyVal > 0) {
          const baseLunar = Math.min(14, Number(((keyVal / 100) * 0.7).toFixed(1)));
          res.allDmg_ += baseLunar;
          parts.push(`月结晶 +${baseLunar}%`);
        }
        if (c >= 2 && (activeChar.element === 'geo' || activeChar.element === 'hydro')) {
          res.cd_ += 40;
          parts.push('2命暴伤 +40%');
        }
        if (c >= 4) {
          res.def_ += 25;
          parts.push('4命防 +25%');
        }
        break;
      }

      case '爱可菲': {
        const hcCount = elemCounts.hydro + elemCounts.cryo;
        const shredTable = [0, 5, 10, 15, 55];
        const shred = shredTable[Math.min(4, hcCount)];
        if ((activeChar.element === 'cryo' || activeChar.element === 'hydro') && shred > 0) {
          res.resShred_ += shred;
          parts.push(`冰水抗 -${shred}%`);
        }
        if (c >= 1 && allHydroCryo && activeChar.element === 'cryo') {
          res.cd_ += 60;
          parts.push('1命冰暴伤 +60%');
        }
        break;
      }

      case '沃雅妮莎': {
        if (activeChar.element === 'cryo' || activeChar.element === 'hydro') {
          // Exact E talent RES shred scaling (Lv.1=12% .. Lv.10=30%, Lv.13=33%)
          const shred = lvE >= 10 ? Math.min(36, 30 + (lvE - 10) * 1.5) : 10 + lvE * 2;
          res.resShred_ += shred;
          parts.push(`E${lvE}级冰水抗 -${shred.toFixed(0)}%`);
        }
        if (c >= 1 && keyVal > 0) {
          const atkAdd = Math.round(keyVal * 0.008);
          res.atk += atkAdd;
          parts.push(`1命攻 +${atkAdd}`);
        }
        if (c >= 2 && (activeChar.element === 'cryo' || activeChar.element === 'hydro')) {
          res.cd_ += 50;
          parts.push('2命冰水暴伤 +50%');
        }
        break;
      }

      case '奥黛塔': {
        if (hasStarGlint) {
          const starBase = Math.min(14, Number(((keyVal / 100) * 0.7).toFixed(1)));
          if (starBase > 0) {
            res.allDmg_ += starBase;
            parts.push(`星烁基础 +${starBase}%`);
          }
        }
        if (c >= 2) {
          if (['cryo', 'electro', 'anemo'].includes(activeChar.element)) {
            res.resShred_ += 20;
            parts.push('2命减抗 -20%');
          }
          res.atk_ += 28;
          parts.push('2命华彩攻 +28%');
        }
        break;
      }

      case '桑多涅': {
        if (hasStarGlint) {
          const starBase = Math.min(14, Number(((keyVal / 100) * 0.7).toFixed(1)));
          if (starBase > 0) {
            res.allDmg_ += starBase;
            parts.push(`星烁基础 +${starBase}%`);
          }
        }
        if (c >= 1 && hasStarGlint) {
          res.allDmg_ += 30;
          parts.push('1命全队星烁 +30%');
        }
        break;
      }

      case '芙宁娜': {
        // Exact Furina Q scaling: Lv.1=0.07% .. Lv.10=0.25% .. Lv.13=0.31% per fanfare
        const perStack = Math.min(0.35, 0.05 + lvQ * 0.02);
        const cap = c >= 1 ? 400 : 300;
        const dmg = Math.round(perStack * cap);
        res.allDmg_ += dmg;
        parts.push(`Q${lvQ}级满气氛增伤 +${dmg}%、激活猎人4`);
        break;
      }

      case '希诺宁': {
        if (['pyro', 'hydro', 'electro', 'cryo', 'geo'].includes(activeChar.element)) {
          // Exact Xilonen E RES shred: Lv.1=9% .. Lv.10=36% .. Lv.13=45%
          const shred = Math.min(45, 6 + lvE * 3);
          res.resShred_ += shred;
          parts.push(`E${lvE}级减抗 -${shred}%`);
        }
        if (c >= 2) {
          if (activeChar.element === 'geo') {
            res.allDmg_ += 50;
            parts.push('2命岩伤 +50%');
          } else if (activeChar.element === 'pyro') {
            res.atk_ += 45;
            parts.push('2命火攻 +45%');
          } else if (activeChar.element === 'hydro') {
            res.hp_ += 45;
            parts.push('2命水生 +45%');
          } else if (activeChar.element === 'cryo') {
            res.cd_ += 60;
            parts.push('2命冰暴伤 +60%');
          }
        }
        break;
      }

      case '茜特菈莉': {
        if (activeChar.element === 'pyro' || activeChar.element === 'hydro') {
          const shred = c >= 2 ? 40 : 20;
          res.resShred_ += shred;
          parts.push(`火水抗 -${shred}%`);
        }
        if (c >= 2) {
          res.em += 250;
          parts.push('2命精通 +250');
        }
        break;
      }

      case '伊安珊': {
        // Scales with Q level (~480 at Lv6, ~690 at Lv10, ~810 at Lv13)
        const flatAtk = Math.round(330 + lvQ * 36);
        res.atk += flatAtk;
        parts.push(`Q${lvQ}级攻击 +${flatAtk}`);
        if (c >= 2) {
          res.atk_ += 30;
          parts.push('2命攻 +30%');
        }
        if (c >= 6) {
          res.allDmg_ += 25;
          parts.push('6命增伤 +25%');
        }
        break;
      }

      case '班尼特': {
        // Exact Bennett Q ATK ratio: Lv.1=56% .. Lv.10=101%, Lv.13=119% (+20% at C1+)
        const ratio = (0.5 + lvQ * 0.052 + (c >= 1 ? 0.2 : 0));
        const flatAtk = Math.round(keyVal * ratio);
        res.atk += flatAtk;
        parts.push(`Q${lvQ}级攻击 +${flatAtk}`);
        if (c >= 6 && activeChar.element === 'pyro') {
          res.elemDmg_ += 15;
          parts.push('6命火伤 +15%');
        }
        break;
      }

      case '枫原万叶': {
        if (['pyro', 'hydro', 'electro', 'cryo'].includes(activeChar.element)) {
          const dmg = Number((keyVal * 0.04).toFixed(1));
          res.elemDmg_ += dmg;
          parts.push(`增伤 +${dmg}% (${keyVal}精通)`);
        }
        if (c >= 2) {
          res.em += 200;
          parts.push('2命精通 +200');
        }
        break;
      }

      case '夏沃蕾': {
        if (allPyroElectro && (activeChar.element === 'pyro' || activeChar.element === 'electro')) {
          const atkPct = Math.min(40, Math.round((keyVal / 1000) * 1));
          res.resShred_ += 40;
          res.atk_ += atkPct;
          parts.push('雷火抗 -40%', `攻 +${atkPct}%`);
          if (c >= 6) {
            res.elemDmg_ += 60;
            parts.push('6命雷火增伤 +60%');
          }
        }
        break;
      }

      case '玛薇卡': {
        res.allDmg_ += 30;
        parts.push('基扬戈兹增伤 +30%');
        break;
      }

      case '兹白': {
        if (isAscendantGleam && activeChar.element === 'geo') {
          const baseLunar = Math.min(14, Number(((keyVal / 100) * 0.7).toFixed(1)));
          res.allDmg_ += baseLunar;
          parts.push(`月结晶 +${baseLunar}%`);
          if (c >= 2) {
            res.allDmg_ += 30;
            parts.push('2命月结晶 +30%');
          }
        }
        break;
      }

      case '钟离': {
        res.resShred_ += 20;
        parts.push('护盾全抗 -20%');
        break;
      }

      case '闲云': {
        res.cr_ += 4;
        parts.push('下落暴击 +4%');
        break;
      }

      case '申鹤': {
        if (activeChar.element === 'cryo') {
          const shred = Math.min(15, 5 + lvQ);
          res.resShred_ += shred;
          res.elemDmg_ += 15;
          res.allDmg_ += 15;
          parts.push(`Q${lvQ}级冰抗 -${shred}%`, '冰伤/技能 +30%');
        }
        break;
      }

      case '五郎': {
        if (activeChar.element === 'geo') {
          const flatDef = Math.round(180 + lvE * 20);
          res.def += flatDef;
          res.def_ += 25;
          parts.push(`E${lvE}级防 +${flatDef}`, '防 +25%');
          if (elemCounts.geo >= 3) {
            res.elemDmg_ += 15;
            parts.push('三岩岩伤 +15%');
          }
          if (c >= 6) {
            res.cd_ += 40;
            parts.push('6命岩暴伤 +40%');
          }
        }
        break;
      }

      case '夜兰': {
        res.allDmg_ += 35;
        parts.push('场上增伤 +35%');
        break;
      }

      case '纳西妲': {
        const emAdd = Math.min(250, Math.round(keyVal * 0.25));
        res.em += emAdd;
        parts.push(`精通 +${emAdd}`);
        break;
      }

      case '八重神子': {
        if (hasSuperconduct) {
          parts.push('后台挂雷触发超导/星超导');
        }
        break;
      }
    }

    // Teammate Support Weapons (deduplicated)
    if (wName === '讨龙英杰谭' && !appliedTTDS) {
      appliedTTDS = true;
      const ttdsAtk = 24 + (wRef - 1) * 6;
      res.atk_ += ttdsAtk;
      parts.push(`讨龙精${wRef}攻 +${ttdsAtk}%`);
    } else if (wName === '苍古自由之誓' && !appliedFreedomSworn) {
      appliedFreedomSworn = true;
      const fsAtk = 20 + (wRef - 1) * 5;
      res.atk_ += fsAtk;
      parts.push(`苍古精${wRef}攻 +${fsAtk}%`);
    } else if (wName === '岩峰巡歌') {
      const patrolDmg = Number((25.6 + (wRef - 1) * 6.4).toFixed(1));
      res.elemDmg_ += patrolDmg;
      parts.push(`岩峰巡歌增伤 +${patrolDmg}%`);
    }

    // Teammate Support 4pc Artifact Sets (non-stacking deduplicated!)
    if (supSet && supSet !== 'none' && !appliedSupportSets.has(supSet)) {
      if (supSet === 'TenacityOfTheMillelith') {
        appliedSupportSets.add(supSet);
        res.atk_ += 20;
        res.shieldStrength_ += 30;
        parts.push('千岩4攻 +20%');
      } else if (supSet === 'NoblesseOblige') {
        appliedSupportSets.add(supSet);
        res.atk_ += 20;
        parts.push('宗室4攻 +20%');
      } else if (supSet === 'ScrollOfTheHeroOfCinderCity') {
        appliedSupportSets.add(supSet);
        res.elemDmg_ += 40;
        parts.push('勇者4增伤 +40%');
      } else if (
        supSet === 'ViridescentVenerer' &&
        ['pyro', 'hydro', 'electro', 'cryo'].includes(activeChar.element)
      ) {
        appliedSupportSets.add(supSet);
        res.resShred_ += 40;
        parts.push('风套4减抗 -40%');
      } else if (supSet === 'HeartOfTheFurnace' && hasStarGlint) {
        appliedSupportSets.add(supSet);
        res.hasTeamHeartOfFurnace4 = true;
        res.allDmg_ += 50;
        parts.push('炉火4星烁 +50%');
      }
    }

    if (parts.length > 0) {
      res.notes.push({ source: tag, effect: parts.join('、') });
    }
  }

  return res;
}
