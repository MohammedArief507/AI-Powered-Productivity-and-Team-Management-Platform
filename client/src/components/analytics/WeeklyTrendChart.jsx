import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import ChartCard from './ChartCard.jsx';
import useChartColors from '../../hooks/useChartColors.js';
import { tooltipProps } from '../../utils/chartColors.js';
import { shortDate } from '../../utils/calendar.js';

// Items completed in each of the last 8 weeks
export default function WeeklyTrendChart({ weeks, className = '' }) {
  const colors = useChartColors();

  const data = weeks.map((week, index) => ({
    ...week,
    label: index === weeks.length - 1 ? 'This week' : shortDate(week.start),
  }));
  const total = weeks.reduce((sum, w) => sum + w.personal + w.project, 0);

  return (
    <ChartCard
      title="Weekly productivity"
      description="Items you completed in each of the last 8 weeks. Each bar starts on the date shown."
      className={className}
      empty={total === 0}
      emptyText="Nothing completed in the last 8 weeks. Complete a task and it will show up here."
      table={{
        caption: 'Items completed per week',
        columns: ['Week', 'Personal to-dos', 'Project tasks'],
        rows: data.map((w) => [`${w.label} (${shortDate(w.start)} to ${shortDate(w.end)})`, w.personal, w.project]),
      }}
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={colors.grid} />
          <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fill: colors.text, fontSize: 12 }} />
          <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={{ fill: colors.text, fontSize: 12 }} />
          <Tooltip {...tooltipProps(colors)} />
          <Legend wrapperStyle={{ fontSize: 13, color: colors.text }} />
          <Bar dataKey="personal" name="Personal to-dos" stackId="done" fill="#3B82F6" />
          <Bar dataKey="project" name="Project tasks" stackId="done" fill={colors.primary} radius={[6, 6, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  );
}
