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

export type MainSpecKey = 'thread' | 'material' | 'finish' | 'gradeOrClass' | 'standard';

export type MainSpecs = Record<MainSpecKey, string>;

export interface CustomCard {
  id: string;
  label: string;
  value: string;
}

// Shared base specs. Per-standard differences live in variant overrides;
// effective specs = merge(base, active overrides).
export interface SpecBase {
  mainSpecs: MainSpecs;
  detailedSpecs: Record<string, string>;
  customCards: CustomCard[];
}

export interface VariantOverrides {
  mainSpecs?: Partial<MainSpecs>;
  // value=null means "removed for this standard"
  detailedSpecs?: Record<string, string | null>;
  // keyed by card id; null removes; {label,value} patches or adds new cards
  customCards?: Record<string, { label?: string; value?: string } | null>;
}

export interface StandardVariant {
  id: string; // e.g. 'std-is-1367'
  name: string; // e.g. 'IS 1367' — dropdown option
  overrides: VariantOverrides;
}

export interface ResolvedVariant {
  id: string;
  name: string;
  mainSpecs: MainSpecs;
  detailedSpecs: Record<string, string>;
  customCards: CustomCard[];
  // which keys currently differ from base (i.e. standard-specific)
  overriddenMainKeys: MainSpecKey[];
  overriddenDetailKeys: string[];
  overriddenCardIds: string[];
}

