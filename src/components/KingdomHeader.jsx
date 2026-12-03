import React from 'react';

/**
 * Decorative Cambodian official header flourish (────── • ◆ • ──────)
 * rendered below "ជាតិ សាសនា ព្រះមហាក្សត្រ".
 */
export const KingdomFlourish = ({ color = '#111827', width = 120, margin = '2px auto 0' }) => (
  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', margin, width: `${width}px` }}>
    <svg width={width} height="10" viewBox="0 0 120 10" fill="none">
      <path d="M5 5 H48 M72 5 H115" stroke={color} strokeWidth="1" />
      <polygon points="60,1 64,5 60,9 56,5" fill={color} />
      <circle cx="51" cy="5" r="1.5" fill={color} />
      <circle cx="69" cy="5" r="1.5" fill={color} />
    </svg>
  </div>
);

/**
 * Standard Kingdom of Cambodia motto header block:
 *   ព្រះរាជាណាចក្រកម្ពុជា
 *   ជាតិ សាសនា ព្រះមហាក្សត្រ
 *   ────── • ◆ • ──────
 */
export const KingdomHeader = ({
  titleSize = 14,
  mottoSize = 12.5,
  color = '#111827',
  fontFamily = 'var(--font-formal)',
  lineHeight = 1.4,
  flourishWidth = 120,
  flourishColor,
  style = {}
}) => (
  <div style={{ textAlign: 'center', lineHeight, ...style }}>
    <div style={{ fontFamily, fontSize: `${titleSize}px`, fontWeight: 'normal', color }}>
      ព្រះរាជាណាចក្រកម្ពុជា
    </div>
    <div style={{ fontFamily, fontSize: `${mottoSize}px`, fontWeight: 'normal', color, marginTop: '1px' }}>
      ជាតិ សាសនា ព្រះមហាក្សត្រ
    </div>
    <KingdomFlourish color={flourishColor || color} width={flourishWidth} />
  </div>
);
