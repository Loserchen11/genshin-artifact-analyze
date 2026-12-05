import { useId, useMemo, useState } from 'react';
import { Database, LayoutGrid, PlusCircle, Table2, Trash2, Upload } from 'lucide-react';
import { getSetDefinition } from '../data/artifactSets';
import {
  SLOT_KEYS,
  SLOT_LABELS,
  STAT_META,
  type Artifact,
  type SlotKey,
} from '../engine/types';
import { formatStatValue } from '../utils/format';
import { getArtifactIconUrl } from '../utils/icons';
import { ArtifactCard } from './ArtifactCard';

interface InventoryViewProps {
  artifacts: readonly Artifact[];
  onDeleteArtifact: (id: string) => void;
  onClearAll: () => void;
  onOpenImport: () => void;
  onOpenAdd: () => void;
}

export function InventoryView({
  artifacts,
  onDeleteArtifact,
  onClearAll,
  onOpenImport,
  onOpenAdd,
}: InventoryViewProps) {
  const captionId = useId();
  const baseId = useId();

  const [viewMode, setViewMode] = useState<'cards' | 'table'>('cards');
  const [slotFilter, setSlotFilter] = useState<'all' | SlotKey>('all');
  const [setFilter, setSetFilter] = useState<string>('all');
  const [ownerFilter, setOwnerFilter] = useState<string>('all');

  const slotCounts = useMemo(() => {
    const counts: Record<SlotKey, number> = {
      flower: 0,
      plume: 0,
      sands: 0,
      goblet: 0,
      circlet: 0,
    };
    for (const a of artifacts) counts[a.slotKey]++;
    return counts;
  }, [artifacts]);

  const presentSets = useMemo(() => {
    const map = new Map<string, string>();
    for (const a of artifacts) {
      map.set(a.setKey, getSetDefinition(a.setKey, a.setName).name);
    }
    return Array.from(map.entries());
  }, [artifacts]);

  const presentOwners = useMemo(() => {
    const set = new Set<string>();
    for (const a of artifacts) {
      if (a.location) set.add(a.location);
    }
    return Array.from(set);
  }, [artifacts]);

  const filtered = useMemo(() => {
    return artifacts.filter((a) => {
      if (slotFilter !== 'all' && a.slotKey !== slotFilter) return false;
      if (setFilter !== 'all' && a.setKey !== setFilter) return false;
      if (ownerFilter !== 'all' && (a.location ?? '') !== ownerFilter) return false;
      return true;
    });
  }, [artifacts, slotFilter, setFilter, ownerFilter]);

  return (
    <main className="inventory-workspace">
      <section className="card">
        <div className="card-header" style={{ flexWrap: 'wrap', gap: '0.75rem' }}>
          <h2 className="card-title">
            <Database size={18} /> 圣遗物仓库管理（共 {artifacts.length} 件）
          </h2>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem', alignItems: 'center' }}>
            <div className="nav-tabs" role="group" aria-label="仓库展示方式">
              <button
                type="button"
                className="nav-tab"
                style={{ padding: '0.28rem 0.65rem', fontSize: '0.8rem' }}
                aria-pressed={viewMode === 'cards'}
                onClick={() => setViewMode('cards')}
              >
                <LayoutGrid size={14} /> 游戏卡片
              </button>
              <button
                type="button"
                className="nav-tab"
                style={{ padding: '0.28rem 0.65rem', fontSize: '0.8rem' }}
                aria-pressed={viewMode === 'table'}
                onClick={() => setViewMode('table')}
              >
                <Table2 size={14} /> 列表视图
              </button>
            </div>
            <button type="button" className="btn btn-primary btn-sm" onClick={onOpenImport}>
              <Upload size={14} /> UID 展柜 / GOOD 导入
            </button>
            <button type="button" className="btn btn-sm" onClick={onOpenAdd}>
              <PlusCircle size={14} /> 手动录入
            </button>
            {artifacts.length > 0 && (
              <button type="button" className="btn btn-danger btn-sm" onClick={onClearAll}>
                <Trash2 size={14} /> 清空圣遗物池
              </button>
            )}
          </div>
        </div>

        <div className="chip-row">
          {SLOT_KEYS.map((sk) => (
            <button
              key={sk}
              type="button"
              className="chip"
              aria-pressed={slotFilter === sk}
              onClick={() => setSlotFilter(slotFilter === sk ? 'all' : sk)}
            >
              {SLOT_LABELS[sk]} ({slotCounts[sk]})
            </button>
          ))}
        </div>

        <search>
          <form
            className="search-bar"
            onSubmit={(e) => e.preventDefault()}
            aria-label="筛选圣遗物仓库"
          >
            <div className="field" style={{ minInlineSize: '180px' }}>
              <label htmlFor={`${baseId}-set`}>按套装筛选</label>
              <select
                id={`${baseId}-set`}
                name="set"
                className="select"
                value={setFilter}
                onChange={(e) => setSetFilter(e.target.value)}
              >
                <option value="all">全部套装</option>
                {presentSets.map(([key, name]) => (
                  <option key={key} value={key}>
                    {name}
                  </option>
                ))}
              </select>
            </div>

            <div className="field" style={{ minInlineSize: '160px' }}>
              <label htmlFor={`${baseId}-owner`}>按原穿戴角色</label>
              <select
                id={`${baseId}-owner`}
                name="owner"
                className="select"
                value={ownerFilter}
                onChange={(e) => setOwnerFilter(e.target.value)}
              >
                <option value="all">全部角色</option>
                {presentOwners.map((owner) => (
                  <option key={owner} value={owner}>
                    {owner}
                  </option>
                ))}
              </select>
            </div>

            {(slotFilter !== 'all' || setFilter !== 'all' || ownerFilter !== 'all') && (
              <button
                type="button"
                className="btn"
                onClick={() => {
                  setSlotFilter('all');
                  setSetFilter('all');
                  setOwnerFilter('all');
                }}
              >
                清空筛选
              </button>
            )}
          </form>
        </search>
      </section>

      {artifacts.length === 0 ? (
        <section className="card empty-state">
          <Database size={32} />
          <h3>圣遗物池当前为空</h3>
          <p>请点击右上角「UID 展柜 / GOOD 导入」拉取你的角色展柜圣遗物，或手动录入圣遗物。</p>
          <button type="button" className="btn btn-primary" onClick={onOpenImport}>
            <Upload size={15} /> 立即通过 UID 导入展柜
          </button>
        </section>
      ) : viewMode === 'cards' ? (
        <section aria-label="圣遗物卡片仓库">
          <div className="gi-artifact-gallery">
            {filtered.map((art) => (
              <ArtifactCard key={art.id} artifact={art} onDelete={onDeleteArtifact} />
            ))}
          </div>
        </section>
      ) : (
        <section className="card" style={{ padding: '0.85rem' }}>
          <div
            tabIndex={0}
            role="region"
            aria-labelledby={captionId}
            className="table-wrapper scroller"
            style={{ maxBlockSize: '65vh' }}
          >
            <table className="data-table">
              <caption id={captionId}>
                当前显示 {filtered.length} / {artifacts.length} 件圣遗物
              </caption>
              <thead>
                <tr>
                  <th scope="col">圣遗物</th>
                  <th scope="col">套装</th>
                  <th scope="col">等级</th>
                  <th scope="col">主词条</th>
                  <th scope="col">副词条明细</th>
                  <th scope="col">原穿戴</th>
                  <th scope="col">操作</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((art) => {
                  const thumb = getArtifactIconUrl(art);
                  return (
                    <tr key={art.id}>
                      <th scope="row">
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}>
                          {thumb && (
                            <img
                              src={thumb}
                              alt=""
                              className="table-art-thumb"
                              loading="lazy"
                              decoding="async"
                            />
                          )}
                          {SLOT_LABELS[art.slotKey]}
                        </span>
                      </th>
                      <td data-label="套装">{getSetDefinition(art.setKey, art.setName).name}</td>
                      <td data-label="等级">+{art.level}</td>
                      <td data-label="主词条" style={{ fontWeight: 700, color: 'var(--accent)' }}>
                        {STAT_META[art.mainStatKey].shortLabel}{' '}
                        {formatStatValue(art.mainStatKey, art.mainStatValue)}
                      </td>
                      <td data-label="副词条明细" style={{ whiteSpace: 'normal' }}>
                        {art.substats
                          .map(
                            (s) =>
                              `${STAT_META[s.key].shortLabel}+${formatStatValue(s.key, s.value)}`,
                          )
                          .join(' · ')}
                      </td>
                      <td data-label="原穿戴">{art.location ?? '闲置'}</td>
                      <td data-label="操作">
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          aria-label={`删除 ${getSetDefinition(art.setKey, art.setName).shortName} ${SLOT_LABELS[art.slotKey]}`}
                          onClick={() => onDeleteArtifact(art.id)}
                        >
                          <Trash2 size={13} /> 删除
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </main>
  );
}
