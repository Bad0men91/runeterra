import React, { useEffect, useState } from 'react';
import { useCampaign } from '../context/CampaignContext';
import { useAuth } from '../context/AuthContext';
import { Character } from '../types';
import { CharacterSheetModal } from './CharacterSheetModal';
import { GuidedWizardModal } from './GuidedWizardModal';
import { BankModal } from './BankModal';
import { DowntimeWorkshopModal } from './DowntimeWorkshopModal';
import { InteractiveMap } from './InteractiveMap';
import { MAP_LOCATIONS } from '../data/worldMapData';
import {
  Search, Plus, Shield, Landmark, Heart, Zap, Sparkles, User, Hammer,
  BookOpen, Award, Star, Bookmark, Mail, Clock,
  Map as MapIcon, MapPin, Flame, Users, Layers, HelpCircle, Tent,
  Lock, UserCheck, ArrowLeftRight
} from 'lucide-react';
import { cleanRealMailOnly, isLetterForCharacter, COURIER_CARRIERS } from '../data/defaultMailData';
import { CampingWeatherBanner } from './CampingWeatherBanner';
import { WeatherModal } from './WeatherModal';
import { SynergyBuilderView } from './SynergyBuilderView';
import { MasteryCrestBadge } from './MasteryCrestBadge';
import { RestDowntimeHubModal } from './RestDowntimeHubModal';
import { evaluateUnlockedTitles } from '../data/masteryTitlesData';
import {
  canControlCharacter,
  clearCharacterOwnership,
  getCharacterOwnerLabel,
  isCharacterOwnedByUser,
  isCharacterUnclaimed,
  stampCharacterOwnership,
} from '../utils/characterOwnership';

import { PartyRecruitmentPanel } from './PartyRecruitmentPanel';

interface CharactersTabProps {
  onOpenQuickStart?: () => void;
  openWizardSignal?: number;
}

