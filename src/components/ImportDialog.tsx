import { useEffect, useId, useRef, useState } from 'react';
import { Download, FileJson, Globe, Upload, X } from 'lucide-react';
import { ELEMENT_LABELS, type Artifact, type ShowcaseProfile } from '../engine/types';
import { fetchEnkaByUid, type EnkaImportResult } from '../importers/enka';
import { exportToGoodJson, parseGoodJson } from '../importers/good';

interface ImportDialogProps {
  open: boolean;
  initialUid: string;
  onClose: () => void;
  currentArtifacts: readonly Artifact[];
  onImportShowcase: (
    profile: ShowcaseProfile,
    artifacts: Artifact[],
    mode: 'replace' | 'merge',
  ) => void;
  onImportGood: (artifacts: Artifact[], mode: 'replace' | 'merge') => void;
}

export function ImportDialog({
  open,
  initialUid,
  onClose,
  currentArtifacts,
  onImportShowcase,
  onImportGood,
}: ImportDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const uidInputId = useId();
  const goodTextareaId = useId();
  const fileInputId = useId();

  const [tab, setTab] = useState<'enka' | 'good'>('enka');
  const [uid, setUid] = useState(initialUid);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [enkaResult, setEnkaResult] = useState<EnkaImportResult | null>(null);

  const [goodText, setGoodText] = useState('');
  const [importMode, setImportMode] = useState<'replace' | 'merge'>('replace');

  useEffect(() => {
    if (initialUid) setUid(initialUid);
  }, [initialUid]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleClose = () => {
      dialog.returnValue = '';
      onClose();
    };
    dialog.addEventListener('close', handleClose);

    if (!('closedBy' in HTMLDialogElement.prototype)) {
      const outside = (e: PointerEvent) => {
        const r = dialog.getBoundingClientRect();
        return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
      };
      let pressedOutside = false;
      const onPointerDown = (e: PointerEvent) => {
        pressedOutside = outside(e);
      };
      const onPointerUp = (e: PointerEvent) => {
        if (pressedOutside && outside(e)) dialog.close();
      };
      dialog.addEventListener('pointerdown', onPointerDown);
      dialog.addEventListener('pointerup', onPointerUp);
      return () => {
        dialog.removeEventListener('close', handleClose);
        dialog.removeEventListener('pointerdown', onPointerDown);
        dialog.removeEventListener('pointerup', onPointerUp);
      };
    }

    return () => {
      dialog.removeEventListener('close', handleClose);
    };
  }, [onClose]);

  const handleEnkaSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setEnkaResult(null);
    setLoading(true);
    try {
      const res = await fetchEnkaByUid(uid);
      setEnkaResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : '导入失败，请稍后重试。');
    } finally {
      setLoading(false);
    }
  };

  const handleApplyEnka = () => {
    if (!enkaResult || enkaResult.profile.characters.length === 0) return;
    onImportShowcase(enkaResult.profile, enkaResult.artifacts, importMode);
    dialogRef.current?.close();
  };

  const handleGoodImport = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    try {
      const { artifacts } = parseGoodJson(goodText);
      if (artifacts.length === 0) {
        setError('解析完成，但没有可用的圣遗物条目。');
        return;
      }
      onImportGood(artifacts, importMode);
      dialogRef.current?.close();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'GOOD JSON 导入失败。');
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const content = await file.text();
    setGoodText(content);
    setError(null);
  };

  const handleDownloadGood = () => {
    const json = exportToGoodJson(currentArtifacts);
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `genshin-artifacts-good-${currentArtifacts.length}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <dialog
      ref={dialogRef}
      className="app-dialog"
      aria-labelledby={titleId}
      {...({ closedby: 'any' } as Record<string, string>)}
    >
      <div className="dialog-header">
        <h1 id={titleId}>
          <Globe size={18} /> 导入角色展柜与圣遗物（UID / GOOD）
        </h1>
        <form method="dialog">
          <button type="submit" className="btn btn-icon" aria-label="关闭窗口">
            <X size={16} />
          </button>
        </form>
      </div>

      <div className="dialog-body">
        <div className="nav-tabs" role="group" aria-label="导入方式">
          <button
            type="button"
            className="nav-tab"
            aria-pressed={tab === 'enka'}
            onClick={() => {
              setTab('enka');
              setError(null);
            }}
          >
            <Globe size={15} /> UID 角色展柜导入
          </button>
          <button
            type="button"
            className="nav-tab"
            aria-pressed={tab === 'good'}
            onClick={() => {
              setTab('good');
              setError(null);
            }}
          >
            <FileJson size={15} /> GOOD JSON 背包导入/导出
          </button>
        </div>

        <fieldset className="fieldset">
          <legend>圣遗物池写入方式</legend>
          <div style={{ display: 'flex', gap: '1.2rem', flexWrap: 'wrap' }}>
            <label className="inline-check">
              <input
                type="radio"
                name="import_mode"
                value="replace"
                checked={importMode === 'replace'}
                onChange={() => setImportMode('replace')}
              />
              替换为本次导入的圣遗物（推荐）
            </label>
            <label className="inline-check">
              <input
                type="radio"
                name="import_mode"
                value="merge"
                checked={importMode === 'merge'}
                onChange={() => setImportMode('merge')}
              />
              合并到现有圣遗物池
            </label>
          </div>
        </fieldset>

        {tab === 'enka' ? (
          <form
            onSubmit={handleEnkaSubmit}
            style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}
          >
            <div className="field">
              <label htmlFor={uidInputId}>原神游戏 UID（9~10 位数字）</label>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <input
                  id={uidInputId}
                  name="uid"
                  type="text"
                  inputMode="numeric"
                  pattern="\d{9,10}"
                  autoCorrect="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  enterKeyHint="search"
                  autoFocus
                  required
                  placeholder="请输入 9~10 位原神 UID"
                  className="input"
                  value={uid}
                  onChange={(e) => {
                    setUid(e.target.value.replace(/\s+/g, ''));
                    setError(null);
                  }}
                />
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={loading}
                  style={{ flexShrink: 0 }}
                >
                  {loading ? '拉取中...' : '获取展柜'}
                </button>
              </div>
              <span className="field-hint">
                请在游戏内「个人资料 → 角色展柜」开启「显示角色详情」。拉取后将完整解析角色、命座、武器、天赋与圣遗物。
              </span>
            </div>

            {error && (
              <div className="alert alert-error" role="alert">
                {error}
              </div>
            )}

            {enkaResult && (
              <div className="card" style={{ padding: '0.85rem' }}>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: '0.5rem',
                  }}
                >
                  <div>
                    <strong>{enkaResult.profile.nickname}</strong>{' '}
                    <span className="field-hint">
                      UID {enkaResult.profile.uid} · 冒险等阶 AR{enkaResult.profile.adventureRank}
                    </span>
                  </div>
                  <span className="set-badge">
                    {enkaResult.profile.characters.length} 位角色 · {enkaResult.artifacts.length} 件圣遗物
                  </span>
                </div>

                {enkaResult.warning ? (
                  <div className="alert alert-error">{enkaResult.warning}</div>
                ) : (
                  <>
                    <div className="showcase-preview-list">
                      {enkaResult.profile.characters.map((c) => (
                        <div key={c.id} className="showcase-preview-row">
                          <div className="showcase-preview-main">
                            <span className={`element-dot ${c.element}`} aria-hidden="true" />
                            <strong>{c.name}</strong>
                            <span className="field-hint">
                              {ELEMENT_LABELS[c.element]} · Lv.{c.level} · {c.constellation}命
                            </span>
                          </div>
                          <div className="field-hint">
                            武器：{c.weapon.name} (Lv.{c.weapon.level} 精{c.weapon.refinement}) ·
                            天赋 {c.talents.normal}/{c.talents.skill}/{c.talents.burst} · 圣遗物{' '}
                            {c.equippedArtifacts.length} 件
                          </div>
                        </div>
                      ))}
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
                      <button
                        type="button"
                        className="btn btn-primary"
                        onClick={handleApplyEnka}
                        disabled={enkaResult.profile.characters.length === 0}
                      >
                        导入展柜角色与 {enkaResult.artifacts.length} 件圣遗物
                      </button>
                    </div>
                  </>
                )}
              </div>
            )}
          </form>
        ) : (
          <form
            onSubmit={handleGoodImport}
            style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}
          >
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: '0.5rem',
                justifyContent: 'space-between',
              }}
            >
              <label className="btn" htmlFor={fileInputId} style={{ cursor: 'pointer' }}>
                <Upload size={15} /> 选择本地 GOOD .json 文件
                <input
                  id={fileInputId}
                  type="file"
                  accept=".json,application/json"
                  className="visually-hidden"
                  onChange={handleFileUpload}
                />
              </label>
              <button
                type="button"
                className="btn"
                onClick={handleDownloadGood}
                disabled={currentArtifacts.length === 0}
              >
                <Download size={15} /> 导出当前 {currentArtifacts.length} 件为 GOOD JSON
              </button>
            </div>

            <div className="field">
              <label htmlFor={goodTextareaId}>
                或直接粘贴 GOOD JSON（支持 Yas / Artiscan / Genshin Optimizer 导出）
              </label>
              <textarea
                id={goodTextareaId}
                name="goodJson"
                className="textarea"
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                placeholder='{"format":"GOOD","version":2,"artifacts":[...]}'
                value={goodText}
                onChange={(e) => {
                  setGoodText(e.target.value);
                  setError(null);
                }}
              />
            </div>

            {error && (
              <div className="alert alert-error" role="alert">
                {error}
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button type="submit" className="btn btn-primary" disabled={!goodText.trim()}>
                解析并导入 GOOD 数据
              </button>
            </div>
          </form>
        )}
      </div>

      <div className="dialog-footer">
        <form method="dialog">
          <button type="submit" className="btn">
            关闭
          </button>
        </form>
      </div>
    </dialog>
  );
}
