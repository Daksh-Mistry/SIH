import React, { useState, useMemo } from 'react';
import { Group, Panel, Separator } from 'react-resizable-panels';
import { DatasetColumn } from '../../types';
import { DATASET_COLUMNS } from '../../data/mockData';
import {
  FileSpreadsheet,
  UploadCloud,
  ArrowRight,
  Database,
  GripVertical,
  CheckCircle2,
  X,
  Eye,
  Download,
  ArrowLeft,
  Search,
  Sparkles,
  Undo2,
  AlertTriangle,
  Layers,
  Keyboard,
  Building2,
  Hash,
  Tag,
  Wrench,
  Shield,
  Layers3,
  Package,
  CircleDollarSign,
  Cpu,
  FileCode,
  FileCheck,
} from 'lucide-react';

export interface IngestionMappingState {
  companyCode: string | null;
  partNumber: string | null;
  itemTitle: string[];
  category: string | null;
  thread: string | null;
  material: string | null;
  finish: string | null;
  standard: string | null;
  tensile: string | null;
  headStyle: string | null;
  lotQuantity: string | null;
  unitCost: string | null;
  additionalSpecs: string[];
}

const INITIAL_MAPPINGS: IngestionMappingState = {
  companyCode: 'col_comp_code',
  partNumber: 'col_item_sku',
  itemTitle: ['col_item_title'],
  category: 'col_category',
  thread: 'col_thread',
  material: 'col_material',
  finish: 'col_finish',
  standard: 'col_standard',
  tensile: 'col_tensile',
  headStyle: 'col_head_style',
  lotQuantity: 'col_lot_qty',
  unitCost: 'col_unit_cost',
  additionalSpecs: [],
};

