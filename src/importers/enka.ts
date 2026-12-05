import { getSetDefinition, resolveEnkaSetInfo } from '../data/artifactSets';
import { ENKA_CHARACTER_META, ENKA_LOC_ZH, ENKA_WEAPON_NAMES } from '../data/enkaMeta';
import { findWeaponByEnkaId } from '../data/weapons';
import {
  ELEMENT_DMG_STAT,
  type ActiveCharacterProfile,
  type Artifact,
  type ElementType,
  type ShowcaseProfile,
  type ShowcaseWeaponInfo,
  type SlotKey,
  type SpecializedProfileId,
  type StatKey,
  type Substat,
} from '../engine/types';

const ENKA_SLOT_MAP: Record<string, SlotKey> = {
  EQUIP_BRACER: 'flower',
  EQUIP_NECKLACE: 'plume',
  EQUIP_SHOES: 'sands',
  EQUIP_RING: 'goblet',
  EQUIP_DRESS: 'circlet',
};

const ENKA_STAT_MAP: Record<string, StatKey> = {
  FIGHT_PROP_HP: 'hp',
  FIGHT_PROP_HP_PERCENT: 'hp_',
  FIGHT_PROP_ATTACK: 'atk',
  FIGHT_PROP_ATTACK_PERCENT: 'atk_',
  FIGHT_PROP_DEFENSE: 'def',
  FIGHT_PROP_DEFENSE_PERCENT: 'def_',
  FIGHT_PROP_ELEMENT_MASTERY: 'em',
  FIGHT_PROP_CHARGE_EFFICIENCY: 'er_',
  FIGHT_PROP_CRITICAL: 'cr_',
  FIGHT_PROP_CRITICAL_HURT: 'cd_',
  FIGHT_PROP_HEAL_ADD: 'heal_',
  FIGHT_PROP_FIRE_ADD_HURT: 'pyro_dmg_',
  FIGHT_PROP_WATER_ADD_HURT: 'hydro_dmg_',
  FIGHT_PROP_ELEC_ADD_HURT: 'electro_dmg_',
  FIGHT_PROP_ICE_ADD_HURT: 'cryo_dmg_',
  FIGHT_PROP_WIND_ADD_HURT: 'anemo_dmg_',
  FIGHT_PROP_ROCK_ADD_HURT: 'geo_dmg_',
  FIGHT_PROP_GRASS_ADD_HURT: 'dendro_dmg_',
  FIGHT_PROP_PHYSICAL_ADD_HURT: 'phys_dmg_',
};

const WEAPON_ICON_FALLBACK_ZH: Record<string, string> = {
  UI_EquipIcon_Sword_Widsith: '苍古自由之誓',
  UI_EquipIcon_Sword_Falcon: '风鹰剑',
  UI_EquipIcon_Sword_Dvalin: '天空之刃',
  UI_EquipIcon_Sword_Narukami: '雾切之回光',
  UI_EquipIcon_Sword_Morax: '磐岩结绿',
  UI_EquipIcon_Sword_Regalis: '静水流涌之辉',
  UI_EquipIcon_Sword_Magnum: '腐殖之剑',
  UI_EquipIcon_Sword_Zephyrus: '西风剑',
  UI_EquipIcon_Sword_Outlaw: '暗巷闪光',
  UI_EquipIcon_Sword_Boreas: '裁叶萃光',
  UI_EquipIcon_Sword_Xochitli: '岩峰巡歌',
  UI_EquipIcon_Pole_Narukami: '薙草之稻光',
  UI_EquipIcon_Pole_BloodMoon: '赤月之形',
  UI_EquipIcon_Pole_Homa: '护摩之杖',
  UI_EquipIcon_Pole_Dvalin: '天空之脊',
  UI_EquipIcon_Pole_Morax: '和璞鸢',
  UI_EquipIcon_Bow_Kirin: '若水',
  UI_EquipIcon_Bow_Amos: '阿莫斯之弓',
  UI_EquipIcon_Bow_Dvalin: '天空之翼',
  UI_EquipIcon_Bow_Widsith: '终末嗟叹之诗',
  UI_EquipIcon_Bow_Narukami: '飞雷之弦振',
  UI_EquipIcon_Bow_Worldbane: '冬极白星',
  UI_EquipIcon_Catalyst_Iudex: '万世流涌大典',
  UI_EquipIcon_Catalyst_Ayus: '千夜浮梦',
  UI_EquipIcon_Catalyst_Dvalin: '天空之卷',
  UI_EquipIcon_Catalyst_Fourwinds: '四风原典',
  UI_EquipIcon_Claymore_RadianceSword: '焚曜千阳',
  UI_EquipIcon_Claymore_Itadorimaru: '赤角石溃杵',
  UI_EquipIcon_Claymore_Wolfmound: '狼的末路',
};

