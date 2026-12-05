import { useEffect, useId, useRef, useState } from 'react';
import { PlusCircle, X } from 'lucide-react';
import { ARTIFACT_SET_LIST } from '../data/artifactSets';
import {
  SLOT_KEYS,
  SLOT_LABELS,
  SLOT_MAIN_STATS,
  STAT_META,
  SUBSTAT_KEYS,
  type Artifact,
  type SlotKey,
  type StatKey,
  type Substat,
} from '../engine/types';

interface AddArtifactDialogProps {
  open: boolean;
  onClose: () => void;
  onAdd: (artifact: Artifact) => void;
}

export function AddArtifactDialog({ open, onClose, onAdd }: AddArtifactDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const baseId = useId();

  const [slotKey, setSlotKey] = useState<SlotKey>('sands');
  const [setKey, setSetKey] = useState<string>('CrimsonWitchOfFlames');
  const [level, setLevel] = useState<number>(20);
  const [mainStatKey, setMainStatKey] = useState<StatKey>('hp_');
  const [mainStatValue, setMainStatValue] = useState<number>(46.6);
  const [location, setLocation] = useState<string>('');
  const [subs, setSubs] = useState<Array<{ key: StatKey; value: string }>>([
    { key: 'cr_', value: '10.5' },
    { key: 'cd_', value: '21.0' },
    { key: 'em', value: '42' },
    { key: 'er_', value: '5.8' },
  ]);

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

  const handleSlotChange = (nextSlot: SlotKey) => {
    setSlotKey(nextSlot);
    const allowed = SLOT_MAIN_STATS[nextSlot];
    const nextMain = allowed[0];
    setMainStatKey(nextMain);
    setMainStatValue(STAT_META[nextMain].lv20Main ?? 46.6);
  };

  const handleMainStatChange = (nextMain: StatKey) => {
    setMainStatKey(nextMain);
    setMainStatValue(STAT_META[nextMain].lv20Main ?? 46.6);
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const substats: Substat[] = subs
      .map((s) => ({ key: s.key, value: Number(s.value) }))
      .filter((s) => Number.isFinite(s.value) && s.value > 0 && s.key !== mainStatKey);

    const artifact: Artifact = {
      id: `manual_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      setKey,
      slotKey,
      level: Math.max(0, Math.min(20, level)),
      rarity: 5,
      mainStatKey,
      mainStatValue: Number(mainStatValue) || 0,
      substats,
      location: location.trim() || undefined,
      lock: true,
      source: 'manual',
    };
    onAdd(artifact);
    dialogRef.current?.close();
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
          <PlusCircle size={18} /> 手动录入圣遗物
        </h1>
        <form method="dialog">
          <button type="submit" className="btn btn-icon" aria-label="关闭窗口">
            <X size={16} />
          </button>
        </form>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="dialog-body">
          <div className="grid-2">
            <div className="field">
              <label htmlFor={`${baseId}-slot`}>部位</label>
              <select
                id={`${baseId}-slot`}
                name="slot"
                className="select"
                autoFocus
                value={slotKey}
                onChange={(e) => handleSlotChange(e.target.value as SlotKey)}
              >
                {SLOT_KEYS.map((sk) => (
                  <option key={sk} value={sk}>
                    {SLOT_LABELS[sk]}
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label htmlFor={`${baseId}-set`}>套装</label>
              <select
                id={`${baseId}-set`}
                name="set"
                className="select"
                value={setKey}
                onChange={(e) => setSetKey(e.target.value)}
              >
                {ARTIFACT_SET_LIST.map((s) => (
                  <option key={s.key} value={s.key}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid-3">
            <div className="field">
              <label htmlFor={`${baseId}-main`}>主词条</label>
              <select
                id={`${baseId}-main`}
                name="mainStatKey"
                className="select"
                value={mainStatKey}
                onChange={(e) => handleMainStatChange(e.target.value as StatKey)}
              >
                {SLOT_MAIN_STATS[slotKey].map((mk) => (
                  <option key={mk} value={mk}>
                    {STAT_META[mk].label}
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label htmlFor={`${baseId}-mainval`}>
                主词条数值{STAT_META[mainStatKey].isPercent ? ' (%)' : ''}
              </label>
              <input
                id={`${baseId}-mainval`}
                name="mainStatValue"
                type="number"
                step="0.1"
                required
                className="input"
                value={mainStatValue}
                onChange={(e) => setMainStatValue(Number(e.target.value))}
              />
            </div>

            <div className="field">
              <label htmlFor={`${baseId}-level`}>强化等级 (0-20)</label>
              <input
                id={`${baseId}-level`}
                name="level"
                type="number"
                min={0}
                max={20}
                required
                className="input"
                value={level}
                onChange={(e) => setLevel(Number(e.target.value))}
              />
            </div>
          </div>

          <fieldset className="fieldset">
            <legend>副词条（最多 4 条，百分比项直接填数字如 10.5）</legend>
            <div className="grid-2">
              {subs.map((sub, idx) => (
                <div key={idx} style={{ display: 'grid', gridTemplateColumns: '1.2fr 0.9fr', gap: '0.4rem' }}>
                  <select
                    aria-label={`副词条 ${idx + 1} 类型`}
                    className="select"
                    value={sub.key}
                    onChange={(e) => {
                      const next = [...subs];
                      next[idx] = { ...next[idx], key: e.target.value as StatKey };
                      setSubs(next);
                    }}
                  >
                    {SUBSTAT_KEYS.map((sk) => (
                      <option key={sk} value={sk}>
                        {STAT_META[sk].shortLabel}
                        {STAT_META[sk].isPercent ? ' (%)' : ''}
                      </option>
                    ))}
                  </select>
                  <input
                    aria-label={`副词条 ${idx + 1} 数值`}
                    type="number"
                    step="0.1"
                    min={0}
                    className="input"
                    value={sub.value}
                    onChange={(e) => {
                      const next = [...subs];
                      next[idx] = { ...next[idx], value: e.target.value };
                      setSubs(next);
                    }}
                  />
                </div>
              ))}
            </div>
          </fieldset>

          <div className="field">
            <label htmlFor={`${baseId}-owner`}>当前穿戴角色备注（可选）</label>
            <input
              id={`${baseId}-owner`}
              name="location"
              type="text"
              className="input"
              placeholder="例如 背包闲置 / 胡桃 / 钟离"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
            />
          </div>
        </div>

        <div className="dialog-footer">
          <button type="button" className="btn" onClick={() => dialogRef.current?.close()}>
            取消
          </button>
          <button type="submit" className="btn btn-primary">
            加入圣遗物池
          </button>
        </div>
      </form>
    </dialog>
  );
}
