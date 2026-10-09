import React, { useState } from 'react';
import { LogEntry, UserRole } from '../types';
import {
  FileText,
  CheckCircle2,
  XCircle,
  Clock,
  Search,
  Filter,
  Building,
  Hash,
  Download,
  Shield,
  Layers,
  ArrowRight,
} from 'lucide-react';
import { NIDBadge } from './NIDBadge';

interface LogsViewProps {
  logs: LogEntry[];
  currentRole: UserRole;
}

export const LogsView: React.FC<LogsViewProps> = ({ logs, currentRole }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<string>('all');

  // Filter logs relevant to the role and search
  const filteredLogs = logs.filter((log) => {
    // Role scoping: if company person or company admin, filter by CPSE code CPSE-BHEL-01 (unless master admin)
    if (currentRole !== 'admin' && log.companyCode !== 'CPSE-BHEL-01') {
      return false;
    }

    if (typeFilter !== 'all') {
      if (typeFilter === 'approval' && log.type !== 'approval') return false;
      if (typeFilter === 'rejection' && log.type !== 'rejection') return false;
      if (typeFilter === 'review' && log.type !== 'review_confirmed' && log.type !== 'review_non_existent') return false;
      if (typeFilter === 'inventory' && log.type !== 'stock_reserved' && log.type !== 'transfer_request') return false;
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        log.title.toLowerCase().includes(q) ||
        log.targetNID.toLowerCase().includes(q) ||
        log.companyName.toLowerCase().includes(q) ||
        log.companyCode.toLowerCase().includes(q) ||
        log.actorName.toLowerCase().includes(q) ||
        log.details.toLowerCase().includes(q)
      );
    }

    return true;
  });

  const getLogBadge = (type: LogEntry['type']) => {
    switch (type) {
      case 'approval':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Approved</span>
          </span>
        );
      case 'rejection':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-xs font-semibold bg-red-50 text-red-700 border border-red-200">
            <XCircle className="w-3.5 h-3.5" />
            <span>Rejected</span>
          </span>
        );
      case 'review_confirmed':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Match Confirmed</span>
          </span>
        );
      case 'review_non_existent':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-xs font-semibold bg-purple-50 text-purple-700 border border-purple-200">
            <Layers className="w-3.5 h-3.5" />
            <span>Non-Existent</span>
          </span>
        );
      case 'stock_reserved':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200">
            <Clock className="w-3.5 h-3.5" />
            <span>Stock Reserved</span>
          </span>
        );
      case 'transfer_request':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200">
            <ArrowRight className="w-3.5 h-3.5" />
            <span>Inter-Plant Transfer</span>
          </span>
        );
      case 'nid_created':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-xs font-semibold bg-purple-50 text-purple-700 border border-purple-200">
            <Hash className="w-3.5 h-3.5" />
            <span>NID Created</span>
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-xs font-semibold bg-slate-100 text-slate-700">
            <FileText className="w-3.5 h-3.5" />
            <span>Activity</span>
          </span>
        );
    }
  };

  const handleExportLogs = () => {
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(filteredLogs, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', `nid_audit_logs_${new Date().toISOString().slice(0, 10)}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <div className="flex items-center gap-2 text-xs text-slate-500 mb-1">
            <span className="font-semibold text-blue-700">Audit & Lifecycle Logs</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono text-purple-700">{currentRole === 'admin' ? 'Main Admin Authority Audit' : 'Tenant Organization Logs'}</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            {currentRole === 'admin' ? 'Main Admin Master Approval & Audit Logs' : 'Company Activity & Ingestion Logs'}
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Timestamped record of all approved items, rejected submissions, catalog matches, and inventory reservations.
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportLogs}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors shadow-2xs self-start sm:self-auto"
        >
          <Download className="w-4 h-4 text-slate-500" />
          <span>Export Audit Log</span>
        </button>
      </div>

      {/* Filter and Search Controls */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 text-xs">
        {/* Search */}
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search logs by NID, item name, company, or actor..."
            className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded-lg bg-white focus:outline-hidden focus:ring-1 focus:ring-slate-900"
          />
        </div>

        {/* Type Filter */}
        <div className="flex items-center gap-1.5 p-1 bg-slate-100 rounded-lg overflow-x-auto max-w-full no-scrollbar">
          <button
            type="button"
            onClick={() => setTypeFilter('all')}
            className={`px-3 py-1.5 rounded-md font-medium transition-colors ${
              typeFilter === 'all' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            All Logs ({logs.length})
          </button>
          <button
            type="button"
            onClick={() => setTypeFilter('approval')}
            className={`px-3 py-1.5 rounded-md font-medium transition-colors ${
              typeFilter === 'approval' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Approved
          </button>
          <button
            type="button"
            onClick={() => setTypeFilter('rejection')}
            className={`px-3 py-1.5 rounded-md font-medium transition-colors ${
              typeFilter === 'rejection' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Rejected
          </button>
          <button
            type="button"
            onClick={() => setTypeFilter('review')}
            className={`px-3 py-1.5 rounded-md font-medium transition-colors ${
              typeFilter === 'review' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Deduplication
          </button>
          <button
            type="button"
            onClick={() => setTypeFilter('inventory')}
            className={`px-3 py-1.5 rounded-md font-medium transition-colors ${
              typeFilter === 'inventory' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Inventory
          </button>
        </div>
      </div>

      {/* Logs Table / List */}
      {filteredLogs.length === 0 ? (
        <div className="p-12 text-center rounded-xl border border-dashed border-slate-300 bg-white">
          <FileText className="w-8 h-8 text-slate-400 mx-auto mb-2" />
          <h3 className="text-sm font-semibold text-slate-900">No log entries found</h3>
          <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
            Actions such as approvals, rejections, or item match confirmations will automatically append to this log.
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden divide-y divide-slate-100 shadow-xs">
          {filteredLogs.map((log) => (
            <div
              key={log.id}
              className="p-4 hover:bg-slate-50/80 transition-colors flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs"
            >
              {/* Left Column: Badge, Title & Details */}
              <div className="space-y-1 flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  {getLogBadge(log.type)}
                  <NIDBadge nid={log.targetNID} variant="compact" />
                  <span aria-hidden="true" className="text-slate-300">·</span>
                  <span className="font-mono text-purple-700 bg-purple-50 px-2 py-0.5 rounded border border-purple-200">
                    {log.companyCode}
                  </span>
                  <span aria-hidden="true" className="text-slate-300">·</span>
                  <span className="text-slate-500">{log.companyName}</span>
                </div>

                <h4 className="text-sm font-bold text-slate-900 pt-0.5">
                  {log.title}
                </h4>

                <p className="text-xs text-slate-600 font-mono">
                  {log.details}
                </p>
              </div>

              {/* Right Column: Actor & Timestamp */}
              <div className="text-right shrink-0 pl-3 md:border-l border-slate-100 min-w-[160px] space-y-0.5">
                <div className="flex items-center md:justify-end gap-1.5 text-slate-700 font-medium">
                  <Shield className="w-3.5 h-3.5 text-slate-400" />
                  <span>{log.actorName}</span>
                </div>
                <div className="text-[11px] text-slate-400 font-mono flex items-center md:justify-end gap-1">
                  <Clock className="w-3 h-3 text-slate-400" />
                  <span>{log.timestamp}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
