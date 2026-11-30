import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ANOMALIES,
  AUDIT_CLIENT_PROFILE,
  AnomalyId,
  CAMERA_PRESETS,
  CameraPresetId,
  DEPARTMENTS,
  DepartmentId,
  FlowMode,
} from './data/auditData';
import {
  AuditDioramaCanvas,
  AuditDioramaRef,
  CameraFocusCommand,
} from './components/AuditDioramaCanvas';
import { ControlOverlay } from './components/ControlOverlay';
import { AuditReportModal } from './components/AuditReportModal';
import { audioSynth } from './three/audioSynth';

export default function App() {
  const dioramaRef = useRef<AuditDioramaRef | null>(null);

  const [selectedDepartmentId, setSelectedDepartmentId] = useState<DepartmentId | null>(null);
  const [selectedAnomalyId, setSelectedAnomalyId] = useState<AnomalyId | null>(null);
  const [remediatedIds, setRemediatedIds] = useState<Set<AnomalyId>>(() => new Set());
  const [flowMode, setFlowMode] = useState<FlowMode>('normal');
  const [explodeAmount, setExplodeAmount] = useState<number>(0);
  const [showLabels, setShowLabels] = useState<boolean>(true);
  const [muted, setMuted] = useState<boolean>(false);
  const [dockCollapsed, setDockCollapsed] = useState<boolean>(false);
  const [reportOpen, setReportOpen] = useState<boolean>(false);
  const [cameraCommand, setCameraCommand] = useState<CameraFocusCommand | null>(null);

  const liveAuditedTotal = useMemo(() => {
    let total = AUDIT_CLIENT_PROFILE.recordedCreditSales;
    ANOMALIES.forEach((anom) => {
      if (remediatedIds.has(anom.id)) {
        total += anom.reconciliationDelta;
      }
    });
    return total;
  }, [remediatedIds]);

  const triggerCamera = useCallback(
    (target: [number, number, number], offset: [number, number, number], zoom: number) => {
      setCameraCommand({
        target,
        offset,
        zoom,
        nonce: performance.now(),
      });
    },
    []
  );

  const handleSelectDepartment = useCallback(
    (id: DepartmentId | null) => {
      setSelectedAnomalyId(null);
      setSelectedDepartmentId(id);
      if (id) {
        const dept = DEPARTMENTS.find((d) => d.id === id);
        if (dept) {
          triggerCamera(dept.cameraTarget, dept.cameraOffset, dept.zoom);
        }
      }
    },
    [triggerCamera]
  );

  const handleSelectAnomaly = useCallback(
    (id: AnomalyId | null) => {
      setSelectedDepartmentId(null);
      setSelectedAnomalyId(id);
      if (id) {
        const anom = ANOMALIES.find((a) => a.id === id);
        if (anom) {
          triggerCamera(anom.cameraTarget, anom.cameraOffset, anom.zoom);
        }
      }
    },
    [triggerCamera]
  );

  const handleToggleRemediate = useCallback((id: AnomalyId) => {
    setRemediatedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
        audioSynth.playSelect();
      } else {
        next.add(id);
        audioSynth.playStampApprove();
        dioramaRef.current?.pulsePhysics();
      }
      return next;
    });
  }, []);

  const handleApplyAllRemediations = useCallback(() => {
    setRemediatedIds(new Set(ANOMALIES.map((a) => a.id)));
    audioSynth.playStampApprove();
    dioramaRef.current?.pulsePhysics();
  }, []);

  const handleResetRemediations = useCallback(() => {
    setRemediatedIds(new Set());
    audioSynth.playSelect();
  }, []);

  const handleChangeFlowMode = useCallback(
    (mode: FlowMode) => {
      setFlowMode(mode);
      audioSynth.playSelect();
      if (mode === 'vouching' || mode === 'tracing') {
        const iso = CAMERA_PRESETS.isometric;
        triggerCamera(iso.target, iso.offset, 1.02);
      }
    },
    [triggerCamera]
  );

  const handleSelectCameraPreset = useCallback(
    (preset: CameraPresetId) => {
      const cfg = CAMERA_PRESETS[preset];
      audioSynth.playSelect();
      triggerCamera(cfg.target, cfg.offset, cfg.zoom);
    },
    [triggerCamera]
  );

  const handleToggleMuted = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      audioSynth.setMuted(next);
      return next;
    });
  }, []);

  const handleSpawnPhysicsShipment = useCallback(() => {
    dioramaRef.current?.spawnShipment();
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'h' || e.key === 'H') {
        setDockCollapsed((prev) => !prev);
      } else if (e.key === 'Escape') {
        if (reportOpen) setReportOpen(false);
        else {
          setSelectedDepartmentId(null);
          setSelectedAnomalyId(null);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [reportOpen]);

  return (
    <main className="relative w-screen h-screen overflow-hidden bg-[#eef2f6]">
      <AuditDioramaCanvas
        ref={dioramaRef}
        selectedDepartmentId={selectedDepartmentId}
        selectedAnomalyId={selectedAnomalyId}
        remediatedIds={remediatedIds}
        flowMode={flowMode}
        explodeAmount={explodeAmount}
        showLabels={showLabels}
        cameraCommand={cameraCommand}
        onSelectDepartment={handleSelectDepartment}
        onSelectAnomaly={handleSelectAnomaly}
      />

      <ControlOverlay
        selectedDepartmentId={selectedDepartmentId}
        selectedAnomalyId={selectedAnomalyId}
        remediatedIds={remediatedIds}
        liveAuditedTotal={liveAuditedTotal}
        flowMode={flowMode}
        explodeAmount={explodeAmount}
        showLabels={showLabels}
        muted={muted}
        dockCollapsed={dockCollapsed}
        onToggleDock={() => setDockCollapsed((p) => !p)}
        onSelectDepartment={handleSelectDepartment}
        onSelectAnomaly={handleSelectAnomaly}
        onToggleRemediate={handleToggleRemediate}
        onApplyAllRemediations={handleApplyAllRemediations}
        onResetRemediations={handleResetRemediations}
        onChangeFlowMode={handleChangeFlowMode}
        onChangeExplode={setExplodeAmount}
        onToggleLabels={() => setShowLabels((p) => !p)}
        onToggleMuted={handleToggleMuted}
        onSelectCameraPreset={handleSelectCameraPreset}
        onSpawnPhysicsShipment={handleSpawnPhysicsShipment}
        onOpenReport={() => {
          audioSynth.playSelect();
          setReportOpen(true);
        }}
      />

      <AuditReportModal
        open={reportOpen}
        onClose={() => setReportOpen(false)}
        remediatedIds={remediatedIds}
        liveAuditedTotal={liveAuditedTotal}
        onToggleRemediate={handleToggleRemediate}
        onFocusAnomaly={handleSelectAnomaly}
        onFocusDepartment={handleSelectDepartment}
      />
    </main>
  );
}
