import React, { useState } from 'react';
import {
  Camera,
  ChevronDown,
  ChevronUp,
  Eye,
  Fan,
  Image as ImageIcon,
  Layers,
  RotateCcw,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import {
  CAMERA_PRESETS,
  FINISH_OPTIONS,
  ORDERED_SUBSYSTEMS,
  SUBSYSTEM_SPECS,
  type CameraPresetId,
  type FinishId,
  type SubsystemId,
} from '../three/types';

export interface ControlOverlayProps {
  explode: number;
  onExplodeChange: (val: number) => void;
  finish: FinishId;
  onFinishChange: (id: FinishId) => void;
  cameraPreset: CameraPresetId;
  onCameraPresetChange: (id: CameraPresetId) => void;
  selectedSubsystem: SubsystemId | null;
  hoveredSubsystem: SubsystemId | null;
  onSelectSubsystem: (id: SubsystemId | null, focusCamera?: boolean) => void;
  xrayShell: boolean;
  onToggleXrayShell: () => void;
  fansSpinning: boolean;
  onToggleFans: () => void;
  lidAngle: number;
  onLidAngleChange: (deg: number) => void;
  dockCollapsed: boolean;
  onToggleDock: () => void;
  onResetView: () => void;
  showReferenceModal: boolean;
  onToggleReferenceModal: (open: boolean) => void;
}

type DockTab = 'explode' | 'layers' | 'camera' | 'finish';

export const ControlOverlay: React.FC<ControlOverlayProps> = ({
  explode,
  onExplodeChange,
  finish,
  onFinishChange,
  cameraPreset,
  onCameraPresetChange,
  selectedSubsystem,
  hoveredSubsystem,
  onSelectSubsystem,
  xrayShell,
  onToggleXrayShell,
  fansSpinning,
  onToggleFans,
  lidAngle,
  onLidAngleChange,
  dockCollapsed,
  onToggleDock,
  onResetView,
  showReferenceModal,
  onToggleReferenceModal,
}) => {
  const [activeTab, setActiveTab] = useState<DockTab>('explode');

  const activeSpec = selectedSubsystem ? SUBSYSTEM_SPECS[selectedSubsystem] : null;
  const hoveredSpec = hoveredSubsystem ? SUBSYSTEM_SPECS[hoveredSubsystem] : null;
  const explodePct = Math.round(explode * 100);

  return (
    <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between">
      {/* Top-Left Minimal Title & Hover Readout (Unboxed Typography) */}
      <header className="flex items-start justify-between px-6 pt-5">
        <div className="pointer-events-auto">
          <h1 className="text-xl font-semibold tracking-tight text-slate-100">
            Moto Book 60
          </h1>
          <div className="mt-1 flex items-center gap-2 text-xs text-slate-400">
            <span>3D Exploded Teardown</span>
            <span aria-hidden="true">·</span>
            <span>10 Subsystems</span>
            {hoveredSpec && !activeSpec && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-indigo-300 font-medium">
                  {hoveredSpec.index}. {hoveredSpec.name}
                </span>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Reference Photo Modal (only shown when explicitly toggled from dock) */}
      {showReferenceModal && (
        <div
          className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center p-6"
          style={{ backgroundColor: 'rgba(9, 11, 16, 0.82)' }}
          onClick={() => onToggleReferenceModal(false)}
        >
          <div
            className="w-full max-w-md rounded-xl border border-white/12 p-5 shadow-2xl"
            style={{ backgroundColor: '#131722' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-white/10">
              <div>
                <h2 className="text-sm font-semibold text-slate-100">
                  Reference Product Image
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Moto Book 60 · Wedgewood Blue Finish
                </p>
              </div>
              <button
                type="button"
                onClick={() => onToggleReferenceModal(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-slate-100 transition-colors"
                aria-label="Close reference photo"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-4 overflow-hidden rounded-lg bg-white p-3">
              <img
                src="/assets/aistudio/images_50df3d89.jpg"
                alt="Moto Book 60 product reference"
                referrerPolicy="no-referrer"
                className="mx-auto max-h-72 w-auto object-contain"
              />
            </div>
          </div>
        </div>
      )}

      {/* Unified Collapsible Bottom Control Dock (Zero Viewport Occlusion) */}
      <div
        className="pointer-events-none fixed left-1/2 bottom-5 w-full px-4 transition-transform duration-300 ease-out"
        style={{
          maxWidth: 'min(940px, 96vw)',
          transform: dockCollapsed
            ? 'translate(-50%, calc(100% - 28px))'
            : 'translate(-50%, 0)',
        }}
      >
        {/* Collapse / Expand Handle */}
        <div className="flex justify-center mb-1.5">
          <button
            type="button"
            onClick={onToggleDock}
            className="pointer-events-auto inline-flex items-center gap-1.5 rounded-t-lg border border-b-0 border-white/12 px-3.5 py-1 text-xs font-medium text-slate-300 hover:text-white transition-colors whitespace-nowrap shrink-0"
            style={{ backgroundColor: 'rgba(16, 20, 30, 0.94)' }}
            title="Toggle controls (H)"
          >
            {dockCollapsed ? (
              <>
                <ChevronUp className="h-3.5 w-3.5" />
                <span>Show Controls</span>
              </>
            ) : (
              <>
                <ChevronDown className="h-3.5 w-3.5" />
                <span>Hide Controls</span>
              </>
            )}
          </button>
        </div>

        {/* Main Dock Container */}
        <div
          className="pointer-events-auto rounded-xl border border-white/12 shadow-2xl"
          style={{ backgroundColor: 'rgba(15, 19, 29, 0.94)' }}
        >
          {/* Selected Subsystem Specification Drawer (Attached cleanly inside dock) */}
          {activeSpec && (
            <div className="border-b border-white/10 px-4 py-3">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-xs text-indigo-300">
                    <span className="font-mono-tabular font-semibold">
                      {activeSpec.index}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{activeSpec.category}</span>
                  </div>
                  <h2 className="text-sm font-semibold text-slate-100 mt-0.5 truncate">
                    {activeSpec.name}
                  </h2>
                  <p className="text-xs text-slate-400 mt-0.5 leading-relaxed max-w-2xl">
                    {activeSpec.summary}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onSelectSubsystem(null)}
                  className="rounded-md p-1.5 text-slate-400 hover:bg-white/10 hover:text-white transition-colors shrink-0"
                  aria-label="Clear selected subsystem"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="mt-2.5 grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-white/8">
                {activeSpec.specs.map((item) => (
                  <div key={item.label} className="min-w-0">
                    <div className="text-[11px] text-slate-400 truncate">
                      {item.label}
                    </div>
                    <div className="text-xs font-medium text-slate-100 font-mono-tabular truncate mt-0.5">
                      {item.value}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Tab Bar + Quick Actions */}
          <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 border-b border-white/8">
            <div className="flex items-center gap-1 rounded-lg p-0.5 bg-white/5">
              {(
                [
                  { id: 'explode', label: 'Teardown', icon: SlidersHorizontal },
                  { id: 'layers', label: 'Subsystems', icon: Layers },
                  { id: 'camera', label: 'Views', icon: Camera },
                  { id: 'finish', label: 'Finish', icon: Eye },
                ] as const
              ).map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-indigo-500 text-white'
                        : 'text-slate-300 hover:text-white hover:bg-white/5'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={onToggleXrayShell}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  xrayShell
                    ? 'border-indigo-400/50 bg-indigo-500/20 text-indigo-200'
                    : 'border-white/10 bg-white/5 text-slate-300 hover:text-white'
                }`}
                title="Make aluminum chassis translucent"
              >
                <Eye className="h-3.5 w-3.5" />
                <span>X-Ray</span>
              </button>

              <button
                type="button"
                onClick={onToggleFans}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  fansSpinning
                    ? 'border-emerald-400/50 bg-emerald-500/20 text-emerald-200'
                    : 'border-white/10 bg-white/5 text-slate-300 hover:text-white'
                }`}
                title="Run dual cooling blowers"
              >
                <Fan className="h-3.5 w-3.5" />
                <span>Blowers</span>
              </button>

              <button
                type="button"
                onClick={() => onToggleReferenceModal(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 text-xs font-medium text-slate-300 hover:text-white transition-colors whitespace-nowrap shrink-0"
                title="View reference image"
              >
                <ImageIcon className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Photo</span>
              </button>

              <button
                type="button"
                onClick={onResetView}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 text-xs font-medium text-slate-300 hover:text-white transition-colors whitespace-nowrap shrink-0"
                title="Reset camera & assembly"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Reset</span>
              </button>
            </div>
          </div>

          {/* Active Tab Controls */}
          <div className="px-4 py-3">
            {activeTab === 'explode' && (
              <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                <div className="flex-1 flex items-center gap-3 min-w-0">
                  <button
                    type="button"
                    onClick={() => onExplodeChange(explode > 0.1 ? 0 : 1)}
                    className="rounded-lg bg-indigo-500 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-indigo-400 transition-colors whitespace-nowrap shrink-0"
                  >
                    {explode > 0.1 ? 'Assemble' : 'Explode All'}
                  </button>
                  <div className="flex-1 flex items-center gap-3 min-w-0">
                    <label
                      htmlFor="explode-range"
                      className="text-xs text-slate-400 whitespace-nowrap shrink-0"
                    >
                      Separation
                    </label>
                    <input
                      id="explode-range"
                      type="range"
                      min={0}
                      max={100}
                      value={explodePct}
                      onChange={(e) => onExplodeChange(Number(e.target.value) / 100)}
                      className="explode-slider w-full"
                    />
                    <span className="w-10 text-right text-xs font-medium text-slate-200 font-mono-tabular shrink-0">
                      {explodePct}%
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2.5 sm:border-l sm:border-white/10 sm:pl-4 shrink-0">
                  <label
                    htmlFor="lid-angle-range"
                    className="text-xs text-slate-400 whitespace-nowrap"
                  >
                    Hinge
                  </label>
                  <input
                    id="lid-angle-range"
                    type="range"
                    min={94}
                    max={132}
                    value={lidAngle}
                    onChange={(e) => onLidAngleChange(Number(e.target.value))}
                    className="explode-slider w-24"
                  />
                  <span className="w-9 text-right text-xs font-medium text-slate-200 font-mono-tabular">
                    {lidAngle}°
                  </span>
                </div>
              </div>
            )}

            {activeTab === 'layers' && (
              <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                {ORDERED_SUBSYSTEMS.map((sub) => {
                  const isSelected = selectedSubsystem === sub.id;
                  return (
                    <button
                      key={sub.id}
                      type="button"
                      onClick={() =>
                        onSelectSubsystem(isSelected ? null : sub.id, !isSelected)
                      }
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                        isSelected
                          ? 'border-indigo-400 bg-indigo-500/25 text-white'
                          : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10 hover:text-white'
                      }`}
                    >
                      <span className="font-mono-tabular text-[11px] text-indigo-300">
                        {sub.index}
                      </span>
                      <span>{sub.name}</span>
                    </button>
                  );
                })}
              </div>
            )}

            {activeTab === 'camera' && (
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  {CAMERA_PRESETS.map((preset) => {
                    const active = cameraPreset === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => onCameraPresetChange(preset.id)}
                        className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                          active
                            ? 'border-indigo-400 bg-indigo-500 text-white'
                            : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10 hover:text-white'
                        }`}
                      >
                        {preset.label}
                      </button>
                    );
                  })}
                </div>
                <span className="text-xs text-slate-400 hidden md:inline">
                  Drag to orbit · Scroll to zoom · Click any layer to inspect
                </span>
              </div>
            )}

            {activeTab === 'finish' && (
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  {FINISH_OPTIONS.map((opt) => {
                    const active = finish === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => onFinishChange(opt.id)}
                        className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                          active
                            ? 'border-indigo-400 bg-white/12 text-white'
                            : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10 hover:text-white'
                        }`}
                      >
                        <span
                          className="h-3.5 w-3.5 rounded-full border border-white/25 shrink-0"
                          style={{ backgroundColor: opt.chassisHex }}
                        />
                        <span>{opt.name}</span>
                      </button>
                    );
                  })}
                </div>
                <span className="text-xs text-slate-400">
                  {FINISH_OPTIONS.find((f) => f.id === finish)?.pantoneLabel}
                </span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
