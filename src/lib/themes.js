// Nexo themes for the new design: a theme is only tokens (colour, type, shape, imagery).
// Components read them as CSS variables (--t-*), so every screen works with every theme.
// Photos: Natalie Kinnear on Unsplash (daisies), Henry Be (poppies, CC0).

export const THEMES = {
  sage: {
    name: 'Sage', description: 'Fresh green with a dark menu',
    bg: '#F1F2EC', surface: '#FFFFFF', surface2: '#F4F5F0', ink: '#131A15', ink2: '#38423B', muted: '#58625A', line: '#E7E9E1',
    primary: '#131A15', onPrimary: '#FFFFFF',
    tint1: '#E8F2DC', tint1Ink: '#2C5520', tint2: '#F4F5F0', tint2Ink: '#38423B',
    data: '#6B8F58', dataHi: '#16231B', danger: '#B4361A', dangerSoft: '#FDEBE6', good: '#2F7A3E', goodSoft: '#E4F2E2',
    hero: '#CFE8B8', heroInk: '#131A15', heroMuted: '#3A522E', heroPanel: 'transparent', bar2: '#FFFFFF', heroBtn: '#131A15', onHeroBtn: '#FFFFFF',
    illus: '#B5DB98',
    meshA: '#CFE8B8', meshB: '#EAF4DF', meshC: '#FFFFFF', meshBase: '#E8F2DC',
    side: '#16231B', sideInk: 'rgba(255,255,255,.78)', sideMuted: 'rgba(255,255,255,.6)', sideActive: '#CFE8B8', onSideActive: '#131A15',
    fontDisplay: "'Hanken Grotesk', sans-serif", displayWeight: 700, fontBody: "'Hanken Grotesk', sans-serif",
    rL: '24px', rM: '16px', rBtn: '14px', cardBorder: 'transparent',
  },
  'daylight-butter': {
    name: 'Daylight · Butter', description: 'Soft yellow and sky blue, daisy photo',
    bg: '#F7F7F4', surface: '#FFFFFF', surface2: '#ECECE7', ink: '#15171A', ink2: '#3A3D43', muted: '#5D6168', line: '#ECECE7',
    primary: '#15171A', onPrimary: '#FFFFFF',
    tint1: '#FFF4C9', tint1Ink: '#6E5A0E', tint2: '#E3F1F9', tint2Ink: '#245A78',
    data: '#3F7FA3', dataHi: '#15171A', danger: '#B0341A', dangerSoft: '#FCE8E3', good: '#2F7A3E', goodSoft: '#E4F2E2',
    hero: "#DCEFF8 url('/themes/butter-today.jpg') center 62% / cover", heroInk: '#15171A', heroMuted: '#3A3D43', heroPanel: 'rgba(255,255,255,.74)', bar2: '#3F7FA3', heroBtn: '#15171A', onHeroBtn: '#FFFFFF',
    illus: '#9FD3EE',
    meshA: '#9FD3EE', meshB: '#F6DE6C', meshC: '#FFFBE6', meshBase: '#DCEFF8',
    side: '#FFFFFF', sideInk: '#3A3D43', sideMuted: '#5D6168', sideActive: '#15171A', onSideActive: '#FFFFFF',
    fontDisplay: "'Albert Sans', sans-serif", displayWeight: 300, fontBody: "'Albert Sans', sans-serif",
    rL: '28px', rM: '20px', rBtn: '999px', cardBorder: 'transparent',
  },
  'daylight-peach': {
    name: 'Daylight · Peach', description: 'Peach and soft green, poppy photo',
    bg: '#F7F7F4', surface: '#FFFFFF', surface2: '#ECECE7', ink: '#15171A', ink2: '#3A3D43', muted: '#5D6168', line: '#ECECE7',
    primary: '#15171A', onPrimary: '#FFFFFF',
    tint1: '#FCE6D6', tint1Ink: '#7A3D17', tint2: '#E8F1E0', tint2Ink: '#3D5E2E',
    data: '#5B8749', dataHi: '#15171A', danger: '#B0341A', dangerSoft: '#FCE8E3', good: '#2F7A3E', goodSoft: '#E4F2E2',
    hero: "#EDF3E5 url('/themes/peach-today.jpg') center 70% / cover", heroInk: '#15171A', heroMuted: '#3A3D43', heroPanel: 'rgba(255,255,255,.74)', bar2: '#5B8749', heroBtn: '#15171A', onHeroBtn: '#FFFFFF',
    illus: '#F6B993',
    meshA: '#C3DAB6', meshB: '#F6B993', meshC: '#FFF6EF', meshBase: '#EDF3E5',
    side: '#FFFFFF', sideInk: '#3A3D43', sideMuted: '#5D6168', sideActive: '#15171A', onSideActive: '#FFFFFF',
    fontDisplay: "'Albert Sans', sans-serif", displayWeight: 300, fontBody: "'Albert Sans', sans-serif",
    rL: '28px', rM: '20px', rBtn: '999px', cardBorder: 'transparent',
  },
  slate: {
    name: 'Slate', description: 'Neutral greys with one calm teal accent',
    bg: '#F3F4F6', surface: '#FFFFFF', surface2: '#ECEEF1', ink: '#14171C', ink2: '#353B45', muted: '#59606B', line: '#E4E7EB',
    primary: '#1E6B66', onPrimary: '#FFFFFF',
    tint1: '#DFEFEC', tint1Ink: '#1C5450', tint2: '#EDF0F3', tint2Ink: '#353B45',
    data: '#2E7F78', dataHi: '#14171C', danger: '#B3361F', dangerSoft: '#FBEAE6', good: '#2F7A3E', goodSoft: '#E4F2E2',
    hero: '#DCEDEA', heroInk: '#14171C', heroMuted: '#34504D', heroPanel: 'transparent', bar2: '#2E7F78', heroBtn: '#1E6B66', onHeroBtn: '#FFFFFF',
    illus: '#A9D8D1',
    meshA: '#CBE5E0', meshB: '#ECEFF2', meshC: '#FFFFFF', meshBase: '#E8F1EF',
    side: '#FFFFFF', sideInk: '#353B45', sideMuted: '#59606B', sideActive: '#1E6B66', onSideActive: '#FFFFFF',
    fontDisplay: "'Manrope', sans-serif", displayWeight: 600, fontBody: "'Manrope', sans-serif",
    rL: '20px', rM: '14px', rBtn: '12px', cardBorder: '#E4E7EB',
  },
};

