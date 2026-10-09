import React, { useState, useEffect, useRef } from 'react';
import { FastenerItem, SupplierOption } from '../../types';
import { FastenerVisual } from '../FastenerVisual';
import { NIDBadge } from '../NIDBadge';
import {
  X,
  CheckCircle,
  Edit2,
  Trash2,
  Save,
  RotateCcw,
  Plus,
  AlertTriangle,
  Sparkles,
  Truck,
  MapPin,
  ShieldCheck,
} from 'lucide-react';

export interface AdminItemDrawerProps {
  item: FastenerItem | null;
  isOpen: boolean;
  onClose: () => void;
  initialMode?: 'view' | 'edit';
  initialTab?: 'specs' | 'inventory' | 'fellow' | 'suppliers';
  onSaveItem?: (updatedItem: FastenerItem) => void;
  onDeleteItem?: (item: FastenerItem) => void;
}

export const AdminItemDrawer: React.FC<AdminItemDrawerProps> = ({
  item,
  isOpen,
  onClose,
  initialMode = 'view',
  initialTab = 'specs',
  onSaveItem,
  onDeleteItem,
}) => {
  // Mode state: 'view' vs 'edit'
  const [isEditing, setIsEditing] = useState<boolean>(false);
  const [formData, setFormData] = useState<FastenerItem | null>(null);

  // Tab & visual controls (Admin does not have company inventory tab)
  const [activeTab, setActiveTab] = useState<'specs' | 'fellow' | 'suppliers'>('specs');
  const [activeImageKey, setActiveImageKey] = useState<'cadBlueprint' | 'isometric' | 'crossSection' | 'thumbnail'>('cadBlueprint');

  const [actionNotice, setActionNotice] = useState<string | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  // Custom spec addition in edit mode
  const [newSpecKey, setNewSpecKey] = useState('');
  const [newSpecValue, setNewSpecValue] = useState('');

  // Supplier addition state
  const [isAddingSupplier, setIsAddingSupplier] = useState(false);
  const [newSupName, setNewSupName] = useState('');
  const [newSupLocation, setNewSupLocation] = useState('');
  const [newSupPrice, setNewSupPrice] = useState('');
  const [newSupMOQ, setNewSupMOQ] = useState('500');
  const [newSupLead, setNewSupLead] = useState('5');
  const [newSupRef, setNewSupRef] = useState('');
  const [newSupScore, setNewSupScore] = useState('95');

  const prevItemIdRef = useRef<string | null>(null);
  const prevIsOpenRef = useRef<boolean>(false);

  useEffect(() => {
    if (!isOpen || !item) {
      if (prevIsOpenRef.current) {
        setIsEditing(false);
        setShowDeleteConfirm(false);
        setIsAddingSupplier(false);
      }
      prevIsOpenRef.current = isOpen;
      prevItemIdRef.current = item?.id || null;
      return;
    }

    const isNewlyOpened = !prevIsOpenRef.current && isOpen;
    const isNewItem = prevItemIdRef.current !== item.id;

    if (isNewlyOpened || isNewItem) {
      setFormData(JSON.parse(JSON.stringify(item)));
      setIsEditing(initialMode === 'edit');
      setShowDeleteConfirm(false);
      setIsAddingSupplier(false);
      const targetTab = initialTab === 'fellow' || initialTab === 'suppliers' ? initialTab : 'specs';
      setActiveTab(targetTab);
    } else {
      setFormData((prev) => (prev ? { ...prev, ...item } : JSON.parse(JSON.stringify(item))));
    }

    prevIsOpenRef.current = isOpen;
    prevItemIdRef.current = item.id;
  }, [item, initialMode, initialTab, isOpen]);

  if (!isOpen || !item || !formData) return null;

  const showFeedback = (msg: string) => {
    setActionNotice(msg);
    setTimeout(() => setActionNotice(null), 4000);
  };

  const handleInputChange = (field: keyof FastenerItem, value: any) => {
    setFormData((prev) => (prev ? { ...prev, [field]: value } : prev));
  };

  const handleMainSpecChange = (specKey: keyof FastenerItem['mainSpecs'], value: string) => {
    setFormData((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        mainSpecs: {
          ...prev.mainSpecs,
          [specKey]: value,
        },
      };
    });
  };

  const handleDetailedSpecChange = (specKey: string, value: string) => {
    setFormData((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        detailedSpecs: {
          ...prev.detailedSpecs,
          [specKey]: value,
        },
      };
    });
  };

  const handleRemoveDetailedSpec = (specKey: string) => {
    setFormData((prev) => {
      if (!prev) return prev;
      const nextSpecs = { ...prev.detailedSpecs };
      delete nextSpecs[specKey];
      return {
        ...prev,
        detailedSpecs: nextSpecs,
      };
    });
  };

  const handleAddDetailedSpec = () => {
    if (!newSpecKey.trim() || !newSpecValue.trim()) return;
    setFormData((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        detailedSpecs: {
          ...prev.detailedSpecs,
          [newSpecKey.trim()]: newSpecValue.trim(),
        },
      };
    });
    setNewSpecKey('');
    setNewSpecValue('');
  };

  const handleRemoveSupplier = (supplierId: string) => {
    if (!formData) return;
    const target = formData.suppliers.find((s) => s.id === supplierId);
    const updatedSuppliers = formData.suppliers.filter((s) => s.id !== supplierId);
    const updatedForm = { ...formData, suppliers: updatedSuppliers };
    setFormData(updatedForm);
    if (onSaveItem) {
      onSaveItem(updatedForm);
    }
    showFeedback(`Removed supplier ${target ? `"${target.name}"` : ''} from directory.`);
  };

  const handleAddSupplier = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSupName.trim() || !formData) return;
    const newSup: SupplierOption = {
      id: `sup-${Date.now()}`,
      name: newSupName.trim(),
      location: newSupLocation.trim() || 'Industrial Estate, India',
      unitPrice: parseFloat(newSupPrice) || 16.5,
      moq: parseInt(newSupMOQ) || 500,
      currency: 'INR',
      leadTimeDays: parseInt(newSupLead) || 5,
      certifications: ['ISO 9001:2015', 'GeM Verified'],
      reliabilityScore: (parseFloat(newSupScore) || 95) / 100,
      catalogRef: newSupRef.trim() || `CAT-${Math.floor(1000 + Math.random() * 9000)}`,
    };
    const updatedSuppliers = [...formData.suppliers, newSup];
    const updatedForm = { ...formData, suppliers: updatedSuppliers };
    setFormData(updatedForm);
    if (onSaveItem) {
      onSaveItem(updatedForm);
    }
    setIsAddingSupplier(false);
    setNewSupName('');
    setNewSupLocation('');
    setNewSupPrice('');
    setNewSupMOQ('500');
    setNewSupLead('5');
    setNewSupRef('');
    setNewSupScore('95');
    showFeedback(`Added supplier "${newSup.name}" to directory.`);
  };

  const handleSaveDirectlyInDrawer = () => {
    if (!formData) return;
    if (onSaveItem) {
      onSaveItem(formData);
    }
    setIsEditing(false);
    showFeedback(`Saved changes for [${formData.id}].`);
  };

  const handleDiscardChanges = () => {
    setFormData(JSON.parse(JSON.stringify(item)));
    setIsEditing(false);
    showFeedback('Discarded changes.');
  };

  const handleConfirmDelete = () => {
    if (onDeleteItem && formData) {
      onDeleteItem(formData);
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-3 md:p-4 lg:p-5 2xl:p-6 bg-slate-950/75 backdrop-blur-xs overflow-hidden">
      {/* Centered Expansive Dialog with In-Drawer Editing */}
      <div className="w-[96vw] max-w-[1720px] h-[92vh] max-h-[95vh] bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col my-auto transition-all">
        {/* Header Bar */}
        <div className="px-4 py-3 sm:px-6 sm:py-3.5 2xl:px-8 border-b border-slate-200 bg-slate-50/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0">
          <div className="min-w-0 pr-2 sm:pr-4">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mb-1">
              <NIDBadge nid={formData.id} variant="compact" />
              <span aria-hidden="true">·</span>

              <span className="font-mono text-purple-700 bg-purple-50 px-2 py-0.5 rounded border border-purple-200 font-semibold">
                Main Admin Master Registry
              </span>

              <span aria-hidden="true">·</span>
              <span className="font-semibold text-slate-800">{formData.category}</span>
            </div>

            {/* Editable or Displayed Item Title */}
            {isEditing ? (
              <div className="flex items-center gap-2 pt-0.5">
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => handleInputChange('name', e.target.value)}
                  className="w-full text-base sm:text-lg font-bold text-slate-900 border border-blue-400 rounded-md px-2.5 py-1 bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 font-sans"
                  placeholder="Item standard nomenclature name..."
                />
              </div>
            ) : (
              <h2 className="text-base sm:text-lg font-bold text-slate-900 truncate tracking-tight">
                {formData.name}
              </h2>
            )}
          </div>

          {/* Header Action Buttons for Admin */}
          <div className="flex items-center gap-2 self-end sm:self-auto shrink-0">
            {onDeleteItem && (
              <button
                type="button"
                onClick={() => setShowDeleteConfirm(true)}
                className="px-3 py-1.5 text-xs font-semibold text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 rounded-lg transition-colors flex items-center gap-1.5 shadow-2xs"
                title="Remove Item from catalog"
              >
                <Trash2 className="w-3.5 h-3.5 text-red-600" />
                <span>Remove Item</span>
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-200/60 transition-colors ml-1"
              aria-label="Close dialog"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Delete Confirmation Alert Banner */}
        {showDeleteConfirm && (
          <div className="p-3 bg-red-50 border-b border-red-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs animate-in slide-in-from-top-2">
            <div className="flex items-center gap-2 text-red-900">
              <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
              <span>
                <strong>Warning:</strong> Are you sure you want to remove <strong>{formData.id}</strong>? This action removes it from the catalog.
              </span>
            </div>
            <div className="flex items-center gap-2 self-end sm:self-auto">
              <button
                type="button"
                onClick={() => setShowDeleteConfirm(false)}
                className="px-3 py-1 font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="px-3 py-1 font-semibold text-white bg-red-600 hover:bg-red-700 rounded-md shadow-2xs"
              >
                Yes, Remove Item
              </button>
            </div>
          </div>
        )}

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

            {/* Description Card (Editable or View) */}
            <div className="p-3.5 sm:p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-1.5">
              <h4 className="text-[11px] font-bold text-slate-500 uppercase tracking-wider flex items-center justify-between">
                <span>Engineering Summary</span>
                {isEditing && <span className="text-blue-600 font-normal">Editable</span>}
              </h4>

              {isEditing ? (
                <textarea
                  rows={4}
                  value={formData.detailedDescription}
                  onChange={(e) => handleInputChange('detailedDescription', e.target.value)}
                  className="w-full p-2.5 text-xs bg-white border border-slate-300 rounded-lg focus:outline-hidden focus:ring-1 focus:ring-blue-500 text-slate-800 leading-relaxed font-sans"
                  placeholder="Enter detailed engineering summary..."
                />
              ) : (
                <p className="text-xs text-slate-700 leading-relaxed">
                  {formData.detailedDescription}
                </p>
              )}
            </div>
          </div>

          {/* Right Column (7 Cols): Tabs for Specifications, Fellow Inventory, Suppliers */}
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
                  Specifications {isEditing ? '(Edit Specs)' : ''}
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
                  <span className="text-[10px] px-1.5 py-0.2 rounded-full font-bold bg-purple-100 text-purple-800 border border-purple-200">
                    Manage
                  </span>
                </button>
              </div>
            </div>

            {/* TAB 1: Specifications */}
            {activeTab === 'specs' && (
              <div className="space-y-4 flex-1">
                {/* 5-segment UNSPSC National Item breakdown badge */}
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex justify-center">
                  <NIDBadge nid={formData.id} variant="full" />
                </div>

                {/* Core Parameters Strip - "Thread Pitch & Size" removed for Admin */}
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                  <div className="p-3 bg-white rounded-xl border border-slate-200">
                    <span className="text-[10.5px] uppercase font-mono text-slate-400 block mb-1">
                      Regulatory Standard
                    </span>
                    {isEditing ? (
                      <input
                        type="text"
                        value={formData.mainSpecs.standard}
                        onChange={(e) => handleMainSpecChange('standard', e.target.value)}
                        className="w-full px-2 py-1 text-xs border border-blue-300 rounded font-mono font-bold text-slate-900 bg-white"
                      />
                    ) : (
                      <span className="font-mono font-bold text-slate-900 text-xs">
                        {formData.mainSpecs.standard}
                      </span>
                    )}
                  </div>

                  <div className="p-3 bg-white rounded-xl border border-slate-200">
                    <span className="text-[10.5px] uppercase font-mono text-slate-400 block mb-1">
                      Grade / Strength Class
                    </span>
                    {isEditing ? (
                      <input
                        type="text"
                        value={formData.mainSpecs.gradeOrClass}
                        onChange={(e) => handleMainSpecChange('gradeOrClass', e.target.value)}
                        className="w-full px-2 py-1 text-xs border border-blue-300 rounded font-mono font-bold text-slate-900 bg-white"
                      />
                    ) : (
                      <span className="font-mono font-bold text-slate-900 text-xs">
                        {formData.mainSpecs.gradeOrClass}
                      </span>
                    )}
                  </div>

                  <div className="p-3 bg-white rounded-xl border border-slate-200">
                    <span className="text-[10.5px] uppercase font-mono text-slate-400 block mb-1">
                      Metallurgy Material
                    </span>
                    {isEditing ? (
                      <input
                        type="text"
                        value={formData.mainSpecs.material}
                        onChange={(e) => handleMainSpecChange('material', e.target.value)}
                        className="w-full px-2 py-1 text-xs border border-blue-300 rounded text-slate-900 font-medium bg-white"
                      />
                    ) : (
                      <span className="font-medium text-slate-900 text-xs">
                        {formData.mainSpecs.material}
                      </span>
                    )}
                  </div>

                  <div className="p-3 bg-white rounded-xl border border-slate-200">
                    <span className="text-[10.5px] uppercase font-mono text-slate-400 block mb-1">
                      Protective Finish / Coating
                    </span>
                    {isEditing ? (
                      <input
                        type="text"
                        value={formData.mainSpecs.finish}
                        onChange={(e) => handleMainSpecChange('finish', e.target.value)}
                        className="w-full px-2 py-1 text-xs border border-blue-300 rounded text-slate-900 font-medium bg-white"
                      />
                    ) : (
                      <span className="font-medium text-slate-900 text-xs">
                        {formData.mainSpecs.finish}
                      </span>
                    )}
                  </div>

                  <div className="p-3 bg-white rounded-xl border border-slate-200">
                    <span className="text-[10.5px] uppercase font-mono text-slate-400 block mb-1">
                      Fastener Category Family
                    </span>
                    {isEditing ? (
                      <select
                        value={formData.category}
                        onChange={(e) => handleInputChange('category', e.target.value as any)}
                        className="w-full px-2 py-1 text-xs border border-blue-300 rounded font-medium text-slate-900 bg-white"
                      >
                        <option value="Bolts">Bolts</option>
                        <option value="Nuts">Nuts</option>
                        <option value="Screws">Screws</option>
                        <option value="Washers">Washers</option>
                        <option value="Pins">Pins</option>
                      </select>
                    ) : (
                      <span className="font-semibold text-slate-900 text-xs">
                        {formData.category}
                      </span>
                    )}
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
                            {isEditing ? (
                              <div className="flex items-center gap-2">
                                <input
                                  type="text"
                                  value={specVal}
                                  onChange={(e) => handleDetailedSpecChange(specKey, e.target.value)}
                                  className="flex-1 px-2 py-1 text-xs border border-slate-200 rounded font-mono bg-white focus:outline-hidden focus:border-blue-500"
                                />
                                <button
                                  type="button"
                                  onClick={() => handleRemoveDetailedSpec(specKey)}
                                  className="p-1 text-slate-300 hover:text-red-600 transition-colors"
                                  title="Remove attribute"
                                >
                                  <X className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            ) : (
                              specVal
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>

                  {/* Add New Specification Row in Edit Mode */}
                  {isEditing && (
                    <div className="p-3 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row items-stretch sm:items-center gap-2 text-xs">
                      <input
                        type="text"
                        placeholder="New Spec Key (e.g. Hardness Rating)..."
                        value={newSpecKey}
                        onChange={(e) => setNewSpecKey(e.target.value)}
                        className="flex-1 px-2.5 py-1.5 border border-slate-300 rounded-md bg-white focus:outline-hidden"
                      />
                      <input
                        type="text"
                        placeholder="Value (e.g. HRC 32-39)..."
                        value={newSpecValue}
                        onChange={(e) => setNewSpecValue(e.target.value)}
                        className="flex-1 px-2.5 py-1.5 border border-slate-300 rounded-md bg-white focus:outline-hidden font-mono"
                      />
                      <button
                        type="button"
                        onClick={handleAddDetailedSpec}
                        className="px-3 py-1.5 bg-blue-600 text-white font-semibold rounded-md hover:bg-blue-700 flex items-center justify-center gap-1 transition-colors"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* TAB 2: Fellow Plant Inventory (Admin View: Verified Plant Reserves) */}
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
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}

            {/* TAB 3: Supplier Directory (Main Admin can Add or Remove Suppliers) */}
            {activeTab === 'suppliers' && (
              <div className="space-y-3 flex-1">
                {/* Admin Supplier Management Toolbar */}
                <div className="p-3 bg-purple-50/70 border border-purple-200 rounded-xl flex items-center justify-between gap-2 text-xs">
                  <div>
                    <h5 className="font-bold text-purple-950">Approved Supplier Registry</h5>
                    <p className="text-[11px] text-purple-700">
                      Main Admin can add new verified suppliers or remove existing sources.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setIsAddingSupplier(!isAddingSupplier)}
                    className="px-3 py-1.5 text-xs font-semibold text-white bg-purple-700 hover:bg-purple-800 rounded-lg transition-colors flex items-center gap-1 shadow-2xs shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{isAddingSupplier ? 'Cancel Form' : 'Add Supplier'}</span>
                  </button>
                </div>

                {/* Inline Add Supplier Form */}
                {isAddingSupplier && (
                  <form onSubmit={handleAddSupplier} className="p-4 bg-white rounded-xl border-2 border-purple-300 shadow-sm space-y-3 animate-in fade-in text-xs">
                    <h5 className="font-bold text-slate-900 text-xs flex items-center gap-1.5">
                      <Truck className="w-4 h-4 text-purple-700" />
                      <span>Add Approved Supplier Record</span>
                    </h5>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                          Supplier / Vendor Name *
                        </label>
                        <input
                          type="text"
                          required
                          placeholder="e.g. Apex Fasteners International"
                          value={newSupName}
                          onChange={(e) => setNewSupName(e.target.value)}
                          className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md bg-white focus:outline-hidden focus:border-purple-600"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                          Manufacturing Location
                        </label>
                        <input
                          type="text"
                          placeholder="e.g. Pune Industrial Zone, Maharashtra"
                          value={newSupLocation}
                          onChange={(e) => setNewSupLocation(e.target.value)}
                          className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md bg-white focus:outline-hidden"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                          GeM Contract Unit Price (₹)
                        </label>
                        <input
                          type="number"
                          step="0.01"
                          placeholder="18.50"
                          value={newSupPrice}
                          onChange={(e) => setNewSupPrice(e.target.value)}
                          className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md bg-white focus:outline-hidden font-mono"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                          Minimum Order Quantity (MOQ)
                        </label>
                        <input
                          type="number"
                          value={newSupMOQ}
                          onChange={(e) => setNewSupMOQ(e.target.value)}
                          className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md bg-white focus:outline-hidden font-mono"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                          Lead Time (Days)
                        </label>
                        <input
                          type="number"
                          value={newSupLead}
                          onChange={(e) => setNewSupLead(e.target.value)}
                          className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md bg-white focus:outline-hidden font-mono"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                          Quality / Compliance Score (%)
                        </label>
                        <input
                          type="number"
                          min="50"
                          max="100"
                          value={newSupScore}
                          onChange={(e) => setNewSupScore(e.target.value)}
                          className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md bg-white focus:outline-hidden font-mono"
                        />
                      </div>

                      <div className="sm:col-span-2">
                        <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                          Vendor Catalog Part Number
                        </label>
                        <input
                          type="text"
                          placeholder="e.g. AF-M12-88-ZINC"
                          value={newSupRef}
                          onChange={(e) => setNewSupRef(e.target.value)}
                          className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md bg-white focus:outline-hidden font-mono"
                        />
                      </div>
                    </div>

                    <div className="flex items-center justify-end gap-2 pt-1 border-t border-slate-100">
                      <button
                        type="button"
                        onClick={() => setIsAddingSupplier(false)}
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

                {/* Supplier list */}
                {formData.suppliers.length === 0 ? (
                  <div className="p-8 text-center text-slate-400 text-xs">
                    No verified suppliers linked to this NID. Use "Add Supplier" above to add one.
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

                        {/* Admin Remove Supplier Button */}
                        <button
                          type="button"
                          onClick={() => handleRemoveSupplier(sup.id)}
                          className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                          title={`Remove ${sup.name}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        </div>

        {/* Footer Bar */}
        <div className="px-4 py-3 sm:px-6 2xl:px-8 border-t border-slate-200 bg-slate-50/90 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0">
          <div className="text-xs text-slate-500 flex items-center gap-2">
            {isEditing ? (
              <span className="flex items-center gap-1 text-purple-700 font-medium">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Main Admin direct in-drawer editing</span>
              </span>
            ) : (
              <span>National Item Database Normalized Fastener Profile (Admin Master)</span>
            )}
          </div>

          <div className="flex items-center gap-2">
            {isEditing ? (
              <>
                <button
                  type="button"
                  onClick={handleDiscardChanges}
                  className="px-3.5 py-1.5 text-xs font-medium text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 rounded-lg transition-colors flex items-center gap-1.5 shadow-2xs"
                  title="Discard modifications"
                >
                  <RotateCcw className="w-3.5 h-3.5 text-slate-500" />
                  <span>Discard</span>
                </button>

                <button
                  type="button"
                  onClick={handleSaveDirectlyInDrawer}
                  className="px-4 py-1.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors flex items-center gap-1.5 shadow-2xs active:scale-95"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Save Changes</span>
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => setIsEditing(true)}
                className="px-3.5 py-1.5 text-xs font-semibold text-purple-800 bg-purple-50 hover:bg-purple-100 border border-purple-200 rounded-lg transition-colors flex items-center gap-1.5 shadow-2xs"
                title="Enable direct editing inside Item Drawer"
              >
                <Edit2 className="w-3.5 h-3.5 text-purple-700" />
                <span>Edit in Drawer</span>
              </button>
            )}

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
    </div>
  );
};
