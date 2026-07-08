import React from 'react';
import AlertCard from './AlertCard';
import ChartComponent from './ChartComponent';

function Dashboard({ matches, alert, confidence, loading }) {
  return (
    <div className="dashboard">
      <h2 className="dashboard-title">SITUATION DASHBOARD</h2>

      {loading && (
        <div className="dashboard-card">
          <div className="loading-text">▸ Matching anomaly against historical database…</div>
        </div>
      )}

      {!loading && !alert && matches.length === 0 && (
        <div className="dashboard-card empty-state">
          <h3>No active analysis</h3>
          <div className="value">
            Click a location on the map, classify the anomaly, and the system will
            match it against 55 historical events with financial impact data.
          </div>
        </div>
      )}

      {alert && <AlertCard alert={alert} confidence={confidence} />}

      {matches.length > 0 && (
        <>
          <ChartComponent matches={matches} />

          <h3 className="section-title">MATCHED HISTORICAL EVENTS ({matches.length})</h3>
          {matches.map((m) => (
            <div className="dashboard-card" key={m.id}>
              <div className="card-header">
                <h3>{m.event}</h3>
                {m.verified ? (
                  <span className="verified-badge">Verified</span>
                ) : (
                  <span className="pending-badge">Pending</span>
                )}
              </div>

              <div className="card-grid">
                <div>
                  <div className="label">Year / Country</div>
                  <div className="value">{m.year} · {m.country}</div>
                </div>
                <div>
                  <div className="label">Similarity</div>
                  <div className="value">{m.similarity}%</div>
                </div>
                <div>
                  <div className="label">Classification</div>
                  <div className="value">{m.dimension} → {m.subtype} → {m.pattern}</div>
                </div>
                <div>
                  <div className="label">Duration</div>
                  <div className="value">{m.duration_days} days</div>
                </div>
              </div>

              <div className="label" style={{ marginTop: 10 }}>Financial impact</div>
              <div className="value impact">{m.financial_impact}</div>

              <div className="label" style={{ marginTop: 10 }}>Physical channel · Shock type</div>
              <div className="value">{m.physical_channel} · {m.shock_type}</div>

              <div className="label" style={{ marginTop: 10 }}>Strategy playbook</div>
              <div className="value strategy">▸ {m.strategy}</div>

              <div className="confidence-bar">
                <div className="fill" style={{ width: `${m.similarity}%` }} />
              </div>
            </div>
          ))}
          <div className="disclaimer">
            Historical analogs are informational only — not investment advice.
          </div>
        </>
      )}
    </div>
  );
}

export default Dashboard;
