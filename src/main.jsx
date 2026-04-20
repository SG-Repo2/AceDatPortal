import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { seedLocalPortalStorage } from './lib/localSeedStorage';
import './styles/index.css';
import './styles/farwa.css';

if (import.meta.env.DEV && typeof window !== 'undefined') {
  window.seedAceTheDatLocal = (options = {}) => {
    const seeded = seedLocalPortalStorage(options);
    if (seeded && options.reload !== false) {
      window.location.reload();
    }
    return seeded;
  };
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <App />
);
