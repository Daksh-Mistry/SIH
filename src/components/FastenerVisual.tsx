import React, { useState } from 'react';

interface FastenerVisualProps {
  category: 'Bolts' | 'Nuts' | 'Screws' | 'Washers' | 'Pins' | string;
  type?: 'thumbnail' | 'cadBlueprint' | 'isometric' | 'crossSection' | 'photo';
  className?: string;
  accent?: string;
  customImage?: string;
}

// Curated authentic industrial photography for fasteners (GeM/CPSE standard industrial grades)
const REAL_FASTENER_PHOTOS: Record<string, string> = {
  Bolts: 'https://images.unsplash.com/photo-1564226591723-659ff3852b2a?w=600&auto=format&fit=crop&q=80',
  Nuts: 'https://images.unsplash.com/photo-1703868671123-3deab40f66c4?w=600&auto=format&fit=crop&q=80',
  Screws: 'https://images.unsplash.com/photo-1704732061018-3ac738176c20?w=600&auto=format&fit=crop&q=80',
  Washers: 'https://images.unsplash.com/photo-1641937725629-2adda0f55251?w=600&auto=format&fit=crop&q=80',
  Pins: 'https://images.unsplash.com/photo-1704732060817-b62414c6004c?w=600&auto=format&fit=crop&q=80',
};