const FIGHT_PROP_ELEM_ID: Record<ElementType, string> = {
  pyro: '40',
  electro: '41',
  hydro: '42',
  dendro: '43',
  anemo: '44',
  geo: '45',
  cryo: '46',
};

export interface EnkaImportResult {
  profile: ShowcaseProfile;
  artifacts: Artifact[];
  warning?: string;
}

interface EnkaRawResponse {
  playerInfo?: {
    nickname?: string;
    level?: number;
    signature?: string;
  };
  avatarInfoList?: Array<{
    avatarId: number;
    skillDepotId?: number;
    propMap?: Record<string, { val?: string }>;
    fightPropMap?: Record<string, number>;
    talentIdList?: number[];
    skillLevelMap?: Record<string, number>;
    proudSkillExtraLevelMap?: Record<string, number>;
    equipList?: Array<{
      itemId: number;
      reliquary?: { level?: number };
      weapon?: { level?: number; affixMap?: Record<string, number> };
      flat?: {
        itemType?: string;
        equipType?: string;
        rankLevel?: number;
        icon?: string;
        nameTextMapHash?: string;
        setNameTextMapHash?: string;
        weaponStats?: Array<{ appendPropId?: string; statValue?: number }>;
        reliquaryMainstat?: { mainPropId?: string; statValue?: number };
        reliquarySubstats?: Array<{ appendPropId?: string; statValue?: number }>;
      };
    }>;
  }>;
  error?: string;
}

function resolveCharacterMeta(avatarId: number, skillDepotId?: number) {
  // Traveler has depot-specific keys like "10000005-504"
  if (skillDepotId) {
    const compositeKey = `${avatarId}-${skillDepotId}`;
    if (ENKA_CHARACTER_META[compositeKey]) {
      return ENKA_CHARACTER_META[compositeKey];
    }
  }
  if (ENKA_CHARACTER_META[String(avatarId)]) {
    return ENKA_CHARACTER_META[String(avatarId)];
  }
  return {
    name: '未知旅行者',
    element: 'anemo' as ElementType,
    weaponType: 'sword' as const,
    rarity: 5 as const,
    icon: '',
    skillOrder: [] as number[],
    proudMap: {} as Record<string, number>,
  };
}

/**
 * Deduce the character's innate ascension bonus stat (e.g. CR%, CD%, ER%, EM, Elem DMG%, HP%/ATK%/DEF%)
 * by comparing Enka's fightPropMap totals against equipped weapon + artifacts + 2pc set bonuses.
 */
