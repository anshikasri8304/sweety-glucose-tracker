import { lazy, Suspense, useEffect, useState } from 'react';
import { api } from '../api.js';
import ReadingTable from '../components/ReadingTable.jsx';
import { formatDate, todayString } from '../format.js';

// The chart library is large, so it is downloaded only when a chart is shown.
const ReadingsChart = lazy(() => import('../components/ReadingsChart.jsx'));

const REPORTS = {
  daily: 'Daily',
  'month-to-date': 'Month-to-date',
  monthly: 'Previous month',
};

export default function ReportsPage() {
  const [date, setDate] = useState(todayString);
  const [type, setType] = useState('daily');
  const [report, setReport] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    // Ignore a slow response if the user has already picked something else.
    let stale = false;
    setReport(null);
    setError('');
    if (!date) return undefined;

    api(`/reports/${type}?date=${date}`)
      .then((data) => !stale && setReport(data))
      .catch((err) => !stale && setError(err.message));
    return () => {
      stale = true;
    };
  }, [type, date]);

  return (
    <>
      <section className="card">
        <h2>Reports</h2>
        <label>
          Selected date
          <input type="date" value={date} max={todayString()} onChange={(e) => setDate(e.target.value)} />
        </label>
        <div className="tabs">
          {Object.entries(REPORTS).map(([key, label]) => (
            <button
              key={key}
              type="button"
              className={key === type ? '' : 'secondary'}
              aria-pressed={key === type}
              onClick={() => setType(key)}
            >
              {label}
            </button>
          ))}
        </div>
        {report && (
          <p className="muted">
            {report.from === report.to
              ? formatDate(report.from)
              : `${formatDate(report.from)} – ${formatDate(report.to)}`}
          </p>
        )}
      </section>

      {error && <p className="error" role="alert">{error}</p>}
      {!date && <p className="empty">Choose a date to see a report.</p>}
      {date && !report && !error && <p className="muted">Loading…</p>}
      {report?.count === 0 && (
        <p className="card empty">No readings for this period yet. Add one and it will show up here.</p>
      )}
      {report?.count > 0 && (
        <>
          <div className="stats">
            <Stat label="Highest (mg/dl)" value={report.highest} />
            <Stat label="Lowest (mg/dl)" value={report.lowest} />
            <Stat label="Average (mg/dl)" value={report.average.toFixed(1)} />
            <Stat label="Readings" value={report.count} />
          </div>
          <section className="card">
            {report.type === 'daily' ? (
              <ReadingTable readings={report.readings} />
            ) : (
              <>
                <h2>Readings over the month</h2>
                <Suspense fallback={<p className="muted">Loading chart…</p>}>
                  <ReadingsChart readings={report.readings} />
                </Suspense>
                <details>
                  <summary>Show as a table</summary>
                  <ReadingTable readings={report.readings} />
                </details>
              </>
            )}
          </section>
        </>
      )}
    </>
  );
}

function Stat({ label, value }) {
  return (
    <div className="card">
      <span className="muted">{label}</span>
      <strong>{value}</strong>
    </div>
  );
}
