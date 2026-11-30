import React, {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  ANOMALIES,
  AnomalyId,
  CAMERA_PRESETS,
  CameraPresetId,
  DEPARTMENTS,
  DepartmentId,
  FlowMode,
} from '../data/auditData';
import { createProceduralTextures } from '../three/textures';
import { createDioramaMaterials, DioramaMaterials } from '../three/materials';
import { buildAuditDiorama } from '../three/dioramaModels';
import { WarehousePhysicsWorld } from '../three/physicsWorld';
import { audioSynth } from '../three/audioSynth';

export interface CameraFocusCommand {
  target: [number, number, number];
  offset: [number, number, number];
  zoom: number;
  nonce: number;
}

export interface AuditDioramaCanvasProps {
  selectedDepartmentId: DepartmentId | null;
  selectedAnomalyId: AnomalyId | null;
  remediatedIds: Set<AnomalyId>;
  flowMode: FlowMode;
  explodeAmount: number;
  showLabels: boolean;
  cameraCommand: CameraFocusCommand | null;
  onSelectDepartment: (id: DepartmentId | null) => void;
  onSelectAnomaly: (id: AnomalyId | null) => void;
}

export interface AuditDioramaRef {
  spawnShipment: () => void;
  pulsePhysics: () => void;
}

// Module-level pre-allocated scratch math objects (zero GC in render loop)
const _posVec = new THREE.Vector3();
const _tanVec = new THREE.Vector3();
const _upVec = new THREE.Vector3(0, 1, 0);
const _projVec = new THREE.Vector3();
const _desiredCamPos = new THREE.Vector3();
const _desiredTarget = new THREE.Vector3();
const _emeraldColor = new THREE.Color('#059669');
const _sevColorScratch = new THREE.Color();

