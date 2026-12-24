import React from 'react';
import { MailLetter } from '../types';
import { COURIER_CARRIERS } from '../data/defaultMailData';
import { 
  Clock, CheckCircle2, AlertTriangle, Wind, CloudRain, 
  ShieldAlert, FastForward, Trash2, Coins, Package, 
  MapPin, Compass, Sparkles, Send, ShieldCheck
} from 'lucide-react';

interface CarrierTrackingProgressBarProps {
  letter: MailLetter;
  isDmMode?: boolean;
  onAdvanceHours?: (letterId: string, hours: number, e: React.MouseEvent) => void;
  onInstantDeliver?: (letterId: string, e: React.MouseEvent) => void;
  onApplyHazard?: (letterId: string, hazardType: 'weather' | 'bandit' | 'early', e: React.MouseEvent) => void;
  onDelete?: (letterId: string, e: React.MouseEvent) => void;
  onOpenLetter?: (letter: MailLetter, e: React.MouseEvent) => void;
  onClaimGold?: (letter: MailLetter, e: React.MouseEvent) => void;
  onClaimItem?: (letter: MailLetter, e: React.MouseEvent) => void;
}

export const CarrierTrackingProgressBar: React.FC<CarrierTrackingProgressBarProps> = ({
  letter,
  isDmMode = false,
  onAdvanceHours,
  onInstantDeliver,
  onApplyHazard,
  onDelete,
  onOpenLetter,
  onClaimGold,
  onClaimItem,
}) => {
  const isDelivered = letter.status === 'delivered' || letter.status === 'read';
  const isRead = letter.status === 'read';
  
  // Calculate percentage
  const totalHours = Math.max(1, letter.estimatedDeliveryHours || 24);
  const remainingHours = Math.max(0, letter.remainingHours ?? 0);
  const progressPercent = isDelivered 
    ? 100 
    : Math.min(95, Math.max(8, Math.round(((totalHours - remainingHours) / totalHours) * 100)));

  // Carrier icon & details
  const carrierProfile = COURIER_CARRIERS.find(c => c.type === letter.courierType) || {
    type: letter.courierType,
    name: letter.courierType,
    icon: letter.isExpress ? '🐎' : '🚶',
    speedMultiplier: 1,
    baseHours: 24,
    costGp: 2,
    description: 'Messenger traveling standard frontier roads.',
    hazardResistance: 'Standard overland navigation.',
  };

  const getStatusBadge = () => {
    if (isRead) {
      return (
        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-800/80 border border-slate-600/60 text-slate-300 flex items-center gap-1 font-bold">
          <CheckCircle2 className="w-3 h-3 text-slate-400" />
          <span>Archived & Read</span>
        </span>
      );
    }
    if (isDelivered) {
      return (
        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-950/70 border border-emerald-500/70 text-emerald-300 flex items-center gap-1 font-bold animate-pulse">
          <CheckCircle2 className="w-3 h-3 text-emerald-400" />
          <span>Arrived at Camp / Estate</span>
        </span>
      );
    }
    if (letter.status === 'delayed_weather') {
      return (
        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-cyan-950/70 border border-cyan-500/70 text-cyan-300 flex items-center gap-1 font-bold">
          <CloudRain className="w-3 h-3 text-cyan-400" />
          <span>Blizzard Delay (+12h)</span>
        </span>
      );
    }
    if (letter.status === 'delayed_road') {
      return (
        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-950/70 border border-amber-500/70 text-amber-300 flex items-center gap-1 font-bold">
          <ShieldAlert className="w-3 h-3 text-amber-400" />
          <span>Highway Detour (+8h)</span>
        </span>
      );
    }
    if (letter.status === 'arrived_early') {
      return (
        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-purple-950/70 border border-purple-500/70 text-purple-300 flex items-center gap-1 font-bold">
          <Wind className="w-3 h-3 text-purple-400" />
          <span>Tailwind Gallop (-50% time)</span>
        </span>
      );
    }
    return (
      <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-950/60 border border-amber-500/60 text-amber-300 flex items-center gap-1 font-bold">
        <Clock className="w-3 h-3 text-amber-400 animate-spin" style={{ animationDuration: '6s' }} />
        <span>In Transit ({remainingHours}h remaining)</span>
      </span>
    );
  };

  return (
    <div className={`p-3.5 rounded-xl border transition-all text-xs font-sans ${
      isDelivered 
        ? 'bg-[var(--bg-elev-2)] border-[var(--line-gold)]/50 shadow-md' 
        : 'bg-gradient-to-b from-[var(--bg-elev-2)] to-[var(--bg)] border-amber-500/40 shadow-lg'
    }`}>
      {/* Header Info */}
      <div className="flex flex-wrap items-start justify-between gap-2 pb-2 border-b border-[var(--line)]">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-base" title={carrierProfile.name}>{carrierProfile.icon}</span>
            <span className="font-display font-bold text-sm text-[var(--gold-bright)]">
              {letter.subject}
            </span>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-black/40 border border-[var(--line)] text-[var(--parchment-dim)]">
              {letter.sealType}
            </span>
            {letter.isExpress && (
              <span className="text-[9px] font-mono px-2 py-0.5 rounded bg-purple-950/60 border border-purple-500/50 text-purple-300 font-bold flex items-center gap-1">
                <Wind className="w-2.5 h-2.5 text-purple-400" /> Express Dispatch
              </span>
            )}
          </div>
          <div className="flex items-center gap-2 text-[11px] font-mono text-[var(--parchment-dim)] flex-wrap">
            <span>From: <strong className="text-[var(--parchment)]">{letter.senderName}</strong></span>
            <span>&bull;</span>
            <span>To: <strong className="text-[var(--gold-bright)]">{letter.recipientName}</strong></span>
            <span>&bull;</span>
            <span>Carrier: <strong className="text-amber-300">{letter.courierType}</strong></span>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {getStatusBadge()}
          {onDelete && (
            <button
              type="button"
              onClick={(e) => onDelete(letter.id, e)}
              className="text-[var(--parchment-dim)] hover:text-red-400 p-1 transition-colors"
              title="Delete dispatch record"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* ROAD TRACK & CARRIER PROGRESS */}
      <div className="py-3 space-y-2">
        <div className="flex items-center justify-between text-[11px] font-mono">
          <span className="flex items-center gap-1.5 text-[var(--parchment-dim)]">
            <MapPin className="w-3.5 h-3.5 text-amber-400" />
            <span>Origin: {letter.senderRole === 'DM / Crown' ? 'Crown Post Office' : 'Camp Courier Relay'}</span>
          </span>
          <span className="font-bold text-[var(--gold-bright)]">
            {isDelivered ? 'Journey Complete (100%)' : `${progressPercent}% En Route · ETA: ${remainingHours}h`}
          </span>
          <span className="flex items-center gap-1.5 text-[var(--parchment-dim)]">
            <Compass className="w-3.5 h-3.5 text-emerald-400" />
            <span>
              Destination: {letter.hasEstate ? 'Estate Courtyard' : 'Frontier Road Camp'}
            </span>
          </span>
        </div>

        {/* Animated Road Track */}
        <div className="relative w-full h-5 rounded-full bg-slate-950/90 border border-[var(--line)] p-0.5 overflow-hidden flex items-center">
          {/* Track Road Pattern */}
          <div 
            className="absolute inset-0 opacity-15 pointer-events-none"
            style={{
              backgroundImage: 'repeating-linear-gradient(90deg, #ffd700 0, #ffd700 8px, transparent 8px, transparent 16px)'
            }}
          />

          {/* Filled Progress Bar */}
          <div
            className={`h-full rounded-full transition-all duration-700 relative ${
              isDelivered
                ? 'bg-gradient-to-r from-emerald-600 via-teal-500 to-emerald-400 shadow-emerald-500/20'
                : 'bg-gradient-to-r from-amber-600 via-yellow-500 to-emerald-400 shadow-amber-500/20'
            }`}
            style={{ width: `${progressPercent}%` }}
          >
            {/* Shimmer light effect */}
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent animate-pulse" />
          </div>

          {/* Traveling Carrier Icon Marker */}
          <div
            className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 transition-all duration-700 pointer-events-none flex items-center justify-center text-sm drop-shadow-md"
            style={{ left: `${Math.min(96, Math.max(4, progressPercent))}%` }}
          >
            <div className="relative">
              <span className={`inline-block ${!isDelivered ? 'animate-bounce' : ''}`}>
                {carrierProfile.icon}
              </span>
              {!isDelivered && (
                <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-amber-400 animate-ping" />
              )}
            </div>
          </div>
        </div>

        {/* Milestones & Estate Delay Warning */}
        <div className="flex justify-between items-center text-[10px] font-mono text-[var(--parchment-dim)] px-1">
          <span>0h Dispatched</span>
          <span>
            {letter.delayReason ? (
              <span className="text-amber-300 font-semibold flex items-center gap-1">
                <AlertTriangle className="w-3 h-3 text-amber-400 inline" />
                <span>{letter.delayReason}</span>
              </span>
            ) : letter.hasEstate ? (
              <span className="text-emerald-400">🏰 Registered Estate: Direct courier express route</span>
            ) : (
              <span className="text-amber-400/90">⚠️ Nomad Recipient: Courier scouting roadside taverns (2x time)</span>
            )}
          </span>
          <span>Total: {totalHours}h Base</span>
        </div>
      </div>

      {/* CARGO & ENCLOSED ATTACHMENTS */}
      {((letter.attachedGold && letter.attachedGold > 0) || letter.attachedItemName) && (
        <div className="mt-1 pt-2 border-t border-[var(--line)]/50 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-mono uppercase text-[var(--parchment-dim)]">Enclosed Cargo:</span>
            {letter.attachedGold && letter.attachedGold > 0 && (
              <div className={`px-2 py-0.5 rounded text-[11px] font-mono font-bold flex items-center gap-1 border ${
                letter.attachedGoldClaimed 
                  ? 'bg-slate-800 text-slate-400 border-slate-700 line-through' 
                  : 'bg-amber-950/40 border-amber-500/50 text-amber-300'
              }`}>
                <Coins className="w-3 h-3 text-amber-400" />
                <span>{letter.attachedGold} Gold Gears</span>
                {letter.attachedGoldClaimed && <span className="text-[9px]">(Claimed)</span>}
              </div>
            )}

            {letter.attachedItemName && (
              <div className={`px-2 py-0.5 rounded text-[11px] font-mono font-bold flex items-center gap-1 border ${
                letter.attachedItemClaimed 
                  ? 'bg-slate-800 text-slate-400 border-slate-700 line-through' 
                  : 'bg-purple-950/40 border-purple-500/50 text-purple-300'
              }`}>
                <Package className="w-3 h-3 text-purple-400" />
                <span>{letter.attachedItemName}</span>
                {letter.attachedItemClaimed && <span className="text-[9px]">(Claimed)</span>}
              </div>
            )}
          </div>

          {/* Quick claim buttons for delivered letters */}
          {isDelivered && !isDmMode && (
            <div className="flex items-center gap-1.5">
              {letter.attachedGold && !letter.attachedGoldClaimed && onClaimGold && (
                <button
                  type="button"
                  onClick={(e) => onClaimGold(letter, e)}
                  className="btn small solid text-[10px] py-1 px-2.5 bg-amber-600 hover:bg-amber-500 text-black font-bold flex items-center gap-1"
                >
                  <Coins className="w-3 h-3" />
                  <span>Claim {letter.attachedGold} GP</span>
                </button>
              )}
              {letter.attachedItemName && !letter.attachedItemClaimed && onClaimItem && (
                <button
                  type="button"
                  onClick={(e) => onClaimItem(letter, e)}
                  className="btn small solid text-[10px] py-1 px-2.5 bg-purple-700 hover:bg-purple-600 text-white font-bold flex items-center gap-1"
                >
                  <Package className="w-3 h-3" />
                  <span>Claim Parcel</span>
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* CONTROLS FOOTER */}
      <div className="mt-2.5 pt-2 border-t border-[var(--line)]/60 flex flex-wrap items-center justify-between gap-2">
        {/* Left Side: Letter Action or Sent Timestamp */}
        <div className="text-[11px] font-mono text-[var(--parchment-dim)] flex items-center gap-2">
          <span>Sent: {letter.sentAt}</span>
          {letter.deliveredDate && (
            <>
              <span>&bull;</span>
              <span className="text-emerald-300 font-semibold">{letter.deliveredDate}</span>
            </>
          )}
        </div>

        {/* Right Side: DM Transit Controls OR Player Open Button */}
        {isDmMode ? (
          <div className="flex items-center gap-1.5 flex-wrap">
            {!isDelivered && (
              <>
                {onAdvanceHours && (
                  <>
                    <button
                      type="button"
                      onClick={(e) => onAdvanceHours(letter.id, 6, e)}
                      className="btn small text-[10px] py-1 px-2 border-[var(--line)] hover:bg-[var(--bg-elev-2)] flex items-center gap-1"
                      title="Advance courier 6 hours"
                    >
                      <FastForward className="w-3 h-3" />
                      <span>+6h</span>
                    </button>
                    <button
                      type="button"
                      onClick={(e) => onAdvanceHours(letter.id, 12, e)}
                      className="btn small text-[10px] py-1 px-2 border-[var(--line)] hover:bg-[var(--bg-elev-2)] flex items-center gap-1"
                      title="Advance courier 12 hours"
                    >
                      <FastForward className="w-3 h-3" />
                      <span>+12h</span>
                    </button>
                  </>
                )}

                {onInstantDeliver && (
                  <button
                    type="button"
                    onClick={(e) => onInstantDeliver(letter.id, e)}
                    className="btn small solid text-[10px] py-1 px-2.5 bg-emerald-700 hover:bg-emerald-600 text-white font-bold flex items-center gap-1"
                    title="Instant arrival"
                  >
                    <CheckCircle2 className="w-3 h-3" />
                    <span>Deliver Now</span>
                  </button>
                )}

                {onApplyHazard && (
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={(e) => onApplyHazard(letter.id, 'weather', e)}
                      className="btn small text-[10px] py-1 px-1.5 border-cyan-500/40 text-cyan-300 hover:bg-cyan-950/40"
                      title="Trigger mountain blizzard (+12h delay)"
                    >
                      🌨️ Storm
                    </button>
                    <button
                      type="button"
                      onClick={(e) => onApplyHazard(letter.id, 'bandit', e)}
                      className="btn small text-[10px] py-1 px-1.5 border-amber-500/40 text-amber-300 hover:bg-amber-950/40"
                      title="Trigger road blockade detour (+8h delay)"
                    >
                      ⚔️ Detour
                    </button>
                    <button
                      type="button"
                      onClick={(e) => onApplyHazard(letter.id, 'early', e)}
                      className="btn small text-[10px] py-1 px-1.5 border-purple-500/40 text-purple-300 hover:bg-purple-950/40"
                      title="Trigger swift tailwind bonus (-50% time)"
                    >
                      ⚡ Swift
                    </button>
                  </div>
                )}
              </>
            )}

            {onOpenLetter && (
              <button
                type="button"
                onClick={(e) => onOpenLetter(letter, e)}
                className="btn small text-[10px] py-1 px-2.5 border-[var(--line-gold)] text-[var(--gold-bright)]"
              >
                Inspect Parchment
              </button>
            )}
          </div>
        ) : (
          <div className="flex items-center gap-2">
            {isDelivered && onOpenLetter && (
              <button
                type="button"
                onClick={(e) => onOpenLetter(letter, e)}
                className="btn small solid text-xs py-1.5 px-3 flex items-center gap-1.5 border-[var(--line-gold)] text-[var(--gold-bright)] font-bold shadow-md"
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                <span>{isRead ? 'Read Letter' : 'Break Seal & Read Parchment'}</span>
              </button>
            )}
            {!isDelivered && (
              <span className="text-[10px] font-mono text-amber-400 flex items-center gap-1">
                <Clock className="w-3 h-3 animate-spin" style={{ animationDuration: '6s' }} />
                <span>Courier is on the road (~{remainingHours}h away)</span>
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
