export const CARD_THEMES = [
  {
    from: '#38bdf8',
    to: '#2563eb',
    shadow: 'rgba(37, 99, 235, 0.28)',
    accent: '#1d4ed8',
    tint: '#eff6ff',
    border: '#bfdbfe'
  },
  {
    from: '#d473b8',
    to: '#8a47a8',
    shadow: 'rgba(138, 71, 168, 0.32)',
    accent: '#7e22ce',
    tint: '#faf5ff',
    border: '#e9d5ff'
  },
  {
    from: '#34d399',
    to: '#059669',
    shadow: 'rgba(5, 150, 105, 0.28)',
    accent: '#047857',
    tint: '#ecfdf5',
    border: '#a7f3d0'
  },
  {
    from: '#fb923c',
    to: '#ea580c',
    shadow: 'rgba(234, 88, 12, 0.28)',
    accent: '#c2410c',
    tint: '#fff7ed',
    border: '#fed7aa'
  },
  {
    from: '#818cf8',
    to: '#4f46e5',
    shadow: 'rgba(79, 70, 229, 0.28)',
    accent: '#4338ca',
    tint: '#eef2ff',
    border: '#c7d2fe'
  },
  {
    from: '#f472b6',
    to: '#db2777',
    shadow: 'rgba(219, 39, 119, 0.28)',
    accent: '#be185d',
    tint: '#fdf2f8',
    border: '#fbcfe8'
  }
];

const hashText = (text = '') => {
  let hash = 0;
  for (let i = 0; i < text.length; i += 1) {
    hash = (hash * 31 + text.charCodeAt(i)) >>> 0;
  }
  return hash;
};

/**
 * Pick a vibrant gradient theme for a student profile card.
 * Female students use vibrant rose/purple/coral tones; male students use vibrant blue/emerald/indigo tones.
 */
export const getStudentCardTheme = (student) => {
  if (!student) return CARD_THEMES[0];
  if (student.gender === 'ស្រី') {
    const femaleThemes = [CARD_THEMES[5], CARD_THEMES[1], CARD_THEMES[3]];
    return femaleThemes[hashText(student.id || student.nameKh) % femaleThemes.length];
  }
  const maleThemes = [CARD_THEMES[0], CARD_THEMES[2], CARD_THEMES[4]];
  return maleThemes[hashText(student.id || student.nameKh) % maleThemes.length];
};

/**
 * Pick a vibrant gradient theme for a teacher/staff card by index or ID.
 */
export const getStaffCardTheme = (staff, index = null) => {
  if (typeof index === 'number') {
    return CARD_THEMES[index % CARD_THEMES.length];
  }
  if (!staff) return CARD_THEMES[0];
  return CARD_THEMES[hashText(staff.id || staff.nameKh) % CARD_THEMES.length];
};
