import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Cpu,
  Database,
  Filter,
  Globe,
  Moon,
  Play,
  Plus,
  PlusCircle,
  RefreshCw,
  RotateCcw,
  Sliders,
  Sparkles,
  Square,
  Sun,
  Swords,
  Target,
  Trash2,
  UserCheck,
  Users,
} from 'lucide-react';
import { AddArtifactDialog } from './components/AddArtifactDialog';
import { ImportDialog } from './components/ImportDialog';
import { InventoryView } from './components/InventoryView';
import { ResultsStage } from './components/ResultsStage';
import { ARTIFACT_SET_LIST, getSetDefinition } from './data/artifactSets';
import {
  createCombatConfigForCharacter,
  createDefaultConstraintsForCharacter,
  FALLBACK_TEMPLATE_CHARACTERS,
  getDefaultObjectiveForCharacter,
  getObjectivesForCharacter,
  resolveCharacterSkillOption,
} from './data/characters';
import { checkSet4Eligibility } from './data/setEligibility';
import {
  computeTeamSynergy,
  createTeammateSlot,
  getDefaultTeamForCharacter,
  TEAMMATE_CATALOG,
  TEAMMATE_LIST,
  TEAMMATE_SUPPORT_SET_LABELS,
  type TeammateSlot,
  type TeammateSupportSet,
} from './data/teammates';
import {
  findWeaponInCatalog,
  getWeaponsByType,
  getWeaponStatsAtLevel,
} from './data/weaponCatalog';
import { evaluateBuild } from './engine/calculator';
import type { OptimizationProgress } from './engine/optimizer';
import {
  CONSTRAINED_STAT_META,
  ELEMENT_DMG_STAT,
  ELEMENT_LABELS,
  SLOT_KEYS,
  SLOT_MAIN_STATS,
  STAT_META,
  WEAPON_TYPE_LABELS,
  type ActiveCharacterProfile,
  type Artifact,
  type CombatConfig,
  type ConstrainedStatKey,
  type ConstraintOp,
  type MainStatFilters,
  type ObjectiveId,
  type OptimizationRequest,
  type OptimizationResult,
  type ReactionMode,
  type SetConstraintMode,
  type SetFilterConfig,
  type ShowcaseProfile,
  type SlotKey,
  type StatConstraint,
  type StatKey,
} from './engine/types';
import { fetchEnkaByUid } from './importers/enka';
import { formatStatValue } from './utils/format';
import { getCharacterIconUrl, getWeaponIconUrl } from './utils/icons';
import type { WorkerRequestMessage, WorkerResponseMessage } from './worker/optimizer.worker';

const ARTIFACTS_STORAGE_KEY = 'genshin_optimizer_artifacts_v2';
const SHOWCASE_STORAGE_KEY = 'genshin_optimizer_showcase_v2';
const DEFAULT_UID_HINT = '';
const TALENT_LEVELS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15] as const;

const KNOWN_PASSIVE_WEAPON_IDS: Record<string, CombatConfig['weaponId']> = {
  护摩之杖: 'staff_of_homa',
  匣里灭辰: 'dragons_bane',
  决斗之枪: 'deathmatch',
  赤沙之杖: 'staff_of_the_scarlet_sands',
  贯虹之槊: 'vortex_vanquisher',
};

function loadStoredArtifacts(): Artifact[] {
  try {
    const raw = localStorage.getItem(ARTIFACTS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Artifact[];
      if (Array.isArray(parsed)) {
        // Ensure no legacy sample pieces remain
        return parsed.filter((a) => (a.source as string) !== 'sample');
      }
    }
  } catch {
    // Ignore parse error
  }
  return [];
}

function loadStoredShowcase(): ShowcaseProfile | null {
  try {
    const raw = localStorage.getItem(SHOWCASE_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as ShowcaseProfile;
      if (parsed && typeof parsed.uid === 'string' && Array.isArray(parsed.characters)) {
        return parsed;
      }
    }
  } catch {
    // Ignore parse error
  }
  return null;
}

