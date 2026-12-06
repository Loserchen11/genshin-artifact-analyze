import { useId } from 'react';
import {
  CheckCircle2,
  Crown,
  Flame,
  Gauge,
  Globe,
  Shield,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { getSetDefinition } from '../data/artifactSets';
import { getObjectivesForCharacter } from '../data/characters';
import {
  ELEMENT_LABELS,
  type ActiveCharacterProfile,
  type CombatConfig,
  type EvaluationBreakdown,
  type ObjectiveId,
  type OptimizationResult,
  type StatConstraint,
} from '../engine/types';
import {
  formatActiveSets,
  formatComboCount,
  formatDecimal,
  formatInt,
} from '../utils/format';
import { ArtifactCard } from './ArtifactCard';
import { StatGainPanel } from './StatGainPanel';

interface ResultsStageProps {
  character: ActiveCharacterProfile;
  combat: CombatConfig;
  objectiveId: ObjectiveId;
  showcaseRoster: readonly ActiveCharacterProfile[];
  result: OptimizationResult | null;
  selectedRank: number;
  onSelectRank: (idx: number) => void;
  constraints: readonly StatConstraint[];
  baselineEval: EvaluationBreakdown | null;
  isRunning: boolean;
  artifactCount: number;
  onOpenImport: () => void;
}

export function ResultsStage({
  character,
  combat,
  objectiveId,
  showcaseRoster,
  result,
  selectedRank,
  onSelectRank,
  constraints,
  baselineEval,
  isRunning,
  artifactCount,
  onOpenImport,
}: ResultsStageProps) {
  const tableCaptionId = useId();
  const objectives = getObjectivesForCharacter(character);
  const objDef = objectives.find((o) => o.id === objectiveId) ?? objectives[0];
  const elemLabel = ELEMENT_LABELS[character.element];
  const enabledConstraintStats = new Set(
    constraints.filter((c) => c.enabled).map((c) => c.stat),
  );

  if (artifactCount === 0) {
    return (
      <section className="card empty-state" aria-live="polite">
        <Globe size={34} style={{ color: 'var(--accent)' }} />
        <h2>先导入你的角色展柜圣遗物</h2>
        <p style={{ maxInlineSize: '520px' }}>
          示例圣遗物库已移除。请在上方或点击下方按钮输入你的原神 UID，系统将自动读取展柜中的角色、武器、天赋与圣遗物，并计算全局最优穿戴方案。
        </p>
        <button type="button" className="btn btn-primary" onClick={onOpenImport}>
          <Globe size={15} /> 输入 UID 导入展柜 / 导入 GOOD JSON
        </button>
      </section>
    );
  }

  if (!result) {
    return (
      <section className="card empty-state" aria-live="polite">
        <Sparkles size={32} />
        <h2>准备就绪，等待寻优计算</h2>
        <p>选择展柜角色、设定优化目标与阈值后，点击「开始寻优计算」即可寻找全局最优配装。</p>
      </section>
    );
  }

  const { stats, topBuilds } = result;
  const activeCandidate = topBuilds[selectedRank] ?? topBuilds[0];

  const pruneRatio =
    stats.rawCombinations > 0
      ? Math.max(0, (1 - stats.evaluatedCombinations / stats.rawCombinations) * 100)
      : 0;

  return (
    <div className="panel-stack" aria-busy={isRunning}>
      {/* Telemetry Strip */}
      <section className="telemetry-strip" aria-label="寻优算法性能统计">
        <div className="metric-box">
          <span className="metric-label">原始组合空间</span>
          <span className="metric-value">{formatComboCount(stats.rawCombinations)}</span>
          <span className="metric-sub">
            {stats.slotCountsBefore.flower}×{stats.slotCountsBefore.plume}×
            {stats.slotCountsBefore.sands}×{stats.slotCountsBefore.goblet}×
            {stats.slotCountsBefore.circlet}
          </span>
        </div>

        <div className="metric-box">
          <span className="metric-label">帕累托无损剪枝</span>
          <span className="metric-value">-{stats.paretoPrunedPieces} 件</span>
          <span className="metric-sub">
            剩余 {stats.slotCountsAfterPareto.flower}/{stats.slotCountsAfterPareto.plume}/
            {stats.slotCountsAfterPareto.sands}/{stats.slotCountsAfterPareto.goblet}/
            {stats.slotCountsAfterPareto.circlet} 件
          </span>
        </div>

        <div className="metric-box">
          <span className="metric-label">实际评估 / 跳过率</span>
          <span className="metric-value">{formatComboCount(stats.evaluatedCombinations)}</span>
          <span className="metric-sub">
            跳过 {pruneRatio.toFixed(1)}% · 达标 {formatComboCount(stats.validCombinations)} 组
          </span>
        </div>

        <div className="metric-box">
          <span className="metric-label">Web Worker 耗时</span>
          <span className="metric-value">
            {stats.elapsedMs < 1000
              ? `${stats.elapsedMs.toFixed(1)} ms`
              : `${(stats.elapsedMs / 1000).toFixed(2)} s`}
          </span>
          <span className="metric-sub">
            分支定界剪枝 {formatComboCount(stats.branchPrunedNodes)} 节点
          </span>
        </div>
      </section>

      {!activeCandidate ? (
        <section className="card empty-state" role="status">
          <Gauge size={34} />
          <h2>未找到满足所有阈值与套装条件的组合</h2>
          <p>
            当前共有 {formatComboCount(stats.rawCombinations)} 种原始组合，但在主词条筛选、套装锁定与面板阈值约束下暂无可行解。
            建议适当放宽阈值或将套装模式切换为「不限套装」。
          </p>
        </section>
      ) : (
        <>
          {/* Hero Optimal Build Showcase */}
          <section className="card hero-card" aria-label="当前选中最优方案详情">
            <div className="hero-top">
              <div>
                <div className="hero-score-label">
                  <Crown size={15} />
                  <span>
                    第 {selectedRank + 1} 名方案 · {character.name} (Lv.{combat.characterLevel} ·{' '}
                    {combat.constellation}命 · {combat.weaponName || character.weapon.name} Lv.
                    {combat.weaponLevel || character.weapon.level} 精{combat.weaponRefinement}) ·{' '}
                    {activeCandidate.evaluation.objectiveLabel}
                  </span>
                </div>
                <div className="hero-score-value">
                  {activeCandidate.evaluation.unit === '%'
                    ? `${formatDecimal(activeCandidate.evaluation.score)}%`
                    : formatInt(activeCandidate.evaluation.score)}{' '}
                  {activeCandidate.evaluation.unit !== '%' && (
                    <span style={{ fontSize: '0.95rem', fontWeight: 600 }}>
                      {activeCandidate.evaluation.unit}
                    </span>
                  )}
                </div>
              </div>

              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'flex-end',
                  gap: '0.45rem',
                }}
              >
                <div className="chip-row" style={{ justifyContent: 'flex-end' }}>
                  {activeCandidate.evaluation.activeSets.length > 0 ? (
                    activeCandidate.evaluation.activeSets.map((s) => (
                      <span key={s.setKey} className="set-badge">
                        {getSetDefinition(s.setKey).name} {s.count}件套
                      </span>
                    ))
                  ) : (
                    <span className="set-badge">散搭最优解</span>
                  )}
                </div>

                {baselineEval && baselineEval.score > 0 && (() => {
                  const diffPct =
                    ((activeCandidate.evaluation.score - baselineEval.score) / baselineEval.score) *
                    100;
                  const isGain = diffPct > 0.05;
                  return (
                    <span className={`delta-pill ${isGain ? '' : 'neutral'}`}>
                      <TrendingUp size={14} />
                      {isGain
                        ? `较当前「${character.name}」原穿戴提升 +${diffPct.toFixed(2)}%`
                        : diffPct < -0.05
                          ? `较原穿戴 ${diffPct.toFixed(2)}%（受阈值/套装约束）`
                          : `与当前「${character.name}」原穿戴持平`}
                    </span>
                  );
                })()}
              </div>
            </div>

            {/* Final Stat Panel */}
            <div className="stat-panel-grid">
              <div
                className={`stat-cell ${enabledConstraintStats.has('hp') ? 'constrained-ok' : ''}`}
              >
                <span className="stat-cell-label">
                  生命值上限
                  {enabledConstraintStats.has('hp') && <CheckCircle2 size={13} />}
                </span>
                <span className="stat-cell-val">
                  {formatInt(activeCandidate.evaluation.stats.hp)}
                </span>
                <span className="stat-cell-note">
                  白字 {formatInt(activeCandidate.evaluation.stats.baseHP)}
                </span>
              </div>

              <div
                className={`stat-cell ${enabledConstraintStats.has('atk') ? 'constrained-ok' : ''}`}
              >
                <span className="stat-cell-label">
                  实战攻击力
                  {enabledConstraintStats.has('atk') && <CheckCircle2 size={13} />}
                </span>
                <span className="stat-cell-val">
                  {formatInt(activeCandidate.evaluation.stats.atk)}
                </span>
                <span className="stat-cell-note">
                  {activeCandidate.evaluation.stats.eBonusATK > 0
                    ? `含E转化 +${formatInt(activeCandidate.evaluation.stats.eBonusATK)}${
                        activeCandidate.evaluation.stats.eBonusATKCapped ? ' (上限)' : ''
                      }`
                    : activeCandidate.evaluation.stats.homaBonusATK > 0
                      ? `含护摩 +${formatInt(activeCandidate.evaluation.stats.homaBonusATK)}`
                      : `白字 ${formatInt(activeCandidate.evaluation.stats.baseATK)}`}
                </span>
              </div>

              <div
                className={`stat-cell ${enabledConstraintStats.has('def') ? 'constrained-ok' : ''}`}
              >
                <span className="stat-cell-label">
                  防御力
                  {enabledConstraintStats.has('def') && <CheckCircle2 size={13} />}
                </span>
                <span className="stat-cell-val">
                  {formatInt(activeCandidate.evaluation.stats.def)}
                </span>
                <span className="stat-cell-note">
                  白字 {formatInt(activeCandidate.evaluation.stats.baseDEF)}
                </span>
              </div>

              <div
                className={`stat-cell ${enabledConstraintStats.has('cr_') ? 'constrained-ok' : ''}`}
              >
                <span className="stat-cell-label">
                  暴击率 (实战)
                  {enabledConstraintStats.has('cr_') && <CheckCircle2 size={13} />}
                </span>
                <span className="stat-cell-val">
                  {formatDecimal(activeCandidate.evaluation.stats.cr_)}%
                </span>
                <span className="stat-cell-note">
                  {activeCandidate.evaluation.stats.combatBonusCr_ > 0.05
                    ? `面板 ${formatDecimal(activeCandidate.evaluation.stats.panelCr_)}% · 满暴线 ${formatDecimal(activeCandidate.evaluation.stats.maxUsefulPanelCr_)}%`
                    : activeCandidate.evaluation.stats.cr_ > 100
                      ? '已溢出 100% 上限'
                      : '面板即实战暴击'}
                </span>
              </div>

              <div
                className={`stat-cell ${enabledConstraintStats.has('cd_') ? 'constrained-ok' : ''}`}
              >
                <span className="stat-cell-label">
                  暴击伤害
                  {enabledConstraintStats.has('cd_') && <CheckCircle2 size={13} />}
                </span>
                <span className="stat-cell-val">
                  {formatDecimal(activeCandidate.evaluation.stats.cd_)}%
                </span>
                <span className="stat-cell-note">
                  双爆期望 ×
                  {(
                    1 +
                    Math.min(1, Math.max(0, activeCandidate.evaluation.stats.cr_ / 100)) *
                      (activeCandidate.evaluation.stats.cd_ / 100)
                  ).toFixed(2)}
                </span>
              </div>

              <div
                className={`stat-cell ${enabledConstraintStats.has('em') ? 'constrained-ok' : ''}`}
              >
                <span className="stat-cell-label">
                  元素精通
                  {enabledConstraintStats.has('em') && <CheckCircle2 size={13} />}
                </span>
                <span className="stat-cell-val">
                  {formatInt(activeCandidate.evaluation.stats.em)}
                </span>
                <span className="stat-cell-note">
                  增幅精通收益 +
                  {(
                    ((2.78 * activeCandidate.evaluation.stats.em) /
                      (activeCandidate.evaluation.stats.em + 1400)) *
                    100
                  ).toFixed(1)}
                  %
                </span>
              </div>

              <div
                className={`stat-cell ${enabledConstraintStats.has('er_') ? 'constrained-ok' : ''}`}
              >
                <span className="stat-cell-label">
                  元素充能效率
                  {enabledConstraintStats.has('er_') && <CheckCircle2 size={13} />}
                </span>
                <span className="stat-cell-val">
                  {formatDecimal(activeCandidate.evaluation.stats.er_)}%
                </span>
                <span className="stat-cell-note">循环保障指标</span>
              </div>

              <div className="stat-cell">
                <span className="stat-cell-label">{elemLabel}伤 / 全伤加成</span>
                <span className="stat-cell-val">
                  {formatDecimal(
                    activeCandidate.evaluation.stats.elementDmg_ +
                      activeCandidate.evaluation.stats.all_dmg_,
                  )}
                  %
                </span>
                <span className="stat-cell-note">
                  {activeCandidate.evaluation.shieldAbsorption
                    ? `等效玉璋护盾 ${formatInt(activeCandidate.evaluation.shieldAbsorption)}`
                    : `天赋 ${combat.talentNA}/${combat.talentE}/${combat.talentQ}`}
                </span>
              </div>
            </div>

            {/* Damage / Shield Multiplier Formula Breakdown */}
            {activeCandidate.evaluation.expectedDamage !== undefined ? (
              <div className="breakdown-bar" aria-label="伤害乘区公式拆解">
                <Flame size={15} style={{ color: 'var(--accent)', flexShrink: 0 }} />
                <span className="breakdown-pill">
                  基础区 <strong>{formatInt(activeCandidate.evaluation.baseDamage ?? 0)}</strong>
                </span>
                <span>×</span>
                <span className="breakdown-pill">
                  增伤区{' '}
                  <strong>{(activeCandidate.evaluation.dmgMultiplier ?? 1).toFixed(3)}</strong>
                </span>
                <span>×</span>
                <span className="breakdown-pill">
                  双爆区{' '}
                  <strong>{(activeCandidate.evaluation.critMultiplier ?? 1).toFixed(3)}</strong>
                </span>
                {(activeCandidate.evaluation.reactionMultiplier ?? 1) > 1 && (
                  <>
                    <span>×</span>
                    <span className="breakdown-pill">
                      增幅反应区{' '}
                      <strong>
                        {(activeCandidate.evaluation.reactionMultiplier ?? 1).toFixed(3)}
                      </strong>
                    </span>
                  </>
                )}
                <span>×</span>
                <span className="breakdown-pill">
                  防御区{' '}
                  <strong>{(activeCandidate.evaluation.defMultiplier ?? 0.5).toFixed(3)}</strong>
                </span>
                <span>×</span>
                <span className="breakdown-pill">
                  抗性区{' '}
                  <strong>{(activeCandidate.evaluation.resMultiplier ?? 1).toFixed(3)}</strong>
                </span>
                <span>=</span>
                <span className="breakdown-pill">
                  期望 <strong>{formatInt(activeCandidate.evaluation.expectedDamage)}</strong>
                </span>
                <span className="breakdown-pill">
                  暴击大数字 <strong>{formatInt(activeCandidate.evaluation.critDamage ?? 0)}</strong>
                </span>
              </div>
            ) : activeCandidate.evaluation.shieldAbsorption !== undefined ? (
              <div className="breakdown-bar" aria-label="护盾公式拆解">
                <Shield size={15} style={{ color: 'var(--accent)', flexShrink: 0 }} />
                <span className="breakdown-pill">
                  生命上限 <strong>{formatInt(activeCandidate.evaluation.stats.hp)}</strong>
                </span>
                <span>→</span>
                <span className="breakdown-pill">
                  护盾强效{' '}
                  <strong>+{formatDecimal(activeCandidate.evaluation.stats.shield_strength_)}%</strong>
                </span>
                <span>×</span>
                <span className="breakdown-pill">
                  岩盾全元素吸收 <strong>150%</strong>
                </span>
                <span>=</span>
                <span className="breakdown-pill">
                  等效护盾吸收{' '}
                  <strong>{formatInt(activeCandidate.evaluation.shieldAbsorption)}</strong>
                </span>
              </div>
            ) : null}

            {/* Active Team & Set Buffs Strip */}
            {activeCandidate.evaluation.activeBuffNotes.length > 0 && (
              <div className="buff-strip" aria-label="已自动计入的配队与套装 Buff">
                {activeCandidate.evaluation.moonsignLevel >= 2 && (
                  <span className="buff-chip highlight">月兆·满辉</span>
                )}
                {activeCandidate.evaluation.stats.combatBonusCr_ > 0.05 && (
                  <span className="buff-chip highlight">
                    满暴面板线 {formatDecimal(activeCandidate.evaluation.stats.maxUsefulPanelCr_)}%（隐藏暴击 +
                    {formatDecimal(activeCandidate.evaluation.stats.combatBonusCr_)}%）
                  </span>
                )}
                {activeCandidate.evaluation.activeBuffNotes.map((note, idx) => (
                  <span key={`${note.source}-${idx}`} className="buff-chip">
                    <strong>{note.source}</strong>：{note.effect}
                  </span>
                ))}
              </div>
            )}

            {/* 5-Piece Artifact Loadout Cards */}
            <div className="artifact-five-grid">
              {activeCandidate.artifacts.map((art) => (
                <ArtifactCard
                  key={art.id}
                  artifact={art}
                  relevantStats={objDef.relevantStats}
                />
              ))}
            </div>
          </section>

          {/* Stat Marginal Gain Curve & Build Diagnosis */}
          <StatGainPanel
            character={character}
            combat={combat}
            objectiveId={objectiveId}
            artifacts={activeCandidate.artifacts}
            evaluation={activeCandidate.evaluation}
            showcaseRoster={showcaseRoster}
          />

          {/* Top-K Ranked Candidates Responsive Table */}
          <section className="card" style={{ padding: '0.85rem' }}>
            <div
              tabIndex={0}
              role="region"
              aria-labelledby={tableCaptionId}
              className="table-wrapper scroller"
            >
              <table className="data-table">
                <caption id={tableCaptionId}>
                  Top {topBuilds.length} 最优圣遗物搭配方案对比（点击任意行切换上方详情预览）
                </caption>
                <thead>
                  <tr>
                    <th scope="col">排名</th>
                    <th scope="col">激活套装</th>
                    <th scope="col">{objDef.shortName}</th>
                    <th scope="col">生命值</th>
                    <th scope="col">实战攻击</th>
                    <th scope="col">双爆面板</th>
                    <th scope="col">精通</th>
                    <th scope="col">充能</th>
                  </tr>
                </thead>
                <tbody>
                  {topBuilds.map((cand, idx) => {
                    const ev = cand.evaluation;
                    const isSelected = idx === selectedRank;
                    return (
                      <tr
                        key={cand.artifacts.map((a) => a.id).join('-')}
                        className={`clickable ${isSelected ? 'selected' : ''}`}
                        onClick={() => onSelectRank(idx)}
                      >
                        <th scope="row">#{idx + 1}</th>
                        <td data-label="激活套装">{formatActiveSets(ev.activeSets)}</td>
                        <td
                          data-label={objDef.shortName}
                          style={{ fontWeight: 700, color: 'var(--accent)' }}
                        >
                          {ev.unit === '%' ? `${formatDecimal(ev.score)}%` : formatInt(ev.score)}
                        </td>
                        <td data-label="生命值">{formatInt(ev.stats.hp)}</td>
                        <td data-label="实战攻击">{formatInt(ev.stats.atk)}</td>
                        <td data-label="双爆面板">
                          {formatDecimal(ev.stats.cr_)}% / {formatDecimal(ev.stats.cd_)}%
                        </td>
                        <td data-label="精通">{formatInt(ev.stats.em)}</td>
                        <td data-label="充能">{formatDecimal(ev.stats.er_)}%</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
