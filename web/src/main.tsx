import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { AuthProvider } from './context/AuthContext';
import { SyncProvider } from './context/SyncContext';
import { MachineProvider } from './context/MachineContext';
import { CMMSProvider } from './context/CMMSContext';
import { registerServiceWorker } from './serviceWorkerRegistration';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AuthProvider>
      {/* SyncProvider wraps the data providers: they register their
          collections with it, and it drives the shared-server sync. */}
      <SyncProvider>
        <MachineProvider>
          <CMMSProvider>
            <App />
          </CMMSProvider>
        </MachineProvider>
      </SyncProvider>
    </AuthProvider>
  </StrictMode>,
);

// Offline shell for the plant floor. Only active outside dev/preview.
registerServiceWorker();
