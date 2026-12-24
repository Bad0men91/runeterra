import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { useCampaign } from '../context/CampaignContext';
import { Character, MailLetter } from '../types';
import { cleanRealMailOnly, isLetterForCharacter, COURIER_CARRIERS } from '../data/defaultMailData';
import { CarrierTrackingProgressBar } from './CarrierTrackingProgressBar';
import { 
  Mail, Send, Clock, AlertTriangle, ShieldCheck, Coins, 
  Package, ChevronRight, X, Sparkles, Wind, CheckCircle2,
  Building2, MapPin, Feather, Eye, AlertCircle, User, Compass
} from 'lucide-react';

interface MailboxTabProps {
  character: Character;
  onUpdateWallet?: (goldDelta: number) => void;
  onAddItemToInventory?: (item: any) => void;
  showToast: (msg: string) => void;
  triggerBurst: (x: number, y: number, opts?: any) => void;
}

export const MailboxTab: React.FC<MailboxTabProps> = ({
  character,
  onUpdateWallet,
  onAddItemToInventory,
  showToast,
  triggerBurst,
}) => {
  const { campaign, saveCampaign, characters, saveCharacters } = useCampaign();

  // ONLY real mail, zero automated mock mail
  const rawCampaignLetters: MailLetter[] = cleanRealMailOnly(campaign.mailLetters);

  // Combine letters from campaign.mailLetters AND character.receivedMail (deduplicating by ID)
  const lettersMap = new Map<string, MailLetter>();
  (character.receivedMail || []).forEach(m => {
    if (m && m.id) lettersMap.set(m.id, m);
  });
  rawCampaignLetters.forEach(m => {
    if (m && m.id && isLetterForCharacter(m, character)) {
      const existing = lettersMap.get(m.id);
      lettersMap.set(m.id, { ...m, ...(existing || {}) });
    }
  });

  const incomingLetters = Array.from(lettersMap.values());
  const allLetters = Array.from(new Set([...rawCampaignLetters, ...(character.receivedMail || [])]));

  // Letters sent by this character to others or DM
  const dispatchedLetters = allLetters.filter(
    (m) => m.senderCharacterId === character.id || 
           (m.senderName && m.senderName.trim().toLowerCase() === character.name.trim().toLowerCase())
  );

  const [activeTab, setActiveTab] = useState<'all' | 'in_transit' | 'delivered' | 'dispatched'>('all');
  const [readingLetter, setReadingLetter] = useState<MailLetter | null>(null);
  const [showComposeModal, setShowComposeModal] = useState(false);

  // Compose State
  const [composeRecipientType, setComposeRecipientType] = useState<'dm' | 'party' | 'npc' | 'custom'>('dm');
  const [composePartyCharId, setComposePartyCharId] = useState<string>(characters.find(c => c.id !== character.id)?.id || '');
  const [composeNpcName, setComposeNpcName] = useState<string>(campaign.npcs?.[0]?.name || '');
  const [composeCustomName, setComposeCustomName] = useState('');
  const [composeSubject, setComposeSubject] = useState('');
  const [composeBody, setComposeBody] = useState('');
  const [composeGold, setComposeGold] = useState<number>(0);
  const [composeAttachedItem, setComposeAttachedItem] = useState<string>('');
  const [composeCourierType, setComposeCourierType] = useState<MailLetter['courierType']>('Mounted Courier Beast');
  const [composeIsExpress, setComposeIsExpress] = useState(false);
  const [composeSealType, setComposeSealType] = useState<MailLetter['sealType']>('Wax Seal');

  const hasEstate = (character.estates || []).length > 0;
  const primaryEstate = character.estates?.[0];

  // Active in-transit incoming couriers
  const inTransitIncoming = incomingLetters.filter(
    (m) => m.status === 'in_transit' || m.status.startsWith('delayed')
  );

  // Delivered incoming letters
  const deliveredIncoming = incomingLetters.filter(
    (m) => m.status === 'delivered' || m.status === 'read' || m.status === 'arrived_early'
  );

  // Selected display list based on active tab
  const getDisplayLetters = () => {
    if (activeTab === 'in_transit') return inTransitIncoming;
    if (activeTab === 'delivered') return deliveredIncoming;
    if (activeTab === 'dispatched') return dispatchedLetters;
    return incomingLetters;
  };

  const displayedLetters = getDisplayLetters();

  const handleOpenLetter = (letter: MailLetter, e: React.MouseEvent) => {
    triggerBurst(e.clientX, e.clientY, { count: 14, colors: ['#ffd700', '#ffffff', '#cbd5e1'] });
    setReadingLetter(letter);

    // Mark as read if was delivered
    if (letter.status === 'delivered') {
      const updated = allLetters.map((l) => (l.id === letter.id ? { ...l, status: 'read' as const } : l));
      saveCampaign({ mailLetters: updated });
    }
  };

  const handleClaimGold = (letter: MailLetter, e: React.MouseEvent) => {
    if (!letter.attachedGold || letter.attachedGoldClaimed) return;
    triggerBurst(e.clientX, e.clientY, { count: 20, colors: ['#ffd700', '#f59e0b'] });

    if (onUpdateWallet) {
      onUpdateWallet(letter.attachedGold);
    } else {
      const updatedChars = characters.map((c) => {
        if (c.id === character.id) {
          const prevGold = c.wallet?.goldGears || 0;
          return {
            ...c,
            wallet: {
              ...c.wallet,
              goldGears: prevGold + letter.attachedGold!,
            },
          };
        }
        return c;
      });
      saveCharacters(updatedChars);
    }

    const updatedMail = allLetters.map((l) =>
      l.id === letter.id ? { ...l, attachedGoldClaimed: true } : l
    );
    saveCampaign({ mailLetters: updatedMail });
    if (readingLetter?.id === letter.id) {
      setReadingLetter({ ...readingLetter, attachedGoldClaimed: true });
    }

    showToast(`⚙️ Claimed ${letter.attachedGold} Gold Gears from dispatch!`);
  };

  const handleClaimItem = (letter: MailLetter, e: React.MouseEvent) => {
    if (!letter.attachedItemName || letter.attachedItemClaimed) return;
    triggerBurst(e.clientX, e.clientY, { count: 18, colors: ['#a855f7', '#38bdf8'] });

    const newItem = {
      id: `mail-item-${Date.now()}`,
      name: letter.attachedItemName,
      category: 'Adventuring Gear',
      quantity: 1,
      weightLbs: 1,
      notes: `Received via carrier courier from ${letter.senderName}`,
    };

    if (onAddItemToInventory) {
      onAddItemToInventory(newItem);
    } else {
      const updatedChars = characters.map((c) => {
        if (c.id === character.id) {
          return {
            ...c,
            inventory: [...(c.inventory || []), letter.attachedItemName!],
          };
        }
        return c;
      });
      saveCharacters(updatedChars);
    }

    const updatedMail = allLetters.map((l) =>
      l.id === letter.id ? { ...l, attachedItemClaimed: true } : l
    );
    saveCampaign({ mailLetters: updatedMail });
    if (readingLetter?.id === letter.id) {
      setReadingLetter({ ...readingLetter, attachedItemClaimed: true });
    }

    showToast(`📦 Claimed "${letter.attachedItemName}" into inventory!`);
  };

  // SEND LETTER FROM PLAYER
  const handleSendLetter = (e: React.FormEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!composeSubject.trim() || !composeBody.trim()) {
      showToast('Please enter a subject and letter text');
      return;
    }

    // Determine recipient details
    let recipientId = 'dm';
    let recipientName = 'Dungeon Master / Piltover Council';
    let targetHasEstate = true;

    if (composeRecipientType === 'party') {
      const targetChar = characters.find(c => c.id === composePartyCharId);
      if (targetChar) {
        recipientId = targetChar.id;
        recipientName = targetChar.name;
        targetHasEstate = (targetChar.estates || []).length > 0;
      }
    } else if (composeRecipientType === 'npc') {
      recipientId = `npc-${composeNpcName.toLowerCase().replace(/\s+/g, '-')}`;
      recipientName = composeNpcName || 'Local Contact';
      targetHasEstate = true;
    } else if (composeRecipientType === 'custom') {
      recipientId = `custom-${composeCustomName.toLowerCase().replace(/\s+/g, '-')}`;
      recipientName = composeCustomName.trim() || 'Town Contact';
      targetHasEstate = false;
    }

    // Carrier profile
    const carrierProfile = COURIER_CARRIERS.find(c => c.type === composeCourierType) || COURIER_CARRIERS[2];
    const carrierCost = carrierProfile.costGp + (composeIsExpress ? 10 : 0);
    const totalGoldCost = carrierCost + (composeGold > 0 ? composeGold : 0);
    const playerGold = character.wallet?.goldGears || 0;

    if (playerGold < totalGoldCost) {
      showToast(`Insufficient Gold Gears! Need ${totalGoldCost} GG (${carrierCost} GG courier fee + ${composeGold} GG attached). You have ${playerGold} GG.`);
      return;
    }

    // Deduct gold
    if (onUpdateWallet) {
      onUpdateWallet(-totalGoldCost);
    } else {
      const updatedChars = characters.map((c) => {
        if (c.id === character.id) {
          const curGold = c.wallet?.goldGears || 0;
          return {
            ...c,
            wallet: {
              ...c.wallet,
              goldGears: Math.max(0, curGold - totalGoldCost),
            },
          };
        }
        return c;
      });
      saveCharacters(updatedChars);
    }

    // Calculate delivery hours
    let deliveryHours = carrierProfile.baseHours;
    if (composeIsExpress) {
      deliveryHours = Math.max(3, Math.round(deliveryHours * 0.5));
    }
    if (!targetHasEstate) {
      deliveryHours *= 2; // Takes twice as long because courier must search roadside camps
    }

    // Road hazard calculation
    const hazardRoll = Math.random();
    let status: MailLetter['status'] = 'in_transit';
    let delayReason: string | undefined = undefined;

    if (hazardRoll < 0.15) {
      deliveryHours += 8;
      status = 'delayed_weather';
      delayReason = 'Mountain squalls and washed-out ford delayed carrier by +8h.';
    } else if (hazardRoll > 0.85) {
      deliveryHours = Math.max(2, Math.floor(deliveryHours * 0.7));
      status = 'arrived_early';
      delayReason = 'Fresh relay steeds and cleared royal highways expedited delivery!';
    } else if (!targetHasEstate) {
      delayReason = 'Nomad recipient has no registered estate: carrier scouting roadside taverns & camps (2x delay).';
    }

    const newLetter: MailLetter = {
      id: `mail-player-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
      senderName: character.name,
      senderRole: 'Player',
      senderCharacterId: character.id,
      recipientCharacterId: recipientId,
      recipientName,
      subject: composeSubject.trim(),
      body: composeBody.trim(),
      sealType: composeSealType,
      attachedGold: composeGold > 0 ? composeGold : undefined,
      attachedItemName: composeAttachedItem.trim() ? composeAttachedItem.trim() : undefined,
      attachedGoldClaimed: false,
      attachedItemClaimed: false,
      sentAt: 'Just now',
      estimatedDeliveryHours: deliveryHours,
      remainingHours: deliveryHours,
      status,
      isExpress: composeIsExpress,
      hasEstate: targetHasEstate,
      courierType: composeCourierType,
      delayReason,
    };

    saveCampaign({ mailLetters: [newLetter, ...allLetters] });
    showToast(`🕊️ Dispatched ${composeCourierType} to ${recipientName} (~${deliveryHours}h travel)!`);
    setShowComposeModal(false);
    setComposeSubject('');
    setComposeBody('');
    setComposeGold(0);
    setComposeAttachedItem('');
  };

  return (
    <div className="space-y-4 animate-fade-in text-[var(--parchment)]">
      {/* Postal Address & Carrier Reliability Status Banner */}
      <div className="bg-[var(--bg)] border border-[var(--line)] rounded-xl p-4 space-y-3 shadow-inner">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2.5 rounded-lg bg-emerald-950/50 border border-emerald-500/50 text-emerald-300">
              <Mail className="w-5 h-5" />
            </div>
            <div>
              <h4 className="font-display font-bold text-base text-[var(--gold-bright)] flex items-center gap-2">
                <span>{character.name}&apos;s Courier Mailbox & Post</span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-950/60 border border-emerald-500/50 text-emerald-300">
                  Zero Automated Mail
                </span>
              </h4>
              <p className="text-xs text-[var(--parchment-dim)]">
                Track realistic traveling mail carriers across Runeterra, view council writs, break wax seals, and write to party comrades or anyone you meet.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowComposeModal(true)}
            className="btn small solid text-xs py-2 px-3.5 flex items-center gap-1.5 border-[var(--line-gold)] text-[var(--gold-bright)] font-bold shadow-md bg-[var(--gold)]/20 hover:bg-[var(--gold)]/30"
          >
            <Feather className="w-4 h-4 text-amber-300" />
            <span>+ Dispatch Courier Letter</span>
          </button>
        </div>

        {/* Address Status Banner */}
        <div className={`p-2.5 rounded-lg border text-xs flex items-center justify-between gap-2 font-mono ${
          hasEstate 
            ? 'bg-emerald-950/30 border-emerald-500/40 text-emerald-200' 
            : 'bg-amber-950/30 border-amber-500/40 text-amber-200'
        }`}>
          <div className="flex items-center gap-2">
            {hasEstate ? (
              <Building2 className="w-4 h-4 text-emerald-400 shrink-0" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
            )}
            <div>
              {hasEstate ? (
                <span>
                  <strong>Registered Estate Courier Address:</strong> Dispatches directed to{' '}
                  <span className="text-white underline">{primaryEstate?.name}</span> ({primaryEstate?.location}). Mail travels on fastest direct highway schedule.
                </span>
              ) : (
                <span>
                  <strong>No Estate Registered (Nomadic Adventurer):</strong> Without a permanent estate or deeded holding, traveling couriers must scout camps, taverns, and trails to find you. Mail takes <strong>twice as long (2x)</strong> to arrive!
                </span>
              )}
            </div>
          </div>

          <span className="text-[10px] px-2 py-0.5 rounded bg-black/40 border border-current font-bold uppercase shrink-0">
            {hasEstate ? '⚡ Direct Estate Route' : '⚠️ 2x Nomad Delay'}
          </span>
        </div>

        {/* Filter Bar */}
        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[var(--line)] text-xs font-mono">
          <button
            type="button"
            onClick={() => setActiveTab('all')}
            className={`px-3 py-1 rounded border transition-colors ${
              activeTab === 'all'
                ? 'bg-[var(--gold)]/20 border-[var(--gold)] text-[var(--gold-bright)] font-bold'
                : 'bg-[var(--bg-elev-2)] border-[var(--line)] text-[var(--parchment-dim)]'
            }`}
          >
            All Messages ({incomingLetters.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('in_transit')}
            className={`px-3 py-1 rounded border transition-colors flex items-center gap-1 ${
              activeTab === 'in_transit'
                ? 'bg-amber-500/20 border-amber-500 text-amber-300 font-bold'
                : 'bg-[var(--bg-elev-2)] border-[var(--line)] text-[var(--parchment-dim)]'
            }`}
          >
            <Clock className="w-3 h-3 text-amber-400" />
            <span>Couriers En Route ({inTransitIncoming.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('delivered')}
            className={`px-3 py-1 rounded border transition-colors flex items-center gap-1 ${
              activeTab === 'delivered'
                ? 'bg-emerald-500/20 border-emerald-500 text-emerald-300 font-bold'
                : 'bg-[var(--bg-elev-2)] border-[var(--line)] text-[var(--parchment-dim)]'
            }`}
          >
            <CheckCircle2 className="w-3 h-3 text-emerald-400" />
            <span>Delivered Post ({deliveredIncoming.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('dispatched')}
            className={`px-3 py-1 rounded border transition-colors flex items-center gap-1 ${
              activeTab === 'dispatched'
                ? 'bg-purple-500/20 border-purple-500 text-purple-300 font-bold'
                : 'bg-[var(--bg-elev-2)] border-[var(--line)] text-[var(--parchment-dim)]'
            }`}
          >
            <Send className="w-3 h-3 text-purple-400" />
            <span>My Outbox Dispatches ({dispatchedLetters.length})</span>
          </button>
        </div>
      </div>

      {/* HIGHLIGHTED IN-TRANSIT COURIERS (if any en route and on 'all' tab) */}
      {activeTab === 'all' && inTransitIncoming.length > 0 && (
        <div className="space-y-2 p-3.5 rounded-xl border border-amber-500/50 bg-gradient-to-r from-amber-950/25 via-slate-900 to-slate-900 shadow-md">
          <div className="flex items-center justify-between">
            <h5 className="font-display font-bold text-xs uppercase text-amber-300 tracking-wider flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-amber-400 animate-spin" style={{ animationDuration: '6s' }} />
              <span>Incoming Couriers Currently En Route ({inTransitIncoming.length})</span>
            </h5>
            <span className="text-[10px] font-mono text-[var(--parchment-dim)]">
              Traveling across frontier roads
            </span>
          </div>

          <div className="space-y-2.5">
            {inTransitIncoming.map((letter) => (
              <CarrierTrackingProgressBar
                key={letter.id}
                letter={letter}
                isDmMode={false}
                onOpenLetter={(l, e) => handleOpenLetter(l, e)}
                onClaimGold={(l, e) => handleClaimGold(l, e)}
                onClaimItem={(l, e) => handleClaimItem(l, e)}
              />
            ))}
          </div>
        </div>
      )}

      {/* LETTERS LIST */}
      {displayedLetters.length === 0 ? (
        <div className="bg-[var(--bg)] border border-dashed border-[var(--line)] rounded-xl p-8 text-center space-y-2">
          <Mail className="w-8 h-8 text-[var(--parchment-dim)] mx-auto opacity-40" />
          <h5 className="font-display font-bold text-sm text-[var(--parchment)]">
            No Letters in this Mailbox
          </h5>
          <p className="text-xs text-[var(--parchment-dim)] max-w-sm mx-auto">
            {activeTab === 'dispatched'
              ? 'You have not dispatched any letters yet. Click "+ Dispatch Courier Letter" to write to the DM, comrades, or NPCs!'
              : 'You currently have no letters under this filter. Automated mail has been disabled; letters only arrive when dispatched by the DM or fellow adventurers!'}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {displayedLetters.map((letter) => (
            <CarrierTrackingProgressBar
              key={letter.id}
              letter={letter}
              isDmMode={false}
              onOpenLetter={(l, e) => handleOpenLetter(l, e)}
              onClaimGold={(l, e) => handleClaimGold(l, e)}
              onClaimItem={(l, e) => handleClaimItem(l, e)}
            />
          ))}
        </div>
      )}

      {/* MODAL: READ LETTER & CLAIM ATTACHMENTS */}
      {readingLetter && typeof document !== 'undefined' && createPortal(
        <div className="fixed inset-0 z-[100] bg-black/85 backdrop-blur-sm p-4 flex items-center justify-center overflow-y-auto">
          <div className="bg-[#1c1917] border-2 border-[var(--gold)] text-[#f5f5f4] rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-4 font-serif relative">
            {/* Wax Seal Header */}
            <div className="flex items-center justify-between border-b border-amber-900/60 pb-3 font-sans">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-red-900 border-2 border-red-500 flex items-center justify-center text-sm font-bold text-white shadow">
                  📜
                </div>
                <div>
                  <h4 className="font-display font-bold text-sm text-[var(--gold-bright)]">
                    {readingLetter.sealType} Sealed Parchment
                  </h4>
                  <p className="text-[10px] font-mono text-stone-400">
                    Dispatched via {readingLetter.courierType} &bull; Delivered: {readingLetter.deliveredDate || 'Recent'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setReadingLetter(null)}
                className="text-stone-400 hover:text-white p-1 rounded bg-stone-900 border border-stone-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Letter Head */}
            <div className="text-xs space-y-1 font-mono text-stone-300 border-b border-stone-800 pb-2">
              <div><strong>From:</strong> {readingLetter.senderName} ({readingLetter.senderRole})</div>
              <div><strong>To:</strong> {readingLetter.recipientName}</div>
              <div className="text-sm font-bold text-[var(--gold-bright)] font-serif pt-1">
                Subject: {readingLetter.subject}
              </div>
            </div>

            {/* Letter Body */}
            <div className="text-sm leading-relaxed whitespace-pre-wrap p-4 bg-[#292524] rounded-xl border border-stone-800 shadow-inner font-serif text-stone-200 min-h-[120px]">
              {readingLetter.body}
            </div>

            {/* Attached Parcels / Gold */}
            {((readingLetter.attachedGold && !readingLetter.attachedGoldClaimed) || (readingLetter.attachedItemName && !readingLetter.attachedItemClaimed)) && (
              <div className="p-3 bg-amber-950/40 border border-amber-500/50 rounded-xl space-y-2 font-mono text-xs">
                <div className="text-[10px] font-bold text-amber-300 uppercase tracking-wider flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Enclosed Council Cargo / Stipend:</span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {readingLetter.attachedGold && !readingLetter.attachedGoldClaimed && (
                    <button
                      type="button"
                      onClick={(e) => handleClaimGold(readingLetter, e)}
                      className="btn small solid text-xs py-1.5 px-3 flex items-center gap-1.5 bg-amber-600 hover:bg-amber-500 text-white font-bold"
                    >
                      <Coins className="w-3.5 h-3.5" />
                      <span>Claim +{readingLetter.attachedGold} Gold Gears</span>
                    </button>
                  )}

                  {readingLetter.attachedItemName && !readingLetter.attachedItemClaimed && (
                    <button
                      type="button"
                      onClick={(e) => handleClaimItem(readingLetter, e)}
                      className="btn small solid text-xs py-1.5 px-3 flex items-center gap-1.5 bg-blue-600 hover:bg-blue-500 text-white font-bold"
                    >
                      <Package className="w-3.5 h-3.5" />
                      <span>Claim Item: {readingLetter.attachedItemName}</span>
                    </button>
                  )}
                </div>
              </div>
            )}

            <div className="flex justify-end pt-2 border-t border-stone-800 font-sans">
              <button
                type="button"
                onClick={() => setReadingLetter(null)}
                className="btn text-xs py-1.5 px-4"
              >
                Close Letter
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* MODAL: COMPOSE LETTER */}
      {showComposeModal && typeof document !== 'undefined' && createPortal(
        <div className="fixed inset-0 z-[100] bg-black/85 backdrop-blur-sm p-4 flex items-center justify-center overflow-y-auto">
          <div className="bg-[var(--bg-elev-2)] border-2 border-[var(--gold)] text-[var(--parchment)] rounded-2xl max-w-lg w-full p-5 sm:p-6 shadow-2xl space-y-4">
            <div className="flex justify-between items-center border-b border-[var(--line)] pb-3">
              <div className="flex items-center gap-2">
                <Feather className="w-5 h-5 text-[var(--gold)]" />
                <h4 className="font-display font-bold text-base text-[var(--gold-bright)]">
                  Dispatch Courier Letter from {character.name}
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setShowComposeModal(false)}
                className="text-[var(--parchment-dim)] hover:text-white p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSendLetter} className="space-y-3 text-xs">
              {/* Recipient Type Selection */}
              <div>
                <label className="block text-[10px] font-mono uppercase text-[var(--parchment-dim)] mb-1">
                  Recipient Destination
                </label>
                <div className="grid grid-cols-4 gap-1.5 mb-2 font-mono text-[10px]">
                  <button
                    type="button"
                    onClick={() => setComposeRecipientType('dm')}
                    className={`py-1.5 px-1 rounded border text-center transition-colors ${
                      composeRecipientType === 'dm'
                        ? 'bg-[var(--gold)]/20 border-[var(--gold)] text-[var(--gold-bright)] font-bold'
                        : 'bg-[var(--bg)] border-[var(--line)] text-[var(--parchment-dim)]'
                    }`}
                  >
                    👑 Council / DM
                  </button>
                  <button
                    type="button"
                    onClick={() => setComposeRecipientType('party')}
                    className={`py-1.5 px-1 rounded border text-center transition-colors ${
                      composeRecipientType === 'party'
                        ? 'bg-[var(--gold)]/20 border-[var(--gold)] text-[var(--gold-bright)] font-bold'
                        : 'bg-[var(--bg)] border-[var(--line)] text-[var(--parchment-dim)]'
                    }`}
                  >
                    🛡️ Party Member
                  </button>
                  <button
                    type="button"
                    onClick={() => setComposeRecipientType('npc')}
                    className={`py-1.5 px-1 rounded border text-center transition-colors ${
                      composeRecipientType === 'npc'
                        ? 'bg-[var(--gold)]/20 border-[var(--gold)] text-[var(--gold-bright)] font-bold'
                        : 'bg-[var(--bg)] border-[var(--line)] text-[var(--parchment-dim)]'
                    }`}
                  >
                    📜 Campaign NPC
                  </button>
                  <button
                    type="button"
                    onClick={() => setComposeRecipientType('custom')}
                    className={`py-1.5 px-1 rounded border text-center transition-colors ${
                      composeRecipientType === 'custom'
                        ? 'bg-[var(--gold)]/20 border-[var(--gold)] text-[var(--gold-bright)] font-bold'
                        : 'bg-[var(--bg)] border-[var(--line)] text-[var(--parchment-dim)]'
                    }`}
                  >
                    ✍️ Write-In Contact
                  </button>
                </div>

                {/* Sub-inputs based on recipient type */}
                {composeRecipientType === 'party' && (
                  <select
                    value={composePartyCharId}
                    onChange={(e) => setComposePartyCharId(e.target.value)}
                    className="w-full bg-[var(--bg)] border border-[var(--line)] p-2 rounded text-xs text-[var(--parchment)]"
                  >
                    {characters.filter(c => c.id !== character.id).map(c => (
                      <option key={c.id} value={c.id}>
                        {c.name} {c.estates && c.estates.length > 0 ? `(🏰 ${c.estates[0].name})` : '(⚠️ Nomad: 2x Delay)'}
                      </option>
                    ))}
                    {characters.filter(c => c.id !== character.id).length === 0 && (
                      <option value="">No other party heroes in roster</option>
                    )}
                  </select>
                )}

                {composeRecipientType === 'npc' && (
                  <select
                    value={composeNpcName}
                    onChange={(e) => setComposeNpcName(e.target.value)}
                    className="w-full bg-[var(--bg)] border border-[var(--line)] p-2 rounded text-xs text-[var(--parchment)]"
                  >
                    {(campaign.npcs || []).map(npc => (
                      <option key={npc.id} value={npc.name}>
                        {npc.name} ({npc.role})
                      </option>
                    ))}
                    {(campaign.npcs || []).length === 0 && (
                      <option value="Piltover High Magistrate">Piltover High Magistrate (Council Arbiter)</option>
                    )}
                  </select>
                )}

                {composeRecipientType === 'custom' && (
                  <input
                    type="text"
                    value={composeCustomName}
                    onChange={(e) => setComposeCustomName(e.target.value)}
                    placeholder="Enter recipient name or contact (e.g. Piltover Sheriff, Bilgewater Dockmaster)..."
                    className="w-full bg-[var(--bg)] border border-[var(--line)] p-2 rounded text-xs text-[var(--parchment)]"
                    required
                  />
                )}
              </div>

              {/* Carrier Selection */}
              <div>
                <label className="block text-[10px] font-mono uppercase text-[var(--parchment-dim)] mb-1">
                  Select Carrier
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {COURIER_CARRIERS.map((carrier) => {
                    const isSelected = composeCourierType === carrier.type;
                    return (
                      <button
                        key={carrier.type}
                        type="button"
                        onClick={() => setComposeCourierType(carrier.type)}
                        className={`p-2 rounded-lg border text-left transition-all ${
                          isSelected
                            ? 'bg-amber-950/30 border-amber-500 text-amber-200'
                            : 'bg-[var(--bg)] border-[var(--line)] text-[var(--parchment-dim)] hover:text-white'
                        }`}
                      >
                        <div className="flex items-center gap-1.5 font-bold text-xs text-[var(--parchment)]">
                          <span>{carrier.icon}</span>
                          <span>{carrier.type}</span>
                        </div>
                        <div className="flex justify-between items-center text-[10px] font-mono mt-0.5">
                          <span className="text-[var(--gold-bright)]">{carrier.baseHours}h base</span>
                          <span className="text-amber-300 font-bold">{carrier.costGp} GG</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Wax Seal */}
              <div>
                <label className="block text-[10px] font-mono uppercase text-[var(--parchment-dim)] mb-1">
                  Wax Seal
                </label>
                <select
                  value={composeSealType}
                  onChange={(e) => setComposeSealType(e.target.value as any)}
                  className="w-full bg-[var(--bg)] border border-[var(--line)] p-2 rounded text-xs text-[var(--parchment)]"
                >
                  <option value="Wax Seal">🔴 Red Wax Seal</option>
                  <option value="Crown Seal">👑 Crown Seal</option>
                  <option value="Guild Stamp">⚒️ Guild Stamp</option>
                  <option value="Arcane Mark">🔮 Arcane Mark</option>
                  <option value="Simple Ribbon">🎀 Simple Ribbon</option>
                </select>
              </div>

              {/* Subject */}
              <div>
                <label className="block text-[10px] font-mono uppercase text-[var(--parchment-dim)] mb-1">
                  Subject
                </label>
                <input
                  type="text"
                  value={composeSubject}
                  onChange={(e) => setComposeSubject(e.target.value)}
                  placeholder="e.g. Report from the Deep Crypts..."
                  className="w-full bg-[var(--bg)] border border-[var(--line)] p-2 rounded text-xs text-[var(--parchment)]"
                  required
                />
              </div>

              {/* Body */}
              <div>
                <label className="block text-[10px] font-mono uppercase text-[var(--parchment-dim)] mb-1">
                  Letter Message
                </label>
                <textarea
                  value={composeBody}
                  onChange={(e) => setComposeBody(e.target.value)}
                  rows={4}
                  placeholder="Write your letter text here..."
                  className="w-full bg-[var(--bg)] border border-[var(--line)] p-2 rounded text-xs text-[var(--parchment)] font-serif leading-relaxed"
                  required
                />
              </div>

              {/* Attachments (GP & Item from backpack) */}
              <div className="grid grid-cols-2 gap-2 p-2.5 bg-[var(--bg)] rounded-lg border border-[var(--line)]">
                <div>
                  <label className="block text-[10px] font-mono uppercase text-[var(--parchment-dim)] mb-1">
                    Attach Gold Gears (GG)
                  </label>
                  <input
                    type="number"
                    min="0"
                    max={character.wallet?.goldGears || 0}
                    value={composeGold}
                    onChange={(e) => setComposeGold(Math.max(0, Number(e.target.value)))}
                    className="w-full bg-[var(--bg-elev-2)] border border-[var(--line)] p-1.5 rounded text-xs text-amber-300 font-mono font-bold"
                  />
                  <span className="text-[10px] font-mono text-[var(--parchment-dim)] block mt-0.5">
                    Avail: {character.wallet?.goldGears || 0} GG
                  </span>
                </div>

                <div>
                  <label className="block text-[10px] font-mono uppercase text-[var(--parchment-dim)] mb-1">
                    Attach Item from Pack
                  </label>
                  <select
                    value={composeAttachedItem}
                    onChange={(e) => setComposeAttachedItem(e.target.value)}
                    className="w-full bg-[var(--bg-elev-2)] border border-[var(--line)] p-1.5 rounded text-xs text-[var(--parchment)]"
                  >
                    <option value="">None (Letter Only)</option>
                    {(character.inventory || []).map((item, i) => (
                      <option key={i} value={item}>{item}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Express Toggle */}
              <div className="flex items-center justify-between p-2.5 rounded-lg bg-[var(--bg)] border border-[var(--line)]">
                <div>
                  <span className="text-xs font-bold text-[var(--parchment)] flex items-center gap-1.5">
                    <Wind className="w-3.5 h-3.5 text-purple-400" />
                    <span>Express Relay Dispatch (+10 GG surcharge)</span>
                  </span>
                  <span className="text-[10px] font-mono text-[var(--parchment-dim)] block">
                    Cuts transit duration in half (twice as fast).
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={composeIsExpress}
                  onChange={(e) => setComposeIsExpress(e.target.checked)}
                  className="w-4 h-4 accent-purple-500 rounded cursor-pointer"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-[var(--line)]">
                <button
                  type="button"
                  onClick={() => setShowComposeModal(false)}
                  className="btn text-xs py-1.5 px-3"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn solid text-xs py-1.5 px-4 flex items-center gap-1.5 font-bold bg-[var(--gold)] text-black hover:brightness-110"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Dispatch Courier</span>
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
};