function deduceAscensionStat(
  element: ElementType,
  fightPropMap: Record<string, number> | undefined,
  weapon: ShowcaseWeaponInfo,
  equippedArtifacts: readonly Artifact[],
): { key: StatKey; value: number } | undefined {
  if (!fightPropMap) return undefined;

  const gearTotals: Partial<Record<StatKey, number>> = {};
  const addGear = (k: StatKey, v: number) => {
    gearTotals[k] = (gearTotals[k] ?? 0) + v;
  };

  if (weapon.substat) {
    addGear(weapon.substat.key, weapon.substat.value);
  }

  const setCounts = new Map<string, number>();
  for (const art of equippedArtifacts) {
    addGear(art.mainStatKey, art.mainStatValue);
    for (const sub of art.substats) {
      addGear(sub.key, sub.value);
    }
    setCounts.set(art.setKey, (setCounts.get(art.setKey) ?? 0) + 1);
  }

  // Include 2pc static set bonuses so they aren't misattributed as character ascension stats
  for (const [setKey, cnt] of setCounts.entries()) {
    if (cnt >= 2) {
      const b2 = getSetDefinition(setKey).bonus2;
      if (!b2) continue;
      if (b2.hp_) addGear('hp_', b2.hp_);
      if (b2.atk_) addGear('atk_', b2.atk_);
      if (b2.def_) addGear('def_', b2.def_);
      if (b2.em) addGear('em', b2.em);
      if (b2.er_) addGear('er_', b2.er_);
      if (b2.pyro_dmg_) addGear('pyro_dmg_', b2.pyro_dmg_);
      if (b2.hydro_dmg_) addGear('hydro_dmg_', b2.hydro_dmg_);
      if (b2.electro_dmg_) addGear('electro_dmg_', b2.electro_dmg_);
      if (b2.cryo_dmg_) addGear('cryo_dmg_', b2.cryo_dmg_);
      if (b2.anemo_dmg_) addGear('anemo_dmg_', b2.anemo_dmg_);
      if (b2.geo_dmg_) addGear('geo_dmg_', b2.geo_dmg_);
      if (b2.dendro_dmg_) addGear('dendro_dmg_', b2.dendro_dmg_);
      if (b2.phys_dmg_) addGear('phys_dmg_', b2.phys_dmg_);
    }
  }

  // Check Crit Rate (base 5%)
  const crDiff = (fightPropMap['20'] ?? 0.05) * 100 - 5 - (gearTotals.cr_ ?? 0);
  if (crDiff >= 4.0 && crDiff <= 25.0) {
    return { key: 'cr_', value: Number(crDiff.toFixed(1)) };
  }

  // Check Crit DMG (base 50%)
  const cdDiff = (fightPropMap['22'] ?? 0.5) * 100 - 50 - (gearTotals.cd_ ?? 0);
  if (cdDiff >= 8.0 && cdDiff <= 45.0) {
    return { key: 'cd_', value: Number(cdDiff.toFixed(1)) };
  }

  // Check Elemental DMG Bonus for character's own element
  const elemPropId = FIGHT_PROP_ELEM_ID[element];
  const elemKey = ELEMENT_DMG_STAT[element];
  const elemDiff = (fightPropMap[elemPropId] ?? 0) * 100 - (gearTotals[elemKey] ?? 0);
  if (elemDiff >= 5.0 && elemDiff <= 36.0) {
    return { key: elemKey, value: Number(elemDiff.toFixed(1)) };
  }

  // Check Energy Recharge (base 100%)
  const erDiff = (fightPropMap['23'] ?? 1) * 100 - 100 - (gearTotals.er_ ?? 0);
  if (erDiff >= 6.0 && erDiff <= 40.0) {
    return { key: 'er_', value: Number(erDiff.toFixed(1)) };
  }

  // Check Elemental Mastery
  const emDiff = (fightPropMap['28'] ?? 0) - (gearTotals.em ?? 0);
  if (emDiff >= 20 && emDiff <= 140) {
    return { key: 'em', value: Math.round(emDiff) };
  }

  // Check HP% / ATK% / DEF% from total fightPropMap['2000'/'2001'/'2002']
  const baseHP = fightPropMap['1'] ?? 0;
  const maxHP = fightPropMap['2000'] ?? 0;
  if (baseHP > 0 && maxHP > baseHP) {
    const impliedHpPct = ((maxHP - (gearTotals.hp ?? 0)) / baseHP - 1) * 100 - (gearTotals.hp_ ?? 0);
    if (impliedHpPct >= 5.0 && impliedHpPct <= 35.0) {
      return { key: 'hp_', value: Number(impliedHpPct.toFixed(1)) };
    }
  }

  const totalBaseATK = fightPropMap['4'] ?? 0;
  const totalATK = fightPropMap['2001'] ?? 0;
  if (totalBaseATK > 0 && totalATK > totalBaseATK) {
    const impliedAtkPct =
      ((totalATK - (gearTotals.atk ?? 0)) / totalBaseATK - 1) * 100 - (gearTotals.atk_ ?? 0);
    if (impliedAtkPct >= 5.0 && impliedAtkPct <= 35.0) {
      return { key: 'atk_', value: Number(impliedAtkPct.toFixed(1)) };
    }
  }

  const baseDEF = fightPropMap['7'] ?? 0;
  const totalDEF = fightPropMap['2002'] ?? 0;
  if (baseDEF > 0 && totalDEF > baseDEF) {
    const impliedDefPct =
      ((totalDEF - (gearTotals.def ?? 0)) / baseDEF - 1) * 100 - (gearTotals.def_ ?? 0);
    if (impliedDefPct >= 6.0 && impliedDefPct <= 40.0) {
      return { key: 'def_', value: Number(impliedDefPct.toFixed(1)) };
    }
  }

  return undefined;
}

