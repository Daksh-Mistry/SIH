import React from 'react';
import { UserRole } from '../types';
import { User, Building, Shield, ArrowRight, Info } from 'lucide-react';

interface RoleSelectorModalProps {
  isOpen: boolean;
  onSelectRole: (role: UserRole) => void;
}

export const RoleSelectorModal: React.FC<RoleSelectorModalProps> = ({
  isOpen,
  onSelectRole,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/75 backdrop-blur-xs">
      <div className="w-full max-w-xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden">
        {/* Header */}
        <div className="px-4 py-4 sm:px-6 sm:py-5 border-b border-slate-100 bg-slate-50/50">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-blue-600 mb-0.5">
            National Item Database
          </p>
          <h2 className="text-lg sm:text-xl font-bold tracking-tight text-slate-900">
            Select Role to Start
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Choose your workspace role. You can switch anytime from the top right menu.
          </p>
        </div>

        {/* 3 Role Options (Clean & Shortened) */}
        <div className="p-4 sm:p-6 space-y-2.5">
          {/* Prototype disclaimer for evaluators */}
          <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 flex items-start gap-2.5">
            <Info className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <p className="text-[11.5px] text-amber-900 leading-relaxed">
              <span className="font-bold">Prototype preview — prepared for evaluation. </span>
              This demo runs on static sample data with client-side logic only. Accounts,
              login and profiles are simulated by the role switcher below, and no backend
              or database is connected yet.
            </p>
          </div>
          {/* Option 1: Company Person */}
          <button
            type="button"
            onClick={() => onSelectRole('company_person')}
            className="group w-full text-left p-4 rounded-xl border border-slate-200 hover:border-blue-500 hover:bg-blue-50/30 transition-all flex items-center justify-between gap-3"
          >
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-slate-100 group-hover:bg-blue-100 flex items-center justify-center shrink-0 text-slate-700 group-hover:text-blue-700 transition-colors">
                <User className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900 group-hover:text-blue-700 transition-colors">
                  Company Person
                </h3>
                <p className="text-xs text-slate-500">
                  Search catalog, AI semantic lookup, inventory & suppliers.
                </p>
              </div>
            </div>
            <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-blue-600 group-hover:translate-x-0.5 transition-all shrink-0" />
          </button>

          {/* Option 2: Company Admin */}
          <button
            type="button"
            onClick={() => onSelectRole('company_admin')}
            className="group w-full text-left p-4 rounded-xl border border-slate-200 hover:border-blue-500 hover:bg-blue-50/30 transition-all flex items-center justify-between gap-3"
          >
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-blue-50 group-hover:bg-blue-100 flex items-center justify-center shrink-0 text-blue-700 transition-colors">
                <Building className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900 group-hover:text-blue-700 transition-colors">
                  Company Admin
                </h3>
                <p className="text-xs text-slate-500">
                  Search, Add Items (column mapper & inspect), and Review Items.
                </p>
              </div>
            </div>
            <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-blue-600 group-hover:translate-x-0.5 transition-all shrink-0" />
          </button>

          {/* Option 3: Main Admin */}
          <button
            type="button"
            onClick={() => onSelectRole('admin')}
            className="group w-full text-left p-4 rounded-xl border border-slate-200 hover:border-purple-500 hover:bg-purple-50/30 transition-all flex items-center justify-between gap-3"
          >
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-purple-50 group-hover:bg-purple-100 flex items-center justify-center shrink-0 text-purple-700 transition-colors">
                <Shield className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900 group-hover:text-purple-700 transition-colors">
                  Main Admin
                </h3>
                <p className="text-xs text-slate-500">
                  Master authority console, Item Approvals, Create New NID, and direct in-drawer catalog editing.
                </p>
              </div>
            </div>
            <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-purple-600 group-hover:translate-x-0.5 transition-all shrink-0" />
          </button>
        </div>
      </div>
    </div>
  );
};
