import type { ActiveBuffNote, TeammateSlot } from '../data/teammates';

export type ElementType = 'pyro' | 'hydro' | 'electro' | 'cryo' | 'anemo' | 'geo' | 'dendro';

export const ELEMENT_LABELS: Record<ElementType, string> = {
  pyro: '火',
  hydro: '水',
  electro: '雷',
  cryo: '冰',
  anemo: '风',
  geo: '岩',
  dendro: '草',
};

export const ELEMENT_DMG_STAT: Record<ElementType, StatKey> = {
  pyro: 'pyro_dmg_',
  hydro: 'hydro_dmg_',
  electro: 'electro_dmg_',
  cryo: 'cryo_dmg_',
  anemo: 'anemo_dmg_',
  geo: 'geo_dmg_',
  dendro: 'dendro_dmg_',
};

export type WeaponType = 'sword' | 'claymore' | 'polearm' | 'bow' | 'catalyst';

export const WEAPON_TYPE_LABELS: Record<WeaponType, string> = {
  sword: '单手剑',
  claymore: '双手剑',
  polearm: '长柄武器',
  bow: '弓',
  catalyst: '法器',
};

export type SlotKey = 'flower' | 'plume' | 'sands' | 'goblet' | 'circlet';

export const SLOT_KEYS: readonly SlotKey[] = ['flower', 'plume', 'sands', 'goblet', 'circlet'] as const;

export const SLOT_LABELS: Record<SlotKey, string> = {
  flower: '生之花',
  plume: '死之羽',
  sands: '时之沙',
  goblet: '空之杯',
  circlet: '理之冠',
};

export type StatKey =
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
  | 'heal_'
  | 'pyro_dmg_'
  | 'hydro_dmg_'
  | 'electro_dmg_'
  | 'cryo_dmg_'
  | 'anemo_dmg_'
  | 'geo_dmg_'
  | 'dendro_dmg_'
  | 'phys_dmg_';

export const STAT_META: Record<
  StatKey,
  { label: string; shortLabel: string; isPercent: boolean; lv20Main?: number }
> = {
  hp: { label: '生命值', shortLabel: '小生命', isPercent: false, lv20Main: 4780 },
  hp_: { label: '生命值%', shortLabel: '大生命', isPercent: true, lv20Main: 46.6 },
  atk: { label: '攻击力', shortLabel: '小攻击', isPercent: false, lv20Main: 311 },
  atk_: { label: '攻击力%', shortLabel: '大攻击', isPercent: true, lv20Main: 46.6 },
  def: { label: '防御力', shortLabel: '小防御', isPercent: false },
  def_: { label: '防御力%', shortLabel: '大防御', isPercent: true, lv20Main: 58.3 },
  em: { label: '元素精通', shortLabel: '精通', isPercent: false, lv20Main: 186.5 },
  er_: { label: '元素充能效率', shortLabel: '充能', isPercent: true, lv20Main: 51.8 },
  cr_: { label: '暴击率', shortLabel: '暴击率', isPercent: true, lv20Main: 31.1 },
  cd_: { label: '暴击伤害', shortLabel: '暴击伤害', isPercent: true, lv20Main: 62.2 },
  heal_: { label: '治疗加成', shortLabel: '治疗', isPercent: true, lv20Main: 35.9 },
  pyro_dmg_: { label: '火元素伤害加成', shortLabel: '火伤', isPercent: true, lv20Main: 46.6 },
  hydro_dmg_: { label: '水元素伤害加成', shortLabel: '水伤', isPercent: true, lv20Main: 46.6 },
  electro_dmg_: { label: '雷元素伤害加成', shortLabel: '雷伤', isPercent: true, lv20Main: 46.6 },
  cryo_dmg_: { label: '冰元素伤害加成', shortLabel: '冰伤', isPercent: true, lv20Main: 46.6 },
  anemo_dmg_: { label: '风元素伤害加成', shortLabel: '风伤', isPercent: true, lv20Main: 46.6 },
  geo_dmg_: { label: '岩元素伤害加成', shortLabel: '岩伤', isPercent: true, lv20Main: 46.6 },
  dendro_dmg_: { label: '草元素伤害加成', shortLabel: '草伤', isPercent: true, lv20Main: 46.6 },
  phys_dmg_: { label: '物理伤害加成', shortLabel: '物伤', isPercent: true, lv20Main: 58.3 },
};

export const SUBSTAT_KEYS: readonly StatKey[] = [
  'hp',
  'hp_',
  'atk',
  'atk_',
  'def',
  'def_',
  'em',
  'er_',
  'cr_',
  'cd_',
] as const;

