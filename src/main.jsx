import React from 'react';
import ReactDOM from 'react-dom/client';
import './styles/globals.css';
import { AuthProvider } from './contexts/AuthContext';
import ErrorBoundary from './components/ErrorBoundary';
import App from './App';

// Ask the browser to keep Nexo's data when space runs low (granted silently for sites people use often).
navigator.storage?.persist?.().catch(() => {});

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ErrorBoundary>
      <AuthProvider>
        <App />
      </AuthProvider>
    </ErrorBoundary>
  </React.StrictMode>
);
