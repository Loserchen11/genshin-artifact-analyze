import { ENKA_LOC_ZH, ENKA_SET_NAMES_BY_ID } from './enkaMeta';

export interface ArtifactSetBonus {
  hp_?: number;
  atk_?: number;
  def_?: number;
  em?: number;
  er_?: number;
  cr_?: number;
  pyro_dmg_?: number;
  hydro_dmg_?: number;
  electro_dmg_?: number;
  cryo_dmg_?: number;
  anemo_dmg_?: number;
  geo_dmg_?: number;
  dendro_dmg_?: number;
  phys_dmg_?: number;
  na_ca_dmg_?: number;
  skill_dmg_?: number;
  burst_dmg_?: number;
  all_dmg_?: number;
  shield_strength_?: number;
  reaction_bonus_?: number;
  emblemBurstFromER?: boolean;
}

export interface ArtifactSetDefinition {
  key: string;
  name: string;
  shortName: string;
  bonus2Text: string;
  bonus4Text: string;
  bonus2?: ArtifactSetBonus;
  bonus4?: ArtifactSetBonus;
  enkaIconPrefix?: string;
}

export const ARTIFACT_SETS: Record<string, ArtifactSetDefinition> = {
  CrimsonWitchOfFlames: {
    key: 'CrimsonWitchOfFlames',
    name: '炽烈的炎之魔女',
    shortName: '魔女',
    bonus2Text: '火元素伤害加成 +15%',
    bonus4Text: '蒸发/融化系数 +15%，施放E后火伤额外 +7.5% (1层)',
    bonus2: { pyro_dmg_: 15 },
    bonus4: { reaction_bonus_: 0.15, pyro_dmg_: 7.5 },
    enkaIconPrefix: 'UI_RelicIcon_15006',
  },
  ShimenawasReminiscence: {
    key: 'ShimenawasReminiscence',
    name: '追忆之注连',
    shortName: '追忆',
    bonus2Text: '攻击力 +18%',
    bonus4Text: '施放E后普攻/重击/下落伤害 +50%',
    bonus2: { atk_: 18 },
    bonus4: { na_ca_dmg_: 50 },
    enkaIconPrefix: 'UI_RelicIcon_15019',
  },
  MarechausseeHunter: {
    key: 'MarechausseeHunter',
    name: '逐影猎人',
    shortName: '猎人',
    bonus2Text: '普攻/重击伤害 +15%',
    bonus4Text: '生命值变动叠满3层，暴击率 +36%',
    bonus2: { na_ca_dmg_: 15 },
    bonus4: { cr_: 36 },
    enkaIconPrefix: 'UI_RelicIcon_15031',
  },
  GoldenTroupe: {
    key: 'GoldenTroupe',
    name: '黄金剧团',
    shortName: '剧团',
    bonus2Text: '元素战技伤害 +20%',
    bonus4Text: '元素战技伤害额外 +50% (后台满层)',
    bonus2: { skill_dmg_: 20 },
    bonus4: { skill_dmg_: 50 },
    enkaIconPrefix: 'UI_RelicIcon_15032',
  },
  ObsidianCodex: {
    key: 'ObsidianCodex',
    name: '黑曜秘典',
    shortName: '黑曜',
    bonus2Text: '夜魂加持下造成伤害 +15%',
    bonus4Text: '消耗夜魂值后暴击率 +40%',
    bonus2: { all_dmg_: 15 },
    bonus4: { cr_: 40 },
    enkaIconPrefix: 'UI_RelicIcon_15038',
  },
  ScrollOfTheHeroOfCinderCity: {
    key: 'ScrollOfTheHeroOfCinderCity',
    name: '烬城勇者绘卷',
    shortName: '勇者',
    bonus2Text: '触发夜魂迸发恢复6点能量',
    bonus4Text: '触发反应后对应元素全队伤害 +40%',
    bonus2: {},
    bonus4: { all_dmg_: 40 },
    enkaIconPrefix: 'UI_RelicIcon_15037',
  },
  FragmentOfHarmonicWhimsy: {
    key: 'FragmentOfHarmonicWhimsy',
    name: '谐律异想断章',
    shortName: '谐律',
    bonus2Text: '攻击力 +18%',
    bonus4Text: '生命之契变动叠满3层，伤害 +54%',
    bonus2: { atk_: 18 },
    bonus4: { all_dmg_: 54 },
    enkaIconPrefix: 'UI_RelicIcon_15035',
  },
  UnfinishedReverie: {
    key: 'UnfinishedReverie',
    name: '未竟的遐思',
    shortName: '遐思',
    bonus2Text: '攻击力 +18%',
    bonus4Text: '燃烧状态下满层伤害 +50%',
    bonus2: { atk_: 18 },
    bonus4: { all_dmg_: 50 },
    enkaIconPrefix: 'UI_RelicIcon_15036',
  },
  GildedDreams: {
    key: 'GildedDreams',
    name: '饰金之梦',
    shortName: '饰金',
    bonus2Text: '元素精通 +80',
    bonus4Text: '默认3异配队触发反应：精通 +150',
    bonus2: { em: 80 },
    bonus4: { em: 150 },
    enkaIconPrefix: 'UI_RelicIcon_15026',
  },
  DeepwoodMemories: {
    key: 'DeepwoodMemories',
    name: '深林的记忆',
    shortName: '草套',
    bonus2Text: '草元素伤害加成 +15%',
    bonus4Text: '技能命中降低目标草抗 30%',
    bonus2: { dendro_dmg_: 15 },
    bonus4: {},
    enkaIconPrefix: 'UI_RelicIcon_15025',
  },
  EmblemOfSeveredFate: {
    key: 'EmblemOfSeveredFate',
    name: '绝缘之旗印',
    shortName: '绝缘',
    bonus2Text: '元素充能效率 +20%',
    bonus4Text: '基于充能效率的25%提高元素爆发伤害（至多75%）',
    bonus2: { er_: 20 },
    bonus4: { emblemBurstFromER: true },
    enkaIconPrefix: 'UI_RelicIcon_15020',
  },
  TenacityOfTheMillelith: {
    key: 'TenacityOfTheMillelith',
    name: '千岩牢固',
    shortName: '千岩',
    bonus2Text: '生命值 +20%',
    bonus4Text: 'E命中后全队攻击 +20%，护盾强效 +30%',
    bonus2: { hp_: 20 },
    bonus4: { atk_: 20, shield_strength_: 30 },
    enkaIconPrefix: 'UI_RelicIcon_15017',
  },
  VourukashasGlow: {
    key: 'VourukashasGlow',
    name: '花海甘露之光',
    shortName: '花海',
    bonus2Text: '生命值 +20%',
    bonus4Text: 'E与Q伤害提升',
    bonus2: { hp_: 20 },
    bonus4: { skill_dmg_: 10, burst_dmg_: 10 },
    enkaIconPrefix: 'UI_RelicIcon_15030',
  },
  NoblesseOblige: {
    key: 'NoblesseOblige',
    name: '昔日宗室之仪',
    shortName: '宗室',
    bonus2Text: '元素爆发伤害 +20%',
    bonus4Text: '施放Q后全队攻击力 +20%',
    bonus2: { burst_dmg_: 20 },
    bonus4: { atk_: 20 },
    enkaIconPrefix: 'UI_RelicIcon_15007',
  },
  ViridescentVenerer: {
    key: 'ViridescentVenerer',
    name: '翠绿之影',
    shortName: '风套',
    bonus2Text: '风元素伤害加成 +15%',
    bonus4Text: '扩散伤害 +60%，降低对应元素抗性 40%',
    bonus2: { anemo_dmg_: 15 },
    bonus4: {},
    enkaIconPrefix: 'UI_RelicIcon_15002',
  },
  BlizzardStrayer: {
    key: 'BlizzardStrayer',
    name: '冰风迷途的勇士',
    shortName: '冰套',
    bonus2Text: '冰元素伤害加成 +15%',
    bonus4Text: '攻击冰附着/冻结敌人暴击率 +20%~40%（按+20%计）',
    bonus2: { cryo_dmg_: 15 },
    bonus4: { cr_: 20 },
    enkaIconPrefix: 'UI_RelicIcon_14001',
  },
  HeartOfDepth: {
    key: 'HeartOfDepth',
    name: '沉沦之心',
    shortName: '水套',
    bonus2Text: '水元素伤害加成 +15%',
    bonus4Text: '施放E后普攻与重击伤害 +30%',
    bonus2: { hydro_dmg_: 15 },
    bonus4: { na_ca_dmg_: 30 },
    enkaIconPrefix: 'UI_RelicIcon_15016',
  },
  NymphsDream: {
    key: 'NymphsDream',
    name: '水仙之梦',
    shortName: '水仙',
    bonus2Text: '水元素伤害加成 +15%',
    bonus4Text: '满层攻击力 +25%，水元素伤害 +15%',
    bonus2: { hydro_dmg_: 15 },
    bonus4: { atk_: 25, hydro_dmg_: 15 },
    enkaIconPrefix: 'UI_RelicIcon_15029',
  },
  ThunderingFury: {
    key: 'ThunderingFury',
    name: '如雷的盛怒',
    shortName: '如雷',
    bonus2Text: '雷元素伤害加成 +15%',
    bonus4Text: '雷相关反应伤害提升，触发反应减E冷却',
    bonus2: { electro_dmg_: 15 },
    bonus4: {},
    enkaIconPrefix: 'UI_RelicIcon_15005',
  },
  ArchaicPetra: {
    key: 'ArchaicPetra',
    name: '悠古的磐岩',
    shortName: '磐岩',
    bonus2Text: '岩元素伤害加成 +15%',
    bonus4Text: '拾取结晶提供对应元素伤害加成',
    bonus2: { geo_dmg_: 15 },
    bonus4: {},
    enkaIconPrefix: 'UI_RelicIcon_15014',
  },
  HuskOfOpulentDreams: {
    key: 'HuskOfOpulentDreams',
    name: '华馆梦醒形骸记',
    shortName: '华馆',
    bonus2Text: '防御力 +30%',
    bonus4Text: '满4层问答：防御力 +24%，岩元素伤害 +24%',
    bonus2: { def_: 30 },
    bonus4: { def_: 24, geo_dmg_: 24 },
    enkaIconPrefix: 'UI_RelicIcon_15021',
  },
  NighttimeWhispersInTheEchoingWoods: {
    key: 'NighttimeWhispersInTheEchoingWoods',
    name: '回声之林夜话',
    shortName: '回声',
    bonus2Text: '攻击力 +18%',
    bonus4Text: '施放E结晶护盾下岩元素伤害 +50%',
    bonus2: { atk_: 18 },
    bonus4: { geo_dmg_: 50 },
    enkaIconPrefix: 'UI_RelicIcon_15034',
  },
  WanderersTroupe: {
    key: 'WanderersTroupe',
    name: '流浪大地的乐团',
    shortName: '乐团',
    bonus2Text: '元素精通 +80',
    bonus4Text: '法器/弓角色重击伤害 +35%',
    bonus2: { em: 80 },
    bonus4: { na_ca_dmg_: 35 },
    enkaIconPrefix: 'UI_RelicIcon_15003',
  },
  GladiatorsFinale: {
    key: 'GladiatorsFinale',
    name: '角斗士的终幕礼',
    shortName: '角斗士',
    bonus2Text: '攻击力 +18%',
    bonus4Text: '单手剑/双手剑/长柄普攻伤害 +35%',
    bonus2: { atk_: 18 },
    bonus4: { na_ca_dmg_: 35 },
    enkaIconPrefix: 'UI_RelicIcon_15001',
  },
  RetracingBolide: {
    key: 'RetracingBolide',
    name: '逆飞的流星',
    shortName: '逆飞',
    bonus2Text: '护盾强效 +35%',
    bonus4Text: '护盾庇护下普攻与重击伤害 +40%',
    bonus2: { shield_strength_: 35 },
    bonus4: { na_ca_dmg_: 40 },
    enkaIconPrefix: 'UI_RelicIcon_15015',
  },
  VermillionHereafter: {
    key: 'VermillionHereafter',
    name: '辰砂往生录',
    shortName: '辰砂',
    bonus2Text: '攻击力 +18%',
    bonus4Text: '施放Q扣血叠满层：攻击力 +48%',
    bonus2: { atk_: 18 },
    bonus4: { atk_: 48 },
    enkaIconPrefix: 'UI_RelicIcon_15023',
  },
  DesertPavilionChronicle: {
    key: 'DesertPavilionChronicle',
    name: '沙上楼阁史话',
    shortName: '楼阁',
    bonus2Text: '风元素伤害加成 +15%',
    bonus4Text: '重击命中后普攻/重击/下落伤害 +40%',
    bonus2: { anemo_dmg_: 15 },
    bonus4: { na_ca_dmg_: 40 },
    enkaIconPrefix: 'UI_RelicIcon_15027',
  },
  FlowerOfParadiseLost: {
    key: 'FlowerOfParadiseLost',
    name: '乐园遗落之花',
    shortName: '乐园',
    bonus2Text: '元素精通 +80',
    bonus4Text: '绽放/超绽放/烈绽放伤害大幅提升',
    bonus2: { em: 80 },
    bonus4: {},
    enkaIconPrefix: 'UI_RelicIcon_15028',
  },
  EchoesOfAnOffering: {
    key: 'EchoesOfAnOffering',
    name: '来歆余响',
    shortName: '余响',
    bonus2Text: '攻击力 +18%',
    bonus4Text: '普攻概率附带攻击力倍率伤害',
    bonus2: { atk_: 18 },
    bonus4: {},
    enkaIconPrefix: 'UI_RelicIcon_15024',
  },
  PaleFlame: {
    key: 'PaleFlame',
    name: '苍白之火',
    shortName: '苍白',
    bonus2Text: '物理伤害加成 +25%',
    bonus4Text: '满2层攻击力 +18%，物伤翻倍 (+25%)',
    bonus2: { phys_dmg_: 25 },
    bonus4: { atk_: 18, phys_dmg_: 25 },
    enkaIconPrefix: 'UI_RelicIcon_15018',
  },
  OceanHuedClam: {
    key: 'OceanHuedClam',
    name: '海染砗磲',
    shortName: '海染',
    bonus2Text: '治疗加成 +15%',
    bonus4Text: '记录治疗量产生海染泡沫物理伤害',
    bonus2: {},
    bonus4: {},
    enkaIconPrefix: 'UI_RelicIcon_15022',
  },
  SongOfDaysPast: {
    key: 'SongOfDaysPast',
    name: '昔时之歌',
    shortName: '昔时',
    bonus2Text: '治疗加成 +15%',
    bonus4Text: '记录治疗量转化为队伍基础伤害加成',
    bonus2: {},
    bonus4: {},
    enkaIconPrefix: 'UI_RelicIcon_15033',
  },
  LongNightsOath: {
    key: 'LongNightsOath',
    name: '长夜之誓',
    shortName: '长夜',
    bonus2Text: '下落攻击伤害 +25%',
    bonus4Text: '叠满层下落攻击伤害大幅提升',
    bonus2: { na_ca_dmg_: 25 },
    bonus4: { na_ca_dmg_: 75 },
    enkaIconPrefix: 'UI_RelicIcon_15039',
  },
  FinaleOfTheDeepGalleries: {
    key: 'FinaleOfTheDeepGalleries',
    name: '深廊终曲',
    shortName: '深廊',
    bonus2Text: '冰元素伤害加成 +15%',
    bonus4Text: '0能量状态下普攻/爆发伤害 +60%',
    bonus2: { cryo_dmg_: 15 },
    bonus4: { na_ca_dmg_: 60, burst_dmg_: 60 },
    enkaIconPrefix: 'UI_RelicIcon_15040',
  },
  NightOfTheSkysUnveiling: {
    key: 'NightOfTheSkysUnveiling',
    name: '穹境示现之夜',
    shortName: '穹境',
    bonus2Text: '元素精通 +80',
    bonus4Text: '月兆满辉时暴击率 +30%，队伍月曜反应伤害 +10%',
    bonus2: { em: 80 },
    bonus4: { cr_: 30, all_dmg_: 10 },
    enkaIconPrefix: 'UI_RelicIcon_15041',
  },
  SilkenMoonsSerenade: {
    key: 'SilkenMoonsSerenade',
    name: '纺月的夜歌',
    shortName: '纺月',
    bonus2Text: '元素充能效率 +20%',
    bonus4Text: '月兆体系团队精通与月曜反应增益',
    bonus2: { er_: 20 },
    bonus4: {},
    enkaIconPrefix: 'UI_RelicIcon_15042',
  },
  AubadeOfMorningstarAndMoon: {
    key: 'AubadeOfMorningstarAndMoon',
    name: '晨星与月的晓歌',
    shortName: '晨星',
    bonus2Text: '元素精通 +80',
    bonus4Text: '后台且月兆满辉时月曜反应伤害 +60%',
    bonus2: { em: 80 },
    bonus4: { all_dmg_: 60 },
    enkaIconPrefix: 'UI_RelicIcon_15043',
  },
  ADayCarvedFromRisingWinds: {
    key: 'ADayCarvedFromRisingWinds',
    name: '风起之日',
    shortName: '风起',
    bonus2Text: '攻击力 +18%',
    bonus4Text: '风起体系攻击与伤害加成',
    bonus2: { atk_: 18 },
    bonus4: {},
    enkaIconPrefix: 'UI_RelicIcon_15044',
  },
  CelestialGift: {
    key: 'CelestialGift',
    name: '天之美赐',
    shortName: '天赐',
    bonus2Text: '元素充能效率 +20%',
    bonus4Text: '辅助向充能与增益套装',
    bonus2: { er_: 20 },
    bonus4: {},
    enkaIconPrefix: 'UI_RelicIcon_15045',
  },
  DisenchantmentInDeepShadow: {
    key: 'DisenchantmentInDeepShadow',
    name: '影中沉凝的幻灭',
    shortName: '影灭',
    bonus2Text: '攻击力 +18%',
    bonus4Text: '星超导伤害 +40%，攻击受超导/星超导敌人暴击率 +16%',
    bonus2: { atk_: 18 },
    bonus4: { cr_: 16, all_dmg_: 40 },
    enkaIconPrefix: 'UI_RelicIcon_15046',
  },
  ScarletProof: {
    key: 'ScarletProof',
    name: '血红之证',
    shortName: '血红',
    bonus2Text: '攻击力 +18%',
    bonus4Text: '触发星扩散后暴击率 +16%，星扩散伤害 +40%',
    bonus2: { atk_: 18 },
    bonus4: { cr_: 16, all_dmg_: 40 },
    enkaIconPrefix: 'UI_RelicIcon_15047',
  },
  HeartOfTheFurnace: {
    key: 'HeartOfTheFurnace',
    name: '炉火融炼之心',
    shortName: '炉火',
    bonus2Text: '攻击力 +18%',
    bonus4Text: '触发星烁后攻击力 +12%，全队星烁伤害 +50%',
    bonus2: { atk_: 18 },
    bonus4: { atk_: 12, all_dmg_: 50 },
    enkaIconPrefix: 'UI_RelicIcon_15048',
  },
  MaidenBeloved: {
    key: 'MaidenBeloved',
    name: '被怜爱的少女',
    shortName: '少女',
    bonus2Text: '角色造成的治疗效果 +15%',
    bonus4Text: '施放E或Q后队伍受治疗效果 +20%',
    bonus2: {},
    bonus4: {},
    enkaIconPrefix: 'UI_RelicIcon_14004',
  },
  Other: {
    key: 'Other',
    name: '其他套装',
    shortName: '散件',
    bonus2Text: '暂无内置套装词条加成',
    bonus4Text: '暂无内置套装词条加成',
  },
};

