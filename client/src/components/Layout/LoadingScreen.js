import React from 'react';

const LoadingScreen = () => (
  <div className="loading-screen">
    <div className="loading-logo">💳</div>
    <div className="spinner" style={{ width: 32, height: 32 }} />
    <p className="loading-text">Loading BillTracker Pro...</p>
  </div>
);

export default LoadingScreen;
