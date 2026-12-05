import { getSetDefinition } from '../data/artifactSets';
import { STAT_META, type StatKey } from '../engine/types';

export function formatInt(val: number): string {
  return Math.round(val).toLocaleString('zh-CN');
}

export function formatDecimal(val: number, digits = 1): string {
  return val.toFixed(digits);
}

export function formatStatValue(key: StatKey, val: number): string {
  const meta = STAT_META[key];
  if (meta?.isPercent) {
    return `${val.toFixed(1)}%`;
  }
  return Math.round(val).toLocaleString('zh-CN');
}

export function formatComboCount(n: number): string {
  if (n >= 100_000_000) return `${(n / 100_000_000).toFixed(2)} 亿`;
  if (n >= 10_000) return `${(n / 10_000).toFixed(2)} 万`;
  return n.toLocaleString('zh-CN');
}

export function formatActiveSets(activeSets: { setKey: string; count: 2 | 4 }[]): string {
  if (activeSets.length === 0) return '散搭 (无套装加成)';
  return activeSets
    .map((s) => `${getSetDefinition(s.setKey).shortName}${s.count}`)
    .join(' + ');
}
