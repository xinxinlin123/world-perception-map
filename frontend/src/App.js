import React, { useState, useEffect, useCallback } from 'react';
import Map from './components/Map';
import Dashboard from './components/Dashboard';
import EventModal from './components/EventModal';
import AdminPanel from './components/AdminPanel';
import './App.css';

const EMPTY_ANOMALY = { dimension: '', subtype: '', pattern: '', description: '' };

function App() {
  const [selectedLocation, setSelectedLocation] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [showAdmin, setShowAdmin] = useState(false);
  const [anomalyData, setAnomalyData] = useState(EMPTY_ANOMALY);
  const [dimensions, setDimensions] = useState({});
  const [matches, setMatches] = useState([]);
  const [alert, setAlert] = useState('');
  const [confidence, setConfidence] = useState(0);
  const [loading, setLoading] = useState(false);
  const [events, setEvents] = useState([]);
  const [apiError, setApiError] = useState('');

  const fetchEvents = useCallback(() => {
    fetch('/api/events')
      .then((res) => res.json())
      .then((data) => setEvents(data.events || []))
      .catch((err) => {
        console.error('Error fetching events:', err);
        setApiError('Backend unreachable — is Flask running on port 5000?');
      });
  }, []);

  useEffect(() => {
    fetch('/api/dimensions')
      .then((res) => res.json())
      .then((data) => {
        setDimensions(data.dimensions || {});
        setApiError('');
      })
      .catch((err) => {
        console.error('Error fetching dimensions:', err);
        setApiError('Backend unreachable — is Flask running on port 5000?');
      });

    fetchEvents();
  }, [fetchEvents]);

  const handleMapClick = (lat, lng) => {
    setSelectedLocation({ lat, lng });
    setAnomalyData(EMPTY_ANOMALY);
    setShowModal(true);
  };

  const handleAnomalySubmit = async () => {
    if (!selectedLocation) return;
    setLoading(true);

    try {
      const response = await fetch('/api/match', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          location: selectedLocation,
          dimension: anomalyData.dimension,
          subtype: anomalyData.subtype,
          pattern: anomalyData.pattern,
          description: anomalyData.description,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        setAlert(data.error || 'Match request failed');
        setMatches([]);
        setConfidence(0);
      } else {
        setMatches(data.matched_events || []);
        setAlert(data.alert || 'No matching historical events found.');
        setConfidence(data.confidence || 0);
      }
      setShowModal(false);
    } catch (error) {
      console.error('Error matching anomaly:', error);
      setApiError('Match request failed — check the backend console.');
    } finally {
      setLoading(false);
    }
  };

  // Markers for matched historical events (flatten coordinates for the Map component)
  const matchMarkers = matches
    .filter((m) => m.coordinates && m.coordinates.lat != null)
    .map((m) => ({
      lat: m.coordinates.lat,
      lng: m.coordinates.lng,
      event: m.event,
      year: m.year,
      financial_impact: m.financial_impact,
      verified: m.verified,
      similarity: m.similarity,
    }));

  return (
    <div className="app">
      <header className="header">
        <h1>🌍 World Perception Map</h1>
        <div className="header-controls">
          {apiError && <span className="api-error">{apiError}</span>}
          <span className="event-count">{events.length} events in database</span>
          <button onClick={() => setShowAdmin(!showAdmin)} className="btn-admin">
            {showAdmin ? 'Close Admin' : 'Admin Panel'}
          </button>
        </div>
      </header>

      <div className="main-container">
        <div className="map-wrapper">
          <Map onLocationSelect={handleMapClick} markers={matchMarkers} />
          <div className="map-hint">Click anywhere on the map to report an anomaly</div>
        </div>
        <div className="dashboard-wrapper">
          <Dashboard
            matches={matches}
            alert={alert}
            confidence={confidence}
            loading={loading}
          />
        </div>
      </div>

      {showModal && (
        <EventModal
          location={selectedLocation}
          anomalyData={anomalyData}
          setAnomalyData={setAnomalyData}
          dimensions={dimensions}
          onSubmit={handleAnomalySubmit}
          onClose={() => setShowModal(false)}
          loading={loading}
        />
      )}

      {showAdmin && (
        <AdminPanel
          events={events}
          dimensions={dimensions}
          onEventUpdate={fetchEvents}
          onClose={() => setShowAdmin(false)}
        />
      )}
    </div>
  );
}

export default App;