export const SLOT_MAIN_STATS: Record<SlotKey, readonly StatKey[]> = {
  flower: ['hp'],
  plume: ['atk'],
  sands: ['hp_', 'atk_', 'def_', 'em', 'er_'],
  goblet: [
    'hp_',
    'atk_',
    'def_',
    'em',
    'pyro_dmg_',
    'hydro_dmg_',
    'electro_dmg_',
    'cryo_dmg_',
    'anemo_dmg_',
    'geo_dmg_',
    'dendro_dmg_',
    'phys_dmg_',
  ],
  circlet: ['cr_', 'cd_', 'hp_', 'atk_', 'def_', 'em', 'heal_'],
};

export interface Substat {
  key: StatKey;
  value: number;
}

export type ArtifactSource = 'enka' | 'good' | 'manual';

export interface Artifact {
  id: string;
  setKey: string;
  setName?: string; // Localized display name (preserved even for sets without custom bonus rules)
  icon?: string; // Official Enka UI icon name e.g. UI_RelicIcon_15041_4
  slotKey: SlotKey;
  level: number;
  rarity: number;
  mainStatKey: StatKey;
  mainStatValue: number;
  substats: Substat[];
  location?: string;
  lock?: boolean;
  source: ArtifactSource;
}

export type SpecializedProfileId = 'hutao' | 'zhongli';

export type ReactionMode = 'none' | 'amp_1_5' | 'amp_2_0';

export type ObjectiveId =
  | 'skill_na'
  | 'skill_e'
  | 'skill_e_combo'
  | 'skill_q'
  | 'universal_atk_dps'
  | 'universal_hp_dps'
  | 'universal_def_dps'
  | 'universal_max_hp'
  | 'universal_max_atk'
  | 'universal_max_def'
  | 'universal_max_em'
  | 'universal_max_er'
  | 'zhongli_max_hp'
  | 'zhongli_shield'
  | 'zhongli_burst'
  | 'hutao_ca_vape'
  | 'hutao_ca_raw'
  | 'hutao_q_vape'
  | 'hutao_ca_crit';

export interface ObjectiveDefinition {
  id: ObjectiveId;
  name: string;
  shortName: string;
  description: string;
  unit: string;
  relevantStats: StatKey[];
}

export interface ShowcaseWeaponInfo {
  name: string;
  icon?: string;
  rarity: number;
  level: number;
  refinement: 1 | 2 | 3 | 4 | 5;
  baseATK: number;
  substat?: { key: StatKey; value: number };
  matchedWeaponId?: string;
}

export interface CharacterTalents {
  normal: number;
  skill: number;
  burst: number;
  normalExtra?: number;
  skillExtra?: number;
  burstExtra?: number;
}

/**
 * Unified character profile: created from user's Enka showcase OR fallback built-in template.
 * Never exposes raw numeric Enka avatar IDs to the UI.
 */
export interface ActiveCharacterProfile {
  id: string;
  name: string;
  icon?: string;
  element: ElementType;
  weaponType: WeaponType;
  rarity: 4 | 5;
  level: number;
  constellation: number;
  baseHP: number;
  baseATK: number; // Character own base ATK (excluding weapon)
  baseDEF: number;
  ascensionStat?: { key: StatKey; value: number };
  talents: CharacterTalents;
  weapon: ShowcaseWeaponInfo;
  equippedArtifacts: Artifact[];
  specializedProfile?: SpecializedProfileId;
  fromShowcase: boolean;
}

export interface ShowcaseProfile {
  uid: string;
  nickname: string;
  adventureRank: number;
  signature: string;
  importedAt: number;
  characters: ActiveCharacterProfile[];
}

export interface WeaponDefinition {
  id: string;
  enkaItemId?: number;
  goodKey: string;
  name: string;
  rarity: 3 | 4 | 5;
  weaponType: WeaponType;
  baseATK: number;
  substat?: { key: StatKey; value: number };
  passiveDescription: string;
}

export type ConstrainedStatKey = 'hp' | 'atk' | 'def' | 'em' | 'er_' | 'cr_' | 'cd_';

export const CONSTRAINED_STAT_META: Record<
  ConstrainedStatKey,
  { label: string; unit: string; step: number; placeholder: string }
> = {
  hp: { label: '生命值上限', unit: '', step: 500, placeholder: '例如 50000' },
  atk: { label: '攻击力 (实战)', unit: '', step: 50, placeholder: '例如 2500' },
  def: { label: '防御力', unit: '', step: 50, placeholder: '例如 2000' },
  em: { label: '元素精通', unit: '', step: 10, placeholder: '例如 150' },
  er_: { label: '元素充能效率', unit: '%', step: 5, placeholder: '例如 130' },
  cr_: { label: '暴击率', unit: '%', step: 5, placeholder: '例如 70' },
  cd_: { label: '暴击伤害', unit: '%', step: 10, placeholder: '例如 180' },
};

export type ConstraintOp = '>=' | '<=';

export interface StatConstraint {
  id: string;
  stat: ConstrainedStatKey;
  op: ConstraintOp;
  value: number;
  enabled: boolean;
}

