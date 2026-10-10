import React from 'react';
import { Building } from 'lucide-react';
import { FastenerItem } from '../../types';

interface InventoryTabProps {
  draft: FastenerItem;
  editable: boolean;
  editing: boolean;
  onStartEdit: () => void;
  onInventoryChange: (field: keyof FastenerItem['companyInventory'], value: string | number) => void;
  onSave: () => void;
  onDiscard: () => void;
  reserveQty: number;
  onReserveQtyChange: (qty: number) => void;
  onReserve: (e: React.FormEvent) => void;
}

export const InventoryTab: React.FC<InventoryTabProps> = ({
  draft,
  editable,
  editing,
  onStartEdit,
  onInventoryChange,
  onSave,
  onDiscard,
  reserveQty,
  onReserveQtyChange,
  onReserve,
}) => {
  const inv = draft.companyInventory;
  return (
    <div className="space-y-4 flex-1">
      <div className="p-3 bg-purple-50/60 rounded-lg border border-purple-200 flex items-center justify-between text-xs gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <Building className="w-4 h-4 text-purple-600 shrink-0" />
          <span className="text-slate-600">Enterprise Code:</span>
          <strong className="font-mono text-purple-900 font-bold">
            {draft.companyCode || 'CPSE-BHEL-01'}
          </strong>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <span className="font-mono text-slate-500 text-[11px] hidden sm:inline">Master NID: {draft.id}</span>
          {editable &&
            (!editing ? (
              <button
                type="button"
                onClick={onStartEdit}
                className="px-3 py-1.5 text-xs font-semibold text-white bg-slate-900 rounded-md hover:bg-slate-800"
              >
                Edit Inventory
              </button>
            ) : (
              <div className="flex items-center gap-1.5">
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
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="p-4 bg-slate-50 rounded-xl border border-slate-200">
          <p className="text-[11px] text-slate-500 uppercase tracking-wider font-semibold">Available Stock</p>
          {editing ? (
            <input
              type="number"
              min={0}
              value={inv.inStock}
              onChange={(e) => onInventoryChange('inStock', e.target.value)}
              className="mt-1 w-full px-2.5 py-1.5 text-sm border border-blue-300 rounded-md font-mono bg-white"
            />
          ) : (
            <p className="text-2xl font-bold font-mono text-slate-900 tabular-nums mt-0.5">
              {inv.inStock.toLocaleString()} <span className="text-xs font-normal text-slate-500">pcs</span>
            </p>
          )}
          <p className="text-[11px] text-slate-500 mt-1 flex items-center gap-1.5">
            Reserved:
            {editing ? (
              <input
                type="number"
                min={0}
                value={inv.reserved}
                onChange={(e) => onInventoryChange('reserved', e.target.value)}
                className="px-2 py-1 text-xs border border-blue-300 rounded-md font-mono bg-white w-24"
              />
            ) : (
              <span className="font-mono">{inv.reserved.toLocaleString()} pcs</span>
            )}
          </p>
        </div>

        <div className="p-4 bg-slate-50 rounded-xl border border-slate-200">
          <p className="text-[11px] text-slate-500 uppercase tracking-wider font-semibold">GeM Contract Unit Cost</p>
          {editing ? (
            <input
              type="number"
              min={0}
              step="0.01"
              value={inv.unitCost}
              onChange={(e) => onInventoryChange('unitCost', e.target.value)}
              className="mt-1 w-full px-2.5 py-1.5 text-sm border border-blue-300 rounded-md font-mono bg-white"
            />
          ) : (
            <p className="text-2xl font-bold font-mono text-slate-900 tabular-nums mt-0.5">
              ₹{inv.unitCost.toFixed(2)} <span className="text-xs font-normal text-slate-500">/ unit</span>
            </p>
          )}
          <p className="text-[11px] text-slate-500 mt-1 flex items-center gap-1.5">
            Reorder Threshold:
            {editing ? (
              <input
                type="number"
                min={0}
                value={inv.reorderPoint}
                onChange={(e) => onInventoryChange('reorderPoint', e.target.value)}
                className="px-2 py-1 text-xs border border-blue-300 rounded-md font-mono bg-white w-24"
              />
            ) : (
              <span className="font-mono">{inv.reorderPoint.toLocaleString()}</span>
            )}
          </p>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 divide-y divide-slate-100 text-xs bg-white">
        <div className="p-3 flex items-center justify-between gap-2">
          <span className="text-slate-500">Assigned Facility:</span>
          {editing ? (
            <input
              type="text"
              value={inv.facilityName}
              onChange={(e) => onInventoryChange('facilityName', e.target.value)}
              className="px-2 py-1 text-xs border border-blue-300 rounded-md bg-white font-semibold text-slate-900 max-w-[60%]"
            />
          ) : (
            <span className="font-semibold text-slate-900">{inv.facilityName}</span>
          )}
        </div>
        <div className="p-3 flex items-center justify-between gap-2">
          <span className="text-slate-500">Warehouse Storage Bin:</span>
          {editing ? (
            <input
              type="text"
              value={inv.binLocation}
              onChange={(e) => onInventoryChange('binLocation', e.target.value)}
              className="px-2 py-1 text-xs border border-blue-300 rounded-md bg-white font-mono max-w-[60%]"
            />
          ) : (
            <span className="font-mono font-medium text-blue-700 bg-blue-50 px-2 py-0.5 rounded">
              {inv.binLocation}
            </span>
          )}
        </div>
        <div className="p-3 flex items-center justify-between gap-2">
          <span className="text-slate-500">Last Stock Audit:</span>
          {editing ? (
            <input
              type="date"
              value={inv.lastRestocked}
              onChange={(e) => onInventoryChange('lastRestocked', e.target.value)}
              className="px-2 py-1 text-xs border border-blue-300 rounded-md bg-white font-mono"
            />
          ) : (
            <span className="font-mono text-slate-700">{inv.lastRestocked}</span>
          )}
        </div>
        {editing && (
          <div className="p-3 flex items-center justify-between gap-2">
            <span className="text-slate-500">Min Order Qty:</span>
            <input
              type="number"
              min={0}
              value={inv.minOrderQty}
              onChange={(e) => onInventoryChange('minOrderQty', e.target.value)}
              className="px-2 py-1 text-xs border border-blue-300 rounded-md font-mono bg-white w-28"
            />
          </div>
        )}
      </div>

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
            max={inv.inStock}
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
    </div>
  );
};
