import React from 'react';

// =============================================================================
// PRESET GRAPHICS & SVGS (SELF-CONTAINED, HIGH-RESOLUTION, OFFLINE-READY)
// =============================================================================

// 1. Cambodia Royal Coat of Arms / Emblem
export const ROYAL_CREST_SVG = `data:image/svg+xml;utf8,${encodeURIComponent(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 180" width="180" height="180">
  <defs>
    <linearGradient id="goldGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#fff176" />
      <stop offset="50%" stop-color="#f59e0b" />
      <stop offset="100%" stop-color="#b45309" />
    </linearGradient>
  </defs>
  <!-- Crown Top -->
  <path d="M 90 20 L 98 42 L 120 40 L 105 56 L 115 78 L 90 66 L 65 78 L 75 56 L 60 40 L 82 42 Z" fill="url(#goldGrad)" stroke="#78350f" stroke-width="1.5" />
  <circle cx="90" cy="18" r="4" fill="#d97706" />
  <!-- Sacred Sword and Pedestal -->
  <path d="M 87 50 L 93 50 L 93 115 L 87 115 Z" fill="url(#goldGrad)" />
  <ellipse cx="90" cy="115" rx="42" ry="12" fill="url(#goldGrad)" stroke="#78350f" stroke-width="1.5" />
  <ellipse cx="90" cy="122" rx="48" ry="10" fill="url(#goldGrad)" stroke="#78350f" stroke-width="1" />
  <!-- Flanking Royal Wings / Ornaments -->
  <path d="M 45 70 C 25 90 35 125 70 125 C 55 110 50 95 62 82 Z" fill="url(#goldGrad)" opacity="0.9" />
  <path d="M 135 70 C 155 90 145 125 110 125 C 125 110 130 95 118 82 Z" fill="url(#goldGrad)" opacity="0.9" />
  <!-- Sun Rays / Aura -->
  <circle cx="90" cy="80" r="32" fill="none" stroke="url(#goldGrad)" stroke-width="2" stroke-dasharray="4 3" opacity="0.6" />
  <text x="90" y="146" fill="#82101e" font-family="'Khmer OS Siemreap', sans-serif" font-size="10" font-weight="bold" text-anchor="middle">ព្រះរាជាណាចក្រកម្ពុជា</text>
  <text x="90" y="159" fill="#b45309" font-family="'Khmer OS Siemreap', sans-serif" font-size="8" text-anchor="middle">ជាតិ សាសនា ព្រះមហាក្សត្រ</text>
</svg>
`)}`;

// 1b. Cambodian Ministry / Civil Service Flame Emblem (និមិត្តសញ្ញាគោមព្រះអគ្គី រដ្ឋបាលផ្លូវការ)
export const GOVERNMENT_EMBLEM_SVG = `data:image/svg+xml;utf8,${encodeURIComponent(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 190" width="160" height="190">
  <defs>
    <linearGradient id="govGold" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#fef08a" />
      <stop offset="45%" stop-color="#f59e0b" />
      <stop offset="85%" stop-color="#d97706" />
      <stop offset="100%" stop-color="#9a3412" />
    </linearGradient>
    <radialGradient id="sunGlow" cx="50%" cy="45%" r="50%">
      <stop offset="0%" stop-color="#fbbf24" stop-opacity="0.95" />
      <stop offset="60%" stop-color="#f97316" stop-opacity="0.85" />
      <stop offset="100%" stop-color="#c2410c" stop-opacity="0.4" />
    </radialGradient>
  </defs>

  <!-- Pointed Radiating Sunburst Rays (Aura behind the sacred urn) -->
  <g stroke="#ea580c" stroke-width="1.2" opacity="0.95">
    <path d="M 80 10 L 84 32 L 95 14 L 92 35 L 109 23 L 99 43 L 121 37 L 105 53 L 129 55 L 109 67 L 132 75 L 110 82 L 130 96 L 107 98 L 122 115 L 100 110 L 109 130 L 91 120 L 92 140 L 80 126 L 68 140 L 69 120 L 51 130 L 60 110 L 38 115 L 53 98 L 30 96 L 50 82 L 28 75 L 51 67 L 31 55 L 55 53 L 39 37 L 61 43 L 51 23 L 68 35 L 65 14 L 76 32 Z" fill="url(#sunGlow)" />
  </g>

  <!-- Sacred Urn Base -->
  <path d="M 58 135 L 102 135 L 96 148 L 64 148 Z" fill="url(#govGold)" stroke="#7c2d12" stroke-width="1.2" />
  <ellipse cx="80" cy="148" rx="24" ry="5" fill="url(#govGold)" stroke="#7c2d12" stroke-width="1.2" />
  <ellipse cx="80" cy="135" rx="16" ry="4" fill="#fed7aa" stroke="#7c2d12" stroke-width="1" />

  <!-- Urn Body (ក្អមមាស/គោម) -->
  <path d="M 64 135 C 50 118 52 92 65 78 C 72 70 88 70 95 78 C 108 92 110 118 96 135 Z" fill="url(#govGold)" stroke="#7c2d12" stroke-width="1.4" />

  <!-- Urn Neck Rings -->
  <ellipse cx="80" cy="78" rx="14" ry="4" fill="#fef08a" stroke="#7c2d12" stroke-width="1" />
  <ellipse cx="80" cy="74" rx="11" ry="3.5" fill="url(#govGold)" stroke="#7c2d12" stroke-width="1" />

  <!-- Sacred Flame / Wisdom (ព្រះអគ្គី) -->
  <path d="M 80 38 C 72 50 75 62 80 72 C 85 62 88 50 80 38 Z" fill="#fef08a" stroke="#ea580c" stroke-width="1.2" />
  <path d="M 80 46 C 76 54 77 62 80 68 C 83 62 84 54 80 46 Z" fill="#ea580c" opacity="0.85" />
  <circle cx="80" cy="36" r="3" fill="#fef08a" stroke="#ea580c" stroke-width="1" />

  <!-- Flanking Laurels -->
  <g fill="url(#govGold)" stroke="#7c2d12" stroke-width="0.8">
    <path d="M 52 80 C 44 85 45 95 53 92 C 50 86 51 82 52 80 Z" />
    <path d="M 48 95 C 40 101 42 111 50 107 C 47 101 48 97 48 95 Z" />
    <path d="M 46 112 C 40 118 43 128 50 123 C 47 118 47 114 46 112 Z" />
    <path d="M 108 80 C 116 85 115 95 107 92 C 110 86 109 82 108 80 Z" />
    <path d="M 112 95 C 120 101 118 111 110 107 C 113 101 112 97 112 95 Z" />
    <path d="M 114 112 C 120 118 117 128 110 123 C 113 118 113 114 114 112 Z" />
  </g>

  <!-- Bottom Ribbon / Pedestal -->
  <path d="M 46 156 L 114 156 L 118 168 L 104 165 L 80 166 L 56 165 L 42 168 Z" fill="#c2410c" stroke="#7c2d12" stroke-width="1" />
  <path d="M 48 158 L 112 158 L 108 164 L 52 164 Z" fill="url(#govGold)" />
  <text x="80" y="163" fill="#7c2d12" font-family="'Khmer OS Siemreap', sans-serif" font-size="5" font-weight="bold" text-anchor="middle">ក្រសួងមុខងារសាធារណៈ</text>
</svg>
`)}`;

// 2. Official Circular Red School Stamp
export const STAMP_SVG = `data:image/svg+xml;utf8,${encodeURIComponent(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160" width="160" height="160">
  <circle cx="80" cy="80" r="74" fill="none" stroke="#d32f2f" stroke-width="4" stroke-dasharray="8 3" opacity="0.9" />
  <circle cx="80" cy="80" r="66" fill="none" stroke="#d32f2f" stroke-width="2.5" opacity="0.95" />
  <circle cx="80" cy="80" r="42" fill="none" stroke="#d32f2f" stroke-width="2" opacity="0.85" />
  <path id="curve-circle" d="M 28 80 A 52 52 0 1 1 132 80" fill="none" />
  <text fill="#d32f2f" font-family="'Khmer OS Siemreap', 'Siemreap', sans-serif" font-size="11" font-weight="bold">
    <textPath href="#curve-circle" startOffset="50%" text-anchor="middle">សាលាបឋមសិក្សាបុស្សធំ</textPath>
  </text>
  <text x="80" y="84" fill="#d32f2f" font-family="'Khmer OS Siemreap', 'Siemreap', sans-serif" font-size="13" font-weight="900" text-anchor="middle">នាយកសាលា</text>
  <text x="80" y="100" fill="#d32f2f" font-size="10" text-anchor="middle">★ ★ ★</text>
  <path d="M 45 125 Q 80 145 115 125" fill="none" stroke="#d32f2f" stroke-width="1.8" />
  <text x="80" y="122" fill="#d32f2f" font-family="'Khmer OS Siemreap', sans-serif" font-size="8.5" text-anchor="middle">ខេត្តសៀមរាប</text>
</svg>
`)}`;

// 3. Gold Honor Medal with Ribbon
export const GOLD_MEDAL_SVG = `data:image/svg+xml;utf8,${encodeURIComponent(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 140 180" width="140" height="180">
  <defs>
    <linearGradient id="mGold" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#fef08a" />
      <stop offset="50%" stop-color="#eab308" />
      <stop offset="100%" stop-color="#ca8a04" />
    </linearGradient>
  </defs>
  <!-- Ribbons -->
  <path d="M 52 20 L 32 105 L 56 95 L 70 115 L 62 20 Z" fill="#dc2626" />
  <path d="M 88 20 L 108 105 L 84 95 L 70 115 L 78 20 Z" fill="#1d4ed8" />
  <path d="M 64 20 L 76 20 L 74 105 L 66 105 Z" fill="#ffffff" opacity="0.8" />
  <!-- Medal Disc -->
  <circle cx="70" cy="115" r="42" fill="url(#mGold)" stroke="#a16207" stroke-width="3" filter="drop-shadow(0 4px 6px rgba(0,0,0,0.25))" />
  <circle cx="70" cy="115" r="34" fill="none" stroke="#fef08a" stroke-width="2" stroke-dasharray="3 2" />
  <text x="70" y="127" fill="#78350f" font-family="'Khmer OS Siemreap', sans-serif" font-size="32" font-weight="900" text-anchor="middle">១</text>
  <text x="70" y="94" fill="#a16207" font-size="10" text-anchor="middle">★</text>
</svg>
`)}`;

// 4. Golden Trophy Cup
export const GOLD_TROPHY_SVG = `data:image/svg+xml;utf8,${encodeURIComponent(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 180" width="160" height="180">
  <defs>
    <linearGradient id="tGold" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#fef9c3" />
      <stop offset="40%" stop-color="#f59e0b" />
      <stop offset="100%" stop-color="#b45309" />
    </linearGradient>
  </defs>
  <!-- Cup Handles -->
  <path d="M 46 45 C 18 45 18 85 46 95" fill="none" stroke="url(#tGold)" stroke-width="7" stroke-linecap="round" />
  <path d="M 114 45 C 142 45 142 85 114 95" fill="none" stroke="url(#tGold)" stroke-width="7" stroke-linecap="round" />
  <!-- Main Cup -->
  <path d="M 44 35 Q 80 32 116 35 L 108 92 Q 80 115 52 92 Z" fill="url(#tGold)" stroke="#78350f" stroke-width="2" />
  <!-- Stem -->
  <path d="M 72 108 L 88 108 L 86 138 L 74 138 Z" fill="url(#tGold)" />
  <!-- Base Pedestal -->
  <path d="M 50 138 L 110 138 L 116 160 L 44 160 Z" fill="#1e293b" stroke="#78350f" stroke-width="2" />
  <!-- Gold Plaque on Base -->
  <rect x="58" y="143" width="44" height="12" rx="2" fill="url(#tGold)" />
  <text x="80" y="152" fill="#78350f" font-family="'Khmer OS Siemreap', sans-serif" font-size="7.5" font-weight="bold" text-anchor="middle">ឆ្នើម</text>
  <!-- Star on Cup -->
  <polygon points="80,50 83,60 93,60 85,66 88,76 80,70 72,76 75,66 67,60 77,60" fill="#ffffff" opacity="0.9" />
</svg>
`)}`;

// 5. Khmer Floral Laurel Wreath / Garland
export const LAUREL_SVG = `data:image/svg+xml;utf8,${encodeURIComponent(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 120" width="200" height="120">
  <defs>
    <linearGradient id="lGold" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#fef08a" />
      <stop offset="60%" stop-color="#d97706" />
      <stop offset="100%" stop-color="#92400e" />
    </linearGradient>
  </defs>
  <g fill="url(#lGold)" stroke="#78350f" stroke-width="0.8">
    <!-- Left Branch -->
    <path d="M 100 105 C 50 100 20 65 30 25 C 32 38 42 48 48 40 C 52 32 45 22 42 18 C 50 25 60 28 64 20 C 68 32 60 45 72 45 C 80 45 82 30 88 24 C 88 38 82 58 92 68 C 96 72 100 85 100 105 Z" opacity="0.9" />
    <!-- Right Branch -->
    <path d="M 100 105 C 150 100 180 65 170 25 C 168 38 158 48 152 40 C 148 32 155 22 158 18 C 150 25 140 28 136 20 C 132 32 140 45 128 45 C 120 45 118 30 112 24 C 112 38 118 58 108 68 C 104 72 100 85 100 105 Z" opacity="0.9" />
    <!-- Center Ribbon Bow -->
    <circle cx="100" cy="104" r="7" fill="#dc2626" />
    <path d="M 94 104 C 85 112 75 118 72 118 C 76 112 85 106 93 103 Z" fill="#dc2626" />
    <path d="M 106 104 C 115 112 125 118 128 118 C 124 112 115 106 107 103 Z" fill="#dc2626" />
  </g>
</svg>
`)}`;

// 6. School Logo Badge A+ Bos Thom
export const SCHOOL_BADGE_SVG = `data:image/svg+xml;utf8,${encodeURIComponent(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 140 140" width="140" height="140">
  <defs>
    <radialGradient id="badgeBlue" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#1e40af" />
      <stop offset="100%" stop-color="#0f172a" />
    </radialGradient>
  </defs>
  <circle cx="70" cy="70" r="66" fill="url(#badgeBlue)" stroke="#f59e0b" stroke-width="4" filter="drop-shadow(0 4px 8px rgba(0,0,0,0.3))" />
  <circle cx="70" cy="70" r="58" fill="none" stroke="#f59e0b" stroke-width="1.5" stroke-dasharray="4 2" />
  <text x="70" y="66" fill="#ffffff" font-family="'Khmer OS Siemreap', sans-serif" font-size="34" font-weight="900" text-anchor="middle">A<tspan fill="#f59e0b">+</tspan></text>
  <text x="70" y="92" fill="#fef08a" font-family="'Khmer OS Siemreap', sans-serif" font-size="12" font-weight="bold" text-anchor="middle">បុស្សធំ</text>
  <text x="70" y="108" fill="#93c5fd" font-size="8" text-anchor="middle">★ ★ ★ ★ ★</text>
</svg>
`)}`;

// 7. Official Approval Stamp
export const APPROVED_STAMP_SVG = `data:image/svg+xml;utf8,${encodeURIComponent(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 80" width="160" height="80">
  <rect x="5" y="5" width="150" height="70" rx="8" fill="none" stroke="#16a34a" stroke-width="3" stroke-dasharray="7 3" opacity="0.9" />
  <rect x="10" y="10" width="140" height="60" rx="6" fill="none" stroke="#16a34a" stroke-width="1.5" opacity="0.95" />
  <text x="80" y="34" fill="#16a34a" font-family="'Khmer OS Siemreap', sans-serif" font-size="14" font-weight="900" text-anchor="middle">បានពិនិត្យ និងឯកភាព</text>
  <text x="80" y="52" fill="#16a34a" font-family="'Khmer OS Siemreap', sans-serif" font-size="11" font-weight="bold" text-anchor="middle">APPROVED</text>
  <text x="80" y="64" fill="#16a34a" font-size="8" text-anchor="middle">★★★★★</text>
</svg>
`)}`;

// Preset list for easy UI mapping
export const PRESET_GRAPHICS = [
  {
    id: 'school-badge',
    name: 'ឡូហ្គោសាលា A+ បុស្សធំ',
    category: 'ឡូហ្គោ',
    width: 110,
    height: 110,
    src: SCHOOL_BADGE_SVG
  },
  {
    id: 'cambodia-emblem',
    name: 'ព្រះរាជសញ្ញាកម្ពុជា',
    category: 'រាជសញ្ញា',
    width: 140,
    height: 140,
    src: ROYAL_CREST_SVG
  },
  {
    id: 'gov-emblem',
    name: 'សញ្ញាព្រះអគ្គី ក្រសួងមុខងារសាធារណៈ/រដ្ឋបាល',
    category: 'រដ្ឋបាល',
    width: 85,
    height: 100,
    src: GOVERNMENT_EMBLEM_SVG
  },
  {
    id: 'school-stamp',
    name: 'ត្រាក្រហមផ្លូវការសាលា',
    category: 'ត្រា',
    width: 125,
    height: 125,
    src: STAMP_SVG
  },
  {
    id: 'gold-medal',
    name: 'មេដាយមាសកិត្តិយស លេខ១',
    category: 'រង្វាន់',
    width: 105,
    height: 135,
    src: GOLD_MEDAL_SVG
  },
  {
    id: 'gold-trophy',
    name: 'ពានរង្វាន់មាសឆ្នើម',
    category: 'រង្វាន់',
    width: 120,
    height: 135,
    src: GOLD_TROPHY_SVG
  },
  {
    id: 'khmer-laurel',
    name: 'ក្បាច់កម្រងផ្កាខ្មែររចនា',
    category: 'ក្បាច់រចនា',
    width: 180,
    height: 100,
    src: LAUREL_SVG
  },
  {
    id: 'approved-stamp',
    name: 'ត្រាពិនិត្យ និងឯកភាព',
    category: 'ត្រា',
    width: 145,
    height: 72,
    src: APPROVED_STAMP_SVG
  }
];

// =============================================================================
// FRAME / BORDER STYLES
// =============================================================================
export const FRAME_STYLES = [
  {
    id: 'custom',
    name: '📁 ស៊ុមផ្ទាល់ខ្លួនពីកុំព្យូទ័រ (Custom Frame Image)',
    desc: 'រូបភាពស៊ុម PNG/JPG ផ្ទាល់ខ្លួនដែលបានបញ្ចូលពីកុំព្យូទ័រ',
    defaultColor: '#d4af37'
  },
  {
    id: 'royal-gold',
    name: 'ស៊ុមរាជវាំងក្បាច់មាស (Royal Gold)',
    desc: 'ស៊ុមខ្មៅរឹងមាំ គែមខាងក្នុងពណ៌មាស និងមានក្បាច់ជ្រុង ៤',
    defaultColor: '#d4af37'
  },
  {
    id: 'certificate-ornate',
    name: 'ស៊ុមប័ណ្ណសរសើរបុរាណ (Certificate Ornate)',
    desc: 'ស៊ុមបន្ទាត់ទ្វេពណ៌សំរឹទ្ធ បន្ទាត់ដាច់ក្រហម និងក្បាច់ជ្រុង',
    defaultColor: '#b78103'
  },
  {
    id: 'double',
    name: 'ស៊ុមខ្សែគូទ្វេដិត (Double Border)',
    desc: 'ស៊ុមបន្ទាត់ទ្វេស្មើបែបផ្លូវការ រៀបចំងាយស្រួល',
    defaultColor: '#82101e'
  },
  {
    id: 'dashed',
    name: 'ស៊ុមបន្ទាត់ដាច់រចនា (Dashed Inset)',
    desc: 'ស៊ុមរឹងខាងក្រៅ បន្ទាត់ដាច់ខាងក្នុង សោភ័ណភាពស្រាល',
    defaultColor: '#1565c0'
  },
  {
    id: 'modern',
    name: 'ស៊ុមសម័យទំនើបស្អាត (Modern Clean)',
    desc: 'ស៊ុមទោលគែមមូលកោងស្រាល សម័យថ្មី Minimalist',
    defaultColor: '#2b579a'
  },
  {
    id: 'none',
    name: 'គ្មានស៊ុម (No Frame)',
    desc: 'គ្មានបន្ទាត់ស៊ុមជុំវិញទំព័រ',
    defaultColor: 'transparent'
  }
];

// =============================================================================
// PAPER SIZES & DIMENSIONS HELPER
// =============================================================================
export const getCanvasDimensions = (paperSize = 'a4', orientation = 'portrait') => {
  const isLandscape = orientation === 'landscape';

  if (paperSize === 'idcard') {
    return isLandscape
      ? { width: '480px', minHeight: '320px', isPx: true, widthNum: 480, heightNum: 320, label: 'កាតសិស្ស ផ្ដេក (480x320px)' }
      : { width: '320px', minHeight: '480px', isPx: true, widthNum: 320, heightNum: 480, label: 'កាតសិស្ស បញ្ឈរ (320x480px)' };
  }

  if (paperSize === 'a5') {
    return isLandscape
      ? { width: '210mm', minHeight: '148mm', isPx: false, widthMm: 210, heightMm: 148, label: 'ក្រដាស A5 ផ្ដេក (210 × 148 mm)' }
      : { width: '148mm', minHeight: '210mm', isPx: false, widthMm: 148, heightMm: 210, label: 'ក្រដាស A5 បញ្ឈរ (148 × 210 mm)' };
  }

  // Default A4
  return isLandscape
    ? { width: '297mm', minHeight: '210mm', isPx: false, widthMm: 297, heightMm: 210, label: 'ក្រដាស A4 ផ្ដេក (297 × 210 mm)' }
    : { width: '210mm', minHeight: '297mm', isPx: false, widthMm: 210, heightMm: 297, label: 'ក្រដាស A4 បញ្ឈរ (210 × 297 mm)' };
};

// =============================================================================
// REUSABLE FRAME OVERLAY COMPONENT
// =============================================================================
export const FrameOverlay = ({
  frameStyle = 'royal-gold',
  frameColor = '#d4af37',
  frameThickness = 4,
  inset = '8mm',
  customFrameImage = null,
  frameOpacity = 1
}) => {
  if (frameStyle === 'none') return null;

  // Custom frame uploaded from computer
  if (frameStyle === 'custom') {
    if (!customFrameImage) return null;
    return (
      <div
        style={{
          position: 'absolute',
          inset: inset ?? '0mm',
          pointerEvents: 'none',
          zIndex: 1,
          opacity: frameOpacity ?? 1,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          overflow: 'hidden'
        }}
      >
        <img
          src={customFrameImage}
          alt="Custom Frame Border"
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'fill',
            display: 'block',
            pointerEvents: 'none'
          }}
        />
      </div>
    );
  }

  if (frameStyle === 'royal-gold' || frameStyle === 'ornate' || !frameStyle) {
    return (
      <div
        style={{
          position: 'absolute',
          inset: inset,
          border: `${frameThickness}px solid #1a1a1a`,
          pointerEvents: 'none',
          zIndex: 1
        }}
      >
        <div
          style={{
            position: 'absolute',
            inset: '3mm',
            border: `2px solid ${frameColor || '#d4af37'}`,
            pointerEvents: 'none'
          }}
        />
        {/* Ornate Corner Brackets */}
        <div style={{ position: 'absolute', top: 0, left: 0, width: '32px', height: '32px', borderTop: `5px solid ${frameColor || '#d4af37'}`, borderLeft: `5px solid ${frameColor || '#d4af37'}` }} />
        <div style={{ position: 'absolute', top: 0, right: 0, width: '32px', height: '32px', borderTop: `5px solid ${frameColor || '#d4af37'}`, borderRight: `5px solid ${frameColor || '#d4af37'}` }} />
        <div style={{ position: 'absolute', bottom: 0, left: 0, width: '32px', height: '32px', borderBottom: `5px solid ${frameColor || '#d4af37'}`, borderLeft: `5px solid ${frameColor || '#d4af37'}` }} />
        <div style={{ position: 'absolute', bottom: 0, right: 0, width: '32px', height: '32px', borderBottom: `5px solid ${frameColor || '#d4af37'}`, borderRight: `5px solid ${frameColor || '#d4af37'}` }} />
      </div>
    );
  }

  if (frameStyle === 'certificate-ornate' || frameStyle === 'certificate') {
    return (
      <div
        style={{
          position: 'absolute',
          inset: inset,
          border: `${Math.max(4, frameThickness + 2)}px double ${frameColor || '#b78103'}`,
          pointerEvents: 'none',
          zIndex: 1
        }}
      >
        <div
          style={{
            position: 'absolute',
            inset: '3mm',
            border: '1.5px dashed #82101e',
            pointerEvents: 'none'
          }}
        />
        <div style={{ position: 'absolute', top: 0, left: 0, width: '28px', height: '28px', borderTop: '4px solid #82101e', borderLeft: '4px solid #82101e' }} />
        <div style={{ position: 'absolute', top: 0, right: 0, width: '28px', height: '28px', borderTop: '4px solid #82101e', borderRight: '4px solid #82101e' }} />
        <div style={{ position: 'absolute', bottom: 0, left: 0, width: '28px', height: '28px', borderBottom: '4px solid #82101e', borderLeft: '4px solid #82101e' }} />
        <div style={{ position: 'absolute', bottom: 0, right: 0, width: '28px', height: '28px', borderBottom: '4px solid #82101e', borderRight: '4px solid #82101e' }} />
      </div>
    );
  }

  if (frameStyle === 'double') {
    return (
      <div
        style={{
          position: 'absolute',
          inset: inset,
          border: `${Math.max(4, frameThickness + 2)}px double ${frameColor || '#82101e'}`,
          pointerEvents: 'none',
          zIndex: 1
        }}
      />
    );
  }

  if (frameStyle === 'dashed') {
    return (
      <div
        style={{
          position: 'absolute',
          inset: inset,
          border: `2px solid ${frameColor || '#1565c0'}`,
          pointerEvents: 'none',
          zIndex: 1
        }}
      >
        <div
          style={{
            position: 'absolute',
            inset: '3mm',
            border: `${frameThickness}px dashed ${frameColor || '#1565c0'}`,
            pointerEvents: 'none'
          }}
        />
      </div>
    );
  }

  if (frameStyle === 'modern') {
    return (
      <div
        style={{
          position: 'absolute',
          inset: inset,
          border: `${frameThickness}px solid ${frameColor || '#2b579a'}`,
          borderRadius: '10px',
          boxShadow: `inset 0 0 0 2px ${frameColor || '#2b579a'}20`,
          pointerEvents: 'none',
          zIndex: 1
        }}
      />
    );
  }

  return null;
};

