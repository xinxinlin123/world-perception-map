import { Fragment, useMemo, useState } from 'react'
import { api } from '../api'

const EMPTY_ADD = {
  event: '',
  year: new Date().getFullYear(),
  country: '',
  location: '',
  lat: '',
  lng: '',
  dimension: '',
  subtype: '',
  pattern: '',
  signal_description: '',
  duration_days: '',
  financial_impact: '',
  physical_channel: '',
  shock_type: '',
  strategy: '',
}

export default function EventManagement({ events, dimensions, onChanged }) {
  const [fDim, setFDim] = useState('')
  const [fSub, setFSub] = useState('')
  const [fVer, setFVer] = useState('')
  const [editId, setEditId] = useState(null)
  const [edit, setEdit] = useState({})
  const [showAdd, setShowAdd] = useState(false)
  const [add, setAdd] = useState(EMPTY_ADD)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')

  const dimNames = Object.keys(dimensions || {})
  const filterSubtypes = fDim ? Object.keys(dimensions[fDim] || {}) : []

  const filtered = useMemo(() => {
    return events.filter((e) => {
      if (fDim && e.dimension !== fDim) return false
      if (fSub && e.subtype !== fSub) return false
      if (fVer === 'true' && !e.verified) return false
      if (fVer === 'false' && e.verified) return false
      return true
    })
  }, [events, fDim, fSub, fVer])

  function startEdit(e) {
    setEditId(e.id)
    setEdit({
      financial_impact: e.financial_impact || '',
      strategy: e.strategy || '',
      data_source_notes: e.data_source_notes || '',
      verified: e.verified,
    })
    setErr('')
  }

  async function saveEdit(id) {
    setBusy(true)
    setErr('')
    try {
      // Marking verified through this workflow promotes confidence to user_verified.
      const patch = { ...edit }
      if (patch.verified) patch.confidence = 'user_verified'
      await api.updateEvent(id, patch)
      setEditId(null)
      await onChanged()
    } catch (e) {
      setErr(String(e.message || e))
    } finally {
      setBusy(false)
    }
  }

  // Add-form cascading options.
  const addSubtypes = add.dimension ? Object.keys(dimensions[add.dimension] || {}) : []
  const addPatterns =
    add.dimension && add.subtype ? dimensions[add.dimension]?.[add.subtype] || [] : []

  async function submitAdd() {
    setBusy(true)
    setErr('')
    try {
      const payload = {
        event: add.event,
        year: Number(add.year) || null,
        country: add.country,
        location: add.location,
        coordinates: { lat: Number(add.lat), lng: Number(add.lng) },
        dimension: add.dimension,
        subtype: add.subtype,
        pattern: add.pattern,
        signal_description: add.signal_description,
        duration_days: Number(add.duration_days) || null,
        financial_impact: add.financial_impact,
        physical_channel: add.physical_channel,
        shock_type: add.shock_type,
        strategy: add.strategy,
        verified: false,
        confidence: 'user_added',
        data_source_notes: 'User-added via admin; impact unverified.',
      }
      await api.addEvent(payload)
      setAdd(EMPTY_ADD)
      setShowAdd(false)
      await onChanged()
    } catch (e) {
      setErr(String(e.message || e))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="admin">
      <h1>EVENT MANAGEMENT</h1>
      <div className="sub">
        {events.length} events in ledger · {events.filter((e) => e.verified).length} verified ·{' '}
        {events.filter((e) => !e.verified).length} pending verification
      </div>

      <div className="filters">
        <div className="field">
          <label>Dimension</label>
          <select
            value={fDim}
            onChange={(e) => {
              setFDim(e.target.value)
              setFSub('')
            }}
          >
            <option value="">All</option>
            {dimNames.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label>Subtype</label>
          <select value={fSub} onChange={(e) => setFSub(e.target.value)} disabled={!fDim}>
            <option value="">All</option>
            {filterSubtypes.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label>Status</label>
          <select value={fVer} onChange={(e) => setFVer(e.target.value)}>
            <option value="">All</option>
            <option value="true">Verified</option>
            <option value="false">Pending</option>
          </select>
        </div>
        <button className="btn ghost" onClick={() => setShowAdd((s) => !s)}>
          {showAdd ? 'Cancel' : '+ Add event'}
        </button>
      </div>

      {err && <div className="note" style={{ color: 'var(--neg)' }}>Error: {err}</div>}

      {showAdd && (
        <div className="addbar">
          <div className="editgrid">
            <div className="field">
              <label>Event name</label>
              <input value={add.event} onChange={(e) => setAdd({ ...add, event: e.target.value })} />
            </div>
            <div className="field">
              <label>Year</label>
              <input value={add.year} onChange={(e) => setAdd({ ...add, year: e.target.value })} />
            </div>
            <div className="field">
              <label>Country</label>
              <input value={add.country} onChange={(e) => setAdd({ ...add, country: e.target.value })} />
            </div>
            <div className="field">
              <label>Location</label>
              <input value={add.location} onChange={(e) => setAdd({ ...add, location: e.target.value })} />
            </div>
            <div className="field">
              <label>Latitude</label>
              <input value={add.lat} onChange={(e) => setAdd({ ...add, lat: e.target.value })} />
            </div>
            <div className="field">
              <label>Longitude</label>
              <input value={add.lng} onChange={(e) => setAdd({ ...add, lng: e.target.value })} />
            </div>
            <div className="field">
              <label>Dimension</label>
              <select
                value={add.dimension}
                onChange={(e) => setAdd({ ...add, dimension: e.target.value, subtype: '', pattern: '' })}
              >
                <option value="">—</option>
                {dimNames.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label>Subtype</label>
              <select
                value={add.subtype}
                onChange={(e) => setAdd({ ...add, subtype: e.target.value, pattern: '' })}
                disabled={!add.dimension}
              >
                <option value="">—</option>
                {addSubtypes.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label>Pattern</label>
              <select
                value={add.pattern}
                onChange={(e) => setAdd({ ...add, pattern: e.target.value })}
                disabled={!add.subtype}
              >
                <option value="">—</option>
                {addPatterns.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label>Duration (days)</label>
              <input
                value={add.duration_days}
                onChange={(e) => setAdd({ ...add, duration_days: e.target.value })}
              />
            </div>
            <div className="field full">
              <label>Signal description</label>
              <input
                value={add.signal_description}
                onChange={(e) => setAdd({ ...add, signal_description: e.target.value })}
              />
            </div>
            <div className="field full">
              <label>Financial impact</label>
              <input
                value={add.financial_impact}
                onChange={(e) => setAdd({ ...add, financial_impact: e.target.value })}
              />
            </div>
            <div className="field">
              <label>Physical channel</label>
              <input
                value={add.physical_channel}
                onChange={(e) => setAdd({ ...add, physical_channel: e.target.value })}
              />
            </div>
            <div className="field">
              <label>Shock type</label>
              <input value={add.shock_type} onChange={(e) => setAdd({ ...add, shock_type: e.target.value })} />
            </div>
            <div className="field full">
              <label>Strategy</label>
              <input value={add.strategy} onChange={(e) => setAdd({ ...add, strategy: e.target.value })} />
            </div>
          </div>
          <div style={{ marginTop: 12 }}>
            <button
              className="btn primary"
              disabled={busy || !add.event || !add.pattern || add.lat === '' || add.lng === ''}
              onClick={submitAdd}
            >
              {busy ? 'Saving…' : 'Add to ledger (unverified)'}
            </button>
            <div className="note">
              New events are stored as pending verification. Pattern, coordinates and name are required.
            </div>
          </div>
        </div>
      )}

      <table>
        <thead>
          <tr>
            <th>ID</th>
            <th>Event</th>
            <th>Yr</th>
            <th>Dimension / pattern</th>
            <th>Financial impact</th>
            <th>Status</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {filtered.map((e) => {
            const editing = editId === e.id
            return (
              <Fragment key={e.id}>
                <tr>
                  <td className="mono">{e.id}</td>
                  <td>
                    <div className="ev-name">{e.event}</div>
                    <div className="mono" style={{ fontSize: 10, color: 'var(--muted-2)' }}>
                      {e.country} · {e.location}
                    </div>
                  </td>
                  <td className="mono">{e.year}</td>
                  <td className="mono">
                    {e.dimension}
                    <br />
                    <span style={{ color: 'var(--muted-2)' }}>
                      {e.subtype} / {e.pattern}
                    </span>
                  </td>
                  <td style={{ maxWidth: 260, color: e.verified ? 'var(--text)' : 'var(--amber)' }}>
                    {e.financial_impact}
                  </td>
                  <td>
                    {e.verified ? (
                      <span className="tag v">verified</span>
                    ) : (
                      <span className="tag u">pending</span>
                    )}
                  </td>
                  <td>
                    <button className="linkbtn" onClick={() => (editing ? setEditId(null) : startEdit(e))}>
                      {editing ? 'close' : 'edit'}
                    </button>
                  </td>
                </tr>
                {editing && (
                  <tr className="editrow">
                    <td colSpan={7}>
                      <div className="editgrid">
                        <div className="field full">
                          <label>Financial impact</label>
                          <input
                            value={edit.financial_impact}
                            onChange={(ev) => setEdit({ ...edit, financial_impact: ev.target.value })}
                          />
                        </div>
                        <div className="field full">
                          <label>Strategy</label>
                          <input
                            value={edit.strategy}
                            onChange={(ev) => setEdit({ ...edit, strategy: ev.target.value })}
                          />
                        </div>
                        <div className="field full">
                          <label>Data source notes</label>
                          <input
                            value={edit.data_source_notes}
                            onChange={(ev) => setEdit({ ...edit, data_source_notes: ev.target.value })}
                          />
                        </div>
                        <div className="field">
                          <label>Verification</label>
                          <label style={{ textTransform: 'none', display: 'flex', gap: 8, alignItems: 'center', color: 'var(--text)' }}>
                            <input
                              type="checkbox"
                              checked={!!edit.verified}
                              onChange={(ev) => setEdit({ ...edit, verified: ev.target.checked })}
                            />
                            Mark as verified (real data confirmed)
                          </label>
                        </div>
                      </div>
                      <div style={{ marginTop: 10 }}>
                        <button className="btn primary" disabled={busy} onClick={() => saveEdit(e.id)}>
                          {busy ? 'Saving…' : 'Save'}
                        </button>
                        <button className="btn ghost" style={{ marginLeft: 8 }} onClick={() => setEditId(null)}>
                          Cancel
                        </button>
                        <div className="note">
                          Marking verified replaces the recalled/estimated impact with your confirmed
                          figures and promotes the record to gold.
                        </div>
                      </div>
                    </td>
                  </tr>
                )}
              </Fragment>
            )
          })}
        </tbody>
      </table>

      {filtered.length === 0 && <div className="empty">No events match these filters.</div>}
    </div>
  )
}
