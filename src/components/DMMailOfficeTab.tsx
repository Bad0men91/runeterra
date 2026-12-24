import React, { useState } from 'react';
import { useCampaign } from '../context/CampaignContext';
import { MailLetter } from '../types';
import { cleanRealMailOnly, COURIER_CARRIERS } from '../data/defaultMailData';
import { CarrierTrackingProgressBar } from './CarrierTrackingProgressBar';
import { 
  Send, Clock, FastForward, CheckCircle2, Crown, 
  Sparkles, Plus, AlertCircle, X, Mail, ShieldAlert,
  Coins, Package, Eye, Feather
} from 'lucide-react';

export const DMMailOfficeTab: React.FC = () => {
  const { campaign, saveCampaign, characters, saveCharacters, showToast, triggerBurst } = useCampaign();

  // ONLY real mail, zero automated mock mail
  const allLetters: MailLetter[] = cleanRealMailOnly(campaign.mailLetters);

  // Dispatch Form State
  const [recipientId, setRecipientId] = useState<string>(characters[0]?.id || 'all');
  const [senderName, setSenderName] = useState<string>('Piltover Council Envoy');
  const [senderRole, setSenderRole] = useState<MailLetter['senderRole']>('DM / Crown');
  const [sealType, setSealType] = useState<MailLetter['sealType']>('Crown Seal');
  const [subject, setSubject] = useState<string>('');
  const [body, setBody] = useState<string>('');
  const [attachedGold, setAttachedGold] = useState<number>(100);
  const [attachedItemName, setAttachedItemName] = useState<string>("Amber's Last Breath");
  const [isExpress, setIsExpress] = useState<boolean>(true);
  const [instantDelivery, setInstantDelivery] = useState<boolean>(true);
  const [customCourierType, setCustomCourierType] = useState<MailLetter['courierType']>('Royal Outrider');

  // Filter & Inspect State
  const [filterMode, setFilterMode] = useState<'all' | 'in_transit' | 'delivered'>('all');
  const [inspectingLetter, setInspectingLetter] = useState<MailLetter | null>(null);
  const [lastDispatchedLetterId, setLastDispatchedLetterId] = useState<string | null>(null);

  // Find target character to evaluate estate status
  const targetChar = characters.find((c) => c.id === recipientId);
  const targetHasEstate = recipientId === 'all'
    ? characters.some((c) => (c.estates || []).length > 0)
    : (targetChar ? (targetChar.estates || []).length > 0 : false);

  // Selected carrier profile
  const selectedProfile = COURIER_CARRIERS.find(c => c.type === customCourierType) || COURIER_CARRIERS[1];

  // Base travel time calculation
  let computedHours = selectedProfile.baseHours;
  if (isExpress) {
    computedHours = Math.max(3, Math.round(computedHours * 0.5));
  }
  if (!targetHasEstate) {
    computedHours *= 2; // Twice as long without estate
  }

  // DISPATCH MAIL
  const handleDispatchMail = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim() || !body.trim()) {
      showToast('Please provide a subject and parchment message');
      return;
    }

    const recipientName = recipientId === 'all'
      ? 'The Whole Party'
      : (targetChar?.name || 'Adventurer');

    const newLetterId = `mail-dm-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`;

    const newLetter: MailLetter = {
      id: newLetterId,
      senderName,
      senderRole,
      recipientCharacterId: recipientId,
      recipientName,
      subject: subject.trim(),
      body: body.trim(),
      sealType,
      attachedGold: attachedGold > 0 ? attachedGold : undefined,
      attachedItemName: attachedItemName.trim() ? attachedItemName.trim() : undefined,
      attachedGoldClaimed: false,
      attachedItemClaimed: false,
      sentAt: 'Today (Crown Post)',
      estimatedDeliveryHours: instantDelivery ? 0 : computedHours,
      remainingHours: instantDelivery ? 0 : computedHours,
      status: instantDelivery ? 'delivered' : 'in_transit',
      deliveredDate: instantDelivery ? 'Delivered by Hand / Royal Courier' : undefined,
      isExpress,
      hasEstate: targetHasEstate,
      courierType: customCourierType,
      delayReason: (!instantDelivery && !targetHasEstate)
        ? 'Recipient has no registered estate: courier traveling between roads and taverns (2x travel time).'
        : undefined,
    };

    const updated = [newLetter, ...allLetters];
    saveCampaign({ mailLetters: updated });

    // Also persist permanently to recipient character document so it is never lost
    const updatedChars = characters.map((c) => {
      if (recipientId === 'all' || c.id === recipientId || (targetChar && c.id === targetChar.id) || c.name.toLowerCase() === recipientName.toLowerCase()) {
        const curMail = c.receivedMail || [];
        return {
          ...c,
          receivedMail: [newLetter, ...curMail.filter(m => m.id !== newLetter.id)],
        };
      }
      return c;
    });
    saveCharacters(updatedChars);

    setLastDispatchedLetterId(newLetterId);
    showToast(instantDelivery
      ? `⚡ Royal decree & parcel delivered immediately to ${recipientName}!`
      : `🕊️ DM dispatched ${customCourierType} to ${recipientName} (${computedHours}h transit)!`);
    setSubject('');
    setBody('');
  };

  // TIME ADVANCEMENT CONTROLS
  const handleAdvanceHours = (hours: number, e: React.MouseEvent) => {
    triggerBurst(e.clientX, e.clientY, { count: 14, spread: 35 });

    let deliveredCount = 0;
    const updated = allLetters.map((l) => {
      if (l.status === 'delivered' || l.status === 'read') return l;

      const nextRemaining = Math.max(0, (l.remainingHours ?? l.estimatedDeliveryHours) - hours);
      if (nextRemaining === 0) {
        deliveredCount++;
        return {
          ...l,
          remainingHours: 0,
          status: 'delivered' as const,
          deliveredDate: 'Just arrived at camp / estate',
        };
      }
      return {
        ...l,
        remainingHours: nextRemaining,
      };
    });

    saveCampaign({ mailLetters: updated });
    if (deliveredCount > 0) {
      showToast(`⏩ Advanced time +${hours}h! ${deliveredCount} letter(s) reached their destination!`);
    } else {
      showToast(`⏩ Advanced courier transit by +${hours} hours across realm roads.`);
    }
  };

  // ADVANCE SPECIFIC LETTER HOURS
  const handleAdvanceLetterHours = (letterId: string, hours: number, e: React.MouseEvent) => {
    triggerBurst(e.clientX, e.clientY, { count: 10, spread: 25 });
    const updated = allLetters.map((l) => {
      if (l.id !== letterId) return l;
      const nextRemaining = Math.max(0, (l.remainingHours ?? l.estimatedDeliveryHours) - hours);
      if (nextRemaining === 0) {
        return {
          ...l,
          remainingHours: 0,
          status: 'delivered' as const,
          deliveredDate: 'Arrived at destination',
        };
      }
      return {
        ...l,
        remainingHours: nextRemaining,
      };
    });
    saveCampaign({ mailLetters: updated });
    showToast(`⏩ Advanced courier by +${hours}h!`);
  };

  // INSTANT DELIVER ALL
  const handleInstantDeliverAll = (e: React.MouseEvent) => {
    triggerBurst(e.clientX, e.clientY, { count: 20, colors: ['#10b981', '#3b82f6', '#ffd700'] });

    const updated = allLetters.map((l) => ({
      ...l,
      remainingHours: 0,
      status: (l.status === 'read' ? 'read' : 'delivered') as MailLetter['status'],
      deliveredDate: 'Delivered by DM royal decree',
    }));

    saveCampaign({ mailLetters: updated });
    showToast('⚡ All in-transit couriers have arrived at their destination!');
  };

  // INSTANT DELIVER SINGLE LETTER
  const handleInstantDeliverSingle = (letterId: string, e: React.MouseEvent) => {
    triggerBurst(e.clientX, e.clientY, { count: 16, colors: ['#10b981', '#3b82f6'] });
    const updated = allLetters.map((l) => {
      if (l.id !== letterId) return l;
      return {
        ...l,
        remainingHours: 0,
        status: (l.status === 'read' ? 'read' : 'delivered') as MailLetter['status'],
        deliveredDate: 'Delivered by DM royal decree',
      };
    });
    saveCampaign({ mailLetters: updated });
    showToast('⚡ Courier instantly arrived at destination!');
  };

  // TRIGGER ROAD HAZARDS
  const handleApplyHazard = (letterId: string, type: 'weather' | 'bandit' | 'early', e: React.MouseEvent) => {
    triggerBurst(e.clientX, e.clientY, { count: 12, spread: 30 });
    const updated = allLetters.map((l) => {
      if (l.id !== letterId) return l;

      const curRemaining = l.remainingHours ?? l.estimatedDeliveryHours;
      if (type === 'weather') {
        return {
          ...l,
          remainingHours: curRemaining + 12,
          estimatedDeliveryHours: l.estimatedDeliveryHours + 12,
          status: 'delayed_weather' as const,
          delayReason: 'Severe mountain blizzard & washed-out bridge (+12h delay).',
        };
      } else if (type === 'bandit') {
        return {
          ...l,
          remainingHours: curRemaining + 8,
          estimatedDeliveryHours: l.estimatedDeliveryHours + 8,
          status: 'delayed_road' as const,
          delayReason: 'Highwaymen blockade & river detour (+8h delay).',
        };
      } else {
        const remaining = Math.max(1, Math.round(curRemaining / 2));
        return {
          ...l,
          remainingHours: remaining,
          status: 'arrived_early' as const,
          delayReason: 'Favorable tailwinds & fresh royal courier relay (-50% time!).',
        };
      }
    });

    saveCampaign({ mailLetters: updated });
    showToast('Rolled courier transit hazard / fortune!');
  };

  // DELETE / INTERCEPT LETTER
  const handleDeleteLetter = (letterId: string) => {
    const updated = allLetters.filter((l) => l.id !== letterId);
    saveCampaign({ mailLetters: updated });
    if (inspectingLetter?.id === letterId) setInspectingLetter(null);
    showToast('Deleted courier dispatch record.');
  };

  // Filter letters for display
  const filteredLetters = allLetters.filter((l) => {
    if (filterMode === 'in_transit') return l.status === 'in_transit' || l.status.startsWith('delayed');
    if (filterMode === 'delivered') return l.status === 'delivered' || l.status === 'read' || l.status === 'arrived_early';
    return true;
  });

  const inTransitCount = allLetters.filter(l => l.status === 'in_transit' || l.status.startsWith('delayed')).length;
  const deliveredCount = allLetters.filter(l => l.status === 'delivered' || l.status === 'read' || l.status === 'arrived_early').length;

  return (
    <div className="space-y-4 animate-fade-in text-[var(--parchment)]">
      {/* Top Banner */}
      <div className="bg-[var(--bg)] border border-[var(--line)] rounded-xl p-4 space-y-3 shadow-inner">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2.5 rounded-lg bg-purple-950/40 border border-purple-500/40 text-purple-300">
              <Crown className="w-5 h-5 text-amber-300" />
            </div>
            <div>
              <h4 className="font-display font-bold text-base text-[var(--gold-bright)] flex items-center gap-2">
                <span>DM Crown Courier Post & Mail Registry</span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-950/60 border border-emerald-500/50 text-emerald-300">
                  Zero Automated Mail
                </span>
              </h4>
              <p className="text-xs text-[var(--parchment-dim)]">
                Send royal writs, letters & parcels with attached gold/items. Track real-time carrier progress, apply weather hazards, and manage delivery.
              </p>
            </div>
          </div>

          {/* Quick Time Advancement Strip */}
          <div className="flex items-center gap-2 font-mono flex-wrap">
            <button
              type="button"
              onClick={(e) => handleAdvanceHours(6, e)}
              className="btn small text-[11px] py-1.5 px-2.5 border-[var(--line)] hover:bg-[var(--bg-elev-2)] flex items-center gap-1"
              title="Advance courier transit by 6 hours"
            >
              <FastForward className="w-3.5 h-3.5 text-amber-400" />
              <span>+6 Hours</span>
            </button>
            <button
              type="button"
              onClick={(e) => handleAdvanceHours(24, e)}
              className="btn small text-[11px] py-1.5 px-2.5 border-[var(--line)] hover:bg-[var(--bg-elev-2)] flex items-center gap-1"
              title="Advance time 24 hours (1 Full Day)"
            >
              <FastForward className="w-3.5 h-3.5 text-amber-400" />
              <span>+24 Hours (1 Day)</span>
            </button>
            <button
              type="button"
              onClick={handleInstantDeliverAll}
              className="btn small solid text-[11px] py-1.5 px-3 bg-emerald-700 hover:bg-emerald-600 text-white flex items-center gap-1 shadow-md font-bold"
              title="Instantly deliver all active couriers"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Instant Deliver All</span>
            </button>
          </div>
        </div>
      </div>

      {/* DISPATCH SPOTLIGHT (if just sent a letter) */}
      {lastDispatchedLetterId && (
        (() => {
          const recentLetter = allLetters.find(l => l.id === lastDispatchedLetterId);
          if (!recentLetter) return null;
          return (
            <div className="p-4 rounded-xl border-2 border-emerald-500/70 bg-gradient-to-r from-emerald-950/30 via-slate-900 to-amber-950/20 shadow-xl space-y-2 animate-fade-in">
              <div className="flex items-center justify-between">
                <span className="font-display font-bold text-sm text-emerald-300 flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-emerald-400" />
                  <span>Newly Dispatched Courier En Route! (Recipient: {recentLetter.recipientName})</span>
                </span>
                <button
                  type="button"
                  onClick={() => setLastDispatchedLetterId(null)}
                  className="text-xs text-[var(--parchment-dim)] hover:text-white"
                >
                  Dismiss Spotlight &times;
                </button>
              </div>
              <CarrierTrackingProgressBar
                letter={recentLetter}
                isDmMode={true}
                onAdvanceHours={handleAdvanceLetterHours}
                onInstantDeliver={handleInstantDeliverSingle}
                onApplyHazard={handleApplyHazard}
                onDelete={handleDeleteLetter}
                onOpenLetter={(l) => setInspectingLetter(l)}
              />
            </div>
          );
        })()
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* DISPATCH FORM (5 cols) */}
        <div className="lg:col-span-5 bg-[var(--bg)] border border-[var(--line)] rounded-xl p-4 space-y-3.5 shadow-sm">
          <div className="flex items-center justify-between border-b border-[var(--line)] pb-2.5">
            <div className="flex items-center gap-2">
              <Send className="w-4 h-4 text-[var(--gold)]" />
              <h5 className="font-display font-bold text-sm text-[var(--gold-bright)]">
                Dispatch Royal Letter or Parcel
              </h5>
            </div>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-black/40 border border-[var(--line)] text-amber-300">
              ETA: ~{computedHours}h Transit
            </span>
          </div>

          <form onSubmit={handleDispatchMail} className="space-y-3 text-xs">
            {/* Recipient */}
            <div>
              <label className="block text-[10px] font-mono uppercase text-[var(--parchment-dim)] mb-1">
                Recipient
              </label>
              <select
                value={recipientId}
                onChange={(e) => setRecipientId(e.target.value)}
                className="w-full bg-[var(--bg-elev-2)] border border-[var(--line)] p-2 rounded text-xs text-[var(--parchment)] focus:border-[var(--gold)] focus:outline-none"
              >
                <option value="all">🛡️ Entire Adventuring Party (All Characters)</option>
                {characters.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} {c.estates && c.estates.length > 0 ? `(🏰 ${c.estates[0].name})` : '(⚠️ Nomad Camp: 2x Delay)'}
                  </option>
                ))}
              </select>

              {/* Estate Transit Multiplier Warning */}
              <div className={`mt-1.5 p-2 rounded text-[11px] font-mono border ${
                targetHasEstate 
                  ? 'bg-emerald-950/20 border-emerald-500/30 text-emerald-300' 
                  : 'bg-amber-950/20 border-amber-500/30 text-amber-300'
              }`}>
                {targetHasEstate ? (
                  <span>🏰 Recipient has a registered estate. Courier takes direct highways (~{computedHours}h).</span>
                ) : (
                  <span>⚠️ Recipient has NO estate (Nomadic Adventurer). Courier must search roadside taverns & camps (~{computedHours}h &bull; 2x delay applied).</span>
                )}
              </div>
            </div>

            {/* Courier Carrier Selection */}
            <div>
              <label className="block text-[10px] font-mono uppercase text-[var(--parchment-dim)] mb-1">
                Select Courier Carrier
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                {COURIER_CARRIERS.map((carrier) => {
                  const isSelected = customCourierType === carrier.type;
                  return (
                    <button
                      key={carrier.type}
                      type="button"
                      onClick={() => setCustomCourierType(carrier.type)}
                      className={`p-2 rounded-lg border text-left transition-all ${
                        isSelected
                          ? 'bg-amber-950/30 border-amber-500 text-amber-200 shadow-sm'
                          : 'bg-[var(--bg-elev-2)] border-[var(--line)] text-[var(--parchment-dim)] hover:text-white'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 font-bold text-xs text-[var(--parchment)]">
                        <span>{carrier.icon}</span>
                        <span>{carrier.type}</span>
                      </div>
                      <div className="text-[10px] font-mono text-[var(--gold-bright)] mt-0.5">
                        Base: {carrier.baseHours}h transit
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Sender & Seal */}
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[10px] font-mono uppercase text-[var(--parchment-dim)] mb-1">Sender Name</label>
                <input
                  type="text"
                  value={senderName}
                  onChange={(e) => setSenderName(e.target.value)}
                  className="w-full bg-[var(--bg-elev-2)] border border-[var(--line)] p-2 rounded text-xs text-[var(--parchment)] focus:border-[var(--gold)] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[10px] font-mono uppercase text-[var(--parchment-dim)] mb-1">Wax Seal</label>
                <select
                  value={sealType}
                  onChange={(e) => setSealType(e.target.value as any)}
                  className="w-full bg-[var(--bg-elev-2)] border border-[var(--line)] p-2 rounded text-xs text-[var(--parchment)] focus:border-[var(--gold)] focus:outline-none"
                >
                  <option value="Crown Seal">👑 Crown Seal</option>
                  <option value="Wax Seal">🔴 Red Wax Seal</option>
                  <option value="Guild Stamp">⚒️ Guild Stamp</option>
                  <option value="Arcane Mark">🔮 Arcane Mark</option>
                  <option value="Simple Ribbon">🎀 Simple Ribbon</option>
                </select>
              </div>
            </div>

            {/* Subject */}
            <div>
              <label className="block text-[10px] font-mono uppercase text-[var(--parchment-dim)] mb-1">Subject</label>
              <input
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="e.g. Royal Writ of Summons: Deep Vault Investigation"
                className="w-full bg-[var(--bg-elev-2)] border border-[var(--line)] p-2 rounded text-xs text-[var(--parchment)] focus:border-[var(--gold)] focus:outline-none"
                required
              />
            </div>

            {/* Body */}
            <div>
              <label className="block text-[10px] font-mono uppercase text-[var(--parchment-dim)] mb-1">Parchment Letter Content</label>
              <textarea
                value={body}
                onChange={(e) => setBody(e.target.value)}
                rows={3}
                placeholder="Write royal decree, warning, quest hook, or confidential message..."
                className="w-full bg-[var(--bg-elev-2)] border border-[var(--line)] p-2 rounded text-xs text-[var(--parchment)] font-serif focus:border-[var(--gold)] focus:outline-none leading-relaxed"
                required
              />
            </div>

            {/* Attachments */}
            <div className="grid grid-cols-2 gap-2 p-2.5 bg-[var(--bg-elev-2)] rounded-lg border border-[var(--line)]">
              <div>
                <label className="block text-[10px] font-mono uppercase text-[var(--parchment-dim)] mb-1">Attached Gold (GP)</label>
                <input
                  type="number"
                  min="0"
                  value={attachedGold}
                  onChange={(e) => setAttachedGold(Number(e.target.value))}
                  className="w-full bg-[var(--bg)] border border-[var(--line)] p-1.5 rounded text-xs text-amber-300 font-mono font-bold focus:border-[var(--gold)] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[10px] font-mono uppercase text-[var(--parchment-dim)] mb-1">Attached Item / Parcel</label>
                <input
                  type="text"
                  value={attachedItemName}
                  onChange={(e) => setAttachedItemName(e.target.value)}
                  placeholder="e.g. Amber's Last Breath"
                  className="w-full bg-[var(--bg)] border border-[var(--line)] p-1.5 rounded text-xs text-[var(--parchment)] focus:border-[var(--gold)] focus:outline-none"
                />
              </div>
            </div>

            {/* Instant Delivery Toggle */}
            <div className="flex items-center justify-between p-2.5 rounded-lg bg-emerald-950/30 border border-emerald-500/50">
              <div>
                <span className="text-xs font-bold text-emerald-300 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
                  <span>⚡ Instant Hand-Off (Zero Wait / Delivered Now)</span>
                </span>
                <span className="text-[10px] font-mono text-[var(--parchment-dim)] block">
                  Delivers immediately into recipient character sheet with no roadside transit delay.
                </span>
              </div>
              <input
                type="checkbox"
                checked={instantDelivery}
                onChange={(e) => setInstantDelivery(e.target.checked)}
                className="w-4 h-4 accent-emerald-500 rounded cursor-pointer"
              />
            </div>

            {/* Express Delivery Toggle */}
            <div className="flex items-center justify-between p-2.5 rounded-lg bg-[var(--bg-elev-2)] border border-[var(--line)]">
              <div>
                <span className="text-xs font-bold text-[var(--parchment)] flex items-center gap-1.5">
                  <FastForward className="w-3.5 h-3.5 text-purple-400" />
                  <span>Express Relay Dispatch (-50% Travel Time)</span>
                </span>
                <span className="text-[10px] font-mono text-[var(--parchment-dim)] block">
                  Cuts travel duration in half by utilizing fresh relay horses & outriders.
                </span>
              </div>
              <input
                type="checkbox"
                checked={isExpress}
                onChange={(e) => setIsExpress(e.target.checked)}
                className="w-4 h-4 accent-purple-500 rounded cursor-pointer"
              />
            </div>

            <button
              type="submit"
              className="btn small solid w-full text-xs py-2.5 flex items-center justify-center gap-1.5 font-bold shadow-md bg-[var(--gold)] text-black hover:brightness-110 transition-all"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{instantDelivery ? '⚡ Deliver Instantly to Recipient' : `Dispatch Courier (~${computedHours}h Travel)`}</span>
            </button>
          </form>
        </div>

        {/* ACTIVE COURIERS & ROAD TRACKER (7 cols) */}
        <div className="lg:col-span-7 bg-[var(--bg)] border border-[var(--line)] rounded-xl p-4 space-y-3.5 shadow-sm flex flex-col justify-between">
          <div className="space-y-2">
            <div className="flex flex-wrap justify-between items-center border-b border-[var(--line)] pb-2.5 gap-2">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-amber-400" />
                <h5 className="font-display font-bold text-sm text-[var(--gold-bright)]">
                  Carrier Fleet & Dispatch Registry ({allLetters.length})
                </h5>
              </div>

              {/* Sub-filters */}
              <div className="flex items-center gap-1.5 text-xs font-mono">
                <button
                  type="button"
                  onClick={() => setFilterMode('all')}
                  className={`px-2.5 py-0.5 rounded border ${
                    filterMode === 'all'
                      ? 'bg-[var(--gold)]/20 border-[var(--gold)] text-[var(--gold-bright)] font-bold'
                      : 'bg-[var(--bg-elev-2)] border-[var(--line)] text-[var(--parchment-dim)]'
                  }`}
                >
                  All ({allLetters.length})
                </button>
                <button
                  type="button"
                  onClick={() => setFilterMode('in_transit')}
                  className={`px-2.5 py-0.5 rounded border ${
                    filterMode === 'in_transit'
                      ? 'bg-amber-500/20 border-amber-500 text-amber-300 font-bold'
                      : 'bg-[var(--bg-elev-2)] border-[var(--line)] text-[var(--parchment-dim)]'
                  }`}
                >
                  En Route ({inTransitCount})
                </button>
                <button
                  type="button"
                  onClick={() => setFilterMode('delivered')}
                  className={`px-2.5 py-0.5 rounded border ${
                    filterMode === 'delivered'
                      ? 'bg-emerald-500/20 border-emerald-500 text-emerald-300 font-bold'
                      : 'bg-[var(--bg-elev-2)] border-[var(--line)] text-[var(--parchment-dim)]'
                  }`}
                >
                  Delivered ({deliveredCount})
                </button>
              </div>
            </div>

            {/* Courier List */}
            {filteredLetters.length === 0 ? (
              <div className="p-8 border border-dashed border-[var(--line)] rounded-xl text-center space-y-2">
                <Mail className="w-8 h-8 text-[var(--parchment-dim)] mx-auto opacity-50" />
                <h6 className="font-display font-bold text-sm text-[var(--parchment)]">
                  No Couriers Registered
                </h6>
                <p className="text-xs text-[var(--parchment-dim)] max-w-sm mx-auto">
                  No automated mail exists. When you dispatch a letter or parcel from the left form, the traveling courier and their live progress bar will appear here.
                </p>
              </div>
            ) : (
              <div className="space-y-3 max-h-[640px] overflow-y-auto pr-1">
                {filteredLetters.map((letter) => (
                  <CarrierTrackingProgressBar
                    key={letter.id}
                    letter={letter}
                    isDmMode={true}
                    onAdvanceHours={handleAdvanceLetterHours}
                    onInstantDeliver={handleInstantDeliverSingle}
                    onApplyHazard={handleApplyHazard}
                    onDelete={handleDeleteLetter}
                    onOpenLetter={(l) => setInspectingLetter(l)}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* INSPECT LETTER PARCHMENT MODAL */}
      {inspectingLetter && (
        <div 
          className="fixed inset-0 z-[100] bg-black/85 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setInspectingLetter(null)}
        >
          <div 
            className="bg-[#241c14] border-2 border-[var(--gold)] rounded-xl p-6 max-w-lg w-full space-y-4 shadow-2xl relative text-[var(--parchment)]"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setInspectingLetter(null)}
              className="absolute top-3 right-3 text-[var(--parchment-dim)] hover:text-white text-lg"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2 border-b border-[var(--line)] pb-3">
              <Feather className="w-5 h-5 text-[var(--gold)]" />
              <div>
                <h4 className="font-display font-bold text-base text-[var(--gold-bright)]">
                  {inspectingLetter.subject}
                </h4>
                <p className="text-xs text-[var(--parchment-dim)] font-mono">
                  From: {inspectingLetter.senderName} &bull; To: {inspectingLetter.recipientName}
                </p>
              </div>
            </div>

            {/* Letter Parchment Box */}
            <div className="p-4 rounded-lg bg-[#1a140e] border border-[var(--line-gold)]/40 font-serif text-sm leading-relaxed whitespace-pre-wrap shadow-inner text-[#f2e6cf]">
              {inspectingLetter.body}
            </div>

            {/* Enclosed Attachments */}
            {((inspectingLetter.attachedGold && inspectingLetter.attachedGold > 0) || inspectingLetter.attachedItemName) && (
              <div className="p-3 rounded-lg bg-black/40 border border-[var(--line)] space-y-1.5 text-xs font-mono">
                <span className="text-[10px] text-[var(--parchment-dim)] uppercase">Enclosed Valuables:</span>
                <div className="flex items-center gap-3">
                  {inspectingLetter.attachedGold && inspectingLetter.attachedGold > 0 && (
                    <span className="flex items-center gap-1 text-amber-300 font-bold">
                      <Coins className="w-3.5 h-3.5" />
                      <span>{inspectingLetter.attachedGold} Gold Gears {inspectingLetter.attachedGoldClaimed ? '(Claimed)' : '(Pending)'}</span>
                    </span>
                  )}
                  {inspectingLetter.attachedItemName && (
                    <span className="flex items-center gap-1 text-purple-300 font-bold">
                      <Package className="w-3.5 h-3.5" />
                      <span>{inspectingLetter.attachedItemName} {inspectingLetter.attachedItemClaimed ? '(Claimed)' : '(Pending)'}</span>
                    </span>
                  )}
                </div>
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2 border-t border-[var(--line)]">
              <button
                type="button"
                onClick={() => setInspectingLetter(null)}
                className="btn small text-xs py-1.5 px-4"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
