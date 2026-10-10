import React, { useState, useMemo } from 'react';
import { Group, Panel, Separator } from 'react-resizable-panels';
import { DatasetColumn, IngestionPrefill, IngestionPrefillAttr } from '../../types';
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
  FileCode,
} from 'lucide-react';

export interface MappedAttr {
  colId: string;
  customLabel: string;
}

export interface IngestionMappingState {
  companyCode: string | null;
  information: MappedAttr[];
  technicalAttributes: MappedAttr[];
  inventoryInfo: MappedAttr[];
}

const INITIAL_MAPPINGS: IngestionMappingState = {
  companyCode: 'col_comp_code',
  information: [
    { colId: 'col_item_title', customLabel: 'Item Description Title' },
    { colId: 'col_item_sku', customLabel: 'GeM Catalogue / OEM Part Number' },
    { colId: 'col_category', customLabel: 'Fastener Primary Category' },
  ],
  technicalAttributes: [
    { colId: 'col_thread', customLabel: 'Thread Specification & Pitch' },
    { colId: 'col_material', customLabel: 'Alloy & Material Grade' },
    { colId: 'col_finish', customLabel: 'Protective Coating & Finish' },
    { colId: 'col_standard', customLabel: 'Regulatory Standard (IS/DIN/ISO/ASTM)' },
    { colId: 'col_tensile', customLabel: 'Tensile & Proof Rating' },
    { colId: 'col_head_style', customLabel: 'Head Style & Drive Type' },
  ],
  inventoryInfo: [
    { colId: 'col_lot_qty', customLabel: 'Packaging Quantity per Box' },
    { colId: 'col_unit_cost', customLabel: 'GeM Contract Unit Cost (INR ₹)' },
  ],
};

