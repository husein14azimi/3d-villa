'use client';

import {
  Map,
  SlidersHorizontal,
  Volume2,
  VolumeX,
  Pause,
  Eye,
  Footprints,
  Hand,
  ArrowUp,
  RotateCcw,
  Play,
  Maximize2,
  Minimize2,
} from 'lucide-react';
import {
  DISCOVERABLE_GROUND_ROOMS,
  GOLDEN_KEYS,
  VILLA_SECRETS,
  calculateDiscoveryScore,
  toPersianDigits,
} from '@/lib/villa/floorPlan';
import type { GamePhase, VillaHUDState } from '@/lib/villa/types';
import VirtualJoystick from './VirtualJoystick';

interface VillaHUDProps {
  phase: GamePhase;
  hud: VillaHUDState;
  muted: boolean;
  onStart: () => void;
  onResume: () => void;
  onPause: () => void;
  onRestart: () => void;
  onBackToTitle: () => void;
  onToggleMute: () => void;
  onToggleCameraMode: () => void;
  onToggleLensMode: () => void;
  onOpenMap: () => void;
  onOpenCustomize: () => void;
  onInteract: () => void;
  onJump: () => void;
  onJoystickMove: (x: number, y: number) => void;
  onContinueRoam: () => void;
}

export default function VillaHUD({
  phase,
  hud,
  muted,
  onStart,
  onResume,
  onPause,
  onRestart,
  onBackToTitle,
  onToggleMute,
  onToggleCameraMode,
  onToggleLensMode,
  onOpenMap,
  onOpenCustomize,
  onInteract,
  onJump,
  onJoystickMove,
  onContinueRoam,
}: VillaHUDProps) {
  const { percentage, rank } = calculateDiscoveryScore(
    hud.collectedKeys.length,
    hud.visitedRooms.length,
    hud.triggeredSecrets.length
  );

  // --- TITLE SCREEN ---
  if (phase === 'title') {
    return (
      <div className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between p-5 sm:p-10">
        {/* Top architectural wordmark */}
        <div className="pt-safe flex items-center justify-between">
          <div className="bg-[#14171c]/82 border border-white/15 rounded-xl px-4 py-2.5 pointer-events-auto">
            <span className="font-display text-lg sm:text-xl font-semibold tracking-tight text-[#f5f1e8]">
              ویلا
            </span>
            <span className="mx-2 text-white/30" aria-hidden="true">
              ·
            </span>
            <span className="text-xs text-[#d6cec0]">پلان ۱۰×۱۰ متری طبقه همکف</span>
          </div>
        </div>

        {/* Lower-start calm composition with bespoke SVG crest */}
        <div className="max-w-md bg-[#14171c]/88 border border-white/15 rounded-2xl p-6 sm:p-7 pointer-events-auto shadow-2xl">
          <div className="flex items-center gap-3 mb-4">
            <svg
              viewBox="0 0 48 48"
              className="w-11 h-11 shrink-0"
              aria-hidden="true"
            >
              <rect
                x="4"
                y="4"
                width="40"
                height="40"
                rx="6"
                fill="none"
                stroke="#e3b868"
                strokeWidth="2.2"
              />
              <path
                d="M12 34 V14 H28 M12 24 H24 M28 14 V34 H36"
                fill="none"
                stroke="#f5f1e8"
                strokeWidth="2.2"
                strokeLinecap="square"
              />
              <circle cx="32" cy="20" r="3" fill="#e3b868" />
            </svg>
            <div>
              <h1 className="font-display text-3xl sm:text-4xl font-semibold leading-none text-[#f5f1e8]">
                ویلا
              </h1>
              <p className="text-xs text-[#c7bfb1] mt-1.5">
                ویلای یک‌طبقه · ۸ فضای پلان · نورگیر مرکزی
              </p>
            </div>
          </div>

          <p className="text-sm text-[#ddd6c8] leading-relaxed mb-5">
            در تمام فضاهای این ویلای مدرن قدم بزنید، لوازم آشپزخانه را روشن کنید، صفحه گرامافون بچرخانید، تاس تخته نرد بیندازید و هر ۱۰ کلید طلایی پنهان را پیدا کنید.
          </p>

          <button
            type="button"
            data-start="true"
            onClick={onStart}
            className="w-full min-h-[48px] px-6 py-3 rounded-xl bg-[#e3b868] hover:bg-[#ecc57b] active:scale-[0.98] text-[#14171c] font-semibold text-base flex items-center justify-center gap-2 transition-all shadow-lg"
          >
            <Play className="w-4 h-4 fill-current" />
            <span>ورود به ویلا</span>
          </button>

          <p className="mt-4 text-[11px] text-[#a79f91] text-center">
            جوی‌استیک یا WASD برای حرکت · کشیدن صفحه برای نگاه · لمس اشیاء یا کلید E
          </p>
        </div>
      </div>
    );
  }

  // --- PAUSED MODAL ---
  if (phase === 'paused') {
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label="توقف گشت‌وگذار"
        className="fixed inset-0 z-30 bg-[#0e1116]/82 flex items-center justify-center p-4"
      >
        <div className="w-full max-w-sm bg-[#181c23] border border-[#2f3542] rounded-2xl p-6 text-[#f5f1e8] shadow-2xl space-y-5">
          <div>
            <h2 className="font-display text-2xl font-semibold">توقف گشت‌وگذار</h2>
            <p className="text-xs text-[#b5afa2] mt-1">
              {rank} · {toPersianDigits(percentage)}٪ کاوش‌شده
            </p>
          </div>

          <div className="grid grid-cols-3 gap-2 text-center bg-black/25 rounded-xl p-3">
            <div>
              <div className="font-mono-num text-lg font-semibold text-[#e3b868]">
                {toPersianDigits(hud.collectedKeys.length)}/{toPersianDigits(GOLDEN_KEYS.length)}
              </div>
              <div className="text-[11px] text-[#b5afa2]">کلیدها</div>
            </div>
            <div>
              <div className="font-mono-num text-lg font-semibold text-white">
                {toPersianDigits(hud.visitedRooms.length)}/{toPersianDigits(DISCOVERABLE_GROUND_ROOMS.length)}
              </div>
              <div className="text-[11px] text-[#b5afa2]">فضاها</div>
            </div>
            <div>
              <div className="font-mono-num text-lg font-semibold text-emerald-400">
                {toPersianDigits(hud.triggeredSecrets.length)}/{toPersianDigits(VILLA_SECRETS.length)}
              </div>
              <div className="text-[11px] text-[#b5afa2]">تجربه‌ها</div>
            </div>
          </div>

          <div className="space-y-2.5">
            <button
              type="button"
              onClick={onResume}
              className="w-full min-h-[46px] rounded-xl bg-[#e3b868] hover:bg-[#ecc57b] text-[#14171c] font-semibold text-sm transition-colors"
            >
              ادامه گشت‌وگذار
            </button>
            <button
              type="button"
              onClick={onRestart}
              className="w-full min-h-[44px] rounded-xl bg-white/10 hover:bg-white/15 text-[#f5f1e8] font-medium text-sm flex items-center justify-center gap-2 transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
              <span>شروع مجدد کلیدها</span>
            </button>
            <button
              type="button"
              onClick={onBackToTitle}
              className="w-full min-h-[44px] rounded-xl border border-white/15 hover:bg-white/5 text-[#cfc8ba] font-medium text-sm transition-colors"
            >
              بازگشت به صفحه اصلی
            </button>
          </div>
        </div>
      </div>
    );
  }

  // --- VICTORY / ALL KEYS COLLECTED MODAL ---
  if (phase === 'gameover') {
    const mins = toPersianDigits(Math.floor(hud.elapsedSeconds / 60));
    const secs = toPersianDigits(String(hud.elapsedSeconds % 60).padStart(2, '0'));
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label="جشن یافتن همه کلیدهای ویلا"
        className="fixed inset-0 z-30 bg-[#0e1116]/84 flex items-center justify-center p-4"
      >
        <div className="w-full max-w-md bg-[#181c23] border border-[#e3b868]/40 rounded-2xl p-6 text-[#f5f1e8] shadow-2xl space-y-5">
          <div>
            <h2 className="font-display text-3xl font-semibold text-[#e3b868]">
              معمار ارشد ویلا
            </h2>
            <p className="text-sm text-[#d6cec0] mt-1">
              هر ۱۰ کلید طلایی معماری را در سراسر ویلا پیدا کردید!
            </p>
          </div>

          <div className="grid grid-cols-3 gap-2 text-center bg-black/30 rounded-xl p-3">
            <div>
              <div className="font-mono-num text-xl font-semibold text-[#e3b868]">
                {toPersianDigits(hud.collectedKeys.length)}/{toPersianDigits(GOLDEN_KEYS.length)}
              </div>
              <div className="text-[11px] text-[#b5afa2]">کلیدهای یافت‌شده</div>
            </div>
            <div>
              <div className="font-mono-num text-xl font-semibold text-white">
                {toPersianDigits(hud.visitedRooms.length)}/{toPersianDigits(DISCOVERABLE_GROUND_ROOMS.length)}
              </div>
              <div className="text-[11px] text-[#b5afa2]">فضاها</div>
            </div>
            <div>
              <div className="font-mono-num text-xl font-semibold text-emerald-400">
                {mins}:{secs}
              </div>
              <div className="text-[11px] text-[#b5afa2]">زمان</div>
            </div>
          </div>

          <div className="space-y-2.5">
            <button
              type="button"
              onClick={onContinueRoam}
              className="w-full min-h-[46px] rounded-xl bg-[#e3b868] hover:bg-[#ecc57b] text-[#14171c] font-semibold text-sm transition-colors"
            >
              ادامه گشت‌وگذار آزاد
            </button>
            <button
              type="button"
              data-start="true"
              onClick={onRestart}
              className="w-full min-h-[44px] rounded-xl bg-white/10 hover:bg-white/15 text-[#f5f1e8] font-medium text-sm transition-colors"
            >
              بازی دوباره
            </button>
          </div>
        </div>
      </div>
    );
  }

  // --- ACTIVE PLAYING HUD ---
  return (
    <div className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between p-3 sm:p-4 pt-safe pb-safe">
      {/* Top Compact Bar */}
      <div className="flex items-start justify-between gap-2">
        {/* Room & Discovery Readout */}
        <div className="bg-[#14171c]/82 border border-white/12 rounded-xl px-3 py-2 pointer-events-auto max-w-[46vw] sm:max-w-xs">
          <div className="text-xs sm:text-sm font-semibold text-[#f5f1e8] truncate">
            {hud.currentRoomName}
          </div>
          <div className="text-[11px] text-[#c8c0b1] font-mono-num flex items-center gap-1.5 truncate">
            <span>
              {toPersianDigits(hud.collectedKeys.length)}/{toPersianDigits(GOLDEN_KEYS.length)} کلید
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {toPersianDigits(hud.visitedRooms.length)}/{toPersianDigits(DISCOVERABLE_GROUND_ROOMS.length)} فضا
            </span>
            <span aria-hidden="true" className="hidden sm:inline">
              ·
            </span>
            <span className="hidden sm:inline">
              {toPersianDigits(hud.currentRoomArea)} متر مربع
            </span>
          </div>
        </div>

        {/* Compact 44x44 Utility Icon Cluster */}
        <div className="flex items-center gap-1.5 pointer-events-auto">
          {/* Desktop Wide-Angle Lens Toggle */}
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleLensMode();
            }}
            aria-label={hud.lensMode === 'wide' ? 'تغییر به نمای استاندارد' : 'تغییر به لنز عریض'}
            title={hud.lensMode === 'wide' ? 'نمای استاندارد' : 'لنز عریض'}
            className={`hidden sm:flex min-w-[44px] min-h-[44px] rounded-xl border items-center justify-center transition-colors ${
              hud.lensMode === 'wide'
                ? 'bg-[#e3b868]/20 border-[#e3b868]/60 text-[#e3b868]'
                : 'bg-[#14171c]/84 border-white/15 hover:bg-[#232833] text-[#f5f1e8]'
            }`}
          >
            {hud.lensMode === 'wide' ? (
              <Minimize2 className="w-5 h-5" />
            ) : (
              <Maximize2 className="w-5 h-5" />
            )}
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleCameraMode();
            }}
            aria-label={
              hud.cameraMode === 'walk' ? 'تغییر به نمای ماکت سه‌بعدی' : 'بازگشت به نمای اول‌شخص'
            }
            title={hud.cameraMode === 'walk' ? 'نمای ماکت' : 'نمای قدم‌زدن'}
            className="min-w-[44px] min-h-[44px] rounded-xl bg-[#14171c]/84 border border-white/15 hover:bg-[#232833] text-[#f5f1e8] flex items-center justify-center transition-colors"
          >
            {hud.cameraMode === 'walk' ? (
              <Eye className="w-5 h-5 text-[#e3b868]" />
            ) : (
              <Footprints className="w-5 h-5 text-[#e3b868]" />
            )}
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenMap();
            }}
            aria-label="باز کردن نقشه معماری و جابه‌جایی"
            title="نقشه پلان"
            className="min-w-[44px] min-h-[44px] rounded-xl bg-[#14171c]/84 border border-white/15 hover:bg-[#232833] text-[#f5f1e8] flex items-center justify-center transition-colors"
          >
            <Map className="w-5 h-5" />
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenCustomize();
            }}
            aria-label="تنظیمات نور، لنز و متریال"
            title="فضا و متریال"
            className="min-w-[44px] min-h-[44px] rounded-xl bg-[#14171c]/84 border border-white/15 hover:bg-[#232833] text-[#f5f1e8] flex items-center justify-center transition-colors"
          >
            <SlidersHorizontal className="w-5 h-5" />
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleMute();
            }}
            aria-label={muted ? 'فعال کردن صدا' : 'قطع صدا'}
            title={muted ? 'صدا روشن' : 'صدا خاموش'}
            className="hidden sm:flex min-w-[44px] min-h-[44px] rounded-xl bg-[#14171c]/84 border border-white/15 hover:bg-[#232833] text-[#f5f1e8] items-center justify-center transition-colors"
          >
            {muted ? <VolumeX className="w-5 h-5 text-[#9ca3af]" /> : <Volume2 className="w-5 h-5" />}
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onPause();
            }}
            aria-label="توقف بازی"
            title="توقف [Esc]"
            className="min-w-[44px] min-h-[44px] rounded-xl bg-[#14171c]/84 border border-white/15 hover:bg-[#232833] text-[#f5f1e8] flex items-center justify-center transition-colors"
          >
            <Pause className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Subtle Center Reticle (Walk Mode Only) */}
      {hud.cameraMode === 'walk' && (
        <div
          aria-hidden="true"
          className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none"
        >
          <div
            className={`w-2 h-2 rounded-full border transition-transform ${
              hud.nearbyPrompt
                ? 'scale-150 bg-[#e3b868] border-white'
                : 'bg-white/40 border-black/40'
            }`}
          />
        </div>
      )}

      {/* Action Feedback Toast */}
      {hud.lastToast && (
        <div
          key={hud.toastNonce}
          className="fixed top-16 left-1/2 -translate-x-1/2 bg-[#14171c]/90 border border-[#e3b868]/45 text-[#f5f1e8] text-xs font-medium px-3.5 py-1.5 rounded-lg shadow-lg pointer-events-none max-w-[88vw] truncate"
        >
          {hud.lastToast}
        </div>
      )}

      {/* Contextual Interact CTA centered above bottom thumb row */}
      {hud.nearbyPrompt && (
        <div className="fixed bottom-[124px] left-1/2 -translate-x-1/2 z-20 pointer-events-auto max-w-[90vw]">
          <button
            type="button"
            onClick={onInteract}
            className="min-h-[46px] max-w-full px-4 py-2 rounded-xl bg-[#e3b868] hover:bg-[#ecc57b] active:scale-[0.97] text-[#14171c] font-semibold text-sm flex items-center gap-2 shadow-xl transition-all"
          >
            <Hand className="w-4 h-4 shrink-0" />
            <span className="truncate">
              {hud.nearbyPrompt.actionVerb} · {hud.nearbyPrompt.label}
            </span>
          </button>
        </div>
      )}

      {/* Bottom Thumb-Zone Controls (forced LTR layout for consistent left/right ergonomics) */}
      <div dir="ltr" className="flex items-end justify-between gap-3 w-full">
        {/* Left Thumbstick (Walk Mode) */}
        <div className="pointer-events-auto shrink-0">
          {hud.cameraMode === 'walk' ? (
            <VirtualJoystick onChange={onJoystickMove} />
          ) : (
            <div dir="rtl" className="bg-[#14171c]/82 border border-white/15 rounded-xl px-3 py-2 text-xs text-[#d6cec0]">
              کشیدن برای چرخش · دو انگشت برای زوم · لمس اشیاء
            </div>
          )}
        </div>

        {/* Right Action Cluster: Mobile Wide Lens + Mobile Mute + Jump */}
        <div className="flex items-center gap-2 pointer-events-auto shrink-0">
          <button
            type="button"
            onClick={onToggleLensMode}
            aria-label={hud.lensMode === 'wide' ? 'تغییر به نمای استاندارد' : 'تغییر به لنز عریض'}
            title={hud.lensMode === 'wide' ? 'نمای استاندارد' : 'لنز عریض'}
            className={`sm:hidden min-w-[44px] min-h-[44px] px-2.5 rounded-xl border flex items-center justify-center gap-1.5 text-xs font-medium whitespace-nowrap ${
              hud.lensMode === 'wide'
                ? 'bg-[#e3b868] border-[#f5d287] text-[#14171c]'
                : 'bg-[#14171c]/82 border-white/15 text-[#f5f1e8]'
            }`}
          >
            {hud.lensMode === 'wide' ? (
              <Minimize2 className="w-4 h-4 shrink-0" />
            ) : (
              <Maximize2 className="w-4 h-4 shrink-0" />
            )}
            <span dir="rtl">{hud.lensMode === 'wide' ? 'عریض' : 'لنز'}</span>
          </button>

          {hud.cameraMode === 'walk' && (
            <>
              <button
                type="button"
                onClick={onToggleMute}
                aria-label={muted ? 'فعال کردن صدا' : 'قطع صدا'}
                className="sm:hidden min-w-[44px] min-h-[44px] rounded-xl bg-[#14171c]/82 border border-white/15 text-[#f5f1e8] flex items-center justify-center"
              >
                {muted ? <VolumeX className="w-4 h-4 text-[#9ca3af]" /> : <Volume2 className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={onJump}
                aria-label="پرش"
                className="min-w-[54px] min-h-[54px] rounded-2xl bg-[#14171c]/84 border border-white/20 hover:bg-[#232833] active:scale-[0.96] text-[#f5f1e8] flex items-center justify-center shadow-lg"
              >
                <ArrowUp className="w-6 h-6" />
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
