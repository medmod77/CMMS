import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { SparePart, StockTransaction, WorkOrder, OperatingHourLog, RCARecord, KnowledgeArticle } from '../types';
import { initialSpareParts, initialStockTransactions } from '../data/mockSpareParts';
import { initialWorkOrders } from '../data/mockWorkOrders';
import { initialOperatingHours, initialRCARecords, initialKnowledgeArticles } from '../data/mockOperatingHours';
import { gregorianToJalali } from '../lib/persianCalendar';
import { useAuth } from './AuthContext';
import { useSync } from './SyncContext';
import { CollectionName } from '../lib/syncClient';

interface CMMSContextType {
  // 1. Spare Parts
  spareParts: SparePart[];
  stockTransactions: StockTransaction[];
  addSparePart: (part: Omit<SparePart, 'id'>) => void;
  updateSparePart: (id: string, part: Partial<SparePart>) => void;
  deleteSparePart: (id: string) => void;
  adjustStock: (partId: string, quantityDelta: number, reason: string, details?: { machineId?: string; machineName?: string; technician?: string }) => boolean;
  
  // 2. Work Orders
  workOrders: WorkOrder[];
  addWorkOrder: (wo: Omit<WorkOrder, 'id' | 'code'>) => void;
  updateWorkOrder: (id: string, wo: Partial<WorkOrder>) => void;
  updateWorkOrderStatus: (id: string, status: WorkOrder['status'], notes?: string, signature?: string) => void;
  deleteWorkOrder: (id: string) => void;
  replaceAllWorkOrders: (workOrders: WorkOrder[]) => void;
  replaceAllSpareParts: (parts: SparePart[]) => void;
  
  // 3. Operating Hours
  operatingHours: OperatingHourLog[];
  updateOperatingHours: (machineId: string, newHours: number, updatedBy: string) => void;

  // 4. Root Cause Analysis (RCA)
  rcaRecords: RCARecord[];
  addRCARecord: (rca: Omit<RCARecord, 'id'>) => void;

  // 5. Knowledge Base
  knowledgeArticles: KnowledgeArticle[];
  addKnowledgeArticle: (article: Omit<KnowledgeArticle, 'id'>) => void;

  // Global counts for badges
  criticalStockCount: number;
  pendingWorkOrdersCount: number;
}

const CMMSContext = createContext<CMMSContextType | undefined>(undefined);

