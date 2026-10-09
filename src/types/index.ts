export type UserRole = 'company_person' | 'company_admin' | 'admin';

export interface ItemSpecification {
  thread?: string;
  material?: string;
  finish?: string;
  driveType?: string;
  standard?: string;
  tensileStrength?: string;
  headStyle?: string;
  pitch?: string;
  length?: string;
  hardness?: string;
  proofLoad?: string;
  flangeDiameter?: string;
  coatingThickness?: string;
  temperatureRange?: string;
  saltSprayHours?: string;
  threadFitClass?: string;
}

export interface InventoryLocation {
  id: string;
  facilityName: string;
  city: string;
  stockQty: number;
  transitDays: number;
  isPrimary?: boolean;
}

export interface SupplierOption {
  id: string;
  name: string;
  location: string;
  moq: number;
  unitPrice: number;
  currency: string;
  leadTimeDays: number;
  certifications: string[];
  reliabilityScore: number;
  catalogRef: string;
}

export interface FastenerItem {
  id: string; // e.g. NID-40-14-01-89001 (Segment-Family-Class-Item)
  name: string;
  category: 'Bolts' | 'Nuts' | 'Screws' | 'Washers' | 'Pins';
  companyCode?: string;
  shortDescription: string;
  detailedDescription: string;
  mainSpecs: {
    thread: string;
    material: string;
    finish: string;
    gradeOrClass: string;
    standard: string;
  };
  detailedSpecs: Record<string, string>;
  images: {
    thumbnail: string;
    cadBlueprint: string;
    isometric: string;
    crossSection: string;
  };
  companyInventory: {
    facilityName: string;
    binLocation: string;
    inStock: number;
    reserved: number;
    reorderPoint: number;
    minOrderQty: number;
    unitCost: number;
    lastRestocked: string;
  };
  fellowInventory: InventoryLocation[];
  suppliers: SupplierOption[];
  similarityScore?: number; // for review/matching
}

export interface DatasetColumn {
  id: string;
  name: string;
  displayName: string;
  dataType: 'string' | 'number' | 'enum' | 'boolean';
  sampleValues: (string | number)[];
  erpDetails: {
    sourceSystem: string;
    erpFieldKey: string;
    extractionPipeline: string;
    dataClass: string;
  };
}

export interface CandidateItemCard {
  id: string;
  nid: string;
  name: string;
  category: string;
  specsSummary: string;
  similarityScore: number; // e.g. 98.4
  matchReasons: string[];
  inStockCount: number;
  standard: string;
}

export interface UnreviewedItem {
  id: string;
  supplierPartNumber: string;
  rawTitle: string;
  companyCode: string;
  rawSpecs: string;
  ingestedDate: string;
  status: 'pending' | 'confirmed' | 'marked_non_existent';
  matchedNID?: string;
  candidates: CandidateItemCard[];
}

export interface QueuedApprovalItem {
  id: string;
  name: string;
  category: string;
  specs: string;
  material: string;
  similarityScore: number;
  status: 'pending' | 'approved' | 'rejected';
  companyCode: string;
  suggestedNID: string;
  gemCatalogCode?: string;
  hsnCode?: string;
  imageUrl?: string;
  approvedAt?: string;
  approvedBy?: string;
}

export interface CompanyApprovalBatch {
  id: string;
  companyName: string;
  companyCode: string;
  badgeCode: string;
  submitterName: string;
  submitterEmail: string;
  submittedAt: string;
  totalItems: number;
  status: 'pending' | 'approved' | 'rejected' | 'partially_approved';
  categories: string[];
  summaryNote: string;
  items: QueuedApprovalItem[];
}

export interface NIDCreationRequest {
  id: string;
  requestId: string;
  requestingCompany: string;
  companyCode: string;
  requestorName: string;
  itemName: string;
  category: string;
  proposedSpecs: {
    thread: string;
    material: string;
    standard: string;
    finish: string;
    tensile: string;
  };
  reasonForNewNID: string;
  urgency: 'Standard' | 'Urgent' | 'Critical';
  submittedDate: string;
  status: 'pending' | 'approved' | 'rejected';
  assignedNID?: string;
}

export interface LogEntry {
  id: string;
  type: 'approval' | 'rejection' | 'review_confirmed' | 'review_non_existent' | 'schema_export' | 'stock_reserved' | 'transfer_request' | 'nid_created';
  title: string;
  targetNID: string;
  companyName: string;
  companyCode: string;
  actorRole: UserRole;
  actorName: string;
  timestamp: string;
  details: string;
  metadata?: Record<string, any>;
}
