import React, { useState } from 'react';
import { NIDCreationRequest, FastenerItem } from '../../types';
import { NID_CREATION_REQUESTS } from '../../data/mockData';
import {
  FileKey,
  Plus,
  CheckCircle2,
  Clock,
  Sparkles,
  Trash2,
  Check,
} from 'lucide-react';
import { NIDBadge } from '../NIDBadge';

interface CreateNewNIDViewProps {
  onAddNewNIDToCatalog?: (newItem: FastenerItem) => void;
}

interface CustomSpecField {
  id: string;
  key: string;
  value: string;
}

export const CreateNewNIDView: React.FC<CreateNewNIDViewProps> = ({
  onAddNewNIDToCatalog,
}) => {
  const [requests, setRequests] = useState<NIDCreationRequest[]>(NID_CREATION_REQUESTS);
  const [notification, setNotification] = useState<string | null>(null);

  const [standardTitle, setStandardTitle] = useState('');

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

  const [nidCode, setNidCode] = useState(generateStandardNID('Bolts'));

  // Category with "+ Add Category" option at bottom
  const [categoriesList, setCategoriesList] = useState<string[]>([
    'Bolts',
    'Nuts',
    'Screws',
    'Washers',
    'Pins',
  ]);
  const [selectedCategory, setSelectedCategory] = useState<string>('Bolts');
  const [isAddingNewCategory, setIsAddingNewCategory] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');

  // Dynamic custom specifications (not a pre-made rigid form)
  const [customSpecs, setCustomSpecs] = useState<CustomSpecField[]>([
    { id: '1', key: 'Thread Spec', value: 'M12 x 1.75mm' },
    { id: '2', key: 'Material Grade', value: 'Grade 10.9 Alloy Steel' },
  ]);

  const showNotification = (msg: string) => {
    setNotification(msg);
    setTimeout(() => setNotification(null), 4000);
  };

  const handleAddSpecField = () => {
    const newField: CustomSpecField = {
      id: Date.now().toString(),
      key: '',
      value: '',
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

  const handleCategoryChange = (val: string) => {
    if (val === '__ADD_NEW__') {
      setIsAddingNewCategory(true);
    } else {
      setSelectedCategory(val);
      setIsAddingNewCategory(false);
      setNidCode(generateStandardNID(val));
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
    setNidCode(generateStandardNID(trimmed));
  };

  // AI Fill Details from a request (Fills the details into the form above, does NOT create NID)
  const handleAIFillDetails = (req: NIDCreationRequest) => {
    setStandardTitle(req.itemName);
    if (!categoriesList.includes(req.category)) {
      setCategoriesList([...categoriesList, req.category]);
    }
    setSelectedCategory(req.category);

    // Populate dynamic specs from proposed specs
    const newFields: CustomSpecField[] = [];
    if (req.proposedSpecs.thread) {
      newFields.push({ id: 'f-1', key: 'Thread', value: req.proposedSpecs.thread });
    }
    if (req.proposedSpecs.material) {
      newFields.push({ id: 'f-2', key: 'Material', value: req.proposedSpecs.material });
    }
    if (req.proposedSpecs.standard) {
      newFields.push({ id: 'f-3', key: 'Standard Norm', value: req.proposedSpecs.standard });
    }
    if (req.proposedSpecs.finish) {
      newFields.push({ id: 'f-4', key: 'Coating Finish', value: req.proposedSpecs.finish });
    }
    if (req.proposedSpecs.tensile) {
      newFields.push({ id: 'f-5', key: 'Tensile Rating', value: req.proposedSpecs.tensile });
    }
    setCustomSpecs(newFields);

    // Auto suggest standard formatted NID base matching official UNSPSC format
    setNidCode(generateStandardNID(req.category));

    showNotification(`✦ AI filled form with parameters from Request ${req.requestId}. Review and submit to create NID.`);

    // Scroll smoothly to top form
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
      showNotification('NID Code is mandatory.');
      return;
    }

    const detailedSpecsMap: Record<string, string> = {};
    customSpecs.forEach((s) => {
      if (s.key.trim() && s.value.trim()) {
        detailedSpecsMap[s.key.trim()] = s.value.trim();
      }
    });

    const baseMainSpecs = {
      thread: detailedSpecsMap['Thread'] || detailedSpecsMap['Thread Spec'] || 'Standard',
      material: detailedSpecsMap['Material'] || detailedSpecsMap['Material Grade'] || 'Alloy Steel',
      finish: detailedSpecsMap['Coating Finish'] || detailedSpecsMap['Finish'] || 'Standard',
      gradeOrClass: detailedSpecsMap['Material'] || 'Standard',
      standard: detailedSpecsMap['Standard Norm'] || 'IS 1367 / DIN / ISO',
    };
    const standardTokens = (detailedSpecsMap['Standard Norm'] || 'IS 1367 / DIN / ISO')
      .split('/')
      .map((t) => t.trim())
      .filter(Boolean);
    const standardNames = standardTokens.length > 0 ? standardTokens : [baseMainSpecs.standard];

    const newItem: FastenerItem = {
      id: nidCode.trim(),
      name: standardTitle.trim(),
      category: selectedCategory as any,
      companyCode: undefined,
      shortDescription: `${standardTitle.trim()} registered under National Item Database code ${nidCode.trim()}.`,
      detailedDescription: `Standardized specification issued by NID authority. Standard Title: ${standardTitle}.`,
      mainSpecs: { ...baseMainSpecs, standard: standardNames[0] },
      detailedSpecs: detailedSpecsMap,
      customCards: [],
      specBase: {
        mainSpecs: { ...baseMainSpecs, standard: standardNames[0] },
        detailedSpecs: { ...detailedSpecsMap, 'Regulatory Standard': standardNames[0] },
        customCards: [],
      },
      standardVariants: standardNames.map((name, idx) => ({
        id: `std-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')}-${nidCode.trim().toLowerCase()}`,
        name,
        overrides:
          idx === 0
            ? {}
            : {
                detailedSpecs: {
                  'Standard-Specific Requirement': `${name} certified — verify dimensional table before substitution`,
                },
              },
      })),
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
    setNidCode(generateStandardNID(selectedCategory));
    setCustomSpecs([]);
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
                placeholder="e.g. NID-40-14-01-89001"
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-hidden focus:ring-1 focus:ring-purple-600 bg-white font-mono font-semibold text-purple-900"
                required
              />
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
                Category Family
              </label>
              {!isAddingNewCategory ? (
                <select
                  value={selectedCategory}
                  onChange={(e) => handleCategoryChange(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white focus:outline-hidden focus:ring-1 focus:ring-purple-600"
                >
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
          </div>

          {/* Dynamic Specifications (Others can be added, not pre-made form) */}
          <div className="pt-3 border-t border-slate-100 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <label className="text-xs font-bold text-slate-900">
                  Additional Specifications
                </label>
                <p className="text-[11px] text-slate-500">
                  Add custom specification attributes dynamically as required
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
                  <div key={spec.id} className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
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

      {/* BOTTOM: ID Creation Requests (Only request with item details, removed critical/urgent, added AI button to fill details) */}
      <div className="space-y-3.5">
        <div className="flex items-center justify-between pb-2 border-b border-slate-200">
          <div>
            <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
              ID Creation Requests
            </h2>
            <p className="text-xs text-slate-500">
              Requests submitted by partner companies. Use AI to populate details into the NID form above.
            </p>
          </div>
          <span className="font-mono text-xs text-slate-500 tabular-nums">
            {requests.length} Requests
          </span>
        </div>

        <div className="space-y-3">
          {requests.map((req) => {
            return (
              <div
                key={req.id}
                className="p-3.5 sm:p-4 bg-white rounded-xl border border-slate-200 shadow-xs hover:border-slate-300 transition-all flex flex-col md:flex-row md:items-center justify-between gap-3 sm:gap-4"
              >
                {/* Item Details */}
                <div className="space-y-1.5 min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span className="font-mono font-bold text-slate-700">{req.requestId}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-semibold text-slate-900">{req.requestingCompany}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono">{req.submittedDate}</span>
                  </div>

                  <h3 className="text-sm font-bold text-slate-900">
                    {req.itemName}
                  </h3>

                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600 font-mono">
                    <span>Thread: {req.proposedSpecs.thread}</span>
                    <span>Material: {req.proposedSpecs.material}</span>
                    <span>Standard: {req.proposedSpecs.standard}</span>
                  </div>
                </div>

                {/* Right Action: AI Button to fill details automatically into the form */}
                <div className="shrink-0 flex items-center gap-2 self-start md:self-auto w-full md:w-auto justify-end pt-1 md:pt-0 border-t md:border-t-0 border-slate-100">
                  <button
                    type="button"
                    onClick={() => handleAIFillDetails(req)}
                    className="w-full sm:w-auto px-4 py-2 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-lg transition-colors flex items-center justify-center gap-1.5 shadow-2xs"
                    title="Automatically fill form details above"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-blue-600" />
                    <span>✦ AI Fill Details</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