export const DEFAULT_THEME = 'sage';

// Font pairs, chosen separately from the colours. 'theme' keeps the pair that comes with the colour theme.
export const FONTS = {
  theme: { name: 'Match the colours', description: 'Each colour theme brings its own fonts' },
  hanken: { name: 'Hanken Grotesk', description: 'Bold and compact', fontDisplay: "'Hanken Grotesk', sans-serif", displayWeight: 700, fontBody: "'Hanken Grotesk', sans-serif" },
  albert: { name: 'Albert Sans', description: 'Light, airy headings', fontDisplay: "'Albert Sans', sans-serif", displayWeight: 300, fontBody: "'Albert Sans', sans-serif" },
  manrope: { name: 'Manrope', description: 'Neutral and calm', fontDisplay: "'Manrope', sans-serif", displayWeight: 600, fontBody: "'Manrope', sans-serif" },
  onest: { name: 'Onest', description: 'Firm and modern', fontDisplay: "'Onest', sans-serif", displayWeight: 600, fontBody: "'Onest', sans-serif" },
  urbanist: { name: 'Urbanist', description: 'Thin and geometric', fontDisplay: "'Urbanist', sans-serif", displayWeight: 300, fontBody: "'Urbanist', sans-serif" },
  bricolage: { name: 'Bricolage + Jakarta', description: 'The original Nexo pair', fontDisplay: "'Bricolage Grotesque', sans-serif", displayWeight: 600, fontBody: "'Plus Jakarta Sans', sans-serif" },
};
export const DEFAULT_FONT = 'theme';

// Colours of one theme with the fonts of the chosen pair.
export function resolveTheme(themeId, fontId) {
  const t = THEMES[themeId] || THEMES[DEFAULT_THEME];
  const f = FONTS[fontId];
  return f && f.fontBody ? { ...t, fontDisplay: f.fontDisplay, displayWeight: f.displayWeight, fontBody: f.fontBody } : t;
}

// The theme as inline CSS variables for the app root: { '--t-bg': '#F1F2EC', '--t-tint1-ink': … }.
export function themeVars(id, fontId) {
  const t = resolveTheme(id, fontId);
  return Object.fromEntries(Object.entries(t)
    .filter(([k]) => k !== 'name' && k !== 'description')
    .map(([k, v]) => [`--t-${k.replace(/[A-Z]/g, m => '-' + m.toLowerCase())}`, String(v)]));
}
