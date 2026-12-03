import React from 'react';
import ReactDOM from 'react-dom/client';
import './styles/tokens.css';
import './styles/base.css';
import './styles/components.css';
import App from './App';
import { scheduleAfterFirstPaint } from './components/Reveal';
import { initAnalytics } from './utils/analytics';

scheduleAfterFirstPaint(() => {
  initAnalytics();
}, 1000);

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
