import React, { useState } from 'react';
import { NIDCreationRequest, FastenerItem, IngestionPrefill } from '../../types';
import { NID_CREATION_REQUESTS } from '../../data/mockData';
import {
  FileKey,
  Plus,
  CheckCircle2,
  Clock,
  Sparkles,
  Trash2,
  Check,
  Eye,
  X,
  Ban,
} from 'lucide-react';
import { NIDBadge } from '../NIDBadge';

interface CreateNewNIDViewProps {
  onAddNewNIDToCatalog?: (newItem: FastenerItem) => void;
  /** Pending ingestion export waiting to prefill this form (no auto-apply). */
  ingestionPrefill?: IngestionPrefill | null;
  onConsumeIngestionPrefill?: () => void;
}

interface CustomSpecField {
  id: string;
  key: string;
  value: string;
  /** Standard names this row is visible for. Empty = shared across all standards. */
  standards: string[];
}

interface CustomCardField {
  id: string;
  label: string;
  value: string;
  /** Standard names this card is visible for. Empty = shared across all standards. */
  standards: string[];
}

const splitStandards = (raw: string): string[] => {
  const parts = raw
    .split('/')
    .map((t) => t.trim())
    .filter(Boolean);
  return parts.length > 0 ? parts : ['IS 1367 / DIN / ISO'];
};

// Scope helpers: a row is "for everyone" (shared base) when its scope covers
// every current standard, or when it has no selection at all (fallback).
const cleanNames = (names: string[]): string[] => names.map((s) => s.trim()).filter(Boolean);

const coversAllStandards = (scope: string[], all: string[]): boolean => {
  const cleanAll = cleanNames(all);
  if (cleanAll.length === 0) return true;
  const cleanScope = cleanNames(scope);
  if (cleanScope.length === 0) return true;
  return cleanAll.every((s) => cleanScope.includes(s));
};

