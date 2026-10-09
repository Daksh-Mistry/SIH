import React, { useState, useMemo } from 'react';
import { UnreviewedItem, FastenerItem } from '../../types';
import { UNREVIEWED_ITEMS } from '../../data/mockData';
import { ReviewItemModal } from './ReviewItemModal';
import {
  CheckCircle2,
  Clock,
  HelpCircle,
  ArrowRight,
  FileText,
  Eye,
  Check,
  Search,
  Filter,
  CheckSquare,
  Square,
  Sparkles,
  FileQuestion,
  FilePlus2,
  ChevronDown,
  Layers,
} from 'lucide-react';

interface ReviewItemViewProps {
  items?: UnreviewedItem[];
  onUpdateItems?: (items: UnreviewedItem[]) => void;
  onOpenItemDrawer?: (item: FastenerItem) => void;
}

export const ReviewItemView: React.FC<ReviewItemViewProps> = ({
  items: externalItems,
  onUpdateItems: externalUpdateItems,
  onOpenItemDrawer,
}) => {
  const [internalItems, setInternalItems] = useState<UnreviewedItem[]>(UNREVIEWED_ITEMS);

  const items = externalItems || internalItems;
  const updateItems = (newItems: UnreviewedItem[]) => {
    if (externalUpdateItems) {
      externalUpdateItems(newItems);
    } else {
      setInternalItems(newItems);
    }
  };

  const [selectedItem, setSelectedItem] = useState<UnreviewedItem | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [isInspectingLog, setIsInspectingLog] = useState(false);
  const [activeTab, setActiveTab] = useState<'pending' | 'logs'>('pending');

  // Search and Sort State for Pending Queue
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'score' | 'date' | 'sku'>('score');

  // Search State for Logs
  const [logSearchQuery, setLogSearchQuery] = useState('');

  // Bulk Selection State for Pending Items
  const [selectedItemIds, setSelectedItemIds] = useState<string[]>([]);

  // Toast / Action Feedback
  const [feedbackNotice, setFeedbackNotice] = useState<{
    message: string;
    actionLabel?: string;
    onAction?: () => void;
  } | null>(null);

  const showNotice = (msg: string, actionLabel?: string, onAction?: () => void) => {
    setFeedbackNotice({ message: msg, actionLabel, onAction });
    setTimeout(() => setFeedbackNotice(null), 5000);
  };

  const handleOpenReview = (item: UnreviewedItem) => {
    setSelectedItem(item);
    setIsInspectingLog(false);
    setModalOpen(true);
  };

  const handleOpenInspect = (item: UnreviewedItem) => {
    setSelectedItem(item);
    setIsInspectingLog(true);
    setModalOpen(true);
  };

  // Single Item Handlers
  const handleConfirmItem = (unrevId: string, matchedNID: string) => {
    const updated = items.map((it) =>
      it.id === unrevId ? { ...it, status: 'confirmed' as const, matchedNID } : it
    );
    updateItems(updated);
    setSelectedItemIds((prev) => prev.filter((id) => id !== unrevId));

    showNotice(
      `Matched ${unrevId} to Master NID [${matchedNID}]. Moved to Matching Logs.`,
      'View Logs',
      () => setActiveTab('logs')
    );
  };

  const handleMarkNonExistent = (unrevId: string) => {
    const updated = items.map((it) =>
      it.id === unrevId ? { ...it, status: 'marked_non_existent' as const } : it
    );
    updateItems(updated);
    setSelectedItemIds((prev) => prev.filter((id) => id !== unrevId));

    showNotice(
      `Flagged ${unrevId} as New SKU (Non-Existent). Moved to Matching Logs.`,
      'View Logs',
      () => setActiveTab('logs')
    );
  };

  // Bulk Selection Handlers
  const pendingItems = useMemo(() => items.filter((i) => i.status === 'pending'), [items]);
  const loggedItems = useMemo(
    () => items.filter((i) => i.status === 'confirmed' || i.status === 'marked_non_existent'),
    [items]
  );

  // Filtered & Sorted Pending Items
  const filteredPendingItems = useMemo(() => {
    let result = pendingItems.filter((it) => {
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (
        it.supplierPartNumber.toLowerCase().includes(q) ||
        it.rawTitle.toLowerCase().includes(q) ||
        it.rawSpecs.toLowerCase().includes(q) ||
        it.companyCode.toLowerCase().includes(q)
      );
    });

    if (sortBy === 'score') {
      result.sort((a, b) => {
        const scoreA = a.candidates[0]?.similarityScore || 0;
        const scoreB = b.candidates[0]?.similarityScore || 0;
        return scoreB - scoreA;
      });
    } else if (sortBy === 'date') {
      result.sort((a, b) => b.ingestedDate.localeCompare(a.ingestedDate));
    } else if (sortBy === 'sku') {
      result.sort((a, b) => a.supplierPartNumber.localeCompare(b.supplierPartNumber));
    }

    return result;
  }, [pendingItems, searchQuery, sortBy]);

  // Bulk Selection Toggles
  const handleToggleSelectAll = () => {
    if (selectedItemIds.length === filteredPendingItems.length) {
      setSelectedItemIds([]);
    } else {
      setSelectedItemIds(filteredPendingItems.map((i) => i.id));
    }
  };

  const handleToggleSelectRow = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setSelectedItemIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  // Bulk Action: Confirm with top match
  const handleBulkConfirmTopMatch = () => {
    if (selectedItemIds.length === 0) return;
    const count = selectedItemIds.length;

    const updated = items.map((it) => {
      if (selectedItemIds.includes(it.id)) {
        const topCandidate = it.candidates[0];
        return {
          ...it,
          status: 'confirmed' as const,
          matchedNID: topCandidate ? topCandidate.nid : 'NID-AUTO-MATCH',
        };
      }
      return it;
    });

    updateItems(updated);
    setSelectedItemIds([]);
    showNotice(
      `Batch confirmed ${count} items with their top-ranked candidate. Moved to Logs.`,
      'View Logs',
      () => setActiveTab('logs')
    );
  };

  // Bulk Action: Reject all selected as New SKU
  const handleBulkRejectNewSKU = () => {
    if (selectedItemIds.length === 0) return;
    const count = selectedItemIds.length;

    const updated = items.map((it) => {
      if (selectedItemIds.includes(it.id)) {
        return {
          ...it,
          status: 'marked_non_existent' as const,
        };
      }
      return it;
    });

    updateItems(updated);
    setSelectedItemIds([]);
    showNotice(
      `Batch requested new NID for ${count} items. Moved to Logs.`,
      'View Logs',
      () => setActiveTab('logs')
    );
  };

  // Filtered Logs
  const filteredLogs = useMemo(() => {
    return loggedItems.filter((it) => {
      if (!logSearchQuery.trim()) return true;
      const q = logSearchQuery.toLowerCase();
      return (
        it.supplierPartNumber.toLowerCase().includes(q) ||
        it.rawTitle.toLowerCase().includes(q) ||
        (it.matchedNID && it.matchedNID.toLowerCase().includes(q)) ||
        it.companyCode.toLowerCase().includes(q)
      );
    });
  }, [loggedItems, logSearchQuery]);

  return (
    <div className="space-y-4">
      {/* Toast Notice */}
      {feedbackNotice && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-900 rounded-xl text-xs flex items-center justify-between gap-3 shadow-sm animate-in fade-in duration-150">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span className="font-medium">{feedbackNotice.message}</span>
          </div>
          <div className="flex items-center gap-2.5 shrink-0">
            {feedbackNotice.actionLabel && feedbackNotice.onAction && (
              <button
                type="button"
                onClick={feedbackNotice.onAction}
                className="px-2.5 py-1 bg-emerald-600 text-white rounded-md font-semibold hover:bg-emerald-700 transition-colors shadow-2xs text-[11px]"
              >
                {feedbackNotice.actionLabel}
              </button>
            )}
            <button
              type="button"
              onClick={() => setFeedbackNotice(null)}
              className="text-emerald-700 hover:text-emerald-900 font-medium text-[11px]"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {/* Main Header with Integrated Metrics */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3 border-b border-slate-200">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
            Review Items
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            {pendingItems.length} items awaiting deduplication review · {loggedItems.length} archived in Matching Logs
          </p>
        </div>

        {/* Section Tabs: Pending Queue vs Matching Logs */}
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab('pending')}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-all flex items-center gap-2 ${
              activeTab === 'pending'
                ? 'bg-white text-slate-900 shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Clock className="w-3.5 h-3.5 text-amber-600" />
            <span>Pending Queue</span>
            <span
              className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono ${
                activeTab === 'pending'
                  ? 'bg-amber-100 text-amber-800'
                  : 'bg-slate-200 text-slate-700'
              }`}
            >
              {pendingItems.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('logs')}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-all flex items-center gap-2 ${
              activeTab === 'logs'
                ? 'bg-white text-slate-900 shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <FileText className="w-3.5 h-3.5 text-blue-600" />
            <span>Matching Logs</span>
            <span
              className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono ${
                activeTab === 'logs'
                  ? 'bg-blue-100 text-blue-800'
                  : 'bg-slate-200 text-slate-700'
              }`}
            >
              {loggedItems.length}
            </span>
          </button>
        </div>
      </div>

      {/* TAB 1: PENDING QUEUE */}
      {activeTab === 'pending' && (
        <div className="space-y-3">
          {/* Search, Filter & Bulk Action Toolbar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 p-3 bg-white rounded-xl border border-slate-200 shadow-2xs">
            {/* Search Input */}
            <div className="relative flex-1 max-w-md">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter pending by SKU, title, specs..."
                className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-hidden focus:bg-white focus:border-slate-400 font-sans"
              />
            </div>

            {/* Sorting & Filter controls */}
            <div className="flex items-center gap-2 shrink-0">
              <span className="text-[11px] text-slate-400 font-medium">Sort:</span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
                className="px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg font-medium text-slate-700 focus:outline-hidden focus:bg-white"
              >
                <option value="score">Highest Confidence</option>
                <option value="date">Ingested Date</option>
                <option value="sku">Part # / SKU</option>
              </select>
            </div>
          </div>

          {/* Bulk Selection Action Bar (Shown when 1 or more rows selected) */}
          {selectedItemIds.length > 0 && (
            <div className="p-2.5 px-3.5 bg-blue-50 border border-blue-200 rounded-xl flex flex-wrap items-center justify-between gap-2 text-xs animate-in fade-in duration-150">
              <div className="flex items-center gap-2 font-semibold text-blue-900">
                <CheckSquare className="w-4 h-4 text-blue-700" />
                <span>{selectedItemIds.length} item{selectedItemIds.length > 1 ? 's' : ''} selected</span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleBulkConfirmTopMatch}
                  className="px-3 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-2xs flex items-center gap-1.5 transition-colors"
                  title="Confirm all selected items with their #1 highest similarity candidate"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Bulk Confirm Top Match</span>
                </button>

                <button
                  type="button"
                  onClick={handleBulkRejectNewSKU}
                  className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded-lg shadow-2xs flex items-center gap-1.5 transition-colors"
                  title="Reject matches and request new NID registration for all selected items"
                >
                  <FilePlus2 className="w-3.5 h-3.5 text-purple-600" />
                  <span>Bulk Request New NID</span>
                </button>

                <button
                  type="button"
                  onClick={() => setSelectedItemIds([])}
                  className="text-xs text-blue-700 hover:text-blue-900 font-medium px-2 py-1"
                >
                  Clear Selection
                </button>
              </div>
            </div>
          )}

          {/* Structured Data Table for Pending Items */}
          {pendingItems.length === 0 ? (
            <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-10 text-center space-y-3">
              <div className="w-10 h-10 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
                <Check className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  All Items Successfully Reviewed!
                </h3>
                <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                  There are no pending items left in the queue. All matches have been recorded in the Matching Logs.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('logs')}
                className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors inline-flex items-center gap-1.5"
              >
                <FileText className="w-3.5 h-3.5" />
                <span>View Matching Logs ({loggedItems.length})</span>
              </button>
            </div>
          ) : filteredPendingItems.length === 0 ? (
            <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-xs text-slate-500">
              No pending items match your current filter query.
            </div>
          ) : (
            <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden w-full">
              <div className="overflow-x-auto w-full custom-scrollbar">
                <table className="w-full text-xs text-left border-collapse table-auto lg:table-fixed">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-mono text-[11px] uppercase tracking-wider">
                    <tr>
                      <th className="py-2.5 px-3 w-10 text-center">
                        <button
                          type="button"
                          onClick={handleToggleSelectAll}
                          className="text-slate-400 hover:text-slate-700 flex items-center justify-center mx-auto"
                          title="Select / Deselect all"
                        >
                          {selectedItemIds.length === filteredPendingItems.length &&
                          filteredPendingItems.length > 0 ? (
                            <CheckSquare className="w-4 h-4 text-blue-600" />
                          ) : (
                            <Square className="w-4 h-4 text-slate-300" />
                          )}
                        </button>
                      </th>
                      <th className="py-2.5 px-3 font-semibold lg:w-[16%] min-w-[120px]">Part # / SKU</th>
                      <th className="py-2.5 px-3 font-semibold lg:w-[32%] min-w-[180px]">Raw Title & Description</th>
                      <th className="py-2.5 px-3 font-semibold lg:w-[28%] min-w-[160px]">Specifications Summary</th>
                      <th className="py-2.5 px-3 font-semibold lg:w-[10%] min-w-[90px]">Ingested Date</th>
                      <th className="py-2.5 px-3 font-semibold text-right lg:w-[7%] min-w-[75px]">Confidence</th>
                      <th className="py-2.5 px-4 font-semibold text-right lg:w-[7%] min-w-[80px]">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredPendingItems.map((item) => {
                      const isSelected = selectedItemIds.includes(item.id);
                      const topCandidate = item.candidates[0];
                      const topScore = topCandidate ? Math.min(100, topCandidate.similarityScore) : 0;

                      return (
                        <tr
                          key={item.id}
                          onClick={() => handleOpenReview(item)}
                          className={`hover:bg-slate-50/80 cursor-pointer transition-colors ${
                            isSelected ? 'bg-blue-50/30' : ''
                          }`}
                        >
                          {/* Row Checkbox */}
                          <td
                            className="py-3 px-3 text-center"
                            onClick={(e) => handleToggleSelectRow(item.id, e)}
                          >
                            <button
                              type="button"
                              className="text-slate-400 hover:text-slate-700 flex items-center justify-center mx-auto"
                            >
                              {isSelected ? (
                                <CheckSquare className="w-4 h-4 text-blue-600" />
                              ) : (
                                <Square className="w-4 h-4 text-slate-300 hover:text-slate-400" />
                              )}
                            </button>
                          </td>

                          {/* SKU Column */}
                          <td className="py-3 px-3">
                            <div className="flex items-center gap-1.5">
                              {/* Streamlined minimal amber dot status indicator */}
                              <span className="w-2 h-2 rounded-full bg-amber-500 shrink-0" title="Pending Review" />
                              <span className="font-mono font-semibold text-slate-900 tracking-tight">
                                {item.supplierPartNumber}
                              </span>
                            </div>
                            <span className="text-[10px] font-mono text-slate-400 block mt-0.5">
                              {item.companyCode}
                            </span>
                          </td>

                          {/* Title Column */}
                          <td className="py-3 px-3">
                            <p className="font-semibold text-slate-900 leading-tight line-clamp-1 hover:text-blue-600 transition-colors">
                              {item.rawTitle}
                            </p>
                            <span className="text-[10.5px] font-mono text-slate-400 block mt-0.5">
                              ID: {item.id}
                            </span>
                          </td>

                          {/* Specs Column */}
                          <td className="py-3 px-3">
                            <p className="font-mono text-[11px] text-slate-600 leading-snug line-clamp-2">
                              {item.rawSpecs}
                            </p>
                          </td>

                          {/* Ingested Date */}
                          <td className="py-3 px-3 text-slate-500 font-mono text-[11px] whitespace-nowrap">
                            {item.ingestedDate}
                          </td>

                          {/* Top Confidence Score */}
                          <td className="py-3 px-3 text-right">
                            <span className="font-mono font-bold text-slate-900 text-xs">
                              {topScore.toFixed(1)}%
                            </span>
                            <div className="w-16 ml-auto bg-slate-100 rounded-full h-1 mt-1 overflow-hidden">
                              <div
                                className={`h-full rounded-full ${
                                  topScore >= 80 ? 'bg-emerald-600' : 'bg-blue-600'
                                }`}
                                style={{ width: `${topScore}%` }}
                              />
                            </div>
                          </td>

                          {/* Actions Column */}
                          <td className="py-3 px-4 text-right">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleOpenReview(item);
                              }}
                              className="px-3.5 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors inline-flex items-center gap-1.5 shadow-2xs"
                            >
                              <span>Review</span>
                              <ArrowRight className="w-3 h-3" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: MATCHING LOGS */}
      {activeTab === 'logs' && (
        <div className="space-y-3">
          {/* Logs Search & Summary Header */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 p-3 bg-white rounded-xl border border-slate-200 shadow-2xs">
            <div className="flex items-center gap-4 text-xs font-mono">
              <div>
                <span className="text-slate-400 text-[10px] uppercase font-bold tracking-wider block">
                  Total Logged
                </span>
                <span className="text-sm font-bold text-slate-900">{loggedItems.length}</span>
              </div>
              <div className="h-6 w-px bg-slate-200" />
              <div>
                <span className="text-slate-400 text-[10px] uppercase font-bold tracking-wider block">
                  Bound Matches
                </span>
                <span className="text-sm font-bold text-emerald-700">
                  {loggedItems.filter((i) => i.status === 'confirmed').length}
                </span>
              </div>
              <div className="h-6 w-px bg-slate-200" />
              <div>
                <span className="text-slate-400 text-[10px] uppercase font-bold tracking-wider block">
                  Non-Existent SKUs
                </span>
                <span className="text-sm font-bold text-slate-700">
                  {loggedItems.filter((i) => i.status === 'marked_non_existent').length}
                </span>
              </div>
            </div>

            <div className="relative w-full md:w-64">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={logSearchQuery}
                onChange={(e) => setLogSearchQuery(e.target.value)}
                placeholder="Filter logs by SKU, NID, title..."
                className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-hidden focus:bg-white focus:border-slate-400 font-sans"
              />
            </div>
          </div>

          {/* Logs Data Table */}
          {filteredLogs.length === 0 ? (
            <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-xs text-slate-500">
              {loggedItems.length === 0
                ? 'No items have been matched yet. Review items in the Pending Queue to populate the logs.'
                : 'No matching log entries match your filter criteria.'}
            </div>
          ) : (
            <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden w-full">
              <div className="overflow-x-auto w-full custom-scrollbar">
                <table className="w-full text-xs text-left border-collapse table-auto lg:table-fixed">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-mono text-[11px] uppercase tracking-wider">
                    <tr>
                      <th className="py-2.5 px-3 font-semibold lg:w-[18%] min-w-[120px]">Part # / SKU</th>
                      <th className="py-2.5 px-3 font-semibold lg:w-[32%] min-w-[180px]">Item Title</th>
                      <th className="py-2.5 px-3 font-semibold lg:w-[15%] min-w-[100px]">Organization</th>
                      <th className="py-2.5 px-3 font-semibold lg:w-[12%] min-w-[90px]">Ingested Date</th>
                      <th className="py-2.5 px-3 font-semibold lg:w-[15%] min-w-[120px]">Matched Status / Binding</th>
                      <th className="py-2.5 px-4 font-semibold text-right lg:w-[8%] min-w-[80px]">Action</th>
                    </tr>
                  </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredLogs.map((item) => {
                    const isConfirmed = item.status === 'confirmed';
                    const isNonExistent = item.status === 'marked_non_existent';

                    return (
                      <tr
                        key={item.id}
                        className="hover:bg-slate-50/70 transition-colors"
                      >
                        <td className="py-3 px-3 font-mono font-semibold text-slate-900">
                          {item.supplierPartNumber}
                        </td>
                        <td className="py-3 px-3 font-medium text-slate-800">
                          {item.rawTitle}
                        </td>
                        <td className="py-3 px-3 font-mono text-slate-600 text-[11px]">
                          {item.companyCode}
                        </td>
                        <td className="py-3 px-3 font-mono text-slate-500 text-[11px]">
                          {item.ingestedDate}
                        </td>
                        <td className="py-3 px-3">
                          {isConfirmed && (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-md text-[11px] font-mono font-semibold">
                              <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                              <span>Matched: {item.matchedNID}</span>
                            </span>
                          )}
                          {isNonExistent && (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 bg-slate-100 border border-slate-200 text-slate-700 rounded-md text-[11px] font-medium">
                              <HelpCircle className="w-3 h-3 text-slate-500" />
                              <span>Marked Non-Existent</span>
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <button
                            type="button"
                            onClick={() => handleOpenInspect(item)}
                            className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded-lg transition-colors inline-flex items-center gap-1 shadow-2xs"
                            title="Inspect Match Record in Read-Only Mode"
                          >
                            <Eye className="w-3.5 h-3.5 text-slate-500" />
                            <span>Inspect</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    )}

      {/* Floating 5-Candidates Modal */}
      <ReviewItemModal
        item={selectedItem}
        isOpen={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setIsInspectingLog(false);
        }}
        onConfirmItem={handleConfirmItem}
        onMarkNonExistent={handleMarkNonExistent}
        onOpenItemDrawer={onOpenItemDrawer}
        isReadOnly={
          isInspectingLog ||
          activeTab === 'logs' ||
          (selectedItem ? selectedItem.status !== 'pending' : false)
        }
      />
    </div>
  );
};
