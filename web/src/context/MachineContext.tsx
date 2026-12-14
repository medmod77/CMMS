import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { Machine, MaintenanceRecord } from '../types';
import { useAuth } from './AuthContext';
import { useSync } from './SyncContext';
import { syncCollection } from '../lib/syncClient';
import { mockMachines } from '../data/mockMachines';

const LOCAL_STORAGE_KEY = 'factory_cmms_machines_cache_v2';

interface MachineContextType {
  machines: Machine[];
  totalCatalogCount: number;
  isSyncing: boolean;
  pendingSyncCount: number;
  isOfflineMode: boolean;
  replaceAllMachines: (machines: Machine[]) => void;
  addMachine: (m: Machine) => Promise<void>;
  updateMachine: (id: string, m: Machine) => Promise<void>;
  deleteMachine: (id: string) => Promise<void>;
  updateMaintenanceRecord: (machineId: string, recordId: string, updatedRecord: Partial<MaintenanceRecord>) => Promise<void>;
  syncCatalogToServer: () => Promise<{ success: boolean; count: number; error?: string }>;
  syncOfflineQueue: () => Promise<void>;
}

const MachineContext = createContext<MachineContextType | undefined>(undefined);

export function MachineProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const { registerCollection, markChanged, pending } = useSync();

  const [machines, setMachines] = useState<Machine[]>(() => {
    try {
      const cached = localStorage.getItem(LOCAL_STORAGE_KEY);
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (e) {
      console.warn('Failed to parse local machines cache, using defaults', e);
    }
    return mockMachines;
  });

  const [isSyncing, setIsSyncing] = useState(false);
  const [isOfflineMode, setIsOfflineMode] = useState<boolean>(
    () => (typeof navigator !== 'undefined' ? !navigator.onLine : false),
  );

  const machinesRef = useRef(machines);
  machinesRef.current = machines;

  const saveToLocalCache = useCallback((updatedList: Machine[]) => {
    try {
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(updatedList));
    } catch (e) {
      console.warn('LocalStorage save failed (possible quota exceeded):', e);
    }
  }, []);

  // Stamp every write with who did it and when. Doing it here means no caller
  // can forget it, so the audit trail is consistent across the whole app.
  const stamp = useCallback((m: Machine) => ({
    ...m,
    updatedAt: new Date().toISOString(),
    updatedBy: user?.displayName || user?.username || 'نامشخص',
  }), [user]);

  const commit = useCallback((updater: (prev: Machine[]) => Machine[], id: string) => {
    setMachines((prev) => {
      const updated = updater(prev);
      saveToLocalCache(updated);
      return updated;
    });
    markChanged('machines', id);
  }, [saveToLocalCache, markChanged]);

  useEffect(() => {
    window.addEventListener('online', () => setIsOfflineMode(false));
    window.addEventListener('offline', () => setIsOfflineMode(true));
    return () => {
      window.removeEventListener('online', () => setIsOfflineMode(false));
      window.removeEventListener('offline', () => setIsOfflineMode(true));
    };
  }, []);

  // Expose this collection to the sync engine.
  useEffect(() => {
    registerCollection(
      'machines',
      () => machinesRef.current,
      (records) => {
        if (!Array.isArray(records) || records.length === 0) return;
        setMachines(records as Machine[]);
        saveToLocalCache(records as Machine[]);
      },
    );
  }, [registerCollection, saveToLocalCache]);

  const replaceAllMachines = (next: Machine[]) => {
    const stamped = next.map((m) => stamp(m));
    setMachines(stamped);
    saveToLocalCache(stamped);
    stamped.forEach((m) => markChanged('machines', m.id));
  };

  const addMachine = async (m: Machine) => {
    commit((prev) => [stamp(m), ...prev.filter((item) => item.id !== m.id)], m.id);
  };

  const updateMachine = async (id: string, m: Machine) => {
    commit((prev) => prev.map((item) => (item.id === id ? stamp(m) : item)), id);
  };

  const deleteMachine = async (id: string) => {
    commit((prev) => prev.filter((item) => item.id !== id), id);
  };

  const updateMaintenanceRecord = async (
    machineId: string,
    recordId: string,
    updatedRecord: Partial<MaintenanceRecord>,
  ) => {
    const currentMachine = machinesRef.current.find((m) => m.id === machineId);
    if (!currentMachine) return;

    const history = currentMachine.maintenanceHistory || [];
    const updatedHistory = history.map((rec) =>
      rec.id === recordId ? { ...rec, ...updatedRecord } : rec,
    );

    await updateMachine(machineId, { ...currentMachine, maintenanceHistory: updatedHistory });
  };

  // Push the full catalogue to the plant server (manager's "sync" button).
  const syncCatalogToServer = useCallback(async () => {
    if (!user) {
      return { success: false, count: 0, error: 'برای همگام‌سازی ابتدا وارد سامانه شوید.' };
    }
    if (isOfflineMode || !navigator.onLine) {
      return { success: false, count: 0, error: 'ارتباط با سرور کارخانه برقرار نیست. داده‌ها در همین دستگاه ذخیره شده و بعداً ارسال می‌شوند.' };
    }
    setIsSyncing(true);
    try {
      const { records } = await syncCollection('machines', machinesRef.current, {
        replace: true,
        user,
      });
      setMachines(records as Machine[]);
      saveToLocalCache(records as Machine[]);
      setIsSyncing(false);
      return { success: true, count: records.length };
    } catch (error: any) {
      setIsSyncing(false);
      return { success: false, count: 0, error: error?.message || 'خطا در همگام‌سازی با سرور' };
    }
  }, [user, isOfflineMode, saveToLocalCache]);

  const syncOfflineQueue = useCallback(async () => {
    const { records } = await syncCollection('machines', machinesRef.current, { user });
    if (records.length > 0) {
      setMachines(records as Machine[]);
      saveToLocalCache(records as Machine[]);
    }
  }, [user, saveToLocalCache]);

  return (
    <MachineContext.Provider
      value={{
        machines,
        totalCatalogCount: mockMachines.length,
        isSyncing,
        pendingSyncCount: pending,
        isOfflineMode,
        replaceAllMachines,
        addMachine,
        updateMachine,
        deleteMachine,
        updateMaintenanceRecord,
        syncCatalogToServer,
        syncOfflineQueue,
      }}
    >
      {children}
    </MachineContext.Provider>
  );
}

export const useMachines = () => {
  const context = useContext(MachineContext);
  if (!context) throw new Error('useMachines must be used within MachineProvider');
  return context;
};
