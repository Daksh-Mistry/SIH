import React, { useState, useEffect, useRef } from 'react';
import { UserRole } from '../types';
import {
  Menu,
  Search,
  PlusSquare,
  CheckCircle2,
  FileCheck2,
  FileKey,
  PanelLeftClose,
  Layers,
} from 'lucide-react';

export interface SidebarProps {
  currentRole: UserRole;
  activeTab: string;
  onSelectTab: (tab: string) => void;
  onOpenAISearch?: () => void;
  pendingReviewCount?: number;
  pendingApprovalCount?: number;
  nidRequestsCount?: number;
  isCollapsed: boolean;
  onToggleCollapse: () => void;
  onSetCollapsed?: (collapsed: boolean) => void;
  onOpenRoleModal?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentRole,
  activeTab,
  onSelectTab,
  pendingReviewCount = 4,
  pendingApprovalCount = 3,
  nidRequestsCount = 3,
  isCollapsed,
  onToggleCollapse,
  onSetCollapsed,
  onOpenRoleModal,
}) => {
  // Percentage-based sizing: normally 20%, max 30%, collapses below 10%, min 5%
  const [sidebarPercent, setSidebarPercent] = useState<number>(() => {
    try {
      const saved = localStorage.getItem('nid_sidebar_percent');
      if (saved) {
        const parsed = parseFloat(saved);
        if (!isNaN(parsed) && parsed >= 10 && parsed <= 30) return parsed;
      }
    } catch {}
    return 20; // Normally keep size at 20%
  });

  const [isResizing, setIsResizing] = useState(false);
  const isResizingRef = useRef(false);

  // Synchronize resize listeners at window level with unmount cleanup
  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!isResizingRef.current) return;
      const windowWidth = window.innerWidth || document.documentElement.clientWidth || 1200;
      const currentPercent = (e.clientX / windowWidth) * 100;

      if (isCollapsed) {
        // Dragging rightwards from collapsed rail: expand once past 10%
        if (currentPercent >= 10) {
          const clamped = Math.min(30, Math.max(10, currentPercent));
          if (onSetCollapsed) onSetCollapsed(false);
          else onToggleCollapse();
          setSidebarPercent(clamped);
          try {
            localStorage.setItem('nid_sidebar_percent', clamped.toFixed(1));
          } catch {}
        }
      } else {
        // When it gets lower than 10%, snap to collapse state (5%)
        if (currentPercent < 10) {
          if (onSetCollapsed) onSetCollapsed(true);
          else onToggleCollapse();
        } else {
          // Normal expanded range: up to 30% max
          const clamped = Math.min(30, Math.max(10, currentPercent));
          setSidebarPercent(clamped);
          try {
            localStorage.setItem('nid_sidebar_percent', clamped.toFixed(1));
          } catch {}
        }
      }
    };

    const handleMouseUp = () => {
      if (!isResizingRef.current) return;
      isResizingRef.current = false;
      setIsResizing(false);
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    };
  }, [isCollapsed, onSetCollapsed, onToggleCollapse]);

  const handleStartResize = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    isResizingRef.current = true;
    setIsResizing(true);
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';
  };

  // Double-click resets to standard 20%
  const handleResetToNormal = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setSidebarPercent(20);
    try {
      localStorage.setItem('nid_sidebar_percent', '20');
    } catch {}
    if (isCollapsed) {
      if (onSetCollapsed) onSetCollapsed(false);
      else onToggleCollapse();
    }
  };

  const handleKeyDownDivider = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      if (!isCollapsed) {
        const next = sidebarPercent - 1;
        if (next < 10) {
          if (onSetCollapsed) onSetCollapsed(true);
          else onToggleCollapse();
        } else {
          setSidebarPercent(next);
          try {
            localStorage.setItem('nid_sidebar_percent', next.toFixed(1));
          } catch {}
        }
      }
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      if (isCollapsed) {
        if (onSetCollapsed) onSetCollapsed(false);
        else onToggleCollapse();
        setSidebarPercent(10);
      } else {
        const next = Math.min(30, sidebarPercent + 1);
        setSidebarPercent(next);
        try {
          localStorage.setItem('nid_sidebar_percent', next.toFixed(1));
        } catch {}
      }
    } else if (e.key === 'Home') {
      e.preventDefault();
      setSidebarPercent(20);
      try {
        localStorage.setItem('nid_sidebar_percent', '20');
      } catch {}
      if (isCollapsed) {
        if (onSetCollapsed) onSetCollapsed(false);
        else onToggleCollapse();
      }
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onToggleCollapse();
    }
  };

  // Navigation definitions based on role
  const isMainAdmin = currentRole === 'admin';
  const isCompanyAdmin = currentRole === 'company_admin';
  const isCompactWidth = sidebarPercent < 18;

  const navItems = [
    {
      id: 'catalog',
      label: 'Catalog & Search',
      fullTitle: 'Fastener Catalog & Search',
      subtitle: 'Browse standards & AI spec matching',
      icon: Layers,
      badge: 0,
    },
    ...(isCompanyAdmin
      ? [
          {
            id: 'add_items',
            label: 'Add Items',
            fullTitle: 'Add Items (Map Dataset)',
            subtitle: 'Upload & map CPSE catalog feeds',
            icon: PlusSquare,
            badge: 0,
          },
          {
            id: 'review_item',
            label: 'Review',
            fullTitle: 'Review Items',
            subtitle: 'Candidate deduplication & matching',
            icon: CheckCircle2,
            badge: pendingReviewCount,
            badgeColor: 'bg-amber-600 text-white',
          },
        ]
      : []),
    ...(isMainAdmin
      ? [
          {
            id: 'item_approval',
            label: 'Approval',
            fullTitle: 'Item Approval',
            subtitle: 'Verify & approve CPSE batch submissions',
            icon: FileCheck2,
            badge: pendingApprovalCount,
            badgeColor: 'bg-purple-600 text-white',
          },
          {
            id: 'create_nid',
            label: 'New NID',
            fullTitle: 'Create New NID',
            subtitle: 'Assign National Item Database codes',
            icon: FileKey,
            badge: nidRequestsCount,
            badgeColor: 'bg-purple-800 text-white',
          },
        ]
      : []),
  ];

  const currentPixelWidth =
    typeof window !== 'undefined'
      ? Math.round(
          (isCollapsed ? 0.05 : sidebarPercent / 100) * (window.innerWidth || 1200)
        )
      : 260;

  return (
    <>
      {/* Invisible Full-Screen Drag Capture Overlay */}
      {isResizing && (
        <div
          className="fixed inset-0 z-50 cursor-col-resize select-none pointer-events-auto bg-transparent"
          aria-hidden="true"
        />
      )}

      {/* Mobile Backdrop Drawer (Small Screens) */}
      {!isCollapsed && (
        <div
          className="fixed inset-0 bg-slate-900/40 z-30 lg:hidden backdrop-blur-2xs transition-opacity"
          onClick={onToggleCollapse}
          aria-hidden="true"
        />
      )}

      {/* SIDEBAR: Percentage-Based Resizing (5% collapsed, 10%–30% expanded, normally 20%) */}
      <aside
        style={{
          width: isCollapsed ? 'clamp(64px, 5%, 80px)' : `${sidebarPercent}%`,
          maxWidth: '30%',
          minWidth: isCollapsed ? '64px' : '10%',
        }}
        className={`fixed lg:static inset-y-0 left-0 z-40 bg-white border-r border-slate-200 flex flex-col shrink-0 select-none shadow-xl lg:shadow-none ${
          isResizing ? 'transition-none' : 'transition-[width] duration-150 ease-out'
        }`}
        aria-label="Sidebar navigation"
      >
        {/* Inner positioning context for the resize strip (aside itself is
            static on desktop, so it can't anchor absolutely-positioned children) */}
        <div className="relative h-full flex flex-col min-h-0 flex-1">
        {/* Modern Hairline Divider (Linear / VS Code Style) */}
        <div
          role="separator"
          tabIndex={0}
          aria-orientation="vertical"
          aria-valuenow={isCollapsed ? 5 : Math.round(sidebarPercent)}
          aria-valuemin={10}
          aria-valuemax={30}
          aria-valuetext={
            isCollapsed
              ? 'Collapsed rail (5% of website space)'
              : `${sidebarPercent.toFixed(0)}% of website space (${currentPixelWidth}px)`
          }
          aria-label="Drag to resize sidebar width (10% to 30%, normally 20%, collapses below 10%)"
          onMouseDown={handleStartResize}
          onDoubleClick={handleResetToNormal}
          onKeyDown={handleKeyDownDivider}
          className="hidden lg:flex absolute top-0 -right-1.5 bottom-0 w-3 cursor-col-resize z-40 items-center justify-center group select-none outline-none focus:ring-1 focus:ring-blue-500"
          title={`Drag to resize sidebar (${isCollapsed ? 'collapsed (5%)' : `${sidebarPercent.toFixed(0)}%`} · max: 30%, collapses < 10%) · Double-click to reset (20%)`}
        >
          {/* Hairline Indicator Bar */}
          <div
            className={`absolute inset-y-0 left-1 transition-all ${
              isResizing
                ? 'w-1 bg-blue-600 shadow-[0_0_8px_rgba(37,99,235,0.6)]'
                : 'w-[2px] bg-transparent group-hover:bg-blue-400 group-hover:w-[3px]'
            }`}
          />

          {/* Floating Live Percentage & Pixel Tooltip */}
          {isResizing && !isCollapsed && (
            <div className="absolute top-4 left-1/2 -translate-x-1/2 px-2.5 py-1 bg-slate-900 text-white text-[10px] font-mono font-semibold rounded-md shadow-xl pointer-events-none whitespace-nowrap z-50 animate-in fade-in flex items-center gap-1.5">
              <span>{sidebarPercent.toFixed(0)}%</span>
              <span className="text-slate-400 font-normal">({currentPixelWidth}px)</span>
            </div>
          )}
        </div>

        {/* Section 1: Streamlined Header Bar */}
        <div
          className={`h-14 border-b border-slate-100 flex items-center shrink-0 ${
            isCollapsed ? 'justify-center px-1' : 'justify-between px-3.5'
          }`}
        >
          {isCollapsed ? (
            <button
              type="button"
              onClick={onToggleCollapse}
              className="w-10 h-10 rounded-lg flex items-center justify-center text-slate-700 hover:text-slate-900 hover:bg-slate-100 transition-colors focus:outline-hidden"
              title="Expand sidebar (normally 20%)"
              aria-label="Expand sidebar"
            >
              <Menu className="w-5 h-5" />
            </button>
          ) : (
            <>
              {/* Workspace Title Aligned Left */}
              <div className="flex flex-col min-w-0 pr-2">
                <span className="text-xs font-bold text-slate-900 tracking-tight truncate">
                  {isMainAdmin
                    ? 'Main Admin Directorate'
                    : isCompanyAdmin
                    ? 'CPSE Workspace'
                    : 'Company Workspace'}
                </span>
                {!isCompactWidth && (
                  <span className="text-[10px] text-slate-400 font-medium truncate">
                    {isMainAdmin
                      ? 'Main Admin Master Console'
                      : isCompanyAdmin
                      ? 'BHEL Materials Division'
                      : 'Parts & Catalog Terminal'}
                  </span>
                )}
              </div>

              {/* Single Dedicated Collapse Control Aligned Right */}
              <button
                type="button"
                onClick={onToggleCollapse}
                className="p-1.5 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors shrink-0"
                title="Collapse sidebar to mini rail (5%)"
                aria-label="Collapse sidebar"
              >
                <PanelLeftClose className="w-4 h-4" />
              </button>
            </>
          )}
        </div>

        {/* Section 2: Unified Navigation Options */}
        <div
          className={`flex-1 overflow-y-auto py-3 flex flex-col custom-scrollbar ${
            isCollapsed ? 'items-center px-1.5 gap-1.5' : 'px-2.5 gap-1'
          }`}
        >
          {!isCollapsed && !isCompactWidth && (
            <div className="px-2 pb-1.5 flex items-center justify-between">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider truncate">
                {isMainAdmin
                  ? 'Main Admin Management'
                  : isCompanyAdmin
                  ? 'Enterprise Navigation'
                  : 'Fastener Navigation'}
              </span>
              <span className="text-[10px] text-slate-400 font-mono">
                {navItems.length}
              </span>
            </div>
          )}

          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;

            if (isCollapsed) {
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  className={`w-full py-2.5 px-1 rounded-xl flex flex-col items-center justify-center gap-1 transition-colors group relative ${
                    isActive
                      ? isMainAdmin
                        ? 'bg-purple-50 text-purple-950 font-semibold ring-1 ring-purple-200'
                        : 'bg-slate-100 text-slate-900 font-semibold shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                  }`}
                  title={`${item.fullTitle}${item.badge > 0 ? ` (${item.badge} pending)` : ''}`}
                >
                  <div className="relative">
                    <Icon
                      className={`w-5 h-5 transition-colors ${
                        isActive
                          ? isMainAdmin
                            ? 'text-purple-700'
                            : 'text-slate-900'
                          : isMainAdmin
                          ? 'text-purple-600/80 group-hover:text-purple-900'
                          : 'text-slate-500 group-hover:text-slate-800'
                      }`}
                    />
                    {item.badge > 0 && (
                      <span
                        className={`absolute -top-1.5 -right-2 ${
                          item.badgeColor || 'bg-slate-800 text-white'
                        } text-[9px] font-bold rounded-full min-w-3.5 h-3.5 px-1 flex items-center justify-center ring-2 ring-white shadow-2xs`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </div>
                  <span className="text-[10px] leading-tight text-center font-medium truncate max-w-full">
                    {item.label}
                  </span>
                </button>
              );
            }

            // Expanded view row
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`w-full flex items-center justify-between px-2.5 py-2 text-xs rounded-lg transition-all group ${
                  isActive
                    ? isMainAdmin
                      ? 'bg-purple-50 text-purple-950 font-semibold border-l-3 border-purple-700'
                      : 'bg-slate-100 text-slate-900 font-semibold border-l-3 border-slate-900'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50 border-l-3 border-transparent'
                }`}
                title={item.fullTitle}
              >
                <div className="flex items-center gap-2.5 min-w-0 flex-1">
                  <div
                    className={`w-7 h-7 rounded-md flex items-center justify-center shrink-0 transition-colors ${
                      isActive
                        ? isMainAdmin
                          ? 'bg-purple-100 text-purple-700'
                          : 'bg-white text-slate-900 shadow-2xs'
                        : isMainAdmin
                        ? 'bg-purple-50 text-purple-600 group-hover:bg-purple-100'
                        : 'bg-slate-100 text-slate-500 group-hover:bg-slate-200/70 group-hover:text-slate-800'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                  </div>
                  <div className="flex flex-col text-left min-w-0 flex-1">
                    <span className="truncate leading-tight font-medium">
                      {isCompactWidth ? item.label : item.fullTitle}
                    </span>
                    {!isCompactWidth && (
                      <span className="text-[10.5px] text-slate-400 font-normal truncate mt-0.5">
                        {item.subtitle}
                      </span>
                    )}
                  </div>
                </div>

                {item.badge > 0 && (
                  <span
                    className={`ml-1.5 px-1.5 py-0.5 text-[10px] font-bold rounded-full shadow-2xs shrink-0 ${
                      item.badgeColor || 'bg-slate-800 text-white'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
        </div>
      </aside>
    </>
  );
};
