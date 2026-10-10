import React, { useState } from 'react';
import { Building, Plus, X } from 'lucide-react';
import { FastenerItem } from '../../types';

type CoreKey = Exclude<keyof FastenerItem['companyInventory'], 'customFields'>;
type CustomField = NonNullable<FastenerItem['companyInventory']['customFields']>[number];

interface InventoryTabProps {
  draft: FastenerItem;
  editable: boolean;
  editing: boolean;
  onStartEdit: () => void;
  onInventoryChange: (field: CoreKey, value: string | number) => void;
  onAddInventoryField: (label: string, value: string, displayAs?: 'card' | 'row') => void;
  onUpdateInventoryField: (id: string, patch: Partial<{ label: string; value: string }>) => void;
  onRemoveInventoryField: (id: string) => void;
  onRemoveInventoryCoreField: (field: CoreKey) => void;
  onRestoreInventoryCoreField: (field: CoreKey) => void;
  onSave: () => void;
  onDiscard: () => void;
  reserveQty: number;
  onReserveQtyChange: (qty: number) => void;
  onReserve: (e: React.FormEvent) => void;
}

const CORE_CARDS: Array<{
  key: CoreKey;
  title: string;
  kind: 'int' | 'money';
  suffix: string;
  step?: string;
}> = [
  { key: 'inStock', title: 'Available Stock', kind: 'int', suffix: 'pcs' },
  { key: 'reserved', title: 'Reserved Stock', kind: 'int', suffix: 'pcs' },
  { key: 'unitCost', title: 'GeM Contract Unit Cost', kind: 'money', suffix: '/ unit', step: '0.01' },
  { key: 'reorderPoint', title: 'Reorder Threshold', kind: 'int', suffix: '' },
];

const CORE_ROWS: Array<{ key: CoreKey; label: string; type: 'text' | 'number' | 'date' }> = [
  { key: 'facilityName', label: 'Assigned Facility', type: 'text' },
  { key: 'binLocation', label: 'Warehouse Storage Bin', type: 'text' },
  { key: 'lastRestocked', label: 'Last Stock Audit', type: 'date' },
  { key: 'minOrderQty', label: 'Min Order Qty', type: 'number' },
];

const CORE_FIELD_LABELS: Record<CoreKey, string> = {
  inStock: 'Available Stock',
  reserved: 'Reserved Stock',
  unitCost: 'GeM Contract Unit Cost',
  reorderPoint: 'Reorder Threshold',
  facilityName: 'Assigned Facility',
  binLocation: 'Warehouse Storage Bin',
  lastRestocked: 'Last Stock Audit',
  minOrderQty: 'Min Order Qty',
};

const hasData = (v: unknown) => v !== undefined && v !== null && v !== '';

