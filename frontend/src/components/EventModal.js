import React from 'react';

function EventModal({
  location,
  anomalyData,
  setAnomalyData,
  dimensions,
  onSubmit,
  onClose,
  loading,
}) {
  const dimensionNames = Object.keys(dimensions || {});
  const subtypes = anomalyData.dimension
    ? Object.keys(dimensions[anomalyData.dimension] || {})
    : [];
  const patterns =
    anomalyData.dimension && anomalyData.subtype
      ? dimensions[anomalyData.dimension][anomalyData.subtype] || []
      : [];

  const canSubmit =
    anomalyData.dimension && anomalyData.subtype && anomalyData.pattern && !loading;

  const handleDimensionChange = (e) =>
    setAnomalyData({ ...anomalyData, dimension: e.target.value, subtype: '', pattern: '' });

  const handleSubtypeChange = (e) =>
    setAnomalyData({ ...anomalyData, subtype: e.target.value, pattern: '' });

  const handlePatternChange = (e) =>
    setAnomalyData({ ...anomalyData, pattern: e.target.value });

  const handleDescriptionChange = (e) =>
    setAnomalyData({ ...anomalyData, description: e.target.value });

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <h2>REPORT ANOMALY</h2>

        {location && (
          <div className="field">
            <label>Location</label>
            <input
              type="text"
              readOnly
              value={`${location.lat.toFixed(4)}, ${location.lng.toFixed(4)}`}
            />
          </div>
        )}

        <div className="field">
          <label>Dimension</label>
          <select value={anomalyData.dimension} onChange={handleDimensionChange}>
            <option value="">— Select dimension —</option>
            {dimensionNames.map((d) => (
              <option key={d} value={d}>{d}</option>
            ))}
          </select>
        </div>

        <div className="field">
          <label>Subtype</label>
          <select
            value={anomalyData.subtype}
            onChange={handleSubtypeChange}
            disabled={!anomalyData.dimension}
          >
            <option value="">— Select subtype —</option>
            {subtypes.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>

        <div className="field">
          <label>Pattern</label>
          <select
            value={anomalyData.pattern}
            onChange={handlePatternChange}
            disabled={!anomalyData.subtype}
          >
            <option value="">— Select pattern —</option>
            {patterns.map((p) => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>
        </div>

        <div className="field">
          <label>Description (optional)</label>
          <textarea
            value={anomalyData.description}
            onChange={handleDescriptionChange}
            placeholder="What was observed? Source of the signal?"
          />
        </div>

        <div className="actions">
          <button className="btn-submit" onClick={onSubmit} disabled={!canSubmit}>
            {loading ? 'Matching…' : 'Match against history'}
          </button>
          <button className="btn-cancel" onClick={onClose}>Cancel</button>
        </div>
      </div>
    </div>
  );
}

export default EventModal;
