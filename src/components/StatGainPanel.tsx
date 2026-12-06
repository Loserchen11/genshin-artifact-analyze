import { useMemo, useState } from 'react';
import { Activity, AlertTriangle, Info, Sparkles } from 'lucide-react';
import { computeStatGainAnalysis } from '../engine/statGain';
import type {
  ActiveCharacterProfile,
  Artifact,
  CombatConfig,
  EvaluationBreakdown,
  ObjectiveId,
} from '../engine/types';
import { formatDecimal, formatInt } from '../utils/format';

interface StatGainPanelProps {
  character: ActiveCharacterProfile;
  combat: CombatConfig;
  objectiveId: ObjectiveId;
  artifacts: readonly Artifact[];
  evaluation: EvaluationBreakdown;
  showcaseRoster: readonly ActiveCharacterProfile[];
}

export function StatGainPanel({
  character,
  combat,
  objectiveId,
  artifacts,
  evaluation,
  showcaseRoster,
}: StatGainPanelProps) {
  const analysis = useMemo(
    () =>
      computeStatGainAnalysis(
        character,
        objectiveId,
        combat,
        artifacts,
        evaluation,
        showcaseRoster,
        7,
      ),
    [artifacts, character, combat, evaluation, objectiveId, showcaseRoster],
  );

  const [activeRoll, setActiveRoll] = useState<number>(3);
  const [focusedKey, setFocusedKey] = useState<string | null>(null);

  if (analysis.series.length === 0 || analysis.baseScore <= 0) {
    return null;
  }

  // SVG chart dimensions (responsive viewBox)
  const W = 520;
  const H = 236;
  const padL = 44;
  const padR = 18;
  const padT = 16;
  const padB = 30;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const rawMax = Math.max(
    1,
    ...analysis.series.flatMap((s) => s.gainsPct),
  );
  // Nice rounded ceiling (multiples of 2, 5, or 10)
  const niceStep = rawMax <= 10 ? 2 : rawMax <= 25 ? 5 : rawMax <= 60 ? 10 : 20;
  const yMax = Math.ceil((rawMax * 1.08) / niceStep) * niceStep;
  const yTicks: number[] = [];
  for (let v = 0; v <= yMax + 1e-6; v += niceStep) {
    yTicks.push(Math.round(v));
  }

  const xOf = (roll: number) => padL + (roll / analysis.maxRolls) * plotW;
  const yOf = (val: number) => padT + plotH - (Math.max(0, val) / yMax) * plotH;

  const maxOneRoll = Math.max(0.01, ...analysis.series.map((s) => s.oneRollPct));

  return (
    <section className="card stat-gain-card" aria-label="词条收益曲线与面板诊断">
      <div className="card-header">
        <div>
          <h3 className="card-title">
            <Activity size={17} /> 词条收益曲线与面板诊断
          </h3>
          <p className="field-hint" style={{ marginBlockStart: '0.15rem' }}>
            以 5★ 标准平均副词条为基准（暴击 +3.3% / 暴伤 +6.6% / 大攻·大生 +4.95% / 大防 +6.2% / 精通 +19.8），精确计算追加 1～7 条词条的相对收益。
          </p>
        </div>
        <span className="talent-pill" title="当前 5 件圣遗物中，对所选技能有效的副词条折合标准词条总数（不含主词条）">
          有效副词条 ≈ {analysis.totalEffectiveSubRolls.toFixed(1)} 条
        </span>
      </div>

      {/* Actionable Diagnosis Insights */}
      {analysis.insights.length > 0 && (
        <div className="diagnosis-list">
          {analysis.insights.map((ins, i) => (
            <div key={i} className={`diagnosis-item tone-${ins.tone}`}>
              <span className="diagnosis-icon" aria-hidden="true">
                {ins.tone === 'warn' ? (
                  <AlertTriangle size={15} />
                ) : ins.tone === 'tip' ? (
                  <Sparkles size={15} />
                ) : (
                  <Info size={15} />
                )}
              </span>
              <div className="diagnosis-body">
                <strong>{ins.title}</strong>
                <span>{ins.detail}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Two-column Analytics: Line Chart (Left) + Ranked +1 Roll Bar & Roll Counts (Right) */}
      <div className="stat-gain-grid">
        {/* Interactive SVG Marginal Gain Curve */}
        <div className="gain-chart-box">
          <div className="gain-chart-head">
            <span className="gain-section-label">追加词条数相对收益曲线 (+1 ~ +{analysis.maxRolls} 条)</span>
            <div className="roll-step-pills" role="group" aria-label="选择查看追加词条数">
              {[1, 2, 3, 4, 5, 6, 7].map((r) => (
                <button
                  key={r}
                  type="button"
                  className={`roll-step-btn ${activeRoll === r ? 'active' : ''}`}
                  onClick={() => setActiveRoll(r)}
                >
                  +{r}
                </button>
              ))}
            </div>
          </div>

          <svg
            viewBox={`0 0 ${W} ${H}`}
            className="gain-svg"
            role="img"
            aria-label="追加1至7条标准副词条的伤害或指标相对收益折线图"
          >
            {/* Horizontal gridlines + Y labels */}
            {yTicks.map((tick) => {
              const y = yOf(tick);
              return (
                <g key={tick}>
                  <line
                    x1={padL}
                    x2={W - padR}
                    y1={y}
                    y2={y}
                    className="gain-grid-line"
                  />
                  <text x={padL - 6} y={y + 4} textAnchor="end" className="gain-axis-text">
                    +{tick}%
                  </text>
                </g>
              );
            })}

            {/* Vertical hover columns + active roll crosshair */}
            <line
              x1={xOf(activeRoll)}
              x2={xOf(activeRoll)}
              y1={padT}
              y2={padT + plotH}
              className="gain-crosshair"
            />

            {/* X axis labels */}
            {Array.from({ length: analysis.maxRolls + 1 }, (_, r) => (
              <text
                key={r}
                x={xOf(r)}
                y={H - 8}
                textAnchor="middle"
                className={`gain-axis-text ${r === activeRoll ? 'active' : ''}`}
              >
                +{r}条
              </text>
            ))}

            {/* Curves */}
            {analysis.series.map((s) => {
              const isDimmed = focusedKey !== null && focusedKey !== s.key;
              const points = s.gainsPct
                .map((val, r) => `${xOf(r).toFixed(1)},${yOf(val).toFixed(1)}`)
                .join(' ');
              return (
                <g key={s.key} opacity={isDimmed ? 0.2 : 1}>
                  <polyline
                    fill="none"
                    stroke={s.color}
                    strokeWidth={focusedKey === s.key ? 3 : 2.2}
                    strokeLinejoin="round"
                    strokeLinecap="round"
                    points={points}
                  />
                  {s.gainsPct.map((val, r) =>
                    r === 0 ? null : (
                      <circle
                        key={r}
                        cx={xOf(r)}
                        cy={yOf(val)}
                        r={r === activeRoll ? 4.4 : 2.5}
                        fill={s.color}
                        stroke="var(--bg-surface)"
                        strokeWidth={r === activeRoll ? 1.8 : 1}
                      />
                    ),
                  )}
                </g>
              );
            })}

            {/* Invisible wide hit-targets for smooth mouseover on each roll step */}
            {Array.from({ length: analysis.maxRolls }, (_, idx) => {
              const r = idx + 1;
              const colW = plotW / analysis.maxRolls;
              return (
                <rect
                  key={r}
                  x={xOf(r) - colW / 2}
                  y={padT}
                  width={colW}
                  height={plotH}
                  fill="transparent"
                  style={{ cursor: 'pointer' }}
                  onMouseEnter={() => setActiveRoll(r)}
                  onClick={() => setActiveRoll(r)}
                />
              );
            })}
          </svg>

          {/* Live readout strip for selected +N rolls */}
          <div className="gain-readout-strip">
            <span className="gain-readout-title">追加 +{activeRoll} 条收益：</span>
            {analysis.series.map((s) => {
              const val = s.gainsPct[activeRoll] ?? 0;
              return (
                <button
                  key={s.key}
                  type="button"
                  className={`gain-legend-pill ${focusedKey === s.key ? 'active' : ''}`}
                  onMouseEnter={() => setFocusedKey(s.key)}
                  onMouseLeave={() => setFocusedKey(null)}
                  onClick={() => setFocusedKey((cur) => (cur === s.key ? null : s.key))}
                >
                  <span className="gain-dot" style={{ backgroundColor: s.color }} />
                  <span>{s.shortLabel}</span>
                  <strong>+{val.toFixed(2)}%</strong>
                </button>
              );
            })}
          </div>
        </div>

        {/* Ranked +1 Roll Marginal Value Breakdown */}
        <div className="gain-rank-box">
          <div className="gain-chart-head">
            <span className="gain-section-label">单条词条收益排行 & 现有副词条</span>
            <span className="field-hint">按 +1 条提升排序</span>
          </div>

          {/* Relative weight stacked bar (clean alternative to pie chart) */}
          <div className="gain-weight-bar" aria-label="单条词条收益权重占比条">
            {analysis.series
              .filter((s) => s.oneRollSharePct > 0.5)
              .map((s) => (
                <div
                  key={s.key}
                  className="gain-weight-seg"
                  style={{
                    inlineSize: `${s.oneRollSharePct}%`,
                    backgroundColor: s.color,
                    opacity: focusedKey && focusedKey !== s.key ? 0.3 : 1,
                  }}
                  title={`${s.label}：相对权重 ${s.oneRollSharePct.toFixed(1)}%`}
                  onMouseEnter={() => setFocusedKey(s.key)}
                  onMouseLeave={() => setFocusedKey(null)}
                />
              ))}
          </div>

          <div className="gain-rank-list">
            {analysis.series.map((s, idx) => {
              const barPct = Math.max(0, Math.min(100, (s.oneRollPct / maxOneRoll) * 100));
              const rollStr = s.isPercent ? `+${s.avgRoll}%` : `+${s.avgRoll}`;
              return (
                <div
                  key={s.key}
                  className={`gain-rank-row ${focusedKey === s.key ? 'focused' : ''}`}
                  onMouseEnter={() => setFocusedKey(s.key)}
                  onMouseLeave={() => setFocusedKey(null)}
                >
                  <div className="gain-rank-top">
                    <span className="gain-rank-name">
                      <span className="gain-rank-idx">{idx + 1}</span>
                      <span className="gain-dot" style={{ backgroundColor: s.color }} />
                      <strong>{s.label}</strong>
                      <span className="gain-roll-size">({rollStr})</span>
                      {s.isCapped && <span className="gain-cap-tag">已满/上限</span>}
                    </span>
                    <span className="gain-rank-val">
                      <strong>+{s.oneRollPct.toFixed(2)}%</strong>
                      <span className="gain-delta-abs">
                        {evaluation.unit === '%'
                          ? `(+${formatDecimal(s.oneRollDelta)}%)`
                          : `(+${formatInt(s.oneRollDelta)})`}
                      </span>
                    </span>
                  </div>

                  <div className="gain-bar-track">
                    <div
                      className="gain-bar-fill"
                      style={{ inlineSize: `${barPct}%`, backgroundColor: s.color }}
                    />
                  </div>

                  <div className="gain-rank-meta">
                    <span>收益权重 {s.oneRollSharePct.toFixed(1)}%</span>
                    <span>当前副词条约 {s.currentSubRolls.toFixed(1)} 条</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
