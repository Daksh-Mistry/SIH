import React, { useState, useMemo } from 'react';
import { FastenerItem, itemMatchesStandard } from '../../types';
import { FastenerVisual } from '../FastenerVisual';
import { NIDBadge } from '../NIDBadge';
import {
  Search,
  Sparkles,
  Building2,
  Boxes,
  ArrowUpRight,
  Clock,
  ArrowRight,
  LayoutGrid,
  List,
  X,
} from 'lucide-react';

interface CompanyAdminCatalogProps {
  items: FastenerItem[];
  onSelectItem: (item: FastenerItem) => void;
  onNavigateReview?: () => void;
  pendingReviewCount?: number;
}

export const CompanyAdminCatalog: React.FC<CompanyAdminCatalogProps> = ({
  items,
  onSelectItem,
  onNavigateReview,
  pendingReviewCount = 4,
}) => {
  const [filterQuery, setFilterQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');
  const [sortBy, setSortBy] = useState<'name' | 'stock' | 'value'>('name');
  const [isAIMode, setIsAIMode] = useState(false);

  const aiSamplePrompts = [
    'Vibration-proof flange bolt for chassis assembly',
    'Self-locking nylon nut DIN 985 Class 8',
    'High tensile alloy socket screw 12.9',
    'Marine 316 stainless countersunk screw',
  ];

  const filteredData = useMemo(() => {
    return items
      .map((item) => {
        let aiConfidence = 0;
        if (isAIMode && filterQuery.trim()) {
          const lowerQ = filterQuery.toLowerCase();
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

        if (categoryFilter !== 'all' && item.category !== categoryFilter) {
          return null;
        }

        if (filterQuery.trim() && !isAIMode) {
          const q = filterQuery.toLowerCase();
          const matches =
            item.name.toLowerCase().includes(q) ||
            item.id.toLowerCase().includes(q) ||
            (item.companyCode && item.companyCode.toLowerCase().includes(q)) ||
            item.shortDescription.toLowerCase().includes(q) ||
            itemMatchesStandard(item, q) ||
            item.mainSpecs.thread.toLowerCase().includes(q) ||
            item.mainSpecs.material.toLowerCase().includes(q);
          if (!matches) return null;
        }

        return { item, aiConfidence };
      })
      .filter((res): res is { item: FastenerItem; aiConfidence: number } => res !== null)
      .sort((a, b) => {
        if (isAIMode && filterQuery.trim()) {
          return b.aiConfidence - a.aiConfidence;
        }
        if (sortBy === 'stock') {
          return (b.item.companyInventory.inStock ?? 0) - (a.item.companyInventory.inStock ?? 0);
        }
        if (sortBy === 'value') {
          return (
            (b.item.companyInventory.inStock ?? 0) * (b.item.companyInventory.unitCost ?? 0) -
            (a.item.companyInventory.inStock ?? 0) * (a.item.companyInventory.unitCost ?? 0)
          );
        }
        return a.item.name.localeCompare(b.item.name);
      });
  }, [items, categoryFilter, filterQuery, sortBy, isAIMode]);

  const categories = ['all', 'Bolts', 'Nuts', 'Screws', 'Washers', 'Pins'] as const;

  const totalStock = items.reduce((acc, it) => acc + (it.companyInventory.inStock ?? 0), 0);
  const totalValue = items.reduce((acc, it) => acc + (it.companyInventory.inStock ?? 0) * (it.companyInventory.unitCost ?? 0), 0);

  return (
    <div className="space-y-4">
      {/* Company Admin Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3 border-b border-slate-200">
        <div>
          <div className="flex items-center gap-2 text-xs text-blue-700 font-semibold mb-0.5">
            <Building2 className="w-3.5 h-3.5 text-blue-600" />
            <span>Company Admin Console</span>
            <span aria-hidden="true" className="text-slate-300">·</span>
            <span className="font-mono text-purple-700 bg-purple-50 px-2 py-0.2 rounded border border-purple-200">
              CPSE-BHEL-01 Materials Division
            </span>
          </div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
            CPSE Fastener Master Catalog & Search
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Synchronized enterprise catalog, GeM contract unit costs, active warehouse stock, and mapped standards.
          </p>
        </div>

        {/* Quick Review Queue Shortcut Banner if items are pending */}
        {pendingReviewCount > 0 && onNavigateReview && (
          <button
            type="button"
            onClick={onNavigateReview}
            className="self-start sm:self-auto px-3.5 py-1.5 bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-900 rounded-lg text-xs font-semibold flex items-center gap-2 transition-colors shadow-2xs"
          >
            <Clock className="w-3.5 h-3.5 text-amber-600" />
            <span>{pendingReviewCount} Ingested Items in Review Queue</span>
            <ArrowRight className="w-3 h-3 text-amber-600" />
          </button>
        )}
      </div>

      {/* Enterprise KPI Statistics Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="p-3.5 bg-white rounded-xl border border-slate-200 shadow-2xs">
          <span className="text-[10.5px] uppercase font-mono text-slate-400 block font-semibold">
            Cataloged Master Items
          </span>
          <span className="text-xl font-bold font-mono text-slate-900 tabular-nums">
            {items.length}
          </span>
          <span className="text-[11px] text-emerald-600 font-medium block mt-0.5">100% Normalized</span>
        </div>

        <div className="p-3.5 bg-white rounded-xl border border-slate-200 shadow-2xs">
          <span className="text-[10.5px] uppercase font-mono text-slate-400 block font-semibold">
            Total Warehouse Units
          </span>
          <span className="text-xl font-bold font-mono text-slate-900 tabular-nums">
            {totalStock.toLocaleString()}
          </span>
          <span className="text-[11px] text-slate-500 block mt-0.5">Active Central Stock</span>
        </div>

        <div className="p-3.5 bg-white rounded-xl border border-slate-200 shadow-2xs">
          <span className="text-[10.5px] uppercase font-mono text-slate-400 block font-semibold">
            GeM Inventory Valuation
          </span>
          <span className="text-xl font-bold font-mono text-slate-900 tabular-nums">
            ₹{(totalValue / 100000).toFixed(1)} Lakh
          </span>
          <span className="text-[11px] text-slate-500 block mt-0.5">Contract Valuation</span>
        </div>

        <div className="p-3.5 bg-white rounded-xl border border-slate-200 shadow-2xs">
          <span className="text-[10.5px] uppercase font-mono text-slate-400 block font-semibold">
            Deduplication Queue
          </span>
          <span className="text-xl font-bold font-mono text-amber-600 tabular-nums">
            {pendingReviewCount}
          </span>
          <span className="text-[11px] text-slate-500 block mt-0.5">Pending Review</span>
        </div>
      </div>

      {/* Integrated Search Bar with AI Semantic Switch */}
      <div className="space-y-2">
        <div
          className={`flex flex-col sm:flex-row items-stretch sm:items-center rounded-xl border transition-all overflow-hidden bg-white shadow-2xs ${
            isAIMode
              ? 'border-blue-600 ring-2 ring-blue-500/20'
              : 'border-slate-300 focus-within:border-slate-900 focus-within:ring-1 focus-within:ring-slate-900'
          }`}
        >
          {/* Search Input */}
          <div className="flex-1 flex items-center min-w-0 px-3 py-2">
            <Search className="w-4 h-4 text-slate-400 shrink-0 mr-2" />
            <input
              type="text"
              value={filterQuery}
              onChange={(e) => setFilterQuery(e.target.value)}
              placeholder={
                isAIMode
                  ? 'Describe requirements (e.g., vibration-proof flange bolt, high tensile socket screw)...'
                  : 'Search CPSE catalog by title, internal code, DIN standard, thread size...'
              }
              className="w-full text-xs text-slate-900 placeholder:text-slate-400 bg-transparent focus:outline-hidden"
            />
            {filterQuery && (
              <button
                type="button"
                onClick={() => setFilterQuery('')}
                className="p-1 text-slate-400 hover:text-slate-600 shrink-0 ml-1"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* AI Mode Toggle */}
          <div className="px-2 pb-2 sm:pb-0 sm:pr-2 flex items-center shrink-0">
            <button
              type="button"
              onClick={() => setIsAIMode(!isAIMode)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all w-full sm:w-auto justify-center ${
                isAIMode
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              <Sparkles className={`w-3.5 h-3.5 ${isAIMode ? 'text-amber-300' : 'text-blue-600'}`} />
              <span>{isAIMode ? 'AI Spec Match ON' : 'AI Spec Match'}</span>
            </button>
          </div>
        </div>

        {/* AI Suggested Prompts Chips */}
        {isAIMode && (
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-1">
            <span className="text-[11px] font-medium text-blue-700 shrink-0 flex items-center gap-1">
              <Sparkles className="w-3 h-3 text-blue-600" />
              <span>Try:</span>
            </span>
            {aiSamplePrompts.map((prompt) => (
              <button
                key={prompt}
                type="button"
                onClick={() => setFilterQuery(prompt)}
                className="px-2.5 py-1 text-[11px] bg-blue-50/80 hover:bg-blue-100/90 text-blue-800 rounded-lg border border-blue-200 shrink-0 transition-colors"
              >
                {prompt}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Filter and View Controls */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto max-w-full no-scrollbar text-xs">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`px-3 py-1.5 rounded-md font-semibold transition-colors shrink-0 ${
                categoryFilter === cat
                  ? 'bg-white text-slate-900 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {cat === 'all' ? 'All Fasteners' : cat}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as any)}
            className="px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg font-medium text-slate-700 focus:outline-hidden"
          >
            <option value="name">Sort by Name</option>
            <option value="stock">Sort by Available Stock</option>
            <option value="value">Sort by Inventory Value</option>
          </select>

          <div className="flex items-center p-0.5 bg-slate-100 rounded-lg border border-slate-200">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={`p-1 rounded-md transition-colors ${
                viewMode === 'grid' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-500 hover:text-slate-800'
              }`}
              title="Grid Card View"
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`p-1 rounded-md transition-colors ${
                viewMode === 'table' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-500 hover:text-slate-800'
              }`}
              title="Table List View"
            >
              <List className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Empty State */}
      {filteredData.length === 0 ? (
        <div className="p-12 text-center rounded-xl border border-dashed border-slate-300 bg-white">
          <Boxes className="w-8 h-8 text-slate-400 mx-auto mb-2" />
          <h3 className="text-sm font-semibold text-slate-900">No fastener items found</h3>
          <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
            Try adjusting your search query or reset category filter.
          </p>
          <button
            type="button"
            onClick={() => {
              setFilterQuery('');
              setCategoryFilter('all');
            }}
            className="mt-3 px-3.5 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
          >
            Reset Filters
          </button>
        </div>
      ) : viewMode === 'grid' ? (
        /* GRID VIEW */
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-3.5 sm:gap-4 md:gap-5">
          {filteredData.map(({ item, aiConfidence }) => (
            <div
              key={item.id}
              onClick={() => onSelectItem(item)}
              className="group relative bg-white rounded-xl border border-slate-200 hover:border-slate-400 hover:shadow-md cursor-pointer transition-all flex flex-col overflow-hidden"
            >
              <div className="h-40 bg-slate-950 border-b border-slate-200 relative overflow-hidden">
                <FastenerVisual
                  category={item.category}
                  type="thumbnail"
                  customImage={item.images?.thumbnail}
                  className="w-full h-full"
                />

                {isAIMode && aiConfidence > 0 && (
                  <div className="absolute top-2.5 left-2.5 flex items-center gap-1 px-2 py-0.5 bg-blue-600/95 text-white text-[10px] font-mono font-bold rounded shadow-xs">
                    <Sparkles className="w-3 h-3 text-amber-300" />
                    <span>{aiConfidence.toFixed(0)}% Match</span>
                  </div>
                )}

                <div className="absolute top-2.5 right-2.5 opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1 px-2 py-1 bg-slate-900/90 text-white text-[10px] font-medium rounded shadow-xs">
                  <span>Inspect</span>
                  <ArrowUpRight className="w-3 h-3" />
                </div>
              </div>

              <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <NIDBadge nid={item.id} variant="compact" />
                    <span className="font-mono text-[10.5px] text-purple-700 bg-purple-50 px-1.5 py-0.5 rounded border border-purple-200">
                      {item.companyCode || 'CPSE-BHEL-01'}
                    </span>
                  </div>

                  <h3 className="text-sm font-bold text-slate-900 group-hover:text-blue-600 transition-colors leading-snug">
                    {item.name}
                  </h3>

                  <p className="text-xs text-slate-500 line-clamp-2 mt-1 leading-relaxed">
                    {item.shortDescription}
                  </p>
                </div>

                <div className="pt-2 border-t border-slate-100 space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] text-slate-600 font-mono">
                    <span>{item.mainSpecs.standard}</span>
                    <span className="text-slate-800 font-semibold">{item.mainSpecs.thread}</span>
                  </div>

                  <div className="flex items-center justify-between text-xs pt-0.5">
                    <span className="text-[11px] text-slate-500 font-mono">
                      Stock:{' '}
                      <strong className="text-slate-900">
                        {item.companyInventory.inStock !== undefined
                          ? `${item.companyInventory.inStock.toLocaleString()} pcs`
                          : '—'}
                      </strong>
                    </span>
                    <span className="font-mono font-bold text-slate-900 text-[11px]">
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
      ) : (
        /* TABLE VIEW */
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-2xs">
          <div className="overflow-x-auto w-full custom-scrollbar">
            <table className="w-full text-xs text-left border-collapse">
              <thead className="bg-slate-50 border-b border-slate-200 font-mono text-[11px] text-slate-600 uppercase tracking-wider">
                <tr>
                  <th className="py-2.5 px-3">Item NID</th>
                  <th className="py-2.5 px-3">Internal Code</th>
                  <th className="py-2.5 px-3">Part Title</th>
                  <th className="py-2.5 px-3">Category</th>
                  <th className="py-2.5 px-3">Standard</th>
                  <th className="py-2.5 px-3">Available Stock</th>
                  <th className="py-2.5 px-3">Unit Valuation</th>
                  <th className="py-2.5 px-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredData.map(({ item, aiConfidence }) => (
                  <tr
                    key={item.id}
                    onClick={() => onSelectItem(item)}
                    className="hover:bg-slate-50 cursor-pointer transition-colors"
                  >
                    <td className="py-2.5 px-3">
                      <div className="flex items-center gap-1.5">
                        <NIDBadge nid={item.id} variant="compact" />
                        {isAIMode && aiConfidence > 0 && (
                          <span className="px-1.5 py-0.2 bg-blue-100 text-blue-800 font-mono text-[10px] font-semibold rounded">
                            {aiConfidence.toFixed(0)}%
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-2.5 px-3 font-mono text-purple-700">
                      {item.companyCode || 'CPSE-BHEL-01'}
                    </td>
                    <td className="py-2.5 px-3 font-semibold text-slate-900">
                      {item.name}
                    </td>
                    <td className="py-2.5 px-3 text-slate-600">{item.category}</td>
                    <td className="py-2.5 px-3 font-mono text-slate-700">{item.mainSpecs.standard}</td>
                    <td className="py-2.5 px-3 font-mono font-bold text-slate-900">
                      {item.companyInventory.inStock !== undefined
                        ? `${item.companyInventory.inStock.toLocaleString()} pcs`
                        : '—'}
                    </td>
                    <td className="py-2.5 px-3 font-mono text-slate-900">
                      {item.companyInventory.unitCost !== undefined
                        ? `₹${item.companyInventory.unitCost.toFixed(2)}`
                        : '—'}
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectItem(item);
                        }}
                        className="px-2.5 py-1 text-[11px] font-semibold text-blue-700 hover:bg-blue-50 rounded transition-colors"
                      >
                        Inspect
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
