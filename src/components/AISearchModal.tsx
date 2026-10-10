import React, { useState } from 'react';
import { FastenerItem } from '../types';
import { Sparkles, Search, X, ArrowRight, CheckCircle2 } from 'lucide-react';
import { FastenerVisual } from './FastenerVisual';

interface AISearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  items: FastenerItem[];
  onSelectItem: (item: FastenerItem) => void;
}

export const AISearchModal: React.FC<AISearchModalProps> = ({
  isOpen,
  onClose,
  items,
  onSelectItem,
}) => {
  const [promptQuery, setPromptQuery] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [extractedFeatures, setExtractedFeatures] = useState<{
    family?: string;
    resistance?: string;
    standard?: string;
    grade?: string;
  } | null>(null);

  if (!isOpen) return null;

  const samplePrompts = [
    'Flange bolt with serrations for automotive chassis vibration',
    'Self-locking nut with nylon collar that won\'t loosen in vibration',
    'Ultra-high tensile alloy socket screw for hydraulic die press',
    '316 marine stainless countersunk screw for flush outdoor bracket',
    'Heavy hex structural nut for high-load flange pipe connection',
  ];

  const handleRunAISearch = (queryText: string) => {
    const q = queryText.trim();
    if (!q) return;

    setIsProcessing(true);
    setHasSearched(true);

    // Simulate smart semantic extraction
    setTimeout(() => {
      const lower = q.toLowerCase();
      const feats: { family?: string; resistance?: string; standard?: string; grade?: string } = {};

      if (lower.includes('bolt')) feats.family = 'Bolts & Studs';
      else if (lower.includes('nut')) feats.family = 'Lock & Structural Nuts';
      else if (lower.includes('screw')) feats.family = 'Cap & Machine Screws';
      else if (lower.includes('washer')) feats.family = 'Spring & Flat Washers';

      if (lower.includes('vibration') || lower.includes('lock')) feats.resistance = 'Vibration / Prevailing Torque';
      if (lower.includes('marine') || lower.includes('corrosion') || lower.includes('stainless')) feats.resistance = 'ASTM B117 / Salt Spray Resistant';
      if (lower.includes('high tensile') || lower.includes('10.9') || lower.includes('12.9')) feats.grade = 'Class 10.9 or 12.9 High-Yield';
      if (lower.includes('din')) feats.standard = 'DIN 6921 / DIN 985 Normalized';

      setExtractedFeatures(feats);
      setIsProcessing(false);
    }, 450);
  };

  // Filter or rank items based on search query
  const scoredItems = items.map((item) => {
    let score = 70;
    const lowerQ = promptQuery.toLowerCase();
    if (lowerQ) {
      if (item.name.toLowerCase().includes(lowerQ)) score += 25;
      if (item.shortDescription.toLowerCase().includes(lowerQ)) score += 15;
      if (item.mainSpecs.material.toLowerCase().includes(lowerQ)) score += 12;
      if (item.category.toLowerCase().includes(lowerQ)) score += 10;
      if (lowerQ.includes('vibration') && (item.name.includes('Flange') || item.name.includes('Lock'))) score += 18;
      if (lowerQ.includes('tensile') && (item.mainSpecs.gradeOrClass.includes('10.9') || item.mainSpecs.gradeOrClass.includes('12.9'))) score += 20;
      if (lowerQ.includes('marine') && item.mainSpecs.material.includes('Stainless')) score += 22;
    }
    return {
      item,
      confidence: Math.min(99.6, Math.max(68.4, score + (item.name.length % 5))),
    };
  }).sort((a, b) => b.confidence - a.confidence);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs">
      <div className="w-full max-w-3xl bg-white rounded-xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="p-6 border-b border-slate-200 bg-slate-50/50 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-md bg-blue-600 text-white flex items-center justify-center">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                AI Semantic Engineering Search
              </h2>
              <p className="text-xs text-slate-500">
                Describe physical application requirements, load constraints, or operating environments
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-md transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Input Bar */}
        <div className="p-6 pb-4 border-b border-slate-100">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleRunAISearch(promptQuery);
            }}
            className="relative"
          >
            <Search className="absolute left-3.5 top-3.5 w-4 h-4 text-slate-400" />
            <input
              type="text"
              value={promptQuery}
              onChange={(e) => setPromptQuery(e.target.value)}
              placeholder="e.g. Hex bolt with serrations to prevent backoff on vehicle chassis under 1000 MPa tensile load"
              className="w-full pl-10 pr-28 py-3 text-sm border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-blue-600 focus:border-blue-600 bg-white"
              autoFocus
            />
            <button
              type="submit"
              disabled={isProcessing || !promptQuery.trim()}
              className="absolute right-2 top-2 px-3.5 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 rounded-md transition-colors flex items-center gap-1.5"
            >
              {isProcessing ? 'Analyzing...' : 'Run Search'}
            </button>
          </form>

          {/* Prompt chips */}
          <div className="mt-3">
            <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-1.5">
              Suggested Engineering Inquiries
            </p>
            <div className="flex flex-wrap gap-1.5">
              {samplePrompts.map((promptText, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => {
                    setPromptQuery(promptText);
                    handleRunAISearch(promptText);
                  }}
                  className="px-2.5 py-1 text-xs text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors text-left"
                >
                  {promptText}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Semantic Intent Breakdown */}
        {hasSearched && extractedFeatures && (
          <div className="px-6 py-3 bg-blue-50/50 border-b border-blue-100 text-xs text-slate-700 flex flex-wrap items-center gap-x-4 gap-y-1">
            <span className="font-semibold text-blue-900">Extracted Invariants:</span>
            {extractedFeatures.family && <span>Taxonomy: <strong>{extractedFeatures.family}</strong></span>}
            {extractedFeatures.resistance && <span>Property: <strong>{extractedFeatures.resistance}</strong></span>}
            {extractedFeatures.grade && <span>Rating: <strong>{extractedFeatures.grade}</strong></span>}
            {extractedFeatures.standard && <span>Standard: <strong>{extractedFeatures.standard}</strong></span>}
          </div>
        )}

        {/* Results List */}
        <div className="flex-1 overflow-y-auto p-6 space-y-3 custom-scrollbar">
          <div className="flex items-center justify-between text-xs text-slate-500 pb-1">
            <span>
              {hasSearched ? `Ranked ${scoredItems.length} matching candidate items` : 'Default inventory items available for semantic query'}
            </span>
            <span className="font-mono text-[11px]">SORT: EMBEDDING_SIMILARITY_DESC</span>
          </div>

          {scoredItems.map(({ item, confidence }) => (
            <div
              key={item.id}
              onClick={() => {
                onSelectItem(item);
                onClose();
              }}
              className="p-4 rounded-lg border border-slate-200 hover:border-blue-500 hover:bg-blue-50/20 cursor-pointer transition-all flex items-start justify-between gap-4"
            >
              <div className="flex items-start gap-3.5 min-w-0">
                <div className="w-14 h-14 rounded border border-slate-200 shrink-0 overflow-hidden bg-slate-900 p-0.5">
                  <FastenerVisual category={item.category} type="cadBlueprint" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-xs text-slate-500 mb-0.5">
                    <span className="font-mono font-medium text-slate-700">{item.id}</span>
                    <span aria-hidden="true">·</span>
                    <span>{item.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>{item.mainSpecs.standard}</span>
                  </div>
                  <h4 className="text-sm font-semibold text-slate-900 truncate">
                    {item.name}
                  </h4>
                  <p className="text-xs text-slate-600 line-clamp-2 mt-1">
                    {item.shortDescription}
                  </p>
                  <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 font-mono text-[11px]">
                    <span>Pitch: {item.mainSpecs.thread}</span>
                    <span>Material: {item.mainSpecs.material}</span>
                    <span>Grade: {item.mainSpecs.gradeOrClass}</span>
                  </div>
                </div>
              </div>

              {/* Confidence & Action */}
              <div className="text-right shrink-0">
                <div className="flex items-center justify-end gap-1.5 text-xs font-semibold text-blue-700">
                  <CheckCircle2 className="w-3.5 h-3.5 text-blue-600" />
                  <span className="font-mono tabular-nums">{confidence.toFixed(1)}% match</span>
                </div>
                <div className="mt-1 text-[11px] text-slate-500 font-mono">
                  {item.companyInventory.inStock !== undefined
                    ? `${item.companyInventory.inStock.toLocaleString()} in stock`
                    : 'Stock unavailable'}
                </div>
                <button
                  type="button"
                  className="mt-3 px-3 py-1 text-xs font-medium text-slate-900 bg-white border border-slate-300 rounded hover:bg-slate-50 transition-colors inline-flex items-center gap-1"
                >
                  <span>Inspect Item</span>
                  <ArrowRight className="w-3 h-3" />
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between text-xs text-slate-500">
          <span>Clicking any item opens the sliding window with inventory and CAD drawings.</span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
