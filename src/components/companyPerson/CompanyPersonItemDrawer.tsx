import React, { useState, useEffect, useRef } from 'react';
import { FastenerItem } from '../../types';
import { FastenerVisual } from '../FastenerVisual';
import { NIDBadge } from '../NIDBadge';
import {
  X,
  Building,
  CheckCircle,
  Truck,
  MapPin,
  ShieldCheck,
} from 'lucide-react';

export interface CompanyPersonItemDrawerProps {
  item: FastenerItem | null;
  isOpen: boolean;
  onClose: () => void;
  initialTab?: 'specs' | 'inventory' | 'fellow' | 'suppliers';
}

export const CompanyPersonItemDrawer: React.FC<CompanyPersonItemDrawerProps> = ({
  item,
  isOpen,
  onClose,
  initialTab = 'specs',
}) => {
  const [formData, setFormData] = useState<FastenerItem | null>(null);

  // Tab & visual controls
  const [activeTab, setActiveTab] = useState<'specs' | 'inventory' | 'fellow' | 'suppliers'>('specs');
  const [activeImageKey, setActiveImageKey] = useState<'cadBlueprint' | 'isometric' | 'crossSection' | 'thumbnail'>('cadBlueprint');

  const [reserveQty, setReserveQty] = useState<number>(100);
  const [actionNotice, setActionNotice] = useState<string | null>(null);

  const prevItemIdRef = useRef<string | null>(null);
  const prevIsOpenRef = useRef<boolean>(false);

  useEffect(() => {
    if (!isOpen || !item) {
      prevIsOpenRef.current = isOpen;
      prevItemIdRef.current = item?.id || null;
      return;
    }

    const isNewlyOpened = !prevIsOpenRef.current && isOpen;
    const isNewItem = prevItemIdRef.current !== item.id;

    if (isNewlyOpened || isNewItem) {
      setFormData(JSON.parse(JSON.stringify(item)));
      setReserveQty(Math.min(100, Math.max(1, item.companyInventory.inStock)));
      setActiveTab(initialTab || 'specs');
    } else {
      setFormData((prev) => (prev ? { ...prev, ...item } : JSON.parse(JSON.stringify(item))));
    }

    prevIsOpenRef.current = isOpen;
    prevItemIdRef.current = item.id;
  }, [item, initialTab, isOpen]);

  if (!isOpen || !item || !formData) return null;

  const showFeedback = (msg: string) => {
    setActionNotice(msg);
    setTimeout(() => setActionNotice(null), 4000);
  };

  const handleReserveStock = (e: React.FormEvent) => {
    e.preventDefault();
    showFeedback(
      `Reserved ${reserveQty.toLocaleString()} units for Work Order #WO-2026-${Math.floor(
        1000 + Math.random() * 9000
      )}.`
    );
  };

  const handleRequestTransfer = (facilityName: string, qty: number) => {
    showFeedback(`Transfer requisition submitted: ${qty.toLocaleString()} units from ${facilityName}.`);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-3 md:p-4 lg:p-5 2xl:p-6 bg-slate-950/75 backdrop-blur-xs overflow-hidden">
      {/* Centered Expansive Dialog */}
      <div className="w-[96vw] max-w-[1720px] h-[92vh] max-h-[95vh] bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col my-auto transition-all">
        {/* Header Bar */}
        <div className="px-4 py-3 sm:px-6 sm:py-3.5 2xl:px-8 border-b border-slate-200 bg-slate-50/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0">
          <div className="min-w-0 pr-2 sm:pr-4">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mb-1">
              <NIDBadge nid={formData.id} variant="compact" />
              <span aria-hidden="true">·</span>

              <span className="font-mono text-purple-700 bg-purple-50 px-2 py-0.5 rounded border border-purple-200">
                CPSE: {formData.companyCode || 'CPSE-BHEL-01'}
              </span>

              <span aria-hidden="true">·</span>
              <span className="font-semibold text-slate-800">{formData.category}</span>
            </div>

            <h2 className="text-base sm:text-lg font-bold text-slate-900 truncate tracking-tight">
              {formData.name}
            </h2>
          </div>

          <div className="flex items-center gap-2 self-end sm:self-auto shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-200/60 transition-colors"
              aria-label="Close dialog"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Action Notice feedback */}
        {actionNotice && (
          <div className="mx-4 sm:mx-6 2xl:mx-8 mt-2 p-2.5 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-lg text-xs flex items-center gap-2 shrink-0 animate-in fade-in">
            <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{actionNotice}</span>
          </div>
        )}

        {/* Main Content Layout */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 2xl:p-8 grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 2xl:gap-8 custom-scrollbar">
          {/* Left Column (5 Cols): Technical Visual & CAD Selector */}
          <div className="lg:col-span-5 2xl:col-span-4 space-y-4">
            <div className="bg-slate-950 rounded-xl border border-slate-800 overflow-hidden h-60 sm:h-72 2xl:h-84 relative">
              <FastenerVisual
                category={formData.category}
                type={activeImageKey}
                className="w-full h-full"
              />
            </div>

            {/* Visual type selector */}
            <div className="grid grid-cols-4 gap-2">
              {(['cadBlueprint', 'isometric', 'crossSection', 'thumbnail'] as const).map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setActiveImageKey(key)}
                  className={`h-12 sm:h-14 rounded-lg border overflow-hidden p-1 transition-all ${
                    activeImageKey === key
                      ? 'border-blue-600 ring-2 ring-blue-500/20 bg-slate-900'
                      : 'border-slate-200 hover:border-slate-400 bg-slate-900/60'
                  }`}
                >
                  <FastenerVisual category={formData.category} type={key} className="w-full h-full" />
                </button>
              ))}
            </div>

            {/* Description Card */}
            <div className="p-3.5 sm:p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-1.5">
              <h4 className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                Engineering Summary
              </h4>
              <p className="text-xs text-slate-700 leading-relaxed">
                {formData.detailedDescription}
              </p>
            </div>
          </div>

          {/* Right Column (7 Cols): Tabs for Specifications, Company Inventory, Fellow Inventory, Suppliers */}
          <div className="lg:col-span-7 2xl:col-span-8 flex flex-col space-y-4 min-w-0">
            {/* Tabs Bar */}
            <div className="border-b border-slate-200 pb-2 shrink-0">
              <div className="flex items-center gap-1.5 p-1 bg-slate-100 rounded-lg overflow-x-auto max-w-full text-xs no-scrollbar">
                <button
                  type="button"
                  onClick={() => setActiveTab('specs')}
                  className={`px-3 py-1.5 rounded-md font-semibold transition-colors shrink-0 ${
                    activeTab === 'specs'
                      ? 'bg-white text-slate-900 shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Specifications
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('inventory')}
                  className={`px-3 py-1.5 rounded-md font-semibold transition-colors shrink-0 ${
                    activeTab === 'inventory'
                      ? 'bg-white text-slate-900 shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Company Inventory
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('fellow')}
                  className={`px-3 py-1.5 rounded-md font-semibold transition-colors shrink-0 ${
                    activeTab === 'fellow'
                      ? 'bg-white text-slate-900 shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Fellow Plant Inventory
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('suppliers')}
                  className={`px-3 py-1.5 rounded-md font-semibold transition-colors shrink-0 flex items-center gap-1.5 ${
                    activeTab === 'suppliers'
                      ? 'bg-white text-slate-900 shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Truck className="w-3.5 h-3.5" />
                  <span>Supplier Directory ({formData.suppliers.length})</span>
                </button>
              </div>
            </div>

            {/* TAB 1: Specifications (Retains Thread Pitch & Size intact!) */}
            {activeTab === 'specs' && (
              <div className="space-y-4 flex-1">
                {/* 5-segment UNSPSC National Item breakdown badge */}
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex justify-center">
                  <NIDBadge nid={formData.id} variant="full" />
                </div>

                {/* Core Parameters Strip - Retains Thread Pitch & Size intact for Company Person */}
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                  <div className="p-3 bg-white rounded-xl border border-slate-200">
                    <span className="text-[10.5px] uppercase font-mono text-slate-400 block mb-1">
                      Regulatory Standard
                    </span>
                    <span className="font-mono font-bold text-slate-900 text-xs">
                      {formData.mainSpecs.standard}
                    </span>
                  </div>

                  <div className="p-3 bg-white rounded-xl border border-slate-200">
                    <span className="text-[10.5px] uppercase font-mono text-slate-400 block mb-1">
                      Thread Pitch & Size
                    </span>
                    <span className="font-mono font-bold text-slate-900 text-xs">
                      {formData.mainSpecs.thread}
                    </span>
                  </div>

                  <div className="p-3 bg-white rounded-xl border border-slate-200">
                    <span className="text-[10.5px] uppercase font-mono text-slate-400 block mb-1">
                      Grade / Strength Class
                    </span>
                    <span className="font-mono font-bold text-slate-900 text-xs">
                      {formData.mainSpecs.gradeOrClass}
                    </span>
                  </div>

                  <div className="p-3 bg-white rounded-xl border border-slate-200">
                    <span className="text-[10.5px] uppercase font-mono text-slate-400 block mb-1">
                      Metallurgy Material
                    </span>
                    <span className="font-medium text-slate-900 text-xs">
                      {formData.mainSpecs.material}
                    </span>
                  </div>

                  <div className="p-3 bg-white rounded-xl border border-slate-200">
                    <span className="text-[10.5px] uppercase font-mono text-slate-400 block mb-1">
                      Protective Finish / Coating
                    </span>
                    <span className="font-medium text-slate-900 text-xs">
                      {formData.mainSpecs.finish}
                    </span>
                  </div>

                  <div className="p-3 bg-white rounded-xl border border-slate-200">
                    <span className="text-[10.5px] uppercase font-mono text-slate-400 block mb-1">
                      Fastener Category Family
                    </span>
                    <span className="font-semibold text-slate-900 text-xs">
                      {formData.category}
                    </span>
                  </div>
                </div>

                {/* Detailed Specifications Table */}
                <div className="rounded-xl border border-slate-200 overflow-hidden bg-white">
                  <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between text-xs font-semibold text-slate-700">
                    <span>Technical Standard Attributes</span>
                    <span className="font-mono text-slate-400 text-[11px]">
                      {Object.keys(formData.detailedSpecs).length} Attributes
                    </span>
                  </div>

                  <table className="w-full text-xs">
                    <tbody className="divide-y divide-slate-100">
                      {Object.entries(formData.detailedSpecs).map(([specKey, specVal]) => (
                        <tr key={specKey} className="hover:bg-slate-50/50">
                          <td className="py-2.5 px-4 font-medium text-slate-600 w-2/5">
                            {specKey}
                          </td>
                          <td className="py-2 px-4 font-mono text-slate-900 tabular-nums">
                            {specVal}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* TAB 2: Company Inventory */}
            {activeTab === 'inventory' && (
              <div className="space-y-4 flex-1">
                {/* Identification Strip */}
                <div className="p-3 bg-purple-50/60 rounded-lg border border-purple-200 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <Building className="w-4 h-4 text-purple-600" />
                    <span className="text-slate-600">Enterprise Code:</span>
                    <strong className="font-mono text-purple-900 font-bold">
                      {formData.companyCode || 'CPSE-BHEL-01'}
                    </strong>
                  </div>
                  <span className="font-mono text-slate-500 text-[11px]">
                    Master NID: {formData.id}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="p-4 bg-slate-50 rounded-xl border border-slate-200">
                    <p className="text-[11px] text-slate-500 uppercase tracking-wider font-semibold">Available Stock</p>
                    <p className="text-2xl font-bold font-mono text-slate-900 tabular-nums mt-0.5">
                      {formData.companyInventory.inStock.toLocaleString()}{' '}
                      <span className="text-xs font-normal text-slate-500">pcs</span>
                    </p>
                    <p className="text-[11px] text-slate-500 mt-1">
                      Reserved: <span className="font-mono">{formData.companyInventory.reserved.toLocaleString()} pcs</span>
                    </p>
                  </div>

                  <div className="p-4 bg-slate-50 rounded-xl border border-slate-200">
                    <p className="text-[11px] text-slate-500 uppercase tracking-wider font-semibold">GeM Contract Unit Cost</p>
                    <p className="text-2xl font-bold font-mono text-slate-900 tabular-nums mt-0.5">
                      ₹{formData.companyInventory.unitCost.toFixed(2)}{' '}
                      <span className="text-xs font-normal text-slate-500">/ unit</span>
                    </p>
                    <p className="text-[11px] text-slate-500 mt-1">
                      Reorder Threshold: <span className="font-mono">{formData.companyInventory.reorderPoint.toLocaleString()}</span>
                    </p>
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200 divide-y divide-slate-100 text-xs bg-white">
                  <div className="p-3 flex items-center justify-between">
                    <span className="text-slate-500">Assigned Facility:</span>
                    <span className="font-semibold text-slate-900">{formData.companyInventory.facilityName}</span>
                  </div>
                  <div className="p-3 flex items-center justify-between">
                    <span className="text-slate-500">Warehouse Storage Bin:</span>
                    <span className="font-mono font-medium text-blue-700 bg-blue-50 px-2 py-0.5 rounded">
                      {formData.companyInventory.binLocation}
                    </span>
                  </div>
                  <div className="p-3 flex items-center justify-between">
                    <span className="text-slate-500">Last Stock Audit:</span>
                    <span className="font-mono text-slate-700">{formData.companyInventory.lastRestocked}</span>
                  </div>
                </div>

                {/* Stock Allocation Form (For Engineers/Company Persons) */}
                <form onSubmit={handleReserveStock} className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                  <div className="flex-1 min-w-0">
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                      Reserve Stock for Work Order Requisition
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={formData.companyInventory.inStock}
                      value={reserveQty}
                      onChange={(e) => setReserveQty(Number(e.target.value))}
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
            )}

            {/* TAB 3: Fellow Plant Inventory */}
            {activeTab === 'fellow' && (
              <div className="space-y-3 flex-1">
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs text-slate-600 flex items-center justify-between">
                  <span>Multi-Facility Verified Inventory Reserves</span>
                  <span className="font-mono font-bold text-slate-900">
                    {formData.fellowInventory.reduce((acc, loc) => acc + loc.stockQty, 0).toLocaleString()} Total Units
                  </span>
                </div>

                {formData.fellowInventory.length === 0 ? (
                  <div className="p-8 text-center text-slate-400 text-xs">
                    No fellow plant inventory records mapped.
                  </div>
                ) : (
                  formData.fellowInventory.map((loc) => (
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
                        <button
                          type="button"
                          onClick={() => handleRequestTransfer(loc.facilityName, Math.min(500, loc.stockQty))}
                          className="mt-1 px-3 py-1 text-[11px] font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 rounded transition-colors whitespace-nowrap"
                        >
                          Request Transfer
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}

            {/* TAB 4: Supplier Directory */}
            {activeTab === 'suppliers' && (
              <div className="space-y-3 flex-1">
                {formData.suppliers.length === 0 ? (
                  <div className="p-8 text-center text-slate-400 text-xs">
                    No verified suppliers linked to this NID.
                  </div>
                ) : (
                  formData.suppliers.map((sup) => (
                    <div
                      key={sup.id}
                      className="p-3.5 rounded-xl border border-slate-200 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <h4 className="text-xs font-semibold text-slate-900">{sup.name}</h4>
                          <span className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-purple-50 text-purple-700 border border-purple-200">
                            {sup.catalogRef}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500 mt-0.5 flex items-center gap-1">
                          <MapPin className="w-3 h-3 text-slate-400" />
                          <span>{sup.location}</span>
                          <span className="mx-1">·</span>
                          <ShieldCheck className="w-3 h-3 text-emerald-600" />
                          <span className="text-emerald-700 font-medium">
                            {sup.certifications.join(', ')}
                          </span>
                        </p>
                      </div>

                      <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                        <div className="text-right">
                          <p className="font-mono text-xs font-bold text-slate-900 tabular-nums">
                            ₹{sup.unitPrice.toFixed(2)}{' '}
                            <span className="text-[10px] font-normal text-slate-500">/ pc</span>
                          </p>
                          <p className="text-[10px] text-slate-500">
                            MOQ: {sup.moq.toLocaleString()} · {sup.leadTimeDays}d lead
                          </p>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        </div>

        {/* Footer Bar */}
        <div className="px-4 py-3 sm:px-6 2xl:px-8 border-t border-slate-200 bg-slate-50/90 flex items-center justify-between gap-3 shrink-0">
          <div className="text-xs text-slate-500">
            <span>National Item Database Normalized Fastener Profile (Company User)</span>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