export const FastenerVisual: React.FC<FastenerVisualProps> = ({
  category,
  type = 'cadBlueprint',
  className = 'w-full h-full',
  customImage,
}) => {
  const [imgError, setImgError] = useState(false);

  const isBlueprint = type === 'cadBlueprint';
  const isSection = type === 'crossSection';
  const isIso = type === 'isometric';
  const isPhoto = type === 'photo' || type === 'thumbnail';

  const photoUrl =
    customImage && /^https?:\/\//i.test(customImage)
      ? customImage
      : !customImage
        ? REAL_FASTENER_PHOTOS[category] || REAL_FASTENER_PHOTOS.Bolts
        : undefined;

  const bgClass = isBlueprint
    ? 'bg-slate-900 border border-cyan-800/40 text-cyan-400'
    : isSection
    ? 'bg-slate-900 border border-slate-700 text-amber-400'
    : isIso
    ? 'bg-slate-900 border border-slate-800 text-slate-200'
    : 'bg-slate-900/90 text-slate-300';

  const strokeColor = isBlueprint ? '#38bdf8' : isSection ? '#fbbf24' : '#cbd5e1';
  const fillCol = isBlueprint ? 'rgba(56, 189, 248, 0.08)' : 'rgba(148, 163, 184, 0.15)';

  const renderCADGraphic = () => {
    switch (category) {
      case 'Bolts':
        return (
          <svg viewBox="0 0 160 160" className="w-full h-full" fill="none" stroke={strokeColor} strokeWidth="1.75">
            {isBlueprint && (
              <g stroke="#0369a1" strokeWidth="0.75" strokeDasharray="3 3">
                <line x1="10" y1="80" x2="150" y2="80" />
                <line x1="80" y1="10" x2="80" y2="150" />
                <circle cx="80" cy="80" r="60" />
              </g>
            )}
            {/* Hex Flange Head */}
            <path d="M 28 55 L 48 38 L 84 38 L 102 55 L 84 72 L 48 72 Z" fill={fillCol} />
            {/* Flange Collar */}
            <path d="M 24 53 C 24 45, 106 45, 106 53 L 106 63 C 106 71, 24 71, 24 63 Z" fill={fillCol} />
            {/* Bolt Shank */}
            <rect x="52" y="65" width="26" height="70" fill={fillCol} />
            {/* Threads */}
            <path d="M 52 85 L 78 89 M 52 95 L 78 99 M 52 105 L 78 109 M 52 115 L 78 119 M 52 125 L 78 129" strokeWidth="2" />
            {/* Chamfer tip */}
            <path d="M 52 135 L 56 141 L 74 141 L 78 135 Z" fill={fillCol} />
            {/* Annotations */}
            {isBlueprint && (
              <text x="92" y="112" fill="#38bdf8" fontSize="8" fontFamily="monospace">M10 x 1.5</text>
            )}
          </svg>
        );

      case 'Nuts':
        return (
          <svg viewBox="0 0 160 160" className="w-full h-full" fill="none" stroke={strokeColor} strokeWidth="1.75">
            {isBlueprint && (
              <g stroke="#0369a1" strokeWidth="0.75" strokeDasharray="3 3">
                <line x1="10" y1="80" x2="150" y2="80" />
                <line x1="80" y1="10" x2="80" y2="150" />
              </g>
            )}
            <polygon points="80,26 128,52 128,108 80,134 32,108 32,52" fill={fillCol} />
            <circle cx="80" cy="80" r="28" fill={isBlueprint ? '#082f49' : '#0f172a'} />
            <circle cx="80" cy="80" r="24" strokeDasharray="5 3" strokeWidth="1.5" />
            <circle cx="80" cy="80" r="20" strokeDasharray="3 3" strokeWidth="1" stroke={isSection ? '#f59e0b' : strokeColor} />
            <path d="M 56 56 A 34 34 0 0 1 104 56" stroke="#0284c7" strokeWidth="2.5" />
            {isBlueprint && (
              <text x="80" y="83" fill="#38bdf8" fontSize="8" textAnchor="middle" fontFamily="monospace">Ø 8.0 DIN 985</text>
            )}
          </svg>
        );

      case 'Screws':
        return (
          <svg viewBox="0 0 160 160" className="w-full h-full" fill="none" stroke={strokeColor} strokeWidth="1.75">
            {isBlueprint && (
              <g stroke="#0369a1" strokeWidth="0.75" strokeDasharray="3 3">
                <line x1="80" y1="10" x2="80" y2="150" />
              </g>
            )}
            <rect x="52" y="24" width="56" height="38" rx="2" fill={fillCol} />
            <polygon points="80,33 93,40 93,52 80,59 67,52 67,40" fill={isBlueprint ? '#082f49' : '#020617'} stroke="#38bdf8" strokeWidth="1.5" />
            <rect x="65" y="62" width="30" height="72" fill={fillCol} />
            <path d="M 65 78 L 95 83 M 65 88 L 95 93 M 65 98 L 95 103 M 65 108 L 95 113 M 65 118 L 95 123 M 65 128 L 95 133" strokeWidth="1.75" />
            <path d="M 65 134 L 68 138 L 92 138 L 95 134 Z" fill={fillCol} />
            {isBlueprint && (
              <text x="105" y="105" fill="#38bdf8" fontSize="8" fontFamily="monospace">DIN 912</text>
            )}
          </svg>
        );

      case 'Washers':
        return (
          <svg viewBox="0 0 160 160" className="w-full h-full" fill="none" stroke={strokeColor} strokeWidth="1.75">
            {isBlueprint && (
              <g stroke="#0369a1" strokeWidth="0.75" strokeDasharray="3 3">
                <line x1="15" y1="80" x2="145" y2="80" />
                <line x1="80" y1="15" x2="80" y2="145" />
              </g>
            )}
            <path
              d="M 80 25 A 55 55 0 1 1 76 135 A 55 55 0 0 1 27 68"
              strokeWidth="14"
              strokeLinecap="square"
              stroke={isBlueprint ? '#0284c7' : strokeColor}
            />
            <line x1="22" y1="62" x2="36" y2="76" stroke="#ef4444" strokeWidth="2.5" />
            <circle cx="80" cy="80" r="28" strokeDasharray="4 2" strokeWidth="1.2" />
            {isBlueprint && (
              <text x="80" y="83" fill="#38bdf8" fontSize="8" textAnchor="middle" fontFamily="monospace">DIN 127B</text>
            )}
          </svg>
        );

      default:
        return (
          <svg viewBox="0 0 160 160" className="w-full h-full" fill="none" stroke={strokeColor} strokeWidth="1.75">
            <rect x="66" y="25" width="28" height="110" rx="4" fill={fillCol} />
            <line x1="66" y1="50" x2="94" y2="50" />
            <line x1="66" y1="110" x2="94" y2="110" />
            <circle cx="80" cy="80" r="6" fill={fillCol} />
          </svg>
        );
    }
  };

  // If photo mode is requested and image is valid, render real photograph
  if (isPhoto && photoUrl && !imgError) {
    return (
      <div className={`relative overflow-hidden rounded-md bg-slate-950 ${className}`}>
        <img
          src={photoUrl}
          alt={`${category} industrial fastener`}
          onError={() => setImgError(true)}
          className="w-full h-full object-cover brightness-95 contrast-105 transition-transform duration-300 hover:scale-105"
          loading="lazy"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/70 via-transparent to-transparent pointer-events-none" />
        <span className="absolute bottom-1 right-1.5 font-mono text-[9px] tracking-wider uppercase text-white/80 bg-slate-900/80 px-1 rounded">
          GeM Real Part
        </span>
      </div>
    );
  }

  return (
    <div className={`relative flex items-center justify-center overflow-hidden rounded-md ${bgClass} ${className}`}>
      {/* Blueprint grid lines overlay */}
      {isBlueprint && (
        <div
          className="absolute inset-0 opacity-15 pointer-events-none"
          style={{
            backgroundImage: 'linear-gradient(to right, #0284c7 1px, transparent 1px), linear-gradient(to bottom, #0284c7 1px, transparent 1px)',
            backgroundSize: '16px 16px',
          }}
        />
      )}
      <div className="w-full h-full p-2 flex items-center justify-center">
        {renderCADGraphic()}
      </div>
      {/* Subtle bottom tag */}
      <span className="absolute bottom-1 right-1.5 font-mono text-[9px] tracking-wider uppercase opacity-60">
        {type}
      </span>
    </div>
  );
};
