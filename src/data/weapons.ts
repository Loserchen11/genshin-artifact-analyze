import type { WeaponDefinition } from '../engine/types';

export const WEAPONS: Record<string, WeaponDefinition> = {
  staff_of_homa: {
    id: 'staff_of_homa',
    enkaItemId: 13501,
    goodKey: 'StaffOfHoma',
    name: '护摩之杖',
    rarity: 5,
    weaponType: 'polearm',
    baseATK: 608,
    substat: { key: 'cd_', value: 66.2 },
    passiveDescription: '生命值提升20%~40%，并按生命上限0.8%~1.6%获得攻击加成；半血以下额外提升1.0%~2.0%生命转攻击。',
  },
  dragons_bane: {
    id: 'dragons_bane',
    enkaItemId: 13401,
    goodKey: 'DragonsBane',
    name: '匣里灭辰',
    rarity: 4,
    weaponType: 'polearm',
    baseATK: 454,
    substat: { key: 'em', value: 221 },
    passiveDescription: '对处于水元素或火元素影响下的敌人，造成的伤害提高20%~36%（默认蒸发/纯火生效）。',
  },
  deathmatch: {
    id: 'deathmatch',
    enkaItemId: 13405,
    goodKey: 'Deathmatch',
    name: '决斗之枪',
    rarity: 4,
    weaponType: 'polearm',
    baseATK: 454,
    substat: { key: 'cr_', value: 36.8 },
    passiveDescription: '身边存在至少2名敌人时攻击与防御提升16%~32%；少于2名敌人时攻击提升24%~48%（按对单24%~48%计）。',
  },
  staff_of_the_scarlet_sands: {
    id: 'staff_of_the_scarlet_sands',
    enkaItemId: 13511,
    goodKey: 'StaffOfTheScarletSands',
    name: '赤沙之杖',
    rarity: 5,
    weaponType: 'polearm',
    baseATK: 542,
    substat: { key: 'cr_', value: 44.1 },
    passiveDescription: '基于元素精通的52%~104%获得攻击力加成（计入1层战技额外28%~56%精通转攻）。',
  },
  black_tassel: {
    id: 'black_tassel',
    enkaItemId: 13303,
    goodKey: 'BlackTassel',
    name: '黑缨枪',
    rarity: 3,
    weaponType: 'polearm',
    baseATK: 354,
    substat: { key: 'hp_', value: 46.9 },
    passiveDescription: '钟离纯盾辅高性价比武器，副词条提供高达 46.9% 生命值加成。',
  },
  favonius_lance: {
    id: 'favonius_lance',
    enkaItemId: 13407,
    goodKey: 'FavoniusLance',
    name: '西风长枪',
    rarity: 4,
    weaponType: 'polearm',
    baseATK: 565,
    substat: { key: 'er_', value: 30.6 },
    passiveDescription: '提供 30.6% 充能，暴击时产无色微粒；推荐配合暴击率 >= 30% 阈值约束使用。',
  },
  vortex_vanquisher: {
    id: 'vortex_vanquisher',
    enkaItemId: 13504,
    goodKey: 'VortexVanquisher',
    name: '贯虹之槊',
    rarity: 5,
    weaponType: 'polearm',
    baseATK: 608,
    substat: { key: 'atk_', value: 49.6 },
    passiveDescription: '护盾强效提升20%~40%，护盾庇护下攻击力加成翻倍（按满层护盾下 +40%~80% 攻击计）。',
  },
};

export const WEAPON_LIST: WeaponDefinition[] = Object.values(WEAPONS);

export function findWeaponByEnkaId(itemId: number): WeaponDefinition | undefined {
  return WEAPON_LIST.find((w) => w.enkaItemId === itemId);
}
