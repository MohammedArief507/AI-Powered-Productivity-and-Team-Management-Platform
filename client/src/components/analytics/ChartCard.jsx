// The box around every chart. It also adds the same numbers as a hidden table
// so people using screen readers get the data too.
export default function ChartCard({ title, description, empty, emptyText, height = 260, table, className = '', children }) {
  return (
    <section aria-label={title} className={`rounded-2xl border border-line bg-card p-5 ${className}`}>
      <h3 className="text-base font-bold text-ink">{title}</h3>
      {description && <p className="mt-0.5 text-sm text-muted">{description}</p>}

      {empty ? (
        <p className="py-12 text-center text-sm text-muted">{emptyText}</p>
      ) : (
        <>
          <div
            role="img"
            aria-label={`Chart: ${title}. The table after the chart has the numbers.`}
            className="mt-3"
            style={{ height }}
          >
            {children}
          </div>

          <table className="sr-only">
            <caption>{table.caption}</caption>
            <thead>
              <tr>
                {table.columns.map((column) => (
                  <th key={column}>{column}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {table.rows.map((row, index) => (
                <tr key={index}>
                  {row.map((cell, i) => (
                    <td key={i}>{cell}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </section>
  );
}
