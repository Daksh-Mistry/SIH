import React from 'react';
import { IngestionPrefill, IngestionPrefillAttr } from '../types';
import { Database, Building2, Tag, Wrench, Package } from 'lucide-react';

interface IngestionRawDataViewProps {
  /** Raw export payload from the ingestion form. Null shows an empty state. */
  prefill: IngestionPrefill | null | undefined;
  /** Show the Inventory Info section. Only the Review flow sets this. */
  showInventory?: boolean;
}

const AttrTable: React.FC<{ attrs: IngestionPrefillAttr[]; emptyHint: string }> = ({
  attrs,
  emptyHint,
}) => {
  if (attrs.length === 0) {
    return (
      <div className="py-2 text-center text-[11px] rounded border border-dashed border-slate-200 text-slate-400 bg-slate-50/50">
        {emptyHint}
      </div>
    );
  }
  return (
    <div className="rounded-lg border border-slate-200 overflow-hidden bg-white">
      <table className="w-full text-xs">
        <tbody className="divide-y divide-slate-100">
          {attrs.map((a) => (
            <tr key={a.colId} className="hover:bg-slate-50/50">
              <td className="py-2 px-3 font-medium text-slate-600 w-2/5">{a.label}</td>
              <td className="py-2 px-3 font-mono text-slate-900 break-words">{a.sampleValue}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

/**
 * Single shared read-only renderer for raw ingestion-form exports.
 * Used identically by: NID creation "View Details", approval eye modal,
 * and company-admin Review "Technical Details" expand.
 */
export const IngestionRawDataView: React.FC<IngestionRawDataViewProps> = ({
  prefill,
  showInventory = false,
}) => {
  if (!prefill) {
    return (
      <div className="p-6 text-center text-xs text-slate-400 border border-dashed border-slate-200 rounded-xl bg-white">
        No ingestion raw data recorded for this item.
      </div>
    );
  }

  return (
    <div className="space-y-3 text-xs">
      {/* Source banner */}
      <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-200 flex flex-wrap items-center gap-x-3 gap-y-1">
        <span className="inline-flex items-center gap-1.5 font-semibold text-slate-800">
          <Database className="w-3.5 h-3.5 text-slate-500" />
          <span>Raw ingestion export</span>
        </span>
        <span className="font-mono text-[11px] text-slate-600">{prefill.datasetSource}</span>
        <span className="font-mono text-[11px] text-slate-400">{prefill.exportedAt}</span>
      </div>

      {/* 1. Company Code */}
      <div className="space-y-1.5">
        <h5 className="text-[11px] font-bold text-purple-900 uppercase tracking-wider flex items-center gap-1.5">
          <Building2 className="w-3.5 h-3.5 text-purple-700" />
          <span>1. Company Code</span>
        </h5>
        {prefill.companyCode ? (
          <div className="rounded-lg border border-purple-200 bg-purple-50/50 overflow-hidden">
            <table className="w-full text-xs">
              <tbody>
                <tr>
                  <td className="py-2 px-3 font-medium text-slate-600 w-2/5">
                    {prefill.companyCode.label}
                  </td>
                  <td className="py-2 px-3 font-mono font-semibold text-purple-900">
                    {prefill.companyCode.sampleValue}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        ) : (
          <div className="py-2 text-center text-[11px] rounded border border-dashed border-slate-200 text-slate-400 bg-slate-50/50">
            No company code mapped
          </div>
        )}
      </div>

      {/* 2. Information */}
      <div className="space-y-1.5">
        <h5 className="text-[11px] font-bold text-blue-900 uppercase tracking-wider flex items-center gap-1.5">
          <Tag className="w-3.5 h-3.5 text-blue-700" />
          <span>2. Information ({prefill.information.length})</span>
        </h5>
        <AttrTable attrs={prefill.information} emptyHint="No information columns mapped" />
      </div>

      {/* 3. Technical Attributes */}
      <div className="space-y-1.5">
        <h5 className="text-[11px] font-bold text-emerald-900 uppercase tracking-wider flex items-center gap-1.5">
          <Wrench className="w-3.5 h-3.5 text-emerald-700" />
          <span>3. Technical Attributes ({prefill.technical.length})</span>
        </h5>
        <AttrTable attrs={prefill.technical} emptyHint="No technical columns mapped" />
      </div>

      {/* 4. Inventory — Review only */}
      {showInventory && (
        <div className="space-y-1.5">
          <h5 className="text-[11px] font-bold text-amber-900 uppercase tracking-wider flex items-center gap-1.5">
            <Package className="w-3.5 h-3.5 text-amber-700" />
            <span>4. Additional Info → Inventory ({prefill.inventory.length})</span>
          </h5>
          <AttrTable attrs={prefill.inventory} emptyHint="No inventory columns mapped" />
        </div>
      )}
    </div>
  );
};
