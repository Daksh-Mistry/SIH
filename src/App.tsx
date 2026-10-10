import React, { useState, useEffect } from 'react';
import { UserRole, FastenerItem, UnreviewedItem, IngestionPrefill } from './types';
import { INITIAL_FASTENERS, UNREVIEWED_ITEMS, COMPANY_APPROVAL_BATCHES, NID_CREATION_REQUESTS } from './data/mockData';
import { TopBar } from './components/TopBar';
import { Sidebar } from './components/Sidebar';
import { RoleSelectorModal } from './components/RoleSelectorModal';
import { ItemDrawer } from './components/ItemDrawer';
import { CompanyPersonCatalog } from './components/companyPerson/CompanyPersonCatalog';
import { CompanyAdminCatalog } from './components/companyAdmin/CompanyAdminCatalog';
import { AdminCatalog } from './components/admin/AdminCatalog';
import { AddItemsView } from './components/companyAdmin/AddItemsView';
import { ReviewItemView } from './components/companyAdmin/ReviewItemView';
import { ItemApprovalView } from './components/admin/ItemApprovalView';
import { CreateNewNIDView } from './components/admin/CreateNewNIDView';
import { Info } from 'lucide-react';

export default function App() {
  // Role & navigation state
  const [currentRole, setCurrentRole] = useState<UserRole>('company_person');
  const [isRoleModalOpen, setIsRoleModalOpen] = useState<boolean>(true);
  const [activeTab, setActiveTab] = useState<string>('catalog');
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState<boolean>(() => {
    try {
      if (window.innerWidth < 1024) return true;
      return localStorage.getItem('nid_sidebar_collapsed') === 'true';
    } catch {
      return false;
    }
  });

  // Responsive screen auto-adaptation: auto-collapses on smaller screens (<1024px) for full breathing room
  useEffect(() => {
    const handleAutoResponsive = () => {
      if (window.innerWidth < 1024) {
        setIsSidebarCollapsed(true);
      }
    };
    handleAutoResponsive();
    window.addEventListener('resize', handleAutoResponsive);
    return () => window.removeEventListener('resize', handleAutoResponsive);
  }, []);

  const handleToggleSidebar = () => {
    setIsSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('nid_sidebar_collapsed', String(next));
      } catch {}
      return next;
    });
  };

  // Review items queue state
  const [unreviewedItems, setUnreviewedItems] = useState<UnreviewedItem[]>(UNREVIEWED_ITEMS);
  const pendingReviewCount = unreviewedItems.filter((i) => i.status === 'pending').length;
  const pendingApprovalCount = COMPANY_APPROVAL_BATCHES.filter((b) => b.status === 'pending').length;
  const nidRequestsCount = NID_CREATION_REQUESTS.filter((r) => r.status === 'pending').length;

  // Master items repository state
  const [items, setItems] = useState<FastenerItem[]>(INITIAL_FASTENERS);

  // Ingestion → NID creation handoff (company_admin exports, admin consumes
  // via the banner in Create New NID; no automatic role switching).
  const [pendingIngestionPrefill, setPendingIngestionPrefill] = useState<IngestionPrefill | null>(null);  const [selectedDrawerItem, setSelectedDrawerItem] = useState<FastenerItem | null>(null);
  const [drawerMode, setDrawerMode] = useState<'view' | 'edit'>('view');
  const [drawerInitialTab, setDrawerInitialTab] = useState<'specs' | 'inventory' | 'fellow' | 'suppliers'>('specs');
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  // Global notification toast
  const [systemToast, setSystemToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setSystemToast(msg);
    setTimeout(() => setSystemToast(null), 3500);
  };

  const handleSelectRole = (role: UserRole) => {
    setCurrentRole(role);
    setIsRoleModalOpen(false);
    setActiveTab('catalog');
    showToast(
      `Switched to ${
        role === 'company_person'
          ? 'Company Person'
          : role === 'company_admin'
          ? 'Company Admin'
          : 'Main Admin'
      }`
    );
  };

  // Open Drawer in either View or Direct-Edit mode
  const handleOpenDrawer = (
    item: FastenerItem,
    mode: 'view' | 'edit' = 'view',
    initialTab: 'specs' | 'inventory' | 'fellow' | 'suppliers' = 'specs'
  ) => {
    setSelectedDrawerItem(item);
    setDrawerMode(mode);
    setDrawerInitialTab(initialTab);
    setIsDrawerOpen(true);
  };

  // Save item directly in ItemDrawer (no separate modal window)
  const handleSaveItemDirectly = (updatedItem: FastenerItem) => {
    setItems((prev) =>
      prev.map((it) => (it.id === updatedItem.id ? updatedItem : it))
    );
    if (selectedDrawerItem?.id === updatedItem.id) {
      setSelectedDrawerItem(updatedItem);
    }
    showToast(`Master attributes updated for [${updatedItem.id}].`);
  };

  // Save company inventory only (company admin guard: specs/variants untouched)
  const handleSaveCompanyInventory = (updatedItem: FastenerItem) => {
    setItems((prev) =>
      prev.map((it) =>
        it.id === updatedItem.id
          ? { ...it, companyInventory: { ...updatedItem.companyInventory } }
          : it
      )
    );
    if (selectedDrawerItem?.id === updatedItem.id) {
      setSelectedDrawerItem((prev) =>
        prev ? { ...prev, companyInventory: { ...updatedItem.companyInventory } } : prev
      );
    }
    showToast(`Company inventory updated for [${updatedItem.id}].`);
  };

  // Delete item directly from ItemDrawer or from AdminCatalog
  const handleDeleteItem = (itemToDelete: FastenerItem) => {
    setItems((prev) => prev.filter((it) => it.id !== itemToDelete.id));
    if (selectedDrawerItem?.id === itemToDelete.id) {
      setIsDrawerOpen(false);
      setSelectedDrawerItem(null);
    }
    showToast(`Deleted ${itemToDelete.id} from master catalog.`);
  };

  const handleAddNewNIDItem = (newItem: FastenerItem) => {
    setItems((prev) => [newItem, ...prev]);
    showToast(`Registered NID [${newItem.id}].`);
  };

  return (
    <div className="h-screen w-screen max-w-full overflow-hidden flex flex-col bg-slate-50 antialiased text-slate-900 font-sans">
      {/* 1. TOP BAR (Fixed Header) */}
      <TopBar
        currentRole={currentRole}
        onRoleChange={handleSelectRole}
        onNavigateTab={setActiveTab}
      />

      {/* 2 & 3. WORKSPACE MERGER: SIDEBAR & MAIN */}
      <div className="flex-1 flex min-w-0 w-full overflow-hidden relative">
        {/* SIDEBAR: Only Resizable Component (5% to 30% max, normally 20%, collapse < 10%) */}
        <Sidebar
          currentRole={currentRole}
          activeTab={activeTab}
          onSelectTab={setActiveTab}
          isCollapsed={isSidebarCollapsed}
          onToggleCollapse={handleToggleSidebar}
          onSetCollapsed={setIsSidebarCollapsed}
          onOpenRoleModal={() => setIsRoleModalOpen(true)}
          pendingReviewCount={pendingReviewCount}
          pendingApprovalCount={pendingApprovalCount}
          nidRequestsCount={nidRequestsCount}
        />

        {/* MAIN VIEWPORT: Adjusts dynamically to fill remaining space */}
        <main className="flex-1 min-w-0 overflow-y-auto overflow-x-hidden p-2.5 sm:p-4 md:p-5 lg:p-6 xl:p-8 2xl:p-10 transition-all custom-scrollbar">
          <div className="w-full min-w-0 transition-all">
            {/* =========================================================================
                1. COMPANY PERSON VIEWS (Merged Catalog & Search)
               ========================================================================= */}
            {currentRole === 'company_person' && (activeTab === 'catalog' || activeTab === 'search') && (
              <CompanyPersonCatalog
                items={items}
                onSelectItem={(item) => handleOpenDrawer(item, 'view')}
              />
            )}

            {/* =========================================================================
                2. COMPANY ADMIN VIEWS (Merged Catalog & Search)
               ========================================================================= */}
            {currentRole === 'company_admin' && (activeTab === 'catalog' || activeTab === 'search') && (
              <CompanyAdminCatalog
                items={items}
                onSelectItem={(item) => handleOpenDrawer(item, 'view')}
                onNavigateReview={() => setActiveTab('review_item')}
                pendingReviewCount={pendingReviewCount}
              />
            )}

            {currentRole === 'company_admin' && activeTab === 'add_items' && (
              <AddItemsView onExportPrefill={setPendingIngestionPrefill} />
            )}

            {currentRole === 'company_admin' && activeTab === 'review_item' && (
              <ReviewItemView
                items={unreviewedItems}
                onUpdateItems={setUnreviewedItems}
                onOpenItemDrawer={(item) => handleOpenDrawer(item, 'view')}
              />
            )}

            {/* =========================================================================
                3. MAIN ADMIN VIEWS (Merged Catalog & Search with direct in-drawer editing)
               ========================================================================= */}
            {currentRole === 'admin' && (activeTab === 'catalog' || activeTab === 'search') && (
              <AdminCatalog
                items={items}
                onOpenDrawer={handleOpenDrawer}
                onDeleteItem={handleDeleteItem}
              />
            )}

            {currentRole === 'admin' && activeTab === 'item_approval' && (
              <ItemApprovalView />
            )}

            {currentRole === 'admin' && activeTab === 'create_nid' && (
              <CreateNewNIDView
                onAddNewNIDToCatalog={handleAddNewNIDItem}
                ingestionPrefill={pendingIngestionPrefill}
                onConsumeIngestionPrefill={() => setPendingIngestionPrefill(null)}
              />
            )}
          </div>
        </main>
      </div>

      {/* Centered Expansive Product Detail Modal with Integrated In-Drawer Editing */}
      <ItemDrawer
        item={selectedDrawerItem}
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        currentRole={currentRole}
        initialMode={drawerMode}
        initialTab={drawerInitialTab}
        onSaveItem={currentRole === 'admin' ? handleSaveItemDirectly : undefined}
        onSaveCompanyInventory={currentRole === 'company_admin' ? handleSaveCompanyInventory : undefined}
        onDeleteItem={currentRole === 'admin' ? handleDeleteItem : undefined}
      />

      {/* Initial 3-Options Persona Selector Modal (on start) */}
      <RoleSelectorModal
        isOpen={isRoleModalOpen}
        onSelectRole={handleSelectRole}
      />

      {/* System Toast Notification */}
      {systemToast && (
        <div className="fixed bottom-6 right-6 z-50 px-4 py-2.5 bg-slate-900 text-white text-xs font-medium rounded-lg shadow-xl flex items-center gap-2 animate-in fade-in">
          <Info className="w-4 h-4 text-blue-400" />
          <span>{systemToast}</span>
        </div>
      )}
    </div>
  );
}
