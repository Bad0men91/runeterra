import React, { useEffect, useState } from 'react';
import { MailLetter } from '../types';
import { getCarrierById } from '../data/courierCarriersData';
import { 
  Clock, Wind, AlertCircle, CheckCircle2, FastForward, 
  Sparkles, ShieldCheck, MapPin, Coins, Package, Eye
} from 'lucide-react';

interface CarrierTransitTrackerProps {
  letter: MailLetter;
  onInstantDeliver?: (letterId: string) => void;
  onInspectLetter?: (letter: MailLetter) => void;
  compact?: boolean;
  showActions?: boolean;
}

export const CarrierTransitTracker: React.FC<CarrierTransitTrackerProps> = ({
  letter,
  onInstantDeliver,
  onInspectLetter,
  compact = false,
  showActions = true,
}) => {
  const [, setTick] = useState(0);

  // Re-render every second to smoothly animate real-time progress
  useEffect(() => {
    if (letter.status === 'delivered' || letter.status === 'read') return;
    const interval = setInterval(() => {
      setTick((t) => t + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [letter.status]);

  const carrier = getCarrierById(letter.carrierId);
  const now = Date.now();
  const dispatchedAt = letter.dispatchedAtTimestamp || now - 10000;
  const durationSec = letter.transitDurationSeconds || (carrier.defaultSeconds * (letter.isExpress ? 0.5 : 1));
  const elapsedSec = Math.max(0, (now - dispatchedAt) / 1000);
  
  // Progress computation
  const isDelivered = letter.status === 'delivered' || letter.status === 'read' || elapsedSec >= durationSec;
  const progressPercent = isDelivered
    ? 100
    : Math.min(99, Math.max(5, Math.round((elapsedSec / durationSec) * 100)));

  const remainingSeconds = Math.max(0, Math.ceil(durationSec - elapsedSec));

  const formatRemainingTime = (secs: number) => {
    if (secs <= 0) return 'Arriving now!';
    if (secs < 60) return `${secs}s remaining`;
    const mins = Math.floor(secs / 60);
    const remSecs = secs % 60;
    return `${mins}m ${remSecs}s remaining`;
  };

  if (compact) {
    return (
      <div className="bg-[var(--bg-elev-2)] border border-[var(--line)] rounded-lg p-2.5 space-y-1.5 font-mono text-xs shadow-inner">
        <div className="flex items-center justify-between gap-2">
          <span className="flex items-center gap-1.5 font-bold text-[var(--gold-bright)] truncate">
            <span className="text-base">{carrier.icon}</span>
            <span className="truncate">{carrier.name}</span>
          </span>
          <span className="text-[10px] px-1.5 py-0.5 rounded bg-black/40 border border-[var(--line)] text-cyan-300 shrink-0">
            {isDelivered ? '✅ Delivered' : formatRemainingTime(remainingSeconds)}
          </span>
        </div>

        {/* Progress track */}
        <div className="w-full h-1.5 bg-slate-950 rounded-full overflow-hidden border border-[var(--line)]/60">
          <div
            className={`h-full transition-all duration-700 ${
              isDelivered
                ? 'bg-emerald-400'
                : 'bg-gradient-to-r from-amber-500 via-sky-400 to-emerald-400'
            }`}
            style={{ width: `${progressPercent}%` }}
          />
        </div>

        <div className="flex justify-between items-center text-[10px] text-[var(--parchment-dim)] pt-0.5">
          <span>Depot</span>
          <span className="font-bold text-white">{progressPercent}% on Route</span>
          <span>{letter.recipientName}</span>
        </div>
      </div>
    );
  }

  return (
    <div className={`rounded-xl border p-3.5 space-y-3 font-mono text-xs transition-all ${
      isDelivered 
        ? 'bg-emerald-950/20 border-emerald-500/40 shadow-emerald-950/30' 
        : 'bg-[var(--bg-elev-2)] border-amber-500/30 shadow-lg'
    }`}>
      {/* Carrier Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--line)]/50 pb-2">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-black/40 border border-[var(--line)] flex items-center justify-center text-lg shadow-sm">
            {carrier.icon}
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="font-display font-bold text-white text-sm">
                {carrier.name}
              </span>
              <span className="text-[10px] px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40 font-bold">
                {carrier.title}
              </span>
              {letter.isExpress && (
                <span className="text-[9px] px-1.5 py-0.2 rounded bg-purple-950 text-purple-300 border border-purple-500/50 flex items-center gap-0.5">
                  <Wind className="w-2.5 h-2.5" /> Express 2x
                </span>
              )}
            </div>
            <p className="text-[10px] text-[var(--parchment-dim)]">
              En Route to <strong className="text-white">{letter.recipientName}</strong> &bull; From <span className="text-[var(--parchment)]">{letter.senderName}</span>
            </p>
          </div>
        </div>

        {/* Status indicator */}
        <div className="flex items-center gap-2">
          {isDelivered ? (
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-950/80 border border-emerald-500/60 text-emerald-300 flex items-center gap-1">
              <CheckCircle2 className="w-3 h-3 text-emerald-400" />
              <span>Delivered</span>
            </span>
          ) : (
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-950/80 border border-amber-500/60 text-amber-300 flex items-center gap-1 animate-pulse">
              <Clock className="w-3 h-3 text-amber-400" />
              <span>{formatRemainingTime(remainingSeconds)}</span>
            </span>
          )}

          {showActions && onInstantDeliver && !isDelivered && (
            <button
              type="button"
              onClick={() => onInstantDeliver(letter.id)}
              className="btn small text-[10px] py-1 px-2 border-emerald-500/60 bg-emerald-950/40 text-emerald-200 hover:bg-emerald-900 flex items-center gap-1"
              title="Instantly arrive at destination"
            >
              <FastForward className="w-3 h-3 text-emerald-400" />
              <span>Deliver Now</span>
            </button>
          )}

          {onInspectLetter && (
            <button
              type="button"
              onClick={() => onInspectLetter(letter)}
              className="btn small text-[10px] py-1 px-2 border-[var(--line)] hover:bg-[var(--bg-elev-1)] flex items-center gap-1 text-[var(--parchment-dim)] hover:text-white"
            >
              <Eye className="w-3 h-3 text-cyan-400" />
              <span>View</span>
            </button>
          )}
        </div>
      </div>

      {/* Visual Road / Route Map Strip */}
      <div className="space-y-1.5 bg-black/40 p-3 rounded-lg border border-[var(--line)]/50 relative overflow-hidden">
        {/* Progress percent & estimated lore time */}
        <div className="flex justify-between items-center text-[11px] text-[var(--parchment-dim)]">
          <span className="flex items-center gap-1 text-cyan-300 font-bold">
            <Wind className="w-3 h-3 text-cyan-400" />
            <span>Overland Route Transit: {progressPercent}%</span>
          </span>
          <span className="text-[10px] text-[var(--parchment-dim)]">
            Lore time: ~{letter.estimatedDeliveryHours}h in-game ({letter.hasEstate ? '🏰 Estate Address' : '🏕️ Camp Search 2x'})
          </span>
        </div>

        {/* Animated Highway Progress Bar */}
        <div className="relative w-full h-3 bg-slate-900 rounded-full overflow-hidden border border-slate-700/80 shadow-inner">
          {/* Track dashes */}
          <div className="absolute inset-0 flex justify-between px-2 items-center opacity-30 pointer-events-none">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="w-0.5 h-1.5 bg-white rounded" />
            ))}
          </div>

          {/* Fill Bar */}
          <div
            className={`h-full transition-all duration-700 relative ${
              isDelivered
                ? 'bg-gradient-to-r from-emerald-600 to-emerald-400'
                : 'bg-gradient-to-r from-amber-600 via-sky-500 to-emerald-400'
            }`}
            style={{ width: `${progressPercent}%` }}
          >
            {/* Shimmer light */}
            <div className="absolute inset-0 bg-white/20 animate-pulse" />
          </div>
        </div>

        {/* Waypoints Strip */}
        <div className="flex justify-between items-center text-[10px] text-[var(--parchment-dim)] pt-1">
          <span className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-slate-400" />
            <span>Crown Post Depot</span>
          </span>
          
          <div className="flex items-center gap-1 text-white font-bold bg-slate-800/80 px-2 py-0.5 rounded border border-slate-700 text-[10px]">
            <span>{carrier.icon}</span>
            <span>{isDelivered ? 'Arrived at Destination' : `In Flight / Transit`}</span>
          </div>

          <span className="flex items-center gap-1 text-right">
            <span>{letter.hasEstate ? 'Estate Courtyard' : 'Frontier Camp'}</span>
            <span className={`w-2 h-2 rounded-full ${isDelivered ? 'bg-emerald-400 animate-ping' : 'bg-slate-500'}`} />
          </span>
        </div>
      </div>

      {/* Cargo and Road Delay Notice */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-[10px]">
        {/* Cargo Tag */}
        <div className="flex items-center gap-2">
          {letter.attachedGold && (
            <span className="px-2 py-0.5 rounded bg-amber-950/50 border border-amber-500/40 text-amber-200 flex items-center gap-1 font-bold">
              <Coins className="w-3 h-3 text-amber-400" />
              <span>+{letter.attachedGold} Gold Attached</span>
              {letter.attachedGoldClaimed && <span className="text-[9px] text-emerald-400">(Claimed)</span>}
            </span>
          )}
          {letter.attachedItemName && (
            <span className="px-2 py-0.5 rounded bg-purple-950/50 border border-purple-500/40 text-purple-200 flex items-center gap-1 font-bold">
              <Package className="w-3 h-3 text-purple-400" />
              <span>Parcel: {letter.attachedItemName}</span>
              {letter.attachedItemClaimed && <span className="text-[9px] text-emerald-400">(Claimed)</span>}
            </span>
          )}
        </div>

        {letter.delayReason && (
          <div className="flex items-center gap-1 text-amber-300 bg-amber-950/30 px-2 py-0.5 rounded border border-amber-500/30">
            <AlertCircle className="w-3 h-3 text-amber-400 shrink-0" />
            <span>{letter.delayReason}</span>
          </div>
        )}
      </div>
    </div>
  );
};
