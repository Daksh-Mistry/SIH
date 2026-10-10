import React, { useState, useMemo } from 'react';
import { FastenerItem, itemMatchesStandard } from '../../types';
import { FastenerVisual } from '../FastenerVisual';
import { NIDBadge } from '../NIDBadge';
import {
  Search,
  Sparkles,
  ArrowUpRight,
  LayoutGrid,
  List,
  Boxes,
  Building,
  X,
} from 'lucide-react';

interface CompanyPersonCatalogProps {
  items: FastenerItem[];
  onSelectItem: (item: FastenerItem) => void;
}

export const CompanyPersonCatalog: React.FC<CompanyPersonCatalogProps> = ({
  items,
  onSelectItem,
}) => {
  const [filterQuery, setFilterQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');
  const [sortBy, setSortBy] = useState<'name' | 'stock' | 'standard'>('name');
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
        if (sortBy === 'standard') {
          return a.item.mainSpecs.standard.localeCompare(b.item.mainSpecs.standard);
        }
        return a.item.name.localeCompare(b.item.name);
      });
  }, [items, categoryFilter, filterQuery, sortBy, isAIMode]);

  const categories = ['all', 'Bolts', 'Nuts', 'Screws', 'Washers', 'Pins'] as const;

  return (
    <div className="space-y-4">
      {/* Catalog & Search Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3 border-b border-slate-200">
        <div>
          <div className="flex items-center gap-2 text-xs text-slate-500 mb-0.5">
            <Building className="w-3.5 h-3.5 text-blue-600" />
            <span className="font-semibold text-slate-700">Company Workspace</span>
            <span aria-hidden="true">·</span>
            <span>Heavy Machinery Engineering Stores</span>
          </div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
            Industrial Fastener Catalog & Search
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Search normalized national items, explore technical drawings, inspect stock and reserve units.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <span className="font-mono text-xs text-slate-500 bg-white px-2.5 py-1 rounded-lg border border-slate-200 tabular-nums">
            {filteredData.length} of {items.length} items cataloged
          </span>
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
                  ? 'Describe engineering requirements (e.g., vibration-proof flange bolt for chassis)...'
                  : 'Search by part title, NID code, standard (DIN/ISO), thread, material...'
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

          {/* AI Mode Toggle Pill */}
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

      {/* Catalog Controls: Category rail, sort, and view switcher */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        {/* Category Filter Pills */}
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

        {/* Sort and Grid/List toggle */}
        <div className="flex items-center gap-2 shrink-0">
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as any)}
            className="px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg font-medium text-slate-700 focus:outline-hidden"
          >
            <option value="name">Sort by Name</option>
            <option value="stock">Sort by Available Stock</option>
            <option value="standard">Sort by Standard Norm</option>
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
            Try adjusting your search criteria or switch to All Fasteners.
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
              {/* Card Visual Header */}
              <div className="h-40 bg-slate-950 border-b border-slate-200 relative overflow-hidden">
                <FastenerVisual
                  category={item.category}
                  type="thumbnail"
                  customImage={item.images?.thumbnail}
                  className="w-full h-full"
                />

                {/* AI Confidence Badge */}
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

              {/* Card Content */}
              <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <NIDBadge nid={item.id} variant="compact" />
                    <span className="text-[11px] text-slate-500 font-medium">
                      {item.category}
                    </span>
                  </div>

                  <h3 className="text-sm font-bold text-slate-900 group-hover:text-blue-600 transition-colors leading-snug">
                    {item.name}
                  </h3>

                  <p className="text-xs text-slate-500 line-clamp-2 mt-1 leading-relaxed">
                    {item.shortDescription}
                  </p>
                </div>

                {/* Specs and Stock Footer */}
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
                  <th className="py-2.5 px-3">Part Title & Description</th>
                  <th className="py-2.5 px-3">Category</th>
                  <th className="py-2.5 px-3">Standard Norm</th>
                  <th className="py-2.5 px-3">Thread Size</th>
                  <th className="py-2.5 px-3">Available Stock</th>
                  <th className="py-2.5 px-3">GeM Cost</th>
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
                    <td className="py-2.5 px-3 font-semibold text-slate-900">
                      {item.name}
                    </td>
                    <td className="py-2.5 px-3 text-slate-600">{item.category}</td>
                    <td className="py-2.5 px-3 font-mono text-slate-700">{item.mainSpecs.standard}</td>
                    <td className="py-2.5 px-3 font-mono font-semibold text-slate-900">{item.mainSpecs.thread}</td>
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
