export const colors = {
  bg: '#0F1A14',
  panel: '#17271E',
  panelAlt: '#1F3528',
  accent: '#7BD65A',
  accentDim: '#4E8F38',
  text: '#EAF5E4',
  muted: '#93A89A',
  warn: '#F2B84B',
  danger: '#E5594F',
};
export const dangerColor = {
  harmless: colors.accent,
  mild: '#B8D45A',
  caution: colors.warn,
  dangerous: colors.danger,
} as const;
