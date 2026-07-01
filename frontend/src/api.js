// Tiny API client. Override via VITE_API_BASE if you move the backend.
const BASE = import.meta.env.VITE_API_BASE || 'http://127.0.0.1:5001/api'

async function j(res) {
  if (!res.ok) {
    const text = await res.text().catch(() => '')
    throw new Error(`${res.status} ${res.statusText} ${text}`.trim())
  }
  return res.json()
}

export const api = {
  dimensions: () => fetch(`${BASE}/dimensions`).then(j),

  events: ({ dimension, subtype, verified } = {}) => {
    const q = new URLSearchParams()
    if (dimension) q.set('dimension', dimension)
    if (subtype) q.set('subtype', subtype)
    if (verified !== undefined && verified !== '') q.set('verified', verified)
    const qs = q.toString()
    return fetch(`${BASE}/events${qs ? `?${qs}` : ''}`).then(j)
  },

  match: (probe) =>
    fetch(`${BASE}/match`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(probe),
    }).then(j),

  addEvent: (event) =>
    fetch(`${BASE}/events`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(event),
    }).then(j),

  updateEvent: (id, patch) =>
    fetch(`${BASE}/events/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(patch),
    }).then(j),
}
