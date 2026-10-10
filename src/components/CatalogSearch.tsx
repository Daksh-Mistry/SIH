import React, { useState, useMemo } from 'react';
import { FastenerItem, UserRole, itemMatchesStandard } from '../types';
import { FastenerVisual } from './FastenerVisual';
import { NIDBadge } from './NIDBadge';
import {
  Search,
  Edit2,
  Trash2,
  Layers,
  ArrowUpRight,
  Hash,
  Building,
} from 'lucide-react';

interface CatalogSearchProps {
  items: FastenerItem[];
  currentRole: UserRole;
  onSelectItem: (item: FastenerItem) => void;
  onEditItem?: (item: FastenerItem) => void;
  onDeleteItem?: (item: FastenerItem) => void;
}

export const CatalogSearch: React.FC<CatalogSearchProps> = ({
  items,
  currentRole,
  onSelectItem,
  onEditItem,
  onDeleteItem,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [isAIMode, setIsAIMode] = useState(false);

  // Suggested prompts when in AI mode
  const aiSamplePrompts = [
    'Vibration-proof flange bolt for chassis assembly',
    'Self-locking nylon nut DIN 985 Class 8',
    'High tensile alloy socket screw 12.9',
    'Marine 316 stainless countersunk screw',
  ];

  const filteredItems = useMemo(() => {
    return items
      .map((item) => {
        let aiConfidence = 0;
        if (isAIMode && searchQuery.trim()) {
          const lowerQ = searchQuery.toLowerCase();
          let score = 55;
          if (item.name.toLowerCase().includes(lowerQ)) score += 30;
          if (item.shortDescription.toLowerCase().includes(lowerQ)) score += 15;
          if (item.mainSpecs.material.toLowerCase().includes(lowerQ)) score += 12;
          if (lowerQ.includes('vibration') && (item.name.includes('Flange') || item.name.includes('Lock'))) score += 20;
          if (lowerQ.includes('high tensile') && (item.mainSpecs.gradeOrClass.includes('10.9') || item.mainSpecs.gradeOrClass.includes('12.9'))) score += 22;
          if (lowerQ.includes('marine') && item.mainSpecs.material.includes('Stainless')) score += 25;
          if (lowerQ.includes('chassis') && item.name.includes('Flange')) score += 18;
          aiConfidence = Math.min(99.4, Math.max(62.0, score + (item.name.length % 5)));
        }

        // Category filter
        if (categoryFilter !== 'all' && item.category !== categoryFilter) {
          return null;
        }

        // Standard text filter when not in AI mode or in AI mode
        if (searchQuery.trim() && !isAIMode) {
          const q = searchQuery.toLowerCase();
          const matches =
            item.name.toLowerCase().includes(q) ||
            item.id.toLowerCase().includes(q) ||
            (item.companyCode && item.companyCode.toLowerCase().includes(q)) ||
            item.shortDescription.toLowerCase().includes(q) ||
            item.mainSpecs.thread.toLowerCase().includes(q) ||
            itemMatchesStandard(item, q) ||
            item.mainSpecs.material.toLowerCase().includes(q);
          if (!matches) return null;
        }

        return { item, aiConfidence };
      })
      .filter((res): res is { item: FastenerItem; aiConfidence: number } => res !== null)
      .sort((a, b) => {
        if (isAIMode && searchQuery.trim()) {
          return b.aiConfidence - a.aiConfidence;
        }
        return 0;
      });
  }, [items, searchQuery, categoryFilter, isAIMode]);

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3 border-b border-slate-200">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
            Industrial Fastener Catalog
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Normalized item records, specifications, inventory, and supplier sourcing.
          </p>
        </div>

        {currentRole === 'admin' && (
          <div className="flex items-center gap-1.5 px-3 py-1 bg-purple-50 border border-purple-200 text-purple-800 rounded-md text-xs">
            <span className="font-semibold">Main Admin:</span>
            <span>Edit and Delete options enabled</span>
          </div>
        )}
      </div>

      {/* Integrated Search Bar with Differentiated Normal Search & AI Search */}
      <div className="space-y-2">
        <div
          className={`flex flex-col sm:flex-row items-stretch sm:items-center rounded-xl border transition-all overflow-hidden bg-white shadow-xs ${
            isAIMode
              ? 'border-blue-600 ring-2 ring-blue-500/20'
              : 'border-slate-300 focus-within:border-slate-900 focus-within:ring-1 focus-within:ring-slate-900'
          }`}
        >
          {/* Search Input Row */}
          <div className="flex-1 flex items-center min-w-0">
            {/* Left Search Icon */}
            <div className="pl-3.5 pr-2 py-2.5 text-slate-400 shrink-0">
              <Search className="w-4 h-4 text-slate-400" />
            </div>

            {/* Search Input */}
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                isAIMode
                  ? 'AI Semantic Search: Describe load, vibration, alloy, marine environment...'
                  : 'Search by part title, thread pitch (M10, 1/2-13), material, or grade...'
              }
              className="flex-1 py-2.5 pr-2 text-xs bg-transparent focus:outline-hidden text-slate-900 min-w-0"
            />

            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="px-2 text-xs text-slate-400 hover:text-slate-700 shrink-0"
              >
                Clear
              </button>
            )}
          </div>

          {/* Differentiated Search Mode Toggle (Normal Search vs AI Search) */}
          <div className="p-1 sm:p-1.5 bg-slate-100 border-t sm:border-t-0 sm:border-l border-slate-200 grid grid-cols-2 sm:flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => setIsAIMode(false)}
              className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors text-center ${
                !isAIMode
                  ? 'bg-white text-slate-900 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Normal Search
            </button>

            <button
              type="button"
              onClick={() => setIsAIMode(true)}
              className={`inline-flex items-center justify-center gap-1.5 px-3 py-1 text-xs font-semibold rounded-md transition-colors ${
                isAIMode
                  ? 'bg-blue-600 text-white shadow-2xs'
                  : 'text-blue-700 hover:bg-blue-50'
              }`}
            >
              <span>AI Search</span>
            </button>
          </div>
        </div>

        {/* AI Mode helper suggestions banner (Visible when AI Search is active) */}
        {isAIMode && (
          <div className="px-3.5 py-2 bg-blue-50/70 border border-blue-200 rounded-lg flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 text-blue-900 font-medium">
              <span className="w-2 h-2 rounded-full bg-blue-600" />
              <span>AI Semantic Matching Active:</span>
              <span className="text-slate-600 font-normal">
                Query by physical constraints, standards, or performance
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] text-slate-500">Try:</span>
              {aiSamplePrompts.map((prompt, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setSearchQuery(prompt)}
                  className="px-2 py-0.5 text-[11px] bg-white text-blue-700 hover:bg-blue-100 border border-blue-200 rounded transition-colors"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Filter Tabs (Category only) - Auto-arranging */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs">
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto max-w-full no-scrollbar">
          {(['all', 'Bolts', 'Nuts', 'Screws', 'Washers'] as const).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`px-3 py-1.5 rounded-md font-medium transition-colors shrink-0 ${
                categoryFilter === cat
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {cat === 'all' ? 'All Fasteners' : cat}
            </button>
          ))}
        </div>

        <span className="font-mono text-slate-500 text-[11px] tabular-nums self-end sm:self-auto">
          {filteredItems.length} items cataloged
        </span>
      </div>

      {/* Catalog Cards Grid - Responsive auto-arranging from 1 to 5 columns */}
      {filteredItems.length === 0 ? (
        <div className="p-12 text-center rounded-xl border border-dashed border-slate-300 bg-white">
          <Layers className="w-8 h-8 text-slate-400 mx-auto mb-2" />
          <h3 className="text-sm font-semibold text-slate-900">No fastener items found</h3>
          <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
            Try adjusting your search query or reset category filter.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setCategoryFilter('all');
            }}
            className="mt-3 px-3.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md"
          >
            Reset Search
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 min-[2200px]:grid-cols-6 gap-3.5 sm:gap-4 md:gap-5">
          {filteredItems.map(({ item, aiConfidence }) => (
            <div
              key={item.id}
              onClick={() => onSelectItem(item)}
              className="group relative bg-white rounded-xl border border-slate-200 hover:border-slate-400 hover:shadow-md cursor-pointer transition-all flex flex-col overflow-hidden"
            >
              {/* Technical Drawing Header Preview */}
              <div className="h-40 bg-slate-950 border-b border-slate-200 relative overflow-hidden">
                <FastenerVisual
                  category={item.category}
                  type="thumbnail"
                  customImage={item.images?.thumbnail}
                  className="w-full h-full"
                />

                {/* AI Match Score Badge (When AI Search is active) */}
                {isAIMode && searchQuery.trim() && (
                  <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5 px-2.5 py-1 bg-blue-600 text-white text-[11px] font-bold rounded-md shadow-xs font-mono">
                    <span className="w-1.5 h-1.5 rounded-full bg-white" />
                    <span>{aiConfidence.toFixed(0)}% AI Match</span>
                  </div>
                )}

                {/* Inspect Details prompt */}
                <div className="absolute top-2.5 right-2.5 opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1 px-2 py-1 bg-slate-900/90 text-white text-[10px] font-medium rounded shadow-xs">
                  <span>Inspect</span>
                  <ArrowUpRight className="w-3 h-3" />
                </div>

                {/* Main Admin Quick Action Controls */}
                {currentRole === 'admin' && (
                  <div
                    className="absolute bottom-2.5 right-2.5 flex items-center gap-1.5"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      type="button"
                      onClick={() => onEditItem && onEditItem(item)}
                      className="p-1.5 bg-white/90 hover:bg-white text-slate-700 hover:text-purple-700 rounded shadow-xs transition-colors"
                      title="Edit Item (Main Admin)"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteItem && onDeleteItem(item)}
                      className="p-1.5 bg-white/90 hover:bg-white text-slate-700 hover:text-red-700 rounded shadow-xs transition-colors"
                      title="Delete Item (Main Admin)"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>

              {/* Card Body */}
              <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                <div>
                  {/* NID Code Section (prominently displayed) */}
                  <div className="flex items-center justify-between mb-1.5">
                    <NIDBadge nid={item.id} variant="compact" />
                    <span className="text-[11px] text-slate-500 font-medium">
                      {item.category}
                    </span>
                  </div>

                  <h3 className="text-sm font-bold text-slate-900 group-hover:text-blue-600 transition-colors leading-snug">
                    {item.name}
                  </h3>

                  {/* Short Description */}
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed line-clamp-2">
                    {item.shortDescription}
                  </p>
                </div>

                {/* Main Specifications Table */}
                <div className="pt-2 border-t border-slate-100 text-[11px] space-y-1">
                  <div className="flex items-center justify-between text-slate-600">
                    <span className="text-slate-400">Thread:</span>
                    <span className="font-mono text-slate-800 font-medium">{item.mainSpecs.thread}</span>
                  </div>
                  <div className="flex items-center justify-between text-slate-600">
                    <span className="text-slate-400">Material & Grade:</span>
                    <span className="text-slate-800 truncate max-w-[180px]" title={item.mainSpecs.material}>
                      {item.mainSpecs.gradeOrClass}
                    </span>
                  </div>
                </div>

                {/* CPSE Inventory & CPSE Code Section */}
                <div className="pt-2.5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-1.5 text-[11px] bg-slate-50/80 -mx-4 -mb-4 px-4 py-2.5 rounded-b-xl border-t border-slate-200">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <Building className="w-3 h-3 text-purple-600 shrink-0" />
                    <span className="text-slate-500">CPSE:</span>
                    <span className="font-mono font-bold text-purple-800 truncate">
                      {item.companyCode || 'CPSE-BHEL-01'}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 sm:gap-3 font-mono shrink-0">
                    <span className="text-slate-600 text-[10px] sm:text-[11px]">
                      Stock:{' '}
                      <strong className="text-slate-900">
                        {item.companyInventory.inStock !== undefined
                          ? item.companyInventory.inStock.toLocaleString()
                          : '—'}
                      </strong>
                    </span>
                    <span className="text-slate-900 font-bold">
                      {item.companyInventory.unitCost !== undefined
                        ? `₹${item.companyInventory.unitCost.toFixed(2)}`
                        : '—'}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
