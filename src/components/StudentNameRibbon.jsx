import React from 'react';

const RIBBON_PALETTES = [
  {
    // Rank 1: Bright Lime-Gold (matches top ribbon in reference)
    frontStart: '#ccf531',
    frontMid: '#f3ffbd',
    frontEnd: '#ccf531',
    tail: '#c3ed28',
    fold: '#82a80e',
    stroke: '#3f5209',
    stitch: '#4d660c'
  },
  {
    // Rank 2: Sky Blue (matches 2nd ribbon in reference)
    frontStart: '#9edaf3',
    frontMid: '#e6f7fe',
    frontEnd: '#9edaf3',
    tail: '#93d3ee',
    fold: '#4d98b8',
    stroke: '#274d5e',
    stitch: '#33657a'
  },
  {
    // Rank 3: Lavender Purple (matches 3rd ribbon in reference)
    frontStart: '#c7a4fa',
    frontMid: '#eee1ff',
    frontEnd: '#c7a4fa',
    tail: '#be98f6',
    fold: '#7c4fc7',
    stroke: '#43276b',
    stitch: '#563487'
  },
  {
    // Rank 4: Pastel Pink (matches 4th ribbon in reference)
    frontStart: '#f9bed7',
    frontMid: '#ffeaf3',
    frontEnd: '#f9bed7',
    tail: '#f5b2ce',
    fold: '#c95c8c',
    stroke: '#6b2745',
    stitch: '#873358'
  },
  {
    // Rank 5: Soft Peach-Gold
    frontStart: '#fcd39d',
    frontMid: '#fff3e0',
    frontEnd: '#fcd39d',
    tail: '#f8c687',
    fold: '#c47b27',
    stroke: '#633d12',
    stitch: '#7d4e19'
  }
];

/**
 * Curved 3D stitched ribbon banner for displaying a student's name on the Honors Roll.
 */
export const StudentNameRibbon = ({ name, rankIndex = 0, width = 182, height = 58 }) => {
  const palette = RIBBON_PALETTES[rankIndex % RIBBON_PALETTES.length];
  const gradId = `name-ribbon-grad-${rankIndex}`;

  return (
    <div
      style={{
        position: 'relative',
        width: `${width}px`,
        height: `${height}px`,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        marginTop: '-10px',
        zIndex: 24,
        pointerEvents: 'none'
      }}
    >
      <svg
        width={width}
        height={height}
        viewBox="0 0 220 70"
        fill="none"
        style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', overflow: 'visible' }}
      >
        <defs>
          <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor={palette.frontStart} />
            <stop offset="50%" stopColor={palette.frontMid} />
            <stop offset="100%" stopColor={palette.frontEnd} />
          </linearGradient>
        </defs>

        {/* Left swallowtail */}
        <path
          d="M 6 19 L 48 16 L 48 58 L 6 61 L 22 40 Z"
          fill={palette.tail}
          stroke={palette.stroke}
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
        <path
          d="M 11 21.5 L 45 19 M 11 58 L 45 55 M 9 21.5 L 25 40 L 9 58"
          stroke={palette.stitch}
          strokeWidth="0.9"
          strokeDasharray="3 2"
          fill="none"
        />
        {/* Left 3D fold */}
        <path
          d="M 29 48 L 48 44 L 48 58 Z"
          fill={palette.fold}
          stroke={palette.stroke}
          strokeWidth="1.1"
          strokeLinejoin="round"
        />

        {/* Right swallowtail */}
        <path
          d="M 172 16 L 214 19 L 198 40 L 214 61 L 172 58 Z"
          fill={palette.tail}
          stroke={palette.stroke}
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
        <path
          d="M 175 19 L 209 21.5 M 175 55 L 209 58 M 211 21.5 L 195 40 L 211 58"
          stroke={palette.stitch}
          strokeWidth="0.9"
          strokeDasharray="3 2"
          fill="none"
        />
        {/* Right 3D fold */}
        <path
          d="M 191 48 L 172 44 L 172 58 Z"
          fill={palette.fold}
          stroke={palette.stroke}
          strokeWidth="1.1"
          strokeLinejoin="round"
        />

        {/* Front arched banner (taller band so Khmer subscripts fit cleanly) */}
        <path
          d="M 29 8 Q 110 1, 191 8 L 191 48 Q 110 41, 29 48 Z"
          fill={`url(#${gradId})`}
          stroke={palette.stroke}
          strokeWidth="1.3"
          strokeLinejoin="round"
        />
        {/* Top & bottom stitched dashed lines */}
        <path
          d="M 32 11.5 Q 110 4.5, 188 11.5"
          stroke={palette.stitch}
          strokeWidth="1"
          strokeDasharray="3.5 2.2"
          fill="none"
        />
        <path
          d="M 32 44.5 Q 110 37.5, 188 44.5"
          stroke={palette.stitch}
          strokeWidth="1"
          strokeDasharray="3.5 2.2"
          fill="none"
        />
      </svg>

      {/* Student name centered inside the front banner arch */}
      <div
        style={{
          position: 'relative',
          zIndex: 2,
          marginTop: '-9px',
          maxWidth: '134px',
          textAlign: 'center',
          fontFamily: "'Khmer OS Muol Light', 'Khmer OS Muol', 'Moulpali', 'Moul', serif",
          fontWeight: 'normal',
          fontSize: '12px',
          color: '#000000',
          whiteSpace: 'nowrap',
          overflow: 'visible',
          lineHeight: 1.65,
          padding: '2px 0'
        }}
      >
        {name}
      </div>
    </div>
  );
};
