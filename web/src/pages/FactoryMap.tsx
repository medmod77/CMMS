import React, { useState, useMemo, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Factory, MapPin, AlertTriangle, CheckCircle2, Clock,
  Wrench, Search, Layers, Zap, Info, ChevronRight,
  Activity, Compass, Maximize2, ZoomIn, ZoomOut, X
} from 'lucide-react';
import { useMachines } from '../context/MachineContext';
import { Machine } from '../types';
import { PLANT_ZONES, PLANT_VIEWBOX, ZONE_BY_ID, zoneForMachine } from '../data/plantZones';
import { getPlantName, PLANT_ACTIVITY } from '../data/plantInfo';

type StatusFilter = 'all' | 'running' | 'maintenance' | 'broken';

const STATUS_LABEL: Record<StatusFilter, string> = {
  all: 'همه دستگاه‌ها',
  running: 'در حال کار',
  maintenance: 'در تعمیر',
  broken: 'خراب',
};

function machineStatus(m: Machine): StatusFilter {
  const text = `${m.generalSpecs?.location || ''} ${m.name || ''}`;
  if (/خراب|متوقف|broken|stopped/i.test(text)) return 'broken';
  if (/تعمیر|سرویس|maintenance|repair/i.test(text)) return 'maintenance';
  return 'running';
}

const STATUS_FILL: Record<StatusFilter, string> = {
  all: '#6366f1',
  running: '#10b981',
  maintenance: '#f59e0b',
  broken: '#ef4444',
};

