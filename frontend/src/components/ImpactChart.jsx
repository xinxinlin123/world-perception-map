import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'

// Financial impacts here are free-text and unverified, so charting their magnitudes
// would invent precision. We chart the comparable, reliable number — match similarity —
// and keep the (unverified) impact text in the cards above.
export default function ImpactChart({ matches }) {
  const data = matches.map((m, i) => ({
    name: `#${i + 1}`,
    label: m.event.event,
    similarity: m.similarity,
    verified: m.event.verified,
  }))

  return (
    <div style={{ height: 180 }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 6, right: 10, bottom: 0, left: -18 }}>
          <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#6c7a8c', fontFamily: 'IBM Plex Mono' }} axisLine={{ stroke: '#1e2734' }} tickLine={false} />
          <YAxis domain={[0, 100]} tick={{ fontSize: 10, fill: '#6c7a8c', fontFamily: 'IBM Plex Mono' }} axisLine={false} tickLine={false} />
          <Tooltip
            cursor={{ fill: 'rgba(241,193,81,.06)' }}
            contentStyle={{ background: '#10151e', border: '1px solid #2c3a4d', borderRadius: 6, fontFamily: 'IBM Plex Mono', fontSize: 11 }}
            formatter={(v) => [`${v}%`, 'similarity']}
            labelFormatter={(_, p) => p?.[0]?.payload?.label || ''}
          />
          <Bar dataKey="similarity" radius={[3, 3, 0, 0]}>
            {data.map((d, i) => (
              <Cell key={i} fill={d.verified ? '#f1c151' : '#c98a2b'} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
