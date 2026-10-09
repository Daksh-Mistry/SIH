import React from 'react';
import { FastenerItem, UserRole } from '../types';
import { AdminItemDrawer } from './admin/AdminItemDrawer';
import { CompanyAdminItemDrawer } from './companyAdmin/CompanyAdminItemDrawer';
import { CompanyPersonItemDrawer } from './companyPerson/CompanyPersonItemDrawer';

export interface ItemDrawerProps {
  item: FastenerItem | null;
  isOpen: boolean;
  onClose: () => void;
  currentRole: UserRole;
  initialMode?: 'view' | 'edit';
  initialTab?: 'specs' | 'inventory' | 'fellow' | 'suppliers';
  onSaveItem?: (updatedItem: FastenerItem) => void;
  onDeleteItem?: (item: FastenerItem) => void;
}

/**
 * ItemDrawer delegates to dedicated role-specific drawer components:
 * - AdminItemDrawer (in src/components/admin/)
 * - CompanyAdminItemDrawer (in src/components/companyAdmin/)
 * - CompanyPersonItemDrawer (in src/components/companyPerson/)
 *
 * This cleanly separates role-specific UI & business logic so edits for
 * one role (e.g. Admin changes or removing parameters) never affect the others.
 */
export const ItemDrawer: React.FC<ItemDrawerProps> = (props) => {
  const { currentRole } = props;

  if (currentRole === 'admin') {
    return (
      <AdminItemDrawer
        item={props.item}
        isOpen={props.isOpen}
        onClose={props.onClose}
        initialMode={props.initialMode}
        initialTab={props.initialTab}
        onSaveItem={props.onSaveItem}
        onDeleteItem={props.onDeleteItem}
      />
    );
  }

  if (currentRole === 'company_admin') {
    return (
      <CompanyAdminItemDrawer
        item={props.item}
        isOpen={props.isOpen}
        onClose={props.onClose}
        initialTab={props.initialTab}
      />
    );
  }

  return (
    <CompanyPersonItemDrawer
      item={props.item}
      isOpen={props.isOpen}
      onClose={props.onClose}
      initialTab={props.initialTab}
    />
  );
};
