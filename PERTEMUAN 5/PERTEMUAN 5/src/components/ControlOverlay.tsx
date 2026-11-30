import React, { useState } from 'react';
import {
  AlertTriangle,
  Box,
  Building2,
  Camera,
  Check,
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  FileText,
  Layers,
  RotateCcw,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  ANOMALIES,
  AUDIT_CLIENT_PROFILE,
  AUDIT_THEORY,
  AnomalyId,
  CAMERA_PRESETS,
  CameraPresetId,
  DEPARTMENTS,
  DepartmentId,
  FlowMode,
  formatRupiah,
} from '../data/auditData';

type DockTab = 'departments' | 'anomalies' | 'simulation' | 'camera';

interface ControlOverlayProps {
  selectedDepartmentId: DepartmentId | null;
  selectedAnomalyId: AnomalyId | null;
  remediatedIds: Set<AnomalyId>;
  liveAuditedTotal: number;
  flowMode: FlowMode;
  explodeAmount: number;
  showLabels: boolean;
  muted: boolean;
  dockCollapsed: boolean;
  onToggleDock: () => void;
  onSelectDepartment: (id: DepartmentId | null) => void;
  onSelectAnomaly: (id: AnomalyId | null) => void;
  onToggleRemediate: (id: AnomalyId) => void;
  onApplyAllRemediations: () => void;
  onResetRemediations: () => void;
  onChangeFlowMode: (mode: FlowMode) => void;
  onChangeExplode: (val: number) => void;
  onToggleLabels: () => void;
  onToggleMuted: () => void;
  onSelectCameraPreset: (preset: CameraPresetId) => void;
  onSpawnPhysicsShipment: () => void;
  onOpenReport: () => void;
}

