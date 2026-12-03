import React, { useId } from 'react';

/**
 * Rank themes matched to StudentNameRibbon palettes:
 *   1: Lime-Gold (#ccf531)
 *   2: Sky Blue (#9edaf3)
 *   3: Lavender Purple (#c7a4fa)
 *   4: Pastel Pink (#f9bed7)
 *   5: Soft Peach-Gold (#fcd39d)
 */
export const RANK_THEMES = {
  1: {
    title: 'ចំណាត់ថ្នាក់លេខ ១',
    khmerNum: '១',
    pleatLight: '#d9ff4d',
    pleatMid: '#a3d914',
    pleatDark: '#5b8006',
    tailGrad: ['#ccf531', '#99c40f', '#6b8e06'],
    numColor: '#2d3b04'
  },
  2: {
    title: 'ចំណាត់ថ្នាក់លេខ ២',
    khmerNum: '២',
    pleatLight: '#bae6fd',
    pleatMid: '#38bdf8',
    pleatDark: '#0369a1',
    tailGrad: ['#9edaf3', '#38bdf8', '#0284c7'],
    numColor: '#0c4a6e'
  },
  3: {
    title: 'ចំណាត់ថ្នាក់លេខ ៣',
    khmerNum: '៣',
    pleatLight: '#e9d5ff',
    pleatMid: '#a855f7',
    pleatDark: '#581c87',
    tailGrad: ['#c7a4fa', '#9333ea', '#6b21a8'],
    numColor: '#3b0764'
  },
  4: {
    title: 'ចំណាត់ថ្នាក់លេខ ៤',
    khmerNum: '៤',
    pleatLight: '#fce7f3',
    pleatMid: '#f472b6',
    pleatDark: '#9d174d',
    tailGrad: ['#f9bed7', '#ec4899', '#be185d'],
    numColor: '#6b1037'
  },
  5: {
    title: 'ចំណាត់ថ្នាក់លេខ ៥',
    khmerNum: '៥',
    pleatLight: '#fef3c7',
    pleatMid: '#fbbf24',
    pleatDark: '#b45309',
    tailGrad: ['#fcd39d', '#f59e0b', '#c2410c'],
    numColor: '#632908'
  }
};

const KHMER_TO_ARABIC = {
  '១': 1,
  '២': 2,
  '៣': 3,
  '៤': 4,
  '៥': 5,
  '1': 1,
  '2': 2,
  '3': 3,
  '4': 4,
  '5': 5
};

const PLEAT_COUNT = 24;
const CX = 50;
const CY = 44;

const buildPleats = () => {
  const pleats = [];
  const step = (Math.PI * 2) / PLEAT_COUNT;
  for (let i = 0; i < PLEAT_COUNT; i++) {
    const a1 = i * step - Math.PI / 2;
    const aMid = a1 + step / 2;
    const a2 = a1 + step;

    const rBase = 27;
    const rTip = 41.5;
    const rValley = 38.5;

    const x1 = CX + rValley * Math.cos(a1);
    const y1 = CY + rValley * Math.sin(a1);
    const xCtrl = CX + rTip * Math.cos(aMid);
    const yCtrl = CY + rTip * Math.sin(aMid);
    const x2 = CX + rValley * Math.cos(a2);
    const y2 = CY + rValley * Math.sin(a2);

    const bx1 = CX + rBase * Math.cos(a1);
    const by1 = CY + rBase * Math.sin(a1);
    const bx2 = CX + rBase * Math.cos(a2);
    const by2 = CY + rBase * Math.sin(a2);

    // Shadow fold on one half of each pleat for realistic 3D pleated depth
    const xMidEdge = CX + rTip * 0.96 * Math.cos(aMid);
    const yMidEdge = CY + rTip * 0.96 * Math.sin(aMid);
    const bxMid = CX + rBase * Math.cos(aMid);
    const byMid = CY + rBase * Math.sin(aMid);

    pleats.push({
      index: i,
      d: `M ${bx1.toFixed(2)} ${by1.toFixed(2)} L ${x1.toFixed(2)} ${y1.toFixed(2)} Q ${xCtrl.toFixed(2)} ${yCtrl.toFixed(2)} ${x2.toFixed(2)} ${y2.toFixed(2)} L ${bx2.toFixed(2)} ${by2.toFixed(2)} Z`,
      outerArc: `M ${x1.toFixed(2)} ${y1.toFixed(2)} Q ${xCtrl.toFixed(2)} ${yCtrl.toFixed(2)} ${x2.toFixed(2)} ${y2.toFixed(2)}`,
      shadowHalf: `M ${bxMid.toFixed(2)} ${byMid.toFixed(2)} L ${xMidEdge.toFixed(2)} ${yMidEdge.toFixed(2)} L ${x2.toFixed(2)} ${y2.toFixed(2)} L ${bx2.toFixed(2)} ${by2.toFixed(2)} Z`
    });
  }
  return pleats;
};

const PLEATS = buildPleats();

