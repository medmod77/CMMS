import React, { useState } from 'react';
import { X, Copy, Loader2 } from 'lucide-react';
import { Machine } from '../types';
import { useMachines } from '../context/MachineContext';

interface MachineDuplicateModalProps {
  machine: Machine;
  onClose: () => void;
  onSuccess: (newMachineId: string) => void;
}

export const MachineDuplicateModal: React.FC<MachineDuplicateModalProps> = ({
  machine,
  onClose,
  onSuccess
}) => {
  const { machines, addMachine } = useMachines();
  const [newCode, setNewCode] = useState(`${machine.code}-COPY`);
  const [newName, setNewName] = useState(`${machine.name} (نسخه ۲)`);
  const [newLocation, setNewLocation] = useState(machine.generalSpecs.location || '');
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState('');

  const handleDuplicate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const trimmedCode = newCode.trim();
    const trimmedName = newName.trim();

    if (!trimmedCode || !trimmedName) {
      setError('کد و نام دستگاه الزامی است.');
      return;
    }

    if (machines.some(m => m.code.toLowerCase() === trimmedCode.toLowerCase())) {
      setError('این کد دستگاه قبلاً در سیستم ثبت شده است. لطفاً کد دیگری وارد کنید.');
      return;
    }

    setIsProcessing(true);
    try {
      const newId = crypto.randomUUID();
      const duplicatedMachine: Machine = {
        ...machine,
        id: newId,
        code: trimmedCode,
        name: trimmedName,
        generalSpecs: {
          ...machine.generalSpecs,
          location: newLocation.trim(),
          serialNumber: '' // reset serial number for new physical machine
        },
        // Clone motors with new IDs
        motors: (machine.motors || []).map(m => ({ ...m, id: crypto.randomUUID() })),
        // Clone parts with new IDs
        parts: (machine.parts || []).map(p => ({ ...p, id: crypto.randomUUID() })),
        // Clone consumables templates with new IDs and reset replacement dates to fresh
        consumables: (machine.consumables || []).map(c => ({
          ...c,
          id: crypto.randomUUID(),
          lastReplaced: '',
          nextReplacementDate: ''
        })),
        attachments: [],
        maintenanceHistory: [],
        dailyChecklists: []
      };

      await addMachine(duplicatedMachine);
      onSuccess(newId);
      onClose();
    } catch (err) {
      setError('خطا در تکثیر دستگاه در دیتابیس.');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden border border-slate-100 animate-in fade-in zoom-in duration-200">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50">
          <div className="flex items-center gap-2">
            <Copy className="w-5 h-5 text-indigo-600" />
            <h3 className="text-base font-bold text-slate-800">
              تکثیر و کپی کردن دستگاه مشابه
            </h3>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg hover:bg-slate-200 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleDuplicate} className="p-6 space-y-4">
          <p className="text-xs text-slate-600 bg-indigo-50/60 p-3 rounded-xl border border-indigo-100">
            تمامی مشخصات فنی، الکتروموتورها، قطعات یدکی و قالب‌های مواد مصرفی از دستگاه <strong>{machine.name}</strong> کپی خواهند شد، در حالی که سوابق تعمیراتی دستگاه جدید دست‌نخورده باقی می‌ماند.
          </p>

          {error && (
            <div className="p-3 bg-rose-50 text-rose-700 text-xs rounded-lg border border-rose-200">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              کد دستگاه جدید <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              value={newCode}
              onChange={(e) => setNewCode(e.target.value)}
              className="w-full text-sm rounded-lg border border-slate-300 p-2 font-mono"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              نام دستگاه جدید <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              className="w-full text-sm rounded-lg border border-slate-300 p-2"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              محل استقرار دستگاه جدید
            </label>
            <input
              type="text"
              value={newLocation}
              onChange={(e) => setNewLocation(e.target.value)}
              placeholder="مثلاً سالن ۲، خط ۳"
              className="w-full text-sm rounded-lg border border-slate-300 p-2"
            />
          </div>

          {/* Footer */}
          <div className="pt-3 flex items-center justify-end gap-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
            >
              انصراف
            </button>
            <button
              type="submit"
              disabled={isProcessing}
              className="flex items-center gap-1.5 px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold shadow transition-colors"
            >
              {isProcessing ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  در حال تکثیر...
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" />
                  تکثیر دستگاه
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
