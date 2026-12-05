import type { ActiveCharacterProfile, ElementType } from '../engine/types';

export interface TeammateSlot {
  id: string; // Chinese name / key in TEAMMATE_CATALOG
  constellation: number; // 0..6
}

export interface TeammateDefinition {
  id: string;
  name: string;
  element: ElementType;
  defaultConstellation: number;
  isMoonsign?: boolean; // 月兆角色 (+1 Moonsign level)
  isNatlan?: boolean; // 纳塔夜魂角色
  isStarReaction?: boolean; // 星烁体系角色
  roleTag: string;
  skillSummary: string;
}

export interface ActiveBuffNote {
  source: string;
  effect: string;
}

export interface ComputedTeamSynergy {
  // Team elemental composition & mechanic flags
  moonsignLevel: number; // 0 = none, 1 = 初辉, >=2 = 满辉
  hasHydroResonance: boolean;
  hasPyroResonance: boolean;
  hasGeoResonance: boolean;
  hasCryoResonance: boolean;
  hasFurina: boolean;
  hasXianyun: boolean;
  hasSuperconduct: boolean; // Cryo + Electro in squad
  hasStarSwirl: boolean; // Cryo + Anemo in squad
  hasStarGlint: boolean; // Sandrone / Odette / Vodyanitsa star reaction squad
  // Aggregate combat buffs applied to the active character
  hp_: number;
  atk: number;
  atk_: number;
  def: number;
  def_: number;
  em: number;
  cr_: number; // Combat Crit Rate from teammates + resonances (not shown on raw artifact panel)
  cd_: number;
  elemDmg_: number;
  allDmg_: number;
  shieldStrength_: number;
  resShred_: number; // Enemy resistance reduction for active character's element
  // Human-readable breakdown of every active buff
  notes: ActiveBuffNote[];
}

