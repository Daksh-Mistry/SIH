import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Building2,
  CheckCircle,
  Edit2,
  RotateCcw,
  Save,
  Sparkles,
  Trash2,
  Truck,
  X,
} from 'lucide-react';
import { FastenerItem, SupplierOption, UserRole, ensureSpecModel, getEffectiveVariants } from '../types';
import { FastenerVisual } from './FastenerVisual';
import { NIDBadge } from './NIDBadge';
import { CAPABILITIES, DrawerTab } from './itemDrawer/roleCapabilities';
import { SpecsTab } from './itemDrawer/SpecsTab';
import { InventoryTab } from './itemDrawer/InventoryTab';
import { FellowTab } from './itemDrawer/FellowTab';
import { NewSupplierData, SuppliersTab } from './itemDrawer/SuppliersTab';

export interface ItemDrawerProps {
  item: FastenerItem | null;
  isOpen: boolean;
  onClose: () => void;
  currentRole: UserRole;
  initialMode?: 'view' | 'edit';
  initialTab?: 'specs' | 'inventory' | 'fellow' | 'suppliers';
  onSaveItem?: (updatedItem: FastenerItem) => void;
  onSaveCompanyInventory?: (updatedItem: FastenerItem) => void;
  onDeleteItem?: (item: FastenerItem) => void;
}

type ImageKey = 'cadBlueprint' | 'isometric' | 'crossSection' | 'thumbnail';

/**
 * Single shared item drawer. All roles render this one component; what
 * each role sees or may change is driven by `roleCapabilities` so a fix
 * or feature in one place applies everywhere, while role-specific
 * blocks (specs editing, inventory editing, supplier management,
 * delete) are switched on per capability.
 */