export const InventoryTab: React.FC<InventoryTabProps> = ({
  draft,
  editable,
  editing,
  onStartEdit,
  onInventoryChange,
  onAddInventoryField,
  onUpdateInventoryField,
  onRemoveInventoryField,
  onRemoveInventoryCoreField,
  onRestoreInventoryCoreField,
  onSave,
  onDiscard,
  reserveQty,
  onReserveQtyChange,
  onReserve,
}) => {
  const inv = draft.companyInventory;
  const customFields: CustomField[] = inv.customFields ?? [];
  const [newLabel, setNewLabel] = useState('');
  const [newValue, setNewValue] = useState('');
  const [newPlacement, setNewPlacement] = useState<'card' | 'row'>('row');
  const [restoreKey, setRestoreKey] = useState<CoreKey | ''>('');

  const handleAdd = () => {
    onAddInventoryField(newLabel, newValue, newPlacement);
    setNewLabel('');
    setNewValue('');
  };

  const missingCoreFields = ([...CORE_CARDS, ...CORE_ROWS] as Array<{ key: CoreKey }>).filter(
    ({ key }) => !hasData(inv[key])
  );

  const visibleCards = CORE_CARDS.filter(({ key }) => hasData(inv[key]));
  const visibleRows = CORE_ROWS.filter(({ key }) => hasData(inv[key]));
  const customCards = customFields.filter((f) => (f.displayAs ?? 'row') === 'card');
  const customRows = customFields.filter((f) => (f.displayAs ?? 'row') !== 'card');
  const hasAnything =
    visibleCards.length > 0 || visibleRows.length > 0 || customFields.length > 0;

  const renderCardValue = (key: CoreKey, kind: 'int' | 'money') => {
    const v = inv[key] as number | undefined;
    if (kind === 'money') {
      return (
        <p className="text-2xl font-bold font-mono text-slate-900 tabular-nums mt-0.5">
          ₹{(v ?? 0).toFixed(2)} <span className="text-xs font-normal text-slate-500">/ unit</span>
        </p>
      );
    }
    return (
      <p className="text-2xl font-bold font-mono text-slate-900 tabular-nums mt-0.5">
        {(v ?? 0).toLocaleString()}{' '}
        <span className="text-xs font-normal text-slate-500">pcs</span>
      </p>
    );
  };

  return (
    <div className="space-y-4 flex-1">
      <div className="p-3 bg-purple-50/60 rounded-xl border border-purple-200 text-xs space-y-1.5">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2 min-w-0">
            <Building className="w-4 h-4 text-purple-600 shrink-0" />
            <span className="text-slate-600">Enterprise Code:</span>
            <strong className="font-mono text-purple-900 font-bold text-[13px]">
              {draft.companyCode || 'CPSE-BHEL-01'}
            </strong>
          </div>
          {editable &&
            (!editing ? (
              <button
                type="button"
                onClick={onStartEdit}
                className="px-3 py-1.5 text-xs font-semibold text-white bg-slate-900 rounded-md hover:bg-slate-800 shrink-0"
              >
                Edit Inventory
              </button>
            ) : (
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={onSave}
                  className="px-3 py-1.5 text-xs font-semibold text-white bg-emerald-700 rounded-md hover:bg-emerald-800"
                >
                  Save
                </button>
                <button
                  type="button"
                  onClick={onDiscard}
                  className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50"
                >
                  Discard
                </button>
              </div>
            ))}
        </div>
        <div className="font-mono text-slate-500 text-[11px]">Master NID: {draft.id}</div>
      </div>

      {!hasAnything && !editing ? (
        <div className="p-8 text-center rounded-xl border border-dashed border-slate-300 bg-white">
          <p className="text-xs font-semibold text-slate-700">No inventory details recorded yet.</p>
          <p className="text-[11px] text-slate-400 mt-1">
            {editable
              ? 'Click Edit Inventory above to add stock, location, cost or any custom fields.'
              : 'No company inventory data is available for this item.'}
          </p>
        </div>
      ) : (
        <>
          {(visibleCards.length > 0 || customCards.length > 0 || editing) && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {visibleCards.map(({ key, title, kind, suffix, step }) => (
                <div key={key} className="p-3.5 bg-white rounded-xl border border-slate-200 relative">
                  {editing && (
                    <button
                      type="button"
                      onClick={() => onRemoveInventoryCoreField(key)}
                      className="absolute top-2 right-2 w-5 h-5 rounded-full flex items-center justify-center text-slate-400 hover:text-red-600 hover:bg-slate-200 transition-colors"
                      title={`Remove ${title}`}
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                  <p className="text-[10.5px] uppercase font-mono text-slate-400 font-semibold pr-6">
                    {title}
                  </p>
                  {editing ? (
                    <input
                      type="number"
                      min={0}
                      step={step ?? '1'}
                      value={(inv[key] as number | undefined) ?? 0}
                      onChange={(e) => onInventoryChange(key, e.target.value)}
                      className="mt-1 w-full px-2.5 py-1.5 text-sm border border-blue-300 rounded-md font-mono bg-white"
                    />
                  ) : (
                    renderCardValue(key, kind)
                  )}
                  {!editing && suffix && kind === 'int' && key !== 'inStock' && key !== 'reserved' && (
                    <p className="text-[11px] text-slate-500 mt-1 font-mono">{suffix}</p>
                  )}
                </div>
              ))}
              {customCards.map((f) =>
                editing ? (
                  <div key={f.id} className="p-3.5 bg-white rounded-xl border border-dashed border-slate-300 relative space-y-1.5">
                    <button
                      type="button"
                      onClick={() => onRemoveInventoryField(f.id)}
                      className="absolute top-2 right-2 w-5 h-5 rounded-full flex items-center justify-center text-slate-400 hover:text-red-600 hover:bg-slate-200 transition-colors"
                      title={`Remove ${f.label}`}
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                    <input
                      type="text"
                      value={f.label}
                      onChange={(e) => onUpdateInventoryField(f.id, { label: e.target.value })}
                      placeholder="Card title…"
                      className="w-full pr-6 px-2 py-1 text-[11px] uppercase tracking-wider font-semibold border border-blue-300 rounded-md bg-white text-slate-500"
                    />
                    <input
                      type="text"
                      value={f.value}
                      onChange={(e) => onUpdateInventoryField(f.id, { value: e.target.value })}
                      placeholder="Value… (free text)"
                      className="w-full px-2.5 py-1.5 text-sm border border-blue-300 rounded-md bg-white text-slate-900"
                    />
                  </div>
                ) : (
                  <div key={f.id} className="p-3.5 bg-white rounded-xl border border-slate-200">
                    <p className="text-[10.5px] uppercase font-mono text-slate-400 font-semibold">
                      {f.label || 'Unnamed field'}
                    </p>
                    <p className="text-lg font-bold text-slate-900 mt-0.5 break-words">
                      {f.value || '—'}
                    </p>
                  </div>
                )
              )}
            </div>
          )}

          <div className="rounded-xl border border-slate-200 divide-y divide-slate-100 text-xs bg-white">
            {visibleRows.map(({ key, label, type }) => (
              <div key={key} className="p-3 flex items-center justify-between gap-2">
                <span className="text-slate-500">{label}:</span>
                {editing ? (
                  <div className="flex items-center gap-1.5 max-w-[65%]">
                    <input
                      type={type}
                      value={(inv[key] as string | number | undefined) ?? ''}
                      onChange={(e) => onInventoryChange(key, e.target.value)}
                      className="px-2 py-1 text-xs border border-blue-300 rounded-md bg-white font-medium text-slate-900 w-full"
                    />
                    <button
                      type="button"
                      onClick={() => onRemoveInventoryCoreField(key)}
                      className="w-5 h-5 rounded-full flex items-center justify-center text-slate-400 hover:text-red-600 hover:bg-slate-200 transition-colors shrink-0"
                      title={`Remove ${label}`}
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ) : key === 'binLocation' ? (
                  <span className="font-mono font-medium text-blue-700 bg-blue-50 px-2 py-0.5 rounded">
                    {String(inv[key])}
                  </span>
                ) : (
                  <span className={type === 'date' ? 'font-mono text-slate-700' : 'font-semibold text-slate-900'}>
                    {type === 'number' ? Number(inv[key] ?? 0).toLocaleString() : String(inv[key])}
                  </span>
                )}
              </div>
            ))}
            {(customRows.length > 0 || editing) && (
              <div className="p-3 space-y-2 bg-slate-50/60">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                    Additional Fields {customRows.length > 0 && `(${customRows.length})`}
                  </span>
                  {!editing && customRows.length === 0 && (
                    <span className="text-[11px] text-slate-400">None</span>
                  )}
                </div>
                {customRows.length === 0 && editing ? (
                  <p className="text-[11px] text-slate-400">
                    No additional fields yet. Use the form below to add any item-specific info.
                  </p>
                ) : (
                  <div className="space-y-1.5">
                    {customRows.map((f) =>
                      editing ? (
                        <div key={f.id} className="flex items-center gap-2">
                          <input
                            type="text"
                            value={f.label}
                            onChange={(e) => onUpdateInventoryField(f.id, { label: e.target.value })}
                            placeholder="Field name…"
                            className="w-32 shrink-0 px-2 py-1 text-xs border border-blue-300 rounded-md bg-white font-medium text-slate-900"
                            title="Rename field"
                          />
                          <input
                            type="text"
                            value={f.value}
                            onChange={(e) => onUpdateInventoryField(f.id, { value: e.target.value })}
                            placeholder="Value… (free text)"
                            className="flex-1 min-w-0 px-2 py-1 text-xs border border-blue-300 rounded-md bg-white text-slate-900"
                            title="Free-text value — can differ per item"
                          />
                          <button
                            type="button"
                            onClick={() => onRemoveInventoryField(f.id)}
                            className="w-6 h-6 rounded-full flex items-center justify-center text-slate-400 hover:text-red-600 hover:bg-slate-200 transition-colors shrink-0"
                            title={`Remove ${f.label}`}
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <div key={f.id} className="flex items-center justify-between gap-2 text-xs">
                          <span className="text-slate-500">{f.label || 'Unnamed field'}:</span>
                          <span className="font-medium text-slate-900 text-right break-words max-w-[60%]">
                            {f.value || '—'}
                          </span>
                        </div>
                      )
                    )}
                  </div>
                )}
              </div>
            )}
            {editing && (
              <div className="p-3 space-y-2">
                {missingCoreFields.length > 0 && (
                  <div className="flex items-center gap-2">
                    <select
                      value={restoreKey}
                      onChange={(e) => setRestoreKey(e.target.value as CoreKey | '')}
                      className="flex-1 min-w-0 px-2 py-1.5 text-xs border border-slate-300 rounded-md bg-white text-slate-700"
                    >
                      <option value="">Re-add a removed field…</option>
                      {missingCoreFields.map(({ key }) => (
                        <option key={key} value={key}>
                          {CORE_FIELD_LABELS[key]}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      disabled={!restoreKey}
                      onClick={() => {
                        if (restoreKey) {
                          onRestoreInventoryCoreField(restoreKey);
                          setRestoreKey('');
                        }
                      }}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors shrink-0 ${
                        restoreKey
                          ? 'text-white bg-blue-600 hover:bg-blue-700'
                          : 'text-slate-400 bg-slate-100 cursor-not-allowed'
                      }`}
                    >
                      Restore
                    </button>
                  </div>
                )}
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={newLabel}
                    onChange={(e) => setNewLabel(e.target.value)}
                    placeholder="New field name…"
                    className="w-32 shrink-0 px-2 py-1.5 text-xs border border-slate-300 rounded-md bg-white"
                  />
                  <input
                    type="text"
                    value={newValue}
                    onChange={(e) => setNewValue(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAdd();
                      }
                    }}
                    placeholder="Value… (free text)"
                    className="flex-1 min-w-0 px-2 py-1.5 text-xs border border-slate-300 rounded-md bg-white"
                  />
                  <select
                    value={newPlacement}
                    onChange={(e) => setNewPlacement(e.target.value as 'card' | 'row')}
                    className="px-2 py-1.5 text-xs border border-slate-300 rounded-md bg-white text-slate-700 shrink-0"
                    title="Show as card or row"
                  >
                    <option value="row">Row</option>
                    <option value="card">Card</option>
                  </select>
                  <button
                    type="button"
                    onClick={handleAdd}
                    className="px-3 py-1.5 text-xs font-semibold text-white bg-slate-900 rounded-md hover:bg-slate-800 flex items-center gap-1 shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </>
      )}

      {hasData(inv.inStock) ? (
        <form
          onSubmit={onReserve}
          className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 flex flex-col sm:flex-row items-stretch sm:items-center gap-3"
        >
          <div className="flex-1 min-w-0">
            <label className="block text-[11px] font-semibold text-slate-700 mb-1">
              Reserve Stock for Plant Work Order
            </label>
            <input
              type="number"
              min={1}
              max={inv.inStock ?? 0}
              value={reserveQty}
              onChange={(e) => onReserveQtyChange(Number(e.target.value))}
              className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-md bg-white focus:outline-hidden font-mono"
            />
          </div>
          <button
            type="submit"
            className="self-stretch sm:self-end px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-md hover:bg-slate-800 transition-colors whitespace-nowrap shadow-2xs"
          >
            Reserve Units
          </button>
        </form>
      ) : (
        <div className="p-3.5 bg-slate-50 rounded-xl border border-dashed border-slate-300 text-[11px] text-slate-400 text-center">
          Reserve unavailable — no stock quantity recorded for this item.
        </div>
      )}
    </div>
  );
};
