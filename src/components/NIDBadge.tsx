import React from 'react';

interface NIDBadgeProps {
  nid: string;
  variant?: 'full' | 'compact' | 'chip';
  className?: string;
}

// Parses an NID string into 5 segments matching Image 2:
// Prefix (NID), Segment (40), Family (14), Class (02), Item (89001)
export function parseNIDSegments(nid: string) {
  const parts = nid.split('-');
  if (parts.length >= 5) {
    return {
      prefix: parts[0] || 'NID',
      segment: parts[1] || '40',
      family: parts[2] || '14',
      classCode: parts[3] || '02',
      itemCode: parts[4] || '89001',
    };
  }
  return {
    prefix: 'NID',
    segment: '40',
    family: '14',
    classCode: '02',
    itemCode: parts[1] || '89001',
  };
}

export const NIDBadge: React.FC<NIDBadgeProps> = ({
  nid,
  variant = 'compact',
  className = '',
}) => {
  const { prefix, segment, family, classCode, itemCode } = parseNIDSegments(nid);
  const fullNID = `${prefix}-${segment}-${family}-${classCode}-${itemCode}`;

  if (variant === 'full') {
    return (
      <div className={`inline-flex flex-col items-center gap-3 p-4 bg-white rounded-2xl border border-slate-200/90 shadow-xs ${className}`}>
        {/* 5 Colored Blocks matching image reference */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* 1. National Prefix */}
          <div className="flex flex-col items-center">
            <div className="px-3.5 py-2 rounded-xl bg-blue-50 border border-blue-200/60 text-blue-700 font-bold font-mono text-sm sm:text-base min-w-[58px] text-center shadow-2xs">
              {prefix}
            </div>
            <span className="text-[10px] text-slate-500 font-medium mt-1.5 text-center leading-tight">
              National<br />Prefix
            </span>
          </div>

          <div className="h-7 w-px bg-slate-200 self-start mt-2" />

          {/* 2. Segment */}
          <div className="flex flex-col items-center">
            <div className="px-3 py-2 rounded-xl bg-purple-50 border border-purple-200/60 text-purple-700 font-bold font-mono text-sm sm:text-base min-w-[46px] text-center shadow-2xs">
              {segment}
            </div>
            <span className="text-[10px] text-slate-500 font-medium mt-1.5 text-center leading-tight">
              Segment
            </span>
          </div>

          <div className="h-7 w-px bg-slate-200 self-start mt-2" />

          {/* 3. Family */}
          <div className="flex flex-col items-center">
            <div className="px-3 py-2 rounded-xl bg-emerald-50 border border-emerald-200/60 text-emerald-700 font-bold font-mono text-sm sm:text-base min-w-[46px] text-center shadow-2xs">
              {family}
            </div>
            <span className="text-[10px] text-slate-500 font-medium mt-1.5 text-center leading-tight">
              Family
            </span>
          </div>

          <div className="h-7 w-px bg-slate-200 self-start mt-2" />

          {/* 4. Class */}
          <div className="flex flex-col items-center">
            <div className="px-3 py-2 rounded-xl bg-orange-50 border border-orange-200/60 text-orange-700 font-bold font-mono text-sm sm:text-base min-w-[46px] text-center shadow-2xs">
              {classCode}
            </div>
            <span className="text-[10px] text-slate-500 font-medium mt-1.5 text-center leading-tight">
              Class
            </span>
          </div>

          <div className="h-7 w-px bg-slate-200 self-start mt-2" />

          {/* 5. Item */}
          <div className="flex flex-col items-center">
            <div className="px-3.5 py-2 rounded-xl bg-blue-50 border border-blue-200/60 text-blue-700 font-bold font-mono text-sm sm:text-base min-w-[70px] text-center shadow-2xs">
              {itemCode}
            </div>
            <span className="text-[10px] text-slate-500 font-medium mt-1.5 text-center leading-tight">
              Item
            </span>
          </div>
        </div>

        {/* Full Formatted String Display */}
        <div className="pt-2 border-t border-slate-100 w-full text-center">
          <span className="font-mono text-lg sm:text-xl font-bold tracking-wider text-slate-900">
            {fullNID}
          </span>
        </div>
      </div>
    );
  }

  if (variant === 'compact') {
    return (
      <div
        className={`inline-flex items-center gap-1 font-mono text-xs font-bold rounded-lg border border-slate-200 bg-white p-0.5 shadow-2xs ${className}`}
        title={`National Item Code: ${fullNID} (Segment: ${segment}, Family: ${family}, Class: ${classCode}, Item: ${itemCode})`}
      >
        <span className="px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200/50">
          {prefix}
        </span>
        <span className="text-slate-300">-</span>
        <span className="px-1.5 py-0.5 rounded bg-purple-50 text-purple-700 border border-purple-200/50">
          {segment}
        </span>
        <span className="text-slate-300">-</span>
        <span className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200/50">
          {family}
        </span>
        <span className="text-slate-300">-</span>
        <span className="px-1.5 py-0.5 rounded bg-orange-50 text-orange-700 border border-orange-200/50">
          {classCode}
        </span>
        <span className="text-slate-300">-</span>
        <span className="px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200/50">
          {itemCode}
        </span>
      </div>
    );
  }

  // Chip variant
  return (
    <span
      className={`inline-flex items-center font-mono font-bold text-xs text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-200 ${className}`}
      title={`Segment: ${segment} · Family: ${family} · Class: ${classCode} · Item: ${itemCode}`}
    >
      {fullNID}
    </span>
  );
};
