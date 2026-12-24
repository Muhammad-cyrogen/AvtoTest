import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { AuthProvider } from './context/AuthContext';
import { ScriptProvider } from './context/ScriptContext';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ScriptProvider>
      <AuthProvider>
        <App />
      </AuthProvider>
    </ScriptProvider>
  </StrictMode>
);
