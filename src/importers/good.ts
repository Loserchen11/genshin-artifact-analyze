import { ARTIFACT_SETS } from '../data/artifactSets';
import type { Artifact, SlotKey, StatKey, Substat } from '../engine/types';

const GOOD_STAT_MAP: Record<string, StatKey> = {
  hp: 'hp',
  hp_: 'hp_',
  atk: 'atk',
  atk_: 'atk_',
  def: 'def',
  def_: 'def_',
  eleMas: 'em',
  em: 'em',
  enerRech_: 'er_',
  er_: 'er_',
  critRate_: 'cr_',
  cr_: 'cr_',
  critDMG_: 'cd_',
  cd_: 'cd_',
  heal_: 'heal_',
  pyro_dmg_: 'pyro_dmg_',
  hydro_dmg_: 'hydro_dmg_',
  electro_dmg_: 'electro_dmg_',
  cryo_dmg_: 'cryo_dmg_',
  anemo_dmg_: 'anemo_dmg_',
  geo_dmg_: 'geo_dmg_',
  dendro_dmg_: 'dendro_dmg_',
  physical_dmg_: 'phys_dmg_',
  phys_dmg_: 'phys_dmg_',
};

const INTERNAL_TO_GOOD_STAT: Record<StatKey, string> = {
  hp: 'hp',
  hp_: 'hp_',
  atk: 'atk',
  atk_: 'atk_',
  def: 'def',
  def_: 'def_',
  em: 'eleMas',
  er_: 'enerRech_',
  cr_: 'critRate_',
  cd_: 'critDMG_',
  heal_: 'heal_',
  pyro_dmg_: 'pyro_dmg_',
  hydro_dmg_: 'hydro_dmg_',
  electro_dmg_: 'electro_dmg_',
  cryo_dmg_: 'cryo_dmg_',
  anemo_dmg_: 'anemo_dmg_',
  geo_dmg_: 'geo_dmg_',
  dendro_dmg_: 'dendro_dmg_',
  phys_dmg_: 'physical_dmg_',
};

const VALID_SLOTS = new Set<SlotKey>(['flower', 'plume', 'sands', 'goblet', 'circlet']);

const LV20_MAIN_DEFAULTS: Partial<Record<StatKey, number>> = {
  hp: 4780,
  atk: 311,
  hp_: 46.6,
  atk_: 46.6,
  def_: 58.3,
  em: 186.5,
  er_: 51.8,
  cr_: 31.1,
  cd_: 62.2,
  heal_: 35.9,
  pyro_dmg_: 46.6,
  hydro_dmg_: 46.6,
  electro_dmg_: 46.6,
  cryo_dmg_: 46.6,
  anemo_dmg_: 46.6,
  geo_dmg_: 46.6,
  dendro_dmg_: 46.6,
  phys_dmg_: 58.3,
};

function estimateMainStatValue(statKey: StatKey, level: number, rarity: number): number {
  const lv20 = LV20_MAIN_DEFAULTS[statKey] ?? 46.6;
  const maxLv = rarity === 4 ? 16 : 20;
  const clamped = Math.max(0, Math.min(maxLv, level));
  // Linear approximation from Lv.0 (~15% of max) to Lv.20 (100% of max)
  const rarityFactor = rarity === 4 ? 0.76 : 1;
  const ratio = 0.15 + 0.85 * (clamped / maxLv);
  return Number((lv20 * rarityFactor * ratio).toFixed(statKey === 'hp' || statKey === 'atk' || statKey === 'em' ? 0 : 1));
}

export interface GoodArtifactRaw {
  setKey?: string;
  slotKey?: string;
  level?: number;
  rarity?: number;
  mainStatKey?: string;
  mainStatValue?: number;
  location?: string;
  lock?: boolean;
  substats?: Array<{ key?: string; value?: number }>;
}

export interface GoodPayloadRaw {
  format?: string;
  version?: number;
  artifacts?: GoodArtifactRaw[];
}

export function parseGoodJson(jsonText: string): { artifacts: Artifact[]; skipped: number } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonText);
  } catch {
    throw new Error('JSON 解析失败，请检查格式是否完整（需要标准 GOOD JSON 或圣遗物数组）。');
  }

  let list: GoodArtifactRaw[] = [];
  if (Array.isArray(parsed)) {
    list = parsed as GoodArtifactRaw[];
  } else if (parsed && typeof parsed === 'object' && Array.isArray((parsed as GoodPayloadRaw).artifacts)) {
    list = (parsed as GoodPayloadRaw).artifacts!;
  } else {
    throw new Error('未在 JSON 中找到 artifacts 数组字段。');
  }

  const artifacts: Artifact[] = [];
  let skipped = 0;

  for (let i = 0; i < list.length; i++) {
    const item = list[i];
    const slotKey = item.slotKey as SlotKey;
    const mainStatKey = item.mainStatKey ? GOOD_STAT_MAP[item.mainStatKey] : undefined;

    if (!VALID_SLOTS.has(slotKey) || !mainStatKey) {
      skipped++;
      continue;
    }

    const level = typeof item.level === 'number' ? item.level : 20;
    const rarity = typeof item.rarity === 'number' ? item.rarity : 5;
    const mainStatValue =
      typeof item.mainStatValue === 'number'
        ? item.mainStatValue
        : estimateMainStatValue(mainStatKey, level, rarity);

    const substats: Substat[] = [];
    for (const sub of item.substats ?? []) {
      const sk = sub.key ? GOOD_STAT_MAP[sub.key] : undefined;
      if (sk && typeof sub.value === 'number' && sub.value > 0) {
        substats.push({ key: sk, value: sub.value });
      }
    }

    const normalizedSetKey =
      item.setKey && item.setKey in ARTIFACT_SETS ? item.setKey : 'Other';

    artifacts.push({
      id: `good_${Date.now()}_${i}`,
      setKey: normalizedSetKey,
      slotKey,
      level,
      rarity,
      mainStatKey,
      mainStatValue,
      substats,
      location: item.location || undefined,
      lock: Boolean(item.lock),
      source: 'good',
    });
  }

  return { artifacts, skipped };
}

export function exportToGoodJson(artifacts: readonly Artifact[]): string {
  const payload = {
    format: 'GOOD',
    version: 2,
    source: 'GenshinArtifactOptimizerMVP',
    artifacts: artifacts.map((a) => ({
      setKey: a.setKey,
      slotKey: a.slotKey,
      level: a.level,
      rarity: a.rarity,
      mainStatKey: INTERNAL_TO_GOOD_STAT[a.mainStatKey],
      mainStatValue: a.mainStatValue,
      location: a.location ?? '',
      lock: Boolean(a.lock),
      substats: a.substats.map((s) => ({
        key: INTERNAL_TO_GOOD_STAT[s.key],
        value: s.value,
      })),
    })),
  };
  return JSON.stringify(payload, null, 2);
}
