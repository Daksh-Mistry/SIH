import React, { useState, useEffect } from 'react';
import { UnreviewedItem, CandidateItemCard, FastenerItem } from '../../types';
import { INITIAL_FASTENERS } from '../../data/mockData';
import { ItemDrawer } from '../ItemDrawer';
import {
  X,
  CheckCircle,
  Check,
  ChevronDown,
  ChevronUp,
  Eye,
  Lock,
  ShieldCheck,
  FilePlus2,
  ExternalLink,
  Layers,
} from 'lucide-react';
import { FastenerVisual } from '../FastenerVisual';
import { NIDBadge } from '../NIDBadge';

interface ReviewItemModalProps {
  item: UnreviewedItem | null;
  isOpen: boolean;
  onClose: () => void;
  onConfirmItem: (unrevId: string, matchedNID: string) => void;
  onMarkNonExistent: (unrevId: string) => void;
  isReadOnly?: boolean;
  onOpenItemDrawer?: (item: FastenerItem) => void;
}

export const ReviewItemModal: React.FC<ReviewItemModalProps> = ({
  item,
  isOpen,
  onClose,
  onConfirmItem,
  onMarkNonExistent,
  isReadOnly = false,
  onOpenItemDrawer,
}) => {
  const effectiveReadOnly = isReadOnly || (item ? item.status !== 'pending' : false);

  // State for which candidate is selected
  const [selectedCandidateId, setSelectedCandidateId] = useState<string | null>(null);

  // State for which candidate has its full specs drawer expanded
  const [expandedCandidateId, setExpandedCandidateId] = useState<string | null>(null);

  // Standalone ItemDrawer state fallback if onOpenItemDrawer is not global
  const [inspectDrawerItem, setInspectDrawerItem] = useState<FastenerItem | null>(null);

  // Lock to matched candidate if confirmed
  useEffect(() => {
    if (!item) {
      setSelectedCandidateId(null);
      return;
    }

    if (item.matchedNID) {
      const matched = item.candidates.find((c) => c.nid === item.matchedNID);
      if (matched) {
        setSelectedCandidateId(matched.id);
        return;
      }
    }

    if (!effectiveReadOnly) {
      if (item.candidates.length > 0) {
        setSelectedCandidateId(item.candidates[0].id);
      } else {
        setSelectedCandidateId(null);
      }
    }
  }, [item, effectiveReadOnly]);

  if (!isOpen || !item) return null;

  const selectedCandidate = item.candidates.find((c) => c.id === selectedCandidateId);

  const handleSelectCandidate = (candidateId: string) => {
    if (effectiveReadOnly) return;
    setSelectedCandidateId(candidateId);
  };

  const handleConfirm = () => {
    if (effectiveReadOnly || !selectedCandidateId) return;
    const matched = item.candidates.find((c) => c.id === selectedCandidateId);
    if (matched) {
      onConfirmItem(item.id, matched.nid);
      onClose();
    }
  };

  const handleNonExistent = () => {
    if (effectiveReadOnly) return;
    onMarkNonExistent(item.id);
    onClose();
  };

  const toggleCandidateDetails = (candidateId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setExpandedCandidateId(expandedCandidateId === candidateId ? null : candidateId);
  };

  // Convert candidate to actual catalogue FastenerItem
  const getFastenerItemForCandidate = (candidate: CandidateItemCard): FastenerItem => {
    const existing = INITIAL_FASTENERS.find((f) => f.id === candidate.nid);
    if (existing) return existing;
    const mainSpecs = {
      thread: candidate.specsSummary.split('·')[0]?.trim() || 'Standard Metric',
      material: candidate.specsSummary.split('·')[1]?.trim() || 'Grade 10.9 Alloy Steel',
      finish: candidate.specsSummary.split('·')[2]?.trim() || 'Geomet 500 Zinc-Flake',
      gradeOrClass: 'Class 10.9 / Class 8',
      standard: candidate.standard,
    };
    const detailedSpecs = {
      'Regulatory Standard': candidate.standard,
      'Classification Category': candidate.category,
      'Live Master Stock': `${candidate.inStockCount.toLocaleString()} units`,
      'Catalog Registry': 'National Item Database (NID)',
      'Deduplication Criteria': candidate.matchReasons.join('; '),
    };
    const standardNames = candidate.standard
      .split('/')
      .map((t) => t.trim())
      .filter(Boolean);
    const names = standardNames.length > 0 ? standardNames : [candidate.standard];
    return {
      id: candidate.nid,
      name: candidate.name,
      category: candidate.category as any,
      companyCode: 'CPSE-BHEL-01',
      shortDescription: `${candidate.name} conforming to ${candidate.standard}. Enterprise master catalog entry.`,
      detailedDescription: `National Item Database master record ${candidate.nid}. Regulatory standard: ${candidate.standard}. Mechanical specifications: ${candidate.specsSummary}. Deduplication matching criteria: ${candidate.matchReasons.join(', ')}.`,
      mainSpecs: { ...mainSpecs, standard: names[0] },
      detailedSpecs,
      customCards: [],
      specBase: {
        mainSpecs: { ...mainSpecs, standard: names[0] },
        detailedSpecs: { ...detailedSpecs, 'Regulatory Standard': names[0] },
        customCards: [],
      },
      standardVariants: names.map((name, idx) => ({
        id: `std-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')}-${candidate.nid.toLowerCase()}`,
        name,
        overrides:
          idx === 0
            ? {}
            : {
                detailedSpecs: {
                  'Standard-Specific Requirement': `${name} certified — verify dimensional table before substitution`,
                },
              },
      })),
      images: {
        thumbnail: 'https://images.unsplash.com/photo-1586864387967-d02ef85d93e8?w=600&auto=format&fit=crop&q=80',
        cadBlueprint: 'cad_bolt_m10_blueprint',
        isometric: 'cad_bolt_m10_iso',
        crossSection: 'cad_bolt_m10_section',
      },
      companyInventory: {
        facilityName: 'Central Materials Stores (Heavy Plant)',
        binLocation: 'BIN-NID-STOCK-01',
        inStock: candidate.inStockCount,
        reserved: 120,
        reorderPoint: 500,
        minOrderQty: 100,
        unitCost: 28.5,
        lastRestocked: '2026-10-01',
        customFields: [],
      },
      fellowInventory: [],
      suppliers: [],
      similarityScore: candidate.similarityScore,
    };
  };

  const handleOpenCatalogDrawer = (candidate: CandidateItemCard) => {
    const fastenerItem = getFastenerItemForCandidate(candidate);
    if (onOpenItemDrawer) {
      onOpenItemDrawer(fastenerItem);
    } else {
      setInspectDrawerItem(fastenerItem);
    }
  };

  // Semantic diff badge helper
  const getSemanticReasonBadge = (reason: string, idx: number) => {
    const lower = reason.toLowerCase();
    const isDifference =
      lower.includes('differs') ||
      lower.includes('lacks') ||
      lower.includes('smaller') ||
      lower.includes('larger') ||
      lower.includes('rather than') ||
      lower.includes('instead of') ||
      lower.includes('+5mm') ||
      lower.includes('tolerance');

    const isExact =
      lower.includes('exact') ||
      lower.includes('match') ||
      lower.includes('same') ||
      lower.includes('present') ||
      lower.includes('conforms');

    if (isDifference) {
      return (
        <span
          key={idx}
          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium bg-amber-50 text-amber-800 border border-amber-200"
        >
          <span className="font-bold text-amber-600">~</span>
          <span>{reason}</span>
        </span>
      );
    }

    if (isExact) {
      return (
        <span
          key={idx}
          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium bg-emerald-50 text-emerald-800 border border-emerald-200"
        >
          <span className="font-bold text-emerald-600">✓</span>
          <span>{reason}</span>
        </span>
      );
    }

    return (
      <span
        key={idx}
        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium bg-slate-100 text-slate-700 border border-slate-200"
      >
        <span className="text-slate-400">•</span>
        <span>{reason}</span>
      </span>
    );
  };

  return (
    <>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-3 md:p-4 lg:p-5 2xl:p-6 bg-slate-950/75 backdrop-blur-xs overflow-hidden">
        {/* Fixed Viewport Height Modal - Sized identically to ItemDrawer */}
        <div className="w-[96vw] max-w-[1720px] h-[92vh] max-h-[95vh] bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col my-auto transition-all">
          {/* Modal Header */}
          <div className="px-5 py-3.5 sm:px-6 sm:py-4 2xl:px-8 border-b border-slate-200 bg-white flex items-center justify-between shrink-0">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mb-0.5">
                <span className="font-semibold text-blue-700">Catalog Deduplication Review</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono text-slate-700 font-semibold bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                  CPSE: {item.companyCode}
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono text-slate-500">ID: {item.id}</span>
                {effectiveReadOnly && (
                  <span className="inline-flex items-center gap-1 font-semibold text-emerald-800 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                    <Lock className="w-3 h-3 text-emerald-600" />
                    <span>Audit Mode (Locked)</span>
                  </span>
                )}
              </div>
              <h2 className="text-lg font-bold tracking-tight text-slate-900 truncate">
                Candidate Similarity Matcher & Catalog Verification
              </h2>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors ml-2 shrink-0"
              title="Close modal"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Side-by-Side Comparison Layout on Desktop */}
          <div className="flex-1 flex flex-col lg:flex-row overflow-hidden bg-slate-50/50">
            {/* LEFT PANE: Target Incoming Record (Responsive proportional width on wide monitors) */}
            <div className="w-full lg:w-[380px] xl:w-[420px] 2xl:w-[460px] shrink-0 border-b lg:border-b-0 lg:border-r border-slate-200 bg-white p-4 sm:p-5 2xl:p-6 overflow-y-auto space-y-4 custom-scrollbar">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold text-amber-800 uppercase tracking-wider bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                  Target Incoming Record
                </span>
                <span className="text-[11px] font-mono text-slate-400">
                  {item.ingestedDate}
                </span>
              </div>

              <div>
                <span className="text-[10.5px] uppercase font-mono text-slate-400 block mb-0.5">
                  Vendor Part Number
                </span>
                <h3 className="text-base font-bold text-slate-900 font-mono tracking-tight">
                  {item.supplierPartNumber}
                </h3>
              </div>

              <div>
                <span className="text-[10.5px] uppercase font-mono text-slate-400 block mb-0.5">
                  Raw Item Description
                </span>
                <p className="text-xs font-semibold text-slate-800 leading-snug">
                  {item.rawTitle}
                </p>
              </div>

              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-2">
                <span className="text-[10.5px] uppercase font-mono text-slate-400 block font-semibold">
                  Raw Extracted Specs
                </span>
                <p className="font-mono text-slate-700 text-[11.5px] leading-relaxed break-words">
                  {item.rawSpecs}
                </p>
              </div>

              {item.matchedNID ? (
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 space-y-1.5 shadow-2xs">
                  <span className="text-[10px] uppercase font-bold tracking-wider text-emerald-800 flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Confirmed Master Binding</span>
                  </span>
                  <div className="pt-0.5">
                    <NIDBadge nid={item.matchedNID} variant="compact" />
                  </div>
                </div>
              ) : (
                <div className="p-3 rounded-xl bg-blue-50/60 border border-blue-200/80 space-y-1 text-xs">
                  <span className="text-[10.5px] font-bold text-blue-900 flex items-center gap-1.5">
                    <Layers className="w-3.5 h-3.5 text-blue-600" />
                    <span>Catalogue Matching Action</span>
                  </span>
                  <p className="text-[11px] text-blue-800 leading-normal">
                    Inspect candidates on the right. Expand <strong>Technical Details</strong> on any candidate to view its full specifications and open it in the Item Drawer before confirming.
                  </p>
                </div>
              )}
            </div>

            {/* RIGHT PANE: Compact Candidates List */}
            <div className="flex-1 overflow-y-auto p-3.5 sm:p-5 space-y-2.5 custom-scrollbar">
              <div className="flex items-center justify-between text-xs text-slate-500 pb-1 px-0.5">
                <span className="font-semibold text-slate-700">
                  {effectiveReadOnly
                    ? 'Audit Inspection: Evaluated Catalog Candidates'
                    : 'Select Matching Candidate Record:'}
                </span>
                <span className="font-mono text-[11px] text-slate-400">
                  5 Candidates Ranked by Similarity
                </span>
              </div>

              {item.candidates.map((candidate: CandidateItemCard) => {
                const isMatchedRecord = item.matchedNID === candidate.nid;
                const isSelected = effectiveReadOnly
                  ? isMatchedRecord
                  : selectedCandidateId === candidate.id;
                const isExpanded = expandedCandidateId === candidate.id;
                const normalizedScore = Math.max(0, Math.min(100, candidate.similarityScore));

                return (
                  <div
                    key={candidate.id}
                    onClick={effectiveReadOnly ? undefined : () => handleSelectCandidate(candidate.id)}
                    className={`relative rounded-xl border transition-all overflow-hidden ${
                      effectiveReadOnly
                        ? isMatchedRecord
                          ? 'border-emerald-500 bg-emerald-50/40 shadow-xs ring-2 ring-emerald-500/20'
                          : 'border-slate-200 bg-white opacity-60'
                        : isSelected
                        ? 'border-blue-600 bg-blue-50/30 shadow-md ring-2 ring-blue-500/20 cursor-pointer'
                        : 'border-slate-200 bg-white hover:border-slate-300 hover:shadow-xs hover:-translate-y-0.5 cursor-pointer'
                    }`}
                  >
                    {/* Compact Card Content */}
                    <div className="p-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3">
                      {/* Left: Radio Indicator, Softened Thumbnail & Specs */}
                      <div className="flex items-start gap-3 min-w-0 flex-1">
                        <div className="pt-0.5 shrink-0">
                          {effectiveReadOnly ? (
                            <div
                              className={`w-5 h-5 rounded-full flex items-center justify-center transition-all ${
                                isMatchedRecord
                                  ? 'bg-emerald-600 text-white shadow-2xs'
                                  : 'bg-slate-100 border border-slate-300 text-slate-400'
                              }`}
                            >
                              {isMatchedRecord ? (
                                <Check className="w-3 h-3 stroke-[3]" />
                              ) : (
                                <Lock className="w-2.5 h-2.5" />
                              )}
                            </div>
                          ) : (
                            <div
                              className={`w-5 h-5 rounded-full border-2 flex items-center justify-center transition-all ${
                                isSelected
                                  ? 'border-blue-600 bg-blue-600 text-white shadow-2xs'
                                  : 'border-slate-300 bg-white hover:border-slate-400'
                              }`}
                            >
                              {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                            </div>
                          )}
                        </div>

                        {/* Softened CAD Thumbnail */}
                        <div className="w-12 h-12 rounded-lg border border-slate-200 overflow-hidden shrink-0 bg-slate-100 p-1 flex items-center justify-center">
                          <FastenerVisual category={candidate.category} type="cadBlueprint" />
                        </div>

                        {/* Metadata Line & Title */}
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-500 font-mono">
                            <NIDBadge nid={candidate.nid} variant="compact" />
                            <span className="text-slate-700 font-sans font-medium">{candidate.category}</span>
                            <span className="text-slate-400">·</span>
                            <span className="text-slate-600">{candidate.standard}</span>
                            <span className="text-slate-400">·</span>
                            <span className="text-slate-700 font-semibold">{candidate.inStockCount.toLocaleString()} in stock</span>

                            {effectiveReadOnly && isMatchedRecord && (
                              <span className="px-2 py-0.2 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold uppercase tracking-wider border border-emerald-300">
                                Confirmed Match
                              </span>
                            )}
                          </div>

                          <h4 className="text-sm font-bold text-slate-900 leading-tight">
                            {candidate.name}
                          </h4>

                          <p className="text-[11.5px] text-slate-600 font-mono tracking-tight truncate">
                            {candidate.specsSummary}
                          </p>

                          {/* Semantic Diff Badges */}
                          <div className="flex flex-wrap gap-1.5 pt-0.5">
                            {candidate.matchReasons.map((reason, rIdx) =>
                              getSemanticReasonBadge(reason, rIdx)
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Right: Confidence Score + Technical Details Toggle */}
                      <div className="flex items-center gap-2.5 shrink-0 self-end md:self-auto pl-8 md:pl-3 border-t md:border-t-0 md:border-l border-slate-100 pt-2 md:pt-0">
                        {/* Normalized Score Bar */}
                        <div className="text-right min-w-[90px]">
                          <span className="text-[9.5px] uppercase font-bold tracking-wider text-slate-400 block font-mono">
                            Confidence
                          </span>
                          <span className="text-base font-bold font-mono text-blue-700 tabular-nums">
                            {normalizedScore.toFixed(1)}%
                          </span>
                          <div className="w-full bg-slate-100 rounded-full h-1.5 mt-1 overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all ${
                                normalizedScore >= 80
                                  ? 'bg-emerald-600'
                                  : normalizedScore >= 40
                                  ? 'bg-blue-600'
                                  : 'bg-amber-500'
                              }`}
                              style={{ width: `${normalizedScore}%` }}
                            />
                          </div>
                        </div>

                        {/* Technical Details Toggle */}
                        <button
                          type="button"
                          onClick={(e) => toggleCandidateDetails(candidate.id, e)}
                          className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors flex items-center gap-1.5 shadow-2xs ${
                            isExpanded
                              ? 'bg-blue-100 text-blue-800 border border-blue-300'
                              : 'bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200'
                          }`}
                          title="Toggle comprehensive specifications and Item Drawer redirect"
                        >
                          <Eye className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                          <span>{isExpanded ? 'Hide Details' : 'Technical Details'}</span>
                          {isExpanded ? (
                            <ChevronUp className="w-3.5 h-3.5 text-blue-600" />
                          ) : (
                            <ChevronDown className="w-3.5 h-3.5 text-slate-500" />
                          )}
                        </button>
                      </div>
                    </div>

                    {/* Expanded Technical Specifications Dropdown / Drawer */}
                    {isExpanded && (
                      <div className="p-4 bg-slate-50 border-t border-slate-200 text-xs space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <h5 className="font-bold text-slate-800 uppercase tracking-wider text-[11px]">
                              Technical Specifications & Standards Metadata
                            </h5>
                            <p className="text-[11px] text-slate-500 mt-0.5">
                              Comprehensive catalogue specifications and live master inventory profile.
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            {/* Appears when clicked in Technical Details dropdown */}
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleOpenCatalogDrawer(candidate);
                              }}
                              className="px-3 py-1.5 text-xs font-semibold text-blue-700 bg-white hover:bg-blue-50 border border-blue-300 rounded-lg transition-colors flex items-center gap-1.5 shadow-2xs hover:shadow-xs active:scale-[0.98]"
                              title="Open live catalogue record in Item Drawer"
                            >
                              <ExternalLink className="w-3.5 h-3.5 text-blue-600" />
                              <span>View in Item Drawer</span>
                            </button>
                            <NIDBadge nid={candidate.nid} variant="compact" />
                          </div>
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                          <div className="p-2.5 bg-white rounded-lg border border-slate-200">
                            <span className="text-slate-400 block text-[10.5px]">Master NID:</span>
                            <span className="font-mono font-bold text-slate-900 text-xs">{candidate.nid}</span>
                          </div>
                          <div className="p-2.5 bg-white rounded-lg border border-slate-200">
                            <span className="text-slate-400 block text-[10.5px]">Taxonomy:</span>
                            <span className="font-semibold text-slate-900 text-xs">{candidate.category}</span>
                          </div>
                          <div className="p-2.5 bg-white rounded-lg border border-slate-200">
                            <span className="text-slate-400 block text-[10.5px]">Standard Norm:</span>
                            <span className="font-mono text-slate-900 text-xs">{candidate.standard}</span>
                          </div>
                          <div className="p-2.5 bg-white rounded-lg border border-slate-200">
                            <span className="text-slate-400 block text-[10.5px]">Live Stock:</span>
                            <span className="font-mono text-slate-900 text-xs">{candidate.inStockCount.toLocaleString()} pcs</span>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Modal Footer */}
          <div className="px-5 py-3.5 sm:px-6 sm:py-4 border-t border-slate-200 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0">
            {effectiveReadOnly ? (
              <>
                <div className="text-xs text-slate-500 flex items-center gap-2">
                  <Lock className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Audit record locked. Match was confirmed in historical catalog run.</span>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  className="px-5 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors"
                >
                  Close Inspection
                </button>
              </>
            ) : (
              <>
                <div className="text-xs text-slate-600">
                  {selectedCandidate ? (
                    <span className="text-blue-700 font-semibold flex items-center gap-1.5">
                      <Check className="w-4 h-4 text-blue-600" />
                      <span>
                        Selected candidate: <strong>{selectedCandidate.nid}</strong> ({selectedCandidate.name})
                      </span>
                    </span>
                  ) : (
                    <span className="text-slate-400">
                      Select a candidate card to bind or request new NID.
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2.5 self-end sm:self-auto">
                  {/* Updated CTA: Request New NID (formerly Reject as New SKU) */}
                  <button
                    type="button"
                    onClick={handleNonExistent}
                    className="px-4 py-2 text-xs font-semibold text-purple-700 bg-purple-50 border border-purple-200 rounded-xl hover:bg-purple-100 transition-colors shadow-2xs flex items-center gap-1.5"
                    title="No candidate matches. Flag record to request new NID code creation in catalog."
                  >
                    <FilePlus2 className="w-3.5 h-3.5 text-purple-600" />
                    <span>Request New NID</span>
                  </button>

                  {/* Primary CTA: Confirm Match */}
                  <button
                    type="button"
                    disabled={!selectedCandidateId}
                    onClick={handleConfirm}
                    className="px-5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-40 disabled:cursor-not-allowed rounded-xl transition-all shadow-xs flex items-center gap-1.5"
                  >
                    <CheckCircle className="w-4 h-4" />
                    <span>Confirm Match</span>
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Standalone ItemDrawer instance if opened locally */}
      {inspectDrawerItem && (
        <ItemDrawer
          item={inspectDrawerItem}
          isOpen={Boolean(inspectDrawerItem)}
          onClose={() => setInspectDrawerItem(null)}
          currentRole="company_admin"
        />
      )}
    </>
  );
};