export const AwardRibbonBadge = ({
  rank = 1,
  size = 48,
  style = {},
  className = ''
}) => {
  const rawRankStr = String(rank ?? '').trim();
  const parsedRank = KHMER_TO_ARABIC[rawRankStr] || Number(rawRankStr) || 1;
  const rankNum = parsedRank >= 1 && parsedRank <= 5 ? parsedRank : 1;
  const theme = RANK_THEMES[rankNum] || RANK_THEMES[1];
  const uid = useId().replace(/:/g, '');

  const width = size;
  const height = Math.round(size * 1.26);

  return (
    <div
      className={`award-ribbon-badge ${className}`}
      style={{
        display: 'inline-block',
        width: `${width}px`,
        height: `${height}px`,
        position: 'relative',
        filter: 'drop-shadow(0 3px 5px rgba(0,0,0,0.28))',
        userSelect: 'none',
        pointerEvents: 'none',
        ...style
      }}
      title={theme.title}
    >
      <svg
        viewBox="0 0 100 126"
        width={width}
        height={height}
        style={{ display: 'block', overflow: 'visible' }}
      >
        <defs>
          {/* Metallic Gold Rim Gradient */}
          <linearGradient id={`${uid}-gold-rim`} x1="15%" y1="10%" x2="85%" y2="90%">
            <stop offset="0%" stopColor="#fef9c3" />
            <stop offset="28%" stopColor="#e5b84b" />
            <stop offset="55%" stopColor="#fff3b0" />
            <stop offset="82%" stopColor="#c5912c" />
            <stop offset="100%" stopColor="#8c6214" />
          </linearGradient>

          {/* Satin White/Silver Center Disc */}
          <radialGradient id={`${uid}-satin-core`} cx="38%" cy="35%" r="65%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="55%" stopColor="#f1f5f9" />
            <stop offset="88%" stopColor="#cbd5e1" />
            <stop offset="100%" stopColor="#94a3b8" />
          </radialGradient>

          {/* Pleat Gradient */}
          <radialGradient id={`${uid}-pleat`} cx="50%" cy="50%" r="55%">
            <stop offset="50%" stopColor={theme.pleatDark} />
            <stop offset="82%" stopColor={theme.pleatMid} />
            <stop offset="100%" stopColor={theme.pleatLight} />
          </radialGradient>

          {/* Left & Right Angled Tails */}
          <linearGradient id={`${uid}-tail-left`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={theme.tailGrad[2]} />
            <stop offset="45%" stopColor={theme.tailGrad[1]} />
            <stop offset="100%" stopColor={theme.tailGrad[0]} />
          </linearGradient>
          <linearGradient id={`${uid}-tail-right`} x1="100%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor={theme.tailGrad[2]} />
            <stop offset="45%" stopColor={theme.tailGrad[1]} />
            <stop offset="100%" stopColor={theme.tailGrad[0]} />
          </linearGradient>
        </defs>

        {/* 1. ANGLED RIBBON TAILS WITH V-NOTCH & GOLD EDGE STRIPES */}
        <g>
          {/* Left Tail */}
          <path
            d="M 27 65 L 4 109 L 21 107 L 30 120 L 47 73 Z"
            fill={`url(#${uid}-tail-left)`}
            stroke={theme.pleatDark}
            strokeWidth="0.9"
            strokeLinejoin="round"
          />
          {/* Left Tail Gold Stripes */}
          <path d="M 29 68 L 8 108.5" stroke="#fef08a" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M 44 73 L 28.5 117.5" stroke="#fef08a" strokeWidth="1.8" strokeLinecap="round" />
          {/* Left Tail Shadow Fold */}
          <path d="M 27 65 L 47 73 L 43 84 L 22 75 Z" fill="rgba(0,0,0,0.2)" />

          {/* Right Tail (slightly longer, overlapping cleanly like reference) */}
          <path
            d="M 52 73 L 71 124 L 80 110 L 97 111 L 73 65 Z"
            fill={`url(#${uid}-tail-right)`}
            stroke={theme.pleatDark}
            strokeWidth="0.9"
            strokeLinejoin="round"
          />
          {/* Right Tail Gold Stripes */}
          <path d="M 55 73 L 72.5 121.5" stroke="#fef08a" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M 71 68 L 93 110.5" stroke="#fef08a" strokeWidth="1.8" strokeLinecap="round" />
          {/* Right Tail Shadow Fold */}
          <path d="M 52 73 L 73 65 L 78 75 L 56 84 Z" fill="rgba(0,0,0,0.2)" />
        </g>

        {/* 2. PLEATED SATIN ROSETTE WITH GOLDEN SCALLOPED EDGE */}
        <g>
          {PLEATS.map((p) => (
            <g key={p.index}>
              <path
                d={p.d}
                fill={`url(#${uid}-pleat)`}
                stroke={theme.pleatDark}
                strokeWidth="0.55"
                strokeLinejoin="round"
              />
              <path d={p.shadowHalf} fill="rgba(0,0,0,0.22)" />
              <path
                d={p.outerArc}
                fill="none"
                stroke="#fde68a"
                strokeWidth="1.1"
                strokeLinecap="round"
              />
            </g>
          ))}
        </g>

        {/* 3. METALLIC GOLD BEZEL RING */}
        <circle
          cx={CX}
          cy={CY}
          r="30.5"
          fill={`url(#${uid}-gold-rim)`}
          stroke="#78350f"
          strokeWidth="0.9"
        />

        {/* 4. WHITE / SILVER SATIN CENTER DISC */}
        <circle
          cx={CX}
          cy={CY}
          r="25.5"
          fill={`url(#${uid}-satin-core)`}
          stroke="#a16207"
          strokeWidth="0.9"
        />

        {/* 5. CENTER KHMER RANK NUMBER */}
        <text
          x={CX}
          y={CY + 11.5}
          textAnchor="middle"
          fill={theme.numColor}
          fontSize="30"
          fontWeight="normal"
          fontFamily="'Khmer OS Muol Light', 'Khmer OS Muol', 'Moulpali', 'Moul', serif"
        >
          {theme.khmerNum}
        </text>
      </svg>
    </div>
  );
};

export default AwardRibbonBadge;