export const AddItemsView: React.FC = () => {
  const [step, setStep] = useState<1 | 2>(1);
  const [selectedDatasetName, setSelectedDatasetName] = useState<string>('Fasteners_Vendor_Batch_2026.csv');
  const [columns] = useState<DatasetColumn[]>(DATASET_COLUMNS);
  const [inspectedColumn, setInspectedColumn] = useState<DatasetColumn | null>(DATASET_COLUMNS[6]); // default to protective coating

  // Target Form mapping state with all details inserted about item
  const [mappings, setMappings] = useState<IngestionMappingState>(INITIAL_MAPPINGS);

  // History stack for Undo
  const [history, setHistory] = useState<IngestionMappingState[]>([]);

  // Drag and Drop State
  const [draggedColId, setDraggedColId] = useState<string | null>(null);
  const [dragOverField, setDragOverField] = useState<string | null>(null);

  // Search & Filter State
  const [searchQuery, setSearchQuery] = useState('');
  const [hideMapped, setHideMapped] = useState(false);

  // Modals & Feedback
  const [exportModalOpen, setExportModalOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [activeMobileWorkspaceTab, setActiveMobileWorkspaceTab] = useState<'columns' | 'inspect' | 'form'>('columns');

  // Push current state to undo stack
  const pushHistory = () => {
    setHistory((prev) => [
      ...prev.slice(-19),
      {
        ...mappings,
        itemTitle: [...mappings.itemTitle],
        additionalSpecs: [...mappings.additionalSpecs],
      },
    ]);
  };

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const getColumnName = (id: string) => {
    return columns.find((c) => c.id === id)?.displayName || id;
  };

  const getColumnObj = (id: string) => {
    return columns.find((c) => c.id === id);
  };

  // Check if a column is currently mapped anywhere
  const isColMapped = (id: string) => {
    return (
      mappings.companyCode === id ||
      mappings.partNumber === id ||
      mappings.itemTitle.includes(id) ||
      mappings.category === id ||
      mappings.thread === id ||
      mappings.material === id ||
      mappings.finish === id ||
      mappings.standard === id ||
      mappings.tensile === id ||
      mappings.headStyle === id ||
      mappings.lotQuantity === id ||
      mappings.unitCost === id ||
      mappings.additionalSpecs.includes(id)
    );
  };

  // Filtered columns based on search and "Hide Mapped"
  const filteredColumns = useMemo(() => {
    return columns.filter((col) => {
      if (hideMapped && isColMapped(col.id)) return false;
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (
        col.displayName.toLowerCase().includes(q) ||
        col.name.toLowerCase().includes(q) ||
        col.id.toLowerCase().includes(q)
      );
    });
  }, [columns, hideMapped, searchQuery, mappings]);

  // Visual counters
  const totalMappedColumns = useMemo(() => {
    const set = new Set<string>();
    if (mappings.companyCode) set.add(mappings.companyCode);
    if (mappings.partNumber) set.add(mappings.partNumber);
    mappings.itemTitle.forEach((id) => set.add(id));
    if (mappings.category) set.add(mappings.category);
    if (mappings.thread) set.add(mappings.thread);
    if (mappings.material) set.add(mappings.material);
    if (mappings.finish) set.add(mappings.finish);
    if (mappings.standard) set.add(mappings.standard);
    if (mappings.tensile) set.add(mappings.tensile);
    if (mappings.headStyle) set.add(mappings.headStyle);
    if (mappings.lotQuantity) set.add(mappings.lotQuantity);
    if (mappings.unitCost) set.add(mappings.unitCost);
    mappings.additionalSpecs.forEach((id) => set.add(id));
    return set.size;
  }, [mappings]);

  const unmappedCount = columns.length - totalMappedColumns;

  // Check required fields completion
  const requiredMapped = (mappings.companyCode ? 1 : 0) + (mappings.itemTitle.length > 0 ? 1 : 0);
  const totalRequired = 2; // Company Code and Item Title

  // Check type mismatch
  const isTypeMismatched = (colId: string, fieldKey: string) => {
    const col = getColumnObj(colId);
    if (!col) return false;
    if (fieldKey === 'lotQuantity' || fieldKey === 'unitCost') {
      return col.dataType === 'string';
    }
    if (fieldKey === 'companyCode') {
      return col.dataType === 'number';
    }
    return false;
  };

  // Drag Handlers
  const handleDragStart = (colId: string) => {
    setDraggedColId(colId);
  };

  const handleDropOnField = (e: React.DragEvent, fieldKey: keyof IngestionMappingState) => {
    e.preventDefault();
    setDragOverField(null);
    if (!draggedColId) return;

    pushHistory();

    if (fieldKey === 'itemTitle' || fieldKey === 'additionalSpecs') {
      const arr = mappings[fieldKey] as string[];
      if (!arr.includes(draggedColId)) {
        setMappings((prev) => ({
          ...prev,
          [fieldKey]: [...arr, draggedColId],
        }));
        showToast(`Added '${getColumnName(draggedColId)}' to ${String(fieldKey)}.`);
      }
    } else {
      setMappings((prev) => ({
        ...prev,
        [fieldKey]: draggedColId,
      }));
      showToast(`Assigned '${getColumnName(draggedColId)}'.`);
    }

    setDraggedColId(null);
  };

  // Direct Assign to specific field
  const handleAssignToField = (colId: string, fieldKey: keyof IngestionMappingState) => {
    pushHistory();
    if (fieldKey === 'itemTitle' || fieldKey === 'additionalSpecs') {
      const arr = mappings[fieldKey] as string[];
      if (!arr.includes(colId)) {
        setMappings((prev) => ({
          ...prev,
          [fieldKey]: [...arr, colId],
        }));
        showToast(`Added '${getColumnName(colId)}'.`);
      }
    } else {
      setMappings((prev) => ({
        ...prev,
        [fieldKey]: colId,
      }));
      showToast(`Assigned '${getColumnName(colId)}'.`);
    }
  };

  // Remove field mapping
  const handleRemoveField = (fieldKey: keyof IngestionMappingState, colId?: string) => {
    pushHistory();
    if (fieldKey === 'itemTitle' || fieldKey === 'additionalSpecs') {
      const arr = mappings[fieldKey] as string[];
      setMappings((prev) => ({
        ...prev,
        [fieldKey]: colId ? arr.filter((id) => id !== colId) : [],
      }));
    } else {
      setMappings((prev) => ({
        ...prev,
        [fieldKey]: null,
      }));
    }
  };

  // Keyboard Navigation
  const handleColumnKeyDown = (e: React.KeyboardEvent, col: DatasetColumn) => {
    if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      setInspectedColumn(col);
    } else if (e.key === '1') {
      e.preventDefault();
      handleAssignToField(col.id, 'companyCode');
    } else if (e.key === '2') {
      e.preventDefault();
      handleAssignToField(col.id, 'partNumber');
    } else if (e.key === '3') {
      e.preventDefault();
      handleAssignToField(col.id, 'itemTitle');
    } else if (e.key === '4') {
      e.preventDefault();
      handleAssignToField(col.id, 'category');
    } else if (e.key === '5') {
      e.preventDefault();
      handleAssignToField(col.id, 'thread');
    } else if (e.key === '6') {
      e.preventDefault();
      handleAssignToField(col.id, 'material');
    } else if (e.key === '7') {
      e.preventDefault();
      handleAssignToField(col.id, 'finish');
    } else if (e.key === '8') {
      e.preventDefault();
      handleAssignToField(col.id, 'standard');
    } else if (e.key === '9') {
      e.preventDefault();
      handleAssignToField(col.id, 'lotQuantity');
    } else if (e.key === '0') {
      e.preventDefault();
      handleAssignToField(col.id, 'unitCost');
    } else if (e.key === 'Delete' || e.key === 'Backspace') {
      e.preventDefault();
      pushHistory();
      // Unmap from all fields
      setMappings((prev) => ({
        companyCode: prev.companyCode === col.id ? null : prev.companyCode,
        partNumber: prev.partNumber === col.id ? null : prev.partNumber,
        itemTitle: prev.itemTitle.filter((id) => id !== col.id),
        category: prev.category === col.id ? null : prev.category,
        thread: prev.thread === col.id ? null : prev.thread,
        material: prev.material === col.id ? null : prev.material,
        finish: prev.finish === col.id ? null : prev.finish,
        standard: prev.standard === col.id ? null : prev.standard,
        tensile: prev.tensile === col.id ? null : prev.tensile,
        headStyle: prev.headStyle === col.id ? null : prev.headStyle,
        lotQuantity: prev.lotQuantity === col.id ? null : prev.lotQuantity,
        unitCost: prev.unitCost === col.id ? null : prev.unitCost,
        additionalSpecs: prev.additionalSpecs.filter((id) => id !== col.id),
      }));
      showToast(`Removed '${col.displayName}' from mappings.`);
    }
  };

  // Undo Handler
  const handleUndo = () => {
    if (history.length === 0) return;
    const previous = history[history.length - 1];
    setHistory((prev) => prev.slice(0, -1));
    setMappings(previous);
    showToast('Undid previous mapping modification.');
  };

  // Reset All Handler
  const handleResetAll = () => {
    pushHistory();
    setMappings({
      companyCode: null,
      partNumber: null,
      itemTitle: [],
      category: null,
      thread: null,
      material: null,
      finish: null,
      standard: null,
      tensile: null,
      headStyle: null,
      lotQuantity: null,
      unitCost: null,
      additionalSpecs: [],
    });
    showToast('Cleared all active column mappings.');
  };

  // Auto-Map All 12 Item Details
  const handleAutoMap = () => {
    pushHistory();
    const nextState: IngestionMappingState = {
      companyCode: null,
      partNumber: null,
      itemTitle: [],
      category: null,
      thread: null,
      material: null,
      finish: null,
      standard: null,
      tensile: null,
      headStyle: null,
      lotQuantity: null,
      unitCost: null,
      additionalSpecs: [],
    };

    let mappedCount = 0;

    columns.forEach((col) => {
      const combined = `${col.id} ${col.name} ${col.displayName}`.toLowerCase();

      if (combined.includes('comp_code') || combined.includes('buyer_cpse')) {
        nextState.companyCode = col.id;
        mappedCount++;
      } else if (combined.includes('part_no') || combined.includes('sku') || combined.includes('catalogue_part')) {
        nextState.partNumber = col.id;
        mappedCount++;
      } else if (combined.includes('item_title') || combined.includes('description_title')) {
        nextState.itemTitle.push(col.id);
        mappedCount++;
      } else if (combined.includes('classification') || combined.includes('category')) {
        nextState.category = col.id;
        mappedCount++;
      } else if (combined.includes('thread')) {
        nextState.thread = col.id;
        mappedCount++;
      } else if (combined.includes('material') || combined.includes('alloy')) {
        nextState.material = col.id;
        mappedCount++;
      } else if (combined.includes('finish') || combined.includes('coating')) {
        nextState.finish = col.id;
        mappedCount++;
      } else if (combined.includes('standard') || combined.includes('regulatory')) {
        nextState.standard = col.id;
        mappedCount++;
      } else if (combined.includes('tensile') || combined.includes('yield')) {
        nextState.tensile = col.id;
        mappedCount++;
      } else if (combined.includes('head_drive') || combined.includes('head_style')) {
        nextState.headStyle = col.id;
        mappedCount++;
      } else if (combined.includes('lot_qty') || combined.includes('packaging_qty')) {
        nextState.lotQuantity = col.id;
        mappedCount++;
      } else if (combined.includes('unit_cost') || combined.includes('cost_inr') || combined.includes('price')) {
        nextState.unitCost = col.id;
        mappedCount++;
      } else {
        nextState.additionalSpecs.push(col.id);
        mappedCount++;
      }
    });

    setMappings(nextState);
    showToast(`Auto-mapped all ${mappedCount} item details to schema targets!`);
  };

  const handleExport = () => {
    if (!mappings.companyCode) {
      showToast('Please assign "Company Enterprise Code" column.');
      return;
    }
    if (mappings.itemTitle.length === 0) {
      showToast('Please map at least one column for Item Title / Description.');
      return;
    }
    setExportModalOpen(true);
  };

  return (
    <div className="space-y-4">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 px-4 py-2.5 bg-slate-900 text-white text-xs font-medium rounded-lg shadow-lg flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Step Progress & Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-slate-200 gap-2">
        <div>
          <div className="flex items-center gap-2 text-xs text-slate-500 mb-0.5">
            <span>Company Admin</span>
            <span aria-hidden="true">·</span>
            <span>Dataset Ingestion</span>
            <span aria-hidden="true">·</span>
            <span className="font-semibold text-blue-700">Step {step} of 2</span>
          </div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
            {step === 1 ? 'Select Dataset' : 'Item Ingestion Form Schema Mapping'}
          </h1>
        </div>

        {step === 2 && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleAutoMap}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-lg shadow-2xs transition-colors"
              title="Fuzzy matches all source headers to complete fastener item schema"
            >
              <Sparkles className="w-3.5 h-3.5 text-blue-600" />
              <span>Auto-Map All Item Details</span>
            </button>

            <button
              type="button"
              onClick={handleUndo}
              disabled={history.length === 0}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg border transition-colors ${
                history.length > 0
                  ? 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                  : 'bg-slate-50 text-slate-400 border-slate-200 cursor-not-allowed'
              }`}
              title="Undo last mapping change"
            >
              <Undo2 className="w-3.5 h-3.5" />
              <span>Undo</span>
            </button>

            <button
              type="button"
              onClick={() => setStep(1)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-600 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Switch Dataset</span>
            </button>
          </div>
        )}
      </div>

      {/* STEP 1: Upload / Dataset Selection */}
      {step === 1 && (
        <div className="space-y-6 max-w-4xl mx-auto">
          <div
            onClick={() => {
              setSelectedDatasetName('Custom_Uploaded_Fasteners_Batch.csv');
              setStep(2);
            }}
            className="p-8 rounded-xl border-2 border-dashed border-slate-300 bg-white hover:border-blue-500 hover:bg-blue-50/20 transition-all text-center cursor-pointer"
          >
            <div className="w-10 h-10 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center mx-auto mb-2">
              <UploadCloud className="w-5 h-5" />
            </div>
            <h3 className="text-sm font-bold text-slate-900">
              Upload Dataset (CSV, XLS, XLSX)
            </h3>
            <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
              Click to browse or drop supplier catalog files
            </p>
          </div>

          <div className="space-y-3">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Placeholder Datasets
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div
                onClick={() => {
                  setSelectedDatasetName('Fasteners_Vendor_Batch_2026.csv');
                  setStep(2);
                }}
                className="p-4 rounded-xl border border-slate-200 bg-white hover:border-blue-600 hover:shadow-xs cursor-pointer transition-all flex flex-col justify-between group"
              >
                <div>
                  <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center mb-2.5">
                    <FileSpreadsheet className="w-4 h-4" />
                  </div>
                  <h3 className="text-xs font-bold text-slate-900 group-hover:text-blue-600 transition-colors">
                    Fasteners_Vendor_Batch_2026.csv
                  </h3>
                  <p className="text-[11px] text-slate-500 mt-1">
                    Bolts, nuts, washers with DIN/ISO specifications.
                  </p>
                </div>
                <div className="pt-3 mt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400 font-mono">
                  <span>1,450 rows · 12 cols</span>
                  <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-all" />
                </div>
              </div>

              <div
                onClick={() => {
                  setSelectedDatasetName('MRO_Bolts_HeavyIndustry_BatchB.xlsx');
                  setStep(2);
                }}
                className="p-4 rounded-xl border border-slate-200 bg-white hover:border-blue-600 hover:shadow-xs cursor-pointer transition-all flex flex-col justify-between group"
              >
                <div>
                  <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-700 flex items-center justify-center mb-2.5">
                    <Database className="w-4 h-4" />
                  </div>
                  <h3 className="text-xs font-bold text-slate-900 group-hover:text-blue-600 transition-colors">
                    MRO_Bolts_HeavyIndustry_BatchB.xlsx
                  </h3>
                  <p className="text-[11px] text-slate-500 mt-1">
                    Structural grade ASTM A325 & A563 heavy hex nuts.
                  </p>
                </div>
                <div className="pt-3 mt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400 font-mono">
                  <span>820 rows · 12 cols</span>
                  <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-all" />
                </div>
              </div>

              <div
                onClick={() => {
                  setSelectedDatasetName('DIN_ISO_Precision_Screws.csv');
                  setStep(2);
                }}
                className="p-4 rounded-xl border border-slate-200 bg-white hover:border-blue-600 hover:shadow-xs cursor-pointer transition-all flex flex-col justify-between group"
              >
                <div>
                  <div className="w-8 h-8 rounded-lg bg-purple-50 text-purple-700 flex items-center justify-center mb-2.5">
                    <FileSpreadsheet className="w-4 h-4" />
                  </div>
                  <h3 className="text-xs font-bold text-slate-900 group-hover:text-blue-600 transition-colors">
                    DIN_ISO_Precision_Screws.csv
                  </h3>
                  <p className="text-[11px] text-slate-500 mt-1">
                    Socket cap screws and Torx machine screws.
                  </p>
                </div>
                <div className="pt-3 mt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400 font-mono">
                  <span>2,100 rows · 12 cols</span>
                  <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-all" />
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* STEP 2: Ingestion Workspace with Resizable Split-Panes */}
      {step === 2 && (
        <div className="space-y-3">
          {/* Active Dataset Banner with Unmapped Count Pill */}
          <div className="p-3 bg-white rounded-xl border border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2.5 flex-wrap">
              <div className="flex items-center gap-2">
                <FileSpreadsheet className="w-4 h-4 text-blue-600 shrink-0" />
                <span className="text-slate-500">Dataset:</span>
                <span className="font-semibold text-slate-900">{selectedDatasetName}</span>
                <span className="font-mono text-slate-400 text-[11px]">({columns.length} columns)</span>
              </div>

              {/* Unmapped Count Pill */}
              {unmappedCount > 0 ? (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-800 border border-amber-200">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
                  <span>{unmappedCount} unmapped</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200">
                  <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                  <span>All Columns Mapped ({totalMappedColumns}/{columns.length})</span>
                </span>
              )}
            </div>

            <div className="flex items-center gap-2 text-[11px] text-slate-500">
              <span className="hidden sm:inline">Drag dividers to resize panels · Shortcuts: [1-0] quick map</span>
            </div>
          </div>

          {/* Mobile Workspace Tab Switcher */}
          <div className="flex lg:hidden items-center p-1 bg-slate-100 rounded-lg gap-1 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setActiveMobileWorkspaceTab('columns')}
              className={`flex-1 py-1.5 px-2 rounded-md text-center transition-colors ${
                activeMobileWorkspaceTab === 'columns'
                  ? 'bg-white text-slate-900 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Columns ({filteredColumns.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveMobileWorkspaceTab('inspect')}
              className={`flex-1 py-1.5 px-2 rounded-md text-center transition-colors ${
                activeMobileWorkspaceTab === 'inspect'
                  ? 'bg-white text-slate-900 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Inspect ERP
            </button>
            <button
              type="button"
              onClick={() => setActiveMobileWorkspaceTab('form')}
              className={`flex-1 py-1.5 px-2 rounded-md text-center transition-colors ${
                activeMobileWorkspaceTab === 'form'
                  ? 'bg-white text-slate-900 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Item Schema ({totalMappedColumns}/{columns.length})
            </button>
          </div>

          {/* DESKTOP SPLIT-PANE RESIZING */}
          <div className="hidden lg:block w-full">
            <Group
              orientation="horizontal"
              className="w-full min-h-[660px] rounded-xl border border-slate-200 bg-slate-50/30 overflow-hidden shadow-2xs"
              defaultLayout={{
                'columns-panel': 24,
                'inspect-panel': 34,
                'form-panel': 42,
              }}
              onLayoutChanged={(layout) => {
                try {
                  localStorage.setItem('nid_add_items_panel_layout', JSON.stringify(layout));
                } catch {}
              }}
            >
              {/* PANEL 1: Available Columns List */}
              <Panel id="columns-panel" minSize="18%" defaultSize="24%" className="bg-white p-3.5 flex flex-col overflow-hidden">
                <ColumnsPanelContent
                  columns={filteredColumns}
                  totalCount={columns.length}
                  searchQuery={searchQuery}
                  onSearchChange={setSearchQuery}
                  hideMapped={hideMapped}
                  onToggleHideMapped={() => setHideMapped(!hideMapped)}
                  inspectedColumn={inspectedColumn}
                  onSelectColumn={setInspectedColumn}
                  onDragStart={handleDragStart}
                  onKeyDownColumn={handleColumnKeyDown}
                  isColMapped={isColMapped}
                />
              </Panel>

              {/* RESIZER 1 */}
              <Separator
                className="w-2 relative bg-slate-100 hover:bg-blue-100 transition-colors cursor-col-resize flex items-center justify-center group select-none border-x border-slate-200"
                title="Drag to resize panel widths"
              >
                <div className="w-1 h-8 rounded-full bg-slate-300 group-hover:bg-blue-500 group-active:bg-blue-600 transition-colors" />
              </Separator>

              {/* PANEL 2: Column INSPECT & Data-Grid Preview */}
              <Panel id="inspect-panel" minSize="24%" defaultSize="34%" className="bg-white p-4 flex flex-col overflow-y-auto custom-scrollbar">
                <InspectPanelContent
                  inspectedColumn={inspectedColumn}
                  onAssignToField={handleAssignToField}
                />
              </Panel>

              {/* RESIZER 2 */}
              <Separator
                className="w-2 relative bg-slate-100 hover:bg-blue-100 transition-colors cursor-col-resize flex items-center justify-center group select-none border-x border-slate-200"
                title="Drag to resize panel widths"
              >
                <div className="w-1 h-8 rounded-full bg-slate-300 group-hover:bg-blue-500 group-active:bg-blue-600 transition-colors" />
              </Separator>

              {/* PANEL 3: Ingestion Form Schema with ALL ITEM DETAILS */}
              <Panel id="form-panel" minSize="26%" defaultSize="42%" className="bg-white p-4 flex flex-col overflow-y-auto custom-scrollbar">
                <CompleteItemSchemaContent
                  mappings={mappings}
                  getColumnName={getColumnName}
                  dragOverField={dragOverField}
                  setDragOverField={setDragOverField}
                  onDropOnField={handleDropOnField}
                  onRemoveField={handleRemoveField}
                  onResetAll={handleResetAll}
                  onExport={handleExport}
                  isTypeMismatched={isTypeMismatched}
                  totalMappedColumns={totalMappedColumns}
                  requiredMapped={requiredMapped}
                  totalRequired={totalRequired}
                />
              </Panel>
            </Group>
          </div>

          {/* MOBILE VIEW FALLBACK */}
          <div className="block lg:hidden bg-white rounded-xl border border-slate-200 p-4">
            {activeMobileWorkspaceTab === 'columns' && (
              <ColumnsPanelContent
                columns={filteredColumns}
                totalCount={columns.length}
                searchQuery={searchQuery}
                onSearchChange={setSearchQuery}
                hideMapped={hideMapped}
                onToggleHideMapped={() => setHideMapped(!hideMapped)}
                inspectedColumn={inspectedColumn}
                onSelectColumn={setInspectedColumn}
                onDragStart={handleDragStart}
                onKeyDownColumn={handleColumnKeyDown}
                isColMapped={isColMapped}
              />
            )}

            {activeMobileWorkspaceTab === 'inspect' && (
              <InspectPanelContent
                inspectedColumn={inspectedColumn}
                onAssignToField={handleAssignToField}
              />
            )}

            {activeMobileWorkspaceTab === 'form' && (
              <CompleteItemSchemaContent
                mappings={mappings}
                getColumnName={getColumnName}
                dragOverField={dragOverField}
                setDragOverField={setDragOverField}
                onDropOnField={handleDropOnField}
                onRemoveField={handleRemoveField}
                onResetAll={handleResetAll}
                onExport={handleExport}
                isTypeMismatched={isTypeMismatched}
                totalMappedColumns={totalMappedColumns}
                requiredMapped={requiredMapped}
                totalRequired={totalRequired}
              />
            )}
          </div>
        </div>
      )}

      {/* Export Schema Modal */}
      {exportModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs">
          <div className="w-full max-w-xl bg-white rounded-xl shadow-2xl border border-slate-200 overflow-hidden">
            <div className="p-5 border-b border-slate-200 bg-slate-50/60 flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Export Complete Item Ingestion Schema
                </h3>
                <p className="text-xs text-slate-500">
                  Normalized fastener master attributes linked to ERP dataset sources
                </p>
              </div>
              <button
                type="button"
                onClick={() => setExportModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <pre className="p-4 bg-slate-950 text-slate-200 rounded-lg text-[11px] font-mono overflow-x-auto max-h-64 custom-scrollbar scrollbar-dark">
                {JSON.stringify(
                  {
                    datasetSource: selectedDatasetName,
                    timestamp: new Date().toISOString(),
                    fastenerItemSchemaMappings: {
                      identification: {
                        companyEnterpriseCode: mappings.companyCode ? getColumnName(mappings.companyCode) : null,
                        cataloguePartNumberSku: mappings.partNumber ? getColumnName(mappings.partNumber) : null,
                      },
                      taxonomyAndNomenclature: {
                        itemTitleDescription: mappings.itemTitle.map((id) => getColumnName(id)),
                        fastenerCategory: mappings.category ? getColumnName(mappings.category) : null,
                      },
                      engineeringSpecifications: {
                        threadPitch: mappings.thread ? getColumnName(mappings.thread) : null,
                        materialAlloyGrade: mappings.material ? getColumnName(mappings.material) : null,
                        protectiveFinishCoating: mappings.finish ? getColumnName(mappings.finish) : null,
                        regulatoryStandardNorm: mappings.standard ? getColumnName(mappings.standard) : null,
                        tensileYieldRating: mappings.tensile ? getColumnName(mappings.tensile) : null,
                        headStyleDriveGeometry: mappings.headStyle ? getColumnName(mappings.headStyle) : null,
                      },
                      commercialsAndLogistics: {
                        packagingLotQuantity: mappings.lotQuantity ? getColumnName(mappings.lotQuantity) : null,
                        gemContractUnitCostINR: mappings.unitCost ? getColumnName(mappings.unitCost) : null,
                      },
                      additionalSpecs: mappings.additionalSpecs.map((id) => getColumnName(id)),
                    },
                    status: 'NORMALIZED_ERP_READY',
                  },
                  null,
                  2
                )}
              </pre>
            </div>

            <div className="p-4 border-t border-slate-200 bg-slate-50 flex items-center justify-end gap-2 text-xs">
              <button
                type="button"
                onClick={() => setExportModalOpen(false)}
                className="px-4 py-2 font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  showToast('Complete schema configuration downloaded successfully.');
                  setExportModalOpen(false);
                }}
                className="px-4 py-2 font-semibold text-white bg-slate-900 rounded-md hover:bg-slate-800 flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download Schema JSON</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

/* =========================================================================
   SUB-COMPONENT 1: Available Columns Panel
   ========================================================================= */
interface ColumnsPanelContentProps {
  columns: DatasetColumn[];
  totalCount: number;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  hideMapped: boolean;
  onToggleHideMapped: () => void;
  inspectedColumn: DatasetColumn | null;
  onSelectColumn: (col: DatasetColumn) => void;
  onDragStart: (colId: string) => void;
  onKeyDownColumn: (e: React.KeyboardEvent, col: DatasetColumn) => void;
  isColMapped: (id: string) => boolean;
}

const ColumnsPanelContent: React.FC<ColumnsPanelContentProps> = ({
  columns,
  totalCount,
  searchQuery,
  onSearchChange,
  hideMapped,
  onToggleHideMapped,
  inspectedColumn,
  onSelectColumn,
  onDragStart,
  onKeyDownColumn,
  isColMapped,
}) => {
  return (
    <div className="flex flex-col h-full space-y-2.5">
      <div className="flex items-center justify-between pb-1.5 border-b border-slate-100 shrink-0">
        <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
          <Layers className="w-3.5 h-3.5 text-slate-500" />
          <span>Available Columns</span>
        </h3>
        <span className="font-mono text-[11px] text-slate-500">
          {columns.length} / {totalCount}
        </span>
      </div>

      <div className="space-y-2 shrink-0">
        <div className="relative">
          <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search columns..."
            className="w-full pl-8 pr-7 py-1.5 bg-slate-50 hover:bg-slate-100/80 focus:bg-white text-xs border border-slate-200 rounded-lg focus:outline-hidden focus:ring-1 focus:ring-blue-500 transition-all placeholder:text-slate-400 font-sans"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
            >
              <X className="w-3 h-3" />
            </button>
          )}
        </div>

        <div className="flex items-center justify-between text-xs">
          <label className="flex items-center gap-1.5 cursor-pointer text-slate-600 select-none hover:text-slate-900 transition-colors">
            <input
              type="checkbox"
              checked={hideMapped}
              onChange={onToggleHideMapped}
              className="rounded text-blue-600 focus:ring-blue-500 border-slate-300 w-3.5 h-3.5"
            />
            <span className="text-[11px] font-medium">Hide Mapped</span>
          </label>

          {hideMapped && (
            <span className="text-[10px] text-blue-600 font-medium bg-blue-50 px-1.5 py-0.5 rounded">
              Filter Active
            </span>
          )}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto space-y-1.5 pr-0.5 min-h-[300px] custom-scrollbar">
        {columns.length === 0 ? (
          <div className="p-6 text-center text-slate-400 text-xs">
            No columns match your current search or filter.
          </div>
        ) : (
          columns.map((col) => {
            const isSelected = inspectedColumn?.id === col.id;
            const mapped = isColMapped(col.id);

            return (
              <div
                key={col.id}
                tabIndex={0}
                draggable
                onDragStart={() => onDragStart(col.id)}
                onClick={() => onSelectColumn(col)}
                onKeyDown={(e) => onKeyDownColumn(e, col)}
                className={`p-2 rounded-lg border text-xs cursor-pointer transition-all flex items-center justify-between gap-1.5 group focus:outline-hidden focus:ring-2 focus:ring-blue-500 select-none ${
                  isSelected
                    ? 'border-blue-500 bg-blue-50/60 shadow-xs ring-1 ring-blue-500/20'
                    : mapped
                    ? 'border-slate-200 bg-slate-50/50 hover:bg-slate-100/70 hover:border-slate-300 opacity-90'
                    : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                }`}
                title={`Press Space to inspect, [1-0] to quick-assign`}
              >
                <div className="flex items-center gap-1.5 min-w-0">
                  <GripVertical className="w-3 h-3 text-slate-400 shrink-0 cursor-grab group-hover:text-slate-600" />
                  <div className="min-w-0">
                    <p className="font-semibold text-slate-900 truncate text-[11.5px] leading-tight">
                      {col.displayName}
                    </p>
                    <p className="font-mono text-[9.5px] text-slate-400 truncate mt-0.5">
                      {col.name} · <span className="uppercase text-slate-500">{col.dataType}</span>
                    </p>
                  </div>
                </div>

                {mapped && (
                  <span className="text-[9px] font-mono font-bold text-emerald-700 bg-emerald-50 px-1 py-0.5 rounded border border-emerald-200 shrink-0">
                    Mapped
                  </span>
                )}
              </div>
            );
          })
        )}
      </div>

      <div className="pt-2 border-t border-slate-100 text-[10px] text-slate-400 font-mono shrink-0 flex items-center justify-between">
        <span className="flex items-center gap-1 text-slate-500">
          <Keyboard className="w-3 h-3" />
          <span>Shortcuts:</span>
        </span>
        <span className="truncate">[1] Code · [2] SKU · [3] Title · [4] Category · [5-0] Specs</span>
      </div>
    </div>
  );
};

/* =========================================================================
   SUB-COMPONENT 2: Inspect Panel with Quick Assignment to Any Item Detail
   ========================================================================= */
interface InspectPanelContentProps {
  inspectedColumn: DatasetColumn | null;
  onAssignToField: (colId: string, fieldKey: keyof IngestionMappingState) => void;
}

const InspectPanelContent: React.FC<InspectPanelContentProps> = ({
  inspectedColumn,
  onAssignToField,
}) => {
  if (!inspectedColumn) {
    return (
      <div className="h-full flex flex-col items-center justify-center p-8 text-center text-slate-400 text-xs">
        <Eye className="w-8 h-8 text-slate-300 mb-2 stroke-1" />
        <p className="font-medium text-slate-600">No Column Selected</p>
        <p className="text-[11px] text-slate-400 mt-1 max-w-xs">
          Click on any column on the left to inspect ERP origins and map it to specific fastener item attributes.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between pb-2 border-b border-slate-100">
        <div className="flex items-center gap-2 text-blue-600 font-bold text-xs uppercase tracking-wider">
          <Eye className="w-4 h-4" />
          <span>INSPECT</span>
        </div>
        <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-semibold">
          TYPE: {inspectedColumn.dataType.toUpperCase()}
        </span>
      </div>

      {/* ERP Details Card */}
      <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-2">
        <div>
          <h4 className="text-sm font-bold text-slate-900 leading-tight">
            {inspectedColumn.displayName}
          </h4>
          <p className="font-mono text-[10.5px] text-slate-500 mt-0.5">
            Field Key: <span className="font-semibold text-slate-700">{inspectedColumn.name}</span>
          </p>
        </div>

        <div className="pt-2 border-t border-slate-200/80 space-y-1.5 text-[11px]">
          <div className="flex items-center justify-between">
            <span className="text-slate-500">Source ERP System:</span>
            <span className="font-semibold text-slate-800">{inspectedColumn.erpDetails.sourceSystem}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-slate-500">ERP Table / Key:</span>
            <span className="font-mono font-medium text-slate-800">{inspectedColumn.erpDetails.erpFieldKey}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-slate-500">Extraction Pipeline:</span>
            <span className="font-mono text-blue-700 bg-blue-50 px-1.5 py-0.5 rounded text-[10.5px]">
              {inspectedColumn.erpDetails.extractionPipeline}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-slate-500">Data Classification:</span>
            <span className="text-slate-800 font-medium">{inspectedColumn.erpDetails.dataClass}</span>
          </div>
        </div>
      </div>

      {/* Spreadsheet Sample Rows */}
      <div>
        <div className="flex items-center justify-between mb-1.5">
          <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
            <FileSpreadsheet className="w-3.5 h-3.5 text-slate-400" />
            <span>Sample Row Values (Spreadsheet Grid)</span>
          </h4>
          <span className="text-[10px] font-mono text-slate-400">
            {inspectedColumn.sampleValues.length} rows loaded
          </span>
        </div>

        <div className="rounded-lg border border-slate-300 shadow-2xs overflow-hidden max-h-48 overflow-y-auto bg-white custom-scrollbar">
          <table className="w-full text-xs border-collapse">
            <thead className="sticky top-0 z-10 bg-slate-100 border-b border-slate-300 text-[10.5px] font-mono font-bold text-slate-700 shadow-2xs">
              <tr>
                <th className="py-1.5 px-3 text-center w-14 border-r border-slate-200 bg-slate-100 text-slate-500">
                  ROW
                </th>
                <th className="py-1.5 px-3 text-left font-mono">
                  VALUE ({inspectedColumn.name})
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {inspectedColumn.sampleValues.map((val, idx) => (
                <tr
                  key={idx}
                  className="even:bg-slate-50/70 odd:bg-white hover:bg-blue-50/50 transition-colors"
                >
                  <td className="py-1.5 px-3 text-center text-slate-400 font-mono text-[11px] border-r border-slate-200 font-semibold select-none bg-slate-50/50">
                    {idx + 1}
                  </td>
                  <td className="py-1.5 px-3 font-mono text-slate-800 text-[11.5px] truncate max-w-[240px]">
                    {String(val)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Quick Map to ALL Item Details */}
      <div className="pt-2 border-t border-slate-100 space-y-2">
        <p className="text-[11px] text-slate-500 font-medium">Quick Map to Item Attribute:</p>
        <div className="space-y-2 text-xs">
          <div>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
              Identity & Taxonomy
            </span>
            <div className="flex flex-wrap gap-1">
              <button
                type="button"
                onClick={() => onAssignToField(inspectedColumn.id, 'companyCode')}
                className="px-2 py-0.8 text-[10.5px] font-medium text-purple-700 bg-purple-50 hover:bg-purple-100 rounded border border-purple-200"
              >
                + Company Code
              </button>
              <button
                type="button"
                onClick={() => onAssignToField(inspectedColumn.id, 'partNumber')}
                className="px-2 py-0.8 text-[10.5px] font-medium text-purple-700 bg-purple-50 hover:bg-purple-100 rounded border border-purple-200"
              >
                + Part # / SKU
              </button>
              <button
                type="button"
                onClick={() => onAssignToField(inspectedColumn.id, 'itemTitle')}
                className="px-2 py-0.8 text-[10.5px] font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 rounded border border-blue-200"
              >
                + Item Title
              </button>
              <button
                type="button"
                onClick={() => onAssignToField(inspectedColumn.id, 'category')}
                className="px-2 py-0.8 text-[10.5px] font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 rounded border border-blue-200"
              >
                + Category
              </button>
            </div>
          </div>

          <div>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
              Engineering Specifications
            </span>
            <div className="flex flex-wrap gap-1">
              <button
                type="button"
                onClick={() => onAssignToField(inspectedColumn.id, 'thread')}
                className="px-2 py-0.8 text-[10.5px] font-medium text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded border border-emerald-200"
              >
                + Thread & Pitch
              </button>
              <button
                type="button"
                onClick={() => onAssignToField(inspectedColumn.id, 'material')}
                className="px-2 py-0.8 text-[10.5px] font-medium text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded border border-emerald-200"
              >
                + Material / Alloy
              </button>
              <button
                type="button"
                onClick={() => onAssignToField(inspectedColumn.id, 'finish')}
                className="px-2 py-0.8 text-[10.5px] font-medium text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded border border-emerald-200"
              >
                + Finish Coating
              </button>
              <button
                type="button"
                onClick={() => onAssignToField(inspectedColumn.id, 'standard')}
                className="px-2 py-0.8 text-[10.5px] font-medium text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded border border-emerald-200"
              >
                + Standard Norm
              </button>
              <button
                type="button"
                onClick={() => onAssignToField(inspectedColumn.id, 'tensile')}
                className="px-2 py-0.8 text-[10.5px] font-medium text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded border border-emerald-200"
              >
                + Tensile Strength
              </button>
              <button
                type="button"
                onClick={() => onAssignToField(inspectedColumn.id, 'headStyle')}
                className="px-2 py-0.8 text-[10.5px] font-medium text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded border border-emerald-200"
              >
                + Head Style
              </button>
            </div>
          </div>

          <div>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
              Logistics & Cost
            </span>
            <div className="flex flex-wrap gap-1">
              <button
                type="button"
                onClick={() => onAssignToField(inspectedColumn.id, 'lotQuantity')}
                className="px-2 py-0.8 text-[10.5px] font-medium text-amber-800 bg-amber-50 hover:bg-amber-100 rounded border border-amber-200"
              >
                + Lot Qty
              </button>
              <button
                type="button"
                onClick={() => onAssignToField(inspectedColumn.id, 'unitCost')}
                className="px-2 py-0.8 text-[10.5px] font-medium text-amber-800 bg-amber-50 hover:bg-amber-100 rounded border border-amber-200"
              >
                + Contract Unit Cost
              </button>
              <button
                type="button"
                onClick={() => onAssignToField(inspectedColumn.id, 'additionalSpecs')}
                className="px-2 py-0.8 text-[10.5px] font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded border border-slate-300"
              >
                + Extra Spec
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

/* =========================================================================
   SUB-COMPONENT 3: Complete Item Schema with ALL Item Attributes
   ========================================================================= */
interface CompleteItemSchemaContentProps {
  mappings: IngestionMappingState;
  getColumnName: (id: string) => string;
  dragOverField: string | null;
  setDragOverField: (field: string | null) => void;
  onDropOnField: (e: React.DragEvent, fieldKey: keyof IngestionMappingState) => void;
  onRemoveField: (fieldKey: keyof IngestionMappingState, colId?: string) => void;
  onResetAll: () => void;
  onExport: () => void;
  isTypeMismatched: (colId: string, fieldKey: string) => boolean;
  totalMappedColumns: number;
  requiredMapped: number;
  totalRequired: number;
}

const CompleteItemSchemaContent: React.FC<CompleteItemSchemaContentProps> = ({
  mappings,
  getColumnName,
  dragOverField,
  setDragOverField,
  onDropOnField,
  onRemoveField,
  onResetAll,
  onExport,
  isTypeMismatched,
  totalMappedColumns,
  requiredMapped,
  totalRequired,
}) => {
  // Helper to render a single-item drop target
  const renderSingleFieldDropZone = (
    fieldKey: keyof IngestionMappingState,
    label: string,
    badgeText: string,
    accentColor: 'purple' | 'blue' | 'emerald' | 'amber' | 'slate',
    currentVal: string | null
  ) => {
    const isDraggedOver = dragOverField === fieldKey;
    const hasMismatch = currentVal ? isTypeMismatched(currentVal, fieldKey) : false;

    const accentClasses = {
      purple: {
        drag: 'border-purple-500 bg-purple-50/80 ring-3 ring-purple-500/20',
        badge: 'text-purple-700 bg-purple-50 border-purple-200',
        chip: hasMismatch ? 'bg-amber-50 text-amber-900 border-amber-300' : 'bg-purple-50 text-purple-900 border-purple-200',
        remove: 'text-purple-400 hover:text-red-600 hover:bg-purple-100',
      },
      blue: {
        drag: 'border-blue-500 bg-blue-50/80 ring-3 ring-blue-500/20',
        badge: 'text-blue-700 bg-blue-50 border-blue-200',
        chip: hasMismatch ? 'bg-amber-50 text-amber-900 border-amber-300' : 'bg-blue-50 text-blue-900 border-blue-200',
        remove: 'text-blue-400 hover:text-red-600 hover:bg-blue-100',
      },
      emerald: {
        drag: 'border-emerald-500 bg-emerald-50/80 ring-3 ring-emerald-500/20',
        badge: 'text-emerald-700 bg-emerald-50 border-emerald-200',
        chip: hasMismatch ? 'bg-amber-50 text-amber-900 border-amber-300' : 'bg-emerald-50 text-emerald-900 border-emerald-200',
        remove: 'text-emerald-400 hover:text-red-600 hover:bg-emerald-100',
      },
      amber: {
        drag: 'border-amber-500 bg-amber-50/80 ring-3 ring-amber-500/20',
        badge: 'text-amber-800 bg-amber-50 border-amber-200',
        chip: hasMismatch ? 'bg-amber-100 text-amber-900 border-amber-300' : 'bg-amber-50 text-amber-900 border-amber-200',
        remove: 'text-amber-500 hover:text-red-600 hover:bg-amber-100',
      },
      slate: {
        drag: 'border-slate-500 bg-slate-50 ring-3 ring-slate-400/20',
        badge: 'text-slate-700 bg-slate-100 border-slate-200',
        chip: 'bg-slate-100 text-slate-800 border-slate-300',
        remove: 'text-slate-400 hover:text-red-600 hover:bg-slate-200',
      },
    }[accentColor];

    return (
      <div
        onDragOver={(e) => {
          e.preventDefault();
          if (dragOverField !== fieldKey) setDragOverField(fieldKey);
        }}
        onDragLeave={() => setDragOverField(null)}
        onDrop={(e) => onDropOnField(e, fieldKey)}
        className={`p-2.5 rounded-lg border transition-all text-xs ${
          isDraggedOver
            ? accentClasses.drag
            : 'border-slate-200 bg-white hover:border-slate-300'
        }`}
      >
        <div className="flex items-center justify-between mb-1.5">
          <label className="font-semibold text-slate-800 flex items-center gap-1.5 text-[11.5px]">
            <span>{label}</span>
            <span className={`text-[9.5px] font-mono px-1 py-0.2 rounded border ${accentClasses.badge}`}>
              {badgeText}
            </span>
          </label>
          {currentVal && (
            <button
              type="button"
              onClick={() => onRemoveField(fieldKey)}
              className="text-[10px] text-slate-400 hover:text-red-600 transition-colors font-medium"
            >
              Clear
            </button>
          )}
        </div>

        {currentVal ? (
          <div className="flex flex-wrap gap-1 items-center">
            <span
              className={`inline-flex items-center gap-1.5 pl-2.5 pr-1.5 py-1 rounded-full text-xs font-semibold shadow-2xs border ${accentClasses.chip}`}
            >
              <span className="truncate max-w-[190px]">{getColumnName(currentVal)}</span>
              {hasMismatch && (
                <span title="Type Mismatch Warning">
                  <AlertTriangle className="w-3 h-3 text-amber-600 shrink-0" />
                </span>
              )}
              <button
                type="button"
                onClick={() => onRemoveField(fieldKey)}
                className={`w-4 h-4 rounded-full flex items-center justify-center transition-colors ${accentClasses.remove}`}
                title={`Remove ${getColumnName(currentVal)}`}
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          </div>
        ) : (
          <div
            className={`py-1.5 text-center text-[11px] rounded transition-colors border ${
              isDraggedOver
                ? 'border-blue-400 text-blue-700 font-semibold bg-blue-50/40'
                : 'border-dashed border-slate-200 text-slate-400 bg-slate-50/50'
            }`}
          >
            {isDraggedOver ? `Release to assign ${label}` : `Drop column here`}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-3.5">
      {/* Header with Completion Metrics */}
      <div className="flex items-center justify-between pb-2 border-b border-slate-100 flex-wrap gap-1">
        <div>
          <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
            <FileCode className="w-3.5 h-3.5 text-blue-600" />
            <span>Ingestion Form Schema</span>
          </h3>
          <p className="text-[10.5px] text-slate-400 font-mono">
            Fastener Master Item Schema Normalizer
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          <span
            className={`px-2 py-0.5 rounded-full text-[10.5px] font-bold border ${
              requiredMapped === totalRequired
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                : 'bg-amber-50 text-amber-700 border-amber-200'
            }`}
          >
            {requiredMapped}/{totalRequired} Required Mapped
          </span>
          <button
            type="button"
            onClick={onResetAll}
            className="text-[10.5px] text-slate-400 hover:text-red-600 font-medium ml-1 transition-colors"
            title="Reset all mapped drop zones"
          >
            Reset
          </button>
        </div>
      </div>

      {/* SECTION 1: Item Identification & CPSE Reference */}
      <div className="space-y-2 p-3 rounded-xl bg-purple-50/30 border border-purple-100">
        <h4 className="text-[11px] font-bold text-purple-900 uppercase tracking-wider flex items-center gap-1.5">
          <Building2 className="w-3.5 h-3.5 text-purple-700" />
          <span>1. Item Identification & Enterprise Codes</span>
        </h4>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {renderSingleFieldDropZone('companyCode', 'What is your company code?', 'Required', 'purple', mappings.companyCode)}
          {renderSingleFieldDropZone('partNumber', 'Catalogue / OEM Part Number', 'Key', 'purple', mappings.partNumber)}
        </div>
      </div>

      {/* SECTION 2: Item Nomenclature & Taxonomy */}
      <div className="space-y-2 p-3 rounded-xl bg-blue-50/30 border border-blue-100">
        <h4 className="text-[11px] font-bold text-blue-900 uppercase tracking-wider flex items-center gap-1.5">
          <Tag className="w-3.5 h-3.5 text-blue-700" />
          <span>2. Nomenclature & Classification</span>
        </h4>

        {/* Multi-item Description drop zone */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            if (dragOverField !== 'itemTitle') setDragOverField('itemTitle');
          }}
          onDragLeave={() => setDragOverField(null)}
          onDrop={(e) => onDropOnField(e, 'itemTitle')}
          className={`p-2.5 rounded-lg border transition-all text-xs ${
            dragOverField === 'itemTitle'
              ? 'border-blue-500 bg-blue-50/80 ring-3 ring-blue-500/20'
              : 'border-slate-200 bg-white hover:border-slate-300'
          }`}
        >
          <div className="flex items-center justify-between mb-1.5">
            <label className="font-semibold text-slate-800 flex items-center gap-1.5 text-[11.5px]">
              <span>Item Title / Description</span>
              <span className="text-[9.5px] font-mono px-1 py-0.2 rounded border text-blue-700 bg-blue-50 border-blue-200">
                Required · Multiple
              </span>
            </label>
            {mappings.itemTitle.length > 0 && (
              <button
                type="button"
                onClick={() => onRemoveField('itemTitle')}
                className="text-[10px] text-slate-400 hover:text-red-600 transition-colors font-medium"
              >
                Clear
              </button>
            )}
          </div>

          {mappings.itemTitle.length === 0 ? (
            <div className="py-2 text-center text-[11px] rounded border border-dashed border-slate-200 text-slate-400 bg-slate-50/50">
              Drop item title or raw description columns here
            </div>
          ) : (
            <div className="flex flex-wrap gap-1.5 p-1 bg-white rounded-lg border border-slate-200/90 items-center">
              {mappings.itemTitle.map((colId) => (
                <span
                  key={colId}
                  className="inline-flex items-center gap-1.5 pl-2.5 pr-1.5 py-1 rounded-full text-xs font-medium bg-blue-50 text-blue-900 border border-blue-200 shadow-2xs"
                >
                  <span className="truncate max-w-[170px]">{getColumnName(colId)}</span>
                  <button
                    type="button"
                    onClick={() => onRemoveField('itemTitle', colId)}
                    className="w-4 h-4 rounded-full flex items-center justify-center text-blue-400 hover:text-red-600 hover:bg-blue-100 transition-colors"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>

        {renderSingleFieldDropZone('category', 'Fastener Primary Category (Bolts/Nuts/...)', 'Taxonomy', 'blue', mappings.category)}
      </div>

      {/* SECTION 3: Engineering & Mechanical Specifications */}
      <div className="space-y-2 p-3 rounded-xl bg-emerald-50/30 border border-emerald-100">
        <h4 className="text-[11px] font-bold text-emerald-900 uppercase tracking-wider flex items-center gap-1.5">
          <Wrench className="w-3.5 h-3.5 text-emerald-700" />
          <span>3. Engineering & Mechanical Specifications</span>
        </h4>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {renderSingleFieldDropZone('thread', 'Thread & Pitch Specification', 'Geometry', 'emerald', mappings.thread)}
          {renderSingleFieldDropZone('material', 'Alloy & Material Grade', 'Metallurgy', 'emerald', mappings.material)}
          {renderSingleFieldDropZone('finish', 'Protective Coating & Finish', 'Surface', 'emerald', mappings.finish)}
          {renderSingleFieldDropZone('standard', 'Regulatory Standard (IS/DIN/ISO)', 'Norm', 'emerald', mappings.standard)}
          {renderSingleFieldDropZone('tensile', 'Tensile & Proof Strength Rating', 'Testing', 'emerald', mappings.tensile)}
          {renderSingleFieldDropZone('headStyle', 'Head Style & Drive Geometry', 'CAD Form', 'emerald', mappings.headStyle)}
        </div>
      </div>

      {/* SECTION 4: Commercials, Valuation & Packaging */}
      <div className="space-y-2 p-3 rounded-xl bg-amber-50/30 border border-amber-100">
        <h4 className="text-[11px] font-bold text-amber-900 uppercase tracking-wider flex items-center gap-1.5">
          <Package className="w-3.5 h-3.5 text-amber-700" />
          <span>4. Packaging, Inventory & Unit Valuation</span>
        </h4>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {renderSingleFieldDropZone('lotQuantity', 'Packaging Lot Quantity per Box', 'Numeric', 'amber', mappings.lotQuantity)}
          {renderSingleFieldDropZone('unitCost', 'Contract Unit Cost (INR ₹)', 'Numeric', 'amber', mappings.unitCost)}
        </div>
      </div>

      {/* SECTION 5: Additional / Custom ERP Attributes */}
      <div className="space-y-2 p-3 rounded-xl bg-slate-50 border border-slate-200">
        <div className="flex items-center justify-between">
          <h4 className="text-[11px] font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
            <Cpu className="w-3.5 h-3.5 text-slate-500" />
            <span>5. Additional Custom ERP Attributes</span>
          </h4>
          <span className="text-[10px] font-mono text-slate-400">
            {mappings.additionalSpecs.length} custom mapped
          </span>
        </div>

        <div
          onDragOver={(e) => {
            e.preventDefault();
            if (dragOverField !== 'additionalSpecs') setDragOverField('additionalSpecs');
          }}
          onDragLeave={() => setDragOverField(null)}
          onDrop={(e) => onDropOnField(e, 'additionalSpecs')}
          className={`p-2 rounded-lg border transition-all text-xs ${
            dragOverField === 'additionalSpecs'
              ? 'border-blue-500 bg-blue-50/80 ring-3 ring-blue-500/20'
              : 'border-slate-200 bg-white hover:border-slate-300'
          }`}
        >
          {mappings.additionalSpecs.length === 0 ? (
            <div className="py-2 text-center text-[11px] rounded border border-dashed border-slate-200 text-slate-400 bg-slate-50/50">
              Drop any remaining custom or proprietary supplier fields here
            </div>
          ) : (
            <div className="flex flex-wrap gap-1.5 p-1 bg-white rounded-lg border border-slate-200 items-center">
              {mappings.additionalSpecs.map((colId) => (
                <span
                  key={colId}
                  className="inline-flex items-center gap-1.5 pl-2.5 pr-1.5 py-1 rounded-full text-xs font-medium bg-slate-100 text-slate-800 border border-slate-300 shadow-2xs"
                >
                  <span className="truncate max-w-[160px]">{getColumnName(colId)}</span>
                  <button
                    type="button"
                    onClick={() => onRemoveField('additionalSpecs', colId)}
                    className="w-4 h-4 rounded-full flex items-center justify-center text-slate-400 hover:text-red-600 hover:bg-slate-200 transition-colors"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Export Schema Footer */}
      <div className="pt-3 border-t border-slate-200 flex items-center justify-between">
        <span className="text-[11px] text-slate-500 font-mono">
          TOTAL ATTRIBUTES MAPPED: <strong>{totalMappedColumns}</strong> / {DATASET_COLUMNS.length}
        </span>
        <button
          type="button"
          onClick={onExport}
          className="inline-flex items-center gap-2 px-5 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors shadow-xs"
        >
          <Download className="w-4 h-4" />
          <span>Export Schema</span>
        </button>
      </div>
    </div>
  );
};
