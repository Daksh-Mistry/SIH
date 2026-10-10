import React from 'react';
import { FastenerItem } from '../../types';

interface FellowTabProps {
  draft: FastenerItem;
  allowTransfer: boolean;
  onRequestTransfer: (facilityName: string, qty: number) => void;
}

export const FellowTab: React.FC<FellowTabProps> = ({ draft, allowTransfer, onRequestTransfer }) => (
  <div className="space-y-3 flex-1">
    <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs text-slate-600 flex items-center justify-between">
      <span>Multi-Facility Verified Inventory Reserves</span>
      <span className="font-mono font-bold text-slate-900">
        {draft.fellowInventory.reduce((acc, loc) => acc + loc.stockQty, 0).toLocaleString()} Total Units
      </span>
    </div>

    {draft.fellowInventory.length === 0 ? (
      <div className="p-8 text-center text-slate-400 text-xs">
        No fellow plant inventory records mapped.
      </div>
    ) : (
      draft.fellowInventory.map((loc) => (
        <div
          key={loc.id}
          className="p-3.5 rounded-xl border border-slate-200 bg-white flex items-center justify-between gap-3"
        >
          <div>
            <h4 className="text-xs font-semibold text-slate-900">{loc.facilityName}</h4>
            <p className="text-[11px] text-slate-500 mt-0.5">
              {loc.city} · <span className="font-mono text-slate-700">{loc.transitDays} days transit</span>
            </p>
          </div>

          <div className="text-right shrink-0">
            <p className="font-mono text-xs font-bold text-slate-900 tabular-nums">
              {loc.stockQty.toLocaleString()} <span className="text-[10px] font-normal text-slate-500">pcs</span>
            </p>
            {allowTransfer && (
              <button
                type="button"
                onClick={() => onRequestTransfer(loc.facilityName, Math.min(500, loc.stockQty))}
                className="mt-1 px-3 py-1 text-[11px] font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 rounded transition-colors whitespace-nowrap"
              >
                Request Transfer
              </button>
            )}
          </div>
        </div>
      ))
    )}
  </div>
);
