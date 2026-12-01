import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import ChartCard from './ChartCard.jsx';
import useChartColors from '../../hooks/useChartColors.js';
import { statusColors, tooltipProps } from '../../utils/chartColors.js';

const names = { high: 'High', medium: 'Medium', low: 'Low' };

// Completed and pending tasks for each priority
export default function PriorityChart({ priority }) {
  const colors = useChartColors();
  const data = priority.map((p) => ({ ...p, name: names[p.priority] }));
  const total = priority.reduce((sum, p) => sum + p.completed + p.pending, 0);

  return (
    <ChartCard
      title="Tasks by priority"
      description="How many tasks of each priority are done and still open."
      empty={total === 0}
      emptyText="No tasks yet."
      table={{
        caption: 'Tasks by priority',
        columns: ['Priority', 'Completed', 'Pending'],
        rows: data.map((d) => [d.name, d.completed, d.pending]),
      }}
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={colors.grid} />
          <XAxis dataKey="name" tickLine={false} axisLine={false} tick={{ fill: colors.text, fontSize: 12 }} />
          <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={{ fill: colors.text, fontSize: 12 }} />
          <Tooltip {...tooltipProps(colors)} />
          <Legend wrapperStyle={{ fontSize: 13, color: colors.text }} />
          <Bar dataKey="completed" name="Completed" fill={statusColors.completed} radius={[6, 6, 0, 0]} />
          <Bar dataKey="pending" name="Pending" fill={statusColors.pending} radius={[6, 6, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  );
}
