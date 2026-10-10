import React, { useState } from 'react';
import { MapPin, Plus, ShieldCheck, Trash2, Truck } from 'lucide-react';
import { SupplierOption } from '../../types';

export interface NewSupplierData {
  name: string;
  location: string;
  unitPrice: number;
  moq: number;
  leadTimeDays: number;
  catalogRef: string;
  reliabilityScore: number;
}

interface SuppliersTabProps {
  suppliers: SupplierOption[];
  manage: boolean;
  emptyHint: string;
  onAddSupplier: (data: NewSupplierData) => void;
  onRemoveSupplier: (supplierId: string) => void;
}

export const SuppliersTab: React.FC<SuppliersTabProps> = ({
  suppliers,
  manage,
  emptyHint,
  onAddSupplier,
  onRemoveSupplier,
}) => {
  const [isAdding, setIsAdding] = useState(false);
  const [name, setName] = useState('');
  const [location, setLocation] = useState('');
  const [price, setPrice] = useState('');
  const [moq, setMoq] = useState('500');
  const [lead, setLead] = useState('5');
  const [ref, setRef] = useState('');
  const [score, setScore] = useState('95');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onAddSupplier({
      name: name.trim(),
      location: location.trim() || 'Industrial Estate, India',
      unitPrice: parseFloat(price) || 16.5,
      moq: parseInt(moq) || 500,
      leadTimeDays: parseInt(lead) || 5,
      catalogRef: ref.trim() || `CAT-${Math.floor(1000 + Math.random() * 9000)}`,
      reliabilityScore: parseFloat(score) || 95,
    });
    setIsAdding(false);
    setName('');
    setLocation('');
    setPrice('');
    setMoq('500');
    setLead('5');
    setRef('');
    setScore('95');
  };

  return (
    <div className="space-y-3 flex-1">
      {manage && (
        <div className="p-3 bg-purple-50/70 border border-purple-200 rounded-xl flex items-center justify-between gap-2 text-xs">
          <div>
            <h5 className="font-bold text-purple-950">Approved Supplier Registry</h5>
            <p className="text-[11px] text-purple-700">
              Main Admin can add new verified suppliers or remove existing sources.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setIsAdding(!isAdding)}
            className="px-3 py-1.5 text-xs font-semibold text-white bg-purple-700 hover:bg-purple-800 rounded-lg transition-colors flex items-center gap-1 shadow-2xs shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{isAdding ? 'Cancel Form' : 'Add Supplier'}</span>
          </button>
        </div>
      )}

      {manage && isAdding && (
        <form
          onSubmit={handleSubmit}
          className="p-4 bg-white rounded-xl border-2 border-purple-300 shadow-sm space-y-3 animate-in fade-in text-xs"
        >
          <h5 className="font-bold text-slate-900 text-xs flex items-center gap-1.5">
            <Truck className="w-4 h-4 text-purple-700" />
            <span>Add Approved Supplier Record</span>
          </h5>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">Supplier / Vendor Name *</label>
              <input
                type="text"
                required
                placeholder="e.g. Apex Fasteners International"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md bg-white focus:outline-hidden focus:border-purple-600"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">Manufacturing Location</label>
              <input
                type="text"
                placeholder="e.g. Pune Industrial Zone, Maharashtra"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md bg-white focus:outline-hidden"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">GeM Contract Unit Price (₹)</label>
              <input
                type="number"
                step="0.01"
                placeholder="18.50"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md bg-white focus:outline-hidden font-mono"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">Minimum Order Quantity (MOQ)</label>
              <input
                type="number"
                value={moq}
                onChange={(e) => setMoq(e.target.value)}
                className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md bg-white focus:outline-hidden font-mono"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">Lead Time (Days)</label>
              <input
                type="number"
                value={lead}
                onChange={(e) => setLead(e.target.value)}
                className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md bg-white focus:outline-hidden font-mono"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">Quality / Compliance Score (%)</label>
              <input
                type="number"
                min="50"
                max="100"
                value={score}
                onChange={(e) => setScore(e.target.value)}
                className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md bg-white focus:outline-hidden font-mono"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">Vendor Catalog Part Number</label>
              <input
                type="text"
                placeholder="e.g. AF-M12-88-ZINC"
                value={ref}
                onChange={(e) => setRef(e.target.value)}
                className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md bg-white focus:outline-hidden font-mono"
              />
            </div>
          </div>
          <div className="flex items-center justify-end gap-2 pt-1 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsAdding(false)}
              className="px-3 py-1.5 font-medium text-slate-600 hover:text-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-1.5 bg-purple-700 hover:bg-purple-800 text-white font-semibold rounded-md shadow-2xs"
            >
              Save Approved Supplier
            </button>
          </div>
        </form>
      )}

      {suppliers.length === 0 ? (
        <div className="p-8 text-center text-slate-400 text-xs">{emptyHint}</div>
      ) : (
        suppliers.map((sup) => (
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
                <span className="text-emerald-700 font-medium">{sup.certifications.join(', ')}</span>
              </p>
            </div>
            <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
              <div className="text-right">
                <p className="font-mono text-xs font-bold text-slate-900 tabular-nums">
                  ₹{sup.unitPrice.toFixed(2)} <span className="text-[10px] font-normal text-slate-500">/ pc</span>
                </p>
                <p className="text-[10px] text-slate-500">
                  MOQ: {sup.moq.toLocaleString()} · {sup.leadTimeDays}d lead
                </p>
              </div>
              {manage && (
                <button
                  type="button"
                  onClick={() => onRemoveSupplier(sup.id)}
                  className="p-1.5 text-slate-300 hover:text-red-600 transition-colors"
                  title="Remove supplier"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        ))
      )}
    </div>
  );
};
