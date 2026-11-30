import React from 'react';
import { X, Check, AlertTriangle, ArrowRight, ArrowLeft } from 'lucide-react';
import {
  ANOMALIES,
  AUDIT_CLIENT_PROFILE,
  AUDIT_THEORY,
  AnomalyId,
  DEPARTMENTS,
  DepartmentId,
  formatRupiah,
} from '../data/auditData';

interface AuditReportModalProps {
  open: boolean;
  onClose: () => void;
  remediatedIds: Set<AnomalyId>;
  liveAuditedTotal: number;
  onToggleRemediate: (id: AnomalyId) => void;
  onFocusAnomaly: (id: AnomalyId) => void;
  onFocusDepartment: (id: DepartmentId) => void;
}

export const AuditReportModal: React.FC<AuditReportModalProps> = ({
  open,
  onClose,
  remediatedIds,
  liveAuditedTotal,
  onToggleRemediate,
  onFocusAnomaly,
  onFocusDepartment,
}) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 p-4 md:p-8"
      role="dialog"
      aria-modal="true"
      aria-label="Laporan Audit Siklus Penjualan dan Penagihan"
    >
      <div className="flex max-h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-6 py-4 bg-slate-50">
          <div>
            <p className="text-xs font-medium text-slate-500">
              {AUDIT_CLIENT_PROFILE.auditFirm} · {AUDIT_CLIENT_PROFILE.standards}
            </p>
            <h2 className="font-display text-lg font-bold text-slate-900 mt-0.5">
              {AUDIT_CLIENT_PROFILE.title}
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              Klien: <span className="font-semibold text-slate-800">{AUDIT_CLIENT_PROFILE.clientName}</span> · Periode: {AUDIT_CLIENT_PROFILE.auditPeriod} · Termin: {AUDIT_CLIENT_PROFILE.creditTerms}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer"
            aria-label="Tutup laporan audit"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="audit-scroll flex-1 overflow-y-auto px-6 py-6 space-y-8">
          {/* 1. Profil Klien & Evaluasi Pengendalian Intern */}
          <section>
            <h3 className="font-display text-sm font-bold text-slate-900 uppercase tracking-wide">
              01. Profil Klien & Evaluasi Pengendalian Intern
            </h3>
            <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="rounded-lg border border-slate-200 p-4 bg-slate-50/60">
                <p className="text-xs font-semibold text-slate-500">Profil Operasional</p>
                <p className="mt-1.5 text-sm text-slate-700 leading-relaxed">
                  {AUDIT_CLIENT_PROFILE.businessNature}
                </p>
                <ul className="mt-3 space-y-1 text-xs text-slate-600 font-mono-num">
                  {AUDIT_CLIENT_PROFILE.accountsIntegrated.map((acc) => (
                    <li key={acc}>• {acc}</li>
                  ))}
                </ul>
              </div>
              <div className="rounded-lg border border-amber-200 p-4 bg-amber-50/50">
                <p className="text-xs font-semibold text-amber-800">
                  Evaluasi Pengendalian Intern (Significant Deficiency)
                </p>
                <p className="mt-1.5 text-sm text-slate-700 leading-relaxed">
                  {AUDIT_CLIENT_PROFILE.internalControlFinding}
                </p>
              </div>
            </div>
          </section>

          {/* 2. Narasi Alur 5 Departemen */}
          <section>
            <h3 className="font-display text-sm font-bold text-slate-900 uppercase tracking-wide">
              02. Alur Pemrosesan Transaksi 5 Departemen Utama
            </h3>
            <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              {DEPARTMENTS.map((dept) => (
                <div
                  key={dept.id}
                  className="flex flex-col justify-between rounded-lg border border-slate-200 p-3.5 bg-white"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 rounded-xs shrink-0"
                        style={{ backgroundColor: dept.accentColor }}
                      />
                      <span className="text-xs font-bold text-slate-900">
                        {dept.order}. {dept.name.replace('Departemen ', '')}
                      </span>
                    </div>
                    <p className="mt-2 text-xs text-slate-600 leading-relaxed">
                      {dept.description}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onFocusDepartment(dept.id);
                      onClose();
                    }}
                    className="mt-3 w-full rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-900 hover:text-white transition-colors cursor-pointer whitespace-nowrap"
                  >
                    Tinjau di 3D
                  </button>
                </div>
              ))}
            </div>
          </section>

          {/* 3. Matriks 5 Temuan Anomali Audit */}
          <section>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display text-sm font-bold text-slate-900 uppercase tracking-wide">
                03. Matriks 5 Temuan Anomali Audit
              </h3>
              <span className="text-xs font-mono-num text-slate-600">
                Status Koreksi: {remediatedIds.size} / {ANOMALIES.length} Selesai
              </span>
            </div>
            <div className="mt-3 overflow-x-auto rounded-lg border border-slate-200">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                  <tr>
                    <th className="py-2.5 px-3 font-semibold">Kode / Bukti</th>
                    <th className="py-2.5 px-3 font-semibold">Asersi & Pengujian</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Nilai Selisih</th>
                    <th className="py-2.5 px-3 font-semibold">Temuan & Prosedur</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Aksi Diorama</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {ANOMALIES.map((anom) => {
                    const isRem = remediatedIds.has(anom.id);
                    return (
                      <tr key={anom.id} className={isRem ? 'bg-emerald-50/40' : 'bg-white'}>
                        <td className="py-3 px-3 align-top whitespace-nowrap">
                          <div className="font-bold text-slate-900">{anom.code}</div>
                          <div className="font-mono-num text-slate-600">{anom.voucherNo} · {anom.customer}</div>
                        </td>
                        <td className="py-3 px-3 align-top whitespace-nowrap">
                          <div className="font-semibold text-slate-800">{anom.assertion}</div>
                          <div className="text-slate-500">{anom.procedureType}: {anom.procedureLabel}</div>
                        </td>
                        <td className="py-3 px-3 align-top text-right font-mono-num font-semibold text-slate-900 whitespace-nowrap">
                          {formatRupiah(anom.varianceAmount)}
                        </td>
                        <td className="py-3 px-3 align-top text-slate-700 min-w-[240px]">
                          <div className="font-medium text-slate-900">{anom.summary}</div>
                          <div className="mt-0.5 text-slate-500">{anom.auditProcedure}</div>
                        </td>
                        <td className="py-3 px-3 align-top text-right whitespace-nowrap">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                onFocusAnomaly(anom.id);
                                onClose();
                              }}
                              className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
                            >
                              Lokasi 3D
                            </button>
                            <button
                              type="button"
                              onClick={() => onToggleRemediate(anom.id)}
                              className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                                isRem
                                  ? 'bg-emerald-700 text-white hover:bg-emerald-800'
                                  : 'bg-slate-900 text-white hover:bg-slate-800'
                              }`}
                            >
                              {isRem ? (
                                <>
                                  <Check className="h-3.5 w-3.5" />
                                  Terkoreksi
                                </>
                              ) : (
                                <>
                                  <AlertTriangle className="h-3.5 w-3.5" />
                                  Koreksi
                                </>
                              )}
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          {/* 4. Rekonsiliasi & 5. Usulan AJE */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-5">
              <h3 className="font-display text-sm font-bold text-slate-900 uppercase tracking-wide">
                04. Rekonsiliasi Penjualan Kredit
              </h3>
              <div className="mt-3 rounded-lg border border-slate-200 bg-slate-50/70 p-4 space-y-2.5 text-xs">
                <div className="flex justify-between font-medium text-slate-700">
                  <span>Dicatat Klien (Sampel Audit)</span>
                  <span className="font-mono-num font-bold text-slate-900">
                    {formatRupiah(AUDIT_CLIENT_PROFILE.recordedCreditSales)}
                  </span>
                </div>
                <div className="border-t border-slate-200 pt-2 space-y-1.5">
                  {ANOMALIES.filter((a) => a.requiresAdjustment).map((anom) => {
                    const active = remediatedIds.has(anom.id);
                    return (
                      <div
                        key={anom.id}
                        className={`flex justify-between ${
                          active ? 'text-slate-900 font-medium' : 'text-slate-400'
                        }`}
                      >
                        <span>
                          {anom.reconciliationDelta < 0 ? '−' : '+'} {anom.code} ({anom.voucherNo})
                        </span>
                        <span className="font-mono-num">
                          {active ? formatRupiah(anom.reconciliationDelta) : 'Belum diposting'}
                        </span>
                      </div>
                    );
                  })}
                </div>
                <div className="border-t border-slate-300 pt-2.5 flex justify-between text-sm font-bold text-slate-900">
                  <span>Total Terkoreksi (Simulasi Live)</span>
                  <span className="font-mono-num text-emerald-700">
                    {formatRupiah(liveAuditedTotal)}
                  </span>
                </div>
                <div className="flex justify-between text-[11px] text-slate-500">
                  <span>Target Audited Laporan</span>
                  <span className="font-mono-num">
                    {formatRupiah(AUDIT_CLIENT_PROFILE.targetAuditedCreditSales)}
                  </span>
                </div>
              </div>
            </div>

            <div className="lg:col-span-7">
              <h3 className="font-display text-sm font-bold text-slate-900 uppercase tracking-wide">
                05. Usulan Jurnal Penyesuaian Audit (AJE)
              </h3>
              <div className="mt-3 space-y-2.5">
                {ANOMALIES.map((anom) => {
                  const isRem = remediatedIds.has(anom.id);
                  return (
                    <div
                      key={anom.id}
                      className={`rounded-lg border p-3 text-xs ${
                        isRem ? 'border-emerald-200 bg-emerald-50/35' : 'border-slate-200 bg-white'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-slate-900">{anom.ajeTitle}</span>
                        <span className="font-mono-num text-[11px] font-medium text-slate-500">
                          {isRem ? '✓ Sudah Diposting' : 'Menunggu Koreksi'}
                        </span>
                      </div>
                      {anom.ajeLines.length > 0 && (
                        <div className="mt-2 space-y-1 font-mono-num text-[11px]">
                          {anom.ajeLines.map((line, i) => (
                            <div
                              key={i}
                              className={`flex justify-between ${
                                line.side === 'Cr' ? 'pl-5 text-slate-600' : 'text-slate-900'
                              }`}
                            >
                              <span>
                                ({line.side}) {line.accountCode} {line.accountName}
                              </span>
                              <span>{formatRupiah(line.amount)}</span>
                            </div>
                          ))}
                        </div>
                      )}
                      <p className="mt-1.5 text-[11px] text-slate-600">{anom.ajeNote}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>

          {/* 6. Teori Audit: Vouching vs Tracing */}
          <section>
            <h3 className="font-display text-sm font-bold text-slate-900 uppercase tracking-wide">
              06. Teori Audit: Logika Vouching vs Tracing
            </h3>
            <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="rounded-lg border border-red-200 bg-red-50/40 p-4 text-xs">
                <div className="flex items-center gap-2 font-bold text-red-800">
                  <ArrowLeft className="h-4 w-4" />
                  <span>{AUDIT_THEORY.vouching.title}</span>
                </div>
                <p className="mt-2 font-mono-num text-slate-800">{AUDIT_THEORY.vouching.flow}</p>
                <p className="mt-1.5 text-slate-700">
                  <span className="font-semibold">Asersi:</span> {AUDIT_THEORY.vouching.assertion}
                </p>
                <p className="mt-1 text-slate-600 leading-relaxed">{AUDIT_THEORY.vouching.purpose}</p>
              </div>
              <div className="rounded-lg border border-emerald-200 bg-emerald-50/40 p-4 text-xs">
                <div className="flex items-center gap-2 font-bold text-emerald-800">
                  <ArrowRight className="h-4 w-4" />
                  <span>{AUDIT_THEORY.tracing.title}</span>
                </div>
                <p className="mt-2 font-mono-num text-slate-800">{AUDIT_THEORY.tracing.flow}</p>
                <p className="mt-1.5 text-slate-700">
                  <span className="font-semibold">Asersi:</span> {AUDIT_THEORY.tracing.assertion}
                </p>
                <p className="mt-1 text-slate-600 leading-relaxed">{AUDIT_THEORY.tracing.purpose}</p>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
