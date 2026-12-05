import type { ActiveCharacterProfile } from '../engine/types';
import type { ComputedTeamSynergy } from './teammates';

// Off-field characters (eligible for 晨星与月的晓歌4 / 黄金剧团4)
const OFF_FIELD_LUNAR_CHARS = new Set(['莉奈娅', '哥伦比娅', '叶洛亚']);
const OFF_FIELD_SKILL_CHARS = new Set([
  '芙宁娜',
  '爱可菲',
  '八重神子',
  '菲谢尔',
  '千织',
  '阿贝多',
  '纳西妲',
  '莉奈娅',
  '奥黛塔',
]);

// 0-energy Cryo characters (eligible for 深廊终曲4)
const ZERO_ENERGY_CRYO_CHARS = new Set(['丝柯克']);

// Natlan Nightsoul characters (eligible for 黑曜秘典4)
const NATLAN_NIGHTSOUL_CHARS = new Set([
  '玛薇卡',
  '瓦雷莎',
  '玛拉妮',
  '恰斯卡',
  '基尼奇',
  '希诺宁',
  '茜特菈莉',
  '伊安珊',
  '欧洛伦',
  '卡齐娜',
]);

// Plunge DPS characters (eligible for 长夜之誓4)
const PLUNGE_DPS_CHARS = new Set(['瓦雷莎', '魈', '嘉明']);

// Self HP-drain characters (eligible for 逐影猎人4 even without Furina)
const SELF_HP_DRAIN_CHARS = new Set([
  '那维莱特',
  '胡桃',
  '莱欧斯利',
  '魈',
  '林尼',
  '嘉明',
  '芙宁娜',
]);

// Bond of Life characters (eligible for 谐律异想断章4)
const BOND_OF_LIFE_CHARS = new Set(['阿蕾奇诺', '克洛琳德']);

export interface Set4Eligibility {
  eligible: boolean;
  reason?: string;
  // Optional overrides for scaling 4pc effects (e.g., 穹境4 gives +15% CR at Moonsign 1 vs +30% at Moonsign >=2)
  overrideCr_?: number;
}

/**
 * Determines whether a conditional 4-piece artifact set's 4pc effect actually activates
 * for the given character + team composition!
 * Prevents invalid cross-mechanic recommendations (e.g., Zibai wearing 晨星4, Sandrone wearing 深廊4).
 */
