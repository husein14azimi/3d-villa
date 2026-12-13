'use client';

import { X, Sun, Sunset, Moon, Sparkles, Check } from 'lucide-react';
import { VILLA_SECRETS } from '@/lib/villa/floorPlan';
import type { FloorStyle, RoofMode, TimeOfDay, WallTone } from '@/lib/villa/types';

interface CustomizeDrawerProps {
  open: boolean;
  timeOfDay: TimeOfDay;
  floorStyle: FloorStyle;
  wallTone: WallTone;
  roofMode: RoofMode;
  triggeredSecrets: string[];
  onSetTimeOfDay: (t: TimeOfDay) => void;
  onSetFloorStyle: (f: FloorStyle) => void;
  onSetWallTone: (w: WallTone) => void;
  onSetRoofMode: (r: RoofMode) => void;
  onClose: () => void;
}

export default function CustomizeDrawer({
  open,
  timeOfDay,
  floorStyle,
  wallTone,
  roofMode,
  triggeredSecrets,
  onSetTimeOfDay,
  onSetFloorStyle,
  onSetWallTone,
  onSetRoofMode,
  onClose,
}: CustomizeDrawerProps) {
  if (!open) return null;

  const times: Array<{ id: TimeOfDay; label: string; icon: typeof Sun }> = [
    { id: 'morning', label: 'Morning', icon: Sun },
    { id: 'golden', label: 'Golden', icon: Sunset },
    { id: 'twilight', label: 'Twilight', icon: Sparkles },
    { id: 'night', label: 'Night', icon: Moon },
  ];

  const floors: Array<{ id: FloorStyle; label: string }> = [
    { id: 'oak', label: 'Oak Parquet' },
    { id: 'marble', label: 'Carrara Marble' },
    { id: 'terrazzo', label: 'Terrazzo' },
  ];

  const walls: Array<{ id: WallTone; label: string }> = [
    { id: 'limestone', label: 'Limestone' },
    { id: 'sage', label: 'Sage Plaster' },
    { id: 'slate', label: 'Slate Stone' },
  ];

  const roofs: Array<{ id: RoofMode; label: string }> = [
    { id: 'auto', label: 'Auto' },
    { id: 'show', label: 'Full Roof' },
    { id: 'cutaway', label: 'Cutaway' },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Villa atmosphere and materials"
      className="fixed inset-0 z-40 bg-[#0d1015]/75 flex items-end sm:items-center justify-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-lg bg-[#181c23] border-t sm:border border-[#2f3542] rounded-t-3xl sm:rounded-2xl p-5 pb-safe text-[#f5f1e8] shadow-2xl max-h-[84vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-10 h-1 bg-white/20 rounded-full mx-auto mb-3 sm:hidden" />
        <div className="flex items-center justify-between gap-4 pb-3 border-b border-white/10">
          <h2 className="font-display text-xl font-semibold">
            Atmosphere & Finishes
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close customization panel"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl bg-white/5 hover:bg-white/15"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="mt-4 space-y-5">
          {/* Time of Day */}
          <div>
            <div className="text-xs font-medium text-[#b5afa2] mb-2">
              Sun & Lighting Mood
            </div>
            <div className="grid grid-cols-4 gap-2">
              {times.map((t) => {
                const Icon = t.icon;
                const active = timeOfDay === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => onSetTimeOfDay(t.id)}
                    className={`min-h-[44px] px-2 py-2 rounded-xl border text-xs font-medium flex flex-col items-center justify-center gap-1 transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-[#e3b868] text-[#14171c] border-[#f5d287]'
                        : 'bg-white/5 text-[#e6e0d4] border-white/10 hover:bg-white/10'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{t.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Floor Finish */}
          <div>
            <div className="text-xs font-medium text-[#b5afa2] mb-2">
              Floor Material
            </div>
            <div className="grid grid-cols-3 gap-2">
              {floors.map((f) => {
                const active = floorStyle === f.id;
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => onSetFloorStyle(f.id)}
                    className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-[#e3b868] text-[#14171c] border-[#f5d287]'
                        : 'bg-white/5 text-[#e6e0d4] border-white/10 hover:bg-white/10'
                    }`}
                  >
                    {f.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Wall Palette */}
          <div>
            <div className="text-xs font-medium text-[#b5afa2] mb-2">
              Interior Plaster Palette
            </div>
            <div className="grid grid-cols-3 gap-2">
              {walls.map((w) => {
                const active = wallTone === w.id;
                return (
                  <button
                    key={w.id}
                    type="button"
                    onClick={() => onSetWallTone(w.id)}
                    className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-[#e3b868] text-[#14171c] border-[#f5d287]'
                        : 'bg-white/5 text-[#e6e0d4] border-white/10 hover:bg-white/10'
                    }`}
                  >
                    {w.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Roof Cutaway */}
          <div>
            <div className="text-xs font-medium text-[#b5afa2] mb-2">
              Roof Visibility
            </div>
            <div className="grid grid-cols-3 gap-2">
              {roofs.map((r) => {
                const active = roofMode === r.id;
                return (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => onSetRoofMode(r.id)}
                    className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-[#e3b868] text-[#14171c] border-[#f5d287]'
                        : 'bg-white/5 text-[#e6e0d4] border-white/10 hover:bg-white/10'
                    }`}
                  >
                    {r.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Interactive Villa Secrets Checklist */}
          <div className="pt-2 border-t border-white/10">
            <div className="flex items-center justify-between text-xs text-[#b5afa2] mb-2">
              <span>Interactive Villa Experiences</span>
              <span className="font-mono-num text-[#e3b868]">
                {triggeredSecrets.length}/{VILLA_SECRETS.length}
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
              {VILLA_SECRETS.map((s) => {
                const done = triggeredSecrets.includes(s.id);
                return (
                  <div
                    key={s.id}
                    className={`px-2.5 py-2 rounded-lg text-xs flex items-center justify-between gap-2 ${
                      done ? 'bg-emerald-950/50 text-emerald-200' : 'bg-white/5 text-[#b5afa2]'
                    }`}
                  >
                    <span className="truncate">{s.title}</span>
                    {done && <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
