// A dependency-free bar chart. Server component: it renders to plain markup,
// so there is no chart library in the bundle for fourteen bars.
type Point = { label: string; value: number };

export function ActivityChart({ points }: { points: Point[] }) {
  const max = Math.max(1, ...points.map((point) => point.value));
  const total = points.reduce((sum, point) => sum + point.value, 0);

  if (total === 0) {
    return (
      <div className="chart-empty">
        <p className="hint">No clicks in the last {points.length} days yet.</p>
        <p className="hint" style={{ marginTop: 4 }}>
          Every visit to a short link shows up here the moment it happens.
        </p>
      </div>
    );
  }

  return (
    <div>
      <div className="chart" role="img" aria-label={`Clicks per day, ${total} in total`}>
        {points.map((point) => (
          <div key={point.label} className="chart-col" title={`${point.label}: ${point.value}`}>
            <div
              className="chart-bar"
              data-empty={point.value === 0 ? "true" : undefined}
              style={{ height: point.value === 0 ? "2px" : `${Math.max(8, (point.value / max) * 100)}%` }}
              data-value={point.value}
            />
          </div>
        ))}
      </div>
      <div className="chart-axis">
        <span>{points[0]?.label}</span>
        <span>{points[points.length - 1]?.label}</span>
      </div>
    </div>
  );
}
