import { Bar, BarChart, CartesianGrid, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import ChartCard from './ChartCard.jsx';
import useChartColors from '../../hooks/useChartColors.js';
import { shorten, tooltipProps } from '../../utils/chartColors.js';

const rowHeight = 44;

// Completion percentage of each project you belong to
export default function ProjectCompletionChart({ projects }) {
  const colors = useChartColors();
  const data = projects.map((p) => ({ ...p, name: shorten(p.projectName) }));

  return (
    <ChartCard
      title="Project completion"
      description="Share of each project's tasks that are completed."
      empty={projects.length === 0}
      emptyText="You are not in any project yet."
      height={Math.max(200, data.length * rowHeight + 40)}
      table={{
        caption: 'Project completion',
        columns: ['Project', 'Completion', 'Tasks done', 'Tasks in total'],
        rows: projects.map((p) => [p.projectName, `${p.progress}%`, p.completed, p.total]),
      }}
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ top: 4, right: 36, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke={colors.grid} />
          <XAxis
            type="number"
            domain={[0, 100]}
            ticks={[0, 25, 50, 75, 100]}
            tickFormatter={(v) => `${v}%`}
            tickLine={false}
            axisLine={false}
            tick={{ fill: colors.text, fontSize: 12 }}
          />
          <YAxis type="category" dataKey="name" width={110} tickLine={false} axisLine={false} tick={{ fill: colors.text, fontSize: 12 }} />
          <Tooltip {...tooltipProps(colors)} formatter={(value) => [`${value}%`, 'Completion']} />
          <Bar dataKey="progress" name="Completion" fill={colors.primary} radius={[0, 6, 6, 0]} background={{ fill: colors.grid, radius: 6 }}>
            <LabelList dataKey="progress" position="right" formatter={(v) => `${v}%`} fill={colors.ink} fontSize={12} />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  );
}
