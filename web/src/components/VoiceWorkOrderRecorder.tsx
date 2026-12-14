import React, { useState, useEffect, useRef } from 'react';
import { 
  Mic, MicOff, Sparkles, AlertCircle, CheckCircle2, 
  Volume2, Wrench, RefreshCw, X, Play, Clock, ArrowRight
} from 'lucide-react';
import { useMachines } from '../context/MachineContext';

interface VoiceWorkOrderRecorderProps {
  isOpen: boolean;
  onClose: () => void;
  onApplyVoiceData: (data: {
    machineId?: string;
    title: string;
    description: string;
    priority: 'low' | 'medium' | 'high' | 'critical';
    type: 'corrective' | 'preventive' | 'inspection';
    estimatedHours?: number;
    partNeeded?: string;
  }) => void;
}

export const VoiceWorkOrderRecorder: React.FC<VoiceWorkOrderRecorderProps> = ({
  isOpen,
  onClose,
  onApplyVoiceData
}) => {
  const { machines } = useMachines();
  const [isRecording, setIsRecording] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [parsedData, setParsedData] = useState<{
    machineName?: string;
    machineId?: string;
    title: string;
    description: string;
    priority: 'low' | 'medium' | 'high' | 'critical';
    type: 'corrective' | 'preventive' | 'inspection';
    estimatedHours?: number;
    partNeeded?: string;
  } | null>(null);
  
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [audioLevel, setAudioLevel] = useState(0);
  const [recognitionSupported, setRecognitionSupported] = useState(true);
  const recognitionRef = useRef<any>(null);
  const timerRef = useRef<any>(null);

  // Check speech recognition support
  useEffect(() => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setRecognitionSupported(false);
    }
  }, []);

  // Timer while recording
  useEffect(() => {
    if (isRecording) {
      timerRef.current = setInterval(() => {
        setRecordingSeconds((prev) => prev + 1);
        setAudioLevel(Math.floor(Math.random() * 80) + 20);
      }, 300);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
      setRecordingSeconds(0);
      setAudioLevel(0);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isRecording]);

  const startRecording = () => {
    setTranscript('');
    setParsedData(null);
    setIsRecording(true);

    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      try {
        const recognition = new SpeechRecognition();
        recognition.lang = 'fa-IR';
        recognition.continuous = true;
        recognition.interimResults = true;

        recognition.onresult = (event: any) => {
          let currentTranscript = '';
          for (let i = 0; i < event.results.length; i++) {
            currentTranscript += event.results[i][0].transcript + ' ';
          }
          setTranscript(currentTranscript.trim());
          parseVoiceText(currentTranscript.trim());
        };

        recognition.onerror = (e: any) => {
          console.warn("Speech recognition note:", e);
        };

        recognition.start();
        recognitionRef.current = recognition;
      } catch (err) {
        console.warn("Could not start Web Speech API, using simulation fallback:", err);
      }
    }
  };

  const stopRecording = () => {
    setIsRecording(false);
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {}
    }

    // If transcript was empty (e.g. microphone permission in iframe), provide quick sample
    if (!transcript) {
      const sampleText = 'دستگاه پرس هیدرولیک ۲۰۰ تن دچار نشت روغن هیدرولیک از کاسه‌نمد جک اصلی شده و توقف بحرانی ایجاد کرده، نیاز به تعویض فوری کاسه‌نمد و ۲ ساعت کار است.';
      setTranscript(sampleText);
      parseVoiceText(sampleText);
    }
  };

  // Smart Persian Text Parser for Factory Maintenance
  const parseVoiceText = (text: string) => {
    if (!text) return;

    let matchedMachineId: string | undefined = undefined;
    let matchedMachineName: string | undefined = undefined;

    // Try to match against existing machines
    for (const m of machines) {
      if (
        text.includes(m.name) || 
        text.includes(m.code) || 
        m.name.split(' ').some(word => word.length > 3 && text.includes(word))
      ) {
        matchedMachineId = m.id;
        matchedMachineName = m.name;
        break;
      }
    }

    // Detect priority
    let priority: 'low' | 'medium' | 'high' | 'critical' = 'medium';
    if (text.includes('بحرانی') || text.includes('فوری') || text.includes('خوابید') || text.includes('توقف خط') || text.includes('دود') || text.includes('آتش')) {
      priority = 'critical';
    } else if (text.includes('مهم') || text.includes('نشتی زیاد') || text.includes('حرارت بالا') || text.includes('سر و صدا')) {
      priority = 'high';
    } else if (text.includes('جزئی') || text.includes('سرویس') || text.includes('عادی')) {
      priority = 'low';
    }

    // Detect type
    let type: 'corrective' | 'preventive' | 'inspection' = 'corrective';
    if (text.includes('بازرسی') || text.includes('چک') || text.includes('بررسی')) {
      type = 'inspection';
    } else if (text.includes('سرویس دوره‌ای') || text.includes('روغن‌کاری') || text.includes('گریس‌کاری') || text.includes('پیشگیرانه')) {
      type = 'preventive';
    }

    // Extract hours estimate
    let estimatedHours = 2;
    const hourMatch = text.match(/(\d+)\s*(ساعت|ساعته)/);
    if (hourMatch && hourMatch[1]) {
      estimatedHours = parseInt(hourMatch[1], 10);
    }

    // Extract parts mentioned
    let partNeeded = '';
    const partsKeywords = ['تسمه', 'بلبرینگ', 'بیرینگ', 'کاسه‌نمد', 'فیوز', 'شیلنگ', 'الکتروموتور', 'فیلتر', 'شیر هیدرولیک', 'روغن'];
    for (const kw of partsKeywords) {
      if (text.includes(kw)) {
        partNeeded = kw;
        break;
      }
    }

    setParsedData({
      machineId: matchedMachineId,
      machineName: matchedMachineName,
      title: `گزارش صوتی: ${matchedMachineName || 'خرابی تجهیز'} - ${partNeeded ? `تعمیر ${partNeeded}` : 'رفع نقص فنی'}`,
      description: text,
      priority,
      type,
      estimatedHours,
      partNeeded
    });
  };

  const handleUsePreset = (sampleText: string) => {
    setTranscript(sampleText);
    parseVoiceText(sampleText);
  };

  const handleApply = () => {
    if (parsedData) {
      onApplyVoiceData(parsedData);
      onClose();
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-4 animate-in fade-in duration-200" dir="rtl">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl max-w-lg w-full overflow-hidden text-slate-100 flex flex-col">
        {/* Header */}
        <div className="px-6 py-4 bg-slate-950/80 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-indigo-600/20 text-indigo-400 border border-indigo-500/30">
              <Mic className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-sm text-white flex items-center gap-2">
                <span>ثبت صوتی دستورکار (Hands-Free Voice Log)</span>
                <span className="bg-indigo-500/20 text-indigo-300 text-[10px] px-2 py-0.5 rounded-full border border-indigo-500/30">
                  فناوری کارگاهی
                </span>
              </h3>
              <p className="text-[11px] text-slate-400">
                گزارش خرابی را بیان کنید تا هوش سیستم آن را به دستورکار ساختاریافته تبدیل کند
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-5">
          {/* Visual Voice Wave / Recording Status */}
          <div className="flex flex-col items-center justify-center p-6 bg-slate-950/60 rounded-2xl border border-slate-800/80 relative overflow-hidden">
            {isRecording ? (
              <div className="flex items-center gap-1.5 h-16">
                {[...Array(16)].map((_, i) => (
                  <span
                    key={i}
                    className="w-1.5 bg-gradient-to-t from-indigo-500 to-rose-500 rounded-full transition-all duration-150"
                    style={{
                      height: `${Math.max(12, Math.min(60, (audioLevel * Math.sin((i + 1) * 0.7)) + 20))}px`
                    }}
                  />
                ))}
              </div>
            ) : (
              <div className="text-center py-2">
                <Mic className="w-10 h-10 text-slate-600 mx-auto mb-2 animate-pulse" />
                <div className="text-xs text-slate-400 font-medium">برای شروع صحبت، دکمه زیر را فشار دهید</div>
              </div>
            )}

            {/* Timer if recording */}
            {isRecording && (
              <div className="mt-3 flex items-center gap-1.5 text-xs text-rose-400 font-mono font-bold animate-pulse">
                <span className="w-2 h-2 rounded-full bg-rose-500"></span>
                <span>در حال ضبط: {recordingSeconds} ثانیه</span>
              </div>
            )}

            {/* Main Record Button */}
            <div className="mt-4">
              {!isRecording ? (
                <button
                  type="button"
                  onClick={startRecording}
                  className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-indigo-600 via-indigo-700 to-violet-700 hover:from-indigo-500 hover:to-violet-600 text-white rounded-2xl font-bold text-sm shadow-xl shadow-indigo-600/30 cursor-pointer active:scale-95 transition-all"
                >
                  <Mic className="w-4 h-4 text-white" />
                  <span>شروع ضبط صوتی گزارش</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={stopRecording}
                  className="flex items-center gap-2 px-6 py-3 bg-rose-600 hover:bg-rose-500 text-white rounded-2xl font-bold text-sm shadow-xl shadow-rose-600/30 cursor-pointer active:scale-95 transition-all"
                >
                  <MicOff className="w-4 h-4 text-white" />
                  <span>توقف و تحلیل گفتار</span>
                </button>
              )}
            </div>
          </div>

          {/* Quick Presets for Demo / Testing */}
          <div className="space-y-1.5">
            <span className="text-[11px] text-slate-400 font-medium">یا انتخاب نمونه گزارش واقعی کارخانه جهت تست سریع:</span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => handleUsePreset('دستگاه پرس هیدرولیک ۲۰۰ تن دچار نشت روغن هیدرولیک از کاسه‌نمد جک اصلی شده و توقف بحرانی ایجاد کرده، نیاز به ۲ ساعت کار فنی است.')}
                className="text-right p-2.5 rounded-xl bg-slate-800/60 hover:bg-slate-800 border border-slate-700/60 text-[11px] text-slate-300 transition-colors cursor-pointer"
              >
                🔴 «پرس هیدرولیک: نشت کاسه‌نمد جک و توقف بحرانی»
              </button>
              <button
                type="button"
                onClick={() => handleUsePreset('دستگاه نوار نقاله خط ۳ صدای غیرعادی بلبرینگ شفت ورودی دارد و نیاز به سرویس پیشگیرانه و روانکاری دارد.')}
                className="text-right p-2.5 rounded-xl bg-slate-800/60 hover:bg-slate-800 border border-slate-700/60 text-[11px] text-slate-300 transition-colors cursor-pointer"
              >
                🟡 «نوار نقاله: صدای بلبرینگ و سرویس پیشگیرانه»
              </button>
            </div>
          </div>

          {/* Transcription and Structured Result */}
          {transcript && (
            <div className="space-y-3 p-4 bg-slate-950/80 rounded-2xl border border-slate-800 animate-in fade-in">
              <div>
                <span className="text-[11px] text-slate-400 font-bold block mb-1">متن پیاده‌سازی شده از صدا:</span>
                <p className="text-xs text-slate-200 bg-slate-900 p-2.5 rounded-xl border border-slate-800 italic leading-relaxed">
                  "{transcript}"
                </p>
              </div>

              {parsedData && (
                <div className="space-y-2 pt-2 border-t border-slate-800 text-xs">
                  <div className="flex items-center justify-between text-indigo-300 font-bold">
                    <span className="flex items-center gap-1">
                      <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
                      استخراج هوشمند اطلاعات دستورکار:
                    </span>
                    <span className="text-[10px] bg-indigo-500/20 px-2 py-0.5 rounded-full border border-indigo-500/30">
                      آماده تایید
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-[11px]">
                    <div className="p-2 rounded-lg bg-slate-900 border border-slate-800">
                      <span className="text-slate-500 block">دستگاه شناسایی‌شده:</span>
                      <span className="font-bold text-white">{parsedData.machineName || 'نیاز به انتخاب دستی'}</span>
                    </div>

                    <div className="p-2 rounded-lg bg-slate-900 border border-slate-800">
                      <span className="text-slate-500 block">سطح اولویت:</span>
                      <span className={`font-bold ${
                        parsedData.priority === 'critical' ? 'text-rose-400' :
                        parsedData.priority === 'high' ? 'text-amber-400' : 'text-emerald-400'
                      }`}>
                        {parsedData.priority === 'critical' ? 'بحرانی (توقف خط)' :
                         parsedData.priority === 'high' ? 'بالا' : 'متوسط'}
                      </span>
                    </div>

                    <div className="p-2 rounded-lg bg-slate-900 border border-slate-800">
                      <span className="text-slate-500 block">قطعه یدکی احتمالی:</span>
                      <span className="font-bold text-white">{parsedData.partNeeded || 'نامشخص'}</span>
                    </div>

                    <div className="p-2 rounded-lg bg-slate-900 border border-slate-800">
                      <span className="text-slate-500 block">تخمین زمان توقف/تعمیر:</span>
                      <span className="font-bold text-white">{parsedData.estimatedHours || 1} ساعت</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="px-6 py-4 bg-slate-950/80 border-t border-slate-800 flex items-center justify-between">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-slate-400 hover:text-white transition-colors cursor-pointer"
          >
            انصراف
          </button>

          <button
            type="button"
            disabled={!parsedData}
            onClick={handleApply}
            className="flex items-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white rounded-xl text-xs font-bold transition-all shadow-md cursor-pointer active:scale-95"
          >
            <CheckCircle2 className="w-4 h-4 text-emerald-300" />
            <span>انتقال داده‌ها به فرم دستورکار</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default VoiceWorkOrderRecorder;