export const ControlOverlay: React.FC<ControlOverlayProps> = ({
  selectedDepartmentId,
  selectedAnomalyId,
  remediatedIds,
  liveAuditedTotal,
  flowMode,
  explodeAmount,
  showLabels,
  muted,
  dockCollapsed,
  onToggleDock,
  onSelectDepartment,
  onSelectAnomaly,
  onToggleRemediate,
  onApplyAllRemediations,
  onResetRemediations,
  onChangeFlowMode,
  onChangeExplode,
  onToggleLabels,
  onToggleMuted,
  onSelectCameraPreset,
  onSpawnPhysicsShipment,
  onOpenReport,
}) => {
  const [activeTab, setActiveTab] = useState<DockTab>('departments');

  const selectedDepartment =
    DEPARTMENTS.find((d) => d.id === selectedDepartmentId) ?? null;
  const selectedAnomaly =
    ANOMALIES.find((a) => a.id === selectedAnomalyId) ?? null;

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-4 md:p-5">
      {/* Top-Left Minimal Brand & Live Reconciliation Strip (Zero backdrop-filter, zero pulsing dots) */}
      <div className="flex items-start justify-between gap-4">
        <div className="pointer-events-auto rounded-xl border border-slate-300/90 bg-white/95 px-4 py-3 shadow-sm max-w-[440px]">
          <div className="flex items-center justify-between gap-4">
            <h1 className="font-display text-sm md:text-base font-bold text-slate-900 tracking-tight truncate">
              {AUDIT_CLIENT_PROFILE.clientName}
            </h1>
            <button
              type="button"
              onClick={onOpenReport}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FileText className="h-3.5 w-3.5" />
              Laporan Audit
            </button>
          </div>
          <p className="mt-0.5 text-[11px] text-slate-500">
            Siklus Penjualan & Penagihan · {AUDIT_CLIENT_PROFILE.auditPeriod} · Termin{' '}
            {AUDIT_CLIENT_PROFILE.creditTerms}
          </p>
          <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-slate-200 pt-2 text-xs">
            <div>
              <span className="text-slate-500">Dicatat: </span>
              <span className="font-mono-num font-semibold text-slate-800">
                {formatRupiah(AUDIT_CLIENT_PROFILE.recordedCreditSales)}
              </span>
            </div>
            <div>
              <span className="text-slate-500">Terkoreksi: </span>
              <span className="font-mono-num font-bold text-emerald-700">
                {formatRupiah(liveAuditedTotal)}
              </span>
            </div>
            <div className="font-mono-num text-[11px] font-semibold text-slate-600">
              {remediatedIds.size}/{ANOMALIES.length} Temuan
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Center: Contextual Inspector Sheet + Collapsible Unified Control Dock */}
      <div className="flex flex-col items-center w-full">
        {/* Contextual Detail Inspector (Only shown when user clicks a 3D Department or Anomaly) */}
        {(selectedDepartment || selectedAnomaly) && (
          <div className="pointer-events-auto mb-2.5 w-full max-w-[min(940px,94vw)] rounded-xl border border-slate-300 bg-white/95 p-4 shadow-md">
            {selectedDepartment && (
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <span
                        className="inline-block h-2.5 w-2.5 rounded-xs"
                        style={{ backgroundColor: selectedDepartment.accentColor }}
                      />
                      <span>Departemen {selectedDepartment.order} dari 5</span>
                      <span aria-hidden="true">·</span>
                      <span>{selectedDepartment.roleTitle}</span>
                    </div>
                    <h2 className="font-display text-base font-bold text-slate-900 mt-0.5">
                      {selectedDepartment.name}
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => onSelectDepartment(null)}
                    className="rounded-md border border-slate-200 p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
                    aria-label="Tutup detail departemen"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
                <p className="mt-1.5 text-xs md:text-sm text-slate-700 leading-relaxed">
                  {selectedDepartment.description}
                </p>
                <div className="mt-2.5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-2.5 text-xs">
                  <div className="text-slate-600">
                    <span className="font-semibold text-slate-800">Dokumen: </span>
                    {selectedDepartment.documents.join(' · ')}
                  </div>
                  <div className="text-amber-800 font-medium">
                    Catatan Kontrol: {selectedDepartment.controlsNote}
                  </div>
                </div>
              </div>
            )}

            {selectedAnomaly && (
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span className="font-bold text-slate-800">{selectedAnomaly.code}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-num font-semibold text-slate-700">
                        {selectedAnomaly.voucherNo}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{selectedAnomaly.customer}</span>
                      <span aria-hidden="true">·</span>
                      <span>Asersi {selectedAnomaly.assertion}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-num font-bold text-red-700">
                        Selisih {formatRupiah(selectedAnomaly.varianceAmount)}
                      </span>
                    </div>
                    <h2 className="font-display text-base font-bold text-slate-900 mt-0.5">
                      {selectedAnomaly.summary}
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => onSelectAnomaly(null)}
                    className="rounded-md border border-slate-200 p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
                    aria-label="Tutup detail anomali"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <div className="mt-2 grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                  <div className="rounded-lg border border-slate-200 bg-slate-50 p-2.5 space-y-1">
                    <p className="text-slate-700 leading-relaxed">
                      {selectedAnomaly.detailNarrative}
                    </p>
                    <p className="text-slate-600">
                      <span className="font-semibold text-slate-800">Prosedur: </span>
                      {selectedAnomaly.auditProcedure}
                    </p>
                  </div>
                  <div className="rounded-lg border border-slate-200 bg-slate-50 p-2.5 flex flex-col justify-between">
                    <div>
                      <p className="font-semibold text-slate-900">
                        {selectedAnomaly.ajeTitle}
                      </p>
                      {selectedAnomaly.ajeLines.length > 0 ? (
                        <div className="mt-1 space-y-0.5 font-mono-num text-[11px]">
                          {selectedAnomaly.ajeLines.map((line, i) => (
                            <div
                              key={i}
                              className={`flex justify-between ${
                                line.side === 'Cr' ? 'pl-4 text-slate-600' : 'text-slate-900'
                              }`}
                            >
                              <span>
                                ({line.side}) {line.accountCode} {line.accountName}
                              </span>
                              <span>{formatRupiah(line.amount)}</span>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="mt-1 text-[11px] text-slate-600">
                          {selectedAnomaly.ajeNote}
                        </p>
                      )}
                    </div>
                    <div className="mt-2 flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => onToggleRemediate(selectedAnomaly.id)}
                        className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                          remediatedIds.has(selectedAnomaly.id)
                            ? 'bg-emerald-700 text-white hover:bg-emerald-800'
                            : 'bg-slate-900 text-white hover:bg-slate-800'
                        }`}
                      >
                        {remediatedIds.has(selectedAnomaly.id) ? (
                          <>
                            <Check className="h-3.5 w-3.5" />
                            Koreksi Diterapkan (Batalkan)
                          </>
                        ) : selectedAnomaly.requiresAdjustment ? (
                          <>
                            <Check className="h-3.5 w-3.5" />
                            Posting Jurnal Penyesuaian (AJE)
                          </>
                        ) : (
                          <>
                            <Check className="h-3.5 w-3.5" />
                            Catat Rekomendasi TOC
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Collapse / Expand Toggle Handle */}
        <button
          type="button"
          onClick={onToggleDock}
          className="pointer-events-auto mb-1.5 inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white/95 px-3 py-1 text-[11px] font-semibold text-slate-700 shadow-sm hover:bg-slate-50 cursor-pointer whitespace-nowrap"
          title="Tekan H untuk sembunyikan/tampilkan kontrol"
        >
          {dockCollapsed ? (
            <>
              <ChevronUp className="h-3.5 w-3.5" />
              Buka Kontrol (H)
            </>
          ) : (
            <>
              <ChevronDown className="h-3.5 w-3.5" />
              Tutup Kontrol (H)
            </>
          )}
        </button>

        {/* Unified Bottom Control Dock */}
        {!dockCollapsed && (
          <div className="pointer-events-auto w-full max-w-[min(940px,94vw)] rounded-xl border border-slate-300 bg-white/95 p-3 shadow-md">
            {/* Tab Navigation Bar + Quick Flow Mode Status */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2.5">
              <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
                <button
                  type="button"
                  onClick={() => setActiveTab('departments')}
                  className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    activeTab === 'departments'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Building2 className="h-3.5 w-3.5" />
                  5 Departemen
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('anomalies')}
                  className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    activeTab === 'anomalies'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <AlertTriangle className="h-3.5 w-3.5" />
                  5 Anomali
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('simulation')}
                  className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    activeTab === 'simulation'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Layers className="h-3.5 w-3.5" />
                  Audit & Fisika
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('camera')}
                  className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    activeTab === 'camera'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Camera className="h-3.5 w-3.5" />
                  Kamera & Tampilan
                </button>
              </div>

              <div className="flex items-center gap-2 text-[11px] text-slate-500">
                <span>
                  {flowMode === 'normal'
                    ? 'Alur Siklus Penjualan'
                    : flowMode === 'vouching'
                    ? 'Vouching: Akuntansi → BL Gudang'
                    : 'Tracing: BL Gudang → Akuntansi'}
                </span>
                <button
                  type="button"
                  onClick={onToggleMuted}
                  className="rounded-md border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100 cursor-pointer"
                  title={muted ? 'Aktifkan suara' : 'Bisukan suara'}
                  aria-label="Toggle suara"
                >
                  {muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
                </button>
              </div>
            </div>

            {/* Tab Panel Content */}
            <div className="pt-2.5">
              {activeTab === 'departments' && (
                <div className="flex flex-wrap items-center gap-2">
                  {DEPARTMENTS.map((dept) => {
                    const active = selectedDepartmentId === dept.id;
                    return (
                      <button
                        key={dept.id}
                        type="button"
                        onClick={() => onSelectDepartment(dept.id)}
                        className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          active
                            ? 'border-slate-900 bg-slate-900 text-white'
                            : 'border-slate-200 bg-slate-50 text-slate-800 hover:border-slate-400'
                        }`}
                      >
                        <span
                          className="h-2.5 w-2.5 rounded-xs"
                          style={{ backgroundColor: dept.accentColor }}
                        />
                        {dept.shortName}
                      </button>
                    );
                  })}
                </div>
              )}

              {activeTab === 'anomalies' && (
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {ANOMALIES.map((anom) => {
                      const active = selectedAnomalyId === anom.id;
                      const isRem = remediatedIds.has(anom.id);
                      return (
                        <button
                          key={anom.id}
                          type="button"
                          onClick={() => onSelectAnomaly(anom.id)}
                          className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                            active
                              ? 'border-slate-900 bg-slate-900 text-white'
                              : isRem
                              ? 'border-emerald-300 bg-emerald-50 text-emerald-800 hover:border-emerald-500'
                              : 'border-red-200 bg-red-50/70 text-red-800 hover:border-red-400'
                          }`}
                        >
                          <span className="font-mono-num">
                            {isRem ? '✓' : '⚠'} {anom.voucherNo}
                          </span>
                          <span className="opacity-80">({anom.assertion})</span>
                        </button>
                      );
                    })}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={onApplyAllRemediations}
                      className="rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Posting Semua AJE
                    </button>
                    <button
                      type="button"
                      onClick={onResetRemediations}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Reset
                    </button>
                  </div>
                </div>
              )}

              {activeTab === 'simulation' && (
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onChangeFlowMode('normal')}
                      className={`rounded-lg border px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                        flowMode === 'normal'
                          ? 'border-blue-700 bg-blue-600 text-white'
                          : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      Alur Normal (5 Dept)
                    </button>
                    <button
                      type="button"
                      onClick={() => onChangeFlowMode('vouching')}
                      className={`rounded-lg border px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                        flowMode === 'vouching'
                          ? 'border-red-700 bg-red-600 text-white'
                          : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                      }`}
                      title={AUDIT_THEORY.vouching.purpose}
                    >
                      Uji Vouching (Backward)
                    </button>
                    <button
                      type="button"
                      onClick={() => onChangeFlowMode('tracing')}
                      className={`rounded-lg border px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                        flowMode === 'tracing'
                          ? 'border-emerald-700 bg-emerald-600 text-white'
                          : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                      }`}
                      title={AUDIT_THEORY.tracing.purpose}
                    >
                      Uji Tracing (Forward)
                    </button>
                    <button
                      type="button"
                      onClick={onSpawnPhysicsShipment}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-100 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Box className="h-3.5 w-3.5" />
                      Kirim Kargo (Fisika Cannon.js)
                    </button>
                  </div>

                  <div className="flex items-center gap-2.5 text-xs">
                    <label htmlFor="explode-slider" className="font-semibold text-slate-700 whitespace-nowrap">
                      Pisah Layer:
                    </label>
                    <input
                      id="explode-slider"
                      type="range"
                      min={0}
                      max={1}
                      step={0.05}
                      value={explodeAmount}
                      onChange={(e) => onChangeExplode(parseFloat(e.target.value))}
                      className="w-28 accent-slate-900 cursor-pointer"
                    />
                    <span className="font-mono-num w-9 text-right text-slate-600">
                      {Math.round(explodeAmount * 100)}%
                    </span>
                  </div>
                </div>
              )}

              {activeTab === 'camera' && (
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {(Object.keys(CAMERA_PRESETS) as CameraPresetId[]).map((presetKey) => (
                      <button
                        key={presetKey}
                        type="button"
                        onClick={() => onSelectCameraPreset(presetKey)}
                        className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-900 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        {CAMERA_PRESETS[presetKey].label}
                      </button>
                    ))}
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={onToggleLabels}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {showLabels ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                      {showLabels ? 'Label 3D Aktif' : 'Label 3D Tersembunyi'}
                    </button>
                    <span className="hidden md:inline text-[11px] text-slate-500">
                      Seret untuk putar · Gulir untuk zoom · Klik objek 3D
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