export const FactoryMap: React.FC = () => {
  const { machines } = useMachines();
  const navigate = useNavigate();

  const [selectedZone, setSelectedZone] = useState<string | null>(null);
  const [selectedMachine, setSelectedMachine] = useState<Machine | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [zoom, setZoom] = useState(1);
  const svgRef = useRef<SVGSVGElement>(null);

  // Machines placed into their real zone, then spread inside that zone's
  // bounding box so dots never overlap each other or spill into a neighbour.
  const placed = useMemo(() => {
    const byZone = new Map<string, Machine[]>();
    for (const m of machines) {
      const zoneId = zoneForMachine(m);
      if (!byZone.has(zoneId)) byZone.set(zoneId, []);
      byZone.get(zoneId)!.push(m);
    }

    const points: Array<Machine & { zoneId: string; x: number; y: number }> = [];
    for (const [zoneId, list] of byZone) {
      const zone = ZONE_BY_ID.get(zoneId);
      if (!zone) continue;
      const cols = Math.ceil(Math.sqrt(list.length)) || 1;
      const spanX = 190;
      const spanY = 110;
      list.forEach((m, i) => {
        const col = i % cols;
        const row = Math.floor(i / cols);
        points.push({
          ...m,
          zoneId,
          x: zone.cx - spanX / 2 + (cols === 1 ? spanX / 2 : (col / (cols - 1)) * spanX),
          y: zone.cy - spanY / 2 + (row / Math.max(1, Math.ceil(list.length / cols) - 1 || 1)) * spanY,
        });
      });
    }
    return points;
  }, [machines]);

  const counts = useMemo(() => {
    const result: Record<string, number> = { all: placed.length, running: 0, maintenance: 0, broken: 0 };
    for (const p of placed) result[machineStatus(p)] += 1;
    return result;
  }, [placed]);

  const matches = (m: Machine) => {
    if (statusFilter !== 'all' && machineStatus(m) !== statusFilter) return false;
    if (selectedZone && zoneForMachine(m) !== selectedZone) return false;
    if (searchTerm.trim()) {
      const q = searchTerm.trim().toLowerCase();
      return `${m.name} ${m.code} ${m.generalSpecs?.location || ''}`.toLowerCase().includes(q);
    }
    return true;
  };

  const visible = useMemo(() => placed.filter(matches), [placed, statusFilter, selectedZone, searchTerm]);

  // Keep the drawn area valid when a filter is active.
  const activeZone = selectedZone ? ZONE_BY_ID.get(selectedZone) : null;

  useEffect(() => { setZoom(1); }, [selectedZone, searchTerm]);

  const zoneMachines = useMemo(
    () => (activeZone ? placed.filter((p) => p.zoneId === activeZone.id) : []),
    [placed, activeZone],
  );

  return (
    <div className="space-y-4" dir="rtl">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <Factory className="w-6 h-6 text-indigo-600" />
            نقشه کف کارخانه — {getPlantName()}
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            پلان واقعی سالن تولید ({PLANT_ACTIVITY}). روی هر منطقه یا هر دستگاه کلیک کنید تا جزئیات آن را ببینید.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => { setSelectedZone(null); setSelectedMachine(null); setSearchTerm(''); }}
            className="px-3 py-2 text-xs font-semibold border border-slate-300 rounded-lg text-slate-600 hover:bg-slate-50 cursor-pointer flex items-center gap-1.5"
          >
            <Maximize2 className="w-3.5 h-3.5" />
            نمای کامل
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
        {/* ------------------------------------------------ side panel */}
        <div className="lg:col-span-1 space-y-3 order-2 lg:order-1">
          <div className="bg-white rounded-xl border border-slate-200 p-3">
            <div className="relative">
              <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="جستجوی نام یا کد دستگاه…"
                className="w-full border border-slate-300 rounded-lg pr-9 pl-3 py-2 text-xs focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div className="flex flex-wrap gap-1.5 mt-2.5">
              {(Object.keys(STATUS_LABEL) as StatusFilter[]).map((key) => (
                <button
                  key={key}
                  onClick={() => setStatusFilter(key)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer ${
                    statusFilter === key
                      ? 'bg-indigo-600 text-white border-indigo-600'
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {STATUS_LABEL[key]} ({counts[key]})
                </button>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <div className="px-3 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center gap-1.5">
              <Layers className="w-4 h-4 text-slate-500" />
              <h3 className="font-bold text-xs text-slate-700">مناطق کارخانه</h3>
            </div>
            <div className="divide-y divide-slate-100 max-h-[420px] overflow-y-auto">
              <button
                onClick={() => { setSelectedZone(null); setSelectedMachine(null); }}
                className={`w-full text-right px-3 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                  !selectedZone ? 'bg-indigo-50 text-indigo-700' : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                کل کارخانه
                <span className="text-[10px] text-slate-400 mr-1.5">({placed.length})</span>
              </button>
              {PLANT_ZONES.map((zone) => {
                const n = placed.filter((p) => p.zoneId === zone.id).length;
                return (
                  <button
                    key={zone.id}
                    onClick={() => { setSelectedZone(zone.id); setSelectedMachine(null); }}
                    className={`w-full text-right px-3 py-2 text-xs transition-colors cursor-pointer flex items-center gap-2 ${
                      selectedZone === zone.id ? 'bg-indigo-50 text-indigo-700' : 'text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <span className="w-2.5 h-2.5 rounded-sm shrink-0" style={{ background: zone.color }} />
                    <span className="flex-1 truncate">{zone.name}</span>
                    <span className="text-[10px] text-slate-400">({n})</span>
                  </button>
                );
              })}
            </div>
          </div>

          {activeZone && (
            <div className="bg-white rounded-xl border border-slate-200 p-3">
              <div className="flex items-start gap-2">
                <Info className="w-4 h-4 text-indigo-500 shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-bold text-xs text-slate-800">{activeZone.name}</h4>
                  <p className="text-[11px] text-slate-500 leading-relaxed mt-1">{activeZone.description}</p>
                </div>
              </div>
              <div className="mt-2.5 pt-2.5 border-t border-slate-100">
                <div className="text-[11px] font-semibold text-slate-700 mb-1.5">
                  دستگاه‌های این منطقه ({zoneMachines.length})
                </div>
                <div className="space-y-1 max-h-56 overflow-y-auto">
                  {zoneMachines.map((m) => (
                    <button
                      key={m.id}
                      onClick={() => setSelectedMachine(m)}
                      className="w-full text-right px-2 py-1.5 rounded-lg text-[11px] text-slate-600 hover:bg-slate-50 cursor-pointer flex items-center gap-1.5"
                    >
                      <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                      <span className="flex-1 truncate">{m.name}</span>
                      <span className="text-[9px] font-mono text-slate-400 shrink-0">{m.code}</span>
                    </button>
                  ))}
                  {zoneMachines.length === 0 && (
                    <p className="text-[11px] text-slate-400 px-2">هنوز دستگاهی به این منطقه تخصیص نیافته است.</p>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* ------------------------------------------------ the map */}
        <div className="lg:col-span-3 order-1 lg:order-2">
          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                <Compass className="w-4 h-4 text-indigo-500" />
                پلان کف سالن تولید
              </span>
              <div className="flex items-center gap-1.5">
                <span className="text-[11px] text-slate-500 mr-2">{visible.length} دستگاه نمایش داده می‌شود</span>
                <button
                  onClick={() => setZoom((z) => Math.max(0.6, z - 0.2))}
                  className="p-1.5 rounded-lg border border-slate-300 text-slate-600 hover:bg-white cursor-pointer"
                  title="کوچک‌نمایی"
                >
                  <ZoomOut className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => setZoom((z) => Math.min(3, z + 0.2))}
                  className="p-1.5 rounded-lg border border-slate-300 text-slate-600 hover:bg-white cursor-pointer"
                  title="بزرگ‌نمایی"
                >
                  <ZoomIn className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="relative bg-slate-100 overflow-auto" style={{ maxHeight: 620 }}>
              <svg
                ref={svgRef}
                viewBox={PLANT_VIEWBOX}
                className="w-full select-none"
                style={{ minHeight: 420, transform: `scale(${zoom})`, transformOrigin: 'center' }}
              >
                <defs>
                  <pattern id="grid" width="50" height="50" patternUnits="userSpaceOnUse">
                    <path d="M 50 0 L 0 0 0 50" fill="none" stroke="#e2e8f0" strokeWidth="1" />
                  </pattern>
                </defs>

                <rect x="0" y="0" width="2000" height="1400" fill="url(#grid)" />

                {/* plant outline */}
                <rect
                  x="50" y="240" width="1930" height="940"
                  fill="#ffffff" stroke="#334155" strokeWidth="4"
                />

                {/* zones */}
                {PLANT_ZONES.map((zone) => {
                  const dim = selectedZone && selectedZone !== zone.id;
                  return (
                    <g key={zone.id} onClick={() => { setSelectedZone(zone.id); setSelectedMachine(null); }} className="cursor-pointer">
                      <path
                        d={zone.d}
                        fill={zone.color}
                        fillOpacity={dim ? 0.06 : 0.16}
                        stroke={zone.color}
                        strokeWidth={selectedZone === zone.id ? 5 : 2.5}
                        strokeDasharray={selectedZone === zone.id ? undefined : '8 5'}
                        className="transition-all"
                      />
                      <text
                        x={zone.cx}
                        y={zone.cy - 52}
                        textAnchor="middle"
                        className="pointer-events-none"
                        fontSize="26"
                        fontWeight="700"
                        fill={dim ? '#94a3b8' : zone.color}
                      >
                        {zone.short}
                      </text>
                    </g>
                  );
                })}

                {/* machines */}
                {visible.map((m) => {
                  const isSelected = selectedMachine?.id === m.id;
                  return (
                    <g
                      key={m.id}
                      onClick={(e) => { e.stopPropagation(); setSelectedMachine(m); }}
                      className="cursor-pointer"
                    >
                      {isSelected && (
                        <circle cx={m.x} cy={m.y} r="26" fill={STATUS_FILL[machineStatus(m)]} fillOpacity="0.22" />
                      )}
                      <circle
                        cx={m.x} cy={m.y} r={isSelected ? 15 : 12}
                        fill={STATUS_FILL[machineStatus(m)]}
                        stroke="#ffffff" strokeWidth="3"
                        className="transition-all"
                      />
                      <title>{m.name} — {m.code}</title>
                    </g>
                  );
                })}

                {/* loading bay and gates, as on the drawing */}
                <g className="pointer-events-none">
                  <text x="1750" y="430" textAnchor="middle" fontSize="28" fontWeight="700" fill="#dc2626">
                    Loading &amp; Unloading Bay
                  </text>
                  <text x="1750" y="466" textAnchor="middle" fontSize="24" fill="#dc2626">
                    سکوی بارگیری و تخلیه
                  </text>
                  <text x="1320" y="1128" textAnchor="middle" fontSize="24" fontWeight="700" fill="#475569">
                    Engine Room — موتورخانه
                  </text>
                </g>
              </svg>
            </div>

            <div className="px-4 py-2.5 border-t border-slate-200 bg-slate-50 flex flex-wrap items-center gap-4 text-[11px] text-slate-600">
              <span className="font-semibold">راهنمای رنگ:</span>
              <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-emerald-500" /> در حال کار</span>
              <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-amber-500" /> در تعمیر</span>
              <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-red-500" /> خراب / متوقف</span>
              <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-indigo-500" /> سایر</span>
            </div>
          </div>
        </div>
      </div>

      {/* ------------------------------------------------ machine detail */}
      {selectedMachine && (
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="font-bold text-base text-slate-900 flex items-center gap-2">
                {selectedMachine.name}
                <span className="text-xs font-mono text-slate-400">{selectedMachine.code}</span>
              </h3>
              <p className="text-xs text-slate-500 mt-1 flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5" />
                {ZONE_BY_ID.get(zoneForMachine(selectedMachine))?.name || '—'}
                {selectedMachine.generalSpecs?.location ? ` · ${selectedMachine.generalSpecs.location}` : ''}
              </p>
            </div>
            <button
              onClick={() => setSelectedMachine(null)}
              className="p-1 rounded-lg text-slate-400 hover:bg-slate-100 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-3 text-xs">
            <div className="bg-slate-50 rounded-lg p-2.5 border border-slate-200">
              <div className="text-slate-500 text-[10px] mb-0.5">سازنده</div>
              <div className="font-semibold text-slate-800">{selectedMachine.generalSpecs?.manufacturer || '—'}</div>
            </div>
            <div className="bg-slate-50 rounded-lg p-2.5 border border-slate-200">
              <div className="text-slate-500 text-[10px] mb-0.5">توان (kW)</div>
              <div className="font-semibold text-slate-800">{selectedMachine.generalSpecs?.powerKw || '—'}</div>
            </div>
            <div className="bg-slate-50 rounded-lg p-2.5 border border-slate-200">
              <div className="text-slate-500 text-[10px] mb-0.5">سال ساخت</div>
              <div className="font-semibold text-slate-800">{selectedMachine.generalSpecs?.yearBuilt || '—'}</div>
            </div>
            <div className="bg-slate-50 rounded-lg p-2.5 border border-slate-200">
              <div className="text-slate-500 text-[10px] mb-0.5">تعداد موتور</div>
              <div className="font-semibold text-slate-800">{selectedMachine.motors?.length || 0}</div>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 mt-3 pt-3 border-t border-slate-100">
            <button
              onClick={() => navigate(`/machines/${selectedMachine.id}`)}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5"
            >
              <Wrench className="w-3.5 h-3.5" />
              مشاهده شناسنامه کامل
            </button>
            <button
              onClick={() => navigate(`/machines/edit/${selectedMachine.id}`)}
              className="px-4 py-2 border border-slate-300 text-slate-700 rounded-lg text-xs font-semibold hover:bg-slate-50 cursor-pointer"
            >
              ویرایش مشخصات
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default FactoryMap;