export const AuditDioramaCanvas = forwardRef<AuditDioramaRef, AuditDioramaCanvasProps>(
  function AuditDioramaCanvas(
    {
      selectedDepartmentId,
      selectedAnomalyId,
      remediatedIds,
      flowMode,
      explodeAmount,
      showLabels,
      cameraCommand,
      onSelectDepartment,
      onSelectAnomaly,
    },
    ref
  ) {
    const mountRef = useRef<HTMLDivElement | null>(null);
    const [contextLost, setContextLost] = useState(false);

    // Direct DOM refs for 60fps projected 3D pins (avoids React re-renders)
    const deptLabelRefs = useRef<Record<string, HTMLButtonElement | null>>({});
    const anomLabelRefs = useRef<Record<string, HTMLButtonElement | null>>({});

    // Mutable state refs synced to the Three.js render loop
    const selectedDeptRef = useRef<DepartmentId | null>(selectedDepartmentId);
    const selectedAnomRef = useRef<AnomalyId | null>(selectedAnomalyId);
    const remediatedRef = useRef<Set<AnomalyId>>(remediatedIds);
    const flowModeRef = useRef<FlowMode>(flowMode);
    const explodeRef = useRef<number>(explodeAmount);
    const showLabelsRef = useRef<boolean>(showLabels);
    const hoveredTargetRef = useRef<{ kind: 'department' | 'anomaly'; id: string } | null>(null);

    const onSelectDeptRef = useRef(onSelectDepartment);
    const onSelectAnomRef = useRef(onSelectAnomaly);
    onSelectDeptRef.current = onSelectDepartment;
    onSelectAnomRef.current = onSelectAnomaly;

    selectedDeptRef.current = selectedDepartmentId;
    selectedAnomRef.current = selectedAnomalyId;
    remediatedRef.current = remediatedIds;
    flowModeRef.current = flowMode;
    explodeRef.current = explodeAmount;
    showLabelsRef.current = showLabels;

    // Camera transition target state
    const camTransitionRef = useRef<{
      active: boolean;
      target: THREE.Vector3;
      position: THREE.Vector3;
      zoom: number;
    }>({
      active: false,
      target: new THREE.Vector3(...CAMERA_PRESETS.isometric.target),
      position: new THREE.Vector3(
        CAMERA_PRESETS.isometric.target[0] + CAMERA_PRESETS.isometric.offset[0],
        CAMERA_PRESETS.isometric.target[1] + CAMERA_PRESETS.isometric.offset[1],
        CAMERA_PRESETS.isometric.target[2] + CAMERA_PRESETS.isometric.offset[2]
      ),
      zoom: CAMERA_PRESETS.isometric.zoom,
    });

    useEffect(() => {
      if (!cameraCommand) return;
      const [tx, ty, tz] = cameraCommand.target;
      const [ox, oy, oz] = cameraCommand.offset;
      camTransitionRef.current.target.set(tx, ty, tz);
      camTransitionRef.current.position.set(tx + ox, ty + oy, tz + oz);
      camTransitionRef.current.zoom = cameraCommand.zoom;
      camTransitionRef.current.active = true;
    }, [cameraCommand]);

    // References to physics & materials for imperative actions
    const physicsRef = useRef<WarehousePhysicsWorld | null>(null);
    const materialsRef = useRef<DioramaMaterials | null>(null);

    useImperativeHandle(ref, () => ({
      spawnShipment: () => {
        if (physicsRef.current && materialsRef.current) {
          physicsRef.current.spawnShipmentBatch(materialsRef.current);
          audioSynth.playSelect();
        }
      },
      pulsePhysics: () => {
        physicsRef.current?.pulseCrates();
      },
    }));

    useEffect(() => {
      const container = mountRef.current;
      if (!container) return;

      // 1. Software WebGL probe (renderer string only)
      const isSoftwareGl = (() => {
        const probe = document.createElement('canvas').getContext('webgl2');
        if (!probe) return true;
        const ext = probe.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
        const gpu = String(probe.getParameter(param));
        probe.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      })();

      const width = container.clientWidth || window.innerWidth;
      const height = container.clientHeight || window.innerHeight;
      const aspect = width / height;
      const frustumSize = 18.5;

      // 2. Scene, Horizon Fog & Orthographic Isometric Camera
      const scene = new THREE.Scene();
      const bgHex = 0xeef2f6;
      scene.background = new THREE.Color(bgHex);
      scene.fog = new THREE.Fog(bgHex, 52, 96);

      const camera = new THREE.OrthographicCamera(
        (-frustumSize * aspect) / 2,
        (frustumSize * aspect) / 2,
        frustumSize / 2,
        -frustumSize / 2,
        0.1,
        140
      );
      const iso = CAMERA_PRESETS.isometric;
      camera.position.set(
        iso.target[0] + iso.offset[0],
        iso.target[1] + iso.offset[1],
        iso.target[2] + iso.offset[2]
      );
      camera.zoom = iso.zoom;
      camera.updateProjectionMatrix();

      // 3. Renderer + Color Pipeline + PMREM Studio RoomEnvironment
      const renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
      renderer.setSize(width, height);
      renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.08;
      renderer.shadowMap.enabled = !isSoftwareGl;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      container.appendChild(renderer.domElement);

      const pmremGenerator = new THREE.PMREMGenerator(renderer);
      const envRT = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
      scene.environment = envRT.texture;
      pmremGenerator.dispose();

      // WebGL context loss/restore listeners
      const handleContextLost = (e: Event) => {
        e.preventDefault();
        setContextLost(true);
      };
      const handleContextRestored = () => {
        setContextLost(false);
      };
      renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

      // 4. Three-Point Studio Lighting (Warm Key + Cool Hemisphere + Cool Rim)
      const hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x94a3b8, 0.9);
      hemiLight.position.set(0, 24, 0);
      scene.add(hemiLight);

      const keyLight = new THREE.DirectionalLight(0xfff7ed, 2.05);
      keyLight.position.set(18, 28, 16);
      keyLight.castShadow = !isSoftwareGl;
      keyLight.shadow.mapSize.width = 2048;
      keyLight.shadow.mapSize.height = 2048;
      keyLight.shadow.camera.near = 2;
      keyLight.shadow.camera.far = 68;
      const d = 16;
      keyLight.shadow.camera.left = -d;
      keyLight.shadow.camera.right = d;
      keyLight.shadow.camera.top = d;
      keyLight.shadow.camera.bottom = -d;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
      scene.add(keyLight);

      const rimLight = new THREE.DirectionalLight(0xbfdbfe, 0.72);
      rimLight.position.set(-18, 14, -16);
      scene.add(rimLight);

      // 5. Procedural Textures, Materials, Composite Models & Cannon-es Physics
      const textures = createProceduralTextures(renderer.capabilities.getMaxAnisotropy());
      const materials = createDioramaMaterials(textures, isSoftwareGl);
      materialsRef.current = materials;

      const diorama = buildAuditDiorama(materials);
      scene.add(diorama.root);

      const physics = new WarehousePhysicsWorld(materials);
      physicsRef.current = physics;
      diorama.layers.props.add(physics.cratesGroup);

      // Pre-warm shaders on GPU devices
      if (!isSoftwareGl) {
        renderer.compile(scene, camera);
      }

      // 6. OrbitControls with Damping & User-Start Transition Cancellation
      const controls = new OrbitControls(camera, renderer.domElement);
      controls.target.set(...iso.target);
      controls.enableDamping = !isSoftwareGl;
      controls.dampingFactor = 0.08;
      controls.minZoom = 0.65;
      controls.maxZoom = 2.8;
      controls.minPolarAngle = 0.12;
      controls.maxPolarAngle = Math.PI * 0.46;
      controls.panSpeed = 0.85;
      controls.rotateSpeed = 0.75;
      controls.update();

      const onControlsStart = () => {
        camTransitionRef.current.active = false;
      };
      controls.addEventListener('start', onControlsStart);

      // 7. Layer 1 Raycasting (Throttled Hover + Click Picking)
      const raycaster = new THREE.Raycaster();
      raycaster.layers.set(1);
      const pointer = new THREE.Vector2();
      let lastMoveTime = 0;
      let downX = 0;
      let downY = 0;

      const updatePointer = (clientX: number, clientY: number) => {
        const rect = renderer.domElement.getBoundingClientRect();
        pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
        pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      };

      const onPointerDown = (e: PointerEvent) => {
        downX = e.clientX;
        downY = e.clientY;
      };

      const onPointerMove = (e: PointerEvent) => {
        const now = performance.now();
        if (now - lastMoveTime < 45) return;
        lastMoveTime = now;

        updatePointer(e.clientX, e.clientY);
        raycaster.setFromCamera(pointer, camera);
        const hits = raycaster.intersectObjects(diorama.hitboxes, false);
        if (hits.length > 0) {
          const ud = hits[0].object.userData as { kind: 'department' | 'anomaly'; id: string };
          hoveredTargetRef.current = ud;
          renderer.domElement.style.cursor = 'pointer';
        } else {
          hoveredTargetRef.current = null;
          renderer.domElement.style.cursor = 'grab';
        }
      };

      const onPointerUp = (e: PointerEvent) => {
        const dist = Math.hypot(e.clientX - downX, e.clientY - downY);
        if (dist > 6) return; // Dragged orbit, not a click

        updatePointer(e.clientX, e.clientY);
        raycaster.setFromCamera(pointer, camera);
        const hits = raycaster.intersectObjects(diorama.hitboxes, false);

        if (hits.length > 0) {
          // Prioritize anomaly beacon if both beacon & department hitbox overlap
          const anomHit = hits.find((h) => h.object.userData?.kind === 'anomaly');
          const picked = anomHit ?? hits[0];
          const ud = picked.object.userData as { kind: 'department' | 'anomaly'; id: string };
          if (ud.kind === 'anomaly') {
            audioSynth.playAlert();
            onSelectAnomRef.current(ud.id as AnomalyId);
          } else {
            audioSynth.playSelect();
            onSelectDeptRef.current(ud.id as DepartmentId);
          }
        }
      };

      renderer.domElement.addEventListener('pointerdown', onPointerDown);
      renderer.domElement.addEventListener('pointermove', onPointerMove);
      renderer.domElement.addEventListener('pointerup', onPointerUp);

      // 8. Responsive Resize Handler
      const onResize = () => {
        const w = container.clientWidth || window.innerWidth;
        const h = container.clientHeight || window.innerHeight;
        const asp = w / h;
        camera.left = (-frustumSize * asp) / 2;
        camera.right = (frustumSize * asp) / 2;
        camera.top = frustumSize / 2;
        camera.bottom = -frustumSize / 2;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      };
      const resizeObserver = new ResizeObserver(onResize);
      resizeObserver.observe(container);

      // 9. Animation Loop & Software WebGL Pacing
      let frameId = 0;
      let disposed = false;
      let lastTime = performance.now();
      let elapsed = 0;
      let currentExplode = 0;

      function afterDraw(cb: () => void) {
        const gl = renderer.getContext() as WebGL2RenderingContext;
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) return;
          const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (state === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 5);
      }

      const tick = () => {
        if (disposed) return;
        const now = performance.now();
        const rawDt = (now - lastTime) / 1000;
        lastTime = now;
        const dt = Math.min(Math.max(rawDt, 0.001), 0.05);
        elapsed += dt;

        // A. Smooth damped camera preset / selection transitions
        const trans = camTransitionRef.current;
        if (trans.active) {
          const factor = 1 - Math.exp(-6.5 * dt);
          controls.target.lerp(trans.target, factor);
          camera.position.lerp(trans.position, factor);
          camera.zoom = THREE.MathUtils.damp(camera.zoom, trans.zoom, 6.5, dt);
          camera.updateProjectionMatrix();

          if (
            controls.target.distanceTo(trans.target) < 0.02 &&
            camera.position.distanceTo(trans.position) < 0.04 &&
            Math.abs(camera.zoom - trans.zoom) < 0.005
          ) {
            controls.target.copy(trans.target);
            camera.position.copy(trans.position);
            camera.zoom = trans.zoom;
            camera.updateProjectionMatrix();
            trans.active = false;
          }
        }
        controls.update();

        // B. Smooth Exploded Architectural Layer Separation
        currentExplode = THREE.MathUtils.damp(currentExplode, explodeRef.current, 7, dt);
        diorama.layers.structures.position.y = currentExplode * 1.4;
        diorama.layers.props.position.y = currentExplode * 0.65;
        diorama.layers.flows.position.y = currentExplode * 2.15;
        diorama.layers.markers.position.y = currentExplode * 2.75;

        // C. Flow Mode Visibility & Spline Packet Motion
        const fMode = flowModeRef.current;
        diorama.normalFlowGroup.visible = fMode === 'normal';
        diorama.vouchingFlowGroup.visible = fMode === 'vouching';
        diorama.tracingFlowGroup.visible = fMode === 'tracing';

        for (let i = 0; i < diorama.packets.length; i++) {
          const pkt = diorama.packets[i];
          if (pkt.mode !== fMode) continue;
          const u = (elapsed * pkt.speed + pkt.offset) % 1;
          pkt.curve.getPointAt(u, _posVec);
          pkt.curve.getTangentAt(u, _tanVec);
          pkt.mesh.position.copy(_posVec);
          pkt.mesh.position.y += Math.sin(elapsed * 5 + i) * 0.04;
          pkt.mesh.lookAt(_posVec.x + _tanVec.x, _posVec.y + _tanVec.y, _posVec.z + _tanVec.z);
        }

        // D. Warehouse Conveyor Rollers & Forklift Mast Cycle
        for (let r = 0; r < diorama.conveyorRollers.length; r++) {
          diorama.conveyorRollers[r].rotation.y += dt * 3.4;
        }
        diorama.forkliftForks.position.y = 0.14 + (Math.sin(elapsed * 1.4) * 0.5 + 0.5) * 0.34;

        // E. Department Highlight Floor Pads
        diorama.departmentHighlights.forEach((pad, deptId) => {
          const mat = pad.material as THREE.MeshBasicMaterial;
          const isSel = selectedDeptRef.current === deptId;
          const isHover =
            hoveredTargetRef.current?.kind === 'department' &&
            hoveredTargetRef.current?.id === deptId;
          const targetOpacity = isSel ? 0.34 : isHover ? 0.22 : 0.1;
          mat.opacity = THREE.MathUtils.damp(mat.opacity, targetOpacity, 10, dt);
        });

        // F. Anomaly Beacons (Bobbing, Selection Scale, Remediation State)
        const remSet = remediatedRef.current;
        ANOMALIES.forEach((anom, idx) => {
          const beacon = diorama.anomalyBeacons.get(anom.id);
          if (!beacon) return;
          const isRem = remSet.has(anom.id);
          const isSel = selectedAnomRef.current === anom.id;
          const isHover =
            hoveredTargetRef.current?.kind === 'anomaly' &&
            hoveredTargetRef.current?.id === anom.id;

          beacon.coreMesh.rotation.y += dt * (isRem ? 0.8 : 2.1);
          beacon.coreMesh.position.y = Math.sin(elapsed * 2.6 + idx) * 0.12;
          const targetScale = isSel ? 1.32 : isHover ? 1.18 : 1.0;
          const s = THREE.MathUtils.damp(beacon.coreMesh.scale.x, targetScale, 10, dt);
          beacon.coreMesh.scale.setScalar(s);

          beacon.exclamationGroup.visible = !isRem;
          beacon.checkGroup.visible = isRem;

          if (isRem) {
            beacon.coreMat.color.lerp(_emeraldColor, 1 - Math.exp(-8 * dt));
            beacon.coreMat.emissive.lerp(_emeraldColor, 1 - Math.exp(-8 * dt));
            beacon.ringMat.color.lerp(_emeraldColor, 1 - Math.exp(-8 * dt));
          } else {
            _sevColorScratch.set(anom.severityColor);
            beacon.coreMat.color.lerp(_sevColorScratch, 1 - Math.exp(-8 * dt));
            beacon.coreMat.emissive.lerp(_sevColorScratch, 1 - Math.exp(-8 * dt));
            beacon.ringMat.color.lerp(_sevColorScratch, 1 - Math.exp(-8 * dt));
          }

          const ringScale = 1 + Math.sin(elapsed * 3.0 + idx) * 0.08;
          beacon.ringMesh.scale.set(ringScale, ringScale, 1);
        });

        // G. Step Cannon-es Warehouse Physics
        physics.step(dt);

        // H. Render Scene
        renderer.render(scene, camera);

        // I. Project 3D Floating Label Pins via Direct DOM Transform
        const cw = container.clientWidth || window.innerWidth;
        const ch = container.clientHeight || window.innerHeight;
        const labelsVisible = showLabelsRef.current;

        DEPARTMENTS.forEach((dept) => {
          const el = deptLabelRefs.current[dept.id];
          if (!el) return;
          if (!labelsVisible) {
            el.style.opacity = '0';
            el.style.pointerEvents = 'none';
            return;
          }
          _projVec.set(dept.position[0], 2.55 + currentExplode * 1.4, dept.position[2]);
          _projVec.project(camera);
          const sx = ((_projVec.x + 1) / 2) * cw;
          const sy = (-(_projVec.y - 1) / 2) * ch;
          el.style.opacity = '1';
          el.style.pointerEvents = 'auto';
          el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -50%)`;
        });

        ANOMALIES.forEach((anom) => {
          const el = anomLabelRefs.current[anom.id];
          if (!el) return;
          if (!labelsVisible) {
            el.style.opacity = '0';
            el.style.pointerEvents = 'none';
            return;
          }
          _projVec.set(
            anom.markerPosition[0],
            anom.markerPosition[1] + 1.18 + currentExplode * 2.75,
            anom.markerPosition[2]
          );
          _projVec.project(camera);
          const sx = ((_projVec.x + 1) / 2) * cw;
          const sy = (-(_projVec.y - 1) / 2) * ch;
          el.style.opacity = '1';
          el.style.pointerEvents = 'auto';
          el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -100%)`;
        });

        if (isSoftwareGl) afterDraw(tick);
        else frameId = requestAnimationFrame(tick);
      };

      if (isSoftwareGl) {
        // Render first frame cleanly then start paced loop
        renderer.render(scene, camera);
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }

      return () => {
        disposed = true;
        cancelAnimationFrame(frameId);
        clearTimeout(frameId);
        resizeObserver.disconnect();
        controls.removeEventListener('start', onControlsStart);
        controls.dispose();
        renderer.domElement.removeEventListener('pointerdown', onPointerDown);
        renderer.domElement.removeEventListener('pointermove', onPointerMove);
        renderer.domElement.removeEventListener('pointerup', onPointerUp);
        renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
        renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);

        physics.dispose();
        diorama.dispose();
        materials.dispose();
        textures.dispose();
        envRT.dispose();
        renderer.dispose();
        if (renderer.domElement.parentNode === container) {
          container.removeChild(renderer.domElement);
        }
      };
    }, []);

    return (
      <div className="relative w-full h-full overflow-hidden bg-[#eef2f6]">
        {/* Isolated WebGL mount container */}
        <div ref={mountRef} className="w-full h-full" />

        {/* Projected 3D Department & Anomaly Markers (Direct DOM transform, zero backdrop-filter) */}
        <div className="pointer-events-none fixed inset-0 z-10 overflow-hidden">
          {DEPARTMENTS.map((dept) => {
            const isSel = selectedDepartmentId === dept.id;
            return (
              <button
                key={dept.id}
                ref={(el) => {
                  deptLabelRefs.current[dept.id] = el;
                }}
                type="button"
                onClick={() => {
                  audioSynth.playSelect();
                  onSelectDepartment(dept.id);
                }}
                className={`absolute top-0 left-0 px-2.5 py-1 rounded-md border text-[11px] font-semibold tracking-tight transition-colors whitespace-nowrap shadow-sm cursor-pointer ${
                  isSel
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white/95 text-slate-800 border-slate-300 hover:border-slate-500'
                }`}
                style={{ opacity: 0 }}
              >
                <span
                  className="inline-block w-2 h-2 rounded-xs mr-1.5 align-middle"
                  style={{ backgroundColor: dept.accentColor }}
                />
                {dept.shortName}
              </button>
            );
          })}

          {ANOMALIES.map((anom) => {
            const isRem = remediatedIds.has(anom.id);
            const isSel = selectedAnomalyId === anom.id;
            return (
              <button
                key={anom.id}
                ref={(el) => {
                  anomLabelRefs.current[anom.id] = el;
                }}
                type="button"
                onClick={() => {
                  audioSynth.playAlert();
                  onSelectAnomaly(anom.id);
                }}
                className={`absolute top-0 left-0 px-2 py-0.5 rounded-md border text-[11px] font-mono-num font-semibold transition-colors whitespace-nowrap shadow-sm cursor-pointer ${
                  isRem
                    ? 'bg-emerald-700 text-white border-emerald-800'
                    : isSel
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white/95 text-red-700 border-red-300 hover:border-red-500'
                }`}
                style={{ opacity: 0 }}
              >
                {isRem ? '✓ ' : '⚠ '}
                {anom.voucherNo}
              </button>
            );
          })}
        </div>

        {/* WebGL Context Lost Fallback */}
        {contextLost && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#eef2f6] p-6">
            <div className="max-w-md rounded-xl border border-slate-300 bg-white p-6 text-center shadow-lg">
              <h2 className="font-display text-lg font-semibold text-slate-900">
                Konteks WebGL Terhenti
              </h2>
              <p className="mt-2 text-sm text-slate-600">
                Renderer 3D kehilangan konteks GPU. Muat ulang halaman untuk memulihkan diorama
                interaktif.
              </p>
            </div>
          </div>
        )}
      </div>
    );
  }
);
