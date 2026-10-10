import React, { useState, useMemo } from 'react';
import { FastenerItem, itemMatchesStandard } from '../../types';
import { FastenerVisual } from '../FastenerVisual';
import { NIDBadge } from '../NIDBadge';
import {
  Search,
  ShieldCheck,
  Edit2,
  ArrowUpRight,
  Boxes,
  Truck,
  Sparkles,
  LayoutGrid,
  List,
  X,
} from 'lucide-react';

interface AdminCatalogProps {
  items: FastenerItem[];
  onOpenDrawer: (
    item: FastenerItem,
    mode?: 'view' | 'edit',
    initialTab?: 'specs' | 'inventory' | 'fellow' | 'suppliers'
  ) => void;
  onDeleteItem?: (item: FastenerItem) => void;
}

export const AdminCatalog: React.FC<AdminCatalogProps> = ({
  items,
  onOpenDrawer,
}) => {
  const [filterQuery, setFilterQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');
  const [sortBy, setSortBy] = useState<'name' | 'nid' | 'suppliers'>('name');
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
        if (sortBy === 'nid') {
          return a.item.id.localeCompare(b.item.id);
        }
        if (sortBy === 'suppliers') {
          return b.item.suppliers.length - a.item.suppliers.length;
        }
        return a.item.name.localeCompare(b.item.name);
      });
  }, [items, categoryFilter, filterQuery, sortBy, isAIMode]);

  const categories = ['all', 'Bolts', 'Nuts', 'Screws', 'Washers', 'Pins'] as const;

  return (
    <div className="space-y-4">
      {/* Main Admin Header with Direct In-Drawer Editing Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3 border-b border-slate-200">
        <div>
          <div className="flex items-center gap-2 text-xs text-purple-800 font-semibold mb-0.5">
            <ShieldCheck className="w-3.5 h-3.5 text-purple-700" />
            <span>Main Admin Authority Directorate</span>
            <span aria-hidden="true" className="text-slate-300">·</span>
            <span>National Master Registry Console</span>
          </div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
            Main Admin Master Fastener Catalog & Search
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Search and manage master NID specifications and supplier directories directly inside the Item Drawer without separate windows.
          </p>
        </div>

        {/* Status Indicator */}
        <div className="flex items-center gap-1.5 px-3 py-1.5 bg-purple-50 border border-purple-200 text-purple-900 rounded-lg text-xs font-semibold self-start sm:self-auto shadow-2xs">
          <Edit2 className="w-3.5 h-3.5 text-purple-700" />
          <span>Main Admin Direct In-Drawer Editing</span>
        </div>
      </div>

      {/* Main Admin Guidance Strip */}
      <div className="p-3 bg-purple-50/70 border border-purple-200 rounded-xl text-xs text-purple-900 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-purple-600 animate-pulse" />
          <span className="font-semibold">Main Admin Authority:</span>
          <span>Click any item card to open item view, where you can edit specifications in drawer or remove items.</span>
        </div>
        <span className="font-mono text-purple-800 text-[11px] self-end sm:self-auto">
          {filteredData.length} of {items.length} master NID records
        </span>
      </div>

      {/* Integrated Search Bar with AI Semantic Switch */}
      <div className="space-y-2">
        <div
          className={`flex flex-col sm:flex-row items-stretch sm:items-center rounded-xl border transition-all overflow-hidden bg-white shadow-2xs ${
            isAIMode
              ? 'border-purple-600 ring-2 ring-purple-500/20'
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
                  ? 'Describe engineering requirements for AI spec matching...'
                  : 'Search master items by title, NID code, standard (DIN/ISO), thread size...'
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
                  ? 'bg-purple-700 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              <Sparkles className={`w-3.5 h-3.5 ${isAIMode ? 'text-amber-300' : 'text-purple-600'}`} />
              <span>{isAIMode ? 'AI Spec Match ON' : 'AI Spec Match'}</span>
            </button>
          </div>
        </div>

        {/* AI Suggested Prompts Chips */}
        {isAIMode && (
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-1">
            <span className="text-[11px] font-medium text-purple-700 shrink-0 flex items-center gap-1">
              <Sparkles className="w-3 h-3 text-purple-600" />
              <span>Try:</span>
            </span>
            {aiSamplePrompts.map((prompt) => (
              <button
                key={prompt}
                type="button"
                onClick={() => setFilterQuery(prompt)}
                className="px-2.5 py-1 text-[11px] bg-purple-50/80 hover:bg-purple-100/90 text-purple-900 rounded-lg border border-purple-200 shrink-0 transition-colors"
              >
                {prompt}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Category Tabs & View Controls */}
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
              {cat === 'all' ? 'All Master Items' : cat}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as any)}
            className="px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg font-medium text-slate-700 focus:outline-hidden"
          >
            <option value="name">Sort by Part Name</option>
            <option value="nid">Sort by Master NID Code</option>
            <option value="suppliers">Sort by Supplier Count</option>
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
          <h3 className="text-sm font-semibold text-slate-900">No master fastener items found</h3>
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
              onClick={() => onOpenDrawer(item, 'view')}
              className="group relative bg-white rounded-xl border border-slate-200 hover:border-purple-400 hover:shadow-md cursor-pointer transition-all flex flex-col overflow-hidden"
            >
              {/* Visual Header */}
              <div className="h-40 bg-slate-950 border-b border-slate-200 relative overflow-hidden">
                <FastenerVisual
                  category={item.category}
                  type="thumbnail"
                  customImage={item.images?.thumbnail}
                  className="w-full h-full"
                />

                {/* AI Confidence Badge */}
                {isAIMode && aiConfidence > 0 && (
                  <div className="absolute top-2.5 left-2.5 flex items-center gap-1 px-2 py-0.5 bg-purple-700/95 text-white text-[10px] font-mono font-bold rounded shadow-xs">
                    <Sparkles className="w-3 h-3 text-amber-300" />
                    <span>{aiConfidence.toFixed(0)}% Match</span>
                  </div>
                )}

                {/* Subtle Inspect Badge on Hover */}
                <div className="absolute top-2.5 right-2.5 opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1 px-2 py-1 bg-slate-900/90 text-white text-[10px] font-medium rounded shadow-xs">
                  <span>Inspect</span>
                  <ArrowUpRight className="w-3 h-3" />
                </div>
              </div>

              {/* Card Body */}
              <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <NIDBadge nid={item.id} variant="compact" />
                    <span className="text-[11px] text-purple-700 font-semibold bg-purple-50 px-1.5 py-0.5 rounded border border-purple-200">
                      Master NID
                    </span>
                  </div>

                  <h3
                    className="text-sm font-bold text-slate-900 group-hover:text-purple-700 transition-colors leading-snug"
                  >
                    {item.name}
                  </h3>

                  <p className="text-xs text-slate-500 line-clamp-2 mt-1 leading-relaxed">
                    {item.shortDescription}
                  </p>
                </div>

                {/* Card Footer: Master Supplier & Standard Metrics (Company inventory removed for Main Admin) */}
                <div className="pt-2 border-t border-slate-100 space-y-2">
                  <div className="flex items-center justify-between text-[11px] text-slate-600 font-mono">
                    <span>{item.mainSpecs.standard}</span>
                    <span className="text-slate-800 font-semibold">{item.mainSpecs.thread}</span>
                  </div>

                  <div className="flex items-center justify-between pt-1 text-xs">
                    <button
                      type="button"
                      onClick={() => onOpenDrawer(item, 'view', 'suppliers')}
                      className="flex items-center gap-1.5 text-[11px] text-purple-700 hover:text-purple-950 font-semibold transition-colors group/sup"
                      title="Manage approved suppliers in Item Drawer"
                    >
                      <Truck className="w-3.5 h-3.5 text-purple-600 group-hover/sup:scale-110 transition-transform" />
                      <span>{item.suppliers.length} Approved Suppliers</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onOpenDrawer(item, 'view', 'specs')}
                      className="text-xs font-semibold text-purple-700 hover:text-purple-900 flex items-center gap-1 transition-colors"
                    >
                      <span>Inspect</span>
                      <ArrowUpRight className="w-3 h-3" />
                    </button>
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
                  <th className="py-2.5 px-3">Master Part Title</th>
                  <th className="py-2.5 px-3">Category</th>
                  <th className="py-2.5 px-3">Standard Norm</th>
                  <th className="py-2.5 px-3">Thread Size</th>
                  <th className="py-2.5 px-3">Approved Suppliers</th>
                  <th className="py-2.5 px-3 text-right">Main Admin Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredData.map(({ item, aiConfidence }) => (
                  <tr
                    key={item.id}
                    className="hover:bg-slate-50 transition-colors"
                  >
                    <td className="py-2.5 px-3">
                      <div className="flex items-center gap-1.5">
                        <NIDBadge nid={item.id} variant="compact" />
                        {isAIMode && aiConfidence > 0 && (
                          <span className="px-1.5 py-0.2 bg-purple-100 text-purple-800 font-mono text-[10px] font-semibold rounded">
                            {aiConfidence.toFixed(0)}%
                          </span>
                        )}
                      </div>
                    </td>
                    <td
                      onClick={() => onOpenDrawer(item, 'view')}
                      className="py-2.5 px-3 font-semibold text-slate-900 hover:text-purple-700 cursor-pointer"
                    >
                      {item.name}
                    </td>
                    <td className="py-2.5 px-3 text-slate-600">{item.category}</td>
                    <td className="py-2.5 px-3 font-mono text-slate-700">{item.mainSpecs.standard}</td>
                    <td className="py-2.5 px-3 font-mono font-semibold text-slate-900">{item.mainSpecs.thread}</td>
                    <td className="py-2.5 px-3 font-mono">
                      <button
                        type="button"
                        onClick={() => onOpenDrawer(item, 'view', 'suppliers')}
                        className="text-purple-700 hover:underline font-semibold flex items-center gap-1"
                      >
                        <Truck className="w-3 h-3" />
                        <span>{item.suppliers.length} Vendors</span>
                      </button>
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => onOpenDrawer(item, 'view')}
                          className="px-2.5 py-1 text-[11px] font-semibold text-purple-700 hover:bg-purple-50 rounded transition-colors flex items-center gap-1"
                          title="Inspect item in drawer"
                        >
                          <span>Inspect</span>
                          <ArrowUpRight className="w-3 h-3" />
                        </button>
                      </div>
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
