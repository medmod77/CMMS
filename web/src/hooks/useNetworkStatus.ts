import { useState, useEffect, useCallback } from 'react';

export interface NetworkStatus {
  isOnline: boolean;
  offlineSince: Date | null;
  lastSyncTime: Date | null;
}

export function useNetworkStatus() {
  const [isOnline, setIsOnline] = useState<boolean>(() => {
    return typeof navigator !== 'undefined' ? navigator.onLine : true;
  });

  const [offlineSince, setOfflineSince] = useState<Date | null>(() => {
    return typeof navigator !== 'undefined' && !navigator.onLine ? new Date() : null;
  });

  const [lastSyncTime, setLastSyncTime] = useState<Date | null>(() => new Date());

  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      setOfflineSince(null);
      setLastSyncTime(new Date());
    };

    const handleOffline = () => {
      setIsOnline(false);
      setOfflineSince(new Date());
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const markSynced = useCallback(() => {
    setLastSyncTime(new Date());
  }, []);

  return {
    isOnline,
    offlineSince,
    lastSyncTime,
    markSynced
  };
}
