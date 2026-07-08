import React from 'react';

function AlertCard({ alert, confidence }) {
  const level =
    confidence >= 80 ? 'HIGH' : confidence >= 50 ? 'MEDIUM' : 'LOW';
  const levelClass =
    confidence >= 80 ? 'level-high' : confidence >= 50 ? 'level-medium' : 'level-low';

  return (
    <div className={`alert-card ${levelClass}`}>
      <div className="alert-header">
        <span className="alert-icon">⚠</span>
        <span className="alert-title">FINANCIAL ALERT</span>
        <span className={`alert-level ${levelClass}`}>{level} CONFIDENCE</span>
      </div>
      <div className="alert-body">{alert}</div>
      <div className="label" style={{ marginTop: 10 }}>
        Match confidence: {confidence}%
      </div>
      <div className="confidence-bar">
        <div className="fill" style={{ width: `${confidence}%` }} />
      </div>
    </div>
  );
}

export default AlertCard;
