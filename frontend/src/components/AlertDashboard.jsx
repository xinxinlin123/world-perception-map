import ImpactChart from './ImpactChart'

// Confidence label fragment shown inside the badge.
function confLabel(conf) {
  if (conf === 'user_verified') return 'verified data'
  if (conf === 'recalled') return 'recalled'
  if (conf === 'estimated') return 'estimated'
  return conf || ''
}

function MatchCard({ m, rank }) {
  const ev = m.event
  const verified = ev.verified
  const b = m.breakdown || {}
  // Impact text is unverified unless the event itself is verified data.
  const impactEstimated = !verified
  const dist =
    b.distance_km === null || b.distance_km === undefined ? null : `${b.distance_km} km`

  return (
    <div className="card">
      <div className="top">
        <div className="rank">{String(rank).padStart(2, '0')}</div>
        <div className="title">
          <div className="name">{ev.event}</div>
          <div className="year">
            {ev.year} · {ev.country}
          </div>
        </div>
        <div className="score-chip">{m.similarity}%</div>
      </div>

      <div style={{ padding: '0 14px' }}>
        {verified ? (
          <span className="badge verified">
            VERIFIED <span className="conf">· {confLabel(ev.confidence)}</span>
          </span>
        ) : (
          <span className="badge pending">
            PENDING VERIFICATION <span className="conf">· {confLabel(ev.confidence)}</span>
          </span>
        )}
      </div>

      <div className="body">
        <div className="kv">
          <span className="k">Financial impact {impactEstimated ? '(unverified)' : ''}</span>
          <span className={`impact${impactEstimated ? ' estimated' : ''}`}>
            {ev.financial_impact}
          </span>
        </div>
        <div className="kv">
          <span className="k">Hypothesised strategy</span>
          <span className="strategy">{ev.strategy}</span>
        </div>

        <div className="breakdown">
          <span className={`chip${b.pattern ? ' hit' : ''}`}>pattern +{b.pattern || 0}</span>
          <span className={`chip${b.subtype ? ' hit' : ''}`}>subtype +{b.subtype || 0}</span>
          <span className={`chip${b.dimension ? ' hit' : ''}`}>dim +{b.dimension || 0}</span>
          <span className={`chip${b.location ? ' hit' : ''}`}>
            loc +{b.location || 0}
            {dist ? ` · ${dist}` : ''}
          </span>
          {b.verified_boost ? <span className="chip hit">×1.1 boost</span> : null}
        </div>
      </div>
    </div>
  )
}

export default function AlertDashboard({ result }) {
  const matches = result?.matches || []
  const confidence = result?.overall_confidence ?? 0

  return (
    <aside className="rail">
      <div className="rail-head">
        <h2>Alert Dashboard</h2>
        <div className="meta">
          {result
            ? `${matches.length} analogue${matches.length === 1 ? '' : 's'} · ranked by similarity`
            : 'Awaiting signal — click the map to classify an anomaly'}
        </div>
      </div>

      {!result ? (
        <div className="empty">
          NO ACTIVE PROBE
          <br />
          Click any point on the world map,
          <br />
          classify the signal, and run a match
          <br />
          against the historical ledger.
        </div>
      ) : (
        <>
          <div className="confidence">
            <span className="label">Overall confidence</span>
            <span className="val">{confidence}%</span>
            <div className="bar">
              <span style={{ width: `${Math.min(confidence, 100)}%` }} />
            </div>
          </div>

          {matches.length > 0 && (
            <div style={{ padding: '4px 16px 0' }}>
              <div className="chart-title">SIMILARITY · TOP {matches.length}</div>
              <ImpactChart matches={matches} />
            </div>
          )}

          {matches.map((m, i) => (
            <MatchCard key={m.event.id || i} m={m} rank={i + 1} />
          ))}

          <div className="disclaim">
            {result.disclaimer ||
              'Matched strategies are historical analogues, not trading advice. ' +
                'Unverified impacts are recalled/estimated — verify before acting.'}
          </div>
        </>
      )}
    </aside>
  )
}