// =============================================================================
// TEXT SHADOW CALCULATOR (ស្រមោលអក្សរ & ទិសដៅ)
// =============================================================================
export const computeTextShadow = (el) => {
  if (!el || !el.shadowEnabled) return 'none';

  const distance = typeof el.shadowDistance === 'number' ? el.shadowDistance : 3;
  const blur = typeof el.shadowBlur === 'number' ? el.shadowBlur : 3;
  const opacity = typeof el.shadowOpacity === 'number' ? el.shadowOpacity : 0.55;
  const color = el.shadowColor || '#000000';
  const direction = el.shadowDirection || 'bottom-right';

  let x = distance;
  let y = distance;

  switch (direction) {
    case 'bottom-right':
      x = distance;
      y = distance;
      break;
    case 'bottom':
      x = 0;
      y = distance;
      break;
    case 'bottom-left':
      x = -distance;
      y = distance;
      break;
    case 'top-right':
      x = distance;
      y = -distance;
      break;
    case 'top-left':
      x = -distance;
      y = -distance;
      break;
    case 'top':
      x = 0;
      y = -distance;
      break;
    case 'right':
      x = distance;
      y = 0;
      break;
    case 'left':
      x = -distance;
      y = 0;
      break;
    case 'glow':
      x = 0;
      y = 0;
      break;
    default:
      x = distance;
      y = distance;
  }

  // Convert hex to rgba with opacity
  let rgbaColor = color;
  if (color.startsWith('#')) {
    let hex = color.replace('#', '');
    if (hex.length === 3) {
      hex = hex.split('').map((c) => c + c).join('');
    }
    if (hex.length === 6) {
      const r = parseInt(hex.substring(0, 2), 16);
      const g = parseInt(hex.substring(2, 4), 16);
      const b = parseInt(hex.substring(4, 6), 16);
      rgbaColor = `rgba(${r}, ${g}, ${b}, ${opacity})`;
    }
  }

  const finalBlur = direction === 'glow' ? Math.max(blur, distance * 2) : blur;
  return `${x}px ${y}px ${finalBlur}px ${rgbaColor}`;
};

