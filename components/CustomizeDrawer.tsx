'use client';

import { X, Sun, Sunset, Moon, Sparkles, Check, Maximize2, Minimize2, Zap } from 'lucide-react';
import { VILLA_SECRETS, toPersianDigits } from '@/lib/villa/floorPlan';
import type { FloorStyle, LensMode, RoofMode, TimeOfDay, WallTone } from '@/lib/villa/types';

interface CustomizeDrawerProps {
  open: boolean;
  lensMode: LensMode;
  timeOfDay: TimeOfDay;
  houseFuseOn: boolean;
  floorStyle: FloorStyle;
  wallTone: WallTone;
  roofMode: RoofMode;
  triggeredSecrets: string[];
  onSetLensMode: (l: LensMode) => void;
  onSetTimeOfDay: (t: TimeOfDay) => void;
  onSetHouseFuse: (on: boolean) => void;
  onSetFloorStyle: (f: FloorStyle) => void;
  onSetWallTone: (w: WallTone) => void;
  onSetRoofMode: (r: RoofMode) => void;
  onClose: () => void;
}

export default function CustomizeDrawer({
  open,
  lensMode,
  timeOfDay,
  houseFuseOn,
  floorStyle,
  wallTone,
  roofMode,
  triggeredSecrets,
  onSetLensMode,
  onSetTimeOfDay,
  onSetHouseFuse,
  onSetFloorStyle,
  onSetWallTone,
  onSetRoofMode,
  onClose,
}: CustomizeDrawerProps) {
  if (!open) return null;

  const lenses: Array<{ id: LensMode; label: string; icon: typeof Maximize2 }> = [
    { id: 'normal', label: 'نمای استاندارد (خودکار)', icon: Minimize2 },
    { id: 'wide', label: 'لنز عریض (واید)', icon: Maximize2 },
  ];

  const times: Array<{ id: TimeOfDay; label: string; icon: typeof Sun }> = [
    { id: 'morning', label: 'صبح', icon: Sun },
    { id: 'golden', label: 'طلایی', icon: Sunset },
    { id: 'twilight', label: 'گرگ‌ومیش', icon: Sparkles },
    { id: 'night', label: 'شب', icon: Moon },
  ];

  const floors: Array<{ id: FloorStyle; label: string }> = [
    { id: 'oak', label: 'پارکت بلوط' },
    { id: 'marble', label: 'مرمر کارارا' },
    { id: 'terrazzo', label: 'ترازو' },
  ];

  const walls: Array<{ id: WallTone; label: string }> = [
    { id: 'limestone', label: 'سنگ آهک' },
    { id: 'sage', label: 'گچ مریم‌گلی' },
    { id: 'slate', label: 'سنگ اسلیت' },
  ];

  const roofs: Array<{ id: RoofMode; label: string }> = [
    { id: 'auto', label: 'خودکار' },
    { id: 'show', label: 'سقف کامل' },
    { id: 'cutaway', label: 'برش سقفی' },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="تنظیمات فضا، فیوز برق و متریال ویلا"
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
            فضا، نور و متریال
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="بستن پنل تنظیمات"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl bg-white/5 hover:bg-white/15"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="mt-4 space-y-5">
          {/* Whole-House Lighting Fuse */}
          <div>
            <div className="text-xs font-medium text-[#b5afa2] mb-2">
              فیوز کل برق و چراغ‌های ویلا
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onSetHouseFuse(true)}
                className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs font-medium flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 ${
                  houseFuseOn
                    ? 'bg-[#e3b868] text-[#14171c] border-[#f5d287]'
                    : 'bg-white/5 text-[#e6e0d4] border-white/10 hover:bg-white/10'
                }`}
              >
                <Zap className="w-4 h-4 shrink-0" />
                <span>برق کل وصل (روشن)</span>
              </button>
              <button
                type="button"
                onClick={() => onSetHouseFuse(false)}
                className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs font-medium flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 ${
                  !houseFuseOn
                    ? 'bg-[#e3b868] text-[#14171c] border-[#f5d287]'
                    : 'bg-white/5 text-[#e6e0d4] border-white/10 hover:bg-white/10'
                }`}
              >
                <Zap className="w-4 h-4 shrink-0 opacity-60" />
                <span>برق کل قطع (خاموش)</span>
              </button>
            </div>
          </div>

          {/* Time of Day */}
          <div>
            <div className="text-xs font-medium text-[#b5afa2] mb-2">
              نور خورشید و زمان روز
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

          {/* Camera Lens */}
          <div>
            <div className="text-xs font-medium text-[#b5afa2] mb-2">
              زاویه دید و لنز دوربین
            </div>
            <div className="grid grid-cols-2 gap-2">
              {lenses.map((l) => {
                const Icon = l.icon;
                const active = lensMode === l.id;
                return (
                  <button
                    key={l.id}
                    type="button"
                    onClick={() => onSetLensMode(l.id)}
                    className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs font-medium flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-[#e3b868] text-[#14171c] border-[#f5d287]'
                        : 'bg-white/5 text-[#e6e0d4] border-white/10 hover:bg-white/10'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{l.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Floor Finish */}
          <div>
            <div className="text-xs font-medium text-[#b5afa2] mb-2">
              متریال کف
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
              رنگ و بافت دیوارهای داخلی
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
              نمایش سقف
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

          {/* Interactive Villa Experiences Checklist */}
          <div className="pt-2 border-t border-white/10">
            <div className="flex items-center justify-between text-xs text-[#b5afa2] mb-2">
              <span>تجربه‌های تعاملی ویلا</span>
              <span className="font-mono-num text-[#e3b868]">
                {toPersianDigits(triggeredSecrets.length)}/{toPersianDigits(VILLA_SECRETS.length)}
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