export const CreateNewNIDView: React.FC<CreateNewNIDViewProps> = ({
  onAddNewNIDToCatalog,
  ingestionPrefill,
  onConsumeIngestionPrefill,
}) => {
  const [requests, setRequests] = useState<NIDCreationRequest[]>(NID_CREATION_REQUESTS);
  const [notification, setNotification] = useState<string | null>(null);

  const [standardTitle, setStandardTitle] = useState('');

  // Engineering Summary — identical to the Item Card's "Engineering Summary" block.
  const [engineeringSummary, setEngineeringSummary] = useState('');

  // Regulatory standards — first entry is the base standard, rest become variants.
  // One default row (as before); everything else on the form starts blank.
  const [standardsList, setStandardsList] = useState<string[]>(['IS 1367 / DIN / ISO']);

  // 5-segment UNSPSC NID code helper matching official specification
  const generateStandardNID = (cat: string) => {
    const c = cat.toLowerCase();
    let classCode = '01';
    if (c.includes('bolt')) classCode = '01';
    else if (c.includes('nut')) classCode = '02';
    else if (c.includes('screw')) classCode = '03';
    else if (c.includes('washer')) classCode = '04';
    else if (c.includes('pin') || c.includes('rivet')) classCode = '05';
    else classCode = '06';
    const randomItemNum = Math.floor(89010 + Math.random() * 980);
    return `NID-40-14-${classCode}-${randomItemNum}`;
  };

  // NID Code stays blank until the admin types it or presses AI Generate.
  const [nidCode, setNidCode] = useState('');

  // Category with "+ Add Category" option at bottom
  const [categoriesList, setCategoriesList] = useState<string[]>([
    'Bolts',
    'Nuts',
    'Screws',
    'Washers',
    'Pins',
  ]);
  const [selectedCategory, setSelectedCategory] = useState<string>('');
  const [isAddingNewCategory, setIsAddingNewCategory] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');

  // Dynamic custom specifications (Item Card "Technical Standard Attributes" table rows)
  // Default scope = shared across all standards ("for everyone").
  // Starts blank — no preset rows.
  const [customSpecs, setCustomSpecs] = useState<CustomSpecField[]>([]);

  // Dynamic core specification cards (Item Card flash cards in the core grid)
  // Default scope = shared across all standards ("for everyone").
  const [customCards, setCustomCards] = useState<CustomCardField[]>([]);

  // Request details viewer (modal)
  const [viewingRequestId, setViewingRequestId] = useState<string | null>(null);

  const showNotification = (msg: string) => {
    setNotification(msg);
    setTimeout(() => setNotification(null), 4000);
  };

  // Scope chip strip: toggle which of the form's standards a row is visible
  // for. All selected (default) = shared across every standard, matching the
  // Item Card's shared vs per-standard logic.
  const renderScopeChips = (
    selected: string[],
    onToggle: (std: string) => void,
    onSelectAll: () => void
  ) => {
    const allSelected = coversAllStandards(selected, standardsList);
    return (
      <div className="flex flex-wrap items-center gap-1">
        <span className="text-[10px] font-mono text-slate-400 mr-0.5">Visible for:</span>
        {standardsList.map((raw, i) => {
          const label = raw.trim() || `Standard ${i + 1}`;
          const on = selected.includes(raw);
          return (
            <button
              key={`${raw}-${i}`}
              type="button"
              onClick={() => onToggle(raw)}
              title={on ? `Hide for ${label}` : `Show for ${label}`}
              className={`px-2 py-0.5 text-[10.5px] font-semibold rounded-md border transition-colors ${
                on
                  ? 'text-white bg-purple-600 border-purple-600 hover:bg-purple-700'
                  : 'text-slate-500 bg-white border-slate-300 hover:border-purple-400 hover:text-purple-700'
              }`}
            >
              {label}
            </button>
          );
        })}
        {!allSelected && (
          <button
            type="button"
            onClick={onSelectAll}
            className="px-2 py-0.5 text-[10.5px] font-semibold rounded-md border text-purple-700 bg-purple-50 border-purple-200 hover:bg-purple-100 transition-colors"
            title="Make visible for all standards"
          >
            All
          </button>
        )}
      </div>
    );
  };

  const handleAddSpecField = () => {
    const newField: CustomSpecField = {
      id: Date.now().toString(),
      key: '',
      value: '',
      standards: [...standardsList],
    };
    setCustomSpecs([...customSpecs, newField]);
  };

  const handleRemoveSpecField = (id: string) => {
    setCustomSpecs(customSpecs.filter((s) => s.id !== id));
  };

  const handleUpdateSpecField = (id: string, field: 'key' | 'value', val: string) => {
    setCustomSpecs(
      customSpecs.map((s) => (s.id === id ? { ...s, [field]: val } : s))
    );
  };

  // Per-row standard scope: toggle one standard, or reset to all ("for everyone").
  const handleToggleSpecScope = (id: string, std: string) => {
    setCustomSpecs((prev) =>
      prev.map((s) =>
        s.id === id
          ? {
              ...s,
              standards: s.standards.includes(std)
                ? s.standards.filter((x) => x !== std)
                : [...s.standards, std],
            }
          : s
      )
    );
  };

  const handleSpecScopeAll = (id: string) => {
    setCustomSpecs((prev) =>
      prev.map((s) => (s.id === id ? { ...s, standards: [...standardsList] } : s))
    );
  };

  const handleAddStandard = () => {
    setStandardsList((prev) => [...prev, '']);
    // Rows scoped to "everyone" stay "everyone": include the new standard in
    // rows that covered all previous standards.
    setCustomSpecs((prev) =>
      prev.map((s) => (coversAllStandards(s.standards, standardsList) ? { ...s, standards: [...s.standards, ''] } : s))
    );
    setCustomCards((prev) =>
      prev.map((c) => (coversAllStandards(c.standards, standardsList) ? { ...c, standards: [...c.standards, ''] } : c))
    );
  };

  const handleUpdateStandard = (idx: number, val: string) => {
    const oldName = standardsList[idx];
    setStandardsList((prev) => prev.map((s, i) => (i === idx ? val : s)));
    // Keep row scopes in sync with the rename.
    const remap = <T extends { standards: string[] }>(rows: T[]): T[] =>
      rows.map((r) => ({ ...r, standards: r.standards.map((s) => (s === oldName ? val : s)) }));
    setCustomSpecs((prev) => remap(prev));
    setCustomCards((prev) => remap(prev));
  };

  const handleRemoveStandard = (idx: number) => {
    const removed = standardsList[idx];
    setStandardsList((prev) => prev.filter((_, i) => i !== idx));
    // Drop the removed standard from scopes; rows left with nothing fall back
    // to shared (base) at submit so data is never silently dropped.
    const strip = <T extends { standards: string[] }>(rows: T[]): T[] =>
      rows.map((r) => ({ ...r, standards: r.standards.filter((s) => s !== removed) }));
    setCustomSpecs((prev) => strip(prev));
    setCustomCards((prev) => strip(prev));
  };

  const handleAddCardField = () => {
    setCustomCards((prev) => [...prev, { id: Date.now().toString(), label: '', value: '', standards: [...standardsList] }]);
  };

  const handleRemoveCardField = (id: string) => {
    setCustomCards((prev) => prev.filter((c) => c.id !== id));
  };

  const handleUpdateCardField = (id: string, field: 'label' | 'value', val: string) => {
    setCustomCards((prev) => prev.map((c) => (c.id === id ? { ...c, [field]: val } : c)));
  };

  const handleToggleCardScope = (id: string, std: string) => {
    setCustomCards((prev) =>
      prev.map((c) =>
        c.id === id
          ? {
              ...c,
              standards: c.standards.includes(std)
                ? c.standards.filter((x) => x !== std)
                : [...c.standards, std],
            }
          : c
      )
    );
  };

  const handleCardScopeAll = (id: string) => {
    setCustomCards((prev) =>
      prev.map((c) => (c.id === id ? { ...c, standards: [...standardsList] } : c))
    );
  };

  const handleRejectRequest = (id: string) => {
    setRequests((prev) => prev.map((r) => (r.id === id ? { ...r, status: 'rejected' as const } : r)));
    if (viewingRequestId === id) setViewingRequestId(null);
    showNotification('Request rejected and removed from the pending queue.');
  };

  const handleCategoryChange = (val: string) => {
    if (val === '__ADD_NEW__') {
      setIsAddingNewCategory(true);
    } else {
      setSelectedCategory(val);
      setIsAddingNewCategory(false);
      // Never auto-regenerate: a typed or generated code stays untouched.
    }
  };

  const handleSaveNewCategory = () => {
    const trimmed = newCategoryName.trim();
    if (!trimmed) return;
    if (!categoriesList.includes(trimmed)) {
      setCategoriesList([...categoriesList, trimmed]);
    }
    setSelectedCategory(trimmed);
    setIsAddingNewCategory(false);
    setNewCategoryName('');
  };

  // ✦ AI-generate a fresh NID code for the selected category (blank until pressed).
  const handleAIGenerateNID = () => {
    if (!selectedCategory) {
      showNotification('Select a category first.');
      return;
    }
    setNidCode(generateStandardNID(selectedCategory));
    showNotification('✦ AI generated a fresh NID code. Review before submitting.');
  };

  // AI Fill Details from a request (Fills the details into the form above, does NOT create NID)
  const handleAIFillDetails = (req: NIDCreationRequest) => {
    setStandardTitle(req.itemName);
    setEngineeringSummary(req.detailedDescription ?? '');
    if (!categoriesList.includes(req.category)) {
      setCategoriesList([...categoriesList, req.category]);
    }
    setSelectedCategory(req.category);

    // Standards list (first = base standard shown on the card)
    const standards = (req.standards && req.standards.length > 0 ? req.standards : splitStandards(req.proposedSpecs.standard)).filter((s) => s.trim());
    const fullStandards = standards.length > 0 ? standards : ['IS 1367 / DIN / ISO'];
    setStandardsList(fullStandards);

    // Core Specification cards seeded from the request's proposed specs.
    const stamp = `ai-${Date.now().toString(36)}`;
    setCustomCards([
      ...(req.proposedSpecs.thread?.trim()
        ? [{ id: `${stamp}-thread`, label: 'Thread Pitch & Size', value: req.proposedSpecs.thread.trim(), standards: [...fullStandards] }]
        : []),
      ...(req.proposedSpecs.material?.trim()
        ? [{ id: `${stamp}-material`, label: 'Metallurgy Material', value: req.proposedSpecs.material.trim(), standards: [...fullStandards] }]
        : []),
      ...(req.proposedSpecs.finish?.trim()
        ? [{ id: `${stamp}-finish`, label: 'Protective Finish / Coating', value: req.proposedSpecs.finish.trim(), standards: [...fullStandards] }]
        : []),
      ...((req.customCards ?? []).map((c, idx) => ({ id: `c-${idx}`, label: c.label, value: c.value, standards: [...fullStandards] }))),
    ]);

    // Detail table rows (1:1 with the card, scoped to all standards)
    const detailEntries = Object.entries(req.detailedSpecs ?? {});
    setCustomSpecs(
      detailEntries.length > 0
        ? detailEntries.map(([key, value], idx) => ({ id: `f-${idx}`, key, value, standards: [...fullStandards] }))
        : [
            { id: 'f-t', key: 'Tensile Rating', value: req.proposedSpecs.tensile, standards: [...fullStandards] },
            { id: 'f-s', key: 'Regulatory Note', value: req.proposedSpecs.standard, standards: [...fullStandards] },
          ]
    );

    // Auto suggest standard formatted NID base matching official UNSPSC format
    setNidCode(generateStandardNID(req.category));

    showNotification(`✦ AI filled form with parameters from Request ${req.requestId}. Review and submit to create NID.`);

    // Scroll smoothly to top form
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Apply an ingestion export into this form (replace mode for specs; identity
  // fields are only filled when currently empty). Inventory columns and the
  // company code are intentionally NOT carried into the master record.
  const handleApplyIngestionPrefill = () => {
    if (!ingestionPrefill) return;
    const scopeAll = [...standardsList];

    const stamp = Date.now().toString();
    setCustomSpecs([
      ...ingestionPrefill.technical.map((a, i) => ({
        id: `p-t-${stamp}-${i}`,
        key: a.label,
        value: a.sampleValue,
        standards: [...scopeAll],
      })),
      ...ingestionPrefill.information.map((a, i) => ({
        id: `p-i-${stamp}-${i}`,
        key: a.label,
        value: a.sampleValue,
        standards: [...scopeAll],
      })),
    ]);

    const catAttr = ingestionPrefill.information.find((a) =>
      a.label.toLowerCase().includes('categor')
    );
    const catSample = catAttr?.sampleValue.trim() ?? '';
    if (catSample) {
      const existing = categoriesList.find((c) => c.toLowerCase() === catSample.toLowerCase());
      if (existing) {
        setSelectedCategory(existing);
      } else {
        setCategoriesList((prev) => [...prev, catSample]);
        setSelectedCategory(catSample);
      }
    }
    if (!standardTitle.trim() && ingestionPrefill.information[0]?.sampleValue.trim()) {
      setStandardTitle(ingestionPrefill.information[0].sampleValue.trim());
    }

    onConsumeIngestionPrefill?.();
    showNotification(
      `Applied ingestion prefill from ${ingestionPrefill.datasetSource}. Inventory columns are company data and were not carried in — review and submit to create NID.`
    );
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Main Admin registers the NID
  const handleCreateNewNID = (e: React.FormEvent) => {
    e.preventDefault();
    if (!standardTitle.trim()) {
      showNotification('Standard Title is mandatory.');
      return;
    }
    if (!nidCode.trim()) {
      showNotification('NID Code is mandatory. Type it or press ✦ AI Generate.');
      return;
    }
    if (!selectedCategory) {
      showNotification('Please select a category.');
      return;
    }

    const standardNames = standardsList.map((s) => s.trim()).filter(Boolean);
    if (standardNames.length === 0) {
      showNotification('Please add at least one standard.');
      return;
    }

    // Partition detail rows / custom cards into shared (base, visible for every
    // standard) vs standard-specific (per-variant overrides) using row scopes.
    const sharedDetails: Record<string, string> = {};
    const detailOverrides: Record<string, string>[] = standardNames.map(() => ({}));
    customSpecs.forEach((s) => {
      const key = s.key.trim();
      const value = s.value.trim();
      if (!key || !value) return;
      if (coversAllStandards(s.standards, standardNames)) {
        sharedDetails[key] = value;
      } else {
        cleanNames(s.standards).forEach((name) => {
          const vi = standardNames.indexOf(name);
          if (vi >= 0) detailOverrides[vi][key] = value;
        });
      }
    });

    const sharedCards: { id: string; label: string; value: string }[] = [];
    const cardOverrides: Record<string, { label: string; value: string }>[] = standardNames.map(() => ({}));
    customCards.forEach((c) => {
      const label = c.label.trim();
      const value = c.value.trim();
      if (!label || !value) return;
      const stableId = `custom-${c.id}`;
      if (coversAllStandards(c.standards, standardNames)) {
        sharedCards.push({ id: stableId, label, value });
      } else {
        cleanNames(c.standards).forEach((name) => {
          const vi = standardNames.indexOf(name);
          if (vi >= 0) cardOverrides[vi][stableId] = { label, value };
        });
      }
    });

    // Fixed core values: only the base standard is compulsory (it drives
    // standard-switching on the card). Thread / material / finish / grade stay
    // empty unless an admin fills them later in the Item Card editor.
    const baseMainSpecs = {
      thread: '',
      material: '',
      finish: '',
      gradeOrClass: '',
      standard: '',
    };
    baseMainSpecs.standard = standardNames[0];

    const newItem: FastenerItem = {
      id: nidCode.trim(),
      name: standardTitle.trim(),
      category: selectedCategory,
      companyCode: undefined,
      shortDescription: `${standardTitle.trim()} registered under National Item Database code ${nidCode.trim()}.`,
      detailedDescription: engineeringSummary.trim()
        ? engineeringSummary.trim()
        : `Standardized specification issued by NID authority. Standard Title: ${standardTitle}.`,
      mainSpecs: { ...baseMainSpecs, standard: standardNames[0] },
      // Legacy canonical copies mirror the effective first variant (shared base
      // + first-variant overrides), matching how the card resolves them.
      detailedSpecs: { ...sharedDetails, ...detailOverrides[0] },
      customCards: [
        ...sharedCards,
        ...Object.entries(cardOverrides[0]).map(([id, c]) => ({ id, ...c })),
      ],
      specBase: {
        mainSpecs: { ...baseMainSpecs, standard: standardNames[0] },
        detailedSpecs: { ...sharedDetails, 'Regulatory Standard': standardNames[0] },
        customCards: sharedCards,
      },
      standardVariants: standardNames.map((name, idx) => {
        const overrides: {
          detailedSpecs?: Record<string, string>;
          customCards?: Record<string, { label: string; value: string }>;
        } = {};
        if (idx > 0) {
          overrides.detailedSpecs = {
            'Standard-Specific Requirement': `${name} certified — verify dimensional table before substitution`,
          };
        }
        const scopedDetails = detailOverrides[idx];
        if (Object.keys(scopedDetails).length > 0) {
          overrides.detailedSpecs = { ...(overrides.detailedSpecs ?? {}), ...scopedDetails };
        }
        const scopedCards = cardOverrides[idx];
        if (Object.keys(scopedCards).length > 0) {
          overrides.customCards = scopedCards;
        }
        return {
          id: `std-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')}-${nidCode.trim().toLowerCase()}`,
          name,
          overrides,
        };
      }),
      images: {
        thumbnail: 'bolt_flange_m10',
        cadBlueprint: 'cad_bolt_m10_blueprint',
        isometric: 'cad_bolt_m10_iso',
        crossSection: 'cad_bolt_m10_section',
      },
      companyInventory: {
        facilityName: 'Unassigned',
        binLocation: 'N/A',
        inStock: 0,
        reserved: 0,
        reorderPoint: 0,
        minOrderQty: 0,
        unitCost: 0,
        lastRestocked: '-',
        customFields: [],
      },
      fellowInventory: [],
      suppliers: [],
    };

    if (onAddNewNIDToCatalog) {
      onAddNewNIDToCatalog(newItem);
    }

    showNotification(`NID [${nidCode}] successfully created and published into master database!`);
    setStandardTitle('');
    setEngineeringSummary('');
    setNidCode('');
    setSelectedCategory('');
    setIsAddingNewCategory(false);
    setNewCategoryName('');
    setStandardsList(['IS 1367 / DIN / ISO']);
    setCustomSpecs([]);
    setCustomCards([]);
  };

  return (
    <div className="space-y-7">
      {/* Toast Notification */}
      {notification && (
        <div className="p-3 bg-slate-900 text-white text-xs font-medium rounded-lg flex items-center justify-between shadow-lg">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{notification}</span>
          </div>
          <button
            type="button"
            onClick={() => setNotification(null)}
            className="text-slate-400 hover:text-white"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Header */}
      <div className="pb-3 border-b border-slate-200">
        <h1 className="text-xl font-bold tracking-tight text-slate-900">
          Create New NID
        </h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Standard Title and NID Code are mandatory. Add dynamic specifications as required.
        </p>
      </div>

      {/* Ingestion prefill banner (export from company-admin Add Items) */}
      {ingestionPrefill && (
        <div className="p-3.5 bg-blue-50 border border-blue-200 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs shadow-xs">
          <div className="flex items-start gap-2.5 min-w-0">
            <Sparkles className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
            <div className="min-w-0">
              <p className="font-bold text-blue-900">
                Ingestion prefill available — {ingestionPrefill.datasetSource}
              </p>
              <p className="text-blue-800/80 mt-0.5">
                {ingestionPrefill.technical.length} technical · {ingestionPrefill.information.length} info attributes
                {ingestionPrefill.inventory.length > 0 && (
                  <span> · {ingestionPrefill.inventory.length} inventory columns skipped (company data, not master)</span>
                )}
                . Apply replaces spec fields; title/category fill only when empty.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleApplyIngestionPrefill}
              className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors shadow-2xs"
            >
              Apply Prefill
            </button>
            <button
              type="button"
              onClick={onConsumeIngestionPrefill}
              className="px-3 py-2 text-xs font-medium text-blue-800 bg-white hover:bg-blue-100/60 border border-blue-200 rounded-lg transition-colors"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {/* FORM: Make New ID (Only Standard Title and NID mandatory, category with add category, dynamic specs) */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-5">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-purple-600 text-white flex items-center justify-center">
              <FileKey className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                New NID Registration
              </h2>
              <p className="text-xs text-slate-500">
                Define standardized nomenclature and assign official NID
              </p>
            </div>
          </div>
          <span className="text-[11px] font-mono text-purple-700 bg-purple-50 px-2 py-0.5 rounded border border-purple-200">
            * Indicates Mandatory
          </span>
        </div>

        <form onSubmit={handleCreateNewNID} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* MANDATORY FIELD 1: Standard Title */}
            <div>
              <label className="block text-xs font-semibold text-slate-900 mb-1">
                Standard Title <span className="text-red-500 font-bold">*</span>
              </label>
              <input
                type="text"
                value={standardTitle}
                onChange={(e) => setStandardTitle(e.target.value)}
                placeholder="e.g. Hexagon Flange Bolt M12 x 50mm Class 10.9"
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-hidden focus:ring-1 focus:ring-purple-600 bg-white"
                required
              />
            </div>

            {/* MANDATORY FIELD 2: NID Code */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-semibold text-slate-900">
                  NID Code <span className="text-red-500 font-bold">*</span>
                </label>
                <span className="text-[10px] text-slate-400 font-mono">Format: NID-40-14-Class-Item</span>
              </div>
              <input
                type="text"
                value={nidCode}
                onChange={(e) => setNidCode(e.target.value)}
                placeholder="Blank until generated — type or press ✦ AI Generate"
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-hidden focus:ring-1 focus:ring-purple-600 bg-white font-mono font-semibold text-purple-900"
                required
              />
              <button
                type="button"
                onClick={handleAIGenerateNID}
                disabled={!selectedCategory}
                title={selectedCategory ? 'Auto-generate a fresh NID code' : 'Select a category first'}
                className="mt-2 w-full px-3 py-1.5 text-xs font-semibold text-purple-700 bg-purple-50 hover:bg-purple-100 border border-purple-200 rounded-lg transition-colors flex items-center justify-center gap-1.5 disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-purple-50"
              >
                <Sparkles className="w-3.5 h-3.5 text-purple-600" />
                <span>✦ AI Generate NID Code</span>
              </button>
              {nidCode && (
                <div className="mt-2 flex items-center gap-2">
                  <span className="text-[10px] text-slate-400 font-medium">Standard Preview:</span>
                  <NIDBadge nid={nidCode} variant="compact" />
                </div>
              )}
            </div>

            {/* Category Dropdown (with + Add Category at bottom) */}
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Category Family <span className="text-red-500 font-bold">*</span>
              </label>
              {!isAddingNewCategory ? (
                <select
                  value={selectedCategory}
                  onChange={(e) => handleCategoryChange(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white focus:outline-hidden focus:ring-1 focus:ring-purple-600"
                  required
                >
                  <option value="" disabled>
                    Select category…
                  </option>
                  {categoriesList.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                  <option value="__ADD_NEW__" className="text-blue-600 font-bold">
                    + Add Category...
                  </option>
                </select>
              ) : (
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={newCategoryName}
                    onChange={(e) => setNewCategoryName(e.target.value)}
                    placeholder="Type new category name..."
                    className="flex-1 px-3 py-2 text-xs border border-blue-400 rounded-lg bg-white focus:outline-hidden"
                    autoFocus
                  />
                  <button
                    type="button"
                    onClick={handleSaveNewCategory}
                    className="px-3.5 py-2 text-xs font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700"
                  >
                    Save Category
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsAddingNewCategory(false)}
                    className="px-3 py-2 text-xs font-medium text-slate-600 bg-slate-100 rounded-lg hover:bg-slate-200"
                  >
                    Cancel
                  </button>
                </div>
              )}
            </div>
          {/* Engineering Summary — identical to the Item Card's summary block */}
          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Engineering Summary
            </label>
            <textarea
              value={engineeringSummary}
              onChange={(e) => setEngineeringSummary(e.target.value)}
              placeholder="e.g. High-tensile serrated flange bolt engineered for heavy thermal plant casing and severe vibration environments."
              rows={2}
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-hidden focus:ring-1 focus:ring-purple-600 bg-white"
            />
          </div>
          </div>

          {/* Standards — first entry is the base standard on the Item Card */}
          <div className="pt-3 border-t border-slate-100 space-y-3">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-[10.5px] uppercase font-mono text-slate-400 font-semibold">
                  Regulatory Standard(s) — first is the card base
                </label>
                <button
                  type="button"
                  onClick={handleAddStandard}
                  className="px-3 py-1 text-[11px] font-semibold text-purple-700 bg-purple-50 hover:bg-purple-100 border border-purple-200 rounded-lg transition-colors flex items-center gap-1"
                >
                  <Plus className="w-3 h-3" />
                  <span>Add Standard</span>
                </button>
              </div>
              {standardsList.map((std, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <span className="text-[10px] font-mono text-slate-400 w-14 shrink-0">
                    {idx === 0 ? 'BASE' : `VAR ${idx}`}
                  </span>
                  <input
                    type="text"
                    value={std}
                    onChange={(e) => handleUpdateStandard(idx, e.target.value)}
                    placeholder="e.g. IS 1367"
                    className="flex-1 px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white focus:outline-hidden font-mono font-bold"
                  />
                  <button
                    type="button"
                    onClick={() => handleRemoveStandard(idx)}
                    disabled={standardsList.length <= 1}
                    className="p-2 text-slate-400 hover:text-red-600 rounded-lg transition-colors shrink-0 disabled:opacity-30 disabled:cursor-not-allowed"
                    title="Remove standard"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Core Specifications — flash cards on the Item Card */}
          <div className="pt-3 border-t border-slate-100 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <label className="text-xs font-bold text-slate-900">
                  Core Specifications
                </label>
                <p className="text-[11px] text-slate-500">
                  Flash cards on the Item Card — pick which standards each card is visible for
                </p>
              </div>

              <button
                type="button"
                onClick={handleAddCardField}
                className="px-3 py-1.5 text-xs font-semibold text-purple-700 bg-purple-50 hover:bg-purple-100 border border-purple-200 rounded-lg transition-colors flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Specification</span>
              </button>
            </div>

            {customCards.length === 0 ? (
              <div className="p-4 border border-dashed border-slate-200 rounded-xl text-center text-xs text-slate-400">
                No core specifications added. Click "+ Add Specification" to append flash cards.
              </div>
            ) : (
              <div className="space-y-2">
                {customCards.map((card) => (
                  <div key={card.id} className="space-y-1.5 rounded-lg border border-slate-100 p-2">
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                    <input
                      type="text"
                      value={card.label}
                      onChange={(e) => handleUpdateCardField(card.id, 'label', e.target.value)}
                      placeholder="Specification Label (e.g. Hardness)"
                      className="w-full sm:w-1/3 px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white focus:outline-hidden"
                    />
                    <div className="flex-1 flex items-center gap-2">
                      <input
                        type="text"
                        value={card.value}
                        onChange={(e) => handleUpdateCardField(card.id, 'value', e.target.value)}
                        placeholder="Value (e.g. HRC 32-39)"
                        className="flex-1 px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white focus:outline-hidden font-mono"
                      />
                      <button
                        type="button"
                        onClick={() => handleRemoveCardField(card.id)}
                        className="p-2 text-slate-400 hover:text-red-600 rounded-lg transition-colors shrink-0"
                        title="Remove specification"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    </div>
                    {renderScopeChips(
                      card.standards,
                      (std) => handleToggleCardScope(card.id, std),
                      () => handleCardScopeAll(card.id)
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Dynamic Specifications (Item Card "Technical Standard Attributes" table rows) */}
          <div className="pt-3 border-t border-slate-100 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <label className="text-xs font-bold text-slate-900">
                  Technical Standard Attributes
                </label>
                <p className="text-[11px] text-slate-500">
                  Rows of the Item Card specification table — pick which standards each row is visible for
                </p>
              </div>

              <button
                type="button"
                onClick={handleAddSpecField}
                className="px-3 py-1.5 text-xs font-semibold text-purple-700 bg-purple-50 hover:bg-purple-100 border border-purple-200 rounded-lg transition-colors flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Specification</span>
              </button>
            </div>

            {customSpecs.length === 0 ? (
              <div className="p-4 border border-dashed border-slate-200 rounded-xl text-center text-xs text-slate-400">
                No custom specifications added. Click "+ Add Specification" to append parameters.
              </div>
            ) : (
              <div className="space-y-2">
                {customSpecs.map((spec) => (
                  <div key={spec.id} className="space-y-1.5 rounded-lg border border-slate-100 p-2">
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                    <input
                      type="text"
                      value={spec.key}
                      onChange={(e) => handleUpdateSpecField(spec.id, 'key', e.target.value)}
                      placeholder="Specification Key (e.g. Thread, Pitch, Material)"
                      className="w-full sm:w-1/3 px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white focus:outline-hidden"
                    />
                    <div className="flex-1 flex items-center gap-2">
                      <input
                        type="text"
                        value={spec.value}
                        onChange={(e) => handleUpdateSpecField(spec.id, 'value', e.target.value)}
                        placeholder="Value (e.g. M12x1.75, Grade 10.9)"
                        className="flex-1 px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white focus:outline-hidden font-mono"
                      />
                      <button
                        type="button"
                        onClick={() => handleRemoveSpecField(spec.id)}
                        className="p-2 text-slate-400 hover:text-red-600 rounded-lg transition-colors shrink-0"
                        title="Remove field"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    </div>
                    {renderScopeChips(
                      spec.standards,
                      (std) => handleToggleSpecScope(spec.id, std),
                      () => handleSpecScopeAll(spec.id)
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Form Submit */}
          <div className="pt-3 border-t border-slate-100 flex items-center justify-end">
            <button
              type="submit"
              className="px-6 py-2.5 text-xs font-semibold text-white bg-purple-700 hover:bg-purple-800 rounded-lg transition-colors shadow-xs flex items-center gap-2"
            >
              <Plus className="w-4 h-4" />
              <span>Create NID Record</span>
            </button>
          </div>
        </form>
      </div>

      {/* BOTTOM: ID Creation Requests (full item details, view + AI fill + reject) */}
      <div className="space-y-3.5">
        <div className="flex items-center justify-between pb-2 border-b border-slate-200">
          <div>
            <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
              ID Creation Requests
            </h2>
            <p className="text-xs text-slate-500">
              Requests submitted by partner companies. View full details, AI-fill into the NID form above, or reject.
            </p>
          </div>
          <span className="font-mono text-xs text-slate-500 tabular-nums">
            {requests.filter((r) => r.status === 'pending').length} Pending
            {requests.some((r) => r.status === 'rejected') && (
              <span> · {requests.filter((r) => r.status === 'rejected').length} Rejected</span>
            )}
          </span>
        </div>

        <div className="space-y-3">
          {requests
            .filter((req) => req.status === 'pending')
            .map((req) => {
              const urgencyStyles =
                req.urgency === 'Critical'
                  ? 'text-red-700 bg-red-50 border-red-200'
                  : req.urgency === 'Urgent'
                  ? 'text-amber-800 bg-amber-50 border-amber-200'
                  : 'text-slate-600 bg-slate-100 border-slate-200';
              return (
                <div
                  key={req.id}
                  className="p-3.5 sm:p-4 bg-white rounded-xl border border-slate-200 shadow-xs hover:border-slate-300 transition-all flex flex-col gap-3"
                >
                  {/* Item Details */}
                  <div className="space-y-1.5 min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span className="font-mono font-bold text-slate-700">{req.requestId}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-semibold text-slate-900">{req.requestingCompany}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono">{req.companyCode}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono">{req.submittedDate}</span>
                      <span
                        className={`px-1.5 py-0.5 rounded text-[10px] font-bold border ${urgencyStyles}`}
                      >
                        {req.urgency}
                      </span>
                    </div>

                    <h3 className="text-sm font-bold text-slate-900">
                      {req.itemName}
                    </h3>
                    <p className="text-[11px] text-slate-500">
                      Requested by <span className="font-medium text-slate-700">{req.requestorName}</span>
                      {' '}· Category: <span className="font-medium text-slate-700">{req.category}</span>
                    </p>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600 font-mono">
                      <span>Thread: {req.proposedSpecs.thread}</span>
                      <span>Material: {req.proposedSpecs.material}</span>
                      <span>Standard: {req.proposedSpecs.standard}</span>
                      <span>Finish: {req.proposedSpecs.finish}</span>
                      <span>Tensile: {req.proposedSpecs.tensile}</span>
                    </div>

                    <p className="text-xs text-slate-600 leading-relaxed line-clamp-2">
                      <span className="font-semibold text-slate-700">Reason: </span>
                      {req.reasonForNewNID}
                    </p>
                  </div>

                  {/* Actions */}
                  <div className="shrink-0 flex flex-col sm:flex-row items-stretch gap-2 pt-2 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => setViewingRequestId(req.id)}
                      className="flex-1 px-4 py-2 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded-lg transition-colors flex items-center justify-center gap-1.5 shadow-2xs"
                      title="View full requested item details"
                    >
                      <Eye className="w-3.5 h-3.5 text-slate-500" />
                      <span>View Details</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAIFillDetails(req)}
                      className="flex-1 px-4 py-2 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-lg transition-colors flex items-center justify-center gap-1.5 shadow-2xs"
                      title="Automatically fill form details above"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-blue-600" />
                      <span>✦ AI Fill Details</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRejectRequest(req.id)}
                      className="flex-1 px-4 py-2 text-xs font-semibold text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 rounded-lg transition-colors flex items-center justify-center gap-1.5 shadow-2xs"
                      title="Reject this creation request"
                    >
                      <Ban className="w-3.5 h-3.5" />
                      <span>Reject</span>
                    </button>
                  </div>
                </div>
              );
            })}
          {requests.filter((req) => req.status === 'pending').length === 0 && (
            <div className="p-6 border border-dashed border-slate-200 rounded-xl text-center text-xs text-slate-400">
              No pending requests. All caught up.
            </div>
          )}
          {requests.some((req) => req.status === 'rejected') && (
            <div className="pt-1 space-y-2">
              <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                Rejected ({requests.filter((req) => req.status === 'rejected').length})
              </p>
              {requests
                .filter((req) => req.status === 'rejected')
                .map((req) => (
                  <div
                    key={req.id}
                    className="px-3.5 py-2.5 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between gap-3 text-xs opacity-70"
                  >
                    <div className="min-w-0">
                      <span className="font-mono font-bold text-slate-600">{req.requestId}</span>
                      <span className="text-slate-400"> · </span>
                      <span className="font-medium text-slate-600 truncate">{req.itemName}</span>
                    </div>
                    <span className="px-1.5 py-0.5 rounded text-[10px] font-bold text-slate-500 bg-slate-100 border border-slate-200 shrink-0">
                      Rejected
                    </span>
                  </div>
                ))}
            </div>
          )}
        </div>
      </div>

      {/* Request Details Modal */}
      {(() => {
        const viewingRequest = requests.find((r) => r.id === viewingRequestId) ?? null;
        if (!viewingRequest) return null;
        const detailEntries = Object.entries(viewingRequest.detailedSpecs ?? {});
        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs">
            <div className="w-full max-w-2xl bg-white rounded-xl shadow-2xl border border-slate-200 overflow-hidden max-h-[85vh] flex flex-col">
              <div className="p-5 border-b border-slate-200 bg-slate-50/60 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500 mb-1">
                    <span className="font-mono font-bold text-slate-700">{viewingRequest.requestId}</span>
                    <span aria-hidden="true">·</span>
                    <span>{viewingRequest.requestingCompany}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono">{viewingRequest.submittedDate}</span>
                  </div>
                  <h3 className="text-base font-bold text-slate-900 leading-tight">
                    {viewingRequest.itemName}
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Requested by {viewingRequest.requestorName} · {viewingRequest.companyCode} · Category: {viewingRequest.category}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setViewingRequestId(null)}
                  className="p-1.5 text-slate-400 hover:text-slate-700 shrink-0"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-5 space-y-4 overflow-y-auto custom-scrollbar">
                <div>
                  <h4 className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-2">
                    Proposed Specifications
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                    {[
                      ['Thread Pitch & Size', viewingRequest.proposedSpecs.thread],
                      ['Grade / Material', viewingRequest.proposedSpecs.material],
                      ['Regulatory Standard', viewingRequest.proposedSpecs.standard],
                      ['Protective Finish', viewingRequest.proposedSpecs.finish],
                      ['Tensile Rating', viewingRequest.proposedSpecs.tensile],
                    ].map(([label, value]) => (
                      <div key={label} className="p-2.5 bg-slate-50 rounded-lg border border-slate-200">
                        <span className="text-[10px] uppercase font-mono text-slate-400 block mb-0.5">{label}</span>
                        <span className="font-medium text-slate-900">{value}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {(viewingRequest.standards && viewingRequest.standards.length > 0) && (
                  <div>
                    <h4 className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-2">
                      Applicable Standards
                    </h4>
                    <div className="flex flex-wrap gap-1.5">
                      {viewingRequest.standards.map((s) => (
                        <span key={s} className="px-2 py-1 text-xs font-mono font-semibold text-purple-800 bg-purple-50 border border-purple-200 rounded-md">
                          {s}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {detailEntries.length > 0 && (
                  <div className="rounded-xl border border-slate-200 overflow-hidden">
                    <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-700">
                      Technical Standard Attributes ({detailEntries.length})
                    </div>
                    <table className="w-full text-xs">
                      <tbody className="divide-y divide-slate-100">
                        {detailEntries.map(([k, v]) => (
                          <tr key={k}>
                            <td className="py-2 px-4 font-medium text-slate-600 w-2/5">{k}</td>
                            <td className="py-2 px-4 font-mono text-slate-900">{v}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {(viewingRequest.customCards && viewingRequest.customCards.length > 0) && (
                  <div>
                    <h4 className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-2">
                      Core Specifications
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {(viewingRequest.customCards ?? []).map((c) => (
                        <div key={c.label} className="p-2.5 bg-white rounded-lg border border-dashed border-slate-300 text-xs">
                          <span className="text-[10px] uppercase font-mono text-slate-400 block mb-0.5">{c.label}</span>
                          <span className="font-medium text-slate-900">{c.value}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="p-3.5 bg-blue-50/50 rounded-xl border border-blue-100">
                  <h4 className="text-[11px] font-bold text-blue-900 uppercase tracking-wider mb-1">
                    Reason for New NID
                  </h4>
                  <p className="text-xs text-slate-700 leading-relaxed">{viewingRequest.reasonForNewNID}</p>
                </div>
              </div>

              <div className="p-4 border-t border-slate-200 bg-slate-50 flex flex-col sm:flex-row items-stretch gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setViewingRequestId(null);
                    handleAIFillDetails(viewingRequest);
                  }}
                  className="flex-1 px-4 py-2 font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-md flex items-center justify-center gap-1.5"
                >
                  <Sparkles className="w-3.5 h-3.5 text-blue-600" />
                  <span>✦ AI Fill Details</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleRejectRequest(viewingRequest.id)}
                  className="flex-1 px-4 py-2 font-semibold text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 rounded-md flex items-center justify-center gap-1.5"
                >
                  <Ban className="w-3.5 h-3.5" />
                  <span>Reject Request</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewingRequestId(null)}
                  className="px-4 py-2 font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
};
