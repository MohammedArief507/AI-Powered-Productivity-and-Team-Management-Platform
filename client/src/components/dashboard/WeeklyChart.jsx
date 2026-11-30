import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useTheme } from '../../context/ThemeContext.jsx';

// Chart colours for each theme (Recharts needs real colour values)
const palette = {
  light: { text: '#64756D', grid: '#DCE8E2', card: '#FFFFFF', ink: '#172B24', project: '#00A863', personal: '#3B82F6' },
  dark: { text: '#94A3A0', grid: '#174333', card: '#0E2A1F', ink: '#F8FAFC', project: '#00C98B', personal: '#3B82F6' },
};

const weekday = (date) =>
  new Date(`${date}T00:00:00Z`).toLocaleDateString('en-IN', { weekday: 'short', timeZone: 'UTC' });

// Completed to-dos and project tasks for each of the last 7 days
export default function WeeklyChart({ weekly, total }) {
  const { theme } = useTheme();
  const colors = palette[theme];

  const data = weekly.map((day, index) => ({
    ...day,
    label: index === weekly.length - 1 ? 'Today' : weekday(day.date),
  }));

  if (total === 0) {
    return (
      <p className="py-12 text-center text-sm text-muted">
        Nothing completed in the last 7 days. Complete a task and it will show up here.
      </p>
    );
  }

  return (
    <>
      <div
        role="img"
        aria-label={`Bar chart of items completed each day over the last 7 days, ${total} in total. The table below has the numbers.`}
        className="h-64"
      >
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={colors.grid} />
            <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fill: colors.text, fontSize: 12 }} />
            <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={{ fill: colors.text, fontSize: 12 }} />
            <Tooltip
              cursor={{ fill: colors.grid, opacity: 0.4 }}
              contentStyle={{
                background: colors.card,
                border: `1px solid ${colors.grid}`,
                borderRadius: 12,
                color: colors.ink,
              }}
              labelStyle={{ color: colors.ink, fontWeight: 700 }}
            />
            <Legend wrapperStyle={{ fontSize: 13, color: colors.text }} />
            <Bar dataKey="personal" name="Personal to-dos" stackId="done" fill={colors.personal} />
            <Bar dataKey="project" name="Project tasks" stackId="done" fill={colors.project} radius={[6, 6, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* The same numbers as a table, for screen readers */}
      <table className="sr-only">
        <caption>Items completed per day</caption>
        <thead>
          <tr>
            <th>Day</th>
            <th>Personal to-dos</th>
            <th>Project tasks</th>
          </tr>
        </thead>
        <tbody>
          {data.map((day) => (
            <tr key={day.date}>
              <td>{day.label}</td>
              <td>{day.personal}</td>
              <td>{day.project}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
