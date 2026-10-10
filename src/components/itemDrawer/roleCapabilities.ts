import { UserRole } from '../../types';

export type DrawerTab = 'specs' | 'inventory' | 'fellow' | 'suppliers';

export interface RoleCapabilities {
  tabs: DrawerTab[];
  defaultTab: DrawerTab;
  // header
  headerBadge: 'master' | 'company';
  canEditIdentity: boolean; // item name + engineering summary
  canDelete: boolean;
  // specs
  canEditSpecs: boolean; // base/override fields, custom cards
  canManageStandards: boolean; // add/remove/rename standards
  showThreadCard: boolean;
  // inventory
  canEditInventory: boolean;
  canReserve: boolean;
  canRequestTransfer: boolean;
  // suppliers
  canManageSuppliers: boolean;
  supplierEmptyHint: string;
}

export const CAPABILITIES: Record<UserRole, RoleCapabilities> = {
  admin: {
    tabs: ['specs', 'fellow', 'suppliers'],
    defaultTab: 'specs',
    headerBadge: 'master',
    canEditIdentity: true,
    canDelete: true,
    canEditSpecs: true,
    canManageStandards: true,
    showThreadCard: false,
    canEditInventory: false,
    canReserve: false,
    canRequestTransfer: false,
    canManageSuppliers: true,
    supplierEmptyHint: 'No verified suppliers linked to this NID. Use "Add Supplier" above to add one.',
  },
  company_admin: {
    tabs: ['specs', 'inventory', 'fellow', 'suppliers'],
    defaultTab: 'specs',
    headerBadge: 'company',
    canEditIdentity: false,
    canDelete: false,
    canEditSpecs: false,
    canManageStandards: false,
    showThreadCard: true,
    canEditInventory: true,
    canReserve: true,
    canRequestTransfer: true,
    canManageSuppliers: false,
    supplierEmptyHint: 'No verified suppliers linked to this NID.',
  },
  company_person: {
    tabs: ['specs', 'inventory', 'fellow', 'suppliers'],
    defaultTab: 'specs',
    headerBadge: 'company',
    canEditIdentity: false,
    canDelete: false,
    canEditSpecs: false,
    canManageStandards: false,
    showThreadCard: true,
    canEditInventory: false,
    canReserve: true,
    canRequestTransfer: true,
    canManageSuppliers: false,
    supplierEmptyHint: 'No verified suppliers linked to this NID.',
  },
};
