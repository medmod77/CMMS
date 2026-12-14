import React, { useRef } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Machine } from '../types';
import { Printer, X, Download, Copy, Check } from 'lucide-react';
import { useState } from 'react';

interface MachineQRCodeModalProps {
  machine: Machine;
  onClose: () => void;
}

export const MachineQRCodeModal: React.FC<MachineQRCodeModalProps> = ({ machine, onClose }) => {
  const [copied, setCopied] = useState(false);
  const printRef = useRef<HTMLDivElement>(null);

  // Machine link to open directly when scanned by mobile
  const machineUrl = typeof window !== 'undefined' 
    ? `${window.location.origin}/machines/${machine.id}` 
    : `/machines/${machine.id}`;

  const handleCopyLink = () => {
    navigator.clipboard.writeText(machineUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadSVG = () => {
    const svgEl = document.getElementById(`qr-code-svg-${machine.id}`);
    if (!svgEl) return;
    const svgData = new XMLSerializer().serializeToString(svgEl);
    const blob = new Blob([svgData], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `QRCode_${machine.code}.svg`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
      {/* Print Styles */}
      <style dangerouslySetInnerHTML={{ __html: `
        @media print {
          body * {
            visibility: hidden;
          }
          #printable-qr-card, #printable-qr-card * {
            visibility: visible;
          }
          #printable-qr-card {
            position: fixed;
            left: 50%;
            top: 50%;
            transform: translate(-50%, -50%);
            width: 90mm;
            border: 2px solid #0f172a !important;
            box-shadow: none !important;
            padding: 5mm !important;
            background: white !important;
          }
        }
      `}} />

      <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden border border-slate-100 animate-in fade-in zoom-in duration-200">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50">
          <h3 className="text-base font-bold text-slate-800">
            شناسنامه و بارکد QR اختصاصی دستگاه
          </h3>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg hover:bg-slate-200 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 flex flex-col items-center">
          {/* Printable Label Card */}
          <div 
            id="printable-qr-card" 
            ref={printRef} 
            className="w-full bg-white border-2 border-slate-800 rounded-xl p-5 flex flex-col items-center text-center shadow-sm relative overflow-hidden"
          >
            {/* Tag Header */}
            <div className="w-full border-b border-slate-300 pb-2 mb-3">
              <span className="text-[11px] font-bold text-indigo-700 block tracking-wide">سیستم اتوماسیون نت و نگهداری کارخانه</span>
              <h4 className="text-lg font-black text-slate-900 leading-tight mt-0.5">{machine.name}</h4>
              <div className="mt-1 flex items-center justify-center gap-2">
                <span className="bg-slate-900 text-white font-mono font-bold text-xs px-2.5 py-0.5 rounded">
                  کد: {machine.code}
                </span>
                {machine.generalSpecs.location && (
                  <span className="text-xs text-slate-600 bg-slate-100 px-2 py-0.5 rounded">
                    {machine.generalSpecs.location}
                  </span>
                )}
              </div>
            </div>

            {/* QR Code Container */}
            <div className="bg-white p-3 rounded-lg border border-slate-200 shadow-inner my-2">
              <QRCodeSVG
                id={`qr-code-svg-${machine.id}`}
                value={machineUrl}
                size={168}
                level="H"
                includeMargin={true}
              />
            </div>

            {/* Scanning Instruction */}
            <p className="text-[11px] text-slate-500 mt-2 font-medium">
              جهت بازرسی شیفت، ثبت تعمیرات و مشاهده شناسنامه فنی، این بارکد را با دوربین اسکن کنید.
            </p>
          </div>

          {/* Action Buttons */}
          <div className="w-full mt-6 grid grid-cols-3 gap-2">
            <button
              onClick={handlePrint}
              className="flex items-center justify-center gap-1.5 py-2.5 px-3 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-lg shadow transition-colors"
            >
              <Printer className="w-4 h-4" />
              چاپ برچسب
            </button>
            <button
              onClick={handleDownloadSVG}
              className="flex items-center justify-center gap-1.5 py-2.5 px-3 bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 text-xs font-semibold rounded-lg transition-colors"
            >
              <Download className="w-4 h-4 text-emerald-600" />
              دانلود SVG
            </button>
            <button
              onClick={handleCopyLink}
              className="flex items-center justify-center gap-1.5 py-2.5 px-3 bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 text-xs font-semibold rounded-lg transition-colors"
            >
              {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4 text-slate-500" />}
              {copied ? 'کپی شد' : 'کپی لینک'}
            </button>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3 bg-slate-50 border-t border-slate-100 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-200 rounded-md transition-colors"
          >
            بستن
          </button>
        </div>
      </div>
    </div>
  );
};