export const TEAMMATE_CATALOG: Record<string, TeammateDefinition> = {
  哥伦比娅: {
    id: '哥伦比娅',
    name: '哥伦比娅',
    element: 'hydro',
    defaultConstellation: 0,
    isMoonsign: true,
    roleTag: '月兆水副C/月曜增伤',
    skillSummary: '月兆+1，月曜基础增伤+7%；2命月结晶场上防+350/擢升+7%；6命月曜对应元素暴伤+80%。',
  },
  莉奈娅: {
    id: '莉奈娅',
    name: '莉奈娅',
    element: 'geo',
    defaultConstellation: 0,
    isMoonsign: true,
    roleTag: '月兆岩副C/减岩抗/精通',
    skillSummary: '月兆+1，降岩抗15%(满辉30%)，月兆场上角色精通+5%防御(约+125)；2命水岩暴伤+40%；4命场上防+25%。',
  },
  叶洛亚: {
    id: '叶洛亚',
    name: '叶洛亚',
    element: 'geo',
    defaultConstellation: 6,
    isMoonsign: true,
    roleTag: '月兆岩专辅/双爆精通',
    skillSummary: '0命岩伤暴击+5%/暴伤+10%/满辉精通+50；4命场上防+200；满命强化为岩伤暴击+10%/暴伤+30%/满辉精通+80。',
  },
  奥黛塔: {
    id: '奥黛塔',
    name: '奥黛塔',
    element: 'cryo',
    defaultConstellation: 1,
    isStarReaction: true,
    roleTag: '星烁冰副C/炉火套增伤',
    skillSummary: '触发星超导/星扩散，星烁基础增伤+14%（配炉火4全队星烁+50%）；2命降冰雷/冰风抗20%、华彩攻+28%。',
  },
  桑多涅: {
    id: '桑多涅',
    name: '桑多涅',
    element: 'cryo',
    defaultConstellation: 0,
    isStarReaction: true,
    roleTag: '星超导冰主C/星耀祝礼',
    skillSummary: '开启星超导/星扩散，提供全队星烁基础增伤+14%；1命全队星烁伤害+30%。',
  },
  沃雅妮莎: {
    id: '沃雅妮莎',
    name: '沃雅妮莎',
    element: 'hydro',
    defaultConstellation: 0,
    isStarReaction: true,
    roleTag: '冰水减抗/治疗/讨龙',
    skillSummary: 'E降冰水抗26%与治疗抗打断（讨龙精5攻+48%）；1命全队攻+0.8%生命；2命冰水暴伤+50%。',
  },
  爱可菲: {
    id: '爱可菲',
    name: '爱可菲',
    element: 'cryo',
    defaultConstellation: 1,
    roleTag: '冰水减抗55%/1命冰暴伤',
    skillSummary: '按水冰人数降冰水抗5%/10%/15%/55%；1命全水冰队全队冰伤暴伤+60%。',
  },
  芙宁娜: {
    id: '芙宁娜',
    name: '芙宁娜',
    element: 'hydro',
    defaultConstellation: 0,
    roleTag: '全队增伤/激活猎人套',
    skillSummary: '0命满气氛全队增伤+75%（1命+100%，3命+124%），烧血激活全队逐影猎人4件套。',
  },
  希诺宁: {
    id: '希诺宁',
    name: '希诺宁',
    element: 'geo',
    defaultConstellation: 0,
    isNatlan: true,
    roleTag: '纳塔减抗36%/勇者套',
    skillSummary: '0命降对应元素抗36%（配勇者4增伤+40%）；2命岩+50%伤/火+45%攻/水+45%生/冰+60%暴伤。',
  },
  茜特菈莉: {
    id: '茜特菈莉',
    name: '茜特菈莉',
    element: 'cryo',
    defaultConstellation: 0,
    isNatlan: true,
    roleTag: '融化冰盾/火水减抗',
    skillSummary: '0命降火水抗20%（配勇者4增伤+40%）；2命精通+250、火水抗再降20%（共40%）。',
  },
  伊安珊: {
    id: '伊安珊',
    name: '伊安珊',
    element: 'electro',
    defaultConstellation: 6,
    isNatlan: true,
    roleTag: '纳塔高额攻拐/勇者套',
    skillSummary: 'Q提供约+690攻击（配勇者4增伤+40%）；2命额外+30%攻；6命额外+25%增伤。',
  },
  班尼特: {
    id: '班尼特',
    name: '班尼特',
    element: 'pyro',
    defaultConstellation: 6,
    roleTag: '高额固定攻击/宗室4',
    skillSummary: 'Q提供+950(5命+1150)攻击力+宗室4(+20%攻)；6命额外火伤+15%。',
  },
  枫原万叶: {
    id: '枫原万叶',
    name: '枫原万叶',
    element: 'anemo',
    defaultConstellation: 0,
    roleTag: '元素增伤40%/风套减抗',
    skillSummary: '约1000精通提供对应元素增伤+40% + 翠绿之影4件套减抗40%；2命场上精通+200。',
  },
  八重神子: {
    id: '八重神子',
    name: '八重神子',
    element: 'electro',
    defaultConstellation: 1,
    roleTag: '后台挂雷/触发星超导',
    skillSummary: '后台持续挂雷触发超导与星超导（激活桑多涅/奥黛塔极星辉域与影灭4件套）。',
  },
  夏沃蕾: {
    id: '夏沃蕾',
    name: '夏沃蕾',
    element: 'pyro',
    defaultConstellation: 6,
    roleTag: '雷火超载减抗/攻拐',
    skillSummary: '纯雷火队降雷火抗40%、攻击+40%；6命满层雷火增伤+60%。',
  },
  玛薇卡: {
    id: '玛薇卡',
    name: '玛薇卡',
    element: 'pyro',
    defaultConstellation: 0,
    isNatlan: true,
    roleTag: '纳塔副C/基扬戈兹增伤',
    skillSummary: 'Q后场上角色增伤平均+30%（配勇者4+40%）；2命降防20%。',
  },
  兹白: {
    id: '兹白',
    name: '兹白',
    element: 'geo',
    defaultConstellation: 2,
    isMoonsign: true,
    roleTag: '月兆岩主C/2命月结晶+30%',
    skillSummary: '月兆+1，全队月结晶基础增伤+14%；2命全队月结晶伤害+30%。',
  },
  那维莱特: {
    id: '那维莱特',
    name: '那维莱特',
    element: 'hydro',
    defaultConstellation: 2,
    roleTag: '水站场主C/双水共鸣',
    skillSummary: '高频生命值波动叠满芙宁娜气氛值，凑双水共鸣(+25%生命)。',
  },
  丝柯克: {
    id: '丝柯克',
    name: '丝柯克',
    element: 'cryo',
    defaultConstellation: 0,
    roleTag: '冰主C/全水冰战技+1级',
    skillSummary: '全水冰队全队元素战技等级+1。',
  },
  钟离: {
    id: '钟离',
    name: '钟离',
    element: 'geo',
    defaultConstellation: 0,
    roleTag: '全元素减抗20%/岩盾',
    skillSummary: '玉璋护盾全元素及物理抗性降低20%。',
  },
  闲云: {
    id: '闲云',
    name: '闲云',
    element: 'anemo',
    defaultConstellation: 0,
    roleTag: '下落增伤/风套/暴击',
    skillSummary: '开启下落攻击体系（激活长夜之誓4），风套减抗40%，满层下落暴击+10%。',
  },
  申鹤: {
    id: '申鹤',
    name: '申鹤',
    element: 'cryo',
    defaultConstellation: 0,
    roleTag: '冰伤专辅/减冰抗15%',
    skillSummary: 'Q降冰抗15%、领域内冰伤+15%，E普攻/战技增伤+15%。',
  },
  五郎: {
    id: '五郎',
    name: '五郎',
    element: 'geo',
    defaultConstellation: 6,
    roleTag: '三岩防御拐/6命岩暴伤',
    skillSummary: '三岩队固定防御+438、防御+25%、岩伤+15%；6命岩伤暴伤+40%。',
  },
  夜兰: {
    id: '夜兰',
    name: '夜兰',
    element: 'hydro',
    defaultConstellation: 0,
    roleTag: '后台挂水/平均增伤35%',
    skillSummary: '固有天赋使场上角色伤害逐步提升（平均+35%增伤），凑双水共鸣。',
  },
  纳西妲: {
    id: '纳西妲',
    name: '纳西妲',
    element: 'dendro',
    defaultConstellation: 0,
    roleTag: '精通拐+250/后台挂草',
    skillSummary: 'Q领域内场上角色元素精通最高+250。',
  },
};

