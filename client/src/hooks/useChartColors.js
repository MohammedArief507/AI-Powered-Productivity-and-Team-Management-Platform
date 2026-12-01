import { useTheme } from '../context/ThemeContext.jsx';
import { chartPalette } from '../utils/chartColors.js';

// The chart colours for the theme that is on screen right now
export default function useChartColors() {
  const { theme } = useTheme();
  return chartPalette[theme];
}
