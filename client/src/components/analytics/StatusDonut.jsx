import { Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import ChartCard from './ChartCard.jsx';
import useChartColors from '../../hooks/useChartColors.js';
import { statusColors, tooltipProps } from '../../utils/chartColors.js';

// Completed vs pending (pending is split into "on track" and "overdue")
export default function StatusDonut({ split }) {
  const colors = useChartColors();

  const data = [
    { name: 'Completed', value: split.completed, color: statusColors.completed },
    { name: 'Pending', value: split.pending, color: statusColors.pending },
    { name: 'Overdue', value: split.overdue, color: statusColors.overdue },
  ];

  return (
    <ChartCard
      title="Completed vs pending"
      description="Your to-dos and the project tasks assigned to you."
      empty={split.total === 0}
      emptyText="No tasks yet."
      table={{
        caption: 'Completed, pending and overdue tasks',
        columns: ['Status', 'Tasks'],
        rows: data.map((d) => [d.name, d.value]),
      }}
    >
      <div className="relative h-full">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={data} dataKey="value" nameKey="name" innerRadius="58%" outerRadius="82%" paddingAngle={2} stroke="none">
              {data.map((slice) => (
                <Cell key={slice.name} fill={slice.color} />
              ))}
            </Pie>
            <Tooltip {...tooltipProps(colors)} />
            <Legend wrapperStyle={{ fontSize: 13, color: colors.text }} />
          </PieChart>
        </ResponsiveContainer>
        {/* The total in the middle of the ring */}
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center pb-8">
          <span className="text-3xl font-extrabold text-ink">{split.total}</span>
          <span className="text-xs text-muted">tasks</span>
        </div>
      </div>
    </ChartCard>
  );
}
