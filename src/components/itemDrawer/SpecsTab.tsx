import React, { useState } from 'react';
import { Link2, Plus, RotateCcw, Unlink, X } from 'lucide-react';
import { NIDBadge } from '../NIDBadge';
import {
  CustomCard,
  FastenerItem,
  MainSpecKey,
  ResolvedVariant,
  newCardId,
  resolveVariant,
} from '../../types';
import { StandardSelector } from './StandardSelector';
import {
  addBaseCard,
  addStandard,
  deleteBaseCard,
  deleteBaseDetailKey,
  patchActiveCard,
  patchBaseCard,
  removeActiveCard,
  removeActiveDetailKey,
  removeStandard,
  renameStandard,
  restoreActiveDetailKey,
  setActiveDetail,
  setActiveMainSpec,
  setBaseDetail,
  setBaseMainSpec,
  shareCard,
  shareDetailKey,
  shareMainKey,
  unshareCard,
  unshareDetailKey,
  unshareMainKey,
} from './specMutations';

interface SpecsTabProps {
  draft: FastenerItem;
  updateDraft: (fn: (prev: FastenerItem) => FastenerItem) => void;
  selectedStandardId: string | null;
  onSelectStandard: (id: string) => void;
  editable: boolean;
  canManageStandards: boolean;
  showThread: boolean;
  onEditCategory: (category: FastenerItem['category']) => void;
  feedback: (msg: string) => void;
}

