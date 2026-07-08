import React from 'react';

/**
 * Horizontal bar chart of match similarity scores.
 * Pure CSS — no extra chart library required, keeps install lightweight.
 */
function ChartComponent({ matches }) {
  if (!matches || matches.length === 0) return null;

  return (
    <div className="dashboard-card">
      <h3>SIMILARITY SCORES</h3>
      <div className="chart">
        {matches.map((m) => (
          <div className="chart-row" key={m.id}>
            <div className="chart-label" title={m.event}>
              {m.event.length > 28 ? m.event.slice(0, 28) + '…' : m.event}
            </div>
            <div className="chart-track">
              <div
                className={`chart-fill ${m.verified ? 'chart-verified' : ''}`}
                style={{ width: `${m.similarity}%` }}
              />
            </div>
            <div className="chart-value">{m.similarity}</div>
          </div>
        ))}
      </div>
      <div className="chart-legend">
        <span className="legend-swatch swatch-verified" /> verified event
        <span className="legend-swatch swatch-pending" /> pending verification
      </div>
    </div>
  );
}

export default ChartComponent;
