import { describe, expect, it } from 'vitest';
import {
  createCombatConfigForCharacter,
  createDefaultConstraintsForCharacter,
  FALLBACK_TEMPLATE_CHARACTERS,
  getDefaultObjectiveForCharacter,
} from '../../data/characters';
import { checkSet4Eligibility } from '../../data/setEligibility';
import { computeTeamSynergy, createTeammateSlot } from '../../data/teammates';
import { findWeaponInCatalog, getWeaponStatsAtLevel } from '../../data/weaponCatalog';
import { parseEnkaPayload } from '../../importers/enka';
import { exportToGoodJson, parseGoodJson } from '../../importers/good';
import { evaluateBuild } from '../calculator';
import { runOptimization } from '../optimizer';
import { computeStatGainAnalysis } from '../statGain';
import {
  STAT_META,
  type Artifact,
  type OptimizationRequest,
  type SlotKey,
  type StatKey,
} from '../types';

function makeTestPool(perSlot = 7, seed = 42): Artifact[] {
  let state = seed >>> 0;
  const rand = () => {
    state = (1664525 * state + 1013904223) >>> 0;
    return state / 0x100000000;
  };
  const pick = <T,>(arr: readonly T[]): T => arr[Math.floor(rand() * arr.length)];
  const sets = [
    'CrimsonWitchOfFlames',
    'MarechausseeHunter',
    'GoldenTroupe',
    'TenacityOfTheMillelith',
    'VourukashasGlow',
    'EmblemOfSeveredFate',
    'ObsidianCodex',
  ];
  const mains: Record<SlotKey, StatKey[]> = {
    flower: ['hp'],
    plume: ['atk'],
    sands: ['hp_', 'atk_', 'em', 'er_'],
    goblet: ['pyro_dmg_', 'hydro_dmg_', 'geo_dmg_', 'hp_', 'atk_'],
    circlet: ['cr_', 'cd_', 'hp_'],
  };
  const subs: StatKey[] = ['hp', 'hp_', 'atk', 'atk_', 'def_', 'em', 'er_', 'cr_', 'cd_'];
  const slots: SlotKey[] = ['flower', 'plume', 'sands', 'goblet', 'circlet'];
  const out: Artifact[] = [];
  let seq = 1;

  for (const slotKey of slots) {
    for (let i = 0; i < perSlot; i++) {
      const mainStatKey = pick(mains[slotKey]);
      const chosen = subs.filter((k) => k !== mainStatKey).slice(0, 4);
      out.push({
        id: `test_${seq++}`,
        setKey: pick(sets),
        slotKey,
        level: 20,
        rarity: 5,
        mainStatKey,
        mainStatValue: STAT_META[mainStatKey].lv20Main ?? 46.6,
        substats: chosen.map((key) => ({
          key,
          value: Number((rand() * (STAT_META[key].isPercent ? 20 : 60) + 5).toFixed(1)),
        })),
        source: 'enka',
      });
    }
  }
  return out;
}