// =============================================================================
// SVG DROP SHADOW CALCULATOR FOR CURVED TEXT
// =============================================================================
export const getSvgDropShadow = (el) => {
  if (!el || !el.shadowEnabled) return undefined;
  const distance = typeof el.shadowDistance === 'number' ? el.shadowDistance : 3;
  const blur = typeof el.shadowBlur === 'number' ? el.shadowBlur : 3;
  const opacity = typeof el.shadowOpacity === 'number' ? el.shadowOpacity : 0.55;
  const color = el.shadowColor || '#000000';
  const direction = el.shadowDirection || 'bottom-right';

  let x = distance;
  let y = distance;
  switch (direction) {
    case 'bottom-right': x = distance; y = distance; break;
    case 'bottom': x = 0; y = distance; break;
    case 'bottom-left': x = -distance; y = distance; break;
    case 'top-right': x = distance; y = -distance; break;
    case 'top-left': x = -distance; y = -distance; break;
    case 'top': x = 0; y = -distance; break;
    case 'right': x = distance; y = 0; break;
    case 'left': x = -distance; y = 0; break;
    case 'glow': x = 0; y = 0; break;
    default: x = distance; y = distance;
  }

  let rgbaColor = color;
  if (color.startsWith('#')) {
    let hex = color.replace('#', '');
    if (hex.length === 3) hex = hex.split('').map((c) => c + c).join('');
    if (hex.length === 6) {
      const r = parseInt(hex.substring(0, 2), 16);
      const g = parseInt(hex.substring(2, 4), 16);
      const b = parseInt(hex.substring(4, 6), 16);
      rgbaColor = `rgba(${r}, ${g}, ${b}, ${opacity})`;
    }
  }

  const finalBlur = direction === 'glow' ? Math.max(blur, distance * 2) : blur;
  return `drop-shadow(${x}px ${y}px ${finalBlur}px ${rgbaColor})`;
};