export const TEAMMATE_LIST: TeammateDefinition[] = Object.values(TEAMMATE_CATALOG);

const MOONSIGN_CHAR_NAMES = new Set(['兹白', '哥伦比娅', '莉奈娅', '叶洛亚']);
const STAR_CHAR_NAMES = new Set(['桑多涅', '奥黛塔', '沃雅妮莎']);
const NATLAN_CHAR_NAMES = new Set(['玛薇卡', '瓦雷莎', '希诺宁', '茜特菈莉', '伊安珊', '玛拉妮', '恰斯卡', '基尼奇']);

/**
 * Default recommended 3 teammates for each character (auto-synced with user's showcase constellations when available).
 */
export const DEFAULT_TEAM_PRESETS: Record<string, TeammateSlot[]> = {
  兹白: [
    { id: '哥伦比娅', constellation: 0 },
    { id: '莉奈娅', constellation: 0 },
    { id: '叶洛亚', constellation: 6 },
  ],
  莉奈娅: [
    { id: '兹白', constellation: 2 },
    { id: '哥伦比娅', constellation: 0 },
    { id: '叶洛亚', constellation: 6 },
  ],
  桑多涅: [
    { id: '奥黛塔', constellation: 1 },
    { id: '八重神子', constellation: 1 },
    { id: '沃雅妮莎', constellation: 0 },
  ],
  奥黛塔: [
    { id: '桑多涅', constellation: 0 },
    { id: '八重神子', constellation: 1 },
    { id: '沃雅妮莎', constellation: 0 },
  ],
  八重神子: [
    { id: '桑多涅', constellation: 0 },
    { id: '奥黛塔', constellation: 1 },
    { id: '沃雅妮莎', constellation: 0 },
  ],
  那维莱特: [
    { id: '芙宁娜', constellation: 0 },
    { id: '希诺宁', constellation: 0 },
    { id: '枫原万叶', constellation: 0 },
  ],
  芙宁娜: [
    { id: '那维莱特', constellation: 2 },
    { id: '希诺宁', constellation: 0 },
    { id: '枫原万叶', constellation: 0 },
  ],
  丝柯克: [
    { id: '爱可菲', constellation: 1 },
    { id: '芙宁娜', constellation: 0 },
    { id: '沃雅妮莎', constellation: 0 },
  ],
  爱可菲: [
    { id: '丝柯克', constellation: 0 },
    { id: '芙宁娜', constellation: 0 },
    { id: '沃雅妮莎', constellation: 0 },
  ],
  沃雅妮莎: [
    { id: '丝柯克', constellation: 0 },
    { id: '爱可菲', constellation: 1 },
    { id: '芙宁娜', constellation: 0 },
  ],
  玛薇卡: [
    { id: '茜特菈莉', constellation: 0 },
    { id: '希诺宁', constellation: 0 },
    { id: '班尼特', constellation: 6 },
  ],
  瓦雷莎: [
    { id: '伊安珊', constellation: 6 },
    { id: '夏沃蕾', constellation: 6 },
    { id: '玛薇卡', constellation: 0 },
  ],
  胡桃: [
    { id: '芙宁娜', constellation: 0 },
    { id: '夜兰', constellation: 0 },
    { id: '钟离', constellation: 0 },
  ],
  钟离: [
    { id: '那维莱特', constellation: 2 },
    { id: '芙宁娜', constellation: 0 },
    { id: '枫原万叶', constellation: 0 },
  ],
};

