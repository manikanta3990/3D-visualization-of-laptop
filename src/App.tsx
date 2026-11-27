/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { ControlOverlay } from './components/ControlOverlay';
import { LaptopStage } from './three/LaptopStage';
import {
  CAMERA_PRESETS,
  type CameraPresetId,
  type FinishId,
  type SubsystemId,
} from './three/types';

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<LaptopStage | null>(null);

  const [explode, setExplode] = useState(0.78);
  const [finish, setFinish] = useState<FinishId>('wedgewood');
  const [cameraPreset, setCameraPreset] = useState<CameraPresetId>('hero');
  const [selectedSubsystem, setSelectedSubsystem] = useState<SubsystemId | null>(null);
  const [hoveredSubsystem, setHoveredSubsystem] = useState<SubsystemId | null>(null);
  const [xrayShell, setXrayShell] = useState(false);
  const [fansSpinning, setFansSpinning] = useState(false);
  const [lidAngle, setLidAngle] = useState(108);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [showReferenceModal, setShowReferenceModal] = useState(false);
  const [contextLost, setContextLost] = useState(false);

  // Mount Three.js stage once inside dedicated ref container
  useEffect(() => {
    const mountEl = canvasMountRef.current;
    if (!mountEl) return;

    const stage = new LaptopStage(mountEl, {
      onSelectSubsystem: (id) => setSelectedSubsystem(id),
      onHoverSubsystem: (id) => setHoveredSubsystem(id),
      onExplodeSettled: (val) => setExplode(val),
      onContextLost: (lost) => setContextLost(lost),
    });

    stageRef.current = stage;

    return () => {
      stage.dispose();
      stageRef.current = null;
    };
  }, []);

  const handleExplodeChange = useCallback((val: number) => {
    setExplode(val);
    stageRef.current?.setExplodeTarget(val);
  }, []);

  const handleFinishChange = useCallback((id: FinishId) => {
    setFinish(id);
    stageRef.current?.setFinish(id);
  }, []);

  const handleCameraPresetChange = useCallback((id: CameraPresetId) => {
    setCameraPreset(id);
    stageRef.current?.applyCameraPreset(id);
  }, []);

  const handleSelectSubsystem = useCallback(
    (id: SubsystemId | null, focusCamera = false) => {
      setSelectedSubsystem(id);
      stageRef.current?.selectSubsystem(id, focusCamera);
    },
    []
  );

  const handleToggleXrayShell = useCallback(() => {
    setXrayShell((prev) => {
      const next = !prev;
      stageRef.current?.setXrayShell(next);
      return next;
    });
  }, []);

  const handleToggleFans = useCallback(() => {
    setFansSpinning((prev) => {
      const next = !prev;
      stageRef.current?.setFansSpinning(next);
      return next;
    });
  }, []);

  const handleLidAngleChange = useCallback((deg: number) => {
    setLidAngle(deg);
    stageRef.current?.setLidAngleDegrees(deg);
  }, []);

  const handleResetView = useCallback(() => {
    setExplode(0.78);
    setLidAngle(108);
    setSelectedSubsystem(null);
    setXrayShell(false);
    setCameraPreset('hero');
    stageRef.current?.setXrayShell(false);
    stageRef.current?.selectSubsystem(null);
    stageRef.current?.setLidAngleDegrees(108);
    stageRef.current?.setExplodeTarget(0.78);
    stageRef.current?.applyCameraPreset('hero');
  }, []);

  // Keyboard shortcuts: H (Zen mode), Space (Explode/Assemble), Escape (Clear selection), 1-5 (Views)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }
      if (e.key === 'h' || e.key === 'H') {
        setDockCollapsed((prev) => !prev);
      } else if (e.key === 'Escape') {
        if (showReferenceModal) {
          setShowReferenceModal(false);
        } else {
          handleSelectSubsystem(null);
        }
      } else if (e.code === 'Space') {
        e.preventDefault();
        handleExplodeChange(explode > 0.1 ? 0 : 1);
      } else if (e.key >= '1' && e.key <= '5') {
        const idx = Number(e.key) - 1;
        const preset = CAMERA_PRESETS[idx];
        if (preset) {
          handleCameraPresetChange(preset.id);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    explode,
    showReferenceModal,
    handleExplodeChange,
    handleSelectSubsystem,
    handleCameraPresetChange,
  ]);

  return (
    <main className="relative w-full h-full overflow-hidden bg-[#0d1017]">
      {/* Isolated WebGL Viewport Container */}
      <div
        ref={canvasMountRef}
        className="absolute inset-0 w-full h-full"
        aria-label="Moto Book 60 interactive 3D exploded hardware view"
      />

      {/* Graceful WebGL Context Loss Fallback */}
      {contextLost && (
        <div className="absolute inset-0 z-40 flex flex-col items-center justify-center bg-[#0d1017] p-8 text-center">
          <img
            src="/assets/aistudio/images_50df3d89.jpg"
            alt="Moto Book 60 hardware preview"
            referrerPolicy="no-referrer"
            className="max-h-64 rounded-lg bg-white p-4 object-contain shadow-xl"
          />
          <h2 className="mt-5 text-base font-semibold text-slate-100">
            3D Viewport Paused
          </h2>
          <p className="mt-1 max-w-sm text-xs text-slate-400">
            Graphics context was interrupted. Waiting for WebGL recovery or reload the page to resume interactive inspection.
          </p>
        </div>
      )}

      {/* Sibling Semantic HUD Overlay */}
      <ControlOverlay
        explode={explode}
        onExplodeChange={handleExplodeChange}
        finish={finish}
        onFinishChange={handleFinishChange}
        cameraPreset={cameraPreset}
        onCameraPresetChange={handleCameraPresetChange}
        selectedSubsystem={selectedSubsystem}
        hoveredSubsystem={hoveredSubsystem}
        onSelectSubsystem={handleSelectSubsystem}
        xrayShell={xrayShell}
        onToggleXrayShell={handleToggleXrayShell}
        fansSpinning={fansSpinning}
        onToggleFans={handleToggleFans}
        lidAngle={lidAngle}
        onLidAngleChange={handleLidAngleChange}
        dockCollapsed={dockCollapsed}
        onToggleDock={() => setDockCollapsed((p) => !p)}
        onResetView={handleResetView}
        showReferenceModal={showReferenceModal}
        onToggleReferenceModal={setShowReferenceModal}
      />
    </main>
  );
}
