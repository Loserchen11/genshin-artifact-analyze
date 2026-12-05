import { ARTIFACT_SETS } from '../data/artifactSets';
import { ENKA_CHAR_ICON_BY_NAME, ENKA_WEAPON_ICON_BY_NAME } from '../data/enkaMeta';
import type { Artifact, SlotKey } from '../engine/types';

const ENKA_UI_BASE = 'https://enka.network/ui';

// Official Genshin relic icon slot suffixes: flower=_4, plume=_2, sands=_5, goblet=_1, circlet=_3
const SLOT_ICON_SUFFIX: Record<SlotKey, string> = {
  flower: '4',
  plume: '2',
  sands: '5',
  goblet: '1',
  circlet: '3',
};

export function getArtifactIconUrl(artifact: Pick<Artifact, 'icon' | 'setKey' | 'slotKey'>): string | null {
  if (artifact.icon) {
    const clean = artifact.icon.replace(/^\/ui\//, '').replace(/\.png$/, '');
    return `${ENKA_UI_BASE}/${clean}.png`;
  }
  const setDef = ARTIFACT_SETS[artifact.setKey];
  if (setDef?.enkaIconPrefix) {
    return `${ENKA_UI_BASE}/${setDef.enkaIconPrefix}_${SLOT_ICON_SUFFIX[artifact.slotKey]}.png`;
  }
  return null;
}

export function getCharacterIconUrl(name: string, icon?: string): string | null {
  const raw = icon || ENKA_CHAR_ICON_BY_NAME[name];
  if (!raw) return null;
  const clean = raw.replace(/^\/ui\//, '').replace(/\.png$/, '');
  return `${ENKA_UI_BASE}/${clean}.png`;
}

export function getWeaponIconUrl(name: string, icon?: string): string | null {
  const raw = icon || ENKA_WEAPON_ICON_BY_NAME[name];
  if (!raw) return null;
  const clean = raw.replace(/^\/ui\//, '').replace(/\.png$/, '');
  return `${ENKA_UI_BASE}/${clean}.png`;
}

export function computeSubstatCritValue(artifact: Artifact): number {
  let cr = 0;
  let cd = 0;
  for (const sub of artifact.substats) {
    if (sub.key === 'cr_') cr += sub.value;
    if (sub.key === 'cd_') cd += sub.value;
  }
  return cr * 2 + cd;
}