export interface FastenerItem {
  id: string; // e.g. NID-40-14-01-89001 (Segment-Family-Class-Item)
  name: string;
  // Built-in families + admin-defined custom categories (see Create New NID).
  category: 'Bolts' | 'Nuts' | 'Screws' | 'Washers' | 'Pins' | (string & {});
  companyCode?: string;
  shortDescription: string;
  detailedDescription: string;
  // legacy canonical copies (kept in sync with effective first variant
  // so catalogs, search and review flows keep working unchanged)
  mainSpecs: MainSpecs;
  detailedSpecs: Record<string, string>;
  customCards?: CustomCard[];
  specBase?: SpecBase;
  standardVariants?: StandardVariant[];
  images: {
    thumbnail: string;
    cadBlueprint: string;
    isometric: string;
    crossSection: string;
  };
  companyInventory: {
    facilityName?: string;
    binLocation?: string;
    inStock?: number;
    reserved?: number;
    reorderPoint?: number;
    minOrderQty?: number;
    unitCost?: number;
    lastRestocked?: string;
    /** Company-admin-defined extra rows. Free text, per-item, no cap. */
    customFields?: Array<{ id: string; label: string; value: string; displayAs?: 'card' | 'row' }>;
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

/** One ingestion-mapped column handed to NID creation as prefill. */
export interface IngestionPrefillAttr {
  colId: string;
  /** Renamed label from the ingestion form. */
  label: string;
  /** First sample value of the source column (editable default). */
  sampleValue: string;
}

/** Export payload from the company-admin ingestion form to NID creation. */
export interface IngestionPrefill {
  datasetSource: string;
  exportedAt: string;
  companyCode: IngestionPrefillAttr | null;
  information: IngestionPrefillAttr[];
  technical: IngestionPrefillAttr[];
  inventory: IngestionPrefillAttr[];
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
  /** Raw ingestion-form export backing this record (unified detail views). */
  ingestionRaw?: IngestionPrefill | null;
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
  /** Raw ingestion-form export backing this item (unified detail views). */
  ingestionRaw?: IngestionPrefill | null;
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
  /** Extra detail rows (Item Card "Technical Standard Attributes" table). */
  detailedSpecs?: Record<string, string>;
  /** Extra label/value cards (Item Card core custom cards). */
  customCards?: { label: string; value: string }[];
  /** All applicable standards; first is the base. Defaults to [proposedSpecs.standard]. */
  standards?: string[];
  /** Requestor's engineering summary; AI-fills the creation form's summary field. */
  detailedDescription?: string;
  reasonForNewNID: string;
  urgency: 'Standard' | 'Urgent' | 'Critical';
  submittedDate: string;
  status: 'pending' | 'approved' | 'rejected';
  assignedNID?: string;
  /** Raw ingestion-form export backing this request (unified detail views). */
  ingestionRaw?: IngestionPrefill | null;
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

// Helpers for multi-standard variants (base + per-standard overrides).
// Effective specs for a standard = merge(specBase, variant.overrides).
export const slugifyStandard = (name: string): string =>
  `std-${name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')}`;

const MAIN_SPEC_KEYS: MainSpecKey[] = ['thread', 'material', 'finish', 'gradeOrClass', 'standard'];

export const resolveVariant = (item: FastenerItem, variantId?: string | null): ResolvedVariant => {
  const variants = item.standardVariants && item.standardVariants.length > 0 ? item.standardVariants : [];
  const variant = variants.find((v) => v.id === variantId) ?? variants[0];
  const base: SpecBase = item.specBase ?? {
    mainSpecs: { ...item.mainSpecs },
    detailedSpecs: { ...item.detailedSpecs },
    customCards: [...(item.customCards ?? [])],
  };
  if (!variant) {
    return {
      id: 'std-legacy',
      name: item.mainSpecs.standard,
      mainSpecs: { ...item.mainSpecs },
      detailedSpecs: { ...item.detailedSpecs },
      customCards: [...(item.customCards ?? [])],
      overriddenMainKeys: [],
      overriddenDetailKeys: [],
      overriddenCardIds: [],
    };
  }
  const mainSpecs: MainSpecs = { ...base.mainSpecs, ...(variant.overrides.mainSpecs ?? {}) };
  mainSpecs.standard = variant.name;
  const detailedSpecs: Record<string, string> = { ...base.detailedSpecs };
  const overriddenDetailKeys: string[] = [];
  for (const [k, v] of Object.entries(variant.overrides.detailedSpecs ?? {})) {
    if (v === null) {
      delete detailedSpecs[k];
    } else {
      detailedSpecs[k] = v;
    }
    overriddenDetailKeys.push(k);
  }
  detailedSpecs['Regulatory Standard'] = variant.name;
  const cardOverrides = variant.overrides.customCards ?? {};
  const customCards: CustomCard[] = [];
  const overriddenCardIds: string[] = [];
  for (const card of base.customCards) {
    const patch = cardOverrides[card.id];
    if (patch === null) {
      overriddenCardIds.push(card.id);
      continue;
    }
    if (patch && (patch.label !== undefined || patch.value !== undefined)) {
      customCards.push({
        ...card,
        label: patch.label ?? card.label,
        value: patch.value ?? card.value,
      });
      overriddenCardIds.push(card.id);
    } else {
      customCards.push({ ...card });
    }
  }
  for (const [id, patch] of Object.entries(cardOverrides)) {
    if (patch === null) continue;
    if (!base.customCards.some((c) => c.id === id) && patch.label !== undefined && patch.value !== undefined) {
      customCards.push({ id, label: patch.label, value: patch.value });
      overriddenCardIds.push(id);
    }
  }
  const overriddenMainKeys = (Object.keys(variant.overrides.mainSpecs ?? {}) as MainSpecKey[]).filter(
    (k) => k !== 'standard'
  );
  return { id: variant.id, name: variant.name, mainSpecs, detailedSpecs, customCards, overriddenMainKeys, overriddenDetailKeys, overriddenCardIds };
};

export const getEffectiveVariants = (item: FastenerItem): ResolvedVariant[] => {
  if (!item.standardVariants || item.standardVariants.length === 0) return [resolveVariant(item)];
  return item.standardVariants.map((v) => resolveVariant(item, v.id));
};

// Back-compat: callers that just need display values per standard.
export const getItemVariants = getEffectiveVariants;

export const getDisplayStandard = (item: FastenerItem): string =>
  item.standardVariants && item.standardVariants.length > 0
    ? item.standardVariants[0].name
    : item.mainSpecs.standard;

export const itemMatchesStandard = (item: FastenerItem, q: string): boolean => {
  const query = q.toLowerCase();
  if (item.mainSpecs.standard.toLowerCase().includes(query)) return true;
  return getEffectiveVariants(item).some(
    (v) =>
      v.name.toLowerCase().includes(query) ||
      v.mainSpecs.standard.toLowerCase().includes(query) ||
      Object.entries(v.detailedSpecs).some(
        ([k, val]) => k.toLowerCase().includes(query) || val.toLowerCase().includes(query)
      ) ||
      v.customCards.some(
        (c) => c.label.toLowerCase().includes(query) || c.value.toLowerCase().includes(query)
      )
  );
};

// Keep legacy canonical copies in sync with the effective first variant.
export const syncLegacy = (item: FastenerItem): FastenerItem => {
  const first = resolveVariant(item, item.standardVariants?.[0]?.id);
  return {
    ...item,
    mainSpecs: { ...first.mainSpecs },
    detailedSpecs: { ...first.detailedSpecs },
    customCards: first.customCards.map((c) => ({ ...c })),
  };
};

// Migrate legacy items (single mainSpecs/detailedSpecs or old full-copy
// variants) into base + overrides. Shared base = values identical across
// all variants; per-variant diffs become overrides.
export const ensureSpecModel = (item: FastenerItem): FastenerItem => {
  const looksNew =
    (item as { specBase?: unknown }).specBase !== undefined &&
    Array.isArray(item.standardVariants) &&
    item.standardVariants.length > 0 &&
    (item.standardVariants[0] as unknown as Record<string, unknown>).overrides !== undefined;
  if (looksNew) return syncLegacy(item);
  // Collect legacy full snapshots per standard name.
  const snapshots: { name: string; mainSpecs: MainSpecs; detailedSpecs: Record<string, string> }[] = [];
  const oldVariants = (item.standardVariants ?? []) as unknown as Record<string, unknown>[];
  if (oldVariants.length > 0 && oldVariants[0].mainSpecs !== undefined) {
    for (const v of oldVariants as unknown as {
      name: string;
      mainSpecs: MainSpecs;
      detailedSpecs: Record<string, string>;
    }[]) {
      snapshots.push({ name: v.name, mainSpecs: { ...v.mainSpecs }, detailedSpecs: { ...v.detailedSpecs } });
    }
  } else {
    snapshots.push({
      name: item.mainSpecs.standard,
      mainSpecs: { ...item.mainSpecs },
      detailedSpecs: { ...item.detailedSpecs },
    });
  }
  const first = snapshots[0];
  const base: SpecBase = {
    mainSpecs: { ...first.mainSpecs, standard: first.name },
    detailedSpecs: { ...first.detailedSpecs },
    customCards: [...(item.customCards ?? [])],
  };
  delete (base.detailedSpecs as Record<string, string>)['Regulatory Standard'];
  const variants: StandardVariant[] = snapshots.map((snap, idx) => {
    const overrides: VariantOverrides = {};
    const mainDiff: Partial<MainSpecs> = {};
    for (const k of MAIN_SPEC_KEYS) {
      if (k === 'standard') continue;
      if (snap.mainSpecs[k] !== base.mainSpecs[k]) mainDiff[k] = snap.mainSpecs[k];
    }
    if (Object.keys(mainDiff).length > 0) overrides.mainSpecs = mainDiff;
    const detailDiff: Record<string, string | null> = {};
    for (const [k, v] of Object.entries(snap.detailedSpecs)) {
      if (k === 'Regulatory Standard') continue;
      if (!(k in base.detailedSpecs)) detailDiff[k] = v;
      else if (base.detailedSpecs[k] !== v) detailDiff[k] = v;
    }
    for (const k of Object.keys(base.detailedSpecs)) {
      if (k === 'Regulatory Standard') continue;
      if (!(k in snap.detailedSpecs)) detailDiff[k] = null;
    }
    if (Object.keys(detailDiff).length > 0) overrides.detailedSpecs = detailDiff;
    return {
      id: `${slugifyStandard(snap.name)}-${item.id.toLowerCase()}`,
      name: snap.name,
      overrides: idx === 0 && Object.keys(overrides).length === 0 ? {} : overrides,
    };
  });
  return syncLegacy({ ...item, specBase: base, standardVariants: variants });
};

let cardSeq = 0;
export const newCardId = (): string => `custom-${Date.now().toString(36)}-${(cardSeq++).toString(36)}`;
