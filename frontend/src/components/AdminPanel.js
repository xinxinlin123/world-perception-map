import React, { useState } from 'react';

const EMPTY_FORM = {
  event: '',
  year: new Date().getFullYear(),
  country: '',
  dimension: '',
  subtype: '',
  pattern: '',
  financial_impact: '',
  duration_days: 0,
  physical_channel: '',
  shock_type: '',
  strategy: '',
  lat: '',
  lng: '',
};

function AdminPanel({ events, dimensions, onEventUpdate, onClose }) {
  const [filter, setFilter] = useState('all'); // all | verified | pending
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [status, setStatus] = useState('');

  const filtered = events.filter((e) => {
    if (filter === 'verified') return e.verified;
    if (filter === 'pending') return !e.verified;
    return true;
  });

  const subtypes = form.dimension ? Object.keys(dimensions[form.dimension] || {}) : [];
  const patterns =
    form.dimension && form.subtype
      ? dimensions[form.dimension][form.subtype] || []
      : [];

  const handleVerify = async (event) => {
    try {
      const res = await fetch(`/api/events/${event.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ verified: !event.verified }),
      });
      if (res.ok) {
        setStatus(`${event.id} ${event.verified ? 'unverified' : 'verified'}.`);
        onEventUpdate();
      } else {
        const data = await res.json();
        setStatus(data.error || 'Update failed.');
      }
    } catch (err) {
      console.error(err);
      setStatus('Update failed — backend unreachable.');
    }
  };

  const handleAdd = async () => {
    try {
      const res = await fetch('/api/events', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          event: form.event,
          year: form.year,
          country: form.country,
          dimension: form.dimension,
          subtype: form.subtype,
          pattern: form.pattern,
          financial_impact: form.financial_impact,
          duration_days: form.duration_days,
          physical_channel: form.physical_channel,
          shock_type: form.shock_type,
          strategy: form.strategy,
          verified: false,
          coordinates: {
            lat: parseFloat(form.lat) || 0,
            lng: parseFloat(form.lng) || 0,
          },
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setStatus(`Added ${data.event.id}: ${data.event.event}`);
        setForm(EMPTY_FORM);
        setShowForm(false);
        onEventUpdate();
      } else {
        setStatus(data.error || 'Add failed.');
      }
    } catch (err) {
      console.error(err);
      setStatus('Add failed — backend unreachable.');
    }
  };

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  const canAdd =
    form.event && form.country && form.dimension && form.subtype && form.pattern;

  return (
    <div className="admin-panel">
      <button className="btn-close" onClick={onClose}>×</button>
      <h2>ADMIN PANEL</h2>

      <div className="admin-toolbar">
        <div className="admin-filters">
          {['all', 'verified', 'pending'].map((f) => (
            <button
              key={f}
              className={`btn-filter ${filter === f ? 'active' : ''}`}
              onClick={() => setFilter(f)}
            >
              {f} ({f === 'all'
                ? events.length
                : events.filter((e) => (f === 'verified' ? e.verified : !e.verified)).length})
            </button>
          ))}
        </div>
        <button className="btn-add" onClick={() => setShowForm(!showForm)}>
          {showForm ? 'Cancel' : '+ Add event'}
        </button>
      </div>

      {status && <div className="admin-status">{status}</div>}

      {showForm && (
        <div className="admin-form">
          <div className="field">
            <label>Event name *</label>
            <input value={form.event} onChange={set('event')} />
          </div>
          <div className="form-row">
            <div className="field">
              <label>Year *</label>
              <input type="number" value={form.year} onChange={set('year')} />
            </div>
            <div className="field">
              <label>Country *</label>
              <input value={form.country} onChange={set('country')} />
            </div>
          </div>
          <div className="form-row">
            <div className="field">
              <label>Dimension *</label>
              <select
                value={form.dimension}
                onChange={(e) =>
                  setForm({ ...form, dimension: e.target.value, subtype: '', pattern: '' })
                }
              >
                <option value="">—</option>
                {Object.keys(dimensions || {}).map((d) => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
            </div>
            <div className="field">
              <label>Subtype *</label>
              <select
                value={form.subtype}
                onChange={(e) => setForm({ ...form, subtype: e.target.value, pattern: '' })}
                disabled={!form.dimension}
              >
                <option value="">—</option>
                {subtypes.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
            <div className="field">
              <label>Pattern *</label>
              <select value={form.pattern} onChange={set('pattern')} disabled={!form.subtype}>
                <option value="">—</option>
                {patterns.map((p) => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="field">
            <label>Financial impact</label>
            <input value={form.financial_impact} onChange={set('financial_impact')} />
          </div>
          <div className="form-row">
            <div className="field">
              <label>Duration (days)</label>
              <input type="number" value={form.duration_days} onChange={set('duration_days')} />
            </div>
            <div className="field">
              <label>Lat</label>
              <input type="number" value={form.lat} onChange={set('lat')} />
            </div>
            <div className="field">
              <label>Lng</label>
              <input type="number" value={form.lng} onChange={set('lng')} />
            </div>
          </div>
          <div className="field">
            <label>Physical channel</label>
            <input value={form.physical_channel} onChange={set('physical_channel')} />
          </div>
          <div className="form-row">
            <div className="field">
              <label>Shock type</label>
              <input value={form.shock_type} onChange={set('shock_type')} />
            </div>
            <div className="field">
              <label>Strategy</label>
              <input value={form.strategy} onChange={set('strategy')} />
            </div>
          </div>
          <button className="btn-submit-add" onClick={handleAdd} disabled={!canAdd}>
            Save event
          </button>
        </div>
      )}

      <table>
        <thead>
          <tr>
            <th>Event</th>
            <th>Year</th>
            <th>Dim</th>
            <th>Pattern</th>
            <th>Status</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {filtered.map((e) => (
            <tr key={e.id}>
              <td title={e.financial_impact}>{e.event}</td>
              <td>{e.year}</td>
              <td>{e.dimension}</td>
              <td>{e.pattern}</td>
              <td>
                {e.verified ? (
                  <span className="verified-badge">Verified</span>
                ) : (
                  <span className="pending-badge">Pending</span>
                )}
              </td>
              <td>
                <button className="btn-verify" onClick={() => handleVerify(e)}>
                  {e.verified ? 'Unverify' : 'Verify'}
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default AdminPanel;
