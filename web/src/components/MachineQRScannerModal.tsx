import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  X, Camera, RefreshCw, Zap, ZapOff, Upload, 
  AlertCircle, CheckCircle2, Search, ArrowLeft, 
  ExternalLink, Plus, Sparkles, SwitchCamera
} from 'lucide-react';
import jsQR from 'jsqr';
import { useMachines } from '../context/MachineContext';
import { Machine } from '../types';

interface MachineQRScannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onMachineSelected?: (machine: Machine) => void;
}

export const MachineQRScannerModal: React.FC<MachineQRScannerModalProps> = ({
  isOpen,
  onClose,
  onMachineSelected,
}) => {
  const navigate = useNavigate();
  const { machines } = useMachines();

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const animFrameIdRef = useRef<number | null>(null);
  const isScanningRef = useRef<boolean>(false);

  const [hasPermission, setHasPermission] = useState<boolean | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [videoDevices, setVideoDevices] = useState<MediaDeviceInfo[]>([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState<string>('');
  const [torchAvailable, setTorchAvailable] = useState<boolean>(false);
  const [isTorchOn, setIsTorchOn] = useState<boolean>(false);
  const [detectedMachine, setDetectedMachine] = useState<Machine | null>(null);
  const [unrecognizedCode, setUnrecognizedCode] = useState<string | null>(null);
  const [manualQuery, setManualQuery] = useState<string>('');
  const [activeTab, setActiveTab] = useState<'camera' | 'manual'>('camera');
  const [isProcessingImage, setIsProcessingImage] = useState<boolean>(false);

  // Play pleasant acoustic feedback when tag is scanned
  const playScanChime = useCallback(() => {
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      if (ctx.state === 'suspended') {
        ctx.resume();
      }
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, ctx.currentTime); // A5 note
      osc.frequency.exponentialRampToValueAtTime(1320, ctx.currentTime + 0.12); // E6
      gain.gain.setValueAtTime(0.18, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.2);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.2);

      if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
        navigator.vibrate([60, 40, 80]);
      }
    } catch {
      // Audio or vibration not permitted or supported
    }
  }, []);

  // Find a machine by scanned raw text
  const matchMachineFromRaw = useCallback((raw: string): Machine | null => {
    if (!raw) return null;
    const clean = raw.trim();

    // 1. Direct machine ID match
    let found = machines.find(m => m.id === clean);
    if (found) return found;

    // 2. Machine Code match (case-insensitive) e.g. "EXT-01"
    found = machines.find(m => m.code.toLowerCase() === clean.toLowerCase());
    if (found) return found;

    // 3. Match from full URL / pathname (e.g. "https://domain.com/machines/m-01" or "/machines/EXT-01")
    const urlMatch = clean.match(/\/machines\/([a-zA-Z0-9_-]+)/);
    if (urlMatch && urlMatch[1]) {
      const extractedKey = urlMatch[1];
      found = machines.find(m => m.id === extractedKey || m.code.toLowerCase() === extractedKey.toLowerCase());
      if (found) return found;
    }

    // 4. Try parsing JSON payload (e.g. {"machineId": "m-01"} or {"code": "EXT-01"})
    try {
      if (clean.startsWith('{') && clean.endsWith('}')) {
        const parsed = JSON.parse(clean);
        const candidate = parsed.id || parsed.machineId || parsed.code;
        if (candidate) {
          found = machines.find(m => m.id === candidate || m.code.toLowerCase() === String(candidate).toLowerCase());
          if (found) return found;
        }
      }
    } catch {
      // Not JSON
    }

    // 5. Match by Serial Number or exact Machine Name
    found = machines.find(m => 
      (m.generalSpecs.serialNumber && m.generalSpecs.serialNumber.toLowerCase() === clean.toLowerCase()) ||
      (m.name.toLowerCase() === clean.toLowerCase())
    );
    if (found) return found;

    return null;
  }, [machines]);

  // Stop camera media stream and cleanup
  const stopCamera = useCallback(() => {
    isScanningRef.current = false;
    if (animFrameIdRef.current) {
      cancelAnimationFrame(animFrameIdRef.current);
      animFrameIdRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => {
        try {
          track.stop();
        } catch {
          // ignore
        }
      });
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setIsTorchOn(false);
    setTorchAvailable(false);
  }, []);

  // Process a successful detection
  const handleSuccessfulMatch = useCallback((machine: Machine) => {
    isScanningRef.current = false;
    playScanChime();
    setDetectedMachine(machine);
    setUnrecognizedCode(null);

    // Give visual confirmation for 600ms then navigate to machine details
    setTimeout(() => {
      stopCamera();
      if (onMachineSelected) {
        onMachineSelected(machine);
      } else {
        navigate(`/machines/${machine.id}`);
      }
      onClose();
    }, 700);
  }, [navigate, onClose, onMachineSelected, playScanChime, stopCamera]);

  // Handle scanned raw string
  const handleDecodedString = useCallback((decoded: string) => {
    if (!decoded) return;
    const match = matchMachineFromRaw(decoded);
    if (match) {
      handleSuccessfulMatch(match);
    } else {
      playScanChime();
      setUnrecognizedCode(decoded);
      // Keep camera running so they can re-scan or choose manual action
    }
  }, [handleSuccessfulMatch, matchMachineFromRaw, playScanChime]);

  // Decode frame using jsQR and native BarcodeDetector if available
  const scanVideoFrame = useCallback(async () => {
    if (!isScanningRef.current) return;
    const video = videoRef.current;
    const canvas = canvasRef.current;

    if (video && video.readyState === video.HAVE_ENOUGH_DATA && canvas) {
      const width = video.videoWidth;
      const height = video.videoHeight;

      if (width > 0 && height > 0) {
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });

        if (ctx) {
          ctx.drawImage(video, 0, 0, width, height);

          let decodedText: string | null = null;

          // 1. Try native BarcodeDetector API if supported
          if ('BarcodeDetector' in window) {
            try {
              const BarcodeDetectorClass = (window as unknown as { BarcodeDetector: new (opts?: { formats: string[] }) => { detect: (src: ImageBitmapSource) => Promise<Array<{ rawValue: string }>> } }).BarcodeDetector;
              const detector = new BarcodeDetectorClass({ formats: ['qr_code', 'code_128', 'code_39', 'ean_13', 'data_matrix'] });
              const barcodes = await detector.detect(canvas);
              if (barcodes && barcodes.length > 0 && barcodes[0].rawValue) {
                decodedText = barcodes[0].rawValue;
              }
            } catch {
              // Fallback to jsQR
            }
          }

          // 2. jsQR fallback for universal cross-browser decoding
          if (!decodedText) {
            try {
              const imageData = ctx.getImageData(0, 0, width, height);
              const qrCode = jsQR(imageData.data, imageData.width, imageData.height, {
                inversionAttempts: 'attemptBoth'
              });
              if (qrCode && qrCode.data) {
                decodedText = qrCode.data;
              }
            } catch {
              // Ignore frame decode exceptions
            }
          }

          if (decodedText) {
            handleDecodedString(decodedText);
            return; // pause scan loop until state handles it
          }
        }
      }
    }

    if (isScanningRef.current) {
      animFrameIdRef.current = requestAnimationFrame(scanVideoFrame);
    }
  }, [handleDecodedString]);

  // Start camera with selected constraints
  const startCamera = useCallback(async (deviceId?: string) => {
    stopCamera();
    setErrorMessage(null);
    setHasPermission(null);
    setDetectedMachine(null);
    setUnrecognizedCode(null);

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setHasPermission(false);
      setErrorMessage('مرورگر شما یا محیط فعلی از دسترسی به دوربین پشتیبانی نمی‌کند. لطفاً از گزینه بارگذاری عکس یا ورود کد دستگاه استفاده کنید.');
      return;
    }

    try {
      const constraints: MediaStreamConstraints = {
        video: deviceId 
          ? { deviceId: { exact: deviceId } }
          : {
              facingMode: { ideal: 'environment' },
              width: { ideal: 1280 },
              height: { ideal: 720 }
            },
        audio: false
      };

      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia(constraints);
      } catch (err) {
        // If ideal environment facingMode fails (common on some desktop webcams), retry simple video: true
        stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      }

      streamRef.current = stream;
      setHasPermission(true);

      // Check if torch/flashlight is supported on active video track
      const track = stream.getVideoTracks()[0];
      if (track) {
        const capabilities = (track.getCapabilities ? track.getCapabilities() : {}) as { torch?: boolean };
        setTorchAvailable(Boolean(capabilities && capabilities.torch));
      }

      // Enumerate camera devices for device switcher
      try {
        const devices = await navigator.mediaDevices.enumerateDevices();
        const videoInputs = devices.filter(d => d.kind === 'videoinput');
        setVideoDevices(videoInputs);
        if (!selectedDeviceId && track) {
          const activeDevice = videoInputs.find(d => d.label === track.label);
          if (activeDevice) {
            setSelectedDeviceId(activeDevice.deviceId);
          }
        }
      } catch {
        // ignore enumerate failure
      }

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.setAttribute('playsinline', 'true'); // Required for iOS Safari
        await videoRef.current.play();
        isScanningRef.current = true;
        animFrameIdRef.current = requestAnimationFrame(scanVideoFrame);
      }
    } catch (err: unknown) {
      console.warn('Camera start error:', err);
      setHasPermission(false);
      const errorObj = err as Error;
      if (errorObj.name === 'NotAllowedError' || errorObj.name === 'PermissionDeniedError') {
        setErrorMessage('دسترسی به دوربین توسط کاربر مسدود شده است. لطفاً در تنظیمات مرورگر اجازه دسترسی به دوربین را فعال کنید.');
      } else if (errorObj.name === 'NotFoundError' || errorObj.name === 'DevicesNotFoundError') {
        setErrorMessage('هیچ دوربینی در دستگاه شما یافت نشد.');
      } else {
        setErrorMessage('خطا در راه‌اندازی دوربین. لطفاً از ورود دستی کد دستگاه استفاده فرمایید.');
      }
    }
  }, [scanVideoFrame, selectedDeviceId, stopCamera]);

  // Toggle Torch/Flashlight
  const toggleTorch = async () => {
    if (!streamRef.current || !torchAvailable) return;
    const track = streamRef.current.getVideoTracks()[0];
    if (track) {
      try {
        const newTorch = !isTorchOn;
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        await (track as any).applyConstraints({
          advanced: [{ torch: newTorch }]
        });
        setIsTorchOn(newTorch);
      } catch (e) {
        console.warn('Torch constraint error:', e);
      }
    }
  };

  // Switch between front/back or multiple cameras
  const handleSwitchCamera = () => {
    if (videoDevices.length < 2) return;
    const currentIndex = videoDevices.findIndex(d => d.deviceId === selectedDeviceId);
    const nextIndex = (currentIndex + 1) % videoDevices.length;
    const nextDevice = videoDevices[nextIndex];
    setSelectedDeviceId(nextDevice.deviceId);
    startCamera(nextDevice.deviceId);
  };

  // Handle uploaded QR code image from gallery / file
  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setIsProcessingImage(true);
    setErrorMessage(null);
    setUnrecognizedCode(null);

    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = async () => {
        const canvas = canvasRef.current || document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          setIsProcessingImage(false);
          return;
        }
        ctx.drawImage(img, 0, 0);

        let decoded: string | null = null;

        // Try BarcodeDetector
        if ('BarcodeDetector' in window) {
          try {
            const BarcodeDetectorClass = (window as unknown as { BarcodeDetector: new (opts?: { formats: string[] }) => { detect: (src: ImageBitmapSource) => Promise<Array<{ rawValue: string }>> } }).BarcodeDetector;
            const detector = new BarcodeDetectorClass({ formats: ['qr_code', 'code_128', 'code_39', 'ean_13', 'data_matrix'] });
            const barcodes = await detector.detect(canvas);
            if (barcodes && barcodes.length > 0 && barcodes[0].rawValue) {
              decoded = barcodes[0].rawValue;
            }
          } catch {
            // fallback
          }
        }

        // Try jsQR
        if (!decoded) {
          try {
            const imgData = ctx.getImageData(0, 0, img.width, img.height);
            const qr = jsQR(imgData.data, imgData.width, imgData.height, { inversionAttempts: 'attemptBoth' });
            if (qr && qr.data) {
              decoded = qr.data;
            }
          } catch (err) {
            console.warn('Image decode error:', err);
          }
        }

        setIsProcessingImage(false);

        if (decoded) {
          handleDecodedString(decoded);
        } else {
          setErrorMessage('هیچ کد QR یا بارکد معتبری در تصویر ارسالی یافت نشد. لطفاً از زاویه نزدیک‌تر و با نور کافی تصویربرداری فرمایید.');
        }
      };
      img.src = e.target?.result as string;
    };
    reader.readAsDataURL(file);
    // Reset file input value so user can upload same photo again if needed
    event.target.value = '';
  };

  // Filtered machines for manual quick-picker
  const filteredMachines = machines.filter(m => {
    if (!manualQuery.trim()) return false;
    const q = manualQuery.toLowerCase();
    return (
      m.code.toLowerCase().includes(q) ||
      m.name.toLowerCase().includes(q) ||
      (m.generalSpecs.location && m.generalSpecs.location.toLowerCase().includes(q)) ||
      (m.generalSpecs.model && m.generalSpecs.model.toLowerCase().includes(q))
    );
  }).slice(0, 5);

  // Initialize camera when opened
  useEffect(() => {
    if (isOpen) {
      if (activeTab === 'camera') {
        startCamera(selectedDeviceId);
      }
    } else {
      stopCamera();
      setDetectedMachine(null);
      setUnrecognizedCode(null);
      setErrorMessage(null);
    }
    return () => {
      stopCamera();
    };
  }, [isOpen, activeTab, selectedDeviceId, startCamera, stopCamera]);

  if (!isOpen) return null;

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-md p-4 animate-in fade-in duration-200"
      dir="rtl"
    >
      {/* Hidden offscreen canvas for frame sampling */}
      <canvas ref={canvasRef} className="hidden" />

      <div className="relative w-full max-w-lg bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 bg-slate-900 border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-indigo-600/20 text-indigo-400 rounded-xl border border-indigo-500/30">
              <Camera className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-white flex items-center gap-2">
                اسکن پلاک و تگ QR دستگاه
                <span className="text-[10px] font-normal bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 px-2 py-0.5 rounded-full">
                  دوربین هوشمند
                </span>
              </h2>
              <p className="text-[11px] text-slate-400">
                پلاک QR دستگاه را روبروی دوربین بگیرید تا مستقیماً به شناسنامه منتقل شوید
              </p>
            </div>
          </div>

          <button
            onClick={() => {
              stopCamera();
              onClose();
            }}
            className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl transition-colors cursor-pointer"
            title="بستن پنجره"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Toggle (Camera vs Manual Code) */}
        <div className="flex border-b border-slate-800 bg-slate-950/50 p-1.5 gap-1.5 shrink-0">
          <button
            onClick={() => {
              setActiveTab('camera');
              startCamera(selectedDeviceId);
            }}
            className={`flex-1 py-2 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 transition-all cursor-pointer ${
              activeTab === 'camera'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
            }`}
          >
            <Camera className="w-4 h-4" />
            اسکن زنده با دوربین
          </button>
          <button
            onClick={() => {
              setActiveTab('manual');
              stopCamera();
            }}
            className={`flex-1 py-2 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 transition-all cursor-pointer ${
              activeTab === 'manual'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
            }`}
          >
            <Search className="w-4 h-4" />
            ورود دستی کد یا جستجو
          </button>
        </div>

        {/* Body Content */}
        <div className="flex-1 overflow-y-auto p-5 flex flex-col">
          {activeTab === 'camera' ? (
            <div className="flex flex-col items-center justify-center gap-4">
              {/* Camera Viewport Container */}
              <div className="relative w-full aspect-square max-w-[340px] bg-black rounded-2xl overflow-hidden shadow-inner border-2 border-slate-800 flex items-center justify-center">
                {/* Live Video Feed */}
                <video
                  ref={videoRef}
                  className="w-full h-full object-cover"
                  autoPlay
                  playsInline
                  muted
                />

                {/* Laser Scanning Animation Reticle */}
                {hasPermission && !detectedMachine && (
                  <div className="absolute inset-0 pointer-events-none flex items-center justify-center p-8">
                    {/* Corner Target Markers */}
                    <div className="relative w-full h-full border-2 border-indigo-400/40 rounded-xl">
                      {/* Top-Right Corner */}
                      <span className="absolute -top-1 -right-1 w-6 h-6 border-t-4 border-r-4 border-indigo-400 rounded-tr-lg shadow-[0_0_10px_rgba(99,102,241,0.8)]" />
                      {/* Top-Left Corner */}
                      <span className="absolute -top-1 -left-1 w-6 h-6 border-t-4 border-l-4 border-indigo-400 rounded-tl-lg shadow-[0_0_10px_rgba(99,102,241,0.8)]" />
                      {/* Bottom-Right Corner */}
                      <span className="absolute -bottom-1 -right-1 w-6 h-6 border-b-4 border-r-4 border-indigo-400 rounded-br-lg shadow-[0_0_10px_rgba(99,102,241,0.8)]" />
                      {/* Bottom-Left Corner */}
                      <span className="absolute -bottom-1 -left-1 w-6 h-6 border-b-4 border-l-4 border-indigo-400 rounded-bl-lg shadow-[0_0_10px_rgba(99,102,241,0.8)]" />

                      {/* Moving Laser Beam */}
                      <div className="absolute left-2 right-2 h-0.5 bg-gradient-to-r from-transparent via-emerald-400 to-transparent shadow-[0_0_15px_#34d399] animate-[scannerLaser_2.4s_ease-in-out_infinite]" />
                    </div>
                  </div>
                )}

                {/* Camera Permission Loading State */}
                {hasPermission === null && (
                  <div className="absolute inset-0 bg-slate-950/90 flex flex-col items-center justify-center gap-3 p-6 text-center">
                    <RefreshCw className="w-8 h-8 text-indigo-400 animate-spin" />
                    <p className="text-xs font-semibold text-slate-200">
                      در حال اتصال به دوربین دستگاه...
                    </p>
                    <span className="text-[11px] text-slate-400">
                      لطفاً در صورت نمایش اعلان مرورگر، دسترسی به دوربین را تایید فرمایید
                    </span>
                  </div>
                )}

                {/* Camera Permission Denied or Failed */}
                {hasPermission === false && (
                  <div className="absolute inset-0 bg-slate-950/95 flex flex-col items-center justify-center gap-3 p-6 text-center z-20">
                    <div className="w-12 h-12 bg-rose-500/20 text-rose-400 rounded-full flex items-center justify-center border border-rose-500/30">
                      <AlertCircle className="w-6 h-6" />
                    </div>
                    <p className="text-xs font-bold text-white">
                      عدم دسترسی به دوربین
                    </p>
                    <p className="text-[11px] text-slate-400 leading-relaxed max-w-xs">
                      {errorMessage || 'دسترسی دوربین مسدود است یا در این محیط پشتیبانی نمی‌شود.'}
                    </p>
                    <div className="flex flex-col gap-2 w-full max-w-xs mt-2">
                      <button
                        onClick={() => startCamera(selectedDeviceId)}
                        className="w-full py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-semibold transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        تلاش مجدد اتصال به دوربین
                      </button>
                      <button
                        onClick={() => setActiveTab('manual')}
                        className="w-full py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-medium transition-colors cursor-pointer"
                      >
                        انتقال به جستجو و ورود دستی
                      </button>
                    </div>
                  </div>
                )}

                {/* Detected Machine Success Flash Overlay */}
                {detectedMachine && (
                  <div className="absolute inset-0 bg-emerald-950/90 backdrop-blur-xs flex flex-col items-center justify-center gap-3 p-6 text-center animate-in zoom-in-95 duration-200 z-30">
                    <div className="w-16 h-16 bg-emerald-500 text-white rounded-full flex items-center justify-center shadow-lg shadow-emerald-500/50 animate-bounce">
                      <CheckCircle2 className="w-9 h-9" />
                    </div>
                    <div>
                      <span className="text-[10px] font-bold bg-emerald-500/30 text-emerald-300 border border-emerald-500/50 px-2.5 py-0.5 rounded-full">
                        تگ پلاک تایید شد
                      </span>
                      <h3 className="text-base font-bold text-white mt-1.5">
                        {detectedMachine.name}
                      </h3>
                      <p className="text-xs font-mono text-emerald-300 mt-0.5 font-bold">
                        کد: {detectedMachine.code}
                      </p>
                    </div>
                    <p className="text-[11px] text-slate-300 flex items-center gap-1 mt-1">
                      <span>در حال انتقال به شناسنامه فنی...</span>
                    </p>
                  </div>
                )}
              </div>

              {/* Viewfinder Controls Bar (Torch, Switch Camera, Gallery Upload) */}
              <div className="flex items-center justify-between w-full max-w-[340px] px-2 py-1 bg-slate-800/60 border border-slate-700/60 rounded-xl text-xs text-slate-300">
                {/* Torch Toggle */}
                {torchAvailable ? (
                  <button
                    onClick={toggleTorch}
                    className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer ${
                      isTorchOn 
                        ? 'bg-amber-400 text-slate-950 font-bold' 
                        : 'hover:bg-slate-700 text-slate-300'
                    }`}
                    title="روشن / خاموش کردن چراغ قوه دوربین"
                  >
                    {isTorchOn ? <Zap className="w-3.5 h-3.5 fill-current" /> : <ZapOff className="w-3.5 h-3.5" />}
                    <span>{isTorchOn ? 'فلاش روشن' : 'چراغ قوه'}</span>
                  </button>
                ) : (
                  <span className="text-[10px] text-slate-500 flex items-center gap-1">
                    <Sparkles className="w-3 h-3 text-slate-500" />
                    اسکن بلادرنگ فعال
                  </span>
                )}

                {/* Multiple Cameras Switcher */}
                {videoDevices.length > 1 && (
                  <button
                    onClick={handleSwitchCamera}
                    className="flex items-center gap-1.5 px-2.5 py-1.5 hover:bg-slate-700 rounded-lg text-slate-300 transition-colors cursor-pointer"
                    title="تغییر دوربین (پشت / جلو)"
                  >
                    <SwitchCamera className="w-3.5 h-3.5 text-indigo-400" />
                    <span>تغییر لنز</span>
                  </button>
                )}

                {/* Upload Photo from Gallery */}
                <label className="flex items-center gap-1.5 px-2.5 py-1.5 hover:bg-slate-700 rounded-lg text-slate-300 transition-colors cursor-pointer">
                  <Upload className="w-3.5 h-3.5 text-indigo-400" />
                  <span>انتخاب عکس</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleFileUpload}
                  />
                </label>
              </div>

              {/* Unrecognized Scanned Tag Warning Banner */}
              {unrecognizedCode && (
                <div className="w-full max-w-[340px] p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-200 text-xs flex flex-col gap-2 animate-in fade-in">
                  <div className="flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                    <div className="flex-1">
                      <p className="font-bold text-amber-300">
                        کد اسکن شد اما در سامانه یافت نشد!
                      </p>
                      <p className="text-[11px] text-slate-300 font-mono mt-0.5 break-all bg-slate-950/40 p-1 rounded">
                        {unrecognizedCode}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center justify-end gap-2 pt-1 border-t border-amber-500/20">
                    <button
                      onClick={() => {
                        stopCamera();
                        navigate(`/machines/new?code=${encodeURIComponent(unrecognizedCode)}`);
                        onClose();
                      }}
                      className="px-2.5 py-1 bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-lg font-bold text-[11px] flex items-center gap-1 cursor-pointer transition-colors"
                    >
                      <Plus className="w-3 h-3" />
                      تعریف دستگاه جدید با این کد
                    </button>
                    <button
                      onClick={() => setUnrecognizedCode(null)}
                      className="px-2 py-1 text-slate-400 hover:text-white text-[11px] cursor-pointer"
                    >
                      ادامه اسکن
                    </button>
                  </div>
                </div>
              )}

              {/* Processing Image Loader */}
              {isProcessingImage && (
                <div className="flex items-center gap-2 text-xs text-indigo-300 bg-indigo-950/50 border border-indigo-800 px-3 py-1.5 rounded-lg">
                  <RefreshCw className="w-3.5 h-3.5 animate-spin text-indigo-400" />
                  <span>در حال پردازش و استخراج بارکد از تصویر...</span>
                </div>
              )}
            </div>
          ) : (
            /* Manual Search & Quick Jump Tab */
            <div className="flex flex-col gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  کد، نام یا شماره سریال دستگاه را وارد نمایید:
                </label>
                <div className="relative">
                  <Search className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input
                    type="text"
                    value={manualQuery}
                    onChange={(e) => setManualQuery(e.target.value)}
                    placeholder="مثال: EXT-01، اکسترودر، خط ۴..."
                    className="w-full pr-10 pl-4 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                    autoFocus
                  />
                  {manualQuery && (
                    <button
                      onClick={() => setManualQuery('')}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>

              {/* Search Results / Machine Suggestions */}
              {manualQuery.trim() ? (
                <div className="flex flex-col gap-2">
                  <span className="text-[11px] font-semibold text-slate-400">
                    نتایج منطبق ({filteredMachines.length} دستگاه):
                  </span>
                  {filteredMachines.length > 0 ? (
                    <div className="flex flex-col gap-2">
                      {filteredMachines.map(m => (
                        <div
                          key={m.id}
                          onClick={() => {
                            handleSuccessfulMatch(m);
                          }}
                          className="flex items-center justify-between p-3 bg-slate-800/80 hover:bg-slate-700 border border-slate-700/60 rounded-xl cursor-pointer transition-all group"
                        >
                          <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-lg bg-indigo-600/20 text-indigo-400 border border-indigo-500/30 flex items-center justify-center font-mono text-xs font-bold">
                              {m.code.substring(0, 3)}
                            </div>
                            <div>
                              <div className="text-xs font-bold text-white group-hover:text-indigo-300 transition-colors">
                                {m.name}
                              </div>
                              <div className="text-[11px] text-slate-400 flex items-center gap-2 mt-0.5">
                                <span className="font-mono text-indigo-400 font-bold">{m.code}</span>
                                <span>·</span>
                                <span>{m.generalSpecs.location || 'خط تولید'}</span>
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-1 text-xs text-indigo-400 group-hover:-translate-x-1 transition-transform">
                            <span>ورود</span>
                            <ArrowLeft className="w-3.5 h-3.5" />
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="p-6 text-center bg-slate-950/40 rounded-xl border border-slate-800/60 text-slate-400 text-xs">
                      هیچ دستگاهی با عبارت «{manualQuery}» یافت نشد.
                    </div>
                  )}
                </div>
              ) : (
                /* Quick Shortcuts to recent/critical machines */
                <div className="flex flex-col gap-2.5">
                  <span className="text-[11px] font-semibold text-slate-400">
                    ماشین‌آلات پرتردد کارخانه (جهت دسترسی سریع):
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {machines.slice(0, 6).map(m => (
                      <button
                        key={m.id}
                        onClick={() => handleSuccessfulMatch(m)}
                        className="flex items-center justify-between p-2.5 bg-slate-800/60 hover:bg-slate-700/80 border border-slate-700/50 rounded-xl text-right transition-colors cursor-pointer group"
                      >
                        <div className="truncate">
                          <p className="text-xs font-bold text-white group-hover:text-indigo-300 truncate">
                            {m.name}
                          </p>
                          <p className="text-[10px] font-mono text-indigo-400 font-bold mt-0.5">
                            {m.code}
                          </p>
                        </div>
                        <ExternalLink className="w-3.5 h-3.5 text-slate-500 group-hover:text-indigo-400 shrink-0 mr-2" />
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer / Guidance */}
        <div className="px-5 py-3 bg-slate-950/70 border-t border-slate-800 text-[11px] text-slate-400 flex items-center justify-between shrink-0">
          <span className="flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
            سازگار با تگ‌های چاپی، بارکد استاندارد و QR پلاک
          </span>
          <button
            onClick={() => {
              stopCamera();
              onClose();
            }}
            className="text-slate-400 hover:text-white transition-colors"
          >
            انصراف
          </button>
        </div>
      </div>

      {/* Laser animation custom keyframes */}
      <style dangerouslySetInnerHTML={{ __html: `
        @keyframes scannerLaser {
          0% {
            top: 5%;
            opacity: 0.9;
          }
          50% {
            top: 92%;
            opacity: 1;
          }
          100% {
            top: 5%;
            opacity: 0.9;
          }
        }
      `}} />
    </div>
  );
};