export const AddItemsView: React.FC<{ onExportPrefill?: (payload: IngestionPrefill) => void }> = ({
  onExportPrefill,
}) => {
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
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [activeMobileWorkspaceTab, setActiveMobileWorkspaceTab] = useState<'columns' | 'inspect' | 'form'>('columns');

  // Push current state to undo stack
  const pushHistory = () => {
    setHistory((prev) => [
      ...prev.slice(-19),
      {
        companyCode: mappings.companyCode,
        information: mappings.information.map((m) => ({ ...m })),
        technicalAttributes: mappings.technicalAttributes.map((m) => ({ ...m })),
        inventoryInfo: mappings.inventoryInfo.map((m) => ({ ...m })),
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

  const toPrefillAttr = (m: MappedAttr): IngestionPrefillAttr => {
    const col = getColumnObj(m.colId);
    return {
      colId: m.colId,
      label: m.customLabel,
      sampleValue: col ? String(col.sampleValues[0] ?? '') : '',
    };
  };

  // Check if a column is currently mapped anywhere
  const isColMapped = (id: string) => {
    return (
      mappings.companyCode === id ||
      mappings.information.some((m) => m.colId === id) ||
      mappings.technicalAttributes.some((m) => m.colId === id) ||
      mappings.inventoryInfo.some((m) => m.colId === id)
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
    mappings.information.forEach((m) => set.add(m.colId));
    mappings.technicalAttributes.forEach((m) => set.add(m.colId));
    mappings.inventoryInfo.forEach((m) => set.add(m.colId));
    return set.size;
  }, [mappings]);

  const unmappedCount = columns.length - totalMappedColumns;

  // Check required fields completion (Company Code + Information + Technical Attributes)
  const requiredMapped =
    (mappings.companyCode ? 1 : 0) +
    (mappings.information.length > 0 ? 1 : 0) +
    (mappings.technicalAttributes.length > 0 ? 1 : 0);
  const totalRequired = 3; // Company Code, Information, Technical Attributes

  // Check type mismatch (only Company Code is strictly a string code)
  const isTypeMismatched = (colId: string, fieldKey: string) => {
    const col = getColumnObj(colId);
    if (!col) return false;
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

    if (fieldKey === 'companyCode') {
      setMappings((prev) => ({
        ...prev,
        companyCode: draggedColId,
      }));
      showToast(`Assigned '${getColumnName(draggedColId)}'.`);
    } else {
      const arr = mappings[fieldKey] as MappedAttr[];
      if (!arr.some((m) => m.colId === draggedColId)) {
        setMappings((prev) => ({
          ...prev,
          [fieldKey]: [...arr, { colId: draggedColId, customLabel: getColumnName(draggedColId) }],
        }));
        showToast(`Added '${getColumnName(draggedColId)}' to ${String(fieldKey)}.`);
      }
    }

    setDraggedColId(null);
  };

  // Direct Assign to specific field
  const handleAssignToField = (colId: string, fieldKey: keyof IngestionMappingState) => {
    pushHistory();
    if (fieldKey === 'companyCode') {
      setMappings((prev) => ({
        ...prev,
        companyCode: colId,
      }));
      showToast(`Assigned '${getColumnName(colId)}'.`);
    } else {
      const arr = mappings[fieldKey] as MappedAttr[];
      if (!arr.some((m) => m.colId === colId)) {
        setMappings((prev) => ({
          ...prev,
          [fieldKey]: [...arr, { colId, customLabel: getColumnName(colId) }],
        }));
        showToast(`Added '${getColumnName(colId)}'.`);
      }
    }
  };

  // Rename custom label for Information / Technical / Inventory entries
  const handleRenameLabel = (
    fieldKey: 'information' | 'technicalAttributes' | 'inventoryInfo',
    colId: string,
    newLabel: string
  ) => {
    setMappings((prev) => ({
      ...prev,
      [fieldKey]: prev[fieldKey].map((m) =>
        m.colId === colId ? { ...m, customLabel: newLabel } : m
      ),
    }));
  };

  // Remove field mapping
  const handleRemoveField = (fieldKey: keyof IngestionMappingState, colId?: string) => {
    pushHistory();
    if (fieldKey === 'companyCode') {
      setMappings((prev) => ({
        ...prev,
        companyCode: null,
      }));
    } else {
      const arr = mappings[fieldKey] as MappedAttr[];
      setMappings((prev) => ({
        ...prev,
        [fieldKey]: colId ? arr.filter((m) => m.colId !== colId) : [],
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
      handleAssignToField(col.id, 'information');
    } else if (e.key === '3') {
      e.preventDefault();
      handleAssignToField(col.id, 'technicalAttributes');
    } else if (e.key === '4') {
      e.preventDefault();
      handleAssignToField(col.id, 'inventoryInfo');
    } else if (e.key === 'Delete' || e.key === 'Backspace') {
      e.preventDefault();
      pushHistory();
      // Unmap from all fields
      setMappings((prev) => ({
        companyCode: prev.companyCode === col.id ? null : prev.companyCode,
        information: prev.information.filter((m) => m.colId !== col.id),
        technicalAttributes: prev.technicalAttributes.filter((m) => m.colId !== col.id),
        inventoryInfo: prev.inventoryInfo.filter((m) => m.colId !== col.id),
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
      information: [],
      technicalAttributes: [],
      inventoryInfo: [],
    });
    showToast('Cleared all active column mappings.');
  };

  // Auto-Map to 4-field schema
  const handleAutoMap = () => {
    pushHistory();
    const nextState: IngestionMappingState = {
      companyCode: null,
      information: [],
      technicalAttributes: [],
      inventoryInfo: [],
    };

    let mappedCount = 0;

    columns.forEach((col) => {
      const combined = `${col.id} ${col.name} ${col.displayName}`.toLowerCase();
      const label = col.displayName;

      if (combined.includes('comp_code') || combined.includes('buyer_cpse')) {
        nextState.companyCode = col.id;
        mappedCount++;
      } else if (
        combined.includes('lot_qty') ||
        combined.includes('packaging_qty') ||
        combined.includes('unit_cost') ||
        combined.includes('cost_inr') ||
        combined.includes('price') ||
        combined.includes('location') ||
        combined.includes('bin') ||
        combined.includes('warehouse') ||
        combined.includes('facility') ||
        combined.includes('stock') ||
        combined.includes('reorder') ||
        combined.includes('moq')
      ) {
        nextState.inventoryInfo.push({ colId: col.id, customLabel: label });
        mappedCount++;
      } else if (
        combined.includes('thread') ||
        combined.includes('material') ||
        combined.includes('alloy') ||
        combined.includes('finish') ||
        combined.includes('coating') ||
        combined.includes('standard') ||
        combined.includes('regulatory') ||
        combined.includes('din') ||
        combined.includes('iso') ||
        combined.includes('astm') ||
        combined.includes('tensile') ||
        combined.includes('yield') ||
        combined.includes('proof') ||
        combined.includes('head_drive') ||
        combined.includes('head_style') ||
        combined.includes('grade') ||
        combined.includes('class') ||
        combined.includes('pitch') ||
        combined.includes('geometry') ||
        combined.includes('metallurgy') ||
        combined.includes('surface')
      ) {
        nextState.technicalAttributes.push({ colId: col.id, customLabel: label });
        mappedCount++;
      } else {
        // Everything else (titles, SKUs, categories, unclassified) -> Information
        nextState.information.push({ colId: col.id, customLabel: label });
        mappedCount++;
      }
    });

    setMappings(nextState);
    showToast(`Auto-mapped all ${mappedCount} columns to 4-field schema!`);
  };

  const handleExport = () => {
    if (!mappings.companyCode) {
      showToast('Please assign "Company Code" column.');
      return;
    }
    if (mappings.information.length === 0) {
      showToast('Please map at least one column for Information.');
      return;
    }
    if (mappings.technicalAttributes.length === 0) {
      showToast('Please map at least one column for Technical Attributes.');
      return;
    }
    // Hand the mapped schema to NID creation (admin picks it up from the banner there).
    if (onExportPrefill) {
      const companyCol = getColumnObj(mappings.companyCode);
      onExportPrefill({
        datasetSource: selectedDatasetName,
        exportedAt: new Date().toISOString(),
        companyCode: companyCol
          ? {
              colId: companyCol.id,
              label: getColumnName(companyCol.id),
              sampleValue: String(companyCol.sampleValues[0] ?? ''),
            }
          : null,
        information: mappings.information.map(toPrefillAttr),
        technical: mappings.technicalAttributes.map(toPrefillAttr),
        inventory: mappings.inventoryInfo.map(toPrefillAttr),
      });
      showToast('Exported successfully. Prefill ready for NID creation.');
    } else {
      showToast('Exported successfully.');
    }
    setStep(1);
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
              title="Fuzzy matches all source headers to 4-field item schema"
            >
              <Sparkles className="w-3.5 h-3.5 text-blue-600" />
              <span>Auto-Map to 4 Fields</span>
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

              {/* PANEL 3: Ingestion Form Schema with 4 fields */}
              <Panel id="form-panel" minSize="26%" defaultSize="42%" className="bg-white p-4 flex flex-col overflow-y-auto custom-scrollbar">
                <CompleteItemSchemaContent
                  mappings={mappings}
                  getColumnName={getColumnName}
                  dragOverField={dragOverField}
                  setDragOverField={setDragOverField}
                  onDropOnField={handleDropOnField}
                  onRemoveField={handleRemoveField}
                  onRenameLabel={handleRenameLabel}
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
                onRenameLabel={handleRenameLabel}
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
        <span className="truncate">[1] Code · [2] Info · [3] Tech · [4] Inventory</span>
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

      {/* Quick Map to 4 fields */}
      <div className="pt-2 border-t border-slate-100 space-y-2">
        <p className="text-[11px] text-slate-500 font-medium">Quick Map to Field:</p>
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
            onClick={() => onAssignToField(inspectedColumn.id, 'information')}
            className="px-2 py-0.8 text-[10.5px] font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 rounded border border-blue-200"
          >
            + Information
          </button>
          <button
            type="button"
            onClick={() => onAssignToField(inspectedColumn.id, 'technicalAttributes')}
            className="px-2 py-0.8 text-[10.5px] font-medium text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded border border-emerald-200"
          >
            + Technical Attribute
          </button>
          <button
            type="button"
            onClick={() => onAssignToField(inspectedColumn.id, 'inventoryInfo')}
            className="px-2 py-0.8 text-[10.5px] font-medium text-amber-800 bg-amber-50 hover:bg-amber-100 rounded border border-amber-200"
          >
            + Inventory Info
          </button>
        </div>
      </div>
    </div>
  );
};

/* =========================================================================
   SUB-COMPONENT 3: 4-Field Item Schema (Company Code, Information,
   Technical Attributes, Inventory Info)
   ========================================================================= */
interface CompleteItemSchemaContentProps {
  mappings: IngestionMappingState;
  getColumnName: (id: string) => string;
  dragOverField: string | null;
  setDragOverField: (field: string | null) => void;
  onDropOnField: (e: React.DragEvent, fieldKey: keyof IngestionMappingState) => void;
  onRemoveField: (fieldKey: keyof IngestionMappingState, colId?: string) => void;
  onRenameLabel: (
    fieldKey: 'information' | 'technicalAttributes' | 'inventoryInfo',
    colId: string,
    newLabel: string
  ) => void;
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
  onRenameLabel,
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

  // Helper to render a multi-item drop zone with free-text rename per column
  const renderMultiFieldDropZone = (
    fieldKey: 'information' | 'technicalAttributes' | 'inventoryInfo',
    title: string,
    badgeText: string,
    emptyHint: string,
    items: MappedAttr[],
    accent: 'blue' | 'emerald' | 'amber'
  ) => {
    const isDraggedOver = dragOverField === fieldKey;
    const styles = {
      blue: {
        box: 'bg-blue-50/30 border-blue-100',
        heading: 'text-blue-900',
        badge: 'text-blue-700 bg-blue-50 border-blue-200',
        chip: 'bg-blue-50 text-blue-900 border-blue-200',
        remove: 'text-blue-400 hover:text-red-600 hover:bg-blue-100',
        dropActive: 'border-blue-500 bg-blue-50/80 ring-3 ring-blue-500/20',
      },
      emerald: {
        box: 'bg-emerald-50/30 border-emerald-100',
        heading: 'text-emerald-900',
        badge: 'text-emerald-700 bg-emerald-50 border-emerald-200',
        chip: 'bg-emerald-50 text-emerald-900 border-emerald-200',
        remove: 'text-emerald-400 hover:text-red-600 hover:bg-emerald-100',
        dropActive: 'border-emerald-500 bg-emerald-50/80 ring-3 ring-emerald-500/20',
      },
      amber: {
        box: 'bg-amber-50/30 border-amber-100',
        heading: 'text-amber-900',
        badge: 'text-amber-800 bg-amber-50 border-amber-200',
        chip: 'bg-amber-50 text-amber-900 border-amber-200',
        remove: 'text-amber-500 hover:text-red-600 hover:bg-amber-100',
        dropActive: 'border-amber-500 bg-amber-50/80 ring-3 ring-amber-500/20',
      },
    }[accent];

    return (
      <div className={`space-y-2 p-3 rounded-xl border ${styles.box}`}>
        <div className="flex items-center justify-between gap-2">
          <h4 className={`text-[11px] font-bold uppercase tracking-wider flex items-center gap-1.5 ${styles.heading}`}>
            <span>{title}</span>
            <span className={`text-[9.5px] font-mono px-1 py-0.2 rounded border ${styles.badge}`}>
              {badgeText}
            </span>
          </h4>
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-mono text-slate-400">{items.length} mapped</span>
            {items.length > 0 && (
              <button
                type="button"
                onClick={() => onRemoveField(fieldKey)}
                className="text-[10px] text-slate-400 hover:text-red-600 transition-colors font-medium"
              >
                Clear
              </button>
            )}
          </div>
        </div>

        <div
          onDragOver={(e) => {
            e.preventDefault();
            if (dragOverField !== fieldKey) setDragOverField(fieldKey);
          }}
          onDragLeave={() => setDragOverField(null)}
          onDrop={(e) => onDropOnField(e, fieldKey)}
          className={`p-2 rounded-lg border transition-all text-xs ${
            isDraggedOver ? styles.dropActive : 'border-slate-200 bg-white hover:border-slate-300'
          }`}
        >
          {items.length === 0 ? (
            <div className="py-2 text-center text-[11px] rounded border border-dashed border-slate-200 text-slate-400 bg-slate-50/50">
              {emptyHint}
            </div>
          ) : (
            <div className="space-y-1.5">
              {items.map((m) => (
                <div
                  key={m.colId}
                  className={`flex items-center gap-2 pl-2.5 pr-1.5 py-1.5 rounded-lg text-xs border shadow-2xs ${styles.chip}`}
                >
                  <span
                    className="font-mono text-[10px] text-slate-500 truncate max-w-[140px] shrink-0"
                    title={`Source: ${getColumnName(m.colId)}`}
                  >
                    {getColumnName(m.colId)}
                  </span>
                  <input
                    type="text"
                    value={m.customLabel}
                    onChange={(e) => onRenameLabel(fieldKey, m.colId, e.target.value)}
                    placeholder="Display name…"
                    className="flex-1 min-w-0 px-2 py-1 text-xs font-medium bg-white border border-slate-200 rounded-md focus:outline-hidden focus:ring-1 focus:ring-blue-500 text-slate-900"
                    title="Rename how this column appears for the item"
                  />
                  <button
                    type="button"
                    onClick={() => onRemoveField(fieldKey, m.colId)}
                    className={`w-5 h-5 rounded-full flex items-center justify-center transition-colors shrink-0 ${styles.remove}`}
                    title={`Remove ${getColumnName(m.colId)}`}
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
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
            4-Field Item Schema Normalizer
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

      {/* SECTION 1: Company Codes (single mapping) */}
      <div className="space-y-2 p-3 rounded-xl bg-purple-50/30 border border-purple-100">
        <h4 className="text-[11px] font-bold text-purple-900 uppercase tracking-wider flex items-center gap-1.5">
          <Building2 className="w-3.5 h-3.5 text-purple-700" />
          <span>1. Company Codes</span>
        </h4>
        <p className="text-[11px] text-purple-900/60">
          Item code used within company — map exactly one column.
        </p>
        {renderSingleFieldDropZone('companyCode', 'Company item code', 'Required · Single', 'purple', mappings.companyCode)}
      </div>

      {renderMultiFieldDropZone(
        'information',
        '2. Information',
        'Required · Multiple · Renamable',
        'Drop any descriptive columns here — then rename how each appears',
        mappings.information,
        'blue'
      )}

      {renderMultiFieldDropZone(
        'technicalAttributes',
        '3. Technical Attributes',
        'Required · Multiple · Renamable',
        'Drop technical / spec columns here — then rename how each appears',
        mappings.technicalAttributes,
        'emerald'
      )}

      {renderMultiFieldDropZone(
        'inventoryInfo',
        '4. Additional Info → Company Inventory',
        'Optional · Multiple · Renamable',
        'Drop stock / location / cost columns here for the Item Card inventory tab',
        mappings.inventoryInfo,
        'amber'
      )}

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
