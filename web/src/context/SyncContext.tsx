import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { useAuth } from './AuthContext';
import {
  syncCollection, markDirty, pendingCount, getQueuedIds, clearQueue,
  resetLastSync, commitSyncWatermark, CollectionName, ApiError,
} from '../lib/syncClient';

export type SyncState = 'idle' | 'syncing' | 'error' | 'offline';

interface SyncContextType {
  state: SyncState;
  lastSyncedAt: number | null;
  pending: number;
  errorMessage: string | null;
  /** Register a collection's current records so sync can push them. */
  registerCollection: (name: CollectionName, getRecords: () => any[], applyRecords: (records: any[]) => void) => void;
  markChanged: (name: CollectionName, id: string) => void;
  syncNow: () => Promise<void>;
  clearAllQueues: () => void;
}

const SyncContext = createContext<SyncContextType | undefined>(undefined);

const COLLECTIONS: CollectionName[] = [
  'machines', 'workOrders', 'spareParts', 'stockTransactions',
  'operatingHours', 'rcaRecords', 'knowledgeArticles', 'dailyChecklists',
];

interface Registered {
  getRecords: () => any[];
  applyRecords: (records: any[]) => void;
}

export function SyncProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [state, setState] = useState<SyncState>('idle');
  const [lastSyncedAt, setLastSyncedAt] = useState<number | null>(null);
  const [pending, setPending] = useState<number>(() => pendingCount());
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const registry = useRef<Map<CollectionName, Registered>>(new Map());
  const running = useRef(false);

  const registerCollection = useCallback(
    (name: CollectionName, getRecords: () => any[], applyRecords: (records: any[]) => void) => {
      registry.current.set(name, { getRecords, applyRecords });
    },
    [],
  );

  const markChanged = useCallback((name: CollectionName, id: string) => {
    markDirty(name, id);
    setPending(pendingCount());
  }, []);

  const clearAllQueues = useCallback(() => {
    clearQueue();
    setPending(0);
  }, []);

  const syncNow = useCallback(async () => {
    if (running.current) return;
    if (!user) return;
    running.current = true;
    setState('syncing');
    setErrorMessage(null);
    let highestServerTime = 0;

    try {
      for (const name of COLLECTIONS) {
        const entry = registry.current.get(name);
        if (!entry) continue;

        // Always pull, even with an empty outbox: a user who has just signed
        // in must receive the records their colleagues have entered. Skipping
        // empty collections would leave them looking at stale local data only.
        const { records, serverTime } = await syncCollection(name, entry.getRecords(), { user });
        // An empty server collection must never wipe the data already on this
        // device — only a manager's explicit replace is allowed to do that.
        if (records.length > 0) entry.applyRecords(records);
        if (serverTime > highestServerTime) highestServerTime = serverTime;
      }
      // The watermark comes from the server clock, so client/server time drift
      // can never make this device skip records written moments later.
      commitSyncWatermark(highestServerTime || Date.now());
      setLastSyncedAt(Date.now());
      setState('idle');
    } catch (err) {
      if (err instanceof ApiError && err.status === 0) {
        setState('offline');
        setErrorMessage('ارتباط با سرور کارخانه برقرار نیست. کارهای شما در همین دستگاه ذخیره و بعداً ارسال می‌شود.');
      } else if (err instanceof ApiError && err.status === 401) {
        setState('error');
        setErrorMessage('نشست شما منقضی شده است. دوباره وارد شوید.');
      } else {
        setState('error');
        setErrorMessage(err instanceof Error ? err.message : 'همگام‌سازی ناموفق بود.');
      }
    } finally {
      running.current = false;
      setPending(pendingCount());
    }
  }, [user]);

  // Push queued edits whenever the app regains connectivity.
  useEffect(() => {
    if (!user) return;
    const onOnline = () => { syncNow(); };
    window.addEventListener('online', onOnline);
    const interval = setInterval(() => {
      if (navigator.onLine && pendingCount() > 0) syncNow();
    }, 20000);
    return () => {
      window.removeEventListener('online', onOnline);
      clearInterval(interval);
    };
  }, [user, syncNow]);

  // First sync after sign-in pulls the shared plant data.
  useEffect(() => {
    if (user) {
      resetLastSync();
      syncNow();
    }
  }, [user, syncNow]);

  return (
    <SyncContext.Provider
      value={{
        state, lastSyncedAt, pending, errorMessage,
        registerCollection, markChanged, syncNow, clearAllQueues,
      }}
    >
      {children}
    </SyncContext.Provider>
  );
}

export const useSync = () => {
  const context = useContext(SyncContext);
  if (!context) throw new Error('useSync must be used within SyncProvider');
  return context;
};