describe('Genshin Showcase Artifact Optimizer Engine', () => {
  it('parses Enka showcase payload into localized Chinese character, weapon, talents, and sets without raw IDs', () => {
    const parsed = parseEnkaPayload('202496742', {
      playerInfo: { nickname: '旅行者测试', level: 60, signature: 'hello' },
      avatarInfoList: [
        {
          avatarId: 10000087, // 那维莱特
          propMap: { '4001': { val: '90' } },
          talentIdList: [871], // 1命
          skillLevelMap: { '10871': 10, '10872': 8, '10875': 9 },
          proudSkillExtraLevelMap: { '8732': 3 },
          fightPropMap: {
            '1': 14695,
            '4': 750, // 208 char + 542 weapon
            '7': 576,
            '20': 0.55,
            '22': 2.5,
            '23': 1.15,
            '28': 40,
            '42': 0.466,
            '2000': 38000,
          },
          equipList: [
            {
              itemId: 14514,
              weapon: { level: 90, affixMap: { '114514': 0 } },
              flat: {
                itemType: 'ITEM_WEAPON',
                rankLevel: 5,
                nameTextMapHash: '2953430115',
                weaponStats: [
                  { appendPropId: 'FIGHT_PROP_BASE_ATTACK', statValue: 542 },
                  { appendPropId: 'FIGHT_PROP_CRITICAL_HURT', statValue: 88.2 },
                ],
              },
            },
            {
              itemId: 31444,
              reliquary: { level: 21 },
              flat: {
                itemType: 'ITEM_RELIQUARY',
                equipType: 'EQUIP_BRACER',
                rankLevel: 5,
                icon: 'UI_RelicIcon_15031_4',
                setNameTextMapHash: '1249831867',
                reliquaryMainstat: { mainPropId: 'FIGHT_PROP_HP', statValue: 4780 },
                reliquarySubstats: [
                  { appendPropId: 'FIGHT_PROP_CRITICAL', statValue: 10.5 },
                  { appendPropId: 'FIGHT_PROP_CRITICAL_HURT', statValue: 21.0 },
                ],
              },
            },
          ],
        },
      ],
    });

    expect(parsed.profile.nickname).toBe('旅行者测试');
    expect(parsed.profile.characters).toHaveLength(1);
    const neuv = parsed.profile.characters[0];
    expect(neuv.name).toBe('那维莱特');
    expect(neuv.element).toBe('hydro');
    expect(neuv.constellation).toBe(1);
    expect(neuv.baseATK).toBe(208);
    expect(neuv.weapon.baseATK).toBe(542);
    expect(neuv.weapon.substat).toEqual({ key: 'cd_', value: 88.2 });
    expect(neuv.talents.normal).toBe(10);
    expect(neuv.talents.skill).toBe(11); // 8 base + 3 from proudSkillExtraLevelMap
    expect(neuv.talents.skillExtra).toBe(3);
    expect(neuv.talents.burst).toBe(9);
    expect(parsed.artifacts[0].setKey).toBe('MarechausseeHunter');
    expect(parsed.artifacts[0].setName).toBe('逐影猎人');
    expect(parsed.artifacts[0].location).toBe('那维莱特');
  });

  it('guarantees exact #1 equivalence between Brute-Force and Pareto + Branch-and-Bound for Hu Tao Vaporize', () => {
    const hutao = FALLBACK_TEMPLATE_CHARACTERS[0];
    const artifacts = makeTestPool(7, 101);
    const baseReq: OptimizationRequest = {
      character: hutao,
      objectiveId: 'hutao_ca_vape',
      combat: createCombatConfigForCharacter(hutao),
      constraints: [
        { id: 'c1', stat: 'cr_', op: '>=', value: 40, enabled: true },
        { id: 'c2', stat: 'em', op: '>=', value: 40, enabled: true },
      ],
      setFilter: { mode: 'any' },
      mainStatFilters: { sands: [], goblet: [], circlet: [] },
      minLevel: 0,
      useParetoPruning: false,
      useBranchAndBound: false,
      topK: 5,
      artifacts,
    };

    const brute = runOptimization(baseReq);
    const pruned = runOptimization({
      ...baseReq,
      useParetoPruning: true,
      useBranchAndBound: true,
    });

    expect(brute.topBuilds.length).toBeGreaterThan(0);
    expect(pruned.topBuilds[0].evaluation.score).toBeCloseTo(
      brute.topBuilds[0].evaluation.score,
      4,
    );
  });

  it('guarantees exact #1 equivalence for universal Hydro HP DPS with >= and <= constraints', () => {
    const neuvProfile = {
      id: 'test_neuv',
      name: '那维莱特',
      element: 'hydro' as const,
      weaponType: 'catalyst' as const,
      rarity: 5 as const,
      level: 90,
      constellation: 1,
      baseHP: 14695,
      baseATK: 208,
      baseDEF: 576,
      ascensionStat: { key: 'cd_' as const, value: 38.4 },
      talents: { normal: 10, skill: 8, burst: 9 },
      weapon: {
        name: '万世流涌大典',
        rarity: 5,
        level: 90,
        refinement: 1 as const,
        baseATK: 542,
        substat: { key: 'cd_' as const, value: 88.2 },
      },
      equippedArtifacts: [],
      fromShowcase: true,
    };

    const artifacts = makeTestPool(7, 202);
    const baseReq: OptimizationRequest = {
      character: neuvProfile,
      objectiveId: 'universal_hp_dps',
      combat: createCombatConfigForCharacter(neuvProfile),
      constraints: [
        { id: 'c1', stat: 'er_', op: '>=', value: 110, enabled: true },
        { id: 'c2', stat: 'cr_', op: '<=', value: 95, enabled: true },
      ],
      setFilter: { mode: 'any' },
      mainStatFilters: { sands: [], goblet: [], circlet: [] },
      minLevel: 0,
      useParetoPruning: false,
      useBranchAndBound: false,
      topK: 5,
      artifacts,
    };

    const brute = runOptimization(baseReq);
    const pruned = runOptimization({
      ...baseReq,
      useParetoPruning: true,
      useBranchAndBound: true,
    });

    expect(brute.topBuilds.length).toBeGreaterThan(0);
    expect(pruned.topBuilds[0].evaluation.score).toBeCloseTo(
      brute.topBuilds[0].evaluation.score,
      4,
    );
    expect(pruned.topBuilds[0].evaluation.stats.er_).toBeGreaterThanOrEqual(110);
    expect(pruned.topBuilds[0].evaluation.stats.cr_).toBeLessThanOrEqual(95);
  });

  it('evaluates Zhongli shield & round-trips GOOD JSON cleanly', () => {
    const zhongli = FALLBACK_TEMPLATE_CHARACTERS[1];
    const pool = makeTestPool(2, 99);
    const five = ['flower', 'plume', 'sands', 'goblet', 'circlet'].map(
      (sk) => pool.find((a) => a.slotKey === sk)!,
    );
    const ev = evaluateBuild(zhongli, 'zhongli_shield', createCombatConfigForCharacter(zhongli), five);
    expect(ev.shieldAbsorption).toBeGreaterThan(15000);

    const exported = exportToGoodJson(five);
    const { artifacts, skipped } = parseGoodJson(exported);
    expect(skipped).toBe(0);
    expect(artifacts).toHaveLength(5);
  });

  it('enforces Zibai 60% panel Crit cap (C6 Illuga +10% + Sky Unveiling 4pc +30%) and blocks Aubade 4pc for on-field Zibai', () => {
    const zibai = {
      id: 'test_zibai',
      name: '兹白',
      element: 'geo' as const,
      weaponType: 'sword' as const,
      rarity: 5 as const,
      level: 90,
      constellation: 2,
      baseHP: 12000,
      baseATK: 230,
      baseDEF: 920,
      ascensionStat: { key: 'cd_' as const, value: 38.4 },
      talents: { normal: 1, skill: 10, burst: 10 },
      weapon: {
        name: '息燧之笛',
        rarity: 4,
        level: 90,
        refinement: 5 as const,
        baseATK: 454,
        substat: { key: 'def_' as const, value: 69 },
      },
      equippedArtifacts: [],
      fromShowcase: true,
    };

    const combat = createCombatConfigForCharacter(zibai);
    expect(combat.teammates.map((t) => t.id)).toEqual(['哥伦比娅', '莉奈娅', '叶洛亚']);
    const synergy = computeTeamSynergy(zibai, combat.teammates);
    expect(synergy.moonsignLevel).toBe(4);
    expect(synergy.cr_).toBe(10); // C6 Illuga +10% Geo CR

    // Zibai MUST NOT trigger Aubade 4pc (晨星套), MUST trigger Sky Unveiling 4pc (穹境套 +30% CR)
    expect(checkSet4Eligibility('AubadeOfMorningstarAndMoon', zibai, synergy).eligible).toBe(false);
    const skyElig = checkSet4Eligibility('NightOfTheSkysUnveiling', zibai, synergy);
    expect(skyElig.eligible).toBe(true);
    expect(skyElig.overrideCr_).toBe(30);

    // Equip 4pc NightOfTheSkysUnveiling + 1 off-piece with 55% artifact CR -> Panel CR = 60%, Combat CR = 100%, Max Useful Panel CR = 60%
    const skyArts: Artifact[] = (['flower', 'plume', 'sands', 'goblet', 'circlet'] as SlotKey[]).map(
      (slotKey, idx) => ({
        id: `sky_${idx}`,
        setKey: idx < 4 ? 'NightOfTheSkysUnveiling' : 'Other',
        slotKey,
        level: 20,
        rarity: 5,
        mainStatKey: slotKey === 'flower' ? 'hp' : slotKey === 'plume' ? 'atk' : 'def_',
        mainStatValue: slotKey === 'flower' ? 4780 : slotKey === 'plume' ? 311 : 58.3,
        substats: idx === 0 ? [{ key: 'cr_', value: 55 }] : [],
        source: 'enka',
      }),
    );

    const ev = evaluateBuild(zibai, 'universal_def_dps', combat, skyArts);
    expect(ev.stats.panelCr_).toBeCloseTo(60, 1);
    expect(ev.stats.combatBonusCr_).toBeCloseTo(40, 1);
    expect(ev.stats.maxUsefulPanelCr_).toBeCloseTo(60, 1);
    expect(ev.stats.cr_).toBeCloseTo(100, 1);

    // Compare against 4pc Aubade (same stats): Zibai must score strictly higher with 穹境4 than 晨星4!
    const aubadeArts = skyArts.map((a, idx) => ({
      ...a,
      setKey: idx < 4 ? 'AubadeOfMorningstarAndMoon' : 'Other',
    }));
    const evAubade = evaluateBuild(zibai, 'universal_def_dps', combat, aubadeArts);
    expect(ev.score).toBeGreaterThan(evAubade.score);
  });

  it('uses real character skill objectives (Zibai skill_e), scales with talentE & C2, and keeps exact Pareto+BnB equivalence', () => {
    const zibai = {
      id: 'test_zibai_skill',
      name: '兹白',
      element: 'geo' as const,
      weaponType: 'sword' as const,
      rarity: 5 as const,
      level: 90,
      constellation: 2,
      baseHP: 12919,
      baseATK: 225,
      baseDEF: 957,
      ascensionStat: { key: 'cd_' as const, value: 38.4 },
      talents: { normal: 1, skill: 10, burst: 10 },
      weapon: {
        name: '息燧之笛',
        rarity: 4,
        level: 90,
        refinement: 5 as const,
        baseATK: 454,
        substat: { key: 'def_' as const, value: 69 },
      },
      equippedArtifacts: [],
      fromShowcase: true,
    };

    expect(getDefaultObjectiveForCharacter(zibai)).toBe('skill_e');
    const defaultConstraints = createDefaultConstraintsForCharacter(zibai);
    expect(defaultConstraints).toHaveLength(1);
    expect(defaultConstraints[0]).toMatchObject({ stat: 'cr_', op: '<=', value: 100, enabled: true });

    const combatC2E10 = createCombatConfigForCharacter(zibai);
    const combatC0E10 = { ...combatC2E10, constellation: 0 };
    const combatC2E6 = { ...combatC2E10, talentE: 6 };

    const pool = makeTestPool(6, 77);
    const five = (['flower', 'plume', 'sands', 'goblet', 'circlet'] as SlotKey[]).map(
      (sk) => pool.find((a) => a.slotKey === sk)!,
    );

    const evC2E10 = evaluateBuild(zibai, 'skill_e', combatC2E10, five);
    const evC0E10 = evaluateBuild(zibai, 'skill_e', combatC0E10, five);
    const evC2E6 = evaluateBuild(zibai, 'skill_e', combatC2E6, five);
    expect(evC2E10.score).toBeGreaterThan(evC0E10.score);
    expect(evC2E10.score).toBeGreaterThan(evC2E6.score);

    // Exact #1 equivalence between Brute-Force and Pareto+BnB with skill_e + default cr_ <= 100 constraint
    const baseReq: OptimizationRequest = {
      character: zibai,
      objectiveId: 'skill_e',
      combat: combatC2E10,
      constraints: defaultConstraints,
      setFilter: { mode: 'any' },
      mainStatFilters: { sands: [], goblet: [], circlet: [] },
      minLevel: 0,
      useParetoPruning: false,
      useBranchAndBound: false,
      topK: 5,
      artifacts: pool,
    };
    const brute = runOptimization(baseReq);
    const pruned = runOptimization({ ...baseReq, useParetoPruning: true, useBranchAndBound: true });
    expect(brute.topBuilds.length).toBeGreaterThan(0);
    expect(pruned.topBuilds[0].evaluation.score).toBeCloseTo(brute.topBuilds[0].evaluation.score, 4);
    expect(pruned.topBuilds[0].evaluation.stats.cr_).toBeLessThanOrEqual(100 + 1e-6);
  });

  it('syncs showcase teammates with real stats and supports custom weapon/level/teammate simulation', () => {
    const zibai = {
      id: 'test_zibai_sync',
      name: '兹白',
      element: 'geo' as const,
      weaponType: 'sword' as const,
      rarity: 5 as const,
      level: 90,
      constellation: 2,
      baseHP: 12919,
      baseATK: 225,
      baseDEF: 957,
      ascensionStat: { key: 'cd_' as const, value: 38.4 },
      talents: { normal: 1, skill: 10, burst: 10 },
      weapon: {
        name: '息燧之笛',
        rarity: 4,
        level: 90,
        refinement: 5 as const,
        baseATK: 454,
        substat: { key: 'def_' as const, value: 69 },
      },
      equippedArtifacts: [],
      fromShowcase: true,
    };

    const showcaseLinnea = {
      id: 'test_linnea',
      name: '莉奈娅',
      element: 'geo' as const,
      weaponType: 'bow' as const,
      rarity: 5 as const,
      level: 90,
      constellation: 2,
      baseHP: 10500,
      baseATK: 240,
      baseDEF: 1000,
      talents: { normal: 1, skill: 10, burst: 9 },
      weapon: {
        name: '霜结的誓金枝',
        rarity: 5,
        level: 90,
        refinement: 1 as const,
        baseATK: 542,
        substat: { key: 'cd_' as const, value: 88.2 },
      },
      equippedArtifacts: (['flower', 'plume', 'sands', 'goblet', 'circlet'] as SlotKey[]).map(
        (slotKey, idx): Artifact => ({
          id: `lin_${idx}`,
          setKey: idx < 4 ? 'TenacityOfTheMillelith' : 'Other',
          slotKey,
          level: 20,
          rarity: 5,
          mainStatKey: slotKey === 'flower' ? 'hp' : slotKey === 'plume' ? 'atk' : 'def_',
          mainStatValue: slotKey === 'flower' ? 4780 : slotKey === 'plume' ? 311 : 58.3,
          substats: [{ key: 'def', value: 100 }],
          source: 'enka',
        }),
      ),
      fromShowcase: true,
    };

    // Showcase sync pulls real Linnea constellation (C2), weapon, DEF (~3249 -> +162 EM), and Tenacity 4pc (+20% ATK)
    const syncedSlot = createTeammateSlot('莉奈娅', [zibai, showcaseLinnea]);
    expect(syncedSlot.fromShowcase).toBe(true);
    expect(syncedSlot.constellation).toBe(2);
    expect(syncedSlot.weaponName).toBe('霜结的誓金枝');
    expect(syncedSlot.supportSet).toBe('TenacityOfTheMillelith');
    expect(syncedSlot.keyStatValue).toBeGreaterThan(3000);

    const synReal = computeTeamSynergy(zibai, [syncedSlot], [zibai, showcaseLinnea], 2);
    expect(synReal.cd_).toBe(40); // C2 Linnea +40% Geo CD
    expect(synReal.em).toBeGreaterThan(150); // 5% of real showcase DEF (~3249)
    expect(synReal.atk_).toBe(20); // Synced Tenacity 4pc

    // Simulated override: change Linnea DEF to 4000 and set to none -> EM = 200, ATK% = 0
    const simSlot = { ...syncedSlot, fromShowcase: false, keyStatValue: 4000, supportSet: 'none' as const };
    const synSim = computeTeamSynergy(zibai, [simSlot], [zibai, showcaseLinnea], 2);
    expect(synSim.em).toBe(200);
    expect(synSim.atk_).toBe(0);

    // Weapon catalog scaling check (Lv.90 vs Lv.70)
    const mist = findWeaponInCatalog('雾切之回光');
    expect(mist).toBeDefined();
    const lv90 = getWeaponStatsAtLevel(mist!, 90);
    const lv70 = getWeaponStatsAtLevel(mist!, 70);
    expect(lv90.baseATK).toBe(674);
    expect(lv90.substat).toEqual({ key: 'cd_', value: 44.1 });
    expect(lv70.baseATK).toBeLessThan(lv90.baseATK);
  });

  it('computes accurate stat marginal gain curves (1~7 rolls), detects 100% Crit cap, and diagnoses build', () => {
    const zibai = {
      id: 'test_zibai_gain',
      name: '兹白',
      element: 'geo' as const,
      weaponType: 'sword' as const,
      rarity: 5 as const,
      level: 90,
      constellation: 2,
      baseHP: 12919,
      baseATK: 225,
      baseDEF: 957,
      ascensionStat: { key: 'cd_' as const, value: 38.4 },
      talents: { normal: 1, skill: 10, burst: 10 },
      weapon: {
        name: '息燧之笛',
        rarity: 4,
        level: 90,
        refinement: 5 as const,
        baseATK: 454,
        substat: { key: 'def_' as const, value: 69 },
      },
      equippedArtifacts: [],
      fromShowcase: true,
    };
    const combat = createCombatConfigForCharacter(zibai);

    // 4pc NightOfTheSkysUnveiling (+30% CR) + C6 Illuga (+10% CR) + 55% artifact CR -> exact 100% combat CR!
    const cappedArts: Artifact[] = (['flower', 'plume', 'sands', 'goblet', 'circlet'] as SlotKey[]).map(
      (slotKey, idx) => ({
        id: `cap_${idx}`,
        setKey: idx < 4 ? 'NightOfTheSkysUnveiling' : 'Other',
        slotKey,
        level: 20,
        rarity: 5,
        mainStatKey: slotKey === 'flower' ? 'hp' : slotKey === 'plume' ? 'atk' : 'def_',
        mainStatValue: slotKey === 'flower' ? 4780 : slotKey === 'plume' ? 311 : 58.3,
        substats: idx === 0 ? [{ key: 'cr_', value: 55 }, { key: 'cd_', value: 33 }] : [],
        source: 'enka',
      }),
    );

    const ev = evaluateBuild(zibai, 'skill_e', combat, cappedArts);
    const analysis = computeStatGainAnalysis(zibai, 'skill_e', combat, cappedArts, ev, [], 7);

    expect(analysis.series.length).toBeGreaterThanOrEqual(3);
    const cr = analysis.series.find((s) => s.key === 'cr_')!;
    const cd = analysis.series.find((s) => s.key === 'cd_')!;
    const defPct = analysis.series.find((s) => s.key === 'def_')!;

    // Crit rate is capped at 100% -> +1..7 rolls must give 0% gain and flag isCapped = true
    expect(cr.isCapped).toBe(true);
    expect(cr.oneRollPct).toBeCloseTo(0, 4);
    expect(cr.gainsPct[7]).toBeCloseTo(0, 4);

    // CD and DEF% must give strictly increasing positive gains from +1 to +7 rolls
    expect(cd.oneRollPct).toBeGreaterThan(1);
    expect(cd.gainsPct[7]).toBeGreaterThan(cd.gainsPct[1]);
    expect(defPct.oneRollPct).toBeGreaterThan(0.5);

    // Diagnosis should include top stat tip and 100% crit cap warning
    expect(analysis.insights.some((i) => i.tone === 'warn' && i.title.includes('100%'))).toBe(true);
    expect(analysis.insights.some((i) => i.tone === 'tip')).toBe(true);
    // Effective substat rolls counted from substats (55/3.3 + 33/6.6 ≈ 21.67 rolls)
    expect(analysis.totalEffectiveSubRolls).toBeGreaterThan(20);
  });
});