export const ARTIFACT_SET_LIST: ArtifactSetDefinition[] = Object.values(ARTIFACT_SETS);

const NAME_TO_SET_KEY = new Map<string, string>();
for (const def of ARTIFACT_SET_LIST) {
  NAME_TO_SET_KEY.set(def.name, def.key);
}

export function getSetDefinition(setKey: string, fallbackName?: string): ArtifactSetDefinition {
  if (ARTIFACT_SETS[setKey]) return ARTIFACT_SETS[setKey];
  const display = fallbackName || setKey;
  return {
    key: setKey,
    name: display,
    shortName: display.length > 4 ? display.slice(0, 4) : display,
    bonus2Text: '自定义 / 扩展套装',
    bonus4Text: '暂无内置加成',
  };
}

export function resolveEnkaSetInfo(
  icon?: string,
  setNameTextMapHash?: string,
): { setKey: string; setName: string } {
  const iconSetIdMatch = icon ? /UI_RelicIcon_(\d+)/.exec(icon) : null;
  const iconSetId = iconSetIdMatch ? iconSetIdMatch[1] : undefined;
  const localizedName =
    (iconSetId ? ENKA_SET_NAMES_BY_ID[iconSetId] : undefined) ??
    (setNameTextMapHash ? ENKA_LOC_ZH[setNameTextMapHash] : undefined);

  // 1. Direct match by official Chinese name (most reliable across all versions!)
  if (localizedName) {
    const byName = NAME_TO_SET_KEY.get(localizedName);
    if (byName) {
      return { setKey: byName, setName: localizedName };
    }
  }

  // 2. Match by icon prefix
  if (icon) {
    for (const setDef of ARTIFACT_SET_LIST) {
      if (setDef.enkaIconPrefix && icon.startsWith(setDef.enkaIconPrefix)) {
        return { setKey: setDef.key, setName: localizedName ?? setDef.name };
      }
    }
  }

  // 3. Preserve real Chinese name even if bonus table doesn't model it yet
  if (localizedName) {
    return { setKey: localizedName, setName: localizedName };
  }

  return { setKey: 'Other', setName: '其他套装' };
}
