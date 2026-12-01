// Recharts needs real colour values, so each theme gets its own set
export const chartPalette = {
  light: { text: '#64756D', grid: '#DCE8E2', card: '#FFFFFF', ink: '#172B24', primary: '#00A863' },
  dark: { text: '#94A3A0', grid: '#174333', card: '#0E2A1F', ink: '#F8FAFC', primary: '#00C98B' },
};

// The same status colours in both themes
export const statusColors = {
  completed: '#10B981',
  pending: '#F59E0B',
  overdue: '#EF4444',
  info: '#3B82F6',
};

// Long names are cut so they fit beside a chart
export const shorten = (text, max = 16) => (text.length > max ? `${text.slice(0, max - 1)}…` : text);

export const tooltipProps = (colors) => ({
  cursor: { fill: colors.grid, opacity: 0.4 },
  contentStyle: {
    background: colors.card,
    border: `1px solid ${colors.grid}`,
    borderRadius: 12,
    color: colors.ink,
  },
  labelStyle: { color: colors.ink, fontWeight: 700 },
});