export const CharactersTab: React.FC<CharactersTabProps> = ({ onOpenQuickStart, openWizardSignal }) => {
  const { campaign, characters, saveCharacter, saveCharacters, dmUnlocked, showToast, triggerBurst } = useCampaign();
  const { user, isGoogleSignedIn, loginWithGoogle } = useAuth();
  const isAdmin = dmUnlocked;
  const [confirmUnclaimId, setConfirmUnclaimId] = useState<string | null>(null);
  const [claimingId, setClaimingId] = useState<string | null>(null);

  const allMailLetters = cleanRealMailOnly(campaign.mailLetters);
  const inTransitMail = allMailLetters.filter(m => m.status === 'in_transit' || m.status.startsWith('delayed'));
  const deliveredUnreadMail = allMailLetters.filter(m => m.status === 'delivered');

  // Sub-tabs in Characters: 'roster' | 'party' | 'synergy' | 'map'
  const [charSubTab, setCharSubTab] = useState<'roster' | 'party' | 'synergy' | 'map'>('roster');

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCharacter, setSelectedCharacter] = useState<Character | null>(null);
  const [isSheetOpen, setIsSheetOpen] = useState(false);
  const [isWizardOpen, setIsWizardOpen] = useState(false);
  const [isWeatherModalOpen, setIsWeatherModalOpen] = useState(false);
  const [isRestHubOpen, setIsRestHubOpen] = useState(false);
  const [showChoiceModal, setShowChoiceModal] = useState(false);
  const [bankCharacter, setBankCharacter] = useState<Character | null>(null);
  const [workshopCharacter, setWorkshopCharacter] = useState<Character | null>(null);

  // Always resolve against live Firestore-synced characters list so Admin grants/edits appear immediately
  const liveSelectedCharacter = selectedCharacter
    ? characters.find(c => c.id === selectedCharacter.id) || selectedCharacter
    : null;
  const liveBankCharacter = bankCharacter
    ? characters.find(c => c.id === bankCharacter.id) || bankCharacter
    : null;
  const liveWorkshopCharacter = workshopCharacter
    ? characters.find(c => c.id === workshopCharacter.id) || workshopCharacter
    : null;

  const filteredCharacters = characters.filter((c) => {
    const term = searchTerm.toLowerCase();
    return (
      (c.name || '').toLowerCase().includes(term) ||
      (c.player || '').toLowerCase().includes(term) ||
      (c.race || '').toLowerCase().includes(term) ||
      (c.className || '').toLowerCase().includes(term)
    );
  });

  const ensureGoogleAccount = async (reasonMsg: string) => {
    if (user && !user.isAnonymous) return user;
    showToast(reasonMsg);
    try {
      const signedIn = await loginWithGoogle();
      return signedIn;
    } catch (err: any) {
      showToast(err?.message || 'Google Sign-In is required.');
      return null;
    }
  };

  const handleClaimCharacter = async (target: Character) => {
    if (!isCharacterUnclaimed(target)) {
      showToast(`${target.name} is already owned by ${getCharacterOwnerLabel(target)}.`);
      return;
    }
    setClaimingId(target.id);
    try {
      const authedUser = await ensureGoogleAccount('Sign in with Google to claim this character to your account.');
      if (!authedUser) return;
      const claimed = stampCharacterOwnership(target, authedUser);
      await saveCharacter(claimed);
      if (selectedCharacter?.id === target.id) {
        setSelectedCharacter(claimed);
      }
      showToast(`${target.name} is now permanently bound to your Google account!`);
    } finally {
      setClaimingId(null);
    }
  };

  const handleUnclaimCharacter = async (target: Character) => {
    if (!canControlCharacter(target, user, isAdmin)) {
      showToast('Only the character owner (or Admin) can release ownership.');
      return;
    }
    const released = clearCharacterOwnership(target);
    await saveCharacter(released);
    if (selectedCharacter?.id === target.id) {
      setSelectedCharacter(released);
    }
    setConfirmUnclaimId(null);
    showToast(`${target.name} has been unclaimed and is now available for trading or another player to claim.`);
  };

  const handleOpenNew = async () => {
    const authed = await ensureGoogleAccount('Sign in with Google to create a new character bound to your account.');
    if (!authed) return;
    setShowChoiceModal(true);
  };

  const handleCreateManual = async () => {
    const authed = await ensureGoogleAccount('Sign in with Google to create a character.');
    if (!authed) return;
    setShowChoiceModal(false);
    setSelectedCharacter(null);
    setIsSheetOpen(true);
  };

  const handleCreateWizard = async () => {
    const authed = await ensureGoogleAccount('Sign in with Google to create a character.');
    if (!authed) return;
    setShowChoiceModal(false);
    setIsWizardOpen(true);
  };

  useEffect(() => {
    if (openWizardSignal && openWizardSignal > 0) {
      setCharSubTab('roster');
      setShowChoiceModal(false);
      setIsWizardOpen(true);
    }
  }, [openWizardSignal]);

  const handleWizardComplete = async (draft: Partial<Character>) => {
    const newChar: Character = {
      id: Math.random().toString(36).substring(2, 9),
      name: draft.name || 'Runeterra Champion',
      player: draft.player || '',
      race: draft.race || 'Human',
      className: draft.className || 'Hextech Artificer',
      level: draft.level || 1,
      xp: 0,
      xpLog: [],
      portrait: draft.portrait,
      currentLocationId: draft.currentLocationId || campaign.partyLocationId || 'piltover',
      motto: draft.motto || 'Honor lights the dark; courage guides the blade.',
      backstory: draft.backstory || draft.notes || '',
      personalityTraits: 'Determined and vigilant across the realms of Runeterra',
      ideals: 'Stand ready for the squad when peril strikes',
      bonds: 'Sworn allegiance to party comrades',
      flaws: 'Never backs down from a high-stakes challenge',
      mannerisms: 'Inspects gear and runes before setting out',
      fears: 'Letting down allies in a decisive clash',
      cherishedTrinket: 'A polished Runeterra Wayfinder Seal',
      cherishedTrinketNotes: 'Carried since the day they answered the call of adventure',
      milestones: [
        {
          id: 'mem_init_' + Math.random().toString(36).substring(2, 7),
          title: 'Champion Locked In',
          dateOrEra: 'Year 997 AN · Inception',
          category: 'oath',
          description: `Set forth as a ${draft.race || 'Runeterran'} ${draft.className || 'Champion'} to forge a legend across Runeterra.`,
          location: 'Runeterra Frontier',
          companions: 'The Adventuring Vanguard',
          mementoOrQuote: draft.motto ? `"${draft.motto}"` : '"No turning back now; the road calls."',
          isMajorMemory: true,
          createdAt: new Date().toISOString(),
        }
      ],
      hp: draft.hp || 12,
      maxHp: draft.maxHp || 12,
      ac: draft.ac || 12,
      mana: draft.mana || 10,
      maxMana: draft.maxMana || 10,
      stats: draft.stats || { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 },
      skills: {},
      knownSpells: draft.knownSpells || [],
      equippedWeapons: draft.equippedWeapons || [],
      equippedArmor: draft.equippedArmor || [],
      conditions: [],
      relationships: [],
      inventory: draft.inventory || ["Doran's Blade", 'Refillable Health Potion', 'Control Ward'],
      wallet: draft.wallet || { goldGears: 30, silverSerpents: 10, bronzeCogs: 0, hexCrystals: 0, noxianMarks: 0 },
      ledger: [],
      notes: draft.notes || '',
    };

    const authedUser = user && !user.isAnonymous ? user : await ensureGoogleAccount('Sign in with Google to bind your new character.');
    const boundChar = authedUser ? stampCharacterOwnership(newChar, authedUser) : newChar;
    if (authedUser && !boundChar.player) {
      boundChar.player = authedUser.displayName || authedUser.email?.split('@')[0] || '';
    }

    await saveCharacter(boundChar);
    setSelectedCharacter(boundChar);
    setIsSheetOpen(true);
    showToast(`${boundChar.name} created and bound to your Google account!`);
  };

  const handleSaveCharacter = async (char: Character) => {
    const existing = characters.find((c) => c.id === char.id);
    if (existing && !canControlCharacter(existing, user, isAdmin)) {
      showToast('Locked: Only the character owner can modify this character.');
      return;
    }
    let toSave = char;
    if (!existing && user && !user.isAnonymous) {
      toSave = stampCharacterOwnership(char, user);
    }
    setSelectedCharacter(toSave);
    await saveCharacter(toSave);
    showToast(`${toSave.name || 'Character'} sheet saved`);
  };

  const handleDeleteCharacter = async (id: string) => {
    const existing = characters.find((c) => c.id === id);
    if (existing && !canControlCharacter(existing, user, isAdmin)) {
      showToast('Locked: Only the character owner can delete this character.');
      return;
    }
    const updated = characters.filter(c => c.id !== id);
    await saveCharacters(updated);
    setIsSheetOpen(false);
    showToast('Character removed from roster');
  };

  const currentCampLocation = MAP_LOCATIONS.find(
    l => l.id === (campaign.partyLocationId || campaign.partyCamp?.locationId || 'piltover')
  ) || MAP_LOCATIONS[0];

  const activePartyCount = campaign.adventuringParty?.members?.length || 0;

  return (
    <div className="space-y-4 animate-fade-in" id="section-characters">
      {/* Hextech Section Header */}
      <div className="hextech-panel px-3.5 sm:px-4 py-3.5 flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <img
            src="/assets/aistudio/1793392734219_d3d0348c.jpg"
            alt="Party Champions"
            className="w-10 h-10 rounded-lg object-cover border-2 border-[#c89b3c] shadow-[0_0_12px_rgba(200,155,60,0.25)] shrink-0"
          />
          <div className="min-w-0">
            <h2 className="font-display font-bold text-lg sm:text-xl text-[#f0e6d2] tracking-wide truncate">
              Champions &amp; Party Roster
            </h2>
            <p className="text-xs text-[#a0b0c8] leading-snug">
              Manage character sheets, adventuring party recruitment, synergies, and live map travel.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 w-full sm:w-auto shrink-0 flex-wrap sm:flex-nowrap">
          <button
            type="button"
            id="characters-rest-hub-btn"
            onClick={() => setIsRestHubOpen(true)}
            className="flex-1 sm:flex-initial min-h-[40px] px-3 py-2 rounded text-xs font-semibold bg-amber-950/60 hover:bg-amber-900/70 border border-[#c89b3c] text-amber-200 flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            title="Take a Short or Long Rest and assign party camp actions"
          >
            <Tent className="w-3.5 h-3.5 text-amber-300 shrink-0" />
            <span>Camp &amp; Rest</span>
          </button>
          {onOpenQuickStart && (
            <button
              type="button"
              id="characters-quick-start-btn"
              onClick={onOpenQuickStart}
              className="flex-1 sm:flex-initial min-h-[40px] px-3 py-2 rounded text-xs font-semibold bg-[#010a13] hover:bg-[#0f223d] border border-[#0ac8b9]/60 text-[#0ac8b9] flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <HelpCircle className="w-3.5 h-3.5 shrink-0" />
              <span>Quick Start Guide</span>
            </button>
          )}
          {(charSubTab === 'roster' || charSubTab === 'party') && (
            <button
              id="add-character-btn"
              onClick={handleOpenNew}
              className="flex-1 sm:flex-initial min-h-[40px] hextech-btn-gold text-xs font-bold py-2 px-4 flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4 shrink-0" />
              <span>New Character</span>
            </button>
          )}
        </div>
      </div>

      {/* Live Player-Facing Camping & Travel Climate Banner */}
      <CampingWeatherBanner onOpenWeatherConsole={() => setIsWeatherModalOpen(true)} />

      {/* Sub-Navigation Tabs: Party Roster, Party & Recruitment, Synergy Builder & Interactive Map */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar border-b border-[#785a28]/45 pb-2.5 -mx-1 px-1">
        <button
          type="button"
          onClick={() => setCharSubTab('roster')}
          className={`min-h-[40px] px-3.5 sm:px-4 py-2 rounded font-display font-bold text-xs tracking-wide flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap shrink-0 ${
            charSubTab === 'roster'
              ? 'bg-[#091428] text-[#0ac8b9] border border-[#0ac8b9] shadow-[0_0_14px_rgba(10,200,185,0.2)]'
              : 'bg-[#010a13]/70 hover:bg-[#091428] text-[#a0b0c8] hover:text-[#f0e6d2] border border-[#1e3550]'
          }`}
        >
          <Users className="w-4 h-4 shrink-0" />
          <span>Champions Roster</span>
          <span className="ml-0.5 px-1.5 py-0.2 rounded text-[10px] font-mono bg-[#010a13] text-[#c89b3c] border border-[#785a28]/60 tabular-nums">
            {characters.length}
          </span>
        </button>

        <button
          type="button"
          id="party-recruitment-subtab"
          onClick={() => setCharSubTab('party')}
          className={`min-h-[40px] px-3.5 sm:px-4 py-2 rounded font-display font-bold text-xs tracking-wide flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap shrink-0 ${
            charSubTab === 'party'
              ? 'bg-[#091428] text-[#facc15] border border-[#c89b3c] shadow-[0_0_14px_rgba(200,155,60,0.28)]'
              : 'bg-[#010a13]/70 hover:bg-[#091428] text-[#a0b0c8] hover:text-[#f0e6d2] border border-[#1e3550]'
          }`}
        >
          <Shield className="w-4 h-4 shrink-0 text-[#c89b3c]" />
          <span>Party &amp; Recruitment</span>
          <span className="ml-0.5 px-1.5 py-0.2 rounded text-[10px] font-mono bg-[#010a13] text-[#0ac8b9] border border-[#0ac8b9]/50 tabular-nums">
            {activePartyCount}/4
          </span>
        </button>

        <button
          type="button"
          onClick={() => setCharSubTab('synergy')}
          className={`min-h-[40px] px-3.5 sm:px-4 py-2 rounded font-display font-bold text-xs tracking-wide flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap shrink-0 ${
            charSubTab === 'synergy'
              ? 'bg-[#091428] text-[#0ac8b9] border border-[#0ac8b9] shadow-[0_0_14px_rgba(10,200,185,0.2)]'
              : 'bg-[#010a13]/70 hover:bg-[#091428] text-[#a0b0c8] hover:text-[#f0e6d2] border border-[#1e3550]'
          }`}
        >
          <Layers className="w-4 h-4 shrink-0" />
          <span>Synergy Builder</span>
        </button>

        <button
          type="button"
          onClick={() => setCharSubTab('map')}
          className={`min-h-[40px] px-3.5 sm:px-4 py-2 rounded font-display font-bold text-xs tracking-wide flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap shrink-0 ${
            charSubTab === 'map'
              ? 'bg-[#091428] text-[#0ac8b9] border border-[#0ac8b9] shadow-[0_0_14px_rgba(10,200,185,0.2)]'
              : 'bg-[#010a13]/70 hover:bg-[#091428] text-[#a0b0c8] hover:text-[#f0e6d2] border border-[#1e3550]'
          }`}
        >
          <MapIcon className="w-4 h-4 shrink-0" />
          <span>Interactive Map</span>
          <span className="ml-1 px-2 py-0.5 rounded text-[10px] font-mono bg-[#010a13] border border-[#785a28]/60 text-[#c89b3c] flex items-center gap-1">
            <Flame className="w-2.5 h-2.5 text-[#c89b3c] shrink-0" />
            <span>{currentCampLocation.name}</span>
          </span>
        </button>
      </div>

      {/* PARTY & RECRUITMENT TAB VIEW */}
      {charSubTab === 'party' && (
        <div className="animate-fade-in">
          <PartyRecruitmentPanel
            onOpenMap={() => setCharSubTab('map')}
            onOpenCharacter={(c) => {
              setSelectedCharacter(c);
              setIsSheetOpen(true);
            }}
          />
        </div>
      )}

      {/* SYNERGY BUILDER TAB VIEW */}
      {charSubTab === 'synergy' && (
        <div className="animate-fade-in">
          <SynergyBuilderView
            characters={characters}
            onCreateCharacter={handleOpenNew}
            showToast={showToast}
            triggerBurst={triggerBurst}
          />
        </div>
      )}

      {/* MAP TAB VIEW */}
      {charSubTab === 'map' && (
        <div className="space-y-3 animate-fade-in">
          <InteractiveMap />
        </div>
      )}

      {/* ROSTER TAB VIEW */}
      {charSubTab === 'roster' && (
        <div className="space-y-4 animate-fade-in">
          {/* Embedded Party & Recruitment Hub right inside the Champions view */}
          <PartyRecruitmentPanel
            onOpenMap={() => setCharSubTab('map')}
            onOpenCharacter={(c) => {
              setSelectedCharacter(c);
              setIsSheetOpen(true);
            }}
          />
          {/* Search Input */}
          <div className="relative">
            <Search className="w-4 h-4 text-[var(--parchment-dim)] absolute left-3 top-3" />
            <input
              id="character-search-input"
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search party by name, player, race, or class…"
              className="w-full bg-[var(--bg-elev)] border border-[var(--line)] text-[var(--parchment)] pl-9 pr-3 py-2 rounded text-sm focus:border-[var(--gold)] focus:outline-none"
            />
          </div>

      {/* ACTIVE REALM OUTRIDERS & COURIERS EN ROUTE BANNER */}
      {(inTransitMail.length > 0 || deliveredUnreadMail.length > 0) && (
        <div className="bg-gradient-to-r from-amber-950/40 via-[var(--bg-elev-2)] to-emerald-950/30 border border-amber-500/50 rounded-xl p-3.5 space-y-3 shadow-lg animate-fade-in">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--line)] pb-2">
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-lg bg-amber-500/20 text-amber-300 border border-amber-500/40">
                <Clock className="w-4 h-4 animate-spin" style={{ animationDuration: '8s' }} />
              </div>
              <div>
                <h4 className="font-display font-bold text-sm text-[var(--gold-bright)] flex items-center gap-2">
                  <span>Traveling Realm Couriers & Outriders</span>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40 font-bold">
                    {inTransitMail.length} En Route &bull; {deliveredUnreadMail.length} Arrived
                  </span>
                </h4>
                <p className="text-[11px] text-[var(--parchment-dim)]">
                  Active dispatches speeding along trade lanes and Hextech skyways across Runeterra to party champions
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {inTransitMail.map((letter) => {
              const totalHours = Math.max(1, letter.estimatedDeliveryHours || 24);
              const remaining = Math.max(0, letter.remainingHours ?? 0);
              const pct = Math.min(95, Math.max(10, Math.round(((totalHours - remaining) / totalHours) * 100)));
              const carrier = COURIER_CARRIERS.find(c => c.type === letter.courierType);
              const targetChar = characters.find(c => isLetterForCharacter(letter, c));

              return (
                <div 
                  key={letter.id} 
                  className="p-2.5 rounded-lg bg-[var(--bg)] border border-amber-500/30 space-y-1.5 text-xs shadow-sm"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 truncate">
                      <span className="text-base">{carrier?.icon || '🐎'}</span>
                      <strong className="text-[var(--gold-bright)] truncate font-display">{letter.subject}</strong>
                    </div>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-950/60 border border-amber-500/40 text-amber-300 font-bold shrink-0">
                      {remaining}h left ({pct}%)
                    </span>
                  </div>

                  {/* Route Bar */}
                  <div className="w-full h-2 rounded-full bg-slate-900 overflow-hidden border border-[var(--line)]">
                    <div 
                      className="h-full bg-gradient-to-r from-amber-500 to-emerald-400 transition-all duration-500"
                      style={{ width: `${pct}%` }}
                    />
                  </div>

                  <div className="flex justify-between items-center text-[10px] font-mono text-[var(--parchment-dim)] pt-0.5">
                    <span>To: <strong className="text-white">{letter.recipientName}</strong> &bull; via {letter.courierType}</span>
                    {targetChar && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedCharacter(targetChar);
                          setIsSheetOpen(true);
                          setTimeout(() => {
                            const el = document.getElementById('sec-mail');
                            if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                          }, 150);
                        }}
                        className="text-amber-400 hover:text-amber-300 underline font-bold"
                      >
                        Inspect Route &rarr;
                      </button>
                    )}
                  </div>
                </div>
              );
            })}

            {deliveredUnreadMail.map((letter) => {
              const targetChar = characters.find(c => isLetterForCharacter(letter, c));
              return (
                <div 
                  key={letter.id} 
                  className="p-2.5 rounded-lg bg-emerald-950/30 border border-emerald-500/40 flex items-center justify-between gap-2 text-xs shadow-sm"
                >
                  <div className="flex items-center gap-2 truncate">
                    <span className="text-base">📬</span>
                    <div>
                      <div className="font-display font-bold text-emerald-300 truncate">{letter.subject}</div>
                      <div className="text-[10px] font-mono text-[var(--parchment-dim)]">Arrived for: <strong className="text-white">{letter.recipientName}</strong></div>
                    </div>
                  </div>
                  {targetChar && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedCharacter(targetChar);
                        setIsSheetOpen(true);
                        setTimeout(() => {
                          const el = document.getElementById('sec-mail');
                          if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                        }, 150);
                      }}
                      className="btn small solid text-[10px] py-1 px-2.5 bg-emerald-700 hover:bg-emerald-600 text-white font-bold shrink-0"
                    >
                      Break Seal
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Roster Cards Grid */}
      {filteredCharacters.length === 0 ? (
        <div className="text-center py-12 px-4 border border-dashed border-[var(--line)] rounded">
          <Shield className="w-10 h-10 text-[var(--parchment-dim)] mx-auto mb-2" />
          <h3 className="font-display text-lg text-[var(--parchment)] mb-1">No Adventurers Found</h3>
          <p className="text-xs font-mono text-[var(--parchment-dim)]">
            Create your first party character to begin tracking your campaign.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredCharacters.map((c) => {
            const hpPct = c.maxHp > 0 ? Math.max(0, Math.min(100, (c.hp / c.maxHp) * 100)) : 0;
            const manaPct = c.maxMana > 0 ? Math.max(0, Math.min(100, (c.mana / c.maxMana) * 100)) : 0;
            const initials = (c.name || '?').split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
            const { mastery } = evaluateUnlockedTitles(c, campaign);
            const activeTitle = c.equippedTitle || c.title;

            return (
              <div
                key={c.id}
                id={`character-card-${c.id}`}
                onClick={() => {
                  setSelectedCharacter(c);
                  setIsSheetOpen(true);
                }}
                className="hextech-panel hover:border-[#0ac8b9]/80 hover:shadow-[0_0_20px_rgba(10,200,185,0.16)] p-4 cursor-pointer transition-all hover:-translate-y-0.5 space-y-3"
              >
                {/* Header row */}
                <div className="flex items-center gap-3">
                  <div className="relative shrink-0">
                    <div className={`w-12 h-12 rounded-xl bg-[var(--bg)] border-2 border-[var(--gold)] text-[var(--gold-bright)] font-display font-bold text-sm flex items-center justify-center overflow-hidden shadow transition-all ${
                      c.elementalAura ? `aura-${c.elementalAura}` : ''
                    }`}>
                      {c.portrait ? (
                        <img src={c.portrait} alt={c.name} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                      ) : (
                        <span>{initials}</span>
                      )}
                    </div>
                    <div className="absolute -bottom-1.5 -right-1.5">
                      <MasteryCrestBadge level={mastery.level} size="xs" />
                    </div>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <h3 className="font-display text-base font-bold text-[var(--parchment)] truncate">
                        {c.name || 'Unnamed Adventurer'}
                      </h3>
                      {activeTitle && (
                        <span className="text-[10px] font-mono text-[#0ac8b9] font-semibold truncate">
                          · {activeTitle}
                        </span>
                      )}
                    </div>
                    <p className="font-mono text-[10px] uppercase text-[var(--parchment-dim)] truncate">
                      {c.player ? `${c.player} · ` : ''}{c.race} {c.className} · Lv {c.level || 1} · M{mastery.level}
                      {c.profession && ` · ${c.profession.type}`}
                    </p>
                  </div>
                </div>

                {/* Character Ownership / Claim / Trade Status Bar */}
                {(() => {
                  const unclaimed = isCharacterUnclaimed(c);
                  const ownedByMe = isGoogleSignedIn && isCharacterOwnedByUser(c, user?.uid);
                  const ownerLabel = getCharacterOwnerLabel(c);
                  return (
                    <div
                      onClick={(e) => e.stopPropagation()}
                      className={`px-2.5 py-1.5 rounded-lg border text-[11px] flex items-center justify-between gap-2 ${
                        unclaimed
                          ? 'bg-amber-950/35 border-amber-500/45 text-amber-200'
                          : ownedByMe
                          ? 'bg-emerald-950/35 border-emerald-500/50 text-emerald-200'
                          : 'bg-[#08101f] border-[#1e3550] text-[#94a3b8]'
                      }`}
                    >
                      <span className="flex items-center gap-1.5 truncate font-mono text-[10px]">
                        {unclaimed ? (
                          <>
                            <Lock className="w-3 h-3 text-amber-400 shrink-0" />
                            <span className="truncate font-semibold">Unclaimed · Locked</span>
                          </>
                        ) : ownedByMe ? (
                          <>
                            <UserCheck className="w-3 h-3 text-emerald-400 shrink-0" />
                            <span className="truncate font-semibold">Owned by You</span>
                          </>
                        ) : (
                          <>
                            <Lock className="w-3 h-3 text-rose-400 shrink-0" />
                            <span className="truncate">Owned by {ownerLabel}</span>
                          </>
                        )}
                      </span>

                      {unclaimed && (
                        <button
                          type="button"
                          disabled={claimingId === c.id}
                          onClick={() => handleClaimCharacter(c)}
                          className="px-2.5 py-1 rounded bg-emerald-800/90 hover:bg-emerald-700 border border-emerald-400 text-[10px] font-bold text-white whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
                        >
                          {claimingId === c.id ? 'Claiming...' : 'Claim Character'}
                        </button>
                      )}

                      {!unclaimed && (ownedByMe || isAdmin) && (
                        confirmUnclaimId === c.id ? (
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleUnclaimCharacter(c)}
                              className="px-2 py-0.5 rounded bg-amber-600 hover:bg-amber-500 text-[10px] font-bold text-[#010a13] cursor-pointer"
                            >
                              Confirm
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmUnclaimId(null)}
                              className="px-1.5 py-0.5 rounded bg-[#091428] border border-[#1e3550] text-[10px] text-[#a0b0c8] cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmUnclaimId(c.id)}
                            className="px-2 py-0.5 rounded bg-amber-950/70 hover:bg-amber-900/70 border border-amber-500/60 text-[10px] font-semibold text-amber-200 flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
                            title="Release character ownership so you can trade or give it to another player"
                          >
                            <ArrowLeftRight className="w-2.5 h-2.5" />
                            <span>Unclaim</span>
                          </button>
                        )
                      )}
                    </div>
                  );
                })()}

                {c.activeRestBuff && (
                  <div className="text-[10px] font-mono text-amber-200 bg-amber-950/40 border border-amber-500/40 rounded px-2.5 py-1 flex items-center gap-1.5">
                    <Tent className="w-3 h-3 text-amber-300 shrink-0" />
                    <span className="truncate">
                      <strong>{c.activeRestBuff.name}:</strong> {c.activeRestBuff.summary}
                    </span>
                  </div>
                )}

                {c.motto && (
                  <p className="text-xs italic text-[var(--parchment-dim)] border-l-2 border-[var(--gold)]/50 pl-2">
                    &ldquo;{c.motto}&rdquo;
                  </p>
                )}

                <div className="flex flex-wrap items-center gap-1.5">
                  {(c.religion || c.deity) && (
                    <div className="text-[10px] font-mono text-[var(--gold-bright)] flex items-center gap-1.5 bg-[var(--gold)]/10 px-2 py-0.5 rounded border border-[var(--gold)]/30">
                      <span>⛩️</span>
                      <span className="truncate max-w-[140px]">{c.religion ? c.religion : c.deity}</span>
                    </div>
                  )}

                  {c.cherishedTrinket && (
                    <div className="text-[10px] font-mono text-cyan-300 flex items-center gap-1 bg-cyan-950/40 px-2 py-0.5 rounded border border-cyan-500/40" title={`Cherished Keepsake: ${c.cherishedTrinket}`}>
                      <Bookmark className="w-3 h-3 text-cyan-400" />
                      <span className="truncate max-w-[130px]">{c.cherishedTrinket}</span>
                    </div>
                  )}

                  {c.milestones && c.milestones.length > 0 && (
                    <div className="text-[10px] font-mono text-amber-300 flex items-center gap-1 bg-amber-950/40 px-2 py-0.5 rounded border border-amber-500/40">
                      <Award className="w-3 h-3 text-amber-400" />
                      <span>{c.milestones.length} Memories</span>
                      {c.milestones.some(m => m.isMajorMemory) && (
                        <Star className="w-2.5 h-2.5 fill-amber-400 text-amber-400" />
                      )}
                    </div>
                  )}

                  {(() => {
                    const ownedTrophies = (campaign.partyTrophies || []).filter(
                      (t) => t.status === 'claimed' && t.ownerCharacterId === c.id && t.displayedOnSheet
                    );
                    const wantedPoster = (campaign.wantedPosters || []).find(
                      (p) => p.characterId === c.id && p.status === 'active' && p.bountyGold > 0
                    );
                    const corruptionLevel = c.corruption?.level || 0;
                    return (
                      <>
                        {ownedTrophies.length > 0 && (
                          <div
                            className="text-[10px] font-mono text-amber-200 flex items-center gap-1 bg-amber-950/50 px-2 py-0.5 rounded border border-[#c89b3c]/50 tabular-nums"
                            title={ownedTrophies.map((t) => `${t.name} (Slain by ${t.slainByCharacterName})`).join(' · ')}
                          >
                            <span>{ownedTrophies[0].icon}</span>
                            <span>{ownedTrophies.length} {ownedTrophies.length === 1 ? 'Trophy' : 'Trophies'}</span>
                          </div>
                        )}
                        {wantedPoster && (
                          <div className="text-[10px] font-mono text-rose-200 flex items-center gap-1 bg-rose-950/60 px-2 py-0.5 rounded border border-rose-500/50 tabular-nums">
                            <span>☠️</span>
                            <span>{wantedPoster.bountyGold.toLocaleString()} GG Bounty</span>
                          </div>
                        )}
                        {corruptionLevel > 0 && (
                          <div className="text-[10px] font-mono text-fuchsia-200 flex items-center gap-1 bg-fuchsia-950/50 px-2 py-0.5 rounded border border-fuchsia-500/50 tabular-nums">
                            <span>☣️</span>
                            <span>{corruptionLevel}% Corrupted</span>
                          </div>
                        )}
                        {c.isFallen && (
                          <div className="text-[10px] font-mono text-stone-300 flex items-center gap-1 bg-stone-900/80 px-2 py-0.5 rounded border border-stone-600">
                            <span>🕯️</span>
                            <span>Fallen</span>
                          </div>
                        )}
                      </>
                    );
                  })()}
                </div>

                {/* HP Bar */}
                <div>
                  <div className="flex justify-between items-center font-mono text-[10px] text-[var(--parchment-dim)] mb-1">
                    <span className="flex items-center gap-1"><Heart className="w-3 h-3 text-[var(--ember-bright)]" /> HP</span>
                    <span>{c.hp} / {c.maxHp} &middot; AC {c.ac}</span>
                  </div>
                  <div className="h-1.5 bg-[var(--bg)] border border-[var(--line)] rounded overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-[var(--ember)] to-[var(--gold)] transition-all duration-300"
                      style={{ width: `${hpPct}%` }}
                    />
                  </div>
                </div>

                {/* Mana Bar */}
                {c.maxMana > 0 && (
                  <div>
                    <div className="flex justify-between items-center font-mono text-[10px] text-[var(--parchment-dim)] mb-1">
                      <span className="flex items-center gap-1"><Zap className="w-3 h-3 text-[var(--gold-bright)]" /> Mana</span>
                      <span>{c.mana} / {c.maxMana}</span>
                    </div>
                    <div className="h-1.5 bg-[var(--bg)] border border-[var(--line)] rounded overflow-hidden">
                      <div
                        className="h-full bg-[var(--emerald-bright)] transition-all duration-300"
                        style={{ width: `${manaPct}%` }}
                      />
                    </div>
                  </div>
                )}

                {/* Status Conditions */}
                {c.conditions && c.conditions.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {c.conditions.map((cond, i) => (
                      <span key={i} className="tag ember text-[9px] px-1.5 py-0.5">
                        {cond}
                      </span>
                    ))}
                  </div>
                )}

                {/* IN-TRANSIT COURIER PROGRESS OR DELIVERED MAIL ON CHARACTER CARD */}
                {(() => {
                  const charMail = allMailLetters.filter(m => isLetterForCharacter(m, c));
                  const charInTransit = charMail.filter(m => m.status === 'in_transit' || m.status.startsWith('delayed'));
                  const charDelivered = charMail.filter(m => m.status === 'delivered');

                  if (charInTransit.length > 0) {
                    const topCourier = charInTransit[0];
                    const carrier = COURIER_CARRIERS.find(cr => cr.type === topCourier.courierType);
                    const totalH = Math.max(1, topCourier.estimatedDeliveryHours || 24);
                    const remH = Math.max(0, topCourier.remainingHours ?? 0);
                    const pct = Math.min(95, Math.max(10, Math.round(((totalH - remH) / totalH) * 100)));

                    return (
                      <div className="p-2 rounded-lg bg-amber-950/30 border border-amber-500/40 space-y-1.5 text-xs">
                        <div className="flex items-center justify-between text-[10px] font-mono">
                          <span className="text-amber-300 font-bold flex items-center gap-1 truncate max-w-[170px]">
                            <span>{carrier?.icon || '🐎'}</span>
                            <span className="truncate">{topCourier.subject}</span>
                          </span>
                          <span className="text-amber-200/90 font-bold shrink-0">
                            {remH}h left ({pct}%)
                          </span>
                        </div>
                        <div className="w-full h-1.5 rounded-full bg-slate-900 overflow-hidden border border-amber-500/30">
                          <div 
                            className="h-full bg-gradient-to-r from-amber-500 to-emerald-400"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  }

                  if (charDelivered.length > 0) {
                    return (
                      <div className="p-2 rounded-lg bg-emerald-950/40 border border-emerald-500/50 flex items-center justify-between text-xs text-emerald-200">
                        <span className="flex items-center gap-1.5 font-bold truncate">
                          <Mail className="w-3.5 h-3.5 text-emerald-400 shrink-0 animate-bounce" />
                          <span className="truncate">{charDelivered.length} Royal Letter Arrived!</span>
                        </span>
                        <span className="text-[10px] font-mono text-emerald-300 underline font-bold shrink-0">
                          Break Seal &rarr;
                        </span>
                      </div>
                    );
                  }

                  return null;
                })()}

                {/* Character Camp / Stationed Location Badge */}
                {(() => {
                  const charLocId = c.currentLocationId || campaign.partyLocationId || 'piltover';
                  const charLoc = MAP_LOCATIONS.find(l => l.id === charLocId) || MAP_LOCATIONS[0];
                  const isPartyCamp = !c.currentLocationId || c.currentLocationId === (campaign.partyLocationId || 'piltover');
                  return (
                    <div className="flex items-center justify-between text-[11px] font-serif pt-1.5 border-t border-[var(--line)]/50 text-stone-300">
                      <div className="flex items-center gap-1.5 min-w-0">
                        {isPartyCamp ? (
                          <Flame className="w-3.5 h-3.5 text-amber-400 shrink-0 animate-pulse" />
                        ) : (
                          <MapPin className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                        )}
                        <span className="truncate text-amber-200/90 text-[11px]">
                          {isPartyCamp ? 'Camped at ' : 'Stationed: '}
                          <strong className="text-amber-300 font-semibold">{charLoc.name}</strong>
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setCharSubTab('map');
                        }}
                        className="text-[10px] text-amber-400 hover:text-amber-200 underline font-sans shrink-0 ml-1.5 cursor-pointer font-bold"
                        title="View on Interactive World Map"
                      >
                        Map &rarr;
                      </button>
                    </div>
                  );
                })()}

                {/* Quick Actions (Bio & Lore, Bank Vault, Crafting Workshop & Mail) */}
                <div className="flex items-center gap-1.5 mt-2 pt-1 border-t border-[var(--line)]/60">
                  <button
                    type="button"
                    id={`bio-btn-${c.id}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedCharacter(c);
                      setIsSheetOpen(true);
                      setTimeout(() => {
                        const el = document.getElementById('sec-bio');
                        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                      }, 150);
                    }}
                    className="btn small flex-1 text-[10px] py-1.5 flex items-center justify-center gap-1 bg-amber-950/30 text-amber-300 border-amber-500/40 hover:border-amber-400"
                    title="Open Biography, Personality & Memories"
                  >
                    <BookOpen className="w-3 h-3 text-amber-400" />
                    <span>Bio</span>
                  </button>

                  <button
                    type="button"
                    id={`mail-btn-${c.id}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedCharacter(c);
                      setIsSheetOpen(true);
                      setTimeout(() => {
                        const el = document.getElementById('sec-mail');
                        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                      }, 150);
                    }}
                    className={`btn small flex-1 text-[10px] py-1.5 flex items-center justify-center gap-1 border ${
                      allMailLetters.filter(m => isLetterForCharacter(m, c) && (m.status === 'in_transit' || m.status.startsWith('delayed'))).length > 0
                        ? 'bg-amber-950/40 border-amber-500 text-amber-300 font-bold'
                        : allMailLetters.filter(m => isLetterForCharacter(m, c) && m.status === 'delivered').length > 0
                        ? 'bg-emerald-950/40 border-emerald-500 text-emerald-300 font-bold'
                        : 'border-[var(--line)] text-[var(--parchment-dim)] hover:text-white'
                    }`}
                    title="Open Courier Mailbox & En Route Dispatches"
                  >
                    <Mail className="w-3 h-3 text-amber-400" />
                    <span>Mail</span>
                  </button>

                  <button
                    type="button"
                    id={`bank-btn-${c.id}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      if (!canControlCharacter(c, user, isAdmin)) {
                        showToast(
                          isCharacterUnclaimed(c)
                            ? 'Claim this character first to access their Vault.'
                            : `Locked: Only ${getCharacterOwnerLabel(c)} can access this character's Vault.`
                        );
                        return;
                      }
                      setBankCharacter(c);
                    }}
                    className="btn small flex-1 text-[10px] py-1.5 flex items-center justify-center gap-1"
                    title="Access Vault & Currencies"
                  >
                    <Landmark className="w-3 h-3 text-[var(--gold)]" />
                    <span>Vault</span>
                  </button>

                  <button
                    type="button"
                    id={`craft-btn-${c.id}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      if (!canControlCharacter(c, user, isAdmin)) {
                        showToast(
                          isCharacterUnclaimed(c)
                            ? 'Claim this character first to use their Crafting Workshop.'
                            : `Locked: Only ${getCharacterOwnerLabel(c)} can craft on this character.`
                        );
                        return;
                      }
                      setWorkshopCharacter(c);
                    }}
                    className="btn small flex-1 text-[10px] py-1.5 flex items-center justify-center gap-1 border-[var(--line-gold)] text-[var(--gold-bright)] hover:border-[var(--gold)]"
                    title="Open Downtime Crafting Workshop"
                  >
                    <Hammer className="w-3 h-3 text-[var(--gold)]" />
                    <span>Craft</span>
                  </button>

                  <button
                    type="button"
                    id={`cook-btn-${c.id}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedCharacter(c);
                      setIsSheetOpen(true);
                      setTimeout(() => {
                        const el = document.getElementById('sec-cooking');
                        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                      }, 150);
                    }}
                    className="btn small flex-1 text-[10px] py-1.5 flex items-center justify-center gap-1 bg-amber-950/30 text-amber-300 border-amber-500/40 hover:border-amber-400"
                    title="Open Galley, Hearth & Country Cooking"
                  >
                    <Flame className="w-3 h-3 text-amber-400" />
                    <span>Cook</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  )}

      {/* Choice Modal */}
      {showChoiceModal && (
        <div
          className="fixed inset-0 z-50 bg-[#010a13]/85 backdrop-blur-sm overflow-y-auto p-3 sm:p-4 flex flex-col items-center justify-center min-h-full"
          onClick={() => setShowChoiceModal(false)}
        >
          <div
            className="hextech-panel p-5 sm:p-6 max-w-md w-full text-center space-y-4 shadow-2xl my-auto animate-fade-in"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="font-display text-xl font-bold text-[#f0e6d2]">Create New Champion</h3>
            <p className="text-xs text-[#a0b0c8] leading-relaxed">
              Use the step-by-step Runeterra Champion Creator with Recommended Builds, or open a blank character sheet.
            </p>
            <div className="flex flex-col gap-2.5 pt-1">
              <button
                id="choice-wizard-btn"
                onClick={handleCreateWizard}
                className="hextech-btn-play text-xs font-display font-bold uppercase tracking-wider py-3 px-4 flex items-center justify-center gap-2 cursor-pointer"
              >
                <Sparkles className="w-4 h-4 text-[#0ac8b9]" />
                <span>Guided Champion Creator (Recommended)</span>
              </button>
              <button
                id="choice-manual-btn"
                onClick={handleCreateManual}
                className="btn text-xs py-2.5 flex items-center justify-center gap-2 cursor-pointer"
              >
                <User className="w-4 h-4 text-[#c89b3c]" />
                <span>Blank Manual Sheet</span>
              </button>
              <button
                id="choice-cancel-btn"
                onClick={() => setShowChoiceModal(false)}
                className="text-xs text-[#a0b0c8] hover:text-white pt-1 cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modals */}
      <CharacterSheetModal
        character={liveSelectedCharacter}
        isOpen={isSheetOpen}
        onClose={() => setIsSheetOpen(false)}
        onSave={handleSaveCharacter}
        onDelete={handleDeleteCharacter}
        readOnly={Boolean(liveSelectedCharacter && !canControlCharacter(liveSelectedCharacter, user, isAdmin))}
        isOwnedByCurrentUser={Boolean(
          liveSelectedCharacter && isGoogleSignedIn && isCharacterOwnedByUser(liveSelectedCharacter, user?.uid)
        )}
        onClaimCharacter={handleClaimCharacter}
        onUnclaimCharacter={handleUnclaimCharacter}
      />

      <GuidedWizardModal
        isOpen={isWizardOpen}
        onClose={() => setIsWizardOpen(false)}
        onComplete={handleWizardComplete}
      />

      {liveBankCharacter && (
        <BankModal
          character={liveBankCharacter}
          isOpen={!!liveBankCharacter}
          onClose={() => setBankCharacter(null)}
          onUpdateCharacter={async (updated) => {
            setBankCharacter(updated);
            await handleSaveCharacter(updated);
          }}
        />
      )}

      {liveWorkshopCharacter && (
        <DowntimeWorkshopModal
          character={liveWorkshopCharacter}
          isOpen={!!liveWorkshopCharacter}
          onClose={() => setWorkshopCharacter(null)}
          onUpdateCharacter={async (updated) => {
            setWorkshopCharacter(updated);
            await handleSaveCharacter(updated);
          }}
          showToast={showToast}
        />
      )}

      {/* Historical Weather Records & Regional Climate Modal */}
      <WeatherModal 
        isOpen={isWeatherModalOpen} 
        onClose={() => setIsWeatherModalOpen(false)} 
      />

      {/* Interactive Short & Long Rest Downtime Hub Modal */}
      <RestDowntimeHubModal
        isOpen={isRestHubOpen}
        onClose={() => setIsRestHubOpen(false)}
      />
    </div>
  );
};
