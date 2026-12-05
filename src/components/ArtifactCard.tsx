import { Trash2 } from 'lucide-react';
import { getSetDefinition } from '../data/artifactSets';
import {
  SLOT_LABELS,
  STAT_META,
  type Artifact,
  type StatKey,
} from '../engine/types';
import { formatStatValue } from '../utils/format';
import {
  computeSubstatCritValue,
  getArtifactIconUrl,
  getCharacterIconUrl,
} from '../utils/icons';

interface ArtifactCardProps {
  artifact: Artifact;
  relevantStats?: readonly StatKey[];
  onDelete?: (id: string) => void;
}

const SOURCE_LABEL: Record<Artifact['source'], string> = {
  enka: 'UID展柜',
  good: 'GOOD',
  manual: '手动',
};

export function ArtifactCard({
  artifact,
  relevantStats = [],
  onDelete,
}: ArtifactCardProps) {
  const setDef = getSetDefinition(artifact.setKey, artifact.setName);
  const relevantSet = new Set(relevantStats);
  const iconUrl = getArtifactIconUrl(artifact);
  const ownerAvatarUrl = artifact.location ? getCharacterIconUrl(artifact.location) : null;
  const critValue = computeSubstatCritValue(artifact);
  const stars = Math.max(1, Math.min(5, artifact.rarity || 5));
  const rarityClass = stars >= 5 ? 'rarity-5' : stars === 4 ? 'rarity-4' : 'rarity-3';

  return (
    <article className={`gi-artifact-card ${rarityClass}`}>
      {/* Top In-Game Rarity Header Band */}
      <div className="gi-art-banner">
        <div className="gi-art-banner-top">
          <span className="gi-art-slot">{SLOT_LABELS[artifact.slotKey]}</span>
          <span className="gi-art-source">{SOURCE_LABEL[artifact.source]}</span>
        </div>

        <div className="gi-art-banner-main">
          <div className="gi-art-main-info">
            <span className="gi-art-main-label">
              {STAT_META[artifact.mainStatKey].label}
            </span>
            <span className="gi-art-main-val">
              {formatStatValue(artifact.mainStatKey, artifact.mainStatValue)}
            </span>
            <div className="gi-art-stars" aria-label={`${stars}星圣遗物`}>
              {'★'.repeat(stars)}
            </div>
          </div>

          <div className="gi-art-icon-frame" aria-hidden="true">
            {iconUrl ? (
              <img
                src={iconUrl}
                alt=""
                className="gi-art-icon-img"
                loading="lazy"
                decoding="async"
              />
            ) : (
              <span className="gi-art-icon-fallback">{SLOT_LABELS[artifact.slotKey][0]}</span>
            )}
          </div>
        </div>
      </div>

      {/* Lower In-Game Parchment Body */}
      <div className="gi-art-body">
        <div className="gi-art-meta-row">
          <span className="gi-level-badge">+{artifact.level}</span>
          {critValue > 0.1 && (
            <span className="gi-cv-badge" title="副词条双爆分 = 暴击×2 + 暴伤">
              双爆 {critValue.toFixed(1)}
            </span>
          )}
          <span className="gi-owner-chip" title={artifact.location ? `当前穿戴：${artifact.location}` : '背包闲置'}>
            {ownerAvatarUrl && (
              <img
                src={ownerAvatarUrl}
                alt=""
                className="gi-owner-avatar"
                loading="lazy"
                decoding="async"
              />
            )}
            <span>{artifact.location ?? '闲置'}</span>
          </span>
        </div>

        <ul className="gi-substat-list">
          {artifact.substats.map((sub, i) => {
            const isHot = relevantSet.has(sub.key);
            const isCrit = sub.key === 'cr_' || sub.key === 'cd_';
            return (
              <li
                key={`${sub.key}-${i}`}
                className={isHot ? 'is-relevant' : isCrit ? 'is-crit' : undefined}
              >
                <span className="gi-sub-name">
                  <span className="gi-sub-dot" aria-hidden="true">
                    •
                  </span>
                  {STAT_META[sub.key].label}
                </span>
                <span className="gi-sub-val">
                  +{formatStatValue(sub.key, sub.value)}
                </span>
              </li>
            );
          })}
        </ul>

        <div className="gi-art-footer">
          <span className="gi-art-set-label" title={setDef.name}>
            {setDef.name}
          </span>
          {onDelete && (
            <button
              type="button"
              className="btn btn-danger btn-sm"
              style={{ minBlockSize: '26px', padding: '0.12rem 0.45rem', fontSize: '0.74rem' }}
              aria-label={`删除 ${setDef.shortName} ${SLOT_LABELS[artifact.slotKey]}`}
              onClick={() => onDelete(artifact.id)}
            >
              <Trash2 size={12} /> 删除
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