export const ItemDrawer: React.FC<ItemDrawerProps> = ({
  item,
  isOpen,
  onClose,
  currentRole,
  initialMode = 'view',
  initialTab = 'specs',
  onSaveItem,
  onSaveCompanyInventory,
  onDeleteItem,
}) => {
  const caps = CAPABILITIES[currentRole];

  const [formData, setFormData] = useState<FastenerItem | null>(null);
  const [activeTab, setActiveTab] = useState<DrawerTab>('specs');
  const [activeImageKey, setActiveImageKey] = useState<ImageKey>('cadBlueprint');
  const [selectedStandardId, setSelectedStandardId] = useState<string | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [isEditingInventory, setIsEditingInventory] = useState(false);
  const [reserveQty, setReserveQty] = useState(100);
  const [actionNotice, setActionNotice] = useState<string | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const prevItemIdRef = useRef<string | null>(null);
  const prevIsOpenRef = useRef<boolean>(false);

  useEffect(() => {
    if (!isOpen || !item) {
      if (prevIsOpenRef.current) {
        setIsEditing(false);
        setShowDeleteConfirm(false);
        setIsEditingInventory(false);
      }
      prevIsOpenRef.current = isOpen;
      prevItemIdRef.current = item?.id || null;
      return;
    }
    const isNewlyOpened = !prevIsOpenRef.current && isOpen;
    const isNewItem = prevItemIdRef.current !== item.id;
    if (isNewlyOpened || isNewItem) {
      const draft = ensureSpecModel(JSON.parse(JSON.stringify(item)) as FastenerItem);
      setFormData(draft);
      setSelectedStandardId(getEffectiveVariants(draft)[0]?.id ?? null);
      setReserveQty(Math.min(100, Math.max(1, item.companyInventory.inStock ?? 0)));
      setIsEditing(currentRole === 'admin' && initialMode === 'edit');
      setShowDeleteConfirm(false);
      setIsEditingInventory(false);
      setActiveTab(caps.tabs.includes(initialTab) ? initialTab : caps.defaultTab);
    } else {
      setFormData((prev) =>
        prev ? ensureSpecModel({ ...prev, ...item } as FastenerItem) : ensureSpecModel(JSON.parse(JSON.stringify(item)))
      );
    }
    prevIsOpenRef.current = isOpen;
    prevItemIdRef.current = item.id;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [item, initialMode, initialTab, isOpen, currentRole]);

  if (!isOpen || !item || !formData) return null;

  const showFeedback = (msg: string) => {
    setActionNotice(msg);
    setTimeout(() => setActionNotice(null), 4000);
  };

  const updateDraft = (fn: (prev: FastenerItem) => FastenerItem) => {
    setFormData((prev) => (prev ? fn(prev) : prev));
  };

  const handleInputChange = (field: 'name' | 'detailedDescription' | 'category', value: string) => {
    updateDraft((prev) => ({ ...prev, [field]: value }));
  };

  // --- admin direct editing -------------------------------------------
  const handleSaveDirectlyInDrawer = () => {
    if (!formData) return;
    if (onSaveItem) onSaveItem(formData);
    setIsEditing(false);
    showFeedback(`Saved changes for [${formData.id}].`);
  };

  const handleDiscardChanges = () => {
    setFormData(ensureSpecModel(JSON.parse(JSON.stringify(item)) as FastenerItem));
    setSelectedStandardId(getEffectiveVariants(ensureSpecModel(item as FastenerItem))[0]?.id ?? null);
    setIsEditing(false);
    showFeedback('Discarded changes.');
  };

  const handleConfirmDelete = () => {
    if (onDeleteItem && formData) {
      onDeleteItem(formData);
      onClose();
    }
  };

  // --- company inventory (company admin only) ---------------------------
  const handleInventoryChange = (
    field: Exclude<keyof FastenerItem['companyInventory'], 'customFields'>,
    value: string | number
  ) => {
    updateDraft((prev) => {
      const numericFields = ['inStock', 'reserved', 'reorderPoint', 'minOrderQty', 'unitCost'] as const;
      const parsed = (numericFields as readonly string[]).includes(field)
        ? Math.max(0, Number(value) || 0)
        : String(value);
      return { ...prev, companyInventory: { ...prev.companyInventory, [field]: parsed } };
    });
  };

  const handleAddInventoryField = (label: string, value: string, displayAs?: 'card' | 'row') => {
    const cleanLabel = label.trim();
    if (!cleanLabel) {
      showFeedback('Enter a field name first.');
      return;
    }
    updateDraft((prev) => {
      const existing = prev.companyInventory.customFields ?? [];
      if (existing.some((f) => f.label.toLowerCase() === cleanLabel.toLowerCase())) {
        showFeedback(`Field "${cleanLabel}" already exists.`);
        return prev;
      }
      const field = {
        id: `inv-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
        label: cleanLabel,
        value: value ?? '',
        displayAs: displayAs ?? 'row' as const,
      };
      return {
        ...prev,
        companyInventory: { ...prev.companyInventory, customFields: [...existing, field] },
      };
    });
  };

  const handleUpdateInventoryField = (id: string, patch: Partial<{ label: string; value: string }>) => {
    updateDraft((prev) => {
      const existing = prev.companyInventory.customFields ?? [];
      if (patch.label !== undefined) {
        const cleanLabel = patch.label.trim();
        if (
          cleanLabel &&
          existing.some((f) => f.id !== id && f.label.toLowerCase() === cleanLabel.toLowerCase())
        ) {
          showFeedback(`Field "${cleanLabel}" already exists.`);
          return prev;
        }
      }
      return {
        ...prev,
        companyInventory: {
          ...prev.companyInventory,
          customFields: existing.map((f) => (f.id === id ? { ...f, ...patch } : f)),
        },
      };
    });
  };

  const handleRemoveInventoryField = (id: string) => {
    updateDraft((prev) => ({
      ...prev,
      companyInventory: {
        ...prev.companyInventory,
        customFields: (prev.companyInventory.customFields ?? []).filter((f) => f.id !== id),
      },
    }));
  };

  const handleRemoveInventoryCoreField = (
    field: Exclude<keyof FastenerItem['companyInventory'], 'customFields'>
  ) => {
    updateDraft((prev) => {
      const next = { ...prev.companyInventory };
      delete next[field];
      return { ...prev, companyInventory: next };
    });
  };

  const handleRestoreInventoryCoreField = (
    field: Exclude<keyof FastenerItem['companyInventory'], 'customFields'>
  ) => {
    updateDraft((prev) => {
      if (prev.companyInventory[field] !== undefined) return prev;
      const numericFields = ['inStock', 'reserved', 'reorderPoint', 'minOrderQty', 'unitCost'] as const;
      const seed = (numericFields as readonly string[]).includes(field) ? 0 : '';
      return { ...prev, companyInventory: { ...prev.companyInventory, [field]: seed } };
    });
  };

  const handleSaveInventory = () => {
    if (!formData || !item) return;
    const guarded: FastenerItem = {
      ...JSON.parse(JSON.stringify(item)),
      companyInventory: { ...formData.companyInventory },
    };
    (onSaveCompanyInventory ?? onSaveItem)?.(guarded);
    setFormData(guarded);
    setIsEditingInventory(false);
    showFeedback(`Saved company inventory for [${guarded.id}].`);
  };

  const handleDiscardInventory = () => {
    if (!item) return;
    setFormData((prev) => (prev ? { ...prev, companyInventory: { ...item.companyInventory } } : prev));
    setIsEditingInventory(false);
  };

  // --- reserve / transfer (company roles) -------------------------------
  const handleReserveStock = (e: React.FormEvent) => {
    e.preventDefault();
    showFeedback(
      `Reserved ${reserveQty.toLocaleString()} units for Plant Requisition #PR-2026-${Math.floor(
        1000 + Math.random() * 9000
      )}.`
    );
  };

  const handleRequestTransfer = (facilityName: string, qty: number) => {
    showFeedback(`Transfer requisition submitted: ${qty.toLocaleString()} units from ${facilityName}.`);
  };

  // --- suppliers (admin manages, immediate save like before) ------------
  const handleAddSupplier = (data: NewSupplierData) => {
    if (!formData) return;
    const newSup: SupplierOption = {
      id: `sup-${Date.now()}`,
      name: data.name,
      location: data.location,
      unitPrice: data.unitPrice,
      moq: data.moq,
      currency: 'INR',
      leadTimeDays: data.leadTimeDays,
      certifications: ['ISO 9001:2015', 'GeM Verified'],
      reliabilityScore: data.reliabilityScore / 100,
      catalogRef: data.catalogRef,
    };
    const updatedForm = { ...formData, suppliers: [...formData.suppliers, newSup] };
    setFormData(updatedForm);
    if (onSaveItem) onSaveItem(updatedForm);
    showFeedback(`Added supplier "${newSup.name}" to directory.`);
  };

  const handleRemoveSupplier = (supplierId: string) => {
    if (!formData) return;
    const target = formData.suppliers.find((s) => s.id === supplierId);
    const updatedForm = { ...formData, suppliers: formData.suppliers.filter((s) => s.id !== supplierId) };
    setFormData(updatedForm);
    if (onSaveItem) onSaveItem(updatedForm);
    showFeedback(`Removed supplier ${target ? `"${target.name}"` : ''} from directory.`);
  };

  const tabLabel: Record<DrawerTab, string> = {
    specs: 'Specifications',
    inventory: 'Company Inventory',
    fellow: 'Fellow Plant Inventory',
    suppliers: `Supplier Directory (${formData.suppliers.length})`,
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-3 md:p-4 lg:p-5 2xl:p-6 bg-slate-950/75 backdrop-blur-xs overflow-hidden">
      <div className="w-[96vw] max-w-[1720px] h-[92vh] max-h-[95vh] bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col my-auto transition-all">
        {/* Header Bar */}
        <div className="px-4 py-3 sm:px-6 sm:py-3.5 2xl:px-8 border-b border-slate-200 bg-slate-50/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0">
          <div className="min-w-0 pr-2 sm:pr-4">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mb-1">
              <NIDBadge nid={formData.id} variant="compact" />
              <span aria-hidden="true">·</span>
              {caps.headerBadge === 'master' ? (
                <>
                  <span className="font-mono text-purple-700 bg-purple-50 px-2 py-0.5 rounded border border-purple-200 font-semibold">
                    Main Admin Master Registry
                  </span>
                  <span aria-hidden="true">·</span>
                </>
              ) : null}
              <span className="font-semibold text-slate-800">{formData.category}</span>
            </div>

            {caps.canEditIdentity && isEditing ? (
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

            {caps.headerBadge !== 'master' && (
              <div className="mt-1.5 flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-purple-800 bg-purple-50 px-2.5 py-1 rounded-lg border border-purple-200 shadow-2xs">
                  <Building2 className="w-3.5 h-3.5 text-purple-600 shrink-0" />
                  <span>CPSE: {formData.companyCode || 'CPSE-BHEL-01'}</span>
                </span>
              </div>
            )}
          </div>

          <div className="flex items-center gap-2 self-end sm:self-auto shrink-0">
            {caps.canDelete && onDeleteItem && (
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

        {caps.canDelete && showDeleteConfirm && (
          <div className="p-3 bg-red-50 border-b border-red-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs animate-in slide-in-from-top-2">
            <div className="flex items-center gap-2 text-red-900">
              <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
              <span>
                <strong>Warning:</strong> Are you sure you want to remove <strong>{formData.id}</strong>? This action
                removes it from the catalog.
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

        {actionNotice && (
          <div className="mx-4 sm:mx-6 2xl:mx-8 mt-2 p-2.5 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-lg text-xs flex items-center gap-2 shrink-0 animate-in fade-in">
            <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{actionNotice}</span>
          </div>
        )}

        {/* Main Content Layout */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 2xl:p-8 grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 2xl:gap-8 custom-scrollbar">
          {/* Left Column: Technical Visual & CAD Selector */}
          <div className="lg:col-span-5 2xl:col-span-4 space-y-4">
            <div className="bg-slate-950 rounded-xl border border-slate-800 overflow-hidden h-60 sm:h-72 2xl:h-84 relative">
              <FastenerVisual category={formData.category} type={activeImageKey} className="w-full h-full" />
            </div>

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

            <div className="p-3.5 sm:p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-1.5">
              <h4 className="text-[11px] font-bold text-slate-500 uppercase tracking-wider flex items-center justify-between">
                <span>Engineering Summary</span>
                {caps.canEditIdentity && isEditing && <span className="text-blue-600 font-normal">Editable</span>}
              </h4>
              {caps.canEditIdentity && isEditing ? (
                <textarea
                  rows={4}
                  value={formData.detailedDescription}
                  onChange={(e) => handleInputChange('detailedDescription', e.target.value)}
                  className="w-full p-2.5 text-xs bg-white border border-slate-300 rounded-lg focus:outline-hidden focus:ring-1 focus:ring-blue-500 text-slate-800 leading-relaxed font-sans"
                  placeholder="Enter detailed engineering summary..."
                />
              ) : (
                <p className="text-xs text-slate-700 leading-relaxed">{formData.detailedDescription}</p>
              )}
            </div>
          </div>

          {/* Right Column: role-scoped tabs */}
          <div className="lg:col-span-7 2xl:col-span-8 flex flex-col space-y-4 min-w-0">
            <div className="border-b border-slate-200 pb-2 shrink-0">
              <div className="flex items-center gap-1.5 p-1 bg-slate-100 rounded-lg overflow-x-auto max-w-full text-xs no-scrollbar">
                {caps.tabs.map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setActiveTab(tab)}
                    className={`px-3 py-1.5 rounded-md font-semibold transition-colors shrink-0 flex items-center gap-1.5 ${
                      activeTab === tab
                        ? 'bg-white text-slate-900 shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {tab === 'suppliers' && <Truck className="w-3.5 h-3.5" />}
                    <span>
                      {tabLabel[tab]}
                      {tab === 'specs' && caps.canEditSpecs && isEditing ? ' (Edit Specs)' : ''}
                    </span>
                    {tab === 'suppliers' && caps.canManageSuppliers && (
                      <span className="text-[10px] px-1.5 py-0.2 rounded-full font-bold bg-purple-100 text-purple-800 border border-purple-200">
                        Manage
                      </span>
                    )}
                  </button>
                ))}
              </div>
            </div>

            {activeTab === 'specs' && (
              <SpecsTab
                draft={formData}
                updateDraft={updateDraft}
                selectedStandardId={selectedStandardId}
                onSelectStandard={setSelectedStandardId}
                editable={caps.canEditSpecs && isEditing}
                canManageStandards={caps.canManageStandards && isEditing}
                showThread={caps.showThreadCard}
                onEditCategory={(category) => updateDraft((prev) => ({ ...prev, category }))}
                feedback={showFeedback}
              />
            )}

            {activeTab === 'inventory' && (
              <InventoryTab
                draft={formData}
                editable={caps.canEditInventory}
                editing={isEditingInventory}
                onStartEdit={() => setIsEditingInventory(true)}
                onInventoryChange={handleInventoryChange}
                onAddInventoryField={handleAddInventoryField}
                onUpdateInventoryField={handleUpdateInventoryField}
                onRemoveInventoryField={handleRemoveInventoryField}
                onRemoveInventoryCoreField={handleRemoveInventoryCoreField}
                onRestoreInventoryCoreField={handleRestoreInventoryCoreField}
                onSave={handleSaveInventory}
                onDiscard={handleDiscardInventory}
                reserveQty={reserveQty}
                onReserveQtyChange={setReserveQty}
                onReserve={handleReserveStock}
              />
            )}

            {activeTab === 'fellow' && (
              <FellowTab
                draft={formData}
                allowTransfer={caps.canRequestTransfer}
                onRequestTransfer={handleRequestTransfer}
              />
            )}

            {activeTab === 'suppliers' && (
              <SuppliersTab
                suppliers={formData.suppliers}
                manage={caps.canManageSuppliers}
                emptyHint={caps.supplierEmptyHint}
                onAddSupplier={handleAddSupplier}
                onRemoveSupplier={handleRemoveSupplier}
              />
            )}
          </div>
        </div>

        {/* Footer Bar */}
        <div className="px-4 py-3 sm:px-6 2xl:px-8 border-t border-slate-200 bg-slate-50/90 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0">
          <div className="text-xs text-slate-500 flex items-center gap-2">
            {caps.canEditSpecs && isEditing ? (
              <span className="flex items-center gap-1 text-purple-700 font-medium">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Main Admin direct in-drawer editing</span>
              </span>
            ) : (
              <span>
                National Item Database Normalized Fastener Profile (
                {currentRole === 'admin' ? 'Admin Master' : 'Company Admin'})
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            {caps.canEditSpecs &&
              (isEditing ? (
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
              ))}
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
