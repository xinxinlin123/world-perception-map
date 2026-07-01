import { useEffect, useState } from 'react'
import { api } from './api'
import WorldMap from './components/WorldMap'
import EventModal from './components/EventModal'
import AlertDashboard from './components/AlertDashboard'
import EventManagement from './components/EventManagement'

export default function App() {
  const [tab, setTab] = useState('map') // 'map' | 'admin'
  const [dimensions, setDimensions] = useState({})
  const [events, setEvents] = useState([])
  const [loadErr, setLoadErr] = useState('')

  const [coord, setCoord] = useState(null) // clicked point -> opens modal
  const [probe, setProbe] = useState(null) // last classified probe coord (map marker)
  const [result, setResult] = useState(null) // /api/match response
  const [matchIds, setMatchIds] = useState([])

  async function loadEvents() {
    const data = await api.events()
    setEvents(data.events || data || [])
  }

  useEffect(() => {
    ;(async () => {
      try {
        const dims = await api.dimensions()
        setDimensions(dims.dimensions || dims || {})
        await loadEvents()
      } catch (e) {
        setLoadErr(
          'Could not reach the backend at http://localhost:5001. ' +
            'Start it with: cd backend && python app.py'
        )
      }
    })()
  }, [])

  function handlePick(latlng) {
    setCoord(latlng)
  }

  async function runMatch({ dimension, subtype, pattern, description }) {
    const body = {
      coordinates: { lat: coord.lat, lng: coord.lng },
      dimension,
      subtype,
      pattern,
      description,
    }
    const res = await api.match(body)
    setResult(res)
    setProbe({ lat: coord.lat, lng: coord.lng })
    setMatchIds((res.matches || []).map((m) => m.event.id))
    setCoord(null)
  }

  return (
    <>
      <div className="topbar">
        <div className="brand">
          <span className="mark">◆ WORLD PERCEPTION MAP</span>
          <span className="sub">anomaly → historical analogue engine</span>
        </div>
        <div className="tabs">
          <button className={`tab ${tab === 'map' ? 'active' : ''}`} onClick={() => setTab('map')}>
            <span className="live-dot" />
            LIVE MAP
          </button>
          <button className={`tab ${tab === 'admin' ? 'active' : ''}`} onClick={() => setTab('admin')}>
            EVENT MANAGEMENT
          </button>
        </div>
      </div>

      {loadErr && (
        <div className="disclaim" style={{ color: 'var(--neg)', borderTop: 'none' }}>
          {loadErr}
        </div>
      )}

      {tab === 'map' ? (
        <div className="layout">
          <div className="map-wrap">
            <WorldMap events={events} onPick={handlePick} probe={probe} matchIds={matchIds} />
            <div className="map-hint">Click anywhere to classify an anomaly at that location</div>
            <div className="legend">
              <div className="row">
                <span className="dot v" /> verified event
              </div>
              <div className="row">
                <span className="dot u" /> unverified (generated)
              </div>
            </div>
          </div>
          <AlertDashboard result={result} />
        </div>
      ) : (
        <EventManagement events={events} dimensions={dimensions} onChanged={loadEvents} />
      )}

      {coord && (
        <EventModal
          coord={coord}
          dimensions={dimensions}
          onClose={() => setCoord(null)}
          onSubmit={runMatch}
        />
      )}
    </>
  )
}