export function getDefaultTeamForCharacter(
  char: ActiveCharacterProfile,
  showcaseRoster: readonly ActiveCharacterProfile[] = [],
): TeammateSlot[] {
  const preset = DEFAULT_TEAM_PRESETS[char.name] ?? [];
  const rosterByName = new Map(showcaseRoster.map((c) => [c.name, c]));

  return preset
    .filter((slot) => slot.id !== char.name)
    .map((slot) => {
      const owned = rosterByName.get(slot.id);
      return {
        id: slot.id,
        constellation: owned ? owned.constellation : slot.constellation,
      };
    });
}

/**
 * Compute ALL automatic team resonances, Moonsign/Star synergy flags,
 * teammate skill/constellation buffs, and active-character teammate-dependent passives!
 */
export function computeTeamSynergy(
  activeChar: ActiveCharacterProfile,
  teammates: readonly TeammateSlot[],
  showcaseRoster: readonly ActiveCharacterProfile[] = [],
): ComputedTeamSynergy {
  const validSlots = teammates.filter(
    (t) => t.id && t.id !== activeChar.name && Boolean(TEAMMATE_CATALOG[t.id]),
  );
  const defs = validSlots.map((t) => ({
    slot: t,
    def: TEAMMATE_CATALOG[t.id],
  }));

  const rosterByName = new Map(showcaseRoster.map((c) => [c.name, c]));

  // Count elements across the 4-person squad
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
  for (const { def } of defs) {
    elemCounts[def.element]++;
  }

  const totalMembers = 1 + defs.length;
  const hasHydroResonance = elemCounts.hydro >= 2;
  const hasPyroResonance = elemCounts.pyro >= 2;
  const hasGeoResonance = elemCounts.geo >= 2;
  const hasCryoResonance = elemCounts.cryo >= 2;
  const hasFurina = defs.some((d) => d.def.id === '芙宁娜');
  const hasXianyun = defs.some((d) => d.def.id === '闲云');
  const hasSuperconduct = elemCounts.cryo >= 1 && elemCounts.electro >= 1;
  const hasStarSwirl = elemCounts.cryo >= 1 && elemCounts.anemo >= 1;

  // Moonsign level (active + teammates)
  let moonsignLevel = MOONSIGN_CHAR_NAMES.has(activeChar.name) ? 1 : 0;
  for (const { def } of defs) {
    if (def.isMoonsign) moonsignLevel++;
  }
  const isAscendantGleam = moonsignLevel >= 2; // 月兆·满辉

  const hasStarGlint =
    STAR_CHAR_NAMES.has(activeChar.name) || defs.some((d) => d.def.isStarReaction);

  const allHydroCryo =
    totalMembers === 4 && elemCounts.hydro + elemCounts.cryo === 4;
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
      effect: activeChar.element === 'geo' ? '伤害 +15%、护盾强效 +15%、岩抗 -20%' : '伤害 +15%、护盾强效 +15%',
    });
  }
  if (hasCryoResonance) {
    res.cr_ += 15;
    res.notes.push({ source: '双冰共鸣', effect: '攻击冰附着/冻结敌人暴击率 +15%' });
  }

  // 2. Active Character's own team-dependent passives
  if (activeChar.name === '兹白') {
    const otherGeo = elemCounts.geo - 1;
    const otherHydro = elemCounts.hydro;
    if (otherGeo > 0) {
      res.def_ += otherGeo * 15;
      res.notes.push({
        source: '兹白·叠嶂峦岫出云',
        effect: `${otherGeo}名其他岩队友 → 防御力 +${otherGeo * 15}%`,
      });
    }
    if (otherHydro > 0) {
      res.em += otherHydro * 60;
      res.notes.push({
        source: '兹白·叠嶂峦岫出云',
        effect: `${otherHydro}名水队友 → 元素精通 +${otherHydro * 60}`,
      });
    }
    if (activeChar.constellation >= 2) {
      res.allDmg_ += 30;
      res.notes.push({ source: '兹白 2命', effect: '月结晶反应伤害 +30%' });
    }
  } else if (activeChar.name === '玛薇卡') {
    res.atk_ += 30;
    res.notes.push({ source: '玛薇卡·炎花献礼', effect: '夜魂迸发攻击力 +30%' });
  } else if (activeChar.name === '瓦雷莎') {
    const natlanCount =
      (NATLAN_CHAR_NAMES.has(activeChar.name) ? 1 : 0) +
      defs.filter((d) => d.def.isNatlan).length;
    const atkBonus = natlanCount >= 2 ? 70 : 35;
    res.atk_ += atkBonus;
    res.notes.push({
      source: '瓦雷莎·英雄二度归来',
      effect: `夜魂迸发攻击力 +${atkBonus}%`,
    });
  }

  // 3. Each Teammate's Skill & Constellation Buffs (sourced from gi.nanoka.cc v7.2)
  for (const { slot, def } of defs) {
    const c = slot.constellation;
    const owned = rosterByName.get(def.id);

    switch (def.id) {
      case '叶洛亚': {
        const parts: string[] = [];
        if (activeChar.element === 'geo') {
          const cr = c >= 6 ? 10 : 5;
          const cd = c >= 6 ? 30 : 10;
          res.cr_ += cr;
          res.cd_ += cd;
          parts.push(`岩伤暴击 +${cr}%`, `暴伤 +${cd}%`);
        }
        if (isAscendantGleam) {
          const em = c >= 6 ? 80 : 50;
          res.em += em;
          parts.push(`满辉精通 +${em}`);
        }
        if (c >= 4) {
          res.def += 200;
          parts.push('4命场上防御 +200');
        }
        if (parts.length > 0) {
          res.notes.push({ source: `叶洛亚 (${c}命)`, effect: parts.join('、') });
        }
        break;
      }

      case '哥伦比娅': {
        const parts: string[] = [];
        if (isAscendantGleam) {
          res.allDmg_ += 7;
          parts.push('月曜基础增伤 +7%');
        }
        if (c >= 2 && isAscendantGleam) {
          if (activeChar.element === 'geo') {
            res.def += 350;
            parts.push('2命月结晶防御 +350');
          } else if (activeChar.element === 'electro') {
            res.atk += 350;
            parts.push('2命月感电攻击 +350');
          } else {
            res.em += 122;
            parts.push('2命月绽放精通 +122');
          }
          res.allDmg_ += 7;
          parts.push('月曜擢升 +7%');
        }
        if (c >= 6 && isAscendantGleam) {
          res.cd_ += 80;
          parts.push('6命月曜暴伤 +80%');
        }
        if (parts.length > 0) {
          res.notes.push({ source: `哥伦比娅 (${c}命)`, effect: parts.join('、') });
        }
        break;
      }

      case '莉奈娅': {
        const parts: string[] = [];
        if (activeChar.element === 'geo') {
          const shred = isAscendantGleam ? 30 : 15;
          res.resShred_ += shred;
          parts.push(`岩抗 -${shred}%`);
        }
        if (MOONSIGN_CHAR_NAMES.has(activeChar.name)) {
          // 5% of Linnea's DEF (estimate ~2500 if not calculated, or 2800 if owned)
          const estDef = owned ? 2600 : 2400;
          const emGain = Math.round(estDef * 0.05);
          res.em += emGain;
          parts.push(`月兆场上精通 +${emGain}`);
        }
        if (isAscendantGleam && activeChar.element === 'geo') {
          res.allDmg_ += 14;
          parts.push('月结晶基础增伤 +14%');
        }
        if (c >= 2 && (activeChar.element === 'geo' || activeChar.element === 'hydro')) {
          res.cd_ += 40;
          parts.push('2命水岩暴伤 +40%');
        }
        if (c >= 4) {
          res.def_ += 25;
          parts.push('4命场上防御 +25%');
        }
        if (parts.length > 0) {
          res.notes.push({ source: `莉奈娅 (${c}命)`, effect: parts.join('、') });
        }
        break;
      }

      case '爱可菲': {
        const parts: string[] = [];
        const hcCount = elemCounts.hydro + elemCounts.cryo;
        const shredTable = [0, 5, 10, 15, 55];
        const shred = shredTable[Math.min(4, hcCount)];
        if ((activeChar.element === 'cryo' || activeChar.element === 'hydro') && shred > 0) {
          res.resShred_ += shred;
          parts.push(`冰水抗 -${shred}%`);
        }
        if (c >= 1 && allHydroCryo && activeChar.element === 'cryo') {
          res.cd_ += 60;
          parts.push('1命全水冰队冰暴伤 +60%');
        }
        if (parts.length > 0) {
          res.notes.push({ source: `爱可菲 (${c}命)`, effect: parts.join('、') });
        }
        break;
      }

      case '沃雅妮莎': {
        const parts: string[] = [];
        if (activeChar.element === 'cryo' || activeChar.element === 'hydro') {
          res.resShred_ += 26;
          parts.push('冰水抗 -26%');
        }
        if (owned?.weapon.name === '讨龙英杰谭') {
          res.atk_ += 48;
          parts.push('讨龙精5攻击 +48%');
        }
        if (c >= 1) {
          res.atk += 480;
          parts.push('1命全队攻击 +480');
        }
        if (c >= 2 && (activeChar.element === 'cryo' || activeChar.element === 'hydro')) {
          res.cd_ += 50;
          parts.push('2命冰水暴伤 +50%');
        }
        if (parts.length > 0) {
          res.notes.push({ source: `沃雅妮莎 (${c}命)`, effect: parts.join('、') });
        }
        break;
      }

      case '奥黛塔': {
        const parts: string[] = [];
        if (hasStarGlint) {
          res.allDmg_ += 64; // 14% 固有星烁基础 + 50% 炉火4全队星烁
          parts.push('星烁基础+14%、炉火4全队星烁+50%');
        }
        if (c >= 2) {
          if (activeChar.element === 'cryo' || activeChar.element === 'electro' || activeChar.element === 'anemo') {
            res.resShred_ += 20;
            parts.push('2命减抗 -20%');
          }
          res.atk_ += 28;
          parts.push('2命华彩攻击 +28%');
        }
        if (parts.length > 0) {
          res.notes.push({ source: `奥黛塔 (${c}命)`, effect: parts.join('、') });
        }
        break;
      }

      case '桑多涅': {
        const parts: string[] = [];
        if (hasStarGlint) {
          res.allDmg_ += 14;
          parts.push('星烁基础增伤 +14%');
        }
        if (c >= 1 && hasStarGlint) {
          res.allDmg_ += 30;
          parts.push('1命全队星烁 +30%');
        }
        if (parts.length > 0) {
          res.notes.push({ source: `桑多涅 (${c}命)`, effect: parts.join('、') });
        }
        break;
      }

      case '芙宁娜': {
        const dmg = c >= 3 ? 124 : c >= 1 ? 100 : 75;
        res.allDmg_ += dmg;
        res.notes.push({
          source: `芙宁娜 (${c}命)`,
          effect: `满气氛全队增伤 +${dmg}%、烧血激活逐影猎人4`,
        });
        break;
      }

      case '希诺宁': {
        const parts: string[] = [];
        if (['pyro', 'hydro', 'electro', 'cryo', 'geo'].includes(activeChar.element)) {
          res.resShred_ += 36;
          res.elemDmg_ += 40; // 烬城勇者绘卷4
          parts.push('减抗 -36%', '勇者4增伤 +40%');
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
        if (parts.length > 0) {
          res.notes.push({ source: `希诺宁 (${c}命)`, effect: parts.join('、') });
        }
        break;
      }

      case '茜特菈莉': {
        const parts: string[] = [];
        if (activeChar.element === 'pyro' || activeChar.element === 'hydro') {
          const shred = c >= 2 ? 40 : 20;
          res.resShred_ += shred;
          res.elemDmg_ += 40; // 勇者4
          parts.push(`火水抗 -${shred}%`, '勇者4增伤 +40%');
        }
        if (c >= 2) {
          res.em += 250;
          parts.push('2命精通 +250');
        }
        if (parts.length > 0) {
          res.notes.push({ source: `茜特菈莉 (${c}命)`, effect: parts.join('、') });
        }
        break;
      }

      case '伊安珊': {
        const parts: string[] = ['动能标示攻击 +690', '勇者4增伤 +40%'];
        res.atk += 690;
        res.elemDmg_ += 40;
        if (c >= 2) {
          res.atk_ += 30;
          parts.push('2命攻击 +30%');
        }
        if (c >= 6) {
          res.allDmg_ += 25;
          parts.push('6命增伤 +25%');
        }
        res.notes.push({ source: `伊安珊 (${c}命)`, effect: parts.join('、') });
        break;
      }

      case '班尼特': {
        const flatAtk = c >= 5 ? 1150 : 950;
        res.atk += flatAtk;
        res.atk_ += 20; // 宗室4
        const parts = [`Q固定攻击 +${flatAtk}`, '宗室4攻击 +20%'];
        if (c >= 6 && activeChar.element === 'pyro') {
          res.elemDmg_ += 15;
          parts.push('6命火伤 +15%');
        }
        res.notes.push({ source: `班尼特 (${c}命)`, effect: parts.join('、') });
        break;
      }

      case '枫原万叶': {
        const parts: string[] = [];
        if (['pyro', 'hydro', 'electro', 'cryo'].includes(activeChar.element)) {
          res.elemDmg_ += 40;
          res.resShred_ += 40;
          parts.push('元素增伤 +40%', '风套减抗 -40%');
        }
        if (c >= 2) {
          res.em += 200;
          parts.push('2命精通 +200');
        }
        if (parts.length > 0) {
          res.notes.push({ source: `枫原万叶 (${c}命)`, effect: parts.join('、') });
        }
        break;
      }

      case '夏沃蕾': {
        if (allPyroElectro && (activeChar.element === 'pyro' || activeChar.element === 'electro')) {
          res.resShred_ += 40;
          res.atk_ += 40;
          const parts = ['雷火抗 -40%', '攻击 +40%'];
          if (c >= 6) {
            res.elemDmg_ += 60;
            parts.push('6命雷火增伤 +60%');
          }
          res.notes.push({ source: `夏沃蕾 (${c}命)`, effect: parts.join('、') });
        }
        break;
      }

      case '玛薇卡': {
        res.allDmg_ += 30;
        res.notes.push({ source: `玛薇卡 (${c}命)`, effect: '基扬戈兹场上增伤 +30%' });
        break;
      }

      case '兹白': {
        if (isAscendantGleam && activeChar.element === 'geo') {
          res.allDmg_ += 14;
          const parts = ['月结晶基础增伤 +14%'];
          if (c >= 2) {
            res.allDmg_ += 30;
            parts.push('2命月结晶 +30%');
          }
          res.notes.push({ source: `兹白 (${c}命)`, effect: parts.join('、') });
        }
        break;
      }

      case '钟离': {
        res.resShred_ += 20;
        res.notes.push({ source: '钟离', effect: '玉璋护盾全元素抗性 -20%' });
        break;
      }

      case '闲云': {
        const parts: string[] = [];
        if (['pyro', 'hydro', 'electro', 'cryo'].includes(activeChar.element)) {
          res.resShred_ += 40;
          parts.push('风套减抗 -40%');
        }
        res.cr_ += 4;
        parts.push('下落暴击 +4%');
        res.notes.push({ source: `闲云 (${c}命)`, effect: parts.join('、') });
        break;
      }

      case '申鹤': {
        if (activeChar.element === 'cryo') {
          res.resShred_ += 15;
          res.elemDmg_ += 15;
          res.allDmg_ += 15;
          res.notes.push({ source: `申鹤 (${c}命)`, effect: '冰抗 -15%、冰伤 +15%、技能增伤 +15%' });
        }
        break;
      }

      case '五郎': {
        if (activeChar.element === 'geo') {
          res.def += 438;
          res.def_ += 25;
          const parts = ['固定防御 +438', '防御 +25%'];
          if (elemCounts.geo >= 3) {
            res.elemDmg_ += 15;
            parts.push('三岩岩伤 +15%');
          }
          if (c >= 6) {
            res.cd_ += 40;
            parts.push('6命岩暴伤 +40%');
          }
          res.notes.push({ source: `五郎 (${c}命)`, effect: parts.join('、') });
        }
        break;
      }

      case '夜兰': {
        res.allDmg_ += 35;
        res.notes.push({ source: `夜兰 (${c}命)`, effect: '场上增伤平均 +35%' });
        break;
      }

      case '纳西妲': {
        res.em += 250;
        res.notes.push({ source: `纳西妲 (${c}命)`, effect: '领域内精通 +250' });
        break;
      }

      case '八重神子': {
        if (hasSuperconduct) {
          res.notes.push({ source: '八重神子', effect: '后台挂雷触发超导/星超导（激活影灭4）' });
        }
        break;
      }
    }
  }

  return res;
}
