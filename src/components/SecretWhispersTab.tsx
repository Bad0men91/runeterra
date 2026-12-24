import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { useCampaign } from '../context/CampaignContext';
import { MailLetter, SecretWhisper } from '../types';
import { cleanRealMailOnly } from '../data/defaultMailData';
import { 
  Lock, EyeOff, Send, Flame, ShieldAlert, Sparkles, User, 
  Trash2, ShieldCheck, Feather, RefreshCw, KeyRound, CheckCircle2, 
  MessageSquare, AlertTriangle, Mail, Clock, Coins, Package, 
  Building2, MapPin, Wind, History, ArrowRight, Check, X, Search,
  Compass, ChevronRight, Zap
} from 'lucide-react';

export const WAX_EMBLEMS = [
  { id: 'wyrm', name: 'Elder Drake', icon: '🐉' },
  { id: 'crown', name: 'Demacian Crest', icon: '👑' },
  { id: 'skull', name: 'Shadow Isles Skull', icon: '💀' },
  { id: 'moon', name: 'Lunari Crescent', icon: '🌙' },
  { id: 'rose', name: 'Black Rose', icon: '🌹' },
  { id: 'aegis', name: 'Petricite Aegis', icon: '🛡️' },
  { id: 'coin', name: 'Bilgewater Serpent Coin', icon: '🪙' },
];

export const WAX_COLORS = [
  { id: 'crimson', name: 'Noxian Crimson', bg: 'bg-red-800', border: 'border-red-600', text: 'text-red-200', hex: '#991b1b' },
  { id: 'obsidian', name: 'Runic Obsidian', bg: 'bg-slate-900', border: 'border-slate-700', text: 'text-slate-200', hex: '#0f172a' },
  { id: 'gold', name: 'Hextech Aurum', bg: 'bg-amber-600', border: 'border-amber-400', text: 'text-amber-100', hex: '#d97706' },
  { id: 'emerald', name: 'Zaun Chem-Emerald', bg: 'bg-emerald-800', border: 'border-emerald-600', text: 'text-emerald-200', hex: '#065f46' },
  { id: 'amethyst', name: 'Void Amethyst', bg: 'bg-purple-800', border: 'border-purple-600', text: 'text-purple-200', hex: '#6b21a8' },
  { id: 'silver', name: 'Petricite Silver', bg: 'bg-slate-300', border: 'border-white', text: 'text-slate-900', hex: '#cbd5e1' },
];

export const STATIONERY_TYPES = [
  { id: 'vintage', name: 'Campaign Trail Parchment', bg: 'bg-[#26211b]', border: 'border-amber-900/60', text: 'text-amber-100' },
  { id: 'royal_vellum', name: 'Demacian Royal Vellum', bg: 'bg-[#2f2b23]', border: 'border-amber-500/50', text: 'text-amber-50' },
  { id: 'shadow_silk', name: 'Black Rose Silk Noir', bg: 'bg-[#18181b]', border: 'border-purple-900/60', text: 'text-slate-100' },
  { id: 'highwatch_scroll', name: 'Piltover Hextech Blueprint', bg: 'bg-[#1e293b]', border: 'border-cyan-500/50', text: 'text-cyan-50' },
];