export function checkSet4Eligibility(
  setKey: string,
  character: ActiveCharacterProfile,
  synergy: ComputedTeamSynergy,
): Set4Eligibility {
  switch (setKey) {
    case 'AubadeOfMorningstarAndMoon': {
      // 晨星与月的晓歌4：仅后台月曜角色生效，站场3秒移除（兹白不会带晨星套！）
      if (!OFF_FIELD_LUNAR_CHARS.has(character.name) || synergy.moonsignLevel < 1) {
        return {
          eligible: false,
          reason: '晨星4仅在后台触发月曜反应生效，站场主C（如兹白）不触发4件套效果',
        };
      }
      return { eligible: true };
    }

    case 'NightOfTheSkysUnveiling': {
      // 穹境示现之夜4：需月兆体系且站场触发（初辉+15%暴击，满辉+30%暴击）
      if (synergy.moonsignLevel < 1 || OFF_FIELD_LUNAR_CHARS.has(character.name)) {
        return {
          eligible: false,
          reason: '穹境4需要月兆体系且装备者在场上触发',
        };
      }
      return {
        eligible: true,
        overrideCr_: synergy.moonsignLevel >= 2 ? 30 : 15,
      };
    }

    case 'FinaleOfTheDeepGalleries': {
      // 深廊终曲4：仅限0能量冰系角色（如丝柯克），桑多涅/奥黛塔等不触发
      if (!ZERO_ENERGY_CRYO_CHARS.has(character.name)) {
        return {
          eligible: false,
          reason: '深廊终曲4仅在0元素能量时生效（如丝柯克），其他角色不触发',
        };
      }
      return { eligible: true };
    }

    case 'DisenchantmentInDeepShadow': {
      // 影中沉凝的幻灭4：需队伍触发超导或星超导
      if (!synergy.hasSuperconduct) {
        return {
          eligible: false,
          reason: '影中沉凝的幻灭4需要冰+雷超导/星超导配队才能触发',
        };
      }
      return { eligible: true };
    }

    case 'HeartOfTheFurnace': {
      // 炉火融炼之心4：需星烁体系，且同名全队星烁+50%不叠加（若队友奥黛塔已携带炉火4，主C带影灭4不重复叠炉火4）
      if (!synergy.hasStarGlint) {
        return {
          eligible: false,
          reason: '炉火融炼之心4需要星烁体系角色（如奥黛塔/桑多涅）触发',
        };
      }
      if (character.name !== '奥黛塔' && synergy.notes.some((n) => n.source.startsWith('奥黛塔'))) {
        return {
          eligible: false,
          reason: '队友奥黛塔已提供炉火4全队星烁+50%（同名套装增伤不可叠加）',
        };
      }
      return { eligible: true };
    }

    case 'ScarletProof': {
      // 血红之证4：需星扩散体系
      if (!synergy.hasStarSwirl || !synergy.hasStarGlint) {
        return {
          eligible: false,
          reason: '血红之证4需要冰+风星扩散体系触发',
        };
      }
      return { eligible: true };
    }

    case 'ObsidianCodex': {
      // 黑曜秘典4：仅纳塔夜魂角色
      if (!NATLAN_NIGHTSOUL_CHARS.has(character.name)) {
        return {
          eligible: false,
          reason: '黑曜秘典4仅纳塔夜魂加持角色可触发',
        };
      }
      return { eligible: true };
    }

    case 'LongNightsOath': {
      // 长夜之誓4：仅下落攻击角色或带闲云
      if (!PLUNGE_DPS_CHARS.has(character.name) && !synergy.hasXianyun) {
        return {
          eligible: false,
          reason: '长夜之誓4仅下落攻击角色（如瓦雷莎/魈）或配闲云可触发',
        };
      }
      return { eligible: true };
    }

    case 'GoldenTroupe': {
      // 黄金剧团4：满层仅后台战技角色触发
      if (!OFF_FIELD_SKILL_CHARS.has(character.name)) {
        return {
          eligible: false,
          reason: '黄金剧团4高额后台战技增伤仅适用于后台战技角色（如芙宁娜/爱可菲/八重神子）',
        };
      }
      return { eligible: true };
    }

    case 'MarechausseeHunter': {
      // 逐影猎人4：需自身烧血或队伍携带芙宁娜
      if (!SELF_HP_DRAIN_CHARS.has(character.name) && !synergy.hasFurina) {
        return {
          eligible: false,
          reason: '逐影猎人4需要自身生命值变动或队友携带芙宁娜才能触发',
        };
      }
      return { eligible: true };
    }

    case 'FragmentOfHarmonicWhimsy': {
      if (!BOND_OF_LIFE_CHARS.has(character.name)) {
        return {
          eligible: false,
          reason: '谐律异想断章4仅生命之契角色可触发',
        };
      }
      return { eligible: true };
    }

    case 'VermillionHereafter': {
      if (character.name !== '魈') {
        return {
          eligible: false,
          reason: '辰砂往生录4仅烧血爆发角色（如魈）可触发',
        };
      }
      return { eligible: true };
    }

    case 'CrimsonWitchOfFlames': {
      if (character.element !== 'pyro') {
        return { eligible: false, reason: '魔女4仅火元素角色适用' };
      }
      return { eligible: true };
    }

    case 'BlizzardStrayer': {
      if (character.element !== 'cryo') {
        return { eligible: false, reason: '冰套4仅冰元素角色适用' };
      }
      return { eligible: true };
    }

    default:
      return { eligible: true };
  }
}