export type SetConstraintMode = 'any' | '4pc' | '2pc2pc';

export interface SetFilterConfig {
  mode: SetConstraintMode;
  set4Key?: string;
  set2AKey?: string;
  set2BKey?: string;
}

export interface MainStatFilters {
  sands: StatKey[];
  goblet: StatKey[];
  circlet: StatKey[];
}

export interface CombatConfig {
  characterLevel: number;
  constellation: number; // Customizable 0..6 (initialized from showcase)
  talentNA: number;
  talentE: number;
  talentQ: number;
  weaponId?: string; // Optional matched weapon key for known passives
  weaponName: string; // Customizable weapon name
  weaponLevel: number; // Customizable 1..90
  weaponBaseATK: number;
  weaponSubstat?: { key: StatKey; value: number };
  weaponRefinement: 1 | 2 | 3 | 4 | 5;
  // Universal DPS reaction & multiplier settings
  reactionMode: ReactionMode;
  skillMultiplierPercent: number; // default 200% for universal DPS objectives
  ignoreElemDmg?: boolean; // For Lunar/Star direct reaction kits (e.g. Sandrone, Zibai, Odette, Linnea)
  // Specialized passive toggles
  below50HP: boolean;
  zhongliA1Stacks: number;
  // Team Squad (auto-calculates resonances, Moonsign/Star synergy & teammate skill/constellation buffs)
  teammates: TeammateSlot[];
  // Team & Resonance Buffs (manual overrides / extras)
  hydroResonance: boolean;
  pyroResonance: boolean;
  geoResonance: boolean;
  zhongliResShred: boolean;
  teamFlatATK: number;
  teamATKPercent: number;
  teamEM: number;
  teamDmgBonus: number;
  teamCritRate: number;
  teamCritDmg: number;
  // Enemy Config
  enemyLevel: number;
  enemyBaseRes: number;
  enemyDefShred: number;
}

export interface FinalStats {
  baseHP: number;
  baseATK: number;
  baseDEF: number;
  hp: number;
  atk: number;
  def: number;
  em: number;
  er_: number;
  cr_: number; // Total combat Crit Rate (panel + active set4 + teammate buffs)
  panelCr_: number; // Raw panel Crit Rate (character + weapon + 5 artifacts)
  combatBonusCr_: number; // Combat-only Crit Rate from sets/teammates/resonances
  maxUsefulPanelCr_: number; // Max panel CR before hitting 100% in combat (e.g. 60% for Zibai!)
  cd_: number;
  elementDmg_: number;
  pyro_dmg_: number;
  hydro_dmg_: number;
  electro_dmg_: number;
  cryo_dmg_: number;
  anemo_dmg_: number;
  geo_dmg_: number;
  dendro_dmg_: number;
  phys_dmg_: number;
  na_ca_dmg_: number;
  skill_dmg_: number;
  burst_dmg_: number;
  all_dmg_: number;
  shield_strength_: number;
  reaction_bonus_: number;
  // Diagnostics
  eBonusATK: number;
  eBonusATKCapped: boolean;
  homaBonusATK: number;
  scarletBonusATK: number;
}

export interface EvaluationBreakdown {
  score: number;
  objectiveId: ObjectiveId;
  objectiveLabel: string;
  unit: string;
  stats: FinalStats;
  activeSets: { setKey: string; count: 2 | 4 }[];
  activeBuffNotes: ActiveBuffNote[];
  moonsignLevel: number;
  baseDamage?: number;
  dmgMultiplier?: number;
  critMultiplier?: number;
  reactionMultiplier?: number;
  defMultiplier?: number;
  resMultiplier?: number;
  nonCritDamage?: number;
  critDamage?: number;
  expectedDamage?: number;
  shieldAbsorption?: number;
}

export interface BuildCandidate {
  artifacts: [Artifact, Artifact, Artifact, Artifact, Artifact];
  evaluation: EvaluationBreakdown;
}

export interface OptimizationRequest {
  character: ActiveCharacterProfile;
  showcaseRoster?: ActiveCharacterProfile[];
  objectiveId: ObjectiveId;
  combat: CombatConfig;
  constraints: StatConstraint[];
  setFilter: SetFilterConfig;
  mainStatFilters: MainStatFilters;
  minLevel: number;
  useParetoPruning: boolean;
  useBranchAndBound: boolean;
  topK: number;
  artifacts: Artifact[];
}

export interface OptimizationStats {
  rawCombinations: number;
  slotCountsBefore: Record<SlotKey, number>;
  slotCountsAfterFilter: Record<SlotKey, number>;
  slotCountsAfterPareto: Record<SlotKey, number>;
  paretoPrunedPieces: number;
  evaluatedCombinations: number;
  validCombinations: number;
  branchPrunedNodes: number;
  elapsedMs: number;
}

export interface OptimizationResult {
  topBuilds: BuildCandidate[];
  stats: OptimizationStats;
}
