import React, { useState } from 'react';
import { Plus, X } from 'lucide-react';
import { COMMON_STANDARDS } from './specMutations';

interface StandardSelectorProps {
  variants: { id: string; name: string }[];
  selectedId: string;
  onSelect: (id: string) => void;
  editable: boolean;
  onAdd: (name: string, duplicateFromId: string) => { error?: string; newId?: string };
  onRemove: (id: string) => string | undefined;
}

export const StandardSelector: React.FC<StandardSelectorProps> = ({
  variants,
  selectedId,
  onSelect,
  editable,
  onAdd,
  onRemove,
}) => {
  const [popoverOpen, setPopoverOpen] = useState(false);
  const [name, setName] = useState('');
  const [duplicateFromId, setDuplicateFromId] = useState(selectedId);
  const [error, setError] = useState<string | null>(null);
  const [confirmingRemove, setConfirmingRemove] = useState(false);

  const active = variants.find((v) => v.id === selectedId) ?? variants[0];
  const suggestions = COMMON_STANDARDS.filter(
    (s) => !variants.some((v) => v.name.toLowerCase() === s.toLowerCase())
  ).slice(0, 8);

  const openPopover = () => {
    setName('');
    setDuplicateFromId(selectedId);
    setError(null);
    setConfirmingRemove(false);
    setPopoverOpen(true);
  };

  const handleCreate = () => {
    const res = onAdd(name, duplicateFromId);
    if (res.error) {
      setError(res.error);
      return;
    }
    if (res.newId) onSelect(res.newId);
    setPopoverOpen(false);
  };

  const handleRemove = () => {
    if (!confirmingRemove) {
      setConfirmingRemove(true);
      return;
    }
    const err = onRemove(active.id);
    if (err) {
      setError(err);
      setConfirmingRemove(false);
      return;
    }
    setPopoverOpen(false);
  };

  return (
    <div className="p-3 bg-blue-50/50 rounded-xl border border-blue-200 relative">
      <div className="flex flex-col sm:flex-row sm:items-end gap-2.5">
        <div className="flex-1 min-w-0">
          <span className="text-[10.5px] uppercase font-mono text-blue-700 block mb-1 font-semibold">
            Regulatory Standard — {variants.length} available
          </span>
          <select
            value={active?.id ?? ''}
            onChange={(e) => onSelect(e.target.value)}
            className="w-full px-2.5 py-1.5 text-xs border border-blue-300 rounded-md font-mono font-bold text-slate-900 bg-white focus:outline-hidden"
          >
            {variants.map((v) => (
              <option key={v.id} value={v.id}>
                {v.name}
              </option>
            ))}
          </select>
        </div>
        {editable && (
          <button
            type="button"
            onClick={openPopover}
            className="px-3 py-1.5 bg-blue-600 text-white text-xs font-semibold rounded-md hover:bg-blue-700 flex items-center justify-center gap-1.5 shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add standard</span>
          </button>
        )}
      </div>

      {editable && popoverOpen && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setPopoverOpen(false)} aria-hidden="true" />
          <div className="absolute right-2 top-full mt-2 z-20 w-80 max-w-[calc(100vw-3rem)] bg-white rounded-xl shadow-xl border border-slate-200 p-3.5 space-y-3">
            <div className="flex items-center justify-between">
              <h5 className="text-xs font-bold text-slate-900">Add regulatory standard</h5>
              <button
                type="button"
                onClick={() => setPopoverOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-700"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                Standard name
              </label>
              <input
                type="text"
                autoFocus
                placeholder="e.g. ISO 4017…"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  setError(null);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleCreate();
                  }
                }}
                className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-md bg-white focus:outline-hidden focus:border-blue-500 font-mono"
              />
              {suggestions.length > 0 && (
                <div className="flex flex-wrap gap-1 mt-1.5">
                  {suggestions.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => {
                        setName(s);
                        setError(null);
                      }}
                      className="px-2 py-0.5 text-[10.5px] font-mono bg-slate-100 hover:bg-blue-100 hover:text-blue-800 text-slate-700 rounded border border-slate-200 transition-colors"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                Copy fields from
              </label>
              <select
                value={duplicateFromId}
                onChange={(e) => setDuplicateFromId(e.target.value)}
                className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-md bg-white focus:outline-hidden"
              >
                {variants.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.name} (current fields)
                  </option>
                ))}
              </select>
              <p className="text-[10.5px] text-slate-400 mt-1">
                Starts identical — shared fields stay linked, the rest can diverge per standard.
              </p>
            </div>

            {error && <p className="text-[11px] text-red-600 font-medium">{error}</p>}

            <button
              type="button"
              onClick={handleCreate}
              className="w-full px-3 py-1.5 bg-blue-600 text-white text-xs font-semibold rounded-md hover:bg-blue-700"
            >
              Create standard
            </button>

            <div className="pt-2 border-t border-slate-100">
              <p className="text-[10.5px] text-slate-400 mb-1.5">
                Remove the currently selected standard ({active?.name}):
              </p>
              <button
                type="button"
                onClick={handleRemove}
                disabled={variants.length <= 1}
                className={`w-full px-3 py-1.5 text-xs font-semibold rounded-md border transition-colors ${
                  variants.length <= 1
                    ? 'bg-slate-50 text-slate-400 border-slate-200 cursor-not-allowed'
                    : confirmingRemove
                    ? 'bg-red-600 text-white border-red-600 hover:bg-red-700'
                    : 'bg-white text-red-700 border-red-200 hover:bg-red-50'
                }`}
              >
                {variants.length <= 1
                  ? 'Cannot remove the last standard'
                  : confirmingRemove
                  ? `Confirm removal of ${active?.name}`
                  : `Remove ${active?.name}`}
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