// =============================================================================
// CURVED TEXT COMPONENT (អក្សរកោង SVG TEXTPATH)
// =============================================================================
export const CurvedText = ({
  id,
  text,
  width = 340,
  fontSize = 18,
  fontFamily = "'Khmer OS Siemreap', 'Siemreap', sans-serif",
  fontWeight = 700,
  fontStyle = 'normal',
  textDecoration = 'none',
  fill = '#111827',
  curveAmount = 35,
  curveDirection = 'up',
  shadow = undefined
}) => {
  const safeWidth = Math.max(160, width);
  const safeCurve = Math.max(5, curveAmount);
  const svgHeight = Math.max(65, safeCurve + fontSize * 1.8 + 20);
  const pathId = `curve-path-${id}`;

  let pathD = '';
  if (curveDirection === 'up') {
    const startY = svgHeight - 12;
    const ctrlY = startY - 2 * safeCurve;
    pathD = `M 15,${startY} Q ${safeWidth / 2},${ctrlY} ${safeWidth - 15},${startY}`;
  } else {
    const startY = fontSize + 12;
    const ctrlY = startY + 2 * safeCurve;
    pathD = `M 15,${startY} Q ${safeWidth / 2},${ctrlY} ${safeWidth - 15},${startY}`;
  }

  return (
    <svg
      width="100%"
      height={svgHeight}
      viewBox={`0 0 ${safeWidth} ${svgHeight}`}
      style={{ overflow: 'visible', display: 'block' }}
    >
      <defs>
        <path id={pathId} d={pathD} fill="none" />
      </defs>
      <text
        fontFamily={fontFamily}
        fontSize={`${fontSize}px`}
        fontWeight={fontWeight}
        fontStyle={fontStyle}
        textDecoration={textDecoration}
        fill={fill}
        style={{
          filter: shadow
        }}
      >
        <textPath href={`#${pathId}`} startOffset="50%" textAnchor="middle">
          {text}
        </textPath>
      </text>
    </svg>
  );
};

