import { useMemo, useState } from 'react'

export default function EventModal({ coord, dimensions, onClose, onSubmit }) {
  const [dimension, setDimension] = useState('')
  const [subtype, setSubtype] = useState('')
  const [pattern, setPattern] = useState('')
  const [description, setDescription] = useState('')

  const subtypes = useMemo(
    () => (dimension ? Object.keys(dimensions[dimension] || {}) : []),
    [dimension, dimensions]
  )
  const patterns = useMemo(
    () => (dimension && subtype ? dimensions[dimension]?.[subtype] || [] : []),
    [dimension, subtype, dimensions]
  )

  const ready = dimension && subtype && pattern

  return (
    <div className="overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <h3>LOG ANOMALY · CLASSIFY SIGNAL</h3>
        <div className="form">
          <div className="field">
            <label>Coordinates</label>
            <div className="coord">{coord.lat.toFixed(4)}, {coord.lng.toFixed(4)}</div>
          </div>

          <div className="field">
            <label>Dimension</label>
            <select value={dimension} onChange={(e) => { setDimension(e.target.value); setSubtype(''); setPattern('') }}>
              <option value="">— select dimension —</option>
              {Object.keys(dimensions).map((d) => <option key={d} value={d}>{d}</option>)}
            </select>
          </div>

          <div className="field">
            <label>Subtype</label>
            <select value={subtype} disabled={!dimension} onChange={(e) => { setSubtype(e.target.value); setPattern('') }}>
              <option value="">— select subtype —</option>
              {subtypes.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>

          <div className="field">
            <label>Pattern</label>
            <select value={pattern} disabled={!subtype} onChange={(e) => setPattern(e.target.value)}>
              <option value="">— select pattern —</option>
              {patterns.map((p) => <option key={p} value={p}>{p}</option>)}
            </select>
          </div>

          <div className="field">
            <label>Signal description (optional)</label>
            <textarea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="what was observed…" />
          </div>
        </div>
        <div className="actions">
          <button className="btn primary" disabled={!ready}
            onClick={() => onSubmit({ lat: coord.lat, lng: coord.lng, dimension, subtype, pattern, description })}>
            Match analogues
          </button>
          <button className="btn ghost" onClick={onClose}>Cancel</button>
        </div>
      </div>
    </div>
  )
}
