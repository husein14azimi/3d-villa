'use client';

import { useRef, useState } from 'react';

interface VirtualJoystickProps {
  onChange: (x: number, y: number) => void;
}

export default function VirtualJoystick({ onChange }: VirtualJoystickProps) {
  const baseRef = useRef<HTMLDivElement | null>(null);
  const pointerIdRef = useRef<number | null>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const maxRadius = 36;

  const updateStick = (clientX: number, clientY: number) => {
    const el = baseRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxRadius) {
      dx = (dx / dist) * maxRadius;
      dy = (dy / dist) * maxRadius;
    }
    setKnob({ x: dx, y: dy });
    // Invert Y so dragging up = positive forward movement
    onChange(dx / maxRadius, -dy / maxRadius);
  };

  const resetStick = () => {
    pointerIdRef.current = null;
    setKnob({ x: 0, y: 0 });
    onChange(0, 0);
  };

  return (
    <div
      ref={baseRef}
      dir="ltr"
      role="application"
      aria-label="جوی‌استیک حرکت"
      onPointerDown={(e) => {
        e.stopPropagation();
        e.currentTarget.setPointerCapture(e.pointerId);
        pointerIdRef.current = e.pointerId;
        updateStick(e.clientX, e.clientY);
      }}
      onPointerMove={(e) => {
        if (pointerIdRef.current !== e.pointerId) return;
        e.stopPropagation();
        updateStick(e.clientX, e.clientY);
      }}
      onPointerUp={(e) => {
        if (pointerIdRef.current !== e.pointerId) return;
        e.stopPropagation();
        resetStick();
      }}
      onPointerCancel={() => resetStick()}
      className="relative w-[108px] h-[108px] rounded-full border border-white/20 bg-[#14171c]/70 flex items-center justify-center touch-none select-none shadow-lg"
    >
      {/* Crosshair direction ticks */}
      <span className="absolute top-2.5 text-[10px] font-mono-num text-white/40 pointer-events-none">
        ▲
      </span>
      <span className="absolute bottom-2.5 text-[10px] font-mono-num text-white/40 pointer-events-none">
        ▼
      </span>
      <span className="absolute left-2.5 text-[10px] font-mono-num text-white/40 pointer-events-none">
        ◀
      </span>
      <span className="absolute right-2.5 text-[10px] font-mono-num text-white/40 pointer-events-none">
        ▶
      </span>

      <div
        style={{ transform: `translate(${knob.x}px, ${knob.y}px)` }}
        className="w-11 h-11 rounded-full bg-[#e3b868] border-2 border-[#fff8eb] shadow-md pointer-events-none transition-transform duration-75"
      />
    </div>
  );
}