export const SecretWhispersTab: React.FC = () => {
  const { 
    campaign, saveCampaign, characters, saveCharacters, dmUnlocked, 
    showToast, triggerBurst 
  } = useCampaign();

  const secretWhispers: SecretWhisper[] = campaign.secretWhispers || [];
  const allMailLetters: MailLetter[] = cleanRealMailOnly(campaign.mailLetters);

  // Active Tab: mail_history, inbox, or compose
  const [activeTab, setActiveTab] = useState<'mail_history' | 'inbox' | 'compose'>('mail_history');
  
  // Mail History Filters & Search
  const [mailFilter, setMailFilter] = useState<'all' | 'active' | 'completed' | 'cargo'>('all');
  const [mailRecipientFilter, setMailRecipientFilter] = useState<string>('all');
  const [mailSearchQuery, setMailSearchQuery] = useState<string>('');
  const [selectedLetter, setSelectedLetter] = useState<MailLetter | null>(null);

  // Courier Parcel & Letter Dispatch Modal State
  const [isDispatchModalOpen, setIsDispatchModalOpen] = useState(false);
  const [dispatchSenderType, setDispatchSenderType] = useState<'dm' | 'character'>('dm');
  const [dispatchSenderCharId, setDispatchSenderCharId] = useState<string>(characters[0]?.id || '');
  const [dispatchRecipientId, setDispatchRecipientId] = useState<string>('all');
  const [dispatchSubject, setDispatchSubject] = useState('');
  const [dispatchBody, setDispatchBody] = useState('');
  const [dispatchGold, setDispatchGold] = useState<number>(0);
  const [dispatchItemName, setDispatchItemName] = useState<string>('');
  const [dispatchIsExpress, setDispatchIsExpress] = useState(false);
  const [dispatchCourierMount, setDispatchCourierMount] = useState<MailLetter['courierType']>('Mounted Courier Beast');
  const [dispatchWaxEmblem, setDispatchWaxEmblem] = useState<string>('wyrm');
  const [dispatchWaxColor, setDispatchWaxColor] = useState<string>('crimson');
  const [dispatchStationery, setDispatchStationery] = useState<string>('vintage');
  const [unsealedLetters, setUnsealedLetters] = useState<Record<string, boolean>>({});

  // Secret Whispers State
  const [filterRecipient, setFilterRecipient] = useState<string>('all');
  const [senderCharId, setSenderCharId] = useState<string>(characters[0]?.id || '');
  const [recipientId, setRecipientId] = useState<string>('party_conclave');
  const [subject, setSubject] = useState('');
  const [content, setContent] = useState('');
  const [isCipherMode, setIsCipherMode] = useState(false);
  const [revealedCiphers, setRevealedCiphers] = useState<Record<string, boolean>>({});

  // Active vs Completed Deliveries
  const activeDeliveries = allMailLetters.filter(
    (l) => l.status !== 'delivered' && l.status !== 'read' && l.remainingHours > 0
  );
  const completedDeliveries = allMailLetters.filter(
    (l) => l.status === 'delivered' || l.status === 'read' || l.remainingHours === 0
  );

  // Status Indicator Classifier
  const getMailDeliveryStatus = (letter: MailLetter) => {
    if (letter.status === 'delivered' || letter.status === 'read' || letter.remainingHours === 0) {
      return {
        type: 'delivered' as const,
        label: 'Delivered',
        badgeClass: 'bg-emerald-950/80 border-emerald-500/60 text-emerald-300',
        icon: <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />,
        detail: letter.deliveredDate || 'Safely received at destination',
      };
    }

    if (letter.status === 'delayed_weather' || letter.status === 'delayed_road' || (letter.delayReason && letter.delayReason.toLowerCase().includes('delay'))) {
      return {
        type: 'delayed' as const,
        label: 'Delayed on Route',
        badgeClass: 'bg-amber-950/80 border-amber-500/60 text-amber-300',
        icon: <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />,
        detail: letter.delayReason || 'Inclement mountain storm / road skirmish delay',
      };
    }

    if (letter.remainingHours >= letter.estimatedDeliveryHours) {
      return {
        type: 'pending' as const,
        label: 'Pending Dispatch',
        badgeClass: 'bg-slate-800/90 border-slate-500/60 text-slate-300',
        icon: <Clock className="w-3.5 h-3.5 text-slate-300" />,
        detail: 'Carrier staging at courier depot · Saddling mounts',
      };
    }

    return {
      type: 'traveling' as const,
      label: 'Traveling',
      badgeClass: 'bg-cyan-950/80 border-cyan-500/60 text-cyan-300 animate-pulse',
      icon: <Wind className="w-3.5 h-3.5 text-cyan-400" />,
      detail: `${letter.remainingHours}h remaining of ${letter.estimatedDeliveryHours}h transit`,
    };
  };

  // Filtered Mail for History View
  const filteredMail = allMailLetters.filter((letter) => {
    const statusInfo = getMailDeliveryStatus(letter);

    if (mailFilter === 'active' && statusInfo.type === 'delivered') return false;
    if (mailFilter === 'completed' && statusInfo.type !== 'delivered') return false;
    if (mailFilter === 'cargo' && !letter.attachedGold && !letter.attachedItemName) return false;

    if (mailRecipientFilter !== 'all') {
      if (letter.recipientCharacterId !== 'all' && letter.recipientCharacterId !== mailRecipientFilter) {
        return false;
      }
    }

    if (mailSearchQuery.trim()) {
      const q = mailSearchQuery.toLowerCase();
      const matchSubject = letter.subject.toLowerCase().includes(q);
      const matchSender = letter.senderName.toLowerCase().includes(q);
      const matchRecipient = letter.recipientName.toLowerCase().includes(q);
      const matchBody = letter.body.toLowerCase().includes(q);
      const matchItem = letter.attachedItemName?.toLowerCase().includes(q);
      if (!matchSubject && !matchSender && !matchRecipient && !matchBody && !matchItem) {
        return false;
      }
    }

    return true;
  });

  // Time Advancement
  const handleAdvanceHours = async (hours: number, e: React.MouseEvent) => {
    triggerBurst(e.clientX, e.clientY, { count: 14, spread: 40 });
    let newlyDelivered = 0;
    const updated = allMailLetters.map((l) => {
      if (l.status === 'delivered' || l.status === 'read' || l.remainingHours === 0) return l;
      const nextRemaining = Math.max(0, l.remainingHours - hours);
      if (nextRemaining === 0) {
        newlyDelivered++;
        return {
          ...l,
          remainingHours: 0,
          status: 'delivered' as const,
          deliveredDate: 'Just arrived at camp / estate address',
        };
      }
      return {
        ...l,
        remainingHours: nextRemaining,
      };
    });

    await saveCampaign({ mailLetters: updated });
    if (newlyDelivered > 0) {
      showToast(`⏩ Time advanced +${hours}h! ${newlyDelivered} courier parcel(s) arrived at their destination!`);
    } else {
      showToast(`⏩ Advanced carrier travel by +${hours} hours.`);
    }
  };

  // Instant Deliver All
  const handleDeliverAll = async (e: React.MouseEvent) => {
    triggerBurst(e.clientX, e.clientY, { count: 24, colors: ['#10b981', '#38bdf8', '#ffffff'] });
    const updated = allMailLetters.map((l) => ({
      ...l,
      remainingHours: 0,
      status: (l.status === 'read' ? 'read' : 'delivered') as MailLetter['status'],
      deliveredDate: 'Delivered by urgent courier summon',
    }));
    await saveCampaign({ mailLetters: updated });
    showToast('⚡ All traveling couriers have arrived at their destination!');
  };

  // Claim Gold from Mail
  const handleClaimGold = async (letter: MailLetter, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!letter.attachedGold || letter.attachedGoldClaimed) return;
    triggerBurst(e.clientX, e.clientY, { count: 20, colors: ['#ffd700', '#f59e0b', '#ffffff'] });

    const recipient = characters.find(c => c.id === letter.recipientCharacterId) || characters[0];
    if (recipient) {
      const updatedChars = characters.map(c => {
        if (c.id === recipient.id) {
          return {
            ...c,
            wallet: {
              ...c.wallet,
              goldGears: (c.wallet?.goldGears || 0) + letter.attachedGold!,
            },
          };
        }
        return c;
      });
      await saveCharacters(updatedChars);
    }

    const updatedMail = allMailLetters.map(l => l.id === letter.id ? { ...l, attachedGoldClaimed: true } : l);
    await saveCampaign({ mailLetters: updatedMail });
    if (selectedLetter?.id === letter.id) {
      setSelectedLetter({ ...selectedLetter, attachedGoldClaimed: true });
    }
    showToast(`⚙️ Claimed ${letter.attachedGold} Gold Gears for ${recipient?.name || 'Party'}!`);
  };

  // Claim Item from Mail
  const handleClaimItem = async (letter: MailLetter, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!letter.attachedItemName || letter.attachedItemClaimed) return;
    triggerBurst(e.clientX, e.clientY, { count: 24, colors: ['#a855f7', '#38bdf8', '#ffffff'] });

    const recipient = characters.find(c => c.id === letter.recipientCharacterId) || characters[0];
    if (recipient) {
      const updatedChars = characters.map(c => {
        if (c.id === recipient.id) {
          return {
            ...c,
            inventory: [...(c.inventory || []), letter.attachedItemName!],
          };
        }
        return c;
      });
      await saveCharacters(updatedChars);
    }

    const updatedMail = allMailLetters.map(l => l.id === letter.id ? { ...l, attachedItemClaimed: true } : l);
    await saveCampaign({ mailLetters: updatedMail });
    if (selectedLetter?.id === letter.id) {
      setSelectedLetter({ ...selectedLetter, attachedItemClaimed: true });
    }
    showToast(`🎁 Added "${letter.attachedItemName}" to ${recipient?.name || 'Party'}'s inventory!`);
  };

  // Dispatch New Courier Mail or Parcel
  const handleDispatchMail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dispatchSubject.trim() || !dispatchBody.trim()) {
      showToast('Please provide both a subject and message body.');
      return;
    }

    let senderName = 'Piltover Council & Trifarix Envoy';
    let senderRole: MailLetter['senderRole'] = 'DM / Crown';
    let senderChar = null;

    if (dispatchSenderType === 'character') {
      senderChar = characters.find(c => c.id === dispatchSenderCharId) || characters[0];
      if (senderChar) {
        senderName = `${senderChar.name} (${senderChar.className})`;
        senderRole = 'Player';
      }
    }

    const expressSurcharge = dispatchIsExpress ? 15 : 0;
    const totalGoldToDeduct = (dispatchGold || 0) + expressSurcharge;

    if (senderChar && totalGoldToDeduct > 0) {
      const currentGold = senderChar.wallet?.goldGears || 0;
      if (currentGold < totalGoldToDeduct) {
        showToast(`Insufficient Gold Gears! Need ${totalGoldToDeduct} GG (including ${expressSurcharge} GG express fee), but only have ${currentGold} GG.`);
        return;
      }

      // Deduct gold & attached item from sender
      const updatedChars = characters.map(c => {
        if (c.id === senderChar!.id) {
          let updatedInv = [...(c.inventory || [])];
          if (dispatchItemName && updatedInv.includes(dispatchItemName)) {
            const idx = updatedInv.indexOf(dispatchItemName);
            updatedInv.splice(idx, 1);
          }
          return {
            ...c,
            wallet: {
              ...c.wallet,
              goldGears: currentGold - totalGoldToDeduct,
            },
            inventory: updatedInv,
          };
        }
        return c;
      });
      await saveCharacters(updatedChars);
    }

    // Determine Recipient & Estate status
    let recipientName = 'The Adventuring Company';
    let hasEstate = false;
    if (dispatchRecipientId === 'all') {
      recipientName = 'The Entire Adventuring Company';
      hasEstate = characters.some(c => c.estates && c.estates.length > 0);
    } else {
      const targetChar = characters.find(c => c.id === dispatchRecipientId);
      if (targetChar) {
        recipientName = targetChar.name;
        hasEstate = !!(targetChar.estates && targetChar.estates.length > 0);
      }
    }

    // Realistic travel duration:
    // Without an estate, couriers must search roads and wilderness camps -> takes 2x as long (48h vs 24h)!
    let baseHours = hasEstate ? 24 : 48;
    if (dispatchIsExpress) {
      baseHours = Math.max(6, Math.round(baseHours / 2)); // Express cuts transit time in half!
    }

    // Dynamic Road incidents & delays
    const roll = Math.random();
    let status: MailLetter['status'] = 'in_transit';
    let delayReason: string | undefined = undefined;
    let actualHours = baseHours;
    const roadIncidentLog: string[] = [
      `Dispatch stamped and sealed at courier depot. Carrier mounted on ${dispatchCourierMount}.`,
      hasEstate 
        ? 'Target address verified: Direct delivery to registered estate courtyard.' 
        : 'No estate recorded: Carrier tasked with scouring roadside inns, taverns, and frontier camps (takes 2x travel time).',
    ];

    if (dispatchIsExpress) {
      roadIncidentLog.push('⚡ Express Dispatch engaged: Mounted animal pushed to maximum gallop at double speed.');
    }

    if (roll < 0.22) {
      actualHours += 12;
      status = 'delayed_weather';
      delayReason = 'Mountain blizzard and mudslide closed high passes (+12h delay)';
      roadIncidentLog.push('⚠️ Day 1: Gale-force blizzards in the pass forced carrier to take refuge at Wayfarer\'s Rest (+12h delay).');
    } else if (roll < 0.40) {
      actualHours += 16;
      status = 'delayed_road';
      delayReason = 'Bandit raid on caravan; outrider took wilderness detour (+16h delay)';
      roadIncidentLog.push('⚔️ Day 2: Highway cutpurses ambushed the courier convoy; carrier navigated treacherous deer trails to evade capture (+16h delay).');
    } else if (roll < 0.58) {
      actualHours = Math.max(4, actualHours - 6);
      status = 'arrived_early';
      roadIncidentLog.push('✨ Perfect canyon tailwinds and freshly cleared trade roads allowed carrier to make incredible time (-6h early arrival)!');
    } else {
      roadIncidentLog.push('Road conditions optimal. Carrier making steady overland progress.');
    }

    const newLetter: MailLetter = {
      id: `mail-${Date.now()}`,
      senderName,
      senderRole,
      senderCharacterId: senderChar ? senderChar.id : undefined,
      recipientCharacterId: dispatchRecipientId,
      recipientName,
      subject: dispatchSubject.trim(),
      body: dispatchBody.trim(),
      sealType: 'Wax Seal',
      attachedGold: dispatchGold > 0 ? dispatchGold : undefined,
      attachedItemName: dispatchItemName.trim() || undefined,
      attachedGoldClaimed: false,
      attachedItemClaimed: false,
      sentAt: 'Just now',
      estimatedDeliveryHours: actualHours,
      remainingHours: actualHours,
      status,
      isExpress: dispatchIsExpress,
      hasEstate,
      delayReason,
      courierType: dispatchCourierMount,
      waxSealEmblem: dispatchWaxEmblem,
      waxSealColor: dispatchWaxColor,
      stationeryParchment: dispatchStationery,
      roadIncidentLog,
    };

    const updated = [newLetter, ...allMailLetters];
    await saveCampaign({ mailLetters: updated });

    setIsDispatchModalOpen(false);
    setDispatchSubject('');
    setDispatchBody('');
    setDispatchGold(0);
    setDispatchItemName('');
    showToast(`✉️ Courier parcel dispatched! Travelling via ${dispatchCourierMount} (${actualHours}h estimated transit).`);
  };

  // Thieves' Cant / Runic cipher transform
  const encodeThievesCant = (text: string) => {
    const cantDict: Record<string, string> = {
      attack: 'strike the bell',
      guard: 'whistle-bird',
      gold: 'yellow leaf',
      dm: 'the overseer',
      steal: 'lighten the pouch',
      trap: 'snare-knot',
      kill: 'snuff the wick',
      run: 'take to the tiles',
      magic: 'blue haze',
      poison: 'spicy draught',
      door: 'the hatch',
      ambush: 'shadow-pounce',
      chest: 'iron box',
      key: 'pick-bone',
    };
    let result = text;
    for (const [plain, cant] of Object.entries(cantDict)) {
      const reg = new RegExp(`\\b${plain}\\b`, 'gi');
      result = result.replace(reg, `[${cant.toUpperCase()}]`);
    }
    return result;
  };

  const handleSendWhisper = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim()) {
      showToast('Please write a secret message.');
      return;
    }

    const sender = characters.find(c => c.id === senderCharId) || { name: 'Anonymous Rogue' };
    let recipientName = 'Entire Party (DM Blind)';
    if (recipientId !== 'party_conclave') {
      const targetChar = characters.find(c => c.id === recipientId);
      if (targetChar) recipientName = targetChar.name;
    }

    const newWhisper: SecretWhisper = {
      id: `whisper-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
      senderCharacterId: senderCharId,
      senderName: sender.name,
      recipientId,
      recipientName,
      subject: subject.trim() || 'Clandestine Note',
      content: content.trim(),
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) + ' · ' + new Date().toLocaleDateString([], { month: 'short', day: 'numeric' }),
      isDmHidden: true,
    };

    const updated = [newWhisper, ...secretWhispers];
    await saveCampaign({ secretWhispers: updated });

    setSubject('');
    setContent('');
    setActiveTab('inbox');
    triggerBurst(window.innerWidth / 2, 200, { count: 14, spread: 45, colors: ['#9333ea', '#3b82f6', '#10b981'] });
    showToast(`🤫 Secret whisper sent to ${recipientName}! (Concealed from DM)`);
  };

  const handleBurnWhisper = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    triggerBurst(e.clientX, e.clientY, { count: 18, spread: 55, colors: ['#f97316', '#ef4444', '#fbbf24'] });
    const updated = secretWhispers.filter(w => w.id !== id);
    await saveCampaign({ secretWhispers: updated });
    showToast('🔥 Secret parchment incinerated to ashes!');
  };

  const applyTacticalTemplate = (titleText: string, bodyText: string) => {
    setSubject(titleText);
    setContent(bodyText);
    showToast('Tactical template loaded!');
  };

  const filteredWhispers = secretWhispers.filter(w => {
    if (filterRecipient === 'all') return true;
    if (filterRecipient === 'party') return w.recipientId === 'party_conclave';
    return w.recipientId === filterRecipient || w.senderCharacterId === filterRecipient;
  });

  return (
    <div className="space-y-4 animate-fade-in pb-16" id="section-whispers">
      {/* Top D&D Beyond / Silver Themed Header Banner */}
      <div className="bg-[var(--bg-elev-2)] border-2 border-slate-700/80 rounded-2xl p-4 sm:p-6 shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-80 h-80 bg-slate-400/5 rounded-full blur-3xl pointer-events-none -mr-16 -mt-16"></div>

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-slate-800/90 border border-slate-600/70 text-slate-200 flex items-center gap-1.5 shadow-sm">
                <Mail className="w-3.5 h-3.5 text-slate-300" />
                <span>COURIER POST & CLANDESTINE CHANNELS</span>
              </span>
              <span className="text-xs text-[var(--parchment-dim)] font-mono">
                Realistic Travel Times · Animal Mounts · Estate Addresses
              </span>
            </div>

            <div className="flex items-center gap-3 pt-1">
              <img
                src="/assets/aistudio/1793392951338_70334b29.jpg"
                alt="Secret Whispers and Courier Mail"
                className="w-12 h-12 rounded-full object-cover border-2 border-slate-400/70 shadow-[0_0_12px_rgba(255,255,255,0.1)] shrink-0"
              />
              <div>
                <h2 className="font-display font-black text-xl sm:text-3xl text-white tracking-wide">
                  Courier Mail & Whispers
                </h2>
                <p className="text-xs text-[var(--parchment-dim)] max-w-2xl leading-relaxed mt-0.5">
                  Track courier transit across Runeterra, inspect completed delivery archives, or exchange clandestine DM-blind tactical player notes.
                </p>
              </div>
            </div>
          </div>

          {/* Navigation Tabs */}
          <div className="flex items-center gap-2 shrink-0 flex-wrap">
            <button
              onClick={() => setActiveTab('mail_history')}
              className={`px-3.5 py-2 rounded-xl text-xs font-display uppercase tracking-wider transition-all flex items-center gap-2 ${
                activeTab === 'mail_history'
                  ? 'bg-slate-200 text-slate-950 font-bold shadow-lg shadow-white/10'
                  : 'bg-[var(--bg)] border border-[var(--line)] text-[var(--parchment-dim)] hover:text-white'
              }`}
            >
              <History className="w-4 h-4 text-cyan-400" />
              <span>Courier Mail History ({allMailLetters.length})</span>
              {activeDeliveries.length > 0 && (
                <span className="px-1.5 py-0.5 bg-cyan-600 text-white rounded-full text-[10px] font-mono">
                  {activeDeliveries.length} active
                </span>
              )}
            </button>

            <button
              onClick={() => setActiveTab('inbox')}
              className={`px-3.5 py-2 rounded-xl text-xs font-display uppercase tracking-wider transition-all flex items-center gap-2 ${
                activeTab === 'inbox'
                  ? 'bg-purple-600 text-white font-bold shadow-lg shadow-purple-600/30'
                  : 'bg-[var(--bg)] border border-[var(--line)] text-[var(--parchment-dim)] hover:text-white'
              }`}
            >
              <MessageSquare className="w-4 h-4 text-purple-300" />
              <span>Player Whispers ({secretWhispers.length})</span>
            </button>

            <button
              onClick={() => setActiveTab('compose')}
              className={`px-3.5 py-2 rounded-xl text-xs font-display uppercase tracking-wider transition-all flex items-center gap-2 ${
                activeTab === 'compose'
                  ? 'bg-gradient-to-r from-amber-600 to-amber-500 text-white font-bold shadow-lg shadow-amber-600/30'
                  : 'bg-[var(--bg)] border border-[var(--line)] text-[var(--parchment-dim)] hover:text-white'
              }`}
            >
              <Feather className="w-4 h-4 text-amber-300" />
              <span>+ Pen Whisper</span>
            </button>
          </div>
        </div>
      </div>

      {/* DM Mode Confidentiality Notice */}
      {dmUnlocked && (
        <div className="bg-slate-900/90 border border-slate-600/60 rounded-xl p-3.5 flex items-center gap-3 text-xs text-slate-200 shadow-md">
          <ShieldAlert className="w-5 h-5 text-slate-200 shrink-0" />
          <div className="flex-1">
            <span className="font-bold block text-white">Dungeon Master Postmaster Authority Active</span>
            <p className="text-[11px] text-slate-300 mt-0.5">
              You can monitor postal transit across the realm, adjust courier travel times, and inspect delivered parcels. Player secret whispers remain honored in-character.
            </p>
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* VIEW: COURIER MAIL HISTORY & LIVE STATUS INDICATOR           */}
      {/* ============================================================ */}
      {activeTab === 'mail_history' && (
        <div className="space-y-4">
          {/* Quick Stats Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3 bg-[var(--bg-elev-2)] border border-[var(--line)] rounded-xl">
              <span className="text-[10px] font-mono uppercase text-[var(--parchment-dim)] block">Total Dispatches</span>
              <div className="flex items-center justify-between mt-1">
                <span className="font-display font-bold text-xl text-white">{allMailLetters.length}</span>
                <Mail className="w-4 h-4 text-slate-400" />
              </div>
            </div>

            <div className="p-3 bg-[var(--bg-elev-2)] border border-cyan-500/30 rounded-xl">
              <span className="text-[10px] font-mono uppercase text-cyan-300 block">Traveling / Active</span>
              <div className="flex items-center justify-between mt-1">
                <span className="font-display font-bold text-xl text-cyan-400">{activeDeliveries.length}</span>
                <Wind className="w-4 h-4 text-cyan-400 animate-pulse" />
              </div>
            </div>

            <div className="p-3 bg-[var(--bg-elev-2)] border border-emerald-500/30 rounded-xl">
              <span className="text-[10px] font-mono uppercase text-emerald-300 block">Delivered & Stored</span>
              <div className="flex items-center justify-between mt-1">
                <span className="font-display font-bold text-xl text-emerald-400">{completedDeliveries.length}</span>
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              </div>
            </div>

            <div className="p-3 bg-[var(--bg-elev-2)] border border-amber-500/30 rounded-xl">
              <span className="text-[10px] font-mono uppercase text-amber-300 block">Cargo & Valuables</span>
              <div className="flex items-center justify-between mt-1">
                <span className="font-display font-bold text-xl text-amber-400">
                  {allMailLetters.filter(l => l.attachedGold || l.attachedItemName).length}
                </span>
                <Coins className="w-4 h-4 text-amber-400" />
              </div>
            </div>
          </div>

          {/* Time Advancement & Simulation Bar */}
          <div className="p-3.5 bg-[var(--bg-elev-2)] border border-slate-700/70 rounded-xl flex flex-col md:flex-row items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-cyan-950/80 border border-cyan-500/40 flex items-center justify-center shrink-0">
                <Compass className="w-4 h-4 text-cyan-400" />
              </div>
              <div>
                <span className="font-bold text-white block">Realm Transit Dynamics</span>
                <span className="text-[11px] text-[var(--parchment-dim)]">
                  Estates receive mail 2x faster than nomadic wanderers. Express beasts travel at double speed.
                </span>
              </div>
            </div>

            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-[10px] font-mono uppercase text-slate-400 mr-1">Advance Travel:</span>
              <button
                type="button"
                onClick={(e) => handleAdvanceHours(6, e)}
                className="px-2.5 py-1 text-[11px] font-mono rounded bg-slate-800 border border-slate-600 text-slate-200 hover:text-white hover:border-slate-400 transition-colors"
                title="Advance courier travel by 6 hours"
              >
                +6h
              </button>
              <button
                type="button"
                onClick={(e) => handleAdvanceHours(12, e)}
                className="px-2.5 py-1 text-[11px] font-mono rounded bg-slate-800 border border-slate-600 text-slate-200 hover:text-white hover:border-slate-400 transition-colors"
                title="Advance courier travel by 12 hours"
              >
                +12h
              </button>
              <button
                type="button"
                onClick={(e) => handleAdvanceHours(24, e)}
                className="px-2.5 py-1 text-[11px] font-mono rounded bg-slate-800 border border-slate-600 text-slate-200 hover:text-white hover:border-slate-400 transition-colors"
                title="Advance courier travel by 1 day"
              >
                +24h (1 Day)
              </button>
              {activeDeliveries.length > 0 && (
                <button
                  type="button"
                  onClick={handleDeliverAll}
                  className="px-2.5 py-1 text-[11px] font-mono rounded bg-emerald-950/80 border border-emerald-500/60 text-emerald-300 hover:bg-emerald-900/80 flex items-center gap-1 transition-colors"
                  title="Instantly deliver all active mail"
                >
                  <Zap className="w-3 h-3 text-emerald-400" />
                  <span>Deliver All</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setIsDispatchModalOpen(true)}
                className="px-3 py-1 text-[11px] font-mono font-bold rounded-lg bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 flex items-center gap-1.5 shadow-md transition-all ml-1"
              >
                <Send className="w-3.5 h-3.5 text-slate-950" />
                <span>+ Dispatch Courier Parcel</span>
              </button>
            </div>
          </div>

          {/* Filter & Search Bar */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 bg-[var(--bg-elev-2)] p-3 rounded-xl border border-[var(--line)]">
            <div className="flex items-center gap-1.5 overflow-x-auto text-xs font-mono">
              <button
                onClick={() => setMailFilter('all')}
                className={`px-3 py-1 rounded-lg transition-colors whitespace-nowrap ${
                  mailFilter === 'all'
                    ? 'bg-slate-200 text-slate-950 font-bold'
                    : 'bg-[var(--bg)] text-[var(--parchment-dim)] border border-[var(--line)] hover:text-white'
                }`}
              >
                All Letters ({allMailLetters.length})
              </button>

              <button
                onClick={() => setMailFilter('active')}
                className={`px-3 py-1 rounded-lg transition-colors whitespace-nowrap flex items-center gap-1.5 ${
                  mailFilter === 'active'
                    ? 'bg-cyan-500 text-slate-950 font-bold'
                    : 'bg-[var(--bg)] text-[var(--parchment-dim)] border border-[var(--line)] hover:text-white'
                }`}
              >
                <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-ping"></span>
                <span>Active ({activeDeliveries.length})</span>
              </button>

              <button
                onClick={() => setMailFilter('completed')}
                className={`px-3 py-1 rounded-lg transition-colors whitespace-nowrap ${
                  mailFilter === 'completed'
                    ? 'bg-emerald-500 text-slate-950 font-bold'
                    : 'bg-[var(--bg)] text-[var(--parchment-dim)] border border-[var(--line)] hover:text-white'
                }`}
              >
                Delivered ({completedDeliveries.length})
              </button>

              <button
                onClick={() => setMailFilter('cargo')}
                className={`px-3 py-1 rounded-lg transition-colors whitespace-nowrap ${
                  mailFilter === 'cargo'
                    ? 'bg-amber-500 text-slate-950 font-bold'
                    : 'bg-[var(--bg)] text-[var(--parchment-dim)] border border-[var(--line)] hover:text-white'
                }`}
              >
                🪙 With Cargo
              </button>
            </div>

            <div className="flex items-center gap-2">
              <select
                value={mailRecipientFilter}
                onChange={(e) => setMailRecipientFilter(e.target.value)}
                className="bg-[var(--bg)] border border-[var(--line)] text-xs p-1.5 rounded-lg text-[var(--parchment)] focus:border-slate-400 focus:outline-none"
              >
                <option value="all">All Recipients</option>
                <option value="all_party">Entire Company</option>
                {characters.map(c => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>

              <div className="relative min-w-[140px] sm:min-w-[180px]">
                <Search className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-[var(--parchment-dim)]" />
                <input
                  type="text"
                  value={mailSearchQuery}
                  onChange={(e) => setMailSearchQuery(e.target.value)}
                  placeholder="Search dispatches..."
                  className="w-full bg-[var(--bg)] border border-[var(--line)] text-xs pl-8 pr-2.5 py-1.5 rounded-lg text-[var(--parchment)] focus:border-slate-400 focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* ========================================================= */}
          {/* 1. ACTIVE DELIVERIES BOARD (PENDING / TRAVELING / DELAYED) */}
          {/* ========================================================= */}
          {(mailFilter === 'all' || mailFilter === 'active') && activeDeliveries.length > 0 && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between border-b border-cyan-500/30 pb-1.5">
                <div className="flex items-center gap-2 text-xs font-mono font-bold text-cyan-300 uppercase tracking-wider">
                  <Wind className="w-4 h-4 text-cyan-400 animate-spin" style={{ animationDuration: '4s' }} />
                  <span>Active Courier Dispatches & Live Route Tracking ({activeDeliveries.length})</span>
                </div>
                <span className="text-[10px] font-mono text-[var(--parchment-dim)]">Real-time status indicators</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {activeDeliveries.map((letter) => {
                  const statusInfo = getMailDeliveryStatus(letter);
                  const travelProgress = Math.min(100, Math.max(0, 
                    Math.round(((letter.estimatedDeliveryHours - letter.remainingHours) / letter.estimatedDeliveryHours) * 100)
                  ));

                  return (
                    <div
                      key={letter.id}
                      onClick={() => setSelectedLetter(letter)}
                      className="bg-[var(--bg-elev-2)] border-2 border-cyan-500/40 hover:border-cyan-400/80 rounded-xl p-4 space-y-3 cursor-pointer transition-all shadow-lg hover:shadow-cyan-950/50 group relative overflow-hidden"
                    >
                      {/* Top Header & Status Indicator */}
                      <div className="flex items-start justify-between gap-2">
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold border flex items-center gap-1 ${statusInfo.badgeClass}`}>
                              {statusInfo.icon}
                              <span>{statusInfo.label}</span>
                            </span>
                            {letter.isExpress && (
                              <span className="px-1.5 py-0.5 rounded text-[9px] font-mono font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40">
                                ⚡ Express Animal Mount
                              </span>
                            )}
                          </div>
                          <h4 className="font-display font-bold text-sm text-white group-hover:text-cyan-300 transition-colors pt-1">
                            {letter.subject}
                          </h4>
                        </div>

                        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700 shrink-0">
                          {letter.sealType}
                        </span>
                      </div>

                      {/* Travel Progress Bar */}
                      <div className="space-y-1 bg-slate-950/70 p-2.5 rounded-lg border border-slate-800">
                        <div className="flex justify-between items-center text-[10px] font-mono text-slate-300">
                          <span className="flex items-center gap-1 text-cyan-300">
                            <Clock className="w-3 h-3" />
                            <span>{letter.remainingHours}h remaining of {letter.estimatedDeliveryHours}h</span>
                          </span>
                          <span className="font-bold text-white">{travelProgress}% completed</span>
                        </div>
                        <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-gradient-to-r from-cyan-600 via-sky-400 to-emerald-400 rounded-full transition-all duration-500"
                            style={{ width: `${travelProgress}%` }}
                          />
                        </div>
                        <div className="flex justify-between items-center text-[9px] font-mono text-[var(--parchment-dim)] pt-0.5">
                          <span>Origin Depot</span>
                          <span className="text-cyan-400 font-bold">{letter.courierType}</span>
                          <span>Destination</span>
                        </div>
                      </div>

                      {/* Delay Warning or Estate Delivery Note */}
                      {letter.delayReason && (
                        <div className="p-2 bg-amber-950/40 border border-amber-500/40 rounded-lg text-[10px] font-mono text-amber-300 flex items-center gap-2">
                          <AlertTriangle className="w-3.5 h-3.5 shrink-0 text-amber-400" />
                          <span>{letter.delayReason}</span>
                        </div>
                      )}

                      {/* Footer Details */}
                      <div className="flex items-center justify-between pt-1 border-t border-[var(--line)] text-[10px] font-mono text-[var(--parchment-dim)]">
                        <div>
                          <span>From </span>
                          <strong className="text-white">{letter.senderName}</strong>
                          <span> &bull; To </span>
                          <strong className="text-white">{letter.recipientName}</strong>
                        </div>

                        <div className="flex items-center gap-1 text-cyan-300 group-hover:translate-x-0.5 transition-transform">
                          <span>Inspect</span>
                          <ChevronRight className="w-3 h-3" />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* ========================================================= */}
          {/* 2. COMPLETED DELIVERIES ARCHIVE & HISTORY LOG             */}
          {/* ========================================================= */}
          {(mailFilter === 'all' || mailFilter === 'completed' || mailFilter === 'cargo') && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between border-b border-emerald-500/30 pb-1.5 pt-2">
                <div className="flex items-center gap-2 text-xs font-mono font-bold text-emerald-300 uppercase tracking-wider">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  <span>Completed Delivery Archive ({completedDeliveries.length})</span>
                </div>
                <span className="text-[10px] font-mono text-[var(--parchment-dim)]">Delivered & verified dispatches</span>
              </div>

              {filteredMail.length === 0 ? (
                <div className="bg-[var(--bg-elev-2)] border border-dashed border-[var(--line)] rounded-2xl p-8 text-center space-y-2">
                  <Mail className="w-8 h-8 text-[var(--parchment-dim)] mx-auto opacity-50" />
                  <h4 className="font-display font-bold text-sm text-[var(--parchment)]">
                    No Matching Courier Deliveries
                  </h4>
                  <p className="text-xs text-[var(--parchment-dim)] max-w-sm mx-auto">
                    No mail matches the current filter criteria. Use the quick advance buttons above to simulate courier arrival.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {filteredMail
                    .filter((l) => getMailDeliveryStatus(l).type === 'delivered')
                    .map((letter) => {
                      const statusInfo = getMailDeliveryStatus(letter);
                      const isDelivered = statusInfo.type === 'delivered';

                      return (
                        <div
                          key={letter.id}
                          className="bg-[var(--bg-elev-2)] border border-slate-700/70 hover:border-slate-500 rounded-xl p-4 space-y-3 transition-all shadow-md group"
                        >
                          {/* Letter Header Bar */}
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[var(--line)] pb-2.5">
                            <div className="space-y-1">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold border flex items-center gap-1 ${statusInfo.badgeClass}`}>
                                  {statusInfo.icon}
                                  <span>{statusInfo.label}</span>
                                </span>

                                <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-slate-800 text-slate-300 border border-slate-700">
                                  {letter.sealType}
                                </span>

                                {letter.hasEstate ? (
                                  <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-indigo-950/60 text-indigo-300 border border-indigo-500/40 flex items-center gap-1">
                                    <Building2 className="w-3 h-3" />
                                    <span>Estate Address</span>
                                  </span>
                                ) : (
                                  <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-amber-950/60 text-amber-300 border border-amber-500/40 flex items-center gap-1">
                                    <MapPin className="w-3 h-3" />
                                    <span>Nomadic Camp (2x Transit)</span>
                                  </span>
                                )}

                                {letter.isExpress && (
                                  <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-amber-500/20 text-amber-300 border border-amber-500/40">
                                    ⚡ Express Mount
                                  </span>
                                )}
                              </div>

                              <h3 className="font-display font-bold text-base text-white group-hover:text-slate-200 transition-colors">
                                {letter.subject}
                              </h3>
                            </div>

                            {/* Timestamp & Courier Info */}
                            <div className="text-right text-[11px] font-mono text-[var(--parchment-dim)] shrink-0">
                              <span className="block text-slate-200">{letter.deliveredDate || letter.sentAt}</span>
                              <span className="text-[10px] text-slate-400">Carrier: {letter.courierType}</span>
                            </div>
                          </div>

                          {/* Sender & Recipient Strip */}
                          <div className="flex items-center justify-between text-xs font-mono text-[var(--parchment-dim)] flex-wrap gap-2">
                            <div>
                              <span>From: </span>
                              <strong className="text-white">{letter.senderName}</strong>
                              <span className="text-[10px] text-slate-400"> ({letter.senderRole})</span>
                            </div>
                            <div className="flex items-center gap-1.5">
                              <ArrowRight className="w-3.5 h-3.5 text-slate-500" />
                              <span>Recipient: </span>
                              <strong className="text-white">{letter.recipientName}</strong>
                            </div>
                          </div>

                          {/* Excerpt Body */}
                          <div className="p-3 bg-[var(--bg)]/90 rounded-lg border border-[var(--line)] text-xs text-slate-300 leading-relaxed font-serif">
                            <p className="line-clamp-2 italic">&ldquo;{letter.body}&rdquo;</p>
                          </div>

                          {/* Attached Cargo & Action Bar */}
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-1 border-t border-[var(--line)]">
                            {/* Cargo Badges & Claims */}
                            <div className="flex items-center gap-2 flex-wrap">
                              {letter.attachedGold !== undefined && letter.attachedGold > 0 && (
                                <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-950/40 border border-amber-500/40 text-xs font-mono text-amber-300">
                                  <Coins className="w-3.5 h-3.5 text-amber-400" />
                                  <span>{letter.attachedGold} Gold</span>
                                  {isDelivered && (
                                    letter.attachedGoldClaimed ? (
                                      <span className="text-[9px] px-1.5 py-0.5 rounded bg-emerald-950 text-emerald-400 border border-emerald-500/40 ml-1">
                                        Claimed ✓
                                      </span>
                                    ) : (
                                      <button
                                        type="button"
                                        onClick={(e) => handleClaimGold(letter, e)}
                                        className="ml-1 px-2 py-0.5 text-[10px] font-bold rounded bg-amber-500 hover:bg-amber-400 text-slate-950 transition-colors"
                                      >
                                        Claim Gold
                                      </button>
                                    )
                                  )}
                                </div>
                              )}

                              {letter.attachedItemName && (
                                <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-purple-950/40 border border-purple-500/40 text-xs font-mono text-purple-300">
                                  <Package className="w-3.5 h-3.5 text-purple-400" />
                                  <span>{letter.attachedItemName}</span>
                                  {isDelivered && (
                                    letter.attachedItemClaimed ? (
                                      <span className="text-[9px] px-1.5 py-0.5 rounded bg-emerald-950 text-emerald-400 border border-emerald-500/40 ml-1">
                                        Claimed ✓
                                      </span>
                                    ) : (
                                      <button
                                        type="button"
                                        onClick={(e) => handleClaimItem(letter, e)}
                                        className="ml-1 px-2 py-0.5 text-[10px] font-bold rounded bg-purple-500 hover:bg-purple-400 text-white transition-colors"
                                      >
                                        Claim Item
                                      </button>
                                    )
                                  )}
                                </div>
                              )}
                            </div>

                            {/* View Full Letter Button */}
                            <button
                              type="button"
                              onClick={() => setSelectedLetter(letter)}
                              className="btn text-xs py-1.5 px-3 flex items-center justify-center gap-1.5 border border-slate-600 text-slate-200 hover:text-white hover:border-slate-400"
                            >
                              <Feather className="w-3.5 h-3.5 text-slate-300" />
                              <span>Read Parchment & Log</span>
                            </button>
                          </div>
                        </div>
                      );
                    })}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* ============================================================ */}
      {/* VIEW: COMPOSE SECRET WHISPER                                 */}
      {/* ============================================================ */}
      {activeTab === 'compose' && (
        <form onSubmit={handleSendWhisper} className="bg-[var(--bg-elev-2)] border border-[var(--line)] rounded-2xl p-4 sm:p-6 shadow-xl space-y-4">
          <div className="flex justify-between items-center border-b border-[var(--line)] pb-3">
            <div className="flex items-center gap-2 font-display font-bold text-sm text-slate-100 uppercase tracking-wider">
              <Feather className="w-4 h-4 text-amber-400" />
              <span>Pen a Secret Clandestine Note</span>
            </div>
            <span className="text-[10px] font-mono text-[var(--parchment-dim)]">
              🔒 Encrypted from the DM Screen
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-mono uppercase text-[var(--parchment-dim)] mb-1">
                From Adventurer
              </label>
              <select
                value={senderCharId}
                onChange={(e) => setSenderCharId(e.target.value)}
                className="w-full bg-[var(--bg)] border border-[var(--line)] text-xs p-2.5 rounded-lg text-[var(--parchment)] focus:border-slate-400 focus:outline-none"
              >
                {characters.map(c => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.className} Lv {c.level})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-mono uppercase text-[var(--parchment-dim)] mb-1">
                Send Secretly To
              </label>
              <select
                value={recipientId}
                onChange={(e) => setRecipientId(e.target.value)}
                className="w-full bg-[var(--bg)] border border-[var(--line)] text-xs p-2.5 rounded-lg text-[var(--parchment)] focus:border-slate-400 focus:outline-none"
              >
                <option value="party_conclave">👥 Entire Party (Secret from DM)</option>
                {characters
                  .filter(c => c.id !== senderCharId)
                  .map(c => (
                    <option key={c.id} value={c.id}>
                      👤 {c.name} (Direct Private Whisper)
                    </option>
                  ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-mono uppercase text-[var(--parchment-dim)] mb-1">
              Whisper Subject / Tactic Code
            </label>
            <input
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="e.g. Code Black: Distract the merchant while I check the locked drawer"
              className="w-full bg-[var(--bg)] border border-[var(--line)] text-xs p-2.5 rounded-lg text-[var(--parchment)] focus:border-slate-400 focus:outline-none"
            />
          </div>

          {/* Tactical Fast-Fill Templates */}
          <div className="space-y-1.5">
            <span className="text-[10px] font-mono uppercase text-[var(--parchment-dim)] block">
              Quick Tactic Templates:
            </span>
            <div className="flex flex-wrap gap-1.5">
              {[
                { title: '🗡️ Flank & Focus', text: 'On my signal, rogue takes high ground. Wizards hold counterspell for their ritual caster.' },
                { title: '💎 Sleight of Hand', text: 'I am going to palm the glowing talisman during the parley. Keep their attention on the map!' },
                { title: '⚠️ Suspicious Host', text: 'The mayor lied about the vault key. Watch the exits and do not drink their spiced wine.' },
                { title: '🚪 Midnight Breakout', text: 'Wait until the second bell when the guards rotate. Meet behind the stable cistern.' },
              ].map(t => (
                <button
                  key={t.title}
                  type="button"
                  onClick={() => applyTacticalTemplate(t.title, t.text)}
                  className="px-2.5 py-1 text-[10px] font-mono rounded-lg bg-[var(--bg)] border border-[var(--line)] text-[var(--parchment-dim)] hover:text-white hover:border-slate-400 transition-colors"
                >
                  {t.title}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="flex justify-between items-center mb-1">
              <label className="block text-xs font-mono uppercase text-[var(--parchment-dim)]">
                Secret Message Body
              </label>
              <button
                type="button"
                onClick={() => setIsCipherMode(!isCipherMode)}
                className={`text-[10px] font-mono px-2 py-0.5 rounded border transition-colors flex items-center gap-1 ${
                  isCipherMode
                    ? 'bg-purple-950/80 border-purple-500 text-purple-300'
                    : 'bg-[var(--bg)] border-[var(--line)] text-[var(--parchment-dim)] hover:text-white'
                }`}
              >
                <KeyRound className="w-3 h-3" />
                <span>Thieves' Cant Cipher: {isCipherMode ? 'ON' : 'OFF'}</span>
              </button>
            </div>
            <textarea
              rows={4}
              required
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Write your secret plan or private note..."
              className="w-full bg-[var(--bg)] border border-[var(--line)] text-xs p-3 rounded-lg text-[var(--parchment)] focus:border-slate-400 focus:outline-none font-sans"
            />
            {isCipherMode && content && (
              <div className="p-2.5 bg-purple-950/30 border border-purple-500/40 rounded-lg text-[11px] font-mono text-purple-200 mt-1.5 space-y-0.5">
                <span className="text-[9px] uppercase tracking-wider text-purple-400 block font-bold">Thieves' Cant Preview:</span>
                <p>{encodeThievesCant(content)}</p>
              </div>
            )}
          </div>

          <div className="flex justify-between items-center pt-3 border-t border-[var(--line)]">
            <button
              type="button"
              onClick={() => setActiveTab('inbox')}
              className="btn text-xs py-2 px-4"
            >
              Cancel
            </button>

            <button
              type="submit"
              className="btn solid text-xs py-2 px-5 flex items-center gap-2 bg-gradient-to-r from-purple-700 via-purple-600 to-indigo-600 border-none shadow-lg text-white"
            >
              <Send className="w-4 h-4" />
              <span>Send Secret Whisper</span>
            </button>
          </div>
        </form>
      )}

      {/* ============================================================ */}
      {/* VIEW: INBOX & THREADS                                        */}
      {/* ============================================================ */}
      {activeTab === 'inbox' && (
        <div className="space-y-3">
          {/* Filter Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 bg-[var(--bg-elev-2)] p-3 rounded-xl border border-[var(--line)]">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-mono text-[var(--parchment-dim)]">Filter:</span>
              <button
                onClick={() => setFilterRecipient('all')}
                className={`px-3 py-1 rounded-lg text-xs font-mono transition-colors ${
                  filterRecipient === 'all'
                    ? 'bg-slate-200 text-slate-950 font-bold'
                    : 'bg-[var(--bg)] text-[var(--parchment-dim)] border border-[var(--line)] hover:text-white'
                }`}
              >
                All Missives ({secretWhispers.length})
              </button>
              <button
                onClick={() => setFilterRecipient('party')}
                className={`px-3 py-1 rounded-lg text-xs font-mono transition-colors ${
                  filterRecipient === 'party'
                    ? 'bg-slate-200 text-slate-950 font-bold'
                    : 'bg-[var(--bg)] text-[var(--parchment-dim)] border border-[var(--line)] hover:text-white'
                }`}
              >
                👥 Party Conclave
              </button>
            </div>

            <button
              type="button"
              onClick={() => setActiveTab('compose')}
              className="btn solid text-xs py-1.5 px-3 flex items-center gap-1.5"
            >
              <Feather className="w-3.5 h-3.5" />
              <span>Pen Whisper</span>
            </button>
          </div>

          {/* Empty State */}
          {filteredWhispers.length === 0 ? (
            <div className="bg-[var(--bg-elev-2)] border border-dashed border-[var(--line)] rounded-2xl p-10 text-center space-y-3">
              <EyeOff className="w-10 h-10 text-[var(--parchment-dim)] mx-auto opacity-50" />
              <h3 className="font-display font-bold text-base text-[var(--parchment)]">
                No Secret Whispers on the Parchment
              </h3>
              <p className="text-xs text-[var(--parchment-dim)] max-w-sm mx-auto leading-relaxed">
                No clandestine notes have been intercepted. Click &ldquo;Pen Whisper&rdquo; to send a covert tactical message to your fellow adventurers.
              </p>
              <button
                type="button"
                onClick={() => setActiveTab('compose')}
                className="btn text-xs py-2 px-4 inline-flex items-center gap-1.5"
              >
                <Feather className="w-3.5 h-3.5" />
                <span>Send First Secret Whisper</span>
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredWhispers.map((whisper) => {
                const isRevealed = !!revealedCiphers[whisper.id];
                return (
                  <div
                    key={whisper.id}
                    className="bg-[var(--bg-elev-2)] border border-purple-500/30 hover:border-purple-500/70 rounded-xl p-4 space-y-2.5 transition-all shadow-md group"
                  >
                    <div className="flex justify-between items-start gap-2 flex-wrap">
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-display font-bold text-sm text-slate-100">
                            {whisper.subject}
                          </span>
                          <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-purple-950/80 border border-purple-500/50 text-purple-300">
                            To: {whisper.recipientName}
                          </span>
                        </div>
                        <p className="text-[11px] font-mono text-[var(--parchment-dim)]">
                          From <strong className="text-[var(--parchment)]">{whisper.senderName}</strong> &bull; {whisper.timestamp}
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setRevealedCiphers(prev => ({ ...prev, [whisper.id]: !prev[whisper.id] }))}
                          className="px-2.5 py-1 text-[10px] font-mono rounded bg-[var(--bg)] border border-[var(--line)] text-[var(--parchment-dim)] hover:text-white flex items-center gap-1"
                          title="Toggle Thieves Cant Cipher view"
                        >
                          <KeyRound className="w-3 h-3 text-purple-400" />
                          <span>{isRevealed ? 'Show Plain' : 'Thieves Cant'}</span>
                        </button>

                        <button
                          type="button"
                          onClick={(e) => handleBurnWhisper(whisper.id, e)}
                          className="px-2.5 py-1 text-[10px] font-mono rounded bg-rose-950/50 border border-rose-500/50 text-rose-300 hover:bg-rose-900/70 flex items-center gap-1 transition-colors"
                          title="Burn message to ashes"
                        >
                          <Flame className="w-3 h-3 text-rose-400" />
                          <span>Burn Note</span>
                        </button>
                      </div>
                    </div>

                    <div className="p-3 bg-[var(--bg)]/90 rounded-lg border border-[var(--line)] text-xs text-[var(--parchment)] leading-relaxed font-serif">
                      {isRevealed ? (
                        <p className="font-mono text-purple-200">{encodeThievesCant(whisper.content)}</p>
                      ) : (
                        <p className="whitespace-pre-wrap">{whisper.content}</p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ============================================================ */}
      {/* DETAILED LETTER PARCHMENT MODAL                              */}
      {/* ============================================================ */}
      {selectedLetter && typeof document !== 'undefined' && createPortal(
        <div className="fixed inset-0 z-[100] bg-black/85 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-[#1e1b18] border-2 border-slate-400/80 max-w-2xl w-full rounded-2xl p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto relative text-slate-100">
            {/* Top Close Button */}
            <button
              onClick={() => setSelectedLetter(null)}
              className="absolute top-4 right-4 p-1 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Seal & Status Banner */}
            <div className="flex items-center justify-between border-b border-amber-900/40 pb-3 pr-8">
              <div className="flex items-center gap-2">
                <span className="w-7 h-7 rounded-full bg-amber-600/20 border border-amber-500/60 flex items-center justify-center text-amber-400 text-xs font-bold shadow">
                  📜
                </span>
                <div>
                  <span className="text-[10px] font-mono uppercase text-amber-300 font-bold block">
                    {selectedLetter.sealType}
                  </span>
                  <span className="text-[11px] font-mono text-slate-400">
                    Dispatched: {selectedLetter.sentAt}
                  </span>
                </div>
              </div>

              {/* Status Indicator Pill */}
              {(() => {
                const status = getMailDeliveryStatus(selectedLetter);
                return (
                  <span className={`px-2.5 py-1 rounded-full text-xs font-mono font-bold border flex items-center gap-1.5 ${status.badgeClass}`}>
                    {status.icon}
                    <span>{status.label}</span>
                  </span>
                );
              })()}
            </div>

            {/* Title & Metadata */}
            <div className="space-y-1">
              <h2 className="font-display font-black text-xl text-white tracking-wide">
                {selectedLetter.subject}
              </h2>
              <div className="flex items-center justify-between text-xs font-mono text-slate-400 border-y border-amber-950/60 py-1.5 flex-wrap gap-2">
                <div>
                  <span>From: </span>
                  <strong className="text-white">{selectedLetter.senderName}</strong>
                  <span className="text-slate-400"> ({selectedLetter.senderRole})</span>
                </div>
                <div>
                  <span>To: </span>
                  <strong className="text-white">{selectedLetter.recipientName}</strong>
                </div>
              </div>
            </div>

            {/* Courier Log Debrief */}
            <div className="p-3 bg-black/40 rounded-xl border border-slate-800 space-y-1.5 text-xs font-mono">
              <div className="flex justify-between items-center text-slate-300">
                <span className="text-[10px] uppercase text-slate-400">Courier Service:</span>
                <span className="text-cyan-300 font-bold">{selectedLetter.courierType}</span>
              </div>
              <div className="flex justify-between items-center text-slate-300">
                <span className="text-[10px] uppercase text-slate-400">Address Routing:</span>
                <span>
                  {selectedLetter.hasEstate ? (
                    <span className="text-indigo-300">Registered Estate (Express Route)</span>
                  ) : (
                    <span className="text-amber-300">Nomadic Party (2x Scout Search Delay)</span>
                  )}
                </span>
              </div>
              {selectedLetter.remainingHours > 0 ? (
                <div className="flex justify-between items-center text-cyan-300">
                  <span className="text-[10px] uppercase text-slate-400">Current Transit:</span>
                  <span>{selectedLetter.remainingHours}h remaining of {selectedLetter.estimatedDeliveryHours}h</span>
                </div>
              ) : (
                <div className="flex justify-between items-center text-emerald-400">
                  <span className="text-[10px] uppercase text-slate-400">Arrival Confirmation:</span>
                  <span>{selectedLetter.deliveredDate || 'Safely delivered and logged'}</span>
                </div>
              )}
              {selectedLetter.delayReason && (
                <div className="p-1.5 bg-amber-950/50 rounded border border-amber-500/40 text-[10px] text-amber-300 mt-1">
                  ⚠️ {selectedLetter.delayReason}
                </div>
              )}
            </div>

            {/* Road Incident Dispatch Log */}
            {selectedLetter.roadIncidentLog && selectedLetter.roadIncidentLog.length > 0 && (
              <div className="p-3 bg-slate-950/80 rounded-xl border border-slate-800 text-[11px] font-mono space-y-1.5">
                <span className="text-[10px] uppercase tracking-wider text-slate-400 font-bold flex items-center gap-1.5">
                  <Compass className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Courier Road Incident & Travel Log</span>
                </span>
                <div className="space-y-1 text-slate-300 pl-2 border-l border-cyan-500/30">
                  {selectedLetter.roadIncidentLog.map((log, idx) => (
                    <p key={idx} className="leading-snug">
                      &bull; {log}
                    </p>
                  ))}
                </div>
              </div>
            )}

            {/* WAX SEAL FLAP & INTERACTION */}
            {(() => {
              const isDelivered = selectedLetter.status === 'delivered' || selectedLetter.remainingHours === 0;
              const isUnsealed = !!unsealedLetters[selectedLetter.id];
              const waxEmblem = WAX_EMBLEMS.find(e => e.id === selectedLetter.waxSealEmblem) || WAX_EMBLEMS[0];
              const waxColor = WAX_COLORS.find(c => c.id === selectedLetter.waxSealColor) || WAX_COLORS[0];
              const stationery = STATIONERY_TYPES.find(s => s.id === selectedLetter.stationeryParchment) || STATIONERY_TYPES[0];

              if (isDelivered && !isUnsealed) {
                return (
                  <div className="p-8 bg-slate-950/90 border-2 border-dashed border-amber-700/60 rounded-2xl text-center space-y-4 shadow-2xl relative overflow-hidden">
                    <div className="space-y-1">
                      <span className="text-xs font-mono uppercase tracking-widest text-amber-400 font-bold block">
                        Wax Seal Intact &bull; Unopened Dispatch
                      </span>
                      <p className="text-xs text-slate-300">
                        This courier parcel is sealed with an authentic wax impression. Break the seal to inspect contents and claim cargo.
                      </p>
                    </div>

                    {/* Realistic 3D Wax Seal Stamp */}
                    <div className="flex justify-center py-2">
                      <div 
                        className={`w-24 h-24 rounded-full flex flex-col items-center justify-center shadow-[0_8px_25px_rgba(0,0,0,0.8),inset_0_2px_4px_rgba(255,255,255,0.3)] border-4 cursor-pointer hover:scale-105 active:scale-95 transition-all ${waxColor.bg} ${waxColor.border} text-white`}
                        onClick={(e) => {
                          triggerBurst(e.clientX, e.clientY, { count: 32, colors: [waxColor.hex, '#ffd700', '#ffffff'] });
                          setUnsealedLetters(prev => ({ ...prev, [selectedLetter.id]: true }));
                          showToast('📜 Wax seal broken! Dispatch parchment unrolled.');
                        }}
                      >
                        <span className="text-3xl filter drop-shadow">{waxEmblem.icon}</span>
                        <span className="text-[8px] font-mono uppercase tracking-widest font-black opacity-90">
                          {selectedLetter.sealType}
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => {
                        triggerBurst(e.clientX, e.clientY, { count: 32, colors: [waxColor.hex, '#ffd700', '#ffffff'] });
                        setUnsealedLetters(prev => ({ ...prev, [selectedLetter.id]: true }));
                        showToast('📜 Wax seal broken! Dispatch parchment unrolled.');
                      }}
                      className="px-5 py-2.5 rounded-xl font-display font-bold text-xs uppercase tracking-wider bg-gradient-to-r from-amber-500 via-amber-400 to-amber-500 hover:from-amber-400 hover:to-amber-300 text-slate-950 shadow-lg shadow-amber-500/20 transition-all"
                    >
                      Break Wax Seal & Unbox Dispatch
                    </button>
                  </div>
                );
              }

              return (
                <div className="space-y-4">
                  {/* Broken Wax Stamp Badge */}
                  <div className="flex items-center justify-between p-2 rounded-lg bg-black/40 border border-slate-800 text-xs font-mono">
                    <div className="flex items-center gap-2">
                      <span className="text-xl">{waxEmblem.icon}</span>
                      <div>
                        <span className="font-bold text-white block">{selectedLetter.sealType} (Broken)</span>
                        <span className="text-[10px] text-slate-400">{waxColor.name} Wax &bull; {stationery.name}</span>
                      </div>
                    </div>
                    <span className="text-[10px] text-emerald-400 px-2 py-0.5 rounded bg-emerald-950 border border-emerald-500/40">
                      Unsealed ✓
                    </span>
                  </div>

                  {/* Letter Body Parchment */}
                  <div className={`p-5 rounded-xl font-serif leading-relaxed text-sm whitespace-pre-wrap shadow-inner min-h-[140px] border ${stationery.bg} ${stationery.border} ${stationery.text}`}>
                    {selectedLetter.body}
                  </div>
                </div>
              );
            })()}

            {/* Attached Cargo Claim Section */}
            {(selectedLetter.attachedGold || selectedLetter.attachedItemName) && (
              <div className="p-3.5 bg-black/50 border border-slate-700 rounded-xl space-y-2">
                <span className="text-[10px] font-mono uppercase tracking-wider text-slate-300 font-bold block">
                  Enclosed Cargo & Valuables:
                </span>
                <div className="flex items-center justify-between gap-3 flex-wrap">
                  {selectedLetter.attachedGold !== undefined && selectedLetter.attachedGold > 0 && (
                    <div className="flex items-center gap-2">
                      <Coins className="w-4 h-4 text-amber-400" />
                      <span className="text-xs font-mono font-bold text-amber-300">
                        {selectedLetter.attachedGold} Gold Gears
                      </span>
                      {selectedLetter.status === 'delivered' || selectedLetter.remainingHours === 0 ? (
                        selectedLetter.attachedGoldClaimed ? (
                          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-950 text-emerald-400 border border-emerald-500/40">
                            Claimed ✓
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={(e) => handleClaimGold(selectedLetter, e)}
                            className="px-2.5 py-1 text-xs font-bold rounded bg-amber-500 hover:bg-amber-400 text-slate-950 transition-colors shadow"
                          >
                            Claim Gold
                          </button>
                        )
                      ) : (
                        <span className="text-[10px] font-mono text-slate-400 italic">
                          (In transit)
                        </span>
                      )}
                    </div>
                  )}

                  {selectedLetter.attachedItemName && (
                    <div className="flex items-center gap-2">
                      <Package className="w-4 h-4 text-purple-400" />
                      <span className="text-xs font-mono font-bold text-purple-300">
                        {selectedLetter.attachedItemName}
                      </span>
                      {selectedLetter.status === 'delivered' || selectedLetter.remainingHours === 0 ? (
                        selectedLetter.attachedItemClaimed ? (
                          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-950 text-emerald-400 border border-emerald-500/40">
                            Claimed ✓
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={(e) => handleClaimItem(selectedLetter, e)}
                            className="px-2.5 py-1 text-xs font-bold rounded bg-purple-600 hover:bg-purple-500 text-white transition-colors shadow"
                          >
                            Claim to Inventory
                          </button>
                        )
                      ) : (
                        <span className="text-[10px] font-mono text-slate-400 italic">
                          (In transit)
                        </span>
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Footer Buttons */}
            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setSelectedLetter(null)}
                className="btn text-xs py-2 px-5 bg-slate-800 border border-slate-600 text-white hover:bg-slate-700"
              >
                Close Dispatch Parchment
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* ============================================================ */}
      {/* COURIER PARCEL & DISPATCH COMPOSER MODAL                     */}
      {/* ============================================================ */}
      {isDispatchModalOpen && typeof document !== 'undefined' && createPortal(
        <div className="fixed inset-0 z-[100] bg-black/85 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-[var(--bg-elev-1)] border-2 border-slate-700 rounded-2xl max-w-2xl w-full p-6 space-y-4 shadow-2xl animate-fade-in my-8 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-[var(--line)] pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400">
                  <Send className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-display font-bold text-base text-white">
                    Dispatch Courier Parcel & Sealed Letter
                  </h3>
                  <p className="text-[11px] font-mono text-[var(--parchment-dim)]">
                    Realistic travel carrier simulation &bull; Attach gold and potions
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsDispatchModalOpen(false)}
                className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleDispatchMail} className="space-y-4">
              {/* Sender & Recipient Pickers */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs font-mono">
                <div>
                  <label className="block uppercase text-slate-400 mb-1">Sender Authority</label>
                  <div className="flex items-center gap-2 mb-1.5">
                    <button
                      type="button"
                      onClick={() => setDispatchSenderType('dm')}
                      className={`flex-1 py-1 px-2 rounded border text-center transition-all ${
                        dispatchSenderType === 'dm'
                          ? 'bg-amber-500/20 text-amber-300 border-amber-500/60 font-bold'
                          : 'bg-slate-900 border-slate-800 text-slate-400'
                      }`}
                    >
                      👑 Council / DM
                    </button>
                    <button
                      type="button"
                      onClick={() => setDispatchSenderType('character')}
                      className={`flex-1 py-1 px-2 rounded border text-center transition-all ${
                        dispatchSenderType === 'character'
                          ? 'bg-purple-500/20 text-purple-300 border-purple-500/60 font-bold'
                          : 'bg-slate-900 border-slate-800 text-slate-400'
                      }`}
                    >
                      👤 Adventurer
                    </button>
                  </div>

                  {dispatchSenderType === 'character' && (
                    <select
                      value={dispatchSenderCharId}
                      onChange={(e) => setDispatchSenderCharId(e.target.value)}
                      className="w-full bg-[var(--bg)] border border-[var(--line)] text-xs p-2 rounded-lg text-white"
                    >
                      {characters.map(c => (
                        <option key={c.id} value={c.id}>
                          {c.name} ({c.wallet?.goldGears || 0} GG)
                        </option>
                      ))}
                    </select>
                  )}
                </div>

                <div>
                  <label className="block uppercase text-slate-400 mb-1">Destination Recipient</label>
                  <select
                    value={dispatchRecipientId}
                    onChange={(e) => setDispatchRecipientId(e.target.value)}
                    className="w-full bg-[var(--bg)] border border-[var(--line)] text-xs p-2 rounded-lg text-white mt-1"
                  >
                    <option value="all">👥 The Entire Adventuring Company</option>
                    {characters.map(c => (
                      <option key={c.id} value={c.id}>
                        👤 {c.name} ({c.className})
                      </option>
                    ))}
                  </select>
                  <span className="text-[10px] text-slate-400 block mt-1">
                    {dispatchRecipientId === 'all'
                      ? 'Reaches party camp. (2x transit if nomadic without estate)'
                      : 'Directed courier tracking with localized taverns.'}
                  </span>
                </div>
              </div>

              {/* Subject & Message Body */}
              <div className="space-y-2">
                <div>
                  <label className="block text-xs font-mono uppercase text-slate-400 mb-1">
                    Dispatch Subject
                  </label>
                  <input
                    type="text"
                    required
                    value={dispatchSubject}
                    onChange={(e) => setDispatchSubject(e.target.value)}
                    placeholder="e.g. Piltover Escort Report: Hextech Crystal Shipment"
                    className="w-full bg-[var(--bg)] border border-[var(--line)] text-xs p-2.5 rounded-lg text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-mono uppercase text-slate-400 mb-1">
                    Message Body & Instructions
                  </label>
                  <textarea
                    rows={3}
                    required
                    value={dispatchBody}
                    onChange={(e) => setDispatchBody(e.target.value)}
                    placeholder="Write the missive text here..."
                    className="w-full bg-[var(--bg)] border border-[var(--line)] text-xs p-2.5 rounded-lg text-white font-serif"
                  />
                </div>
              </div>

              {/* Physical Cargo Attachment Section */}
              <div className="p-3 bg-black/40 border border-slate-800 rounded-xl space-y-2 text-xs font-mono">
                <span className="text-[10px] uppercase font-bold text-amber-400 flex items-center gap-1.5">
                  <Package className="w-3.5 h-3.5" />
                  <span>Attach Physical Cargo & Valuables (Real Items & Gold)</span>
                </span>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-400 text-[11px] mb-1">Enclosed Gold Coins</label>
                    <div className="relative">
                      <Coins className="w-4 h-4 absolute left-2.5 top-2.5 text-amber-400" />
                      <input
                        type="number"
                        min={0}
                        value={dispatchGold}
                        onChange={(e) => setDispatchGold(parseInt(e.target.value) || 0)}
                        placeholder="0"
                        className="w-full bg-[var(--bg)] border border-[var(--line)] text-xs pl-8 pr-2.5 py-2 rounded-lg text-amber-300 font-bold"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-slate-400 text-[11px] mb-1">Attach Item / Potion</label>
                    <div className="flex gap-1.5">
                      <input
                        type="text"
                        value={dispatchItemName}
                        onChange={(e) => setDispatchItemName(e.target.value)}
                        placeholder="e.g. Amber's Last Breath"
                        className="flex-1 bg-[var(--bg)] border border-[var(--line)] text-xs p-2 rounded-lg text-purple-300 font-bold"
                      />
                      <button
                        type="button"
                        onClick={() => setDispatchItemName("Amber's Last Breath")}
                        className="px-2 py-1 bg-amber-950/80 hover:bg-amber-900 border border-amber-600/50 rounded text-[10px] text-amber-300 whitespace-nowrap"
                        title="Quick-attach Amber's Last Breath underwater breathing potion"
                      >
                        + Amber Potion
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Courier Mount & Express Option */}
              <div className="p-3 bg-black/40 border border-slate-800 rounded-xl space-y-2 text-xs font-mono">
                <div className="flex items-center justify-between">
                  <label className="text-slate-400 text-[11px] uppercase font-bold">Courier Carrier Mount</label>
                  <label className="flex items-center gap-2 cursor-pointer text-amber-300">
                    <input
                      type="checkbox"
                      checked={dispatchIsExpress}
                      onChange={(e) => setDispatchIsExpress(e.target.checked)}
                      className="rounded border-slate-700 text-amber-500 focus:ring-0"
                    />
                    <span className="text-[11px] font-bold">⚡ Express Animal Mount (2x Speed, +15 GP)</span>
                  </label>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {[
                    'Mounted Courier Beast',
                    'Carrier Falcon',
                    'Royal Outrider',
                    'Foot Courier',
                  ].map((mount) => (
                    <button
                      key={mount}
                      type="button"
                      onClick={() => setDispatchCourierMount(mount as any)}
                      className={`p-2 rounded-lg border text-center transition-all ${
                        dispatchCourierMount === mount
                          ? 'bg-cyan-950/80 border-cyan-500 text-cyan-300 font-bold'
                          : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
                      }`}
                    >
                      <span className="block text-[11px] leading-tight">{mount}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Wax Seal & Stationery Customizer */}
              <div className="p-3 bg-black/40 border border-slate-800 rounded-xl space-y-2.5 text-xs font-mono">
                <span className="text-[10px] uppercase font-bold text-slate-400 block">
                  Wax Seal & Stationery Customizer
                </span>

                {/* Wax Emblem Picker */}
                <div>
                  <label className="text-slate-400 text-[10px] block mb-1">Emblem Stamp:</label>
                  <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                    {WAX_EMBLEMS.map((emblem) => (
                      <button
                        key={emblem.id}
                        type="button"
                        onClick={() => setDispatchWaxEmblem(emblem.id)}
                        className={`px-2.5 py-1 rounded-lg border text-xs flex items-center gap-1.5 transition-all ${
                          dispatchWaxEmblem === emblem.id
                            ? 'bg-slate-200 text-slate-950 font-bold border-white shadow'
                            : 'bg-slate-900 border-slate-800 text-slate-300 hover:text-white'
                        }`}
                      >
                        <span>{emblem.icon}</span>
                        <span className="text-[10px] whitespace-nowrap">{emblem.name}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Wax Color Picker */}
                <div>
                  <label className="text-slate-400 text-[10px] block mb-1">Wax Color:</label>
                  <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                    {WAX_COLORS.map((color) => (
                      <button
                        key={color.id}
                        type="button"
                        onClick={() => setDispatchWaxColor(color.id)}
                        className={`px-2 py-1 rounded-lg border text-[10px] flex items-center gap-1.5 transition-all ${
                          dispatchWaxColor === color.id
                            ? 'ring-2 ring-white border-transparent font-bold'
                            : 'border-slate-800 opacity-70 hover:opacity-100'
                        } ${color.bg} ${color.text}`}
                      >
                        <span className="w-2 h-2 rounded-full bg-white"></span>
                        <span className="whitespace-nowrap">{color.name}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Stationery Picker */}
                <div>
                  <label className="text-slate-400 text-[10px] block mb-1">Stationery Parchment:</label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                    {STATIONERY_TYPES.map((stat) => (
                      <button
                        key={stat.id}
                        type="button"
                        onClick={() => setDispatchStationery(stat.id)}
                        className={`p-1.5 rounded-lg border text-center transition-all text-[10px] ${
                          dispatchStationery === stat.id
                            ? 'border-white font-bold bg-slate-800 text-white shadow'
                            : 'border-slate-800 text-slate-400 hover:text-white'
                        }`}
                      >
                        {stat.name}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Submit Buttons */}
              <div className="flex justify-between items-center pt-2 border-t border-[var(--line)]">
                <button
                  type="button"
                  onClick={() => setIsDispatchModalOpen(false)}
                  className="btn text-xs py-2 px-4"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="btn solid text-xs py-2 px-5 flex items-center gap-2 bg-gradient-to-r from-amber-600 to-amber-500 hover:from-amber-500 hover:to-amber-400 text-slate-950 font-bold shadow-lg"
                >
                  <Send className="w-4 h-4" />
                  <span>Seal & Dispatch Parcel</span>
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
