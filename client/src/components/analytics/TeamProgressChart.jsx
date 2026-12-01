import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import ChartCard from './ChartCard.jsx';
import useChartColors from '../../hooks/useChartColors.js';
import { shorten, statusColors, tooltipProps } from '../../utils/chartColors.js';

const rowHeight = 44;

// All tasks of each project, split by status (the whole team's work)
export default function TeamProgressChart({ projects }) {
  const colors = useChartColors();
  const data = projects.map((p) => ({ ...p, name: shorten(p.projectName) }));
  const total = projects.reduce((sum, p) => sum + p.total, 0);

  return (
    <ChartCard
      title="Team task progress"
      description="Every task in each of your projects, by status."
      empty={total === 0}
      emptyText="Your projects have no tasks yet. Create tasks in Task Assignment."
      height={Math.max(200, data.length * rowHeight + 70)}
      table={{
        caption: 'Team task progress',
        columns: ['Project', 'To Do', 'In Progress', 'Completed'],
        rows: projects.map((p) => [p.projectName, p.todo, p.inProgress, p.completed]),
      }}
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ top: 4, right: 12, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke={colors.grid} />
          <XAxis type="number" allowDecimals={false} tickLine={false} axisLine={false} tick={{ fill: colors.text, fontSize: 12 }} />
          <YAxis type="category" dataKey="name" width={110} tickLine={false} axisLine={false} tick={{ fill: colors.text, fontSize: 12 }} />
          <Tooltip {...tooltipProps(colors)} />
          <Legend wrapperStyle={{ fontSize: 13, color: colors.text }} />
          <Bar dataKey="todo" name="To Do" stackId="status" fill={statusColors.pending} />
          <Bar dataKey="inProgress" name="In Progress" stackId="status" fill={statusColors.info} />
          <Bar dataKey="completed" name="Completed" stackId="status" fill={statusColors.completed} radius={[0, 6, 6, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  );
}