export function parseEnkaPayload(uid: string, raw: EnkaRawResponse): EnkaImportResult {
  const nickname = raw.playerInfo?.nickname ?? `旅行者`;
  const adventureRank = raw.playerInfo?.level ?? 0;
  const signature = raw.playerInfo?.signature ?? '';

  const avatarList = raw.avatarInfoList ?? [];
  if (avatarList.length === 0) {
    return {
      profile: {
        uid,
        nickname,
        adventureRank,
        signature,
        importedAt: Date.now(),
        characters: [],
      },
      artifacts: [],
      warning: `已查询到玩家「${nickname}」（冒险等阶 AR${adventureRank}），但角色展柜未开放「显示角色详情」或暂未放置展示角色。请核对 UID 并在游戏内开启「个人资料 → 展示角色详情」后重试。`,
    };
  }

  const allArtifacts: Artifact[] = [];
  const characters: ActiveCharacterProfile[] = [];

  for (const avatar of avatarList) {
    const meta = resolveCharacterMeta(avatar.avatarId, avatar.skillDepotId);
    const level = Number(avatar.propMap?.['4001']?.val ?? 90) || 90;
    const constellation = (avatar.talentIdList ?? []).length;

    // Resolve Talent Levels (Normal / Skill / Burst) using official SkillOrder & ProudMap
    const skillMap = avatar.skillLevelMap ?? {};
    const extraMap = avatar.proudSkillExtraLevelMap ?? {};
    const skillIds =
      meta.skillOrder.length >= 3
        ? meta.skillOrder
        : Object.keys(skillMap)
            .map(Number)
            .sort((a, b) => a - b);

    const readTalent = (idx: number) => {
      const sid = skillIds[idx];
      if (!sid) return { base: 1, extra: 0 };
      const base = skillMap[String(sid)] ?? 1;
      const proudId = meta.proudMap[String(sid)];
      const extra = proudId ? (extraMap[String(proudId)] ?? 0) : 0;
      return { base, extra };
    };

    const tA = readTalent(0);
    const tE = readTalent(1);
    const tQ = readTalent(2);

    // Parse weapon & artifacts
    let weapon: ShowcaseWeaponInfo = {
      name: '未装备武器',
      rarity: 4,
      level: 1,
      refinement: 1,
      baseATK: 0,
    };
    const equippedArtifacts: Artifact[] = [];

    for (let idx = 0; idx < (avatar.equipList ?? []).length; idx++) {
      const equip = avatar.equipList![idx];
      const flat = equip.flat;
      if (!flat) continue;

      if (flat.itemType === 'ITEM_WEAPON') {
        const matched = findWeaponByEnkaId(equip.itemId);
        const localizedName =
          ENKA_WEAPON_NAMES[String(equip.itemId)] ??
          (flat.nameTextMapHash ? ENKA_LOC_ZH[flat.nameTextMapHash] : undefined) ??
          (flat.icon ? WEAPON_ICON_FALLBACK_ZH[flat.icon] : undefined) ??
          matched?.name ??
          `${flat.rankLevel ?? 4}★武器`;
        const affixVals = Object.values(equip.weapon?.affixMap ?? {});
        const refinement = Math.max(
          1,
          Math.min(5, affixVals.length > 0 ? affixVals[0] + 1 : 1),
        ) as 1 | 2 | 3 | 4 | 5;

        let weaponBaseATK = matched?.baseATK ?? 510;
        let weaponSubstat: { key: StatKey; value: number } | undefined = matched?.substat;

        for (const ws of flat.weaponStats ?? []) {
          if (ws.appendPropId === 'FIGHT_PROP_BASE_ATTACK' && typeof ws.statValue === 'number') {
            weaponBaseATK = ws.statValue;
          } else if (ws.appendPropId && typeof ws.statValue === 'number') {
            const sk = ENKA_STAT_MAP[ws.appendPropId];
            if (sk) {
              weaponSubstat = { key: sk, value: ws.statValue };
            }
          }
        }

        weapon = {
          name: localizedName,
          icon: flat.icon,
          rarity: flat.rankLevel ?? matched?.rarity ?? 5,
          level: equip.weapon?.level ?? 90,
          refinement,
          baseATK: weaponBaseATK,
          substat: weaponSubstat,
          matchedWeaponId: matched?.id,
        };
      } else if (flat.itemType === 'ITEM_RELIQUARY') {
        const slotKey = flat.equipType ? ENKA_SLOT_MAP[flat.equipType] : undefined;
        const mainProp = flat.reliquaryMainstat?.mainPropId;
        const mainStatKey = mainProp ? ENKA_STAT_MAP[mainProp] : undefined;
        const mainStatValue = flat.reliquaryMainstat?.statValue;

        if (!slotKey || !mainStatKey || typeof mainStatValue !== 'number') continue;

        const substats: Substat[] = [];
        for (const sub of flat.reliquarySubstats ?? []) {
          const sk = sub.appendPropId ? ENKA_STAT_MAP[sub.appendPropId] : undefined;
          if (sk && typeof sub.statValue === 'number') {
            substats.push({ key: sk, value: sub.statValue });
          }
        }

        const levelVal = Math.max(0, (equip.reliquary?.level ?? 21) - 1);
        const { setKey, setName } = resolveEnkaSetInfo(flat.icon, flat.setNameTextMapHash);

        const artifact: Artifact = {
          id: `enka_${uid}_${avatar.avatarId}_${slotKey}_${idx}`,
          setKey,
          setName,
          icon: flat.icon,
          slotKey,
          level: levelVal,
          rarity: flat.rankLevel ?? 5,
          mainStatKey,
          mainStatValue,
          substats,
          location: meta.name,
          lock: true,
          source: 'enka',
        };
        equippedArtifacts.push(artifact);
        allArtifacts.push(artifact);
      }
    }

    // Extract exact base stats from fightPropMap
    const fp = avatar.fightPropMap;
    const baseHP = Math.round(fp?.['1'] ?? 12000);
    const totalBaseATK = fp?.['4'] ?? weapon.baseATK + 250;
    const baseATK = Math.max(1, Math.round(totalBaseATK - weapon.baseATK));
    const baseDEF = Math.round(fp?.['7'] ?? 700);
    const ascensionStat = deduceAscensionStat(meta.element, fp, weapon, equippedArtifacts);

    const specializedProfile: SpecializedProfileId | undefined =
      avatar.avatarId === 10000046
        ? 'hutao'
        : avatar.avatarId === 10000030
          ? 'zhongli'
          : undefined;

    characters.push({
      id: `showcase_${uid}_${meta.name}_${avatar.avatarId}`,
      name: meta.name,
      icon: meta.icon,
      element: meta.element,
      weaponType: meta.weaponType,
      rarity: meta.rarity,
      level,
      constellation,
      baseHP,
      baseATK,
      baseDEF,
      ascensionStat,
      talents: {
        normal: tA.base + tA.extra,
        skill: tE.base + tE.extra,
        burst: tQ.base + tQ.extra,
        normalExtra: tA.extra,
        skillExtra: tE.extra,
        burstExtra: tQ.extra,
      },
      weapon,
      equippedArtifacts,
      specializedProfile,
      fromShowcase: true,
    });
  }

  return {
    profile: {
      uid,
      nickname,
      adventureRank,
      signature,
      importedAt: Date.now(),
      characters,
    },
    artifacts: allArtifacts,
  };
}

export async function fetchEnkaByUid(uid: string): Promise<EnkaImportResult> {
  const cleaned = uid.trim();
  if (!/^\d{9,10}$/.test(cleaned)) {
    throw new Error('请输入有效的 9~10 位数字原神 UID。');
  }

  const res = await fetch(`/api/enka/${cleaned}`);
  const text = await res.text();
  let json: EnkaRawResponse = {};
  try {
    json = JSON.parse(text) as EnkaRawResponse;
  } catch {
    // Non-JSON response
  }

  if (!res.ok) {
    if (res.status === 400) throw new Error(json.error ?? 'UID 格式不正确。');
    if (res.status === 404) throw new Error('未找到该 UID 对应的玩家档案。');
    if (res.status === 424) throw new Error('游戏服务器正在维护中，Enka 暂时无法拉取数据。');
    if (res.status === 429) throw new Error('请求过于频繁，请稍等 1 分钟后再试。');
    throw new Error(json.error ?? `Enka 接口返回异常 (HTTP ${res.status})。`);
  }

  return parseEnkaPayload(cleaned, json);
}
