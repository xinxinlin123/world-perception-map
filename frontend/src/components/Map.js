import React, { useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Fix Leaflet icon issue with webpack bundling
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: require('leaflet/dist/images/marker-icon-2x.png'),
  iconUrl: require('leaflet/dist/images/marker-icon.png'),
  shadowUrl: require('leaflet/dist/images/marker-shadow.png'),
});

// Gold marker for the user-reported anomaly location
const anomalyIcon = new L.DivIcon({
  className: 'anomaly-marker',
  html: '<div class="anomaly-dot"></div><div class="anomaly-pulse"></div>',
  iconSize: [20, 20],
  iconAnchor: [10, 10],
});

function MapClickHandler({ onMapClick }) {
  useMapEvents({
    click: (e) => {
      onMapClick(e.latlng.lat, e.latlng.lng);
    },
  });
  return null;
}

function Map({ onLocationSelect, markers = [] }) {
  const [position, setPosition] = useState(null);

  const handleMapClick = (lat, lng) => {
    setPosition({ lat, lng });
    onLocationSelect(lat, lng);
  };

  return (
    <MapContainer
      center={[20, 0]}
      zoom={2}
      minZoom={2}
      style={{ height: '100%', width: '100%' }}
      zoomControl={true}
      worldCopyJump={true}
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <MapClickHandler onMapClick={handleMapClick} />

      {position && (
        <Marker position={[position.lat, position.lng]} icon={anomalyIcon}>
          <Popup>
            <strong>Anomaly reported here</strong>
            <br />
            {position.lat.toFixed(3)}, {position.lng.toFixed(3)}
          </Popup>
        </Marker>
      )}

      {markers.map((m, idx) => (
        <Marker key={idx} position={[m.lat, m.lng]}>
          <Popup>
            <strong>{m.event}</strong>
            <br />
            {m.year} {m.verified ? '· VERIFIED' : '· pending'}
            {m.similarity != null && (
              <>
                <br />
                Similarity: {m.similarity}%
              </>
            )}
            <br />
            Impact: {m.financial_impact}
          </Popup>
        </Marker>
      ))}
    </MapContainer>
  );
}

export default Map;