export function App() {
  const baseId = useId();

  // Theme preference (bright Genshin parchment light theme by default; dark toggleable)
  const [theme, setTheme] = useState<'system' | 'dark' | 'light'>('light');
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'system') {
      delete root.dataset.theme;
    } else {
      root.dataset.theme = theme;
    }
  }, [theme]);

  // Navigation & Dialogs
  const [activeTab, setActiveTab] = useState<'optimizer' | 'inventory'>('optimizer');
  const [importDialogOpen, setImportDialogOpen] = useState(false);
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // User Showcase Profile & Artifact Inventory (no sample pool!)
  const [showcase, setShowcase] = useState<ShowcaseProfile | null>(loadStoredShowcase);
  const [artifacts, setArtifacts] = useState<Artifact[]>(loadStoredArtifacts);

  // Inline quick UID bar state
  const [quickUid, setQuickUid] = useState<string>(() => loadStoredShowcase()?.uid ?? DEFAULT_UID_HINT);
  const [quickLoading, setQuickLoading] = useState<boolean>(false);
  const [quickError, setQuickError] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(ARTIFACTS_STORAGE_KEY, JSON.stringify(artifacts));
    } catch {
      // Ignore storage errors
    }
  }, [artifacts]);

  useEffect(() => {
    try {
      if (showcase) {
        localStorage.setItem(SHOWCASE_STORAGE_KEY, JSON.stringify(showcase));
      } else {
        localStorage.removeItem(SHOWCASE_STORAGE_KEY);
      }
    } catch {
      // Ignore storage errors
    }
  }, [showcase]);

  // Prioritize imported showcase characters; fall back to templates only when no showcase is imported
  const availableCharacters: ActiveCharacterProfile[] = useMemo(() => {
    if (showcase && showcase.characters.length > 0) {
      return showcase.characters;
    }
    return FALLBACK_TEMPLATE_CHARACTERS;
  }, [showcase]);

  const [selectedCharId, setSelectedCharId] = useState<string>(
    () => (loadStoredShowcase()?.characters[0] ?? FALLBACK_TEMPLATE_CHARACTERS[0]).id,
  );

  const activeCharacter = useMemo(
    () => availableCharacters.find((c) => c.id === selectedCharId) ?? availableCharacters[0],
    [availableCharacters, selectedCharId],
  );

  const [objectiveId, setObjectiveId] = useState<ObjectiveId>(() =>
    getDefaultObjectiveForCharacter(
      loadStoredShowcase()?.characters[0] ?? FALLBACK_TEMPLATE_CHARACTERS[0],
    ),
  );
  const [combat, setCombat] = useState<CombatConfig>(() => {
    const stored = loadStoredShowcase();
    const first = stored?.characters[0] ?? FALLBACK_TEMPLATE_CHARACTERS[0];
    return createCombatConfigForCharacter(first, stored?.characters ?? []);
  });
  const [constraints, setConstraints] = useState<StatConstraint[]>(() =>
    createDefaultConstraintsForCharacter(
      loadStoredShowcase()?.characters[0] ?? FALLBACK_TEMPLATE_CHARACTERS[0],
    ),
  );
  const [setFilter, setSetFilter] = useState<SetFilterConfig>({ mode: 'any' });
  const [mainStatFilters, setMainStatFilters] = useState<MainStatFilters>({
    sands: [],
    goblet: [],
    circlet: [],
  });
  const [minLevel, setMinLevel] = useState<number>(0);
  const [useParetoPruning, setUseParetoPruning] = useState<boolean>(true);
  const [useBranchAndBound, setUseBranchAndBound] = useState<boolean>(true);
  const [expandedTeammateIdx, setExpandedTeammateIdx] = useState<number | null>(null);

  // Web Worker State
  const workerRef = useRef<Worker | null>(null);
  const runIdRef = useRef<number>(0);
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [progress, setProgress] = useState<OptimizationProgress | null>(null);
  const [result, setResult] = useState<OptimizationResult | null>(null);
  const [selectedRank, setSelectedRank] = useState<number>(0);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((cur) => (cur === msg ? null : cur));
    }, 5000);
  }, []);

  const ensureWorker = useCallback(() => {
    if (!workerRef.current) {
      const worker = new Worker(new URL('./worker/optimizer.worker.ts', import.meta.url), {
        type: 'module',
      });
      worker.addEventListener('message', (event: MessageEvent<WorkerResponseMessage>) => {
        const msg = event.data;
        if (!msg || msg.runId !== runIdRef.current) return;
        if (msg.type === 'PROGRESS') {
          setProgress(msg.progress);
        } else if (msg.type === 'RESULT') {
          setResult(msg.result);
          setSelectedRank(0);
          setIsRunning(false);
          setProgress(null);
        } else if (msg.type === 'ERROR') {
          setIsRunning(false);
          setProgress(null);
          showToast(`计算错误：${msg.message}`);
        }
      });
      workerRef.current = worker;
    }
    return workerRef.current;
  }, [showToast]);

  const triggerOptimization = useCallback(
    (override?: Partial<OptimizationRequest>) => {
      const targetArtifacts = override?.artifacts ?? artifacts;
      if (targetArtifacts.length === 0) {
        setResult(null);
        setIsRunning(false);
        return;
      }
      const worker = ensureWorker();
      const nextRunId = ++runIdRef.current;
      const req: OptimizationRequest = {
        character: activeCharacter,
        showcaseRoster: showcase?.characters ?? [],
        objectiveId,
        combat,
        constraints,
        setFilter,
        mainStatFilters,
        minLevel,
        useParetoPruning,
        useBranchAndBound,
        topK: 10,
        artifacts,
        ...override,
      };
      setIsRunning(true);
      setProgress({ percent: 0, evaluated: 0, prunedNodes: 0 });
      const msg: WorkerRequestMessage = { type: 'RUN', runId: nextRunId, payload: req };
      worker.postMessage(msg);
    },
    [
      activeCharacter,
      artifacts,
      combat,
      constraints,
      ensureWorker,
      mainStatFilters,
      minLevel,
      objectiveId,
      setFilter,
      showcase?.characters,
      useBranchAndBound,
      useParetoPruning,
    ],
  );

  // StrictMode-safe mount lifecycle: run immediately if user already has saved artifacts
  useEffect(() => {
    if (artifacts.length > 0) {
      triggerOptimization();
    }
    return () => {
      workerRef.current?.terminate();
      workerRef.current = null;
      runIdRef.current++;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleCancelRun = () => {
    if (workerRef.current) {
      workerRef.current.terminate();
      workerRef.current = null;
    }
    runIdRef.current++;
    setIsRunning(false);
    setProgress(null);
    showToast('已中止本次寻优计算。');
  };

  const handleSelectCharacter = (
    nextChar: ActiveCharacterProfile,
    nextArtifacts?: Artifact[],
    nextRoster?: ActiveCharacterProfile[],
  ) => {
    const roster = nextRoster ?? showcase?.characters ?? [];
    const nextObj = getDefaultObjectiveForCharacter(nextChar);
    const nextCombat = createCombatConfigForCharacter(nextChar, roster);
    const nextConstraints = createDefaultConstraintsForCharacter(nextChar);
    const nextSetFilter: SetFilterConfig = { mode: 'any' };
    const nextMainFilters: MainStatFilters = { sands: [], goblet: [], circlet: [] };

    setSelectedCharId(nextChar.id);
    setObjectiveId(nextObj);
    setCombat(nextCombat);
    setConstraints(nextConstraints);
    setSetFilter(nextSetFilter);
    setMainStatFilters(nextMainFilters);
    setExpandedTeammateIdx(null);

    const pool = nextArtifacts ?? artifacts;
    if (pool.length > 0) {
      triggerOptimization({
        character: nextChar,
        showcaseRoster: roster,
        objectiveId: nextObj,
        combat: nextCombat,
        constraints: nextConstraints,
        setFilter: nextSetFilter,
        mainStatFilters: nextMainFilters,
        artifacts: pool,
      });
    }
  };

  const handleImportShowcase = (
    profile: ShowcaseProfile,
    incomingArtifacts: Artifact[],
    mode: 'replace' | 'merge',
  ) => {
    const nextPool = mode === 'replace' ? incomingArtifacts : [...incomingArtifacts, ...artifacts];
    setShowcase(profile);
    setQuickUid(profile.uid);
    setArtifacts(nextPool);
    setQuickError(null);

    if (profile.characters.length > 0) {
      const firstChar = profile.characters[0];
      handleSelectCharacter(firstChar, nextPool, profile.characters);
      showToast(
        `已导入「${profile.nickname}」的 ${profile.characters.length} 位展柜角色与 ${incomingArtifacts.length} 件圣遗物！`,
      );
    } else {
      showToast(`已读取玩家「${profile.nickname}」，但展柜暂无公开角色。`);
    }
  };

  const handleQuickUidFetch = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setQuickError(null);
    setQuickLoading(true);
    try {
      const res = await fetchEnkaByUid(quickUid);
      if (res.warning || res.profile.characters.length === 0) {
        setQuickError(
          res.warning ?? '该 UID 展柜未开放「显示角色详情」或无展示角色，请核对 UID 后重试。',
        );
        return;
      }
      handleImportShowcase(res.profile, res.artifacts, 'replace');
    } catch (err) {
      setQuickError(err instanceof Error ? err.message : '拉取展柜失败，请稍后重试。');
    } finally {
      setQuickLoading(false);
    }
  };

  const handleImportGood = (incoming: Artifact[], mode: 'replace' | 'merge') => {
    const nextPool = mode === 'replace' ? incoming : [...incoming, ...artifacts];
    setArtifacts(nextPool);
    showToast(`已导入 ${incoming.length} 件 GOOD 圣遗物（当前共 ${nextPool.length} 件）。`);
    triggerOptimization({ artifacts: nextPool });
  };

  const handleAddArtifact = (art: Artifact) => {
    const nextPool = [art, ...artifacts];
    setArtifacts(nextPool);
    showToast('已将新圣遗物加入仓库。');
  };

  const handleDeleteArtifact = (id: string) => {
    setArtifacts((prev) => prev.filter((a) => a.id !== id));
  };

  const handleClearAll = () => {
    setArtifacts([]);
    setResult(null);
    showToast('已清空圣遗物池。');
  };

  // Live Team Synergy preview (recalculated instantly when teammates, constellations, or simulated stats change)
  const liveSynergy = useMemo(
    () =>
      computeTeamSynergy(
        activeCharacter,
        combat.teammates ?? [],
        showcase?.characters ?? [],
        combat.constellation,
      ),
    [activeCharacter, combat.constellation, combat.teammates, showcase?.characters],
  );

  // Showcase character lookup by name (for syncing teammates with real imported stats)
  const showcaseCharNames = useMemo(
    () => new Set((showcase?.characters ?? []).map((c) => c.name)),
    [showcase?.characters],
  );

  // Weapon options filtered by active character's weapon type
  const activeWeaponOptions = useMemo(
    () => getWeaponsByType(activeCharacter.weaponType),
    [activeCharacter.weaponType],
  );

  const isCharConfigCustomized =
    combat.weaponName !== activeCharacter.weapon.name ||
    combat.weaponLevel !== (activeCharacter.weapon.level || 90) ||
    combat.weaponRefinement !== (activeCharacter.weapon.refinement || 1) ||
    combat.constellation !== (activeCharacter.constellation ?? 0) ||
    combat.talentNA !== (activeCharacter.talents.normal || 9) ||
    combat.talentE !== (activeCharacter.talents.skill || 9) ||
    combat.talentQ !== (activeCharacter.talents.burst || 9);

  const handleSelectWeapon = (nextWeaponName: string) => {
    const level = combat.weaponLevel || 90;
    const cat = findWeaponInCatalog(nextWeaponName);
    if (cat) {
      const stats = getWeaponStatsAtLevel(cat, level);
      setCombat((p) => ({
        ...p,
        weaponName: cat.name,
        weaponId: KNOWN_PASSIVE_WEAPON_IDS[cat.name],
        weaponBaseATK: stats.baseATK,
        weaponSubstat: stats.substat,
      }));
    } else if (nextWeaponName === activeCharacter.weapon.name) {
      setCombat((p) => ({
        ...p,
        weaponName: activeCharacter.weapon.name,
        weaponId: activeCharacter.weapon.matchedWeaponId,
        weaponBaseATK: activeCharacter.weapon.baseATK,
        weaponSubstat: activeCharacter.weapon.substat,
      }));
    }
  };

  const handleChangeWeaponLevel = (rawLevel: number) => {
    const clamped = Math.max(1, Math.min(90, Math.round(rawLevel || 1)));
    const cat = findWeaponInCatalog(combat.weaponName);
    if (cat) {
      const stats = getWeaponStatsAtLevel(cat, clamped);
      setCombat((p) => ({
        ...p,
        weaponLevel: clamped,
        weaponBaseATK: stats.baseATK,
        weaponSubstat: stats.substat,
      }));
    } else {
      setCombat((p) => ({ ...p, weaponLevel: clamped }));
    }
  };

  const handleResetCharacterConfig = () => {
    setCombat((p) => ({
      ...p,
      characterLevel: activeCharacter.level || 90,
      constellation: activeCharacter.constellation ?? 0,
      talentNA: activeCharacter.talents.normal || 9,
      talentE: activeCharacter.talents.skill || 9,
      talentQ: activeCharacter.talents.burst || 9,
      weaponId: activeCharacter.weapon.matchedWeaponId,
      weaponName: activeCharacter.weapon.name,
      weaponLevel: activeCharacter.weapon.level || 90,
      weaponBaseATK: activeCharacter.weapon.baseATK,
      weaponSubstat: activeCharacter.weapon.substat,
      weaponRefinement: activeCharacter.weapon.refinement || 1,
    }));
  };

  const updateTeammateAt = (idx: number, patch: Partial<TeammateSlot>) => {
    setCombat((p) => {
      const nextList = [...(p.teammates ?? [])];
      while (nextList.length < 3) nextList.push({ id: '', constellation: 0 });
      if (nextList[idx]) {
        nextList[idx] = { ...nextList[idx], ...patch, fromShowcase: false };
      }
      return { ...p, teammates: nextList };
    });
  };

  // Baseline evaluation using active character's currently equipped showcase pieces
  const baselineEval = useMemo(() => {
    const roster = showcase?.characters ?? [];
    if (activeCharacter.equippedArtifacts.length === 5) {
      return evaluateBuild(
        activeCharacter,
        objectiveId,
        combat,
        activeCharacter.equippedArtifacts,
        roster,
      );
    }
    const equippedBySlot = new Map<SlotKey, Artifact>();
    for (const art of artifacts) {
      if (art.location === activeCharacter.name && !equippedBySlot.has(art.slotKey)) {
        equippedBySlot.set(art.slotKey, art);
      }
    }
    if (equippedBySlot.size !== 5) return null;
    const five = SLOT_KEYS.map((sk) => equippedBySlot.get(sk)!);
    return evaluateBuild(activeCharacter, objectiveId, combat, five, roster);
  }, [activeCharacter, artifacts, combat, objectiveId, showcase?.characters]);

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

  const objectives = useMemo(() => getObjectivesForCharacter(activeCharacter), [activeCharacter]);
  const defaultObjId = useMemo(
    () => getDefaultObjectiveForCharacter(activeCharacter),
    [activeCharacter],
  );
  const primaryObjectives = useMemo(
    () =>
      objectives.filter(
        (o) => !o.id.startsWith('universal_max_') || o.id === defaultObjId,
      ),
    [defaultObjId, objectives],
  );
  const supportStatObjectives = useMemo(
    () =>
      objectives.filter(
        (o) => o.id.startsWith('universal_max_') && o.id !== defaultObjId,
      ),
    [defaultObjId, objectives],
  );
  const resolvedSkill = useMemo(
    () => resolveCharacterSkillOption(activeCharacter, objectiveId),
    [activeCharacter, objectiveId],
  );
  const showReactionSelector =
    Boolean(resolvedSkill) &&
    !resolvedSkill?.ignoreElemDmg &&
    (activeCharacter.element === 'pyro' ||
      activeCharacter.element === 'hydro' ||
      activeCharacter.element === 'cryo');

  // Sets actually present in user's inventory (sorted to top of dropdown)
  const presentSetKeys = useMemo(() => {
    const s = new Set<string>();
    for (const a of artifacts) {
      if (a.setKey && a.setKey !== 'Other') s.add(a.setKey);
    }
    return s;
  }, [artifacts]);

  const orderedSetOptions = useMemo(() => {
    const all = ARTIFACT_SET_LIST.filter((s) => s.key !== 'Other');
    return [...all].sort((a, b) => {
      const pa = presentSetKeys.has(a.key) ? 0 : 1;
      const pb = presentSetKeys.has(b.key) ? 0 : 1;
      return pa - pb;
    });
  }, [presentSetKeys]);

  // Constraints CRUD
  const addConstraint = (
    stat: ConstrainedStatKey = 'er_',
    op: ConstraintOp = '>=',
    value = 130,
  ) => {
    setConstraints((prev) => [
      ...prev,
      {
        id: `c_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        stat,
        op,
        value,
        enabled: true,
      },
    ]);
  };

  const updateConstraint = (id: string, patch: Partial<StatConstraint>) => {
    setConstraints((prev) => prev.map((c) => (c.id === id ? { ...c, ...patch } : c)));
  };

  const removeConstraint = (id: string) => {
    setConstraints((prev) => prev.filter((c) => c.id !== id));
  };

  const toggleMainStatFilter = (slot: 'sands' | 'goblet' | 'circlet', key: StatKey) => {
    setMainStatFilters((prev) => {
      const list = prev[slot];
      const exists = list.includes(key);
      return {
        ...prev,
        [slot]: exists ? list.filter((k) => k !== key) : [...list, key],
      };
    });
  };

  const relevantGobletMains: StatKey[] = useMemo(() => {
    const elemStat = ELEMENT_DMG_STAT[activeCharacter.element];
    return Array.from(new Set<StatKey>([elemStat, 'hp_', 'atk_', 'def_', 'em', 'phys_dmg_']));
  }, [activeCharacter.element]);

  return (
    <div className="app-shell" data-element={activeCharacter.element}>
      {/* Top Header */}
      <header className="app-header">
        <div className="brand-area">
          <div className="brand-mark" aria-hidden="true">
            <Sparkles size={20} />
          </div>
          <div>
            <h1 className="brand-title">提瓦特配装寻优器</h1>
            <p className="brand-subtitle">
              UID 展柜角色直连 · 自定义多维阈值 · 全局精确寻优 Web Worker
            </p>
          </div>
        </div>

        <nav className="nav-tabs" aria-label="主功能切换">
          <button
            type="button"
            className="nav-tab"
            aria-pressed={activeTab === 'optimizer'}
            onClick={() => setActiveTab('optimizer')}
          >
            <Target size={15} /> 配装寻优台
          </button>
          <button
            type="button"
            className="nav-tab"
            aria-pressed={activeTab === 'inventory'}
            onClick={() => setActiveTab('inventory')}
          >
            <Database size={15} /> 圣遗物仓库 ({artifacts.length})
          </button>
        </nav>

        <div className="header-actions">
          <span className="pool-badge" title="当前各部位圣遗物数量">
            <strong>{artifacts.length}</strong> 件 (花{slotCounts.flower}·羽{slotCounts.plume}·沙
            {slotCounts.sands}·杯{slotCounts.goblet}·头{slotCounts.circlet})
          </span>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => setImportDialogOpen(true)}
          >
            <Globe size={14} /> UID / GOOD 导入
          </button>
          <button type="button" className="btn btn-sm" onClick={() => setAddDialogOpen(true)}>
            <PlusCircle size={14} /> 录入
          </button>
          <button
            type="button"
            className="btn btn-icon"
            aria-label={theme === 'dark' ? '切换为浅色主题' : '切换为深色主题'}
            title={theme === 'dark' ? '切换为浅色主题' : '切换为深色主题'}
            onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
          >
            {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
          </button>
        </div>
      </header>

      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="alert alert-success"
          style={{
            margin: '0.75rem 1.25rem 0',
            maxInlineSize: '1520px',
            alignSelf: 'center',
            inlineSize: 'calc(100% - 2.5rem)',
          }}
        >
          {toastMessage}
        </div>
      )}

      {/* Priority Showcase Banner: Always displays user's imported UID showcase characters first! */}
      <section className="showcase-banner" aria-label="角色展柜快速连接与角色切换">
        <div className="showcase-banner-head">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
            <span className="card-title">
              <UserCheck size={17} />
              {showcase && showcase.characters.length > 0
                ? `${showcase.nickname} 的角色展柜（AR${showcase.adventureRank} · 共 ${showcase.characters.length} 位展示角色）`
                : 'UID 角色展柜直连（优先展示你的展柜角色、武器、天赋与圣遗物）'}
            </span>
          </div>

          <form
            onSubmit={handleQuickUidFetch}
            style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}
            aria-label="快速输入UID拉取角色展柜"
          >
            <label htmlFor={`${baseId}-quick-uid`} className="visually-hidden">
              原神 UID
            </label>
            <input
              id={`${baseId}-quick-uid`}
              name="uid"
              type="text"
              inputMode="numeric"
              pattern="\d{9,10}"
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              enterKeyHint="search"
              required
              placeholder="输入 9~10 位 UID"
              className="input"
              style={{ inlineSize: '175px', minBlockSize: '34px' }}
              value={quickUid}
              onChange={(e) => {
                setQuickUid(e.target.value.replace(/\s+/g, ''));
                setQuickError(null);
              }}
            />
            <button type="submit" className="btn btn-primary btn-sm" disabled={quickLoading}>
              <RefreshCw size={14} />
              {quickLoading
                ? '拉取展柜中...'
                : showcase
                  ? '刷新/切换 UID'
                  : '拉取角色展柜'}
            </button>
          </form>
        </div>

        {quickError && (
          <div className="alert alert-error" role="alert">
            {quickError}
          </div>
        )}

        {showcase && showcase.characters.length > 0 ? (
          <div className="showcase-roster-grid" role="group" aria-label="点击选择展柜角色进行配装寻优">
            {showcase.characters.map((c) => {
              const isSelected = c.id === activeCharacter.id;
              const avatarUrl = getCharacterIconUrl(c.name, c.icon);
              return (
                <button
                  key={c.id}
                  type="button"
                  className="showcase-char-card"
                  aria-pressed={isSelected}
                  onClick={() => handleSelectCharacter(c)}
                >
                  <div className="showcase-char-top">
                    {avatarUrl && (
                      <img
                        src={avatarUrl}
                        alt=""
                        className="showcase-avatar"
                        loading="lazy"
                        decoding="async"
                      />
                    )}
                    <div style={{ flex: 1, minInlineSize: 0 }}>
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: '0.35rem',
                        }}
                      >
                        <span className="char-card-name" style={{ fontSize: '0.94rem' }}>
                          <span className={`element-dot ${c.element}`} aria-hidden="true" />
                          {c.name}
                        </span>
                        <span className="talent-pill">
                          Lv.{c.level} · {c.constellation}命
                        </span>
                      </div>
                      <div className="showcase-char-meta" style={{ marginBlockStart: '0.2rem' }}>
                        <span>
                          {c.weapon.name} (精{c.weapon.refinement})
                        </span>
                      </div>
                      <div className="showcase-char-meta">
                        <span>
                          天赋 {c.talents.normal}/{c.talents.skill}/{c.talents.burst}
                        </span>
                        <span>·</span>
                        <span>{c.equippedArtifacts.length}件圣遗物</span>
                      </div>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        ) : (
          <p className="field-hint">
            尚未导入公开的角色展柜。输入你的原神 UID 并点击「拉取角色展柜」（需在游戏内开启「展示角色详情」），即可自动导入展柜内所有角色、武器、天赋与圣遗物。
          </p>
        )}
      </section>

      {activeTab === 'inventory' ? (
        <InventoryView
          artifacts={artifacts}
          onDeleteArtifact={handleDeleteArtifact}
          onClearAll={handleClearAll}
          onOpenImport={() => setImportDialogOpen(true)}
          onOpenAdd={() => setAddDialogOpen(true)}
        />
      ) : (
        <main className="workspace">
          {/* Left Column: Configuration Form */}
          <form
            className="panel-stack"
            aria-label="配装优化参数配置"
            onSubmit={(e) => {
              e.preventDefault();
              triggerOptimization();
            }}
          >
            {/* 1. Active Character & Skill Selector Card */}
            <section className="card">
              <div className="card-header">
                <h2 className="card-title">
                  <Target size={17} /> 1. 选择分析技能
                </h2>
                <span className="talent-pill">
                  <span className={`element-dot ${activeCharacter.element}`} aria-hidden="true" />
                  {activeCharacter.name} · {ELEMENT_LABELS[activeCharacter.element]} · Lv.
                  {combat.characterLevel}
                </span>
              </div>

              {!showcase && (
                <div
                  className="char-grid"
                  role="group"
                  aria-label="临时示例角色模板（导入UID后自动替换为你的展柜角色）"
                >
                  {FALLBACK_TEMPLATE_CHARACTERS.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      className="char-card"
                      aria-pressed={activeCharacter.id === c.id}
                      onClick={() => handleSelectCharacter(c)}
                    >
                      <span className="char-card-name">
                        <span className={`element-dot ${c.element}`} aria-hidden="true" />
                        {c.name}
                      </span>
                      <span className="char-card-sub">
                        {ELEMENT_LABELS[c.element]} · {WEAPON_TYPE_LABELS[c.weaponType]}
                      </span>
                    </button>
                  ))}
                </div>
              )}

              <fieldset className="fieldset">
                <legend>选择要最大化的角色技能伤害 / 效果</legend>
                <div className="radio-list">
                  {primaryObjectives.map((obj) => (
                    <label key={obj.id} className="radio-item">
                      <input
                        type="radio"
                        name="objective"
                        value={obj.id}
                        checked={objectiveId === obj.id}
                        onChange={() => setObjectiveId(obj.id)}
                      />
                      <span>
                        <span className="radio-item-title">{obj.name}</span>
                        <span className="radio-item-desc">{obj.description}</span>
                      </span>
                    </label>
                  ))}
                </div>
                {supportStatObjectives.length > 0 && (
                  <div className="field" style={{ marginBlockStart: '0.35rem' }}>
                    <label htmlFor={`${baseId}-more-obj`}>或切换辅助面板目标</label>
                    <select
                      id={`${baseId}-more-obj`}
                      className="select"
                      value={
                        supportStatObjectives.some((o) => o.id === objectiveId) ? objectiveId : ''
                      }
                      onChange={(e) => {
                        if (e.target.value) setObjectiveId(e.target.value as ObjectiveId);
                      }}
                    >
                      <option value="">-- 辅助面板目标（最大生命/攻击/防御/精通/充能） --</option>
                      {supportStatObjectives.map((obj) => (
                        <option key={obj.id} value={obj.id}>
                          {obj.name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </fieldset>

              {showReactionSelector && (
                <div className="field">
                  <label htmlFor={`${baseId}-react`}>元素反应模式</label>
                  <select
                    id={`${baseId}-react`}
                    className="select"
                    value={combat.reactionMode}
                    onChange={(e) =>
                      setCombat((p) => ({
                        ...p,
                        reactionMode: e.target.value as ReactionMode,
                      }))
                    }
                  >
                    <option value="none">纯直伤（无增幅反应）</option>
                    <option value="amp_1_5">增幅反应 1.5x（火蒸水 / 冰融火）</option>
                    <option value="amp_2_0">增幅反应 2.0x（水蒸火 / 火融冰）</option>
                  </select>
                </div>
              )}
            </section>

            {/* 2. Customizable Weapon, Talents & Constellation Card */}
            <section className="card">
              <div className="card-header">
                <h2 className="card-title">
                  <Swords size={17} /> 2. 武器、天赋与命座
                </h2>
                {isCharConfigCustomized && (
                  <button
                    type="button"
                    className="btn btn-xs"
                    onClick={handleResetCharacterConfig}
                  >
                    <RotateCcw size={12} /> 恢复展柜默认
                  </button>
                )}
              </div>

              <div className="weapon-editor-top">
                {(() => {
                  const catalogWeapon = findWeaponInCatalog(combat.weaponName);
                  const wIcon = getWeaponIconUrl(
                    combat.weaponName || activeCharacter.weapon.name,
                    catalogWeapon?.icon ?? activeCharacter.weapon.icon,
                  );
                  return wIcon ? (
                    <img
                      src={wIcon}
                      alt=""
                      className="weapon-thumb"
                      loading="lazy"
                      decoding="async"
                    />
                  ) : null;
                })()}
                <div className="field" style={{ flex: 1, minInlineSize: 0 }}>
                  <label htmlFor={`${baseId}-weapon-sel`}>
                    装备武器（{WEAPON_TYPE_LABELS[activeCharacter.weaponType]}）
                  </label>
                  <select
                    id={`${baseId}-weapon-sel`}
                    className="select"
                    value={combat.weaponName}
                    onChange={(e) => handleSelectWeapon(e.target.value)}
                  >
                    {!activeWeaponOptions.some((w) => w.name === combat.weaponName) &&
                      combat.weaponName && (
                        <option value={combat.weaponName}>{combat.weaponName}（当前展柜）</option>
                      )}
                    {activeWeaponOptions.map((w) => (
                      <option key={w.id} value={w.name}>
                        {w.rarity}★ {w.name}
                        {w.subKey ? `（${STAT_META[w.subKey].shortLabel}）` : ''}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="weapon-editor-fields">
                <div className="field">
                  <label htmlFor={`${baseId}-weapon-lv`}>武器等级</label>
                  <input
                    id={`${baseId}-weapon-lv`}
                    type="number"
                    min={1}
                    max={90}
                    step={1}
                    className="input"
                    value={combat.weaponLevel}
                    onChange={(e) => handleChangeWeaponLevel(Number(e.target.value))}
                  />
                </div>
                <div className="field">
                  <label htmlFor={`${baseId}-weapon-ref`}>武器精炼</label>
                  <select
                    id={`${baseId}-weapon-ref`}
                    className="select"
                    value={combat.weaponRefinement}
                    onChange={(e) =>
                      setCombat((p) => ({
                        ...p,
                        weaponRefinement: Number(e.target.value) as 1 | 2 | 3 | 4 | 5,
                      }))
                    }
                  >
                    {[1, 2, 3, 4, 5].map((r) => (
                      <option key={r} value={r}>
                        精炼 {r} 阶
                      </option>
                    ))}
                  </select>
                </div>
                <div className="field">
                  <label htmlFor={`${baseId}-char-const`}>角色命座</label>
                  <select
                    id={`${baseId}-char-const`}
                    className="select"
                    value={combat.constellation}
                    onChange={(e) =>
                      setCombat((p) => ({
                        ...p,
                        constellation: Number(e.target.value),
                      }))
                    }
                  >
                    {[0, 1, 2, 3, 4, 5, 6].map((c) => (
                      <option key={c} value={c}>
                        {c} 命
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid-3">
                <div className="field">
                  <label htmlFor={`${baseId}-t-na`}>普攻 (A)</label>
                  <select
                    id={`${baseId}-t-na`}
                    className="select"
                    value={combat.talentNA}
                    onChange={(e) =>
                      setCombat((p) => ({ ...p, talentNA: Number(e.target.value) }))
                    }
                  >
                    {TALENT_LEVELS.map((lv) => (
                      <option key={lv} value={lv}>
                        Lv.{lv}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="field">
                  <label htmlFor={`${baseId}-t-e`}>战技 (E)</label>
                  <select
                    id={`${baseId}-t-e`}
                    className="select"
                    value={combat.talentE}
                    onChange={(e) =>
                      setCombat((p) => ({ ...p, talentE: Number(e.target.value) }))
                    }
                  >
                    {TALENT_LEVELS.map((lv) => (
                      <option key={lv} value={lv}>
                        Lv.{lv}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="field">
                  <label htmlFor={`${baseId}-t-q`}>爆发 (Q)</label>
                  <select
                    id={`${baseId}-t-q`}
                    className="select"
                    value={combat.talentQ}
                    onChange={(e) =>
                      setCombat((p) => ({ ...p, talentQ: Number(e.target.value) }))
                    }
                  >
                    {TALENT_LEVELS.map((lv) => (
                      <option key={lv} value={lv}>
                        Lv.{lv}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="custom-summary-bar">
                <span>
                  武器白字 <strong>{combat.weaponBaseATK}</strong>
                </span>
                {combat.weaponSubstat && (
                  <span>
                    副词条{' '}
                    <strong>
                      {STAT_META[combat.weaponSubstat.key].shortLabel}+
                      {formatStatValue(combat.weaponSubstat.key, combat.weaponSubstat.value)}
                    </strong>
                  </span>
                )}
                <span>
                  角色突破{' '}
                  <strong>
                    {activeCharacter.ascensionStat
                      ? `${STAT_META[activeCharacter.ascensionStat.key].shortLabel}+${formatStatValue(
                          activeCharacter.ascensionStat.key,
                          activeCharacter.ascensionStat.value,
                        )}`
                      : '基础属性成长'}
                  </strong>
                </span>
              </div>

              {activeCharacter.specializedProfile === 'hutao' && (
                <label className="inline-check">
                  <input
                    type="checkbox"
                    checked={combat.below50HP}
                    onChange={(e) => setCombat((p) => ({ ...p, below50HP: e.target.checked }))}
                  />
                  <span>半血以下状态（≤50% HP：胡桃 +33% 火伤，护摩额外转攻）</span>
                </label>
              )}

              {activeCharacter.specializedProfile === 'zhongli' && (
                <div className="field">
                  <label htmlFor={`${baseId}-a1`}>
                    钟离固有天赋「悬岩宸断」受击层数：{combat.zhongliA1Stacks} 层 (+
                    {combat.zhongliA1Stacks * 5}% 护盾强效)
                  </label>
                  <input
                    id={`${baseId}-a1`}
                    type="range"
                    min={0}
                    max={5}
                    value={combat.zhongliA1Stacks}
                    onChange={(e) =>
                      setCombat((p) => ({ ...p, zhongliA1Stacks: Number(e.target.value) }))
                    }
                  />
                </div>
              )}
            </section>

            {/* 3. Team Builder & Auto Buffs Card */}
            <section className="card">
              <div className="card-header">
                <h2 className="card-title">
                  <Users size={17} /> 3. 配队与队友技能 Buff
                </h2>
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => {
                    setExpandedTeammateIdx(null);
                    setCombat((p) => ({
                      ...p,
                      teammates: getDefaultTeamForCharacter(
                        activeCharacter,
                        showcase?.characters ?? [],
                      ),
                    }));
                  }}
                >
                  恢复推荐配队
                </button>
              </div>

              <p className="field-hint">
                选择 3 位队友后自动计入元素共鸣、体系联动与队友技能 Buff；已录入展柜的角色将自动读取真实面板、武器、命座与天赋，点击「调参」可自由模拟调整任意队友配置。
              </p>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                {[0, 1, 2].map((idx) => {
                  const slot = combat.teammates?.[idx];
                  const selectedId = slot?.id ?? '';
                  const selectedConst = slot?.constellation ?? 0;
                  const def = selectedId ? TEAMMATE_CATALOG[selectedId] : undefined;
                  const isExpanded = expandedTeammateIdx === idx && Boolean(def);
                  const inShowcase = Boolean(selectedId && showcaseCharNames.has(selectedId));
                  const tmWeapons = def ? getWeaponsByType(def.weaponType) : [];
                  const curWeapon = slot?.weaponName ?? def?.defaultWeaponName ?? '';
                  const curRef = slot?.weaponRefinement ?? def?.defaultWeaponRefinement ?? 1;
                  const curE = slot?.talentE ?? def?.defaultTalentE ?? 9;
                  const curQ = slot?.talentQ ?? def?.defaultTalentQ ?? 9;
                  const curKeyStat = slot?.keyStatValue ?? def?.defaultKeyStatValue ?? 0;
                  const curSet = (slot?.supportSet ?? def?.defaultSupportSet ?? 'none') as TeammateSupportSet;

                  return (
                    <div key={idx} className="teammate-card">
                      <div className="teammate-row">
                        <select
                          aria-label={`队友 ${idx + 1}`}
                          className="select"
                          value={selectedId}
                          onChange={(e) => {
                            const nextId = e.target.value;
                            const nextList = [...(combat.teammates ?? [])];
                            while (nextList.length < 3) {
                              nextList.push({ id: '', constellation: 0 });
                            }
                            if (!nextId) {
                              nextList[idx] = { id: '', constellation: 0 };
                              if (expandedTeammateIdx === idx) setExpandedTeammateIdx(null);
                            } else {
                              nextList[idx] = createTeammateSlot(
                                nextId,
                                showcase?.characters ?? [],
                              );
                            }
                            setCombat((p) => ({ ...p, teammates: nextList }));
                          }}
                        >
                          <option value="">-- 空缺队友位 {idx + 1} --</option>
                          {TEAMMATE_LIST.filter((t) => t.id !== activeCharacter.name).map((t) => (
                            <option key={t.id} value={t.id}>
                              {showcaseCharNames.has(t.id) ? '★ ' : ''}
                              {t.name}（{ELEMENT_LABELS[t.element]}）
                            </option>
                          ))}
                        </select>

                        <select
                          aria-label={`队友 ${idx + 1} 命座`}
                          className="select"
                          disabled={!selectedId}
                          value={selectedConst}
                          onChange={(e) =>
                            updateTeammateAt(idx, { constellation: Number(e.target.value) })
                          }
                        >
                          {[0, 1, 2, 3, 4, 5, 6].map((c) => (
                            <option key={c} value={c}>
                              {c}命
                            </option>
                          ))}
                        </select>

                        <button
                          type="button"
                          className="btn btn-xs"
                          disabled={!def}
                          aria-expanded={isExpanded}
                          onClick={() =>
                            setExpandedTeammateIdx((cur) => (cur === idx ? null : idx))
                          }
                          title="展开调整该队友武器、天赋、核心属性与辅助套装"
                        >
                          {isExpanded ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                          调参
                        </button>

                        <button
                          type="button"
                          className="btn btn-icon"
                          aria-label={`清空队友 ${idx + 1}`}
                          disabled={!selectedId}
                          onClick={() => {
                            const nextList = [...(combat.teammates ?? [])];
                            if (nextList[idx]) nextList[idx] = { id: '', constellation: 0 };
                            if (expandedTeammateIdx === idx) setExpandedTeammateIdx(null);
                            setCombat((p) => ({ ...p, teammates: nextList }));
                          }}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>

                      {def && (
                        <div className="teammate-meta-line">
                          <span
                            className={`source-badge ${slot?.fromShowcase ? 'synced' : 'simulated'}`}
                          >
                            {slot?.fromShowcase ? '展柜真实数据' : '模拟配置'}
                          </span>
                          <span>
                            {curWeapon} 精{curRef} · E{curE}/Q{curQ}
                            {def.keyStatLabel && curKeyStat > 0
                              ? ` · ${def.keyStatLabel} ${Math.round(curKeyStat)}`
                              : ''}
                          </span>
                        </div>
                      )}

                      {isExpanded && def && (
                        <div className="teammate-sim-drawer">
                          <div className="teammate-sim-grid-3">
                            <div className="field">
                              <label htmlFor={`${baseId}-tm-w-${idx}`}>武器</label>
                              <select
                                id={`${baseId}-tm-w-${idx}`}
                                className="select"
                                value={curWeapon}
                                onChange={(e) =>
                                  updateTeammateAt(idx, { weaponName: e.target.value })
                                }
                              >
                                {!tmWeapons.some((w) => w.name === curWeapon) && curWeapon && (
                                  <option value={curWeapon}>{curWeapon}</option>
                                )}
                                {tmWeapons.map((w) => (
                                  <option key={w.id} value={w.name}>
                                    {w.rarity}★ {w.name}
                                  </option>
                                ))}
                              </select>
                            </div>
                            <div className="field">
                              <label htmlFor={`${baseId}-tm-ref-${idx}`}>精炼</label>
                              <select
                                id={`${baseId}-tm-ref-${idx}`}
                                className="select"
                                value={curRef}
                                onChange={(e) =>
                                  updateTeammateAt(idx, {
                                    weaponRefinement: Number(e.target.value) as 1 | 2 | 3 | 4 | 5,
                                  })
                                }
                              >
                                {[1, 2, 3, 4, 5].map((r) => (
                                  <option key={r} value={r}>
                                    精{r}
                                  </option>
                                ))}
                              </select>
                            </div>
                            <div className="field">
                              <label htmlFor={`${baseId}-tm-e-${idx}`}>E天赋</label>
                              <select
                                id={`${baseId}-tm-e-${idx}`}
                                className="select"
                                value={curE}
                                onChange={(e) =>
                                  updateTeammateAt(idx, { talentE: Number(e.target.value) })
                                }
                              >
                                {TALENT_LEVELS.map((lv) => (
                                  <option key={lv} value={lv}>
                                    Lv.{lv}
                                  </option>
                                ))}
                              </select>
                            </div>
                          </div>

                          <div className="teammate-sim-grid">
                            <div className="field">
                              <label htmlFor={`${baseId}-tm-q-${idx}`}>Q天赋</label>
                              <select
                                id={`${baseId}-tm-q-${idx}`}
                                className="select"
                                value={curQ}
                                onChange={(e) =>
                                  updateTeammateAt(idx, { talentQ: Number(e.target.value) })
                                }
                              >
                                {TALENT_LEVELS.map((lv) => (
                                  <option key={lv} value={lv}>
                                    Lv.{lv}
                                  </option>
                                ))}
                              </select>
                            </div>

                            {def.keyStatLabel ? (
                              <div className="field">
                                <label htmlFor={`${baseId}-tm-stat-${idx}`}>
                                  {def.keyStatLabel}（增益基准）
                                </label>
                                <input
                                  id={`${baseId}-tm-stat-${idx}`}
                                  type="number"
                                  min={0}
                                  step={def.keyStatKind === 'hp' ? 1000 : 50}
                                  className="input"
                                  value={Math.round(curKeyStat)}
                                  onChange={(e) =>
                                    updateTeammateAt(idx, {
                                      keyStatValue: Math.max(0, Number(e.target.value) || 0),
                                    })
                                  }
                                />
                              </div>
                            ) : (
                              <div />
                            )}
                          </div>

                          <div className="field">
                            <label htmlFor={`${baseId}-tm-set-${idx}`}>队友辅助 4 件套</label>
                            <select
                              id={`${baseId}-tm-set-${idx}`}
                              className="select"
                              value={curSet}
                              onChange={(e) =>
                                updateTeammateAt(idx, {
                                  supportSet: e.target.value as TeammateSupportSet,
                                })
                              }
                            >
                              {(
                                Object.keys(TEAMMATE_SUPPORT_SET_LABELS) as TeammateSupportSet[]
                              ).map((sk) => (
                                <option key={sk} value={sk}>
                                  {TEAMMATE_SUPPORT_SET_LABELS[sk]}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              gap: '0.5rem',
                            }}
                          >
                            <span className="field-hint">{def.skillSummary}</span>
                            {inShowcase && !slot?.fromShowcase && (
                              <button
                                type="button"
                                className="btn btn-xs"
                                style={{ flexShrink: 0 }}
                                onClick={() => {
                                  const nextList = [...(combat.teammates ?? [])];
                                  nextList[idx] = createTeammateSlot(
                                    selectedId,
                                    showcase?.characters ?? [],
                                  );
                                  setCombat((p) => ({ ...p, teammates: nextList }));
                                }}
                              >
                                <RotateCcw size={11} /> 恢复展柜数据
                              </button>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Live Active Team Buffs Preview */}
              {(liveSynergy.notes.length > 0 || liveSynergy.moonsignLevel > 0) && (
                <div className="buff-strip" aria-label="当前配队已生效 Buff">
                  {liveSynergy.moonsignLevel >= 2 && (
                    <span className="buff-chip highlight">月兆·满辉 ({liveSynergy.moonsignLevel}人)</span>
                  )}
                  {liveSynergy.moonsignLevel === 1 && (
                    <span className="buff-chip">月兆·初辉 (1人)</span>
                  )}
                  {liveSynergy.notes.map((n, i) => (
                    <span key={`${n.source}-${i}`} className="buff-chip">
                      <strong>{n.source}</strong>：{n.effect}
                    </span>
                  ))}
                </div>
              )}
            </section>

            {/* 4. Custom Stat Threshold Constraints */}
            <section className="card">
              <div className="card-header">
                <h2 className="card-title">
                  <Sliders size={17} /> 4. 自定义面板阈值约束
                </h2>
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => addConstraint('er_', '>=', 130)}
                >
                  <Plus size={14} /> 添加约束
                </button>
              </div>

              <p className="field-hint">
                默认仅启用「暴击率 ≤ 100%（不得溢出）」，可按需添加充能、精通、生命等下限或上限条件。
              </p>

              <div className="chip-row" aria-label="快捷预设约束">
                <button type="button" className="chip" onClick={() => addConstraint('cr_', '<=', 100)}>
                  + 暴击 ≤ 100%
                </button>
                <button type="button" className="chip" onClick={() => addConstraint('cr_', '>=', 70)}>
                  + 暴击 ≥ 70%
                </button>
                <button type="button" className="chip" onClick={() => addConstraint('er_', '>=', 130)}>
                  + 充能 ≥ 130%
                </button>
                <button type="button" className="chip" onClick={() => addConstraint('em', '>=', 120)}>
                  + 精通 ≥ 120
                </button>
                <button type="button" className="chip" onClick={() => addConstraint('hp', '>=', 35000)}>
                  + 生命 ≥ 35000
                </button>
              </div>

              {constraints.length === 0 ? (
                <p className="field-hint">当前无阈值约束，将纯粹最大化所选目标。</p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
                  {constraints.map((c) => {
                    const meta = CONSTRAINED_STAT_META[c.stat];
                    return (
                      <div key={c.id} className="constraint-row">
                        <input
                          type="checkbox"
                          aria-label={`启用 ${meta.label} 约束`}
                          checked={c.enabled}
                          onChange={(e) => updateConstraint(c.id, { enabled: e.target.checked })}
                        />
                        <select
                          aria-label="约束属性"
                          className="select"
                          value={c.stat}
                          onChange={(e) =>
                            updateConstraint(c.id, { stat: e.target.value as ConstrainedStatKey })
                          }
                        >
                          {(Object.keys(CONSTRAINED_STAT_META) as ConstrainedStatKey[]).map((k) => (
                            <option key={k} value={k}>
                              {CONSTRAINED_STAT_META[k].label}
                            </option>
                          ))}
                        </select>
                        <select
                          aria-label="比较运算符"
                          className="select"
                          value={c.op}
                          onChange={(e) =>
                            updateConstraint(c.id, { op: e.target.value as ConstraintOp })
                          }
                        >
                          <option value=">=">≥</option>
                          <option value="<=">≤</option>
                        </select>
                        <input
                          aria-label="阈值数值"
                          type="number"
                          step={meta.step}
                          className="input"
                          value={c.value}
                          onChange={(e) =>
                            updateConstraint(c.id, { value: Number(e.target.value) || 0 })
                          }
                        />
                        <button
                          type="button"
                          className="btn btn-icon btn-danger"
                          aria-label={`删除 ${meta.label} 约束`}
                          onClick={() => removeConstraint(c.id)}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* 5. Set, Main Stat & Extra Buffs */}
            <section className="card">
              <h2 className="card-title">
                <Filter size={17} /> 5. 套装锁定、主词条与额外微调
              </h2>

              <fieldset className="fieldset">
                <legend>套装约束模式</legend>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.85rem' }}>
                  {(
                    [
                      ['any', '不限套装 (全局最优)'],
                      ['4pc', '指定 4 件套'],
                      ['2pc2pc', '指定 2+2 散搭'],
                    ] as [SetConstraintMode, string][]
                  ).map(([mode, label]) => (
                    <label key={mode} className="inline-check">
                      <input
                        type="radio"
                        name="set_mode"
                        value={mode}
                        checked={setFilter.mode === mode}
                        onChange={() =>
                          setSetFilter((prev) => ({
                            ...prev,
                            mode,
                          }))
                        }
                      />
                      <span>{label}</span>
                    </label>
                  ))}
                </div>

                {setFilter.mode === '4pc' && (
                  <div className="field">
                    <label htmlFor={`${baseId}-set4`}>选择 4 件套</label>
                    <select
                      id={`${baseId}-set4`}
                      className="select"
                      value={setFilter.set4Key ?? ''}
                      onChange={(e) =>
                        setSetFilter((p) => ({ ...p, set4Key: e.target.value || undefined }))
                      }
                    >
                      <option value="">任意 4 件套</option>
                      {orderedSetOptions.map((s) => {
                        const elig = checkSet4Eligibility(s.key, activeCharacter, liveSynergy);
                        return (
                          <option key={s.key} value={s.key}>
                            {presentSetKeys.has(s.key) ? '★ ' : ''}
                            {s.name}
                            {elig.eligible ? `（${s.bonus4Text}）` : '（当前角色/配队不触发4件套）'}
                          </option>
                        );
                      })}
                    </select>
                  </div>
                )}

                {setFilter.mode === '2pc2pc' && (
                  <div className="grid-2">
                    <div className="field">
                      <label htmlFor={`${baseId}-set2a`}>2 件套 A</label>
                      <select
                        id={`${baseId}-set2a`}
                        className="select"
                        value={setFilter.set2AKey ?? ''}
                        onChange={(e) =>
                          setSetFilter((p) => ({ ...p, set2AKey: e.target.value || undefined }))
                        }
                      >
                        <option value="">任意套装</option>
                        {orderedSetOptions.map((s) => (
                          <option key={s.key} value={s.key}>
                            {presentSetKeys.has(s.key) ? '★ ' : ''}
                            {getSetDefinition(s.key).name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="field">
                      <label htmlFor={`${baseId}-set2b`}>2 件套 B</label>
                      <select
                        id={`${baseId}-set2b`}
                        className="select"
                        value={setFilter.set2BKey ?? ''}
                        onChange={(e) =>
                          setSetFilter((p) => ({ ...p, set2BKey: e.target.value || undefined }))
                        }
                      >
                        <option value="">任意套装</option>
                        {orderedSetOptions
                          .filter((s) => s.key !== setFilter.set2AKey)
                          .map((s) => (
                            <option key={s.key} value={s.key}>
                              {presentSetKeys.has(s.key) ? '★ ' : ''}
                              {getSetDefinition(s.key).name}
                            </option>
                          ))}
                      </select>
                    </div>
                  </div>
                )}
              </fieldset>

              <details className="details-box">
                <summary>主词条与最低强化等级过滤</summary>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                  <div className="field">
                    <label htmlFor={`${baseId}-minlv`}>最低圣遗物等级：+{minLevel}</label>
                    <input
                      id={`${baseId}-minlv`}
                      type="range"
                      min={0}
                      max={20}
                      step={4}
                      value={minLevel}
                      onChange={(e) => setMinLevel(Number(e.target.value))}
                    />
                  </div>

                  {(['sands', 'goblet', 'circlet'] as const).map((slot) => (
                    <div key={slot} className="field">
                      <label>
                        {slot === 'sands' ? '时之沙' : slot === 'goblet' ? '空之杯' : '理之冠'}
                        主词条（未勾选则全选）
                      </label>
                      <div className="chip-row">
                        {(slot === 'goblet' ? relevantGobletMains : SLOT_MAIN_STATS[slot]).map(
                          (mk) => (
                            <button
                              key={mk}
                              type="button"
                              className="chip"
                              aria-pressed={mainStatFilters[slot].includes(mk)}
                              onClick={() => toggleMainStatFilter(slot, mk)}
                            >
                              {STAT_META[mk].shortLabel}
                            </button>
                          ),
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </details>

              <details className="details-box">
                <summary>队伍共鸣、外部 Buff 与怪物抗性</summary>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
                  <label className="inline-check">
                    <input
                      type="checkbox"
                      checked={combat.hydroResonance}
                      onChange={(e) =>
                        setCombat((p) => ({ ...p, hydroResonance: e.target.checked }))
                      }
                    />
                    <span>双水共鸣（生命上限 +25%）</span>
                  </label>
                  <label className="inline-check">
                    <input
                      type="checkbox"
                      checked={combat.pyroResonance}
                      onChange={(e) =>
                        setCombat((p) => ({ ...p, pyroResonance: e.target.checked }))
                      }
                    />
                    <span>双火共鸣（攻击力 +25%）</span>
                  </label>
                  <label className="inline-check">
                    <input
                      type="checkbox"
                      checked={combat.geoResonance}
                      onChange={(e) =>
                        setCombat((p) => ({ ...p, geoResonance: e.target.checked }))
                      }
                    />
                    <span>双岩共鸣（护盾强效 +15%、伤害 +15%、减岩抗 20%）</span>
                  </label>
                  <label className="inline-check">
                    <input
                      type="checkbox"
                      checked={combat.zhongliResShred}
                      onChange={(e) =>
                        setCombat((p) => ({ ...p, zhongliResShred: e.target.checked }))
                      }
                    />
                    <span>全元素减抗 20%（如钟离护盾）</span>
                  </label>

                  <div className="grid-2" style={{ marginBlockStart: '0.25rem' }}>
                    <div className="field">
                      <label htmlFor={`${baseId}-tatk`}>外部固定攻击 (如班尼特)</label>
                      <input
                        id={`${baseId}-tatk`}
                        type="number"
                        step={50}
                        className="input"
                        value={combat.teamFlatATK}
                        onChange={(e) =>
                          setCombat((p) => ({ ...p, teamFlatATK: Number(e.target.value) || 0 }))
                        }
                      />
                    </div>
                    <div className="field">
                      <label htmlFor={`${baseId}-tem`}>外部精通 Buff</label>
                      <input
                        id={`${baseId}-tem`}
                        type="number"
                        step={10}
                        className="input"
                        value={combat.teamEM}
                        onChange={(e) =>
                          setCombat((p) => ({ ...p, teamEM: Number(e.target.value) || 0 }))
                        }
                      />
                    </div>
                    <div className="field">
                      <label htmlFor={`${baseId}-tdmg`}>外部增伤% (如芙宁娜/万叶)</label>
                      <input
                        id={`${baseId}-tdmg`}
                        type="number"
                        step={5}
                        className="input"
                        value={combat.teamDmgBonus}
                        onChange={(e) =>
                          setCombat((p) => ({ ...p, teamDmgBonus: Number(e.target.value) || 0 }))
                        }
                      />
                    </div>
                    <div className="field">
                      <label htmlFor={`${baseId}-eres`}>怪物基础抗性 (%)</label>
                      <input
                        id={`${baseId}-eres`}
                        type="number"
                        step={5}
                        className="input"
                        value={combat.enemyBaseRes}
                        onChange={(e) =>
                          setCombat((p) => ({ ...p, enemyBaseRes: Number(e.target.value) || 0 }))
                        }
                      />
                    </div>
                  </div>
                </div>
              </details>
            </section>

            {/* 5. Algorithm Controls & Run Button */}
            <section className="card run-cta-card">
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.8rem', alignItems: 'center' }}>
                <span className="card-title" style={{ fontSize: '0.84rem' }}>
                  <Cpu size={15} /> 算法加速：
                </span>
                <label className="inline-check">
                  <input
                    type="checkbox"
                    checked={useParetoPruning}
                    onChange={(e) => setUseParetoPruning(e.target.checked)}
                  />
                  <span>帕累托无损剪枝</span>
                </label>
                <label className="inline-check">
                  <input
                    type="checkbox"
                    checked={useBranchAndBound}
                    onChange={(e) => setUseBranchAndBound(e.target.checked)}
                  />
                  <span>分支定界剪枝</span>
                </label>
              </div>

              {isRunning && progress && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                  <div
                    className="progress-track"
                    role="progressbar"
                    aria-valuenow={progress.percent}
                    aria-valuemin={0}
                    aria-valuemax={100}
                  >
                    <div className="progress-fill" style={{ inlineSize: `${progress.percent}%` }} />
                  </div>
                  <span className="field-hint">
                    计算中 {progress.percent}% · 已评估 {progress.evaluated.toLocaleString('zh-CN')} 组...
                  </span>
                </div>
              )}

              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <button
                  type="submit"
                  className="btn btn-primary run-btn-large"
                  disabled={isRunning || artifacts.length === 0}
                >
                  <Play size={16} />
                  {isRunning
                    ? 'Web Worker 寻优计算中...'
                    : artifacts.length === 0
                      ? '请先导入 UID 展柜圣遗物'
                      : `开始寻优 · 计算${activeCharacter.name}最优配装`}
                </button>
                {isRunning && (
                  <button
                    type="button"
                    className="btn btn-danger"
                    onClick={handleCancelRun}
                    aria-label="中止计算"
                  >
                    <Square size={15} />
                  </button>
                )}
              </div>
            </section>
          </form>

          {/* Right Column: Live Results Stage */}
          <ResultsStage
            character={activeCharacter}
            combat={combat}
            objectiveId={objectiveId}
            showcaseRoster={showcase?.characters ?? []}
            result={result}
            selectedRank={selectedRank}
            onSelectRank={setSelectedRank}
            constraints={constraints}
            baselineEval={baselineEval}
            isRunning={isRunning}
            artifactCount={artifacts.length}
            onOpenImport={() => setImportDialogOpen(true)}
          />
        </main>
      )}

      {/* Native <dialog> Modals */}
      <ImportDialog
        open={importDialogOpen}
        initialUid={quickUid}
        onClose={() => setImportDialogOpen(false)}
        currentArtifacts={artifacts}
        onImportShowcase={handleImportShowcase}
        onImportGood={handleImportGood}
      />

      <AddArtifactDialog
        open={addDialogOpen}
        onClose={() => setAddDialogOpen(false)}
        onAdd={handleAddArtifact}
      />
    </div>
  );
}
export default App;
