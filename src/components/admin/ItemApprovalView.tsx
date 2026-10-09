import React, { useState, useMemo } from 'react';
import { CompanyApprovalBatch, QueuedApprovalItem } from '../../types';
import { COMPANY_APPROVAL_BATCHES } from '../../data/mockData';
import {
  Building2,
  CheckCircle2,
  XCircle,
  Check,
  X,
  Eye,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  Clock,
  FileText,
  Search,
  Filter,
  Download,
  ShieldCheck,
  Tag,
  Layers,
  Sparkles,
} from 'lucide-react';
import { FastenerVisual } from '../FastenerVisual';
import { NIDBadge } from '../NIDBadge';

interface ApprovedItemRecord extends QueuedApprovalItem {
  companyName: string;
  badgeCode: string;
  submitterName: string;
  submittedAt: string;
  approvedAt: string;
  approvedBy: string;
  batchId: string;
}

export const ItemApprovalView: React.FC = () => {
  // Master batches state
  const [batches, setBatches] = useState<CompanyApprovalBatch[]>(COMPANY_APPROVAL_BATCHES);

  // Directly track approved items that have been approved individually or in batch
  const [approvedRecords, setApprovedRecords] = useState<ApprovedItemRecord[]>([]);

  // Navigation & filter state
  const [activeTab, setActiveTab] = useState<'pending' | 'logs'>('pending');
  const [activeBatchModal, setActiveBatchModal] = useState<CompanyApprovalBatch | null>(null);
  const [inspectedQueueItem, setInspectedQueueItem] = useState<QueuedApprovalItem | null>(null);
  const [expandedBatchIds, setExpandedBatchIds] = useState<Set<string>>(new Set());
  const [notice, setNotice] = useState<{
    message: string;
    actionLabel?: string;
    onAction?: () => void;
  } | null>(null);

  // Logs filters
  const [logsSearch, setLogsSearch] = useState('');
  const [logsCategoryFilter, setLogsCategoryFilter] = useState('all');
  const [logsCompanyFilter, setLogsCompanyFilter] = useState('all');

  const showNotice = (
    msg: string,
    actionLabel?: string,
    onAction?: () => void
  ) => {
    setNotice({ message: msg, actionLabel, onAction });
    setTimeout(() => setNotice(null), 6000);
  };

  const toggleExpandBatch = (batchId: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setExpandedBatchIds((prev) => {
      const next = new Set(prev);
      if (next.has(batchId)) {
        next.delete(batchId);
      } else {
        next.add(batchId);
      }
      return next;
    });
  };

  // Outer Company Card: Approve All items at once
  const handleApproveAllInBatch = (batchId: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const batch = batches.find((b) => b.id === batchId);
    if (!batch) return;

    const now = new Date().toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }) + ' IST';

    // Collect pending items to add to approved log
    const newlyApproved: ApprovedItemRecord[] = batch.items
      .filter((it) => it.status !== 'approved')
      .map((it) => ({
        ...it,
        status: 'approved' as const,
        companyName: batch.companyName,
        badgeCode: batch.badgeCode,
        submitterName: batch.submitterName,
        submittedAt: batch.submittedAt,
        approvedAt: now,
        approvedBy: 'GeM Master Standards Authority',
        batchId: batch.id,
      }));

    // Update approved records list
    setApprovedRecords((prev) => [...newlyApproved, ...prev]);

    // Update batch status
    setBatches((prev) =>
      prev.map((b) => {
        if (b.id !== batchId) return b;
        return {
          ...b,
          status: 'approved' as const,
          items: b.items.map((it) => ({ ...it, status: 'approved' as const })),
        };
      })
    );

    if (activeBatchModal && activeBatchModal.id === batchId) {
      setActiveBatchModal((prev) =>
        prev
          ? {
              ...prev,
              status: 'approved',
              items: prev.items.map((it) => ({ ...it, status: 'approved' })),
            }
          : null
      );
    }

    showNotice(
      `✓ Batch Approved: All items from ${batch.companyName} added to categorized Approval Logs.`,
      'View in Approval Logs',
      () => setActiveTab('logs')
    );
  };

  // Outer Company Card: Reject All items at once
  const handleRejectAllInBatch = (batchId: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const batch = batches.find((b) => b.id === batchId);
    if (!batch) return;

    setBatches((prev) =>
      prev.map((b) => {
        if (b.id !== batchId) return b;
        return {
          ...b,
          status: 'rejected' as const,
          items: b.items.map((it) => ({ ...it, status: 'rejected' as const })),
        };
      })
    );

    if (activeBatchModal && activeBatchModal.id === batchId) {
      setActiveBatchModal((prev) =>
        prev
          ? {
              ...prev,
              status: 'rejected',
              items: prev.items.map((it) => ({ ...it, status: 'rejected' })),
            }
          : null
      );
    }

    showNotice(`Batch Declined: All items from ${batch.companyName} rejected.`);
  };

  // Individual item approve - immediately sends item to log organized by category!
  const handleApproveSingleItem = (batchId: string, itemId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const targetBatch = batches.find((b) => b.id === batchId);
    if (!targetBatch) return;

    const targetItem = targetBatch.items.find((it) => it.id === itemId);
    if (!targetItem) return;

    const now = new Date().toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }) + ' IST';

    const newApprovedRecord: ApprovedItemRecord = {
      ...targetItem,
      status: 'approved',
      companyName: targetBatch.companyName,
      badgeCode: targetBatch.badgeCode,
      submitterName: targetBatch.submitterName,
      submittedAt: targetBatch.submittedAt,
      approvedAt: now,
      approvedBy: 'GeM Master Standards Authority',
      batchId: targetBatch.id,
    };

    // Add to approved records (if not already there)
    setApprovedRecords((prev) => [
      newApprovedRecord,
      ...prev.filter((r) => !(r.batchId === batchId && r.id === itemId)),
    ]);

    // Update batch state
    setBatches((prev) =>
      prev.map((batch) => {
        if (batch.id !== batchId) return batch;
        const updatedItems = batch.items.map((it) =>
          it.id === itemId
            ? {
                ...it,
                status: 'approved' as const,
                approvedAt: now,
                approvedBy: 'GeM Master Standards Authority',
              }
            : it
        );
        const allApproved = updatedItems.every((it) => it.status === 'approved');
        return {
          ...batch,
          items: updatedItems,
          status: allApproved ? ('approved' as const) : ('partially_approved' as const),
        };
      })
    );

    // Update modal state if open
    if (activeBatchModal && activeBatchModal.id === batchId) {
      setActiveBatchModal((prev) => {
        if (!prev) return null;
        const updated = prev.items.map((it) =>
          it.id === itemId ? { ...it, status: 'approved' as const } : it
        );
        const allApproved = updated.every((it) => it.status === 'approved');
        return {
          ...prev,
          items: updated,
          status: allApproved ? 'approved' : 'partially_approved',
        };
      });
    }

    showNotice(
      `✓ Item #${itemId} (${targetItem.name}) approved and added to category '${targetItem.category}' in Approval Logs.`,
      'View in Approval Logs',
      () => setActiveTab('logs')
    );
  };

  // Individual item reject
  const handleRejectSingleItem = (batchId: string, itemId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setBatches((prev) =>
      prev.map((batch) => {
        if (batch.id !== batchId) return batch;
        const updatedItems = batch.items.map((it) =>
          it.id === itemId ? { ...it, status: 'rejected' as const } : it
        );
        const allRejected = updatedItems.every((it) => it.status === 'rejected');
        return {
          ...batch,
          items: updatedItems,
          status: allRejected ? 'rejected' : 'partially_approved',
        };
      })
    );

    if (activeBatchModal && activeBatchModal.id === batchId) {
      setActiveBatchModal((prev) =>
        prev
          ? {
              ...prev,
              items: prev.items.map((it) =>
                it.id === itemId ? { ...it, status: 'rejected' } : it
              ),
            }
          : null
      );
    }
    showNotice(`Item #${itemId} rejected.`);
  };

  // Batches that have pending items awaiting review
  const pendingBatches = useMemo(() => {
    return batches
      .map((batch) => {
        const pendingItems = batch.items.filter((it) => it.status === 'pending');
        return {
          ...batch,
          pendingItems,
        };
      })
      .filter((batch) => batch.pendingItems.length > 0);
  }, [batches]);

  // Aggregate all approved items across all batches
  const allApprovedItems = useMemo(() => {
    const list: ApprovedItemRecord[] = [...approvedRecords];
    // Also include any items from batches marked approved that might not be in approvedRecords
    batches.forEach((batch) => {
      batch.items.forEach((it) => {
        if (it.status === 'approved' && !list.some((r) => r.batchId === batch.id && r.id === it.id)) {
          list.push({
            ...it,
            companyName: batch.companyName,
            badgeCode: batch.badgeCode,
            submitterName: batch.submitterName,
            submittedAt: batch.submittedAt,
            approvedAt: it.approvedAt || batch.submittedAt,
            approvedBy: it.approvedBy || 'GeM Master Standards Authority',
            batchId: batch.id,
          });
        }
      });
    });
    return list;
  }, [batches, approvedRecords]);

  // Filtered approved items
  const filteredApprovedItems = useMemo(() => {
    return allApprovedItems.filter((item) => {
      if (logsCategoryFilter !== 'all' && item.category !== logsCategoryFilter) {
        return false;
      }
      if (logsCompanyFilter !== 'all' && item.companyCode !== logsCompanyFilter) {
        return false;
      }
      if (logsSearch.trim()) {
        const q = logsSearch.toLowerCase();
        return (
          item.name.toLowerCase().includes(q) ||
          item.suggestedNID.toLowerCase().includes(q) ||
          item.companyName.toLowerCase().includes(q) ||
          item.category.toLowerCase().includes(q) ||
          item.specs.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [allApprovedItems, logsCategoryFilter, logsCompanyFilter, logsSearch]);

  // Group approved items by Company, then by Category (just like in pending approvals)
  const approvedGroupedByCompany = useMemo(() => {
    const companyMap = new Map<
      string,
      {
        companyName: string;
        companyCode: string;
        badgeCode: string;
        submitterName: string;
        categories: Set<string>;
        items: ApprovedItemRecord[];
        itemsByCategory: Record<string, ApprovedItemRecord[]>;
      }
    >();

    filteredApprovedItems.forEach((item) => {
      if (!companyMap.has(item.companyCode)) {
        companyMap.set(item.companyCode, {
          companyName: item.companyName,
          companyCode: item.companyCode,
          badgeCode: item.badgeCode,
          submitterName: item.submitterName,
          categories: new Set<string>(),
          items: [],
          itemsByCategory: {},
        });
      }
      const c = companyMap.get(item.companyCode)!;
      c.items.push(item);
      c.categories.add(item.category);
      if (!c.itemsByCategory[item.category]) {
        c.itemsByCategory[item.category] = [];
      }
      c.itemsByCategory[item.category].push(item);
    });

    return Array.from(companyMap.values());
  }, [filteredApprovedItems]);

  // Distinct categories available in logs
  const distinctApprovedCategories = useMemo(() => {
    const cats = new Set<string>();
    allApprovedItems.forEach((i) => cats.add(i.category));
    return Array.from(cats);
  }, [allApprovedItems]);

  // Distinct companies available in logs
  const distinctApprovedCompanies = useMemo(() => {
    const comps = new Map<string, string>();
    allApprovedItems.forEach((i) => comps.set(i.companyCode, i.companyName));
    return Array.from(comps.entries());
  }, [allApprovedItems]);

  // Export approved logs to JSON
  const handleExportApprovedLogs = () => {
    const dataStr =
      'data:text/json;charset=utf-8,' +
      encodeURIComponent(JSON.stringify(allApprovedItems, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute(
      'download',
      `gem_cpse_approved_fasteners_${new Date().toISOString().slice(0, 10)}.json`
    );
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  return (
    <div className="space-y-5">
      {/* Toast Notification */}
      {notice && (
        <div className="p-3.5 bg-slate-900 text-white text-xs font-medium rounded-xl flex items-center justify-between gap-3 shadow-xl border border-slate-800 animate-in fade-in duration-200">
          <div className="flex items-center gap-2 min-w-0">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span className="truncate">{notice.message}</span>
          </div>
          <div className="flex items-center gap-2.5 shrink-0">
            {notice.actionLabel && notice.onAction && (
              <button
                type="button"
                onClick={notice.onAction}
                className="px-2.5 py-1 bg-purple-600 hover:bg-purple-700 text-white rounded-md font-semibold text-xs transition-colors flex items-center gap-1 shadow-xs"
              >
                <span>{notice.actionLabel}</span>
                <ChevronRight className="w-3 h-3" />
              </button>
            )}
            <button
              type="button"
              onClick={() => setNotice(null)}
              className="text-slate-400 hover:text-white"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3 border-b border-slate-200">
        <div>
          <div className="flex items-center gap-2 text-xs text-slate-500 mb-0.5">
            <span className="font-semibold text-purple-700">Main Admin GeM CPSE Authority</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono text-slate-600">Central Public Sector Enterprises</span>
          </div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
            CPSE Batch & Item Approvals
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Evaluate incoming CPSE fastener batches. Approved items immediately move into categorized Approval Logs.
          </p>
        </div>

        {/* Section Tabs: Pending Approvals vs Approval Logs */}
        <div className="flex items-center gap-1.5 p-1 bg-slate-100 rounded-xl shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab('pending')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-2 ${
              activeTab === 'pending'
                ? 'bg-white text-slate-900 shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Clock className="w-3.5 h-3.5 text-amber-600" />
            <span>Pending Approvals</span>
            <span
              className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono ${
                activeTab === 'pending'
                  ? 'bg-amber-100 text-amber-800'
                  : 'bg-slate-200 text-slate-700'
              }`}
            >
              {pendingBatches.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('logs')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-2 ${
              activeTab === 'logs'
                ? 'bg-white text-slate-900 shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <FileText className="w-3.5 h-3.5 text-purple-600" />
            <span>Approval Logs</span>
            <span
              className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono ${
                activeTab === 'logs'
                  ? 'bg-purple-100 text-purple-800'
                  : 'bg-slate-200 text-slate-700'
              }`}
            >
              {allApprovedItems.length}
            </span>
          </button>
        </div>
      </div>

      {/* TAB 1: PENDING APPROVALS */}
      {activeTab === 'pending' && (
        <div className="space-y-4">
          {pendingBatches.length === 0 ? (
            <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-12 text-center space-y-3">
              <div className="w-12 h-12 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
                <Check className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  All CPSE Ingestion Batches Decided!
                </h3>
                <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
                  There are no pending items awaiting approval. All approved items are categorized in the Approval Logs.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('logs')}
                className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors inline-flex items-center gap-1.5 shadow-2xs"
              >
                <FileText className="w-3.5 h-3.5" />
                <span>View Approval Logs ({allApprovedItems.length} items)</span>
              </button>
            </div>
          ) : (
            pendingBatches.map((batch) => {
              const pendingItems = batch.items.filter((i) => i.status === 'pending');
              const approvedCount = batch.items.filter((i) => i.status === 'approved').length;
              const pendingCategories = Array.from(new Set(pendingItems.map((i) => i.category)));
              const isExpanded = expandedBatchIds.has(batch.id);

              return (
                <div
                  key={batch.id}
                  className="bg-white rounded-2xl border border-slate-200 hover:border-slate-300 shadow-xs transition-all overflow-hidden"
                >
                  <div
                    onClick={() => setActiveBatchModal(batch)}
                    className="p-5 cursor-pointer flex flex-col md:flex-row md:items-center justify-between gap-4"
                  >
                    {/* Left: CPSE Organization Details & Overview */}
                    <div className="space-y-2 flex-1 min-w-0">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-slate-900 text-white flex items-center justify-center shrink-0 shadow-xs">
                          <Building2 className="w-5 h-5 text-slate-200" />
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <h2 className="text-base font-bold text-slate-900 hover:text-blue-600 transition-colors">
                              {batch.companyName}
                            </h2>
                            <span className="font-mono text-xs text-purple-700 bg-purple-50 px-2 py-0.5 rounded border border-purple-200 font-semibold">
                              {batch.companyCode}
                            </span>
                            <span className="font-mono text-[11px] text-blue-700 bg-blue-50 px-1.5 py-0.5 rounded border border-blue-200">
                              {batch.badgeCode}
                            </span>
                          </div>
                          <p className="text-xs text-slate-500 mt-0.5">
                            Submitted by: {batch.submitterName} · {batch.submittedAt}
                          </p>
                        </div>
                      </div>

                      {/* Categories & Summary */}
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
                        <span className="font-semibold text-slate-700">Categories:</span>
                        {pendingCategories.map((cat) => (
                          <span
                            key={cat}
                            className="font-mono text-[11px] text-slate-700 bg-slate-100 px-2 py-0.5 rounded border border-slate-200"
                          >
                            {cat}
                          </span>
                        ))}
                        <span aria-hidden="true">·</span>
                        <span className="font-mono text-amber-700 font-semibold bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                          {pendingItems.length} items awaiting decision
                        </span>
                        {approvedCount > 0 && (
                          <span className="font-mono text-emerald-700 text-[11px]">
                            ({approvedCount} approved moved to logs)
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Right: Outer Card Action Buttons */}
                    <div
                      className="flex flex-wrap items-center gap-2 sm:gap-2.5 shrink-0 pt-2.5 md:pt-0 border-t md:border-t-0 border-slate-100 w-full md:w-auto justify-between md:justify-end"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        onClick={(e) => toggleExpandBatch(batch.id, e)}
                        className="px-3.5 py-2 text-xs font-semibold text-purple-700 bg-purple-50 hover:bg-purple-100 border border-purple-200 rounded-lg transition-colors flex items-center gap-1.5 shadow-2xs"
                      >
                        <span>{isExpanded ? 'Hide Items' : `View & Approve Items (${pendingItems.length})`}</span>
                        {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                      </button>

                      <button
                        type="button"
                        onClick={() => handleApproveAllInBatch(batch.id)}
                        className="px-3.5 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors flex items-center gap-1.5 shadow-2xs"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Approve All</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleRejectAllInBatch(batch.id)}
                        className="px-3.5 py-2 text-xs font-semibold text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 rounded-lg transition-colors flex items-center gap-1.5"
                      >
                        <XCircle className="w-4 h-4" />
                        <span>Not Approve</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setActiveBatchModal(batch)}
                        className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors flex items-center gap-1"
                        title="Open Dedicated Inspection Dialog"
                      >
                        <span>Modal View</span>
                        <ChevronRight className="w-3.5 h-3.5 text-slate-500" />
                      </button>
                    </div>
                  </div>

                  {/* INLINE EXPANDED VIEW: Grouped by Category with Individual Approve / Not Approve Actions! */}
                  {isExpanded && (
                    <div className="border-t border-slate-200 bg-slate-50/70 p-5 space-y-5 animate-in fade-in duration-200">
                      <div className="flex items-center justify-between text-xs text-slate-500 pb-1 border-b border-slate-200">
                        <span className="font-semibold text-slate-700">
                          Items in Queue by Category · Individual approval immediately creates/adds to category in Approval Logs:
                        </span>
                        <span className="font-mono text-[11px] text-purple-700 font-semibold">
                          {pendingItems.length} awaiting approval
                        </span>
                      </div>

                      {pendingCategories.map((cat) => {
                        const itemsInCat = pendingItems.filter((i) => i.category === cat);
                        if (itemsInCat.length === 0) return null;

                        return (
                          <div key={cat} className="space-y-3">
                            <div className="flex items-center gap-2">
                              <span className="w-2.5 h-2.5 rounded-full bg-purple-600" />
                              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-800">
                                Category: {cat}
                              </h4>
                              <span className="font-mono text-[11px] text-purple-700 bg-purple-50 px-2 py-0.5 rounded font-semibold border border-purple-200">
                                {itemsInCat.length} {itemsInCat.length === 1 ? 'item' : 'items'}
                              </span>
                            </div>

                            <div className="grid grid-cols-1 gap-2.5">
                              {itemsInCat.map((item) => (
                                <div
                                  key={item.id}
                                  className="p-4 bg-white rounded-xl border border-slate-200 hover:border-slate-300 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-4 transition-all"
                                >
                                  {/* Left: Thumbnail & Tech Details */}
                                  <div className="flex items-start gap-3.5 min-w-0 flex-1">
                                    <div className="w-14 h-14 rounded-xl border border-slate-200 overflow-hidden shrink-0 bg-slate-900 p-0.5">
                                      <FastenerVisual
                                        category={item.category}
                                        type="thumbnail"
                                        customImage={item.imageUrl}
                                      />
                                    </div>

                                    <div className="min-w-0 flex-1 space-y-1">
                                      <div className="flex flex-wrap items-center gap-2 text-xs">
                                        <NIDBadge nid={item.suggestedNID} variant="compact" />
                                        <span aria-hidden="true" className="text-slate-300">·</span>
                                        <span className="font-mono text-slate-500 text-[11px]">Item ID: {item.id}</span>
                                        <span aria-hidden="true" className="text-slate-300">·</span>
                                        <span className="font-semibold text-slate-700 text-[11px]">{item.category}</span>
                                        {item.gemCatalogCode && (
                                          <>
                                            <span aria-hidden="true" className="text-slate-300">·</span>
                                            <span className="font-mono text-slate-500 text-[11px]">GeM: {item.gemCatalogCode}</span>
                                          </>
                                        )}
                                      </div>

                                      <h5 className="text-sm font-bold text-slate-900 truncate">
                                        {item.name}
                                      </h5>

                                      <p className="text-xs text-slate-600 font-mono">
                                        {item.specs}
                                      </p>
                                    </div>
                                  </div>

                                  {/* Right: Similarity Score & Actions */}
                                  <div className="flex items-center gap-3 shrink-0 pt-2.5 md:pt-0 border-t md:border-t-0 border-slate-100 justify-between md:justify-end">
                                    <div className="text-right min-w-[75px]">
                                      <span className="text-[10px] uppercase font-bold text-slate-400 block">Similarity</span>
                                      <span className="text-sm font-bold font-mono text-blue-700 tabular-nums">
                                        {item.similarityScore.toFixed(1)}%
                                      </span>
                                    </div>

                                    <div className="flex items-center gap-1.5">
                                      <button
                                        type="button"
                                        onClick={(e) => handleApproveSingleItem(batch.id, item.id, e)}
                                        className="px-3.5 py-1.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors flex items-center gap-1.5 shadow-2xs"
                                        title="Approve item and send to Approval Logs category"
                                      >
                                        <Check className="w-3.5 h-3.5" />
                                        <span>Approve</span>
                                      </button>

                                      <button
                                        type="button"
                                        onClick={(e) => handleRejectSingleItem(batch.id, item.id, e)}
                                        className="px-3.5 py-1.5 text-xs font-semibold text-red-700 bg-white border border-red-200 hover:bg-red-50 rounded-lg transition-colors flex items-center gap-1"
                                      >
                                        <X className="w-3.5 h-3.5" />
                                        <span>Not Approve</span>
                                      </button>

                                      <button
                                        type="button"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          setInspectedQueueItem(item);
                                        }}
                                        className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg border border-slate-200 bg-white"
                                        title="View Technical Specifications"
                                      >
                                        <Eye className="w-4 h-4" />
                                      </button>
                                    </div>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {/* TAB 2: APPROVAL LOGS (Clean, organized by category & CPSE, NO reopen or possible changes) */}
      {activeTab === 'logs' && (
        <div className="space-y-4">
          {/* Controls: Search, Filters, and Export */}
          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-3">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              {/* Search */}
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={logsSearch}
                  onChange={(e) => setLogsSearch(e.target.value)}
                  placeholder="Search logs by NID, item name, CPSE, or specs..."
                  className="w-full pl-9 pr-3 py-2 text-xs border border-slate-200 rounded-lg bg-slate-50 focus:bg-white focus:outline-hidden focus:ring-1 focus:ring-purple-600"
                />
              </div>

              {/* Company Filter & Export */}
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-1.5 text-xs text-slate-600">
                  <Building2 className="w-3.5 h-3.5 text-slate-400" />
                  <select
                    value={logsCompanyFilter}
                    onChange={(e) => setLogsCompanyFilter(e.target.value)}
                    className="px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-hidden text-slate-700"
                  >
                    <option value="all">All CPSE Enterprises</option>
                    {distinctApprovedCompanies.map(([code, name]) => (
                      <option key={code} value={code}>
                        {name} ({code})
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  type="button"
                  onClick={handleExportApprovedLogs}
                  className="px-3.5 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors flex items-center gap-1.5 shadow-2xs"
                >
                  <Download className="w-3.5 h-3.5 text-slate-500" />
                  <span>Export GeM Log</span>
                </button>
              </div>
            </div>

            {/* Category Filter Pills (Just like in pending approvals categorization) */}
            <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-100">
              <span className="text-xs font-semibold text-slate-500 mr-1 flex items-center gap-1">
                <Tag className="w-3 h-3 text-slate-400" />
                <span>Categories:</span>
              </span>
              <button
                type="button"
                onClick={() => setLogsCategoryFilter('all')}
                className={`px-3 py-1 rounded-md text-xs font-medium transition-colors ${
                  logsCategoryFilter === 'all'
                    ? 'bg-purple-700 text-white font-semibold shadow-2xs'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                All Categories ({allApprovedItems.length})
              </button>
              {distinctApprovedCategories.map((cat) => {
                const count = allApprovedItems.filter((i) => i.category === cat).length;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setLogsCategoryFilter(cat)}
                    className={`px-3 py-1 rounded-md text-xs font-medium transition-colors ${
                      logsCategoryFilter === cat
                        ? 'bg-purple-700 text-white font-semibold shadow-2xs'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {cat} ({count})
                  </button>
                );
              })}
            </div>
          </div>

          {/* Grouped Approved Records: Organized into Category sections under each CPSE! */}
          {approvedGroupedByCompany.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-xs text-slate-500 space-y-2">
              <FileText className="w-8 h-8 text-slate-300 mx-auto" />
              <h3 className="text-sm font-semibold text-slate-800">
                {allApprovedItems.length === 0
                  ? 'No items have been approved yet.'
                  : 'No approved items match your filter criteria.'}
              </h3>
              <p className="text-slate-400 max-w-sm mx-auto">
                Approve single items or full batches from the Pending Approvals tab to populate this categorized log.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {approvedGroupedByCompany.map((companyGroup) => (
                <div
                  key={companyGroup.companyCode}
                  className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs divide-y divide-slate-100"
                >
                  {/* Company Header (Similar to Pending Approvals Card) */}
                  <div className="p-4 sm:p-5 bg-slate-50/80 flex flex-col md:flex-row md:items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-purple-900 text-white flex items-center justify-center shrink-0">
                        <Building2 className="w-5 h-5 text-purple-200" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="text-base font-bold text-slate-900">
                            {companyGroup.companyName}
                          </h3>
                          <span className="font-mono text-xs text-purple-700 bg-purple-50 px-2 py-0.5 rounded border border-purple-200 font-semibold">
                            {companyGroup.companyCode}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 mt-0.5">
                          Submitted by: {companyGroup.submitterName} · Authorized for GeM Master Catalog
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 self-start md:self-auto">
                      <span className="px-3 py-1 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold rounded-lg flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                        <span>{companyGroup.items.length} Approved Items</span>
                      </span>
                      <span className="text-xs text-slate-500 font-mono flex items-center gap-1">
                        <ShieldCheck className="w-3.5 h-3.5 text-purple-600" />
                        <span>GeM Master Verified</span>
                      </span>
                    </div>
                  </div>

                  {/* CATEGORIZED ITEMS: Each category has its own distinct section! */}
                  <div className="p-4 sm:p-5 space-y-5">
                    {Array.from(companyGroup.categories).map((catName) => {
                      const itemsInCat = companyGroup.itemsByCategory[catName] || [];
                      if (itemsInCat.length === 0) return null;

                      return (
                        <div key={catName} className="space-y-3">
                          {/* Category Header */}
                          <div className="flex items-center justify-between pb-1.5 border-b border-slate-100">
                            <div className="flex items-center gap-2">
                              <span className="w-2 h-2 rounded-full bg-purple-600" />
                              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-800">
                                Category: {catName}
                              </h4>
                              <span className="font-mono text-[11px] text-purple-700 bg-purple-50 px-2 py-0.2 rounded font-semibold border border-purple-200">
                                {itemsInCat.length} {itemsInCat.length === 1 ? 'item' : 'items'}
                              </span>
                            </div>
                            <span className="text-[11px] text-slate-400 font-mono">
                              National Item Database Formatted
                            </span>
                          </div>

                          {/* Items Grid / Rows under this Category */}
                          <div className="grid grid-cols-1 gap-3">
                            {itemsInCat.map((item) => (
                              <div
                                key={item.id}
                                className="p-4 bg-slate-50/50 hover:bg-slate-50 border border-slate-200 rounded-xl flex flex-col md:flex-row md:items-center justify-between gap-4 transition-colors"
                              >
                                {/* Left Item Visual & Details */}
                                <div className="flex items-start gap-3.5 min-w-0 flex-1">
                                  <div className="w-14 h-14 rounded-xl border border-slate-200 overflow-hidden shrink-0 bg-slate-900 p-0.5">
                                    <FastenerVisual
                                      category={item.category}
                                      type="thumbnail"
                                      customImage={item.imageUrl}
                                    />
                                  </div>

                                  <div className="min-w-0 flex-1 space-y-1">
                                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                                      <NIDBadge nid={item.suggestedNID} variant="compact" />
                                      <span aria-hidden="true">·</span>
                                      <span className="font-mono text-slate-600 bg-slate-100 px-1.5 py-0.5 rounded text-[11px]">
                                        Queue ID: {item.id}
                                      </span>
                                      <span aria-hidden="true">·</span>
                                      <span className="font-medium text-slate-700">{item.category}</span>
                                      {item.gemCatalogCode && (
                                        <>
                                          <span aria-hidden="true">·</span>
                                          <span className="font-mono text-[11px] text-slate-500">
                                            GeM: {item.gemCatalogCode}
                                          </span>
                                        </>
                                      )}
                                    </div>

                                    <h5 className="text-sm font-bold text-slate-900 truncate">
                                      {item.name}
                                    </h5>

                                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600 font-mono">
                                      <span>{item.specs}</span>
                                      <span aria-hidden="true">·</span>
                                      <span className="text-slate-500">{item.material}</span>
                                    </div>
                                  </div>
                                </div>

                                {/* Right: Verification Stamp & Inspection Button (NO REOPEN!) */}
                                <div className="flex items-center gap-3 shrink-0 pt-2 md:pt-0 border-t md:border-t-0 border-slate-200 justify-between md:justify-end">
                                  <div className="text-right">
                                    <div className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-md text-xs font-semibold">
                                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                                      <span>Approved</span>
                                    </div>
                                    <span className="text-[10px] text-slate-400 font-mono block mt-0.5">
                                      {item.approvedAt}
                                    </span>
                                  </div>

                                  <button
                                    type="button"
                                    onClick={() => setInspectedQueueItem(item)}
                                    className="p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-200 rounded-lg transition-colors border border-slate-200 bg-white"
                                    title="View Technical Specifications"
                                  >
                                    <Eye className="w-4 h-4" />
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* DEDICATED QUEUE BATCH MODAL (When inspecting pending company batches) */}
      {activeBatchModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-3 md:p-4 lg:p-5 2xl:p-6 bg-slate-950/75 backdrop-blur-xs overflow-hidden">
          <div className="w-[96vw] max-w-[1720px] h-[92vh] max-h-[95vh] bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col my-auto transition-all">
            {/* Modal Header */}
            <div className="px-4 py-3.5 sm:px-6 sm:py-4 border-b border-slate-200 bg-slate-50/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 text-xs text-slate-500 mb-0.5">
                  <span>CPSE Batch Inspection</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono text-purple-700 font-semibold">{activeBatchModal.companyCode}</span>
                </div>
                <h2 className="text-base sm:text-lg font-bold text-slate-900">
                  {activeBatchModal.companyName}
                </h2>
              </div>

              <div className="flex items-center gap-2 self-end sm:self-auto">
                <button
                  type="button"
                  onClick={() => handleApproveAllInBatch(activeBatchModal.id)}
                  className="px-3 py-1.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors"
                >
                  Approve All
                </button>
                <button
                  type="button"
                  onClick={() => handleRejectAllInBatch(activeBatchModal.id)}
                  className="px-3 py-1.5 text-xs font-semibold text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 rounded-lg transition-colors"
                >
                  Reject All
                </button>
                <button
                  type="button"
                  onClick={() => setActiveBatchModal(null)}
                  className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Queued Items List */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-3 custom-scrollbar">
              <div className="flex items-center justify-between text-xs text-slate-500 pb-1">
                <span>Items in queue for this enterprise:</span>
                <span className="font-mono text-[11px]">Individual approval immediately moves item to Approval Logs</span>
              </div>

              {activeBatchModal.items.map((queueItem) => {
                const isApproved = queueItem.status === 'approved';
                const isRejected = queueItem.status === 'rejected';
                const isPending = queueItem.status === 'pending';

                return (
                  <div
                    key={queueItem.id}
                    className="p-4 bg-white rounded-xl border border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:border-slate-300 transition-all"
                  >
                    <div className="flex items-start gap-3.5 min-w-0 flex-1">
                      <div className="w-14 h-14 rounded-xl border border-slate-200 overflow-hidden shrink-0 bg-slate-900 p-0.5">
                        <FastenerVisual
                          category={queueItem.category}
                          type="thumbnail"
                          customImage={queueItem.imageUrl}
                        />
                      </div>

                      <div className="min-w-0 flex-1 space-y-0.5">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mb-0.5">
                          <NIDBadge nid={queueItem.suggestedNID} variant="compact" />
                          <span aria-hidden="true">·</span>
                          <span className="font-mono text-slate-600 bg-slate-100 px-1.5 py-0.5 rounded text-[11px]">{queueItem.id}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-semibold text-slate-700">{queueItem.category}</span>
                        </div>

                        <h4 className="text-sm font-bold text-slate-900 truncate">
                          {queueItem.name}
                        </h4>

                        <p className="text-xs text-slate-600 font-mono">
                          {queueItem.specs}
                        </p>
                      </div>
                    </div>

                    {/* Middle: Click to More Details Button */}
                    <button
                      type="button"
                      onClick={() => setInspectedQueueItem(queueItem)}
                      className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors flex items-center gap-1.5 shrink-0"
                    >
                      <Eye className="w-3.5 h-3.5 text-slate-500" />
                      <span>More Details</span>
                    </button>

                    {/* Right: Similarity Score & Actions */}
                    <div className="flex items-center gap-4 shrink-0 pl-3 border-l border-slate-100">
                      <div className="text-right min-w-[80px]">
                        <span className="text-[10px] uppercase font-semibold text-slate-400 block">
                          Similarity
                        </span>
                        <span className="text-base font-bold font-mono text-blue-700 tabular-nums">
                          {queueItem.similarityScore.toFixed(1)}%
                        </span>
                      </div>

                      {/* Item Actions */}
                      <div className="flex items-center gap-1.5">
                        {isApproved && (
                          <span className="px-2.5 py-1 text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg flex items-center gap-1">
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                            <span>Approved (In Log)</span>
                          </span>
                        )}

                        {isRejected && (
                          <span className="px-2.5 py-1 text-xs font-semibold text-red-800 bg-red-50 border border-red-200 rounded-lg flex items-center gap-1">
                            <X className="w-3.5 h-3.5 text-red-600" />
                            <span>Declined</span>
                          </span>
                        )}

                        {isPending && (
                          <>
                            <button
                              type="button"
                              onClick={(e) => handleApproveSingleItem(activeBatchModal.id, queueItem.id, e)}
                              className="px-3 py-1.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors flex items-center gap-1 shadow-2xs"
                            >
                              <Check className="w-3.5 h-3.5" />
                              <span>Approve</span>
                            </button>
                            <button
                              type="button"
                              onClick={(e) => handleRejectSingleItem(activeBatchModal.id, queueItem.id, e)}
                              className="px-3 py-1.5 text-xs font-semibold text-red-700 bg-white border border-red-200 hover:bg-red-50 rounded-lg transition-colors flex items-center gap-1"
                            >
                              <X className="w-3.5 h-3.5" />
                              <span>Not Approve</span>
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Modal Footer */}
            <div className="px-6 py-3 border-t border-slate-200 bg-slate-50 flex items-center justify-end">
              <button
                type="button"
                onClick={() => setActiveBatchModal(null)}
                className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
              >
                Close Queue View
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Item Technical Inspection Sub-Modal (More Details) */}
      {inspectedQueueItem && (
        <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-xs">
          <div className="w-full max-w-lg bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
              <div>
                <NIDBadge nid={inspectedQueueItem.suggestedNID} variant="compact" />
                <h3 className="text-sm font-bold text-slate-900 mt-1">
                  {inspectedQueueItem.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setInspectedQueueItem(null)}
                className="p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div className="h-44 bg-slate-950 rounded-xl overflow-hidden border border-slate-800">
                <FastenerVisual
                  category={inspectedQueueItem.category}
                  type="thumbnail"
                  customImage={inspectedQueueItem.imageUrl}
                />
              </div>

              <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Category:</span>
                  <span className="font-semibold text-slate-900">{inspectedQueueItem.category}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Specifications:</span>
                  <span className="font-mono font-medium text-slate-900">{inspectedQueueItem.specs}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Metallurgy Material:</span>
                  <span className="font-medium text-slate-900">{inspectedQueueItem.material}</span>
                </div>
                {inspectedQueueItem.hsnCode && (
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">HSN Classification:</span>
                    <span className="font-mono text-slate-800">{inspectedQueueItem.hsnCode}</span>
                  </div>
                )}
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Similarity vs GeM Master:</span>
                  <span className="font-mono font-bold text-blue-700">{inspectedQueueItem.similarityScore.toFixed(1)}%</span>
                </div>
              </div>
            </div>

            <div className="px-6 py-3 border-t border-slate-200 bg-slate-50 flex justify-end">
              <button
                type="button"
                onClick={() => setInspectedQueueItem(null)}
                className="px-4 py-1.5 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
