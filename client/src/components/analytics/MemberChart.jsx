import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import ChartCard from './ChartCard.jsx';
import useChartColors from '../../hooks/useChartColors.js';
import { shorten, statusColors, tooltipProps } from '../../utils/chartColors.js';

const rowHeight = 44;

// Tasks assigned to each person in your projects: completed and still open
export default function MemberChart({ members }) {
  const colors = useChartColors();
  const data = members.map((m) => ({ ...m, name: shorten(m.isMe ? `${m.username} (you)` : m.username) }));

  return (
    <ChartCard
      title="Individual task completion"
      description="Tasks assigned to each person, only inside projects you share."
      empty={members.length === 0}
      emptyText="No tasks are assigned to anyone yet. Assign tasks in Task Assignment."
      height={Math.max(200, data.length * rowHeight + 70)}
      table={{
        caption: 'Task completion by person',
        columns: ['Person', 'Completed', 'Open', 'Completion rate'],
        rows: members.map((m) => [m.isMe ? `${m.username} (you)` : m.username, m.completed, m.open, `${m.rate}%`]),
      }}
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ top: 4, right: 12, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke={colors.grid} />
          <XAxis type="number" allowDecimals={false} tickLine={false} axisLine={false} tick={{ fill: colors.text, fontSize: 12 }} />
          <YAxis type="category" dataKey="name" width={110} tickLine={false} axisLine={false} tick={{ fill: colors.text, fontSize: 12 }} />
          <Tooltip {...tooltipProps(colors)} />
          <Legend wrapperStyle={{ fontSize: 13, color: colors.text }} />
          <Bar dataKey="completed" name="Completed" stackId="person" fill={statusColors.completed} />
          <Bar dataKey="open" name="Open" stackId="person" fill={statusColors.pending} radius={[0, 6, 6, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  );
}
