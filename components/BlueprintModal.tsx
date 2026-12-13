'use client';

import { MapPin, X, Check, KeyRound } from 'lucide-react';
import { GOLDEN_KEYS, ROOMS, type RoomId } from '@/lib/villa/floorPlan';

interface BlueprintModalProps {
  open: boolean;
  currentRoomId: RoomId;
  visitedRooms: RoomId[];
  collectedKeys: string[];
  onSelectRoom: (roomId: RoomId) => void;
  onClose: () => void;
}

export default function BlueprintModal({
  open,
  currentRoomId,
  visitedRooms,
  collectedKeys,
  onSelectRoom,
  onClose,
}: BlueprintModalProps) {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Villa floor plan teleport map"
      className="fixed inset-0 z-40 bg-[#0d1015]/85 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl bg-[#181c23] border border-[#2f3542] rounded-2xl p-4 sm:p-6 text-[#f5f1e8] shadow-2xl max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 pb-3 border-b border-white/10">
          <div>
            <h2 className="font-display text-xl sm:text-2xl font-semibold tracking-tight">
              10×10m Architectural Floor Plan
            </h2>
            <p className="text-xs text-[#b5afa2] mt-0.5">
              Tap any zone to teleport directly inside · North ▲
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close floor plan map"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl bg-white/5 hover:bg-white/15 text-[#f5f1e8] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Interactive Architectural Blueprint Grid */}
        <div className="mt-4 relative w-full aspect-[10/11.4] max-w-[460px] mx-auto bg-[#101318] border border-[#3a4150] rounded-xl p-2 overflow-hidden">
          <div className="relative w-full h-full">
            {ROOMS.map((room) => {
              const isCurrent = room.id === currentRoomId;
              const isVisited = visitedRooms.includes(room.id);
              const roomKey = GOLDEN_KEYS.find((k) => k.roomId === room.id);
              const keyCollected = roomKey ? collectedKeys.includes(roomKey.id) : true;
              const isMezz = room.id === 'mezzanine';

              // Position Mezzanine as an inset dashed badge inside the upper-right of Zone 2 without overlapping Zone 2's bottom label
              const style: React.CSSProperties = isMezz
                ? { left: '5%', top: '36%', width: '19%', height: '16%', zIndex: 15 }
                : room.id === 'garden'
                  ? { left: '0%', top: '87%', width: '100%', height: '13%' }
                  : {
                      left: `${room.mapRect.x}%`,
                      top: `${room.mapRect.y * 0.86}%`,
                      width: `${room.mapRect.w}%`,
                      height: `${room.mapRect.h * 0.86}%`,
                    };

              return (
                <button
                  key={room.id}
                  type="button"
                  onClick={() => {
                    onSelectRoom(room.id);
                    onClose();
                  }}
                  style={style}
                  className={`absolute p-1.5 flex flex-col items-start justify-between text-left transition-colors border ${
                    isMezz ? 'border-dashed rounded-lg' : ''
                  } ${
                    isCurrent
                      ? 'bg-[#d99b38]/30 border-[#f5c451] text-white z-20'
                      : isVisited
                        ? 'bg-[#252c37]/90 border-white/15 hover:bg-[#313a48] text-[#ebe5d8]'
                        : 'bg-[#181d25]/90 border-white/10 hover:bg-[#252b36] text-[#9e978a]'
                  }`}
                >
                  <div className="flex items-center justify-between w-full gap-1">
                    <span className="font-mono-num text-[11px] font-semibold text-[#f5c451]">
                      {room.code}
                    </span>
                    <span className="flex items-center gap-0.5">
                      {!keyCollected && (
                        <KeyRound className="w-3 h-3 text-[#f5c451]" aria-label="Uncollected key" />
                      )}
                      {isCurrent && (
                        <MapPin className="w-3.5 h-3.5 text-[#f5c451]" aria-label="Current location" />
                      )}
                      {!isCurrent && isVisited && (
                        <Check className="w-3 h-3 text-emerald-400" aria-label="Visited" />
                      )}
                    </span>
                  </div>
                  <div className="w-full overflow-hidden">
                    <div className="text-[10px] sm:text-[11px] font-medium leading-tight truncate">
                      {room.name}
                    </div>
                    <div className="text-[9px] font-mono-num opacity-70 truncate">
                      {room.areaSqm} m²
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Quick Horizontal Room List for 1-Tap Mobile Selection */}
        <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 gap-2">
          {ROOMS.map((room) => {
            const active = room.id === currentRoomId;
            return (
              <button
                key={`list-${room.id}`}
                type="button"
                onClick={() => {
                  onSelectRoom(room.id);
                  onClose();
                }}
                className={`min-h-[44px] px-3 py-2 rounded-xl border text-left flex items-center justify-between gap-2 transition-colors ${
                  active
                    ? 'bg-[#d99b38]/25 border-[#f5c451] text-white'
                    : 'bg-white/5 border-white/10 hover:bg-white/10 text-[#dfd8ca]'
                }`}
              >
                <span className="text-xs font-medium truncate">
                  {room.code} · {room.name}
                </span>
                <span className="text-[10px] font-mono-num text-[#b5afa2] shrink-0">
                  {room.areaSqm}m²
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