const ScopeBadge: React.FC<{ shared: boolean; onToggle: () => void; title: string }> = ({
  shared,
  onToggle,
  title,
}) => (
  <button
    type="button"
    onClick={onToggle}
    title={title}
    className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[9.5px] font-mono font-semibold border transition-colors ${
      shared
        ? 'text-blue-700 bg-blue-50 border-blue-200 hover:bg-blue-100'
        : 'text-amber-800 bg-amber-50 border-amber-200 hover:bg-amber-100'
    }`}
  >
    {shared ? <Link2 className="w-2.5 h-2.5" /> : <Unlink className="w-2.5 h-2.5" />}
    <span>{shared ? 'Shared' : 'Per-standard'}</span>
  </button>
);

const MAIN_CARDS: { key: MainSpecKey; label: string; mono: boolean }[] = [
  { key: 'gradeOrClass', label: 'Grade / Strength Class', mono: true },
  { key: 'material', label: 'Metallurgy Material', mono: false },
  { key: 'finish', label: 'Protective Finish / Coating', mono: false },
];

export const SpecsTab: React.FC<SpecsTabProps> = ({
  draft,
  updateDraft,
  selectedStandardId,
  onSelectStandard,
  editable,
  canManageStandards,
  showThread,
  onEditCategory,
  feedback,
}) => {
  const variants = (draft.standardVariants ?? []).map((v) => ({ id: v.id, name: v.name }));
  const active: ResolvedVariant = resolveVariant(draft, selectedStandardId);

  const [newKey, setNewKey] = useState('');
  const [newValue, setNewValue] = useState('');
  const [newCardLabel, setNewCardLabel] = useState('');
  const [newCardValue, setNewCardValue] = useState('');
  const [stdNameDraft, setStdNameDraft] = useState<string | null>(null);

  const commit = (fn: (prev: FastenerItem) => FastenerItem, notice?: string) => {
    updateDraft(fn);
    if (notice) feedback(notice);
  };

  const toggleMainScope = (key: MainSpecKey) => {
    if (active.overriddenMainKeys.includes(key)) {
      commit((p) => shareMainKey(p, key, active.id), 'Field is now shared across all standards.');
    } else {
      commit((p) => unshareMainKey(p, active.id, key), `Field is now specific to ${active.name}.`);
    }
  };

  const toggleDetailScope = (key: string) => {
    if (active.overriddenDetailKeys.includes(key)) {
      commit((p) => shareDetailKey(p, key, active.id), 'Field is now shared across all standards.');
    } else {
      commit((p) => unshareDetailKey(p, active.id, key), `Field is now specific to ${active.name}.`);
    }
  };

  const toggleCardScope = (card: CustomCard) => {
    if (active.overriddenCardIds.includes(card.id)) {
      commit((p) => shareCard(p, card.id, active.id), 'Card is now shared across all standards.');
    } else {
      commit((p) => unshareCard(p, active.id, card), `Card is now specific to ${active.name}.`);
    }
  };

  const handleAddDetail = (shared: boolean) => {
    const k = newKey.trim();
    const v = newValue.trim();
    if (!k || !v) return;
    if (shared) {
      commit((p) => setBaseDetail(p, k, v), `Added shared field "${k}".`);
    } else {
      commit((p) => setActiveDetail(p, active.id, k, v), `Added "${k}" to ${active.name} only.`);
    }
    setNewKey('');
    setNewValue('');
  };

  const handleAddCard = (shared: boolean) => {
    const label = newCardLabel.trim();
    const value = newCardValue.trim();
    if (!label || !value) return;
    if (shared) {
      commit((p) => addBaseCard(p, label, value), `Added shared card "${label}".`);
    } else {
      const id = newCardId();
      commit((p) => patchActiveCard(p, active.id, id, { label, value }), `Added card "${label}" to ${active.name} only.`);
    }
    setNewCardLabel('');
    setNewCardValue('');
  };

  const handleRenameStandard = (value: string) => {
    const res = renameStandard(draft, active.id, value);
    if (res.error) {
      feedback(res.error);
      setStdNameDraft(null);
      return;
    }
    commit(() => res.item, `Standard renamed to "${value.trim()}".`);
    setStdNameDraft(null);
  };

  const removedKeys = editable
    ? active.overriddenDetailKeys.filter(
        (k) => (draft.standardVariants ?? []).find((v) => v.id === active.id)?.overrides.detailedSpecs?.[k] === null
      )
    : [];
  const visibleEntries = Object.entries(active.detailedSpecs);

  return (
    <div className="space-y-4 flex-1">
      <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex justify-center">
        <NIDBadge nid={draft.id} variant="full" />
      </div>

      <StandardSelector
        variants={variants}
        selectedId={active.id}
        onSelect={onSelectStandard}
        editable={canManageStandards}
        onAdd={(name, dupFrom) => {
          const res = addStandard(draft, name, dupFrom);
          if (res.error) return { error: res.error };
          commit(() => res.item, `Added standard "${name.trim()}" with independent field set.`);
          return { newId: res.newId ?? undefined };
        }}
        onRemove={(id) => {
          const res = removeStandard(draft, id);
          if (res.error) return res.error;
          const fallback = (res.item.standardVariants ?? [])[0]?.id ?? active.id;
          onSelectStandard(fallback);
          commit(() => res.item, 'Removed standard.');
          return undefined;
        }}
      />

      {/* Core parameter cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
        <div className="p-3 bg-white rounded-xl border border-slate-200">
          <span className="text-[10.5px] uppercase font-mono text-slate-400 block mb-1">
            Regulatory Standard
          </span>
          {editable ? (
            <input
              key={active.id}
              type="text"
              defaultValue={stdNameDraft ?? active.mainSpecs.standard}
              onChange={(e) => setStdNameDraft(e.target.value)}
              onBlur={(e) => {
                if (e.target.value !== active.mainSpecs.standard) handleRenameStandard(e.target.value);
                else setStdNameDraft(null);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
              }}
              className="w-full px-2 py-1 text-xs border border-blue-300 rounded font-mono font-bold text-slate-900 bg-white"
            />
          ) : (
            <span className="font-mono font-bold text-slate-900 text-xs">{active.mainSpecs.standard}</span>
          )}
        </div>

        {showThread && active.mainSpecs.thread.trim() !== '' && (
          <div className="p-3 bg-white rounded-xl border border-slate-200">
            <span className="text-[10.5px] uppercase font-mono text-slate-400 block mb-1">
              Thread Pitch & Size
            </span>
            <span className="font-mono font-bold text-slate-900 text-xs">{active.mainSpecs.thread}</span>
          </div>
        )}

        {MAIN_CARDS.map(({ key, label, mono }) => {
          const shared = !active.overriddenMainKeys.includes(key);
          const value = active.mainSpecs[key] ?? '';
          // Non-fixed core cards: hide empties in read-only; clearable in edit mode.
          if (!editable && value.trim() === '') return null;
          return (
            <div key={key} className="p-3 bg-white rounded-xl border border-slate-200">
              <span className="text-[10.5px] uppercase font-mono text-slate-400 flex items-center justify-between gap-1 mb-1">
                <span>{label}</span>
                {editable && (
                  <ScopeBadge
                    shared={shared}
                    onToggle={() => toggleMainScope(key)}
                    title={shared ? 'Same for all standards — click to make standard-specific' : 'Specific to this standard — click to share across all'}
                  />
                )}
              </span>
              {editable ? (
                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    value={value}
                    onChange={(e) =>
                      updateDraft((p) =>
                        shared
                          ? setBaseMainSpec(p, key, e.target.value)
                          : setActiveMainSpec(p, active.id, key, e.target.value)
                      )
                    }
                    placeholder="—"
                    className={`flex-1 min-w-0 px-2 py-1 text-xs border border-blue-300 rounded text-slate-900 bg-white ${
                      mono ? 'font-mono font-bold' : 'font-medium'
                    }`}
                  />
                  {value.trim() !== '' && (
                    <button
                      type="button"
                      onClick={() =>
                        updateDraft((p) =>
                          shared ? setBaseMainSpec(p, key, '') : setActiveMainSpec(p, active.id, key, '')
                        )
                      }
                      className="p-1 text-slate-300 hover:text-red-600 transition-colors shrink-0"
                      title={`Remove ${label} card`}
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              ) : (
                <span className={`text-slate-900 text-xs ${mono ? 'font-mono font-bold' : 'font-medium'}`}>
                  {value}
                </span>
              )}
            </div>
          );
        })}

        {active.customCards.map((card) => {
          const shared = !active.overriddenCardIds.includes(card.id);
          return (
            <div key={card.id} className="p-3 bg-white rounded-xl border border-dashed border-slate-300">
              {editable ? (
                <input
                  type="text"
                  value={card.label}
                  onChange={(e) =>
                    updateDraft((p) =>
                      shared
                        ? patchBaseCard(p, card.id, { label: e.target.value })
                        : patchActiveCard(p, active.id, card.id, { label: e.target.value })
                    )
                  }
                  className="w-full text-[10.5px] uppercase font-mono text-slate-500 bg-transparent focus:outline-hidden focus:text-slate-800 mb-1"
                />
              ) : (
                <span className="text-[10.5px] uppercase font-mono text-slate-400 block mb-1">{card.label}</span>
              )}
              <div className="flex items-center gap-1.5">
                {editable ? (
                  <input
                    type="text"
                    value={card.value}
                    onChange={(e) =>
                      updateDraft((p) =>
                        shared
                          ? patchBaseCard(p, card.id, { value: e.target.value })
                          : patchActiveCard(p, active.id, card.id, { value: e.target.value })
                      )
                    }
                    className="flex-1 min-w-0 px-2 py-1 text-xs border border-blue-300 rounded font-medium text-slate-900 bg-white"
                  />
                ) : (
                  <span className="font-medium text-slate-900 text-xs flex-1 min-w-0">{card.value}</span>
                )}
                {editable && (
                  <div className="flex items-center gap-1 shrink-0">
                    <ScopeBadge
                      shared={shared}
                      onToggle={() => toggleCardScope(card)}
                      title={shared ? 'Same for all standards — click to make standard-specific' : 'Specific to this standard — click to share across all'}
                    />
                    <button
                      type="button"
                      onClick={() =>
                        shared
                          ? commit((p) => deleteBaseCard(p, card.id), 'Removed card from all standards.')
                          : commit((p) => removeActiveCard(p, card.id, card.id), `Removed card from ${active.name}.`)
                      }
                      className="p-1 text-slate-300 hover:text-red-600 transition-colors"
                      title="Remove card"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          );
        })}

        {editable && (
          <div className="p-3 bg-slate-50 rounded-xl border border-dashed border-slate-300 space-y-1.5">
            <span className="text-[10.5px] uppercase font-mono text-slate-400 block font-semibold">
              + New card field
            </span>
            <input
              type="text"
              placeholder="Label (e.g. Hardness)…"
              value={newCardLabel}
              onChange={(e) => setNewCardLabel(e.target.value)}
              className="w-full px-2 py-1 text-xs border border-slate-300 rounded bg-white focus:outline-hidden"
            />
            <input
              type="text"
              placeholder="Value (e.g. HRC 32-39)…"
              value={newCardValue}
              onChange={(e) => setNewCardValue(e.target.value)}
              className="w-full px-2 py-1 text-xs border border-slate-300 rounded bg-white focus:outline-hidden font-mono"
            />
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => handleAddCard(true)}
                className="flex-1 px-2 py-1 text-[11px] font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded transition-colors"
              >
                Add shared
              </button>
              <button
                type="button"
                onClick={() => handleAddCard(false)}
                className="flex-1 px-2 py-1 text-[11px] font-semibold text-amber-800 bg-amber-50 hover:bg-amber-100 border border-amber-200 rounded transition-colors"
              >
                {active.name} only
              </button>
            </div>
          </div>
        )}

        <div className="p-3 bg-white rounded-xl border border-slate-200">
          <span className="text-[10.5px] uppercase font-mono text-slate-400 block mb-1">
            Fastener Category Family
          </span>
          {editable ? (
            <>
              <input
                value={draft.category}
                onChange={(e) => onEditCategory(e.target.value as FastenerItem['category'])}
                list="nid-category-options"
                placeholder="e.g. Bolts"
                className="w-full px-2 py-1 text-xs border border-blue-300 rounded font-medium text-slate-900 bg-white"
              />
              <datalist id="nid-category-options">
                <option value="Bolts" />
                <option value="Nuts" />
                <option value="Screws" />
                <option value="Washers" />
                <option value="Pins" />
              </datalist>
            </>
          ) : (
            <span className="font-semibold text-slate-900 text-xs">{draft.category}</span>
          )}
        </div>
      </div>

      {/* Detailed specifications table */}
      <div className="rounded-xl border border-slate-200 overflow-hidden bg-white">
        <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between text-xs font-semibold text-slate-700">
          <span>Technical Standard Attributes — {active.name}</span>
          <span className="font-mono text-slate-400 text-[11px]">{visibleEntries.length} Attributes</span>
        </div>

        <table className="w-full text-xs">
          <tbody className="divide-y divide-slate-100">
            {visibleEntries.map(([specKey, specVal]) => {
              const shared = !active.overriddenDetailKeys.includes(specKey);
              return (
                <tr key={specKey} className="hover:bg-slate-50/50">
                  <td className="py-2.5 px-4 font-medium text-slate-600 w-2/5">
                    <span className="flex items-center gap-1.5 flex-wrap">
                      <span>{specKey}</span>
                      {editable && (
                        <ScopeBadge
                          shared={shared}
                          onToggle={() => toggleDetailScope(specKey)}
                          title={shared ? 'Same for all standards — click to make standard-specific' : 'Specific to this standard — click to share across all'}
                        />
                      )}
                    </span>
                  </td>
                  <td className="py-2 px-4 font-mono text-slate-900 tabular-nums">
                    {editable ? (
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          value={specVal}
                          onChange={(e) =>
                            updateDraft((p) =>
                              shared
                                ? setBaseDetail(p, specKey, e.target.value)
                                : setActiveDetail(p, active.id, specKey, e.target.value)
                            )
                          }
                          className="flex-1 px-2 py-1 text-xs border border-slate-200 rounded font-mono bg-white focus:outline-hidden focus:border-blue-500"
                        />
                        {!shared && draft.specBase && specKey in draft.specBase.detailedSpecs && (
                          <button
                            type="button"
                            onClick={() => commit((p) => shareDetailKey(p, specKey, active.id), 'Field is now shared.')}
                            className="p-1 text-slate-300 hover:text-blue-600 transition-colors"
                            title="Reset to shared value"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            shared
                              ? commit((p) => deleteBaseDetailKey(p, specKey), 'Removed field from all standards.')
                              : commit((p) => removeActiveDetailKey(p, active.id, specKey), `Hidden for ${active.name}.`)
                          }
                          className="p-1 text-slate-300 hover:text-red-600 transition-colors"
                          title={shared ? 'Remove from all standards' : 'Hide for this standard only'}
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ) : (
                      specVal
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>

        {editable && removedKeys.length > 0 && (
          <div className="px-4 py-2 bg-amber-50/60 border-t border-amber-100 space-y-1">
            <p className="text-[10.5px] font-semibold text-amber-800 uppercase tracking-wider">
              Hidden for {active.name}
            </p>
            {removedKeys.map((k) => (
              <div key={k} className="flex items-center justify-between text-xs text-slate-500">
                <span className="font-mono line-through">{k}</span>
                <button
                  type="button"
                  onClick={() => commit((p) => restoreActiveDetailKey(p, active.id, k), 'Field restored.')}
                  className="text-[11px] font-semibold text-blue-700 hover:text-blue-900"
                >
                  Restore
                </button>
              </div>
            ))}
          </div>
        )}

        {editable && (
          <div className="p-3 bg-slate-50 border-t border-slate-200 space-y-2 text-xs">
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
              <input
                type="text"
                placeholder="New field key (e.g. Hardness Rating)…"
                value={newKey}
                onChange={(e) => setNewKey(e.target.value)}
                className="flex-1 px-2.5 py-1.5 border border-slate-300 rounded-md bg-white focus:outline-hidden"
              />
              <input
                type="text"
                placeholder="Value (e.g. HRC 32-39)…"
                value={newValue}
                onChange={(e) => setNewValue(e.target.value)}
                className="flex-1 px-2.5 py-1.5 border border-slate-300 rounded-md bg-white focus:outline-hidden font-mono"
              />
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleAddDetail(true)}
                className="flex-1 px-3 py-1.5 bg-blue-600 text-white font-semibold rounded-md hover:bg-blue-700 flex items-center justify-center gap-1 transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add shared field</span>
              </button>
              <button
                type="button"
                onClick={() => handleAddDetail(false)}
                className="flex-1 px-3 py-1.5 bg-amber-100 text-amber-900 font-semibold rounded-md hover:bg-amber-200 border border-amber-200 flex items-center justify-center gap-1 transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{active.name} only</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