export function CMMSProvider({ children }: { children: React.ReactNode }) {
  // Local storage keys
  const SP_KEY = 'factory_cmms_spare_parts_v1';
  const TX_KEY = 'factory_cmms_transactions_v1';
  const WO_KEY = 'factory_cmms_work_orders_v1';
  const HR_KEY = 'factory_cmms_operating_hours_v1';
  const RCA_KEY = 'factory_cmms_rca_records_v1';
  const KB_KEY = 'factory_cmms_knowledge_base_v1';

  // 1. Spare parts & transactions
  const [spareParts, setSpareParts] = useState<SparePart[]>(() => {
    try {
      const saved = localStorage.getItem(SP_KEY);
      return saved ? JSON.parse(saved) : initialSpareParts;
    } catch {
      return initialSpareParts;
    }
  });

  const [stockTransactions, setStockTransactions] = useState<StockTransaction[]>(() => {
    try {
      const saved = localStorage.getItem(TX_KEY);
      return saved ? JSON.parse(saved) : initialStockTransactions;
    } catch {
      return initialStockTransactions;
    }
  });

  // 2. Work orders
  const [workOrders, setWorkOrders] = useState<WorkOrder[]>(() => {
    try {
      const saved = localStorage.getItem(WO_KEY);
      return saved ? JSON.parse(saved) : initialWorkOrders;
    } catch {
      return initialWorkOrders;
    }
  });

  // 3. Operating hours
  const [operatingHours, setOperatingHours] = useState<OperatingHourLog[]>(() => {
    try {
      const saved = localStorage.getItem(HR_KEY);
      return saved ? JSON.parse(saved) : initialOperatingHours;
    } catch {
      return initialOperatingHours;
    }
  });

  // 4. RCA
  const [rcaRecords, setRcaRecords] = useState<RCARecord[]>(() => {
    try {
      const saved = localStorage.getItem(RCA_KEY);
      return saved ? JSON.parse(saved) : initialRCARecords;
    } catch {
      return initialRCARecords;
    }
  });

  // 5. Knowledge Base
  const [knowledgeArticles, setKnowledgeArticles] = useState<KnowledgeArticle[]>(() => {
    try {
      const saved = localStorage.getItem(KB_KEY);
      return saved ? JSON.parse(saved) : initialKnowledgeArticles;
    } catch {
      return initialKnowledgeArticles;
    }
  });

  // Sync to local storage
  useEffect(() => {
    try { localStorage.setItem(SP_KEY, JSON.stringify(spareParts)); } catch {}
  }, [spareParts]);

  useEffect(() => {
    try { localStorage.setItem(TX_KEY, JSON.stringify(stockTransactions)); } catch {}
  }, [stockTransactions]);

  useEffect(() => {
    try { localStorage.setItem(WO_KEY, JSON.stringify(workOrders)); } catch {}
  }, [workOrders]);

  useEffect(() => {
    try { localStorage.setItem(HR_KEY, JSON.stringify(operatingHours)); } catch {}
  }, [operatingHours]);

  useEffect(() => {
    try { localStorage.setItem(RCA_KEY, JSON.stringify(rcaRecords)); } catch {}
  }, [rcaRecords]);

  useEffect(() => {
    try { localStorage.setItem(KB_KEY, JSON.stringify(knowledgeArticles)); } catch {}
  }, [knowledgeArticles]);

  // ---------------------------------------------------------------- sync wiring
  // Every collection below is registered with the sync engine and stamped with
  // the acting user, so shared data always carries an audit trail.

  const { user } = useAuth();
  const { registerCollection, markChanged } = useSync();

  const byName = useRef({ spareParts, stockTransactions, workOrders, operatingHours, rcaRecords, knowledgeArticles });
  byName.current = { spareParts, stockTransactions, workOrders, operatingHours, rcaRecords, knowledgeArticles };

  const stamp = useCallback(<T extends { id: string }>(record: T): T => ({
    ...record,
    updatedAt: new Date().toISOString(),
    updatedBy: user?.displayName || user?.username || 'نامشخص',
  } as T), [user]);

  const register = useCallback(
    (name: CollectionName, key: keyof typeof byName.current, setter: (v: any[]) => void, storageKey: string) => {
      registerCollection(
        name,
        () => (byName.current[key] as any[]) || [],
        (records) => {
          if (!Array.isArray(records) || records.length === 0) return;
          setter(records);
          try { localStorage.setItem(storageKey, JSON.stringify(records)); } catch {}
        },
      );
    },
    [registerCollection],
  );

  useEffect(() => { register('spareParts', 'spareParts', setSpareParts as any, SP_KEY); }, [register]);
  useEffect(() => { register('stockTransactions', 'stockTransactions', setStockTransactions as any, TX_KEY); }, [register]);
  useEffect(() => { register('workOrders', 'workOrders', setWorkOrders as any, WO_KEY); }, [register]);
  useEffect(() => { register('operatingHours', 'operatingHours', setOperatingHours as any, HR_KEY); }, [register]);
  useEffect(() => { register('rcaRecords', 'rcaRecords', setRcaRecords as any, RCA_KEY); }, [register]);
  useEffect(() => { register('knowledgeArticles', 'knowledgeArticles', setKnowledgeArticles as any, KB_KEY); }, [register]);

  // Spare Parts methods
  const addSparePart = (part: Omit<SparePart, 'id'>) => {
    const newId = `sp-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const newPart: SparePart = { ...part, id: newId, updatedBy: user?.displayName || 'نامشخص' };
    setSpareParts((prev) => [newPart, ...prev]);
    markChanged('spareParts', newId);
  };

  const updateSparePart = (id: string, updated: Partial<SparePart>) => {
    setSpareParts((prev) => prev.map((p) => (p.id === id ? stamp({ ...p, ...updated }) : p)));
    markChanged('spareParts', id);
  };

  const deleteSparePart = (id: string) => {
    setSpareParts((prev) => prev.filter((p) => p.id !== id));
    markChanged('spareParts', id);
  };

  // Adjust stock (receipt or consumption) with automatic transaction logging
  const adjustStock = (
    partId: string,
    quantityDelta: number,
    reason: string,
    details?: { machineId?: string; machineName?: string; technician?: string }
  ): boolean => {
    const part = spareParts.find((p) => p.id === partId);
    if (!part) return false;

    // Check if enough stock for reduction
    if (quantityDelta < 0 && part.currentStock + quantityDelta < 0) {
      return false; // Insufficient stock
    }

    const newStock = Math.max(0, part.currentStock + quantityDelta);
    updateSparePart(partId, { currentStock: newStock });

    const newTx: StockTransaction = {
      id: `tx-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      partId,
      partName: part.name,
      type: quantityDelta > 0 ? 'in' : 'out',
      quantity: Math.abs(quantityDelta),
      unitCost: part.unitCost,
      totalCost: Math.abs(quantityDelta) * part.unitCost,
      date: new Date().toLocaleDateString('fa-IR'),
      machineId: details?.machineId,
      machineName: details?.machineName,
      technician: user?.displayName || details?.technician || 'انباردار کارخانه',
      notes: reason,
      updatedBy: user?.displayName || 'نامشخص',
    };

    setStockTransactions((prev) => [newTx, ...prev]);
    markChanged('stockTransactions', newTx.id);
    return true;
  };

  // Work Orders methods
  const addWorkOrder = (wo: Omit<WorkOrder, 'id' | 'code'>) => {
    const currentJalaliYear = gregorianToJalali(new Date()).jy;
    let newId = '';
    setWorkOrders((prev) => {
      // Suffix must be unique within the year, otherwise two orders share a code.
      const used = new Set(prev.map((w) => w.code).filter((c) => c?.startsWith(`WO-${currentJalaliYear}-`)));
      let code = '';
      do {
        code = `WO-${currentJalaliYear}-${String(Math.floor(Math.random() * 900) + 100)}`;
      } while (used.has(code));

      newId = `wo-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      const newWo: WorkOrder = {
        ...wo,
        id: newId,
        code,
        status: wo.status || 'pending',
        requestDate: wo.requestDate || new Date().toLocaleDateString('fa-IR'),
        // The signed-in user is the requester unless the form named someone else.
        requestedBy: wo.requestedBy || user?.displayName || 'نامشخص',
        updatedBy: user?.displayName || user?.username || 'نامشخص',
      };
      return [newWo, ...prev];
    });
    if (newId) markChanged('workOrders', newId);
  };

  const updateWorkOrder = (id: string, updated: Partial<WorkOrder>) => {
    setWorkOrders((prev) => prev.map((item) => (item.id === id ? stamp({ ...item, ...updated }) : item)));
    markChanged('workOrders', id);
  };

  const updateWorkOrderStatus = (id: string, status: WorkOrder['status'], notes?: string, signature?: string) => {
    setWorkOrders((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        return stamp({
          ...item,
          status,
          ...(notes ? { actionTaken: notes } : {}),
          ...(signature ? { signature } : {}),
          ...(status === 'completed' ? { completionDate: new Date().toLocaleDateString('fa-IR') } : {}),
        });
      })
    );
    markChanged('workOrders', id);
  };

  const deleteWorkOrder = (id: string) => {
    setWorkOrders((prev) => prev.filter((item) => item.id !== id));
    markChanged('workOrders', id);
  };

  const replaceAllWorkOrders = (next: WorkOrder[]) => {
    const stamped = next.map((w) => stamp(w));
    setWorkOrders(stamped);
    try { localStorage.setItem(WO_KEY, JSON.stringify(stamped)); } catch {}
    stamped.forEach((w) => markChanged('workOrders', w.id));
  };

  const replaceAllSpareParts = (next: SparePart[]) => {
    const stamped = next.map((p) => stamp(p));
    setSpareParts(stamped);
    try { localStorage.setItem(SP_KEY, JSON.stringify(stamped)); } catch {}
    stamped.forEach((p) => markChanged('spareParts', p.id));
  };

  // Operating Hours methods
  const updateOperatingHours = (machineId: string, newHours: number, updatedBy: string) => {
    setOperatingHours((prev) => {
      const exists = prev.find((h) => h.machineId === machineId);
      const today = new Date().toLocaleDateString('fa-IR');
      // The signed-in user always wins over whatever the form passed in, so the
      // log shows who actually edited the meter reading.
      const editor = user?.displayName || updatedBy;
      if (exists) {
        return prev.map((h) =>
          h.machineId === machineId
            ? stamp({ ...h, currentHours: newHours, lastUpdated: today, updatedBy: editor })
            : h
        );
      } else {
        return [
          ...prev,
          stamp({
            id: `hr-${machineId}`,
            machineId,
            machineName: `دستگاه ${machineId}`,
            currentHours: newHours,
            lastServiceHours: newHours,
            serviceIntervalHours: 1000,
            lastUpdated: today,
            updatedBy: editor,
            monthlyAverageHours: 250,
          }),
        ];
      }
    });
    const logId = `hr-${machineId}`;
    markChanged('operatingHours', logId);
  };

  // RCA methods
  const addRCARecord = (rca: Omit<RCARecord, 'id'>) => {
    const newId = `rca-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const newRecord: RCARecord = {
      ...rca,
      id: newId,
      teamLeader: rca.teamLeader || user?.displayName || 'نامشخص',
      updatedBy: user?.displayName || 'نامشخص',
    };
    setRcaRecords((prev) => [newRecord, ...prev]);
    markChanged('rcaRecords', newId);
  };

  // Knowledge Base methods
  const addKnowledgeArticle = (article: Omit<KnowledgeArticle, 'id'>) => {
    const newId = `kb-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const newArticle: KnowledgeArticle = {
      ...article,
      id: newId,
      updatedBy: user?.displayName || 'نامشخص',
    };
    setKnowledgeArticles((prev) => [newArticle, ...prev]);
    markChanged('knowledgeArticles', newId);
  };

  // Alert counts
  const criticalStockCount = spareParts.filter((p) => p.currentStock <= p.minStock).length;
  const pendingWorkOrdersCount = workOrders.filter((wo) => wo.status === 'pending' || wo.status === 'assigned').length;

  return (
    <CMMSContext.Provider
      value={{
        spareParts,
        stockTransactions,
        addSparePart,
        updateSparePart,
        deleteSparePart,
        adjustStock,
        workOrders,
        addWorkOrder,
        updateWorkOrder,
        updateWorkOrderStatus,
        deleteWorkOrder,
        replaceAllWorkOrders,
        replaceAllSpareParts,
        operatingHours,
        updateOperatingHours,
        rcaRecords,
        addRCARecord,
        knowledgeArticles,
        addKnowledgeArticle,
        criticalStockCount,
        pendingWorkOrdersCount
      }}
    >
      {children}
    </CMMSContext.Provider>
  );
}

export const useCMMS = () => {
  const context = useContext(CMMSContext);
  if (!context) throw new Error('useCMMS must be used within a CMMSProvider');
  return context;
};
