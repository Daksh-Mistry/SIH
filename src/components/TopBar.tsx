import React from 'react';
import { UserRole } from '../types';
import { Building2, ShieldCheck, UserCheck, ChevronDown } from 'lucide-react';

interface TopBarProps {
  currentRole: UserRole;
  onRoleChange: (role: UserRole) => void;
  onNavigateTab?: (tab: string) => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  currentRole,
  onRoleChange,
  onNavigateTab,
}) => {
  const [roleMenuOpen, setRoleMenuOpen] = React.useState(false);

  const roleLabel = {
    company_person: 'Company Person',
    company_admin: 'Company Admin',
    admin: 'Main Admin',
  }[currentRole];

  const roleIcon = {
    company_person: <UserCheck className="w-3.5 h-3.5 text-slate-700" />,
    company_admin: <Building2 className="w-3.5 h-3.5 text-blue-700" />,
    admin: <ShieldCheck className="w-3.5 h-3.5 text-purple-700" />,
  }[currentRole];

  return (
    <header className="sticky top-0 z-30 flex items-center justify-between h-14 px-3 sm:px-6 bg-white border-b border-slate-200">
      {/* National Item Database Heading */}
      <div className="flex items-center min-w-0 pr-2">
        <a
          href="#dashboard"
          onClick={(e) => {
            e.preventDefault();
            onNavigateTab?.('catalog');
          }}
          className="text-sm sm:text-base font-bold tracking-tight text-slate-900 hover:text-slate-700 transition-colors truncate"
        >
          National Item Database
        </a>
      </div>

      {/* User Toggle Dropdown */}
      <div className="flex items-center shrink-0">
        <div className="relative">
          <button
            type="button"
            onClick={() => setRoleMenuOpen(!roleMenuOpen)}
            className="inline-flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-1.5 text-xs font-medium text-slate-900 bg-white border border-slate-300 rounded-md hover:bg-slate-50 transition-colors shadow-2xs"
            aria-expanded={roleMenuOpen}
          >
            {roleIcon}
            <span className="whitespace-nowrap font-medium">{roleLabel}</span>
            <ChevronDown className="w-3 h-3 text-slate-500" />
          </button>

          {roleMenuOpen && (
            <>
              <div
                className="fixed inset-0 z-40"
                onClick={() => setRoleMenuOpen(false)}
              />
              <div className="absolute right-0 mt-1 w-52 bg-white border border-slate-200 rounded-lg shadow-lg py-1 z-50">
                <div className="px-3 py-1.5 border-b border-slate-100 text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                  Switch Active Role
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onRoleChange('company_person');
                    setRoleMenuOpen(false);
                  }}
                  className={`w-full text-left px-3 py-2 text-xs flex items-center justify-between hover:bg-slate-50 ${
                    currentRole === 'company_person' ? 'bg-slate-50 font-semibold text-blue-700' : 'text-slate-700'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <UserCheck className="w-3.5 h-3.5" />
                    <span>Company Person</span>
                  </div>
                  {currentRole === 'company_person' && <span className="text-[11px] text-blue-600">Active</span>}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onRoleChange('company_admin');
                    setRoleMenuOpen(false);
                  }}
                  className={`w-full text-left px-3 py-2 text-xs flex items-center justify-between hover:bg-slate-50 ${
                    currentRole === 'company_admin' ? 'bg-slate-50 font-semibold text-blue-700' : 'text-slate-700'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <Building2 className="w-3.5 h-3.5" />
                    <span>Company Admin</span>
                  </div>
                  {currentRole === 'company_admin' && <span className="text-[11px] text-blue-600">Active</span>}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onRoleChange('admin');
                    setRoleMenuOpen(false);
                  }}
                  className={`w-full text-left px-3 py-2 text-xs flex items-center justify-between hover:bg-slate-50 ${
                    currentRole === 'admin' ? 'bg-slate-50 font-semibold text-purple-700' : 'text-slate-700'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>Main Admin</span>
                  </div>
                  {currentRole === 'admin' && <span className="text-[11px] text-purple-600">Active</span>}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  );
};
