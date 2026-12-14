/// <reference types="vite/client" />
// Service Worker Registration for Offline Factory Mode

export function unregisterAndClearCaches(): Promise<void> {
  if (typeof window === 'undefined') return Promise.resolve();

  const unregisterPromise = 'serviceWorker' in navigator
    ? navigator.serviceWorker.getRegistrations().then((registrations) => {
        return Promise.all(registrations.map((r) => r.unregister()));
      }).catch((e) => {
        console.warn('SW unregister note:', e);
      })
    : Promise.resolve();

  const clearCachesPromise = 'caches' in window
    ? caches.keys().then((names) => {
        return Promise.all(names.map((name) => caches.delete(name)));
      }).catch((e) => {
        console.warn('Caches delete note:', e);
      })
    : Promise.resolve();

  return Promise.all([unregisterPromise, clearCachesPromise]).then(() => undefined);
}

export function registerServiceWorker(onSuccess?: () => void, onUpdate?: () => void) {
  // In development, preview (run.app), or iframe contexts, do NOT register SW to avoid stale React chunk collisions
  const isDevOrPreview = 
    import.meta.env.DEV || 
    (typeof window !== 'undefined' && (
      window.location.hostname === 'localhost' || 
      window.location.hostname.includes('run.app') ||
      window.location.hostname.includes('webcontainer')
    ));

  if (isDevOrPreview) {
    // Proactively clean up any previous service workers
    unregisterAndClearCaches();
    return;
  }

  if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      const swUrl = '/sw.js';

      navigator.serviceWorker
        .register(swUrl)
        .then((registration) => {
          registration.onupdatefound = () => {
            const installingWorker = registration.installing;
            if (installingWorker == null) return;
            installingWorker.onstatechange = () => {
              if (installingWorker.state === 'installed') {
                if (navigator.serviceWorker.controller) {
                  if (onUpdate) onUpdate();
                } else {
                  if (onSuccess) onSuccess();
                }
              }
            };
          };
        })
        .catch((error) => {
          console.warn('Service worker registration note:', error);
        });
    });
  }
}

export function unregisterServiceWorker() {
  unregisterAndClearCaches();
}
