import React, { useMemo, useState } from 'react';
import {
  Compass,
  Crown,
  Edit3,
  MapPin,
  Plus,
  Search,
  Shield,
  Sparkles,
  Swords,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { useCampaign } from '../context/CampaignContext';
import { AdventuringParty, AdventuringPartySlot, Character } from '../types';
import { MAP_LOCATIONS } from '../data/worldMapData';
import { SOLO_ALLY_ROSTER } from '../data/soloOpenWorldData';
import { SOLO_NPCS } from '../data/soloStoryData';
import { evaluatePartySynergies } from '../data/synergyData';
import { GENERATED_ART } from '../data/visualAssets';

const PARTY_EMBLEMS = ['⚔️', '🛡️', '⚙️', '✨', '🐉', '🌙', '☀️', '⚓', '🔥', '👑'];

interface PartyRecruitmentPanelProps {
  onOpenMap?: () => void;
  onOpenCharacter?: (char: Character) => void;
}

export const PartyRecruitmentPanel: React.FC<PartyRecruitmentPanelProps> = ({
  onOpenMap,
  onOpenCharacter,
}) => {
  const {
    campaign,
    saveCampaign,
    characters,
    soloNpcs,
    soloAssets,
    dmUnlocked,
    showToast,
    triggerBurst,
  } = useCampaign();

  const party: AdventuringParty | null = campaign.adventuringParty || null;

  // Create / Edit Party Modal state
  const [showPartyForm, setShowPartyForm] = useState(false);
  const [partyName, setPartyName] = useState(party?.name || '');
  const [partyMotto, setPartyMotto] = useState(party?.motto || '');
  const [partyEmblem, setPartyEmblem] = useState(party?.emblem || '⚔️');
  const [partyObjective, setPartyObjective] = useState(party?.travelObjective || '');
  const [partyBuffNote, setPartyBuffNote] = useState(party?.activeBuffNote || '');
  const [leaderCharId, setLeaderCharId] = useState(party?.leaderId || characters[0]?.id || '');

  // Invite Members Modal state
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [inviteTab, setInviteTab] = useState<'characters' | 'companions'>('characters');
  const [inviteSearch, setInviteSearch] = useState('');

  // Confirm Disband
  const [confirmDisband, setConfirmDisband] = useState(false);

  const currentLoc =
    MAP_LOCATIONS.find(
      (l) => l.id === (campaign.partyLocationId || campaign.partyCamp?.locationId || 'piltover')
    ) || MAP_LOCATIONS[0];

  // Resolve live portraits/stats for party members
  const hydratedMembers = useMemo(() => {
    if (!party) return [];
    return party.members.map((slot) => {
      if (slot.kind === 'character') {
        const liveChar = characters.find((c) => c.id === slot.refId);
        if (liveChar) {
          return {
            ...slot,
            name: liveChar.name,
            role: `${liveChar.race} ${liveChar.className}`,
            level: liveChar.level,
            portrait: liveChar.portrait || slot.portrait,
            hp: liveChar.hp,
            maxHp: liveChar.maxHp,
            ac: liveChar.ac,
            liveChar,
          };
        }
      }
      const npcAsset = soloAssets?.[`npc:${slot.refId}`];
      const customNpc = soloNpcs?.[slot.refId];
      const baseNpc = SOLO_NPCS[slot.refId];
      return {
        ...slot,
        portrait: npcAsset?.dataUrl || customNpc?.portraitUrl || slot.portrait,
        sigil: customNpc?.sigil || baseNpc?.sigil || slot.sigil || '🛡️',
      };
    });
  }, [party, characters, soloAssets, soloNpcs]);

  // Compute Runeterra synergies for characters currently in the party
  const partyCharacters = useMemo(() => {
    if (!party) return [];
    const charIds = new Set(party.members.filter((m) => m.kind === 'character').map((m) => m.refId));
    return characters.filter((c) => charIds.has(c.id));
  }, [party, characters]);

  const synergyEval = useMemo(() => {
    if (partyCharacters.length === 0) return null;
    return evaluatePartySynergies(partyCharacters);
  }, [partyCharacters]);

  const activeTrophyBuffs = useMemo(
    () => (campaign.partyTrophies || []).filter((t) => t.status === 'claimed' && t.buffActive),
    [campaign.partyTrophies]
  );

  // Build available companion pool for invites
  const availableCompanions = useMemo(() => {
    const map = new Map<
      string,
      { id: string; name: string; role: string; region: string; portrait?: string; sigil: string; assist?: string }
    >();

    SOLO_ALLY_ROSTER.forEach((ally) => {
      const base = SOLO_NPCS[ally.npcId];
      const asset = soloAssets?.[`npc:${ally.npcId}`];
      map.set(ally.npcId, {
        id: ally.npcId,
        name: ally.name,
        role: `${ally.factionName}`,
        region: ally.regionId.replace('_', ' '),
        portrait: asset?.dataUrl,
        sigil: base?.sigil || '⚔️',
        assist: ally.finaleAssistName,
      });
    });

    Object.values(soloNpcs || {}).forEach((n) => {
      const asset = soloAssets?.[`npc:${n.id}`];
      map.set(n.id, {
        id: n.id,
        name: n.name,
        role: `${n.title} · ${n.faction}`,
        region: n.regionId.replace('_', ' '),
        portrait: asset?.dataUrl || n.portraitUrl,
        sigil: n.sigil || '✨',
      });
    });

    (campaign.npcs || []).forEach((n) => {
      if (!map.has(n.id)) {
        map.set(n.id, {
          id: n.id,
          name: n.name,
          role: n.role || 'Campaign Ally',
          region: currentLoc.name,
          sigil: '🤝',
        });
      }
    });

    return Array.from(map.values());
  }, [soloNpcs, soloAssets, campaign.npcs, currentLoc.name]);

  const memberRefIds = useMemo(() => new Set((party?.members || []).map((m) => m.refId)), [party]);

  const openCreateOrEditForm = () => {
    setPartyName(party?.name || 'The Hextech Vanguard');
    setPartyMotto(party?.motto || 'United across the realms of Runeterra.');
    setPartyEmblem(party?.emblem || '⚔️');
    setPartyObjective(party?.travelObjective || `Exploring ${currentLoc.name}`);
    setPartyBuffNote(party?.activeBuffNote || '');
    setLeaderCharId(party?.leaderId || characters[0]?.id || '');
    setShowPartyForm(true);
  };

  const handleSavePartyForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!partyName.trim()) {
      showToast('Please enter a Party Name.');
      return;
    }

    const now = new Date().toISOString();
    let members: AdventuringPartySlot[] = party?.members ? [...party.members] : [];

    // When creating a new party, auto-add the chosen leader (or first character) into Slot 1
    if (!party && leaderCharId) {
      const leader = characters.find((c) => c.id === leaderCharId);
      if (leader) {
        members = [
          {
            id: `slot-${leader.id}`,
            kind: 'character',
            refId: leader.id,
            name: leader.name,
            role: `${leader.race} ${leader.className}`,
            level: leader.level,
            portrait: leader.portrait,
            joinedAt: now,
          },
        ];
      }
    }

    const nextParty: AdventuringParty = {
      id: party?.id || `party-${Date.now()}`,
      name: partyName.trim(),
      motto: partyMotto.trim() || 'Forged in battle, bound by oath.',
      emblem: partyEmblem || '⚔️',
      leaderId: leaderCharId || members[0]?.refId,
      members: members.slice(0, 4),
      activeBuffNote: partyBuffNote.trim() || undefined,
      travelObjective: partyObjective.trim() || `Stationed in ${currentLoc.name}`,
      createdAt: party?.createdAt || now,
      updatedAt: now,
    };

    await saveCampaign({ adventuringParty: nextParty });
    setShowPartyForm(false);
    showToast(party ? `Updated party "${nextParty.name}".` : `Party "${nextParty.name}" formed!`);
  };

  const handleInviteMember = async (
    slot: Omit<AdventuringPartySlot, 'id' | 'joinedAt'>,
    e?: React.MouseEvent
  ) => {
    if (!party) return;
    if (party.members.length >= 4) {
      showToast('Party is full (4/4 slots). Remove a member first to invite someone new.');
      return;
    }
    if (party.members.some((m) => m.refId === slot.refId)) {
      showToast(`${slot.name} is already in the party!`);
      return;
    }

    if (e) triggerBurst(e.clientX, e.clientY, { count: 14, spread: 40, colors: ['#0ac8b9', '#facc15'] });
    const now = new Date().toISOString();
    const newSlot: AdventuringPartySlot = {
      ...slot,
      id: `slot-${slot.kind}-${slot.refId}`,
      joinedAt: now,
    };
    await saveCampaign({
      adventuringParty: {
        ...party,
        leaderId: party.leaderId || newSlot.refId,
        members: [...party.members, newSlot],
        updatedAt: now,
      },
    });
    showToast(`${slot.name} joined ${party.name}!`);
  };

  const handleRemoveMember = async (refId: string, name: string) => {
    if (!party) return;
    const nextMembers = party.members.filter((m) => m.refId !== refId);
    await saveCampaign({
      adventuringParty: {
        ...party,
        leaderId: party.leaderId === refId ? nextMembers[0]?.refId : party.leaderId,
        members: nextMembers,
        updatedAt: new Date().toISOString(),
      },
    });
    showToast(`${name} departed from ${party.name}.`);
  };

  const handleSetLeader = async (refId: string, name: string) => {
    if (!party) return;
    await saveCampaign({
      adventuringParty: {
        ...party,
        leaderId: refId,
        updatedAt: new Date().toISOString(),
      },
    });
    showToast(`${name} is now Party Leader!`);
  };

  const handleQuickTravel = async (locationId: string) => {
    const dest = MAP_LOCATIONS.find((l) => l.id === locationId);
    if (!dest) return;
    await saveCampaign({
      partyLocationId: dest.id,
      ...(party
        ? {
            adventuringParty: {
              ...party,
              travelObjective: `Traveling to ${dest.name}`,
              updatedAt: new Date().toISOString(),
            },
          }
        : {}),
    });
    showToast(`Party coordinated travel to ${dest.name}!`);
  };

  const handleDisbandParty = async () => {
    await saveCampaign({ adventuringParty: null });
    setConfirmDisband(false);
    showToast('Adventuring party disbanded.');
  };

  const filteredChars = characters.filter(
    (c) =>
      c.name.toLowerCase().includes(inviteSearch.toLowerCase()) ||
      c.className.toLowerCase().includes(inviteSearch.toLowerCase()) ||
      c.race.toLowerCase().includes(inviteSearch.toLowerCase())
  );

  const filteredCompanions = availableCompanions.filter(
    (n) =>
      n.name.toLowerCase().includes(inviteSearch.toLowerCase()) ||
      n.role.toLowerCase().includes(inviteSearch.toLowerCase()) ||
      n.region.toLowerCase().includes(inviteSearch.toLowerCase())
  );

  const activeSynergies = useMemo(() => {
    if (!synergyEval) return [];
    const list: Array<{ id: string; icon: string; name: string; countLabel: string; effect: string }> = [];
    synergyEval.regionalSynergies.forEach((r) => {
      if (r.activeTier) {
        list.push({
          id: `reg-${r.def.region}`,
          icon: '🌍',
          name: `${r.def.region}: ${r.activeTier.title}`,
          countLabel: `${r.count}`,
          effect: r.activeTier.effect,
        });
      }
    });
    synergyEval.activeArchetypeSynergies.forEach((a) => {
      list.push({
        id: `arch-${a.id}`,
        icon: '⚔️',
        name: a.name,
        countLabel: 'Active',
        effect: a.effect,
      });
    });
    synergyEval.activeLoreDuos.forEach((d) => {
      list.push({
        id: `duo-${d.id}`,
        icon: '✨',
        name: d.name,
        countLabel: 'Duo',
        effect: d.effect,
      });
    });
    return list;
  }, [synergyEval]);

  return (
    <div className="space-y-4">
      {/* NO PARTY YET: CALL-TO-ACTION BANNER */}
      {!party ? (
        <div className="relative overflow-hidden rounded-xl border-2 border-[#c89b3c]/70 shadow-2xl p-5 sm:p-6">
          <img
            src="/assets/aistudio/Gemini_Generated_Image_wx3ctwwx3ctwwx3c_be63a3f4.png"
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 w-full h-full object-cover object-center opacity-50"
          />
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'linear-gradient(120deg, rgba(6, 12, 24, 0.9) 0%, rgba(10, 20, 38, 0.72) 55%, rgba(6, 12, 24, 0.92) 100%)',
            }}
          />

          <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1.5 max-w-2xl">
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded bg-[#0ac8b9]/20 border border-[#0ac8b9]/60 text-[10px] font-mono uppercase font-bold text-[#5eead4]">
                  Runeterra Expedition Squad
                </span>
                <span className="text-[11px] font-mono text-[#c89b3c]">Up to 4 Champions &amp; Allies</span>
              </div>
              <h3 className="font-display font-bold text-xl sm:text-2xl text-[#f0e6d2]">
                Form Your Adventuring Party
              </h3>
              <p className="text-xs sm:text-sm text-[#cbd5e1] leading-relaxed">
                Assemble up to 4 champions or recruited Runeterra companions into a unified squad—unlocking regional synergies, shared festival &amp; trophy buffs, and coordinated overland travel.
              </p>
            </div>

            <button
              type="button"
              id="create-party-btn"
              onClick={openCreateOrEditForm}
              className="hextech-btn-gold px-5 py-3 text-xs sm:text-sm font-display font-bold uppercase tracking-wider flex items-center justify-center gap-2 shrink-0 cursor-pointer shadow-[0_0_25px_rgba(200,155,60,0.4)]"
            >
              <Plus className="w-4 h-4" />
              <span>Create Party</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {/* ACTIVE PARTY HEADER & STATUS BAR */}
          <div className="relative overflow-hidden rounded-xl border-2 border-[#c89b3c]/80 shadow-2xl p-4 sm:p-5">
            <img
              src="/assets/aistudio/Gemini_Generated_Image_wx3ctwwx3ctwwx3c_be63a3f4.png"
              alt=""
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 w-full h-full object-cover object-center opacity-35"
            />
            <div
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  'linear-gradient(120deg, rgba(5, 11, 22, 0.92) 0%, rgba(9, 20, 38, 0.8) 55%, rgba(5, 11, 22, 0.94) 100%)',
              }}
            />

            <div className="relative z-10 space-y-4">
              {/* Top Title Row */}
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-xl bg-gradient-to-br from-[#c89b3c]/30 to-[#091428] border-2 border-[#c89b3c] flex items-center justify-center text-2xl sm:text-3xl shadow-[0_0_20px_rgba(200,155,60,0.3)] shrink-0">
                    {party.emblem || '⚔️'}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="px-2 py-0.5 rounded bg-[#0ac8b9]/20 border border-[#0ac8b9]/60 text-[10px] font-mono uppercase font-bold text-[#5eead4]">
                        Active Party · {party.members.length}/4 Slots
                      </span>
                      <span className="text-[11px] font-mono text-[#facc15] flex items-center gap-1">
                        <MapPin className="w-3 h-3" />
                        {currentLoc.name}
                      </span>
                    </div>
                    <h3 className="font-display font-bold text-xl sm:text-2xl text-[#fff7e1] truncate mt-0.5">
                      {party.name}
                    </h3>
                    <p className="text-xs italic text-[#cbd5e1] truncate">&ldquo;{party.motto}&rdquo;</p>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    id="invite-party-members-btn"
                    onClick={() => setShowInviteModal(true)}
                    disabled={party.members.length >= 4}
                    className={`px-4 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                      party.members.length >= 4
                        ? 'bg-zinc-800 text-zinc-500 border border-zinc-700 cursor-not-allowed'
                        : 'hextech-btn-gold shadow-[0_0_18px_rgba(200,155,60,0.35)]'
                    }`}
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    <span>{party.members.length >= 4 ? 'Party Full (4/4)' : 'Invite Members'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={openCreateOrEditForm}
                    className="px-3 py-2 rounded-lg bg-[#091428]/90 hover:bg-[#13294a] border border-[#c89b3c]/60 text-xs font-semibold text-[#f0e6d2] flex items-center gap-1.5 cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5 text-[#c89b3c]" />
                    <span>Edit Party</span>
                  </button>

                  {confirmDisband ? (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={handleDisbandParty}
                        className="px-3 py-2 rounded-lg bg-rose-700 hover:bg-rose-600 text-white text-xs font-bold cursor-pointer"
                      >
                        Confirm Disband
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDisband(false)}
                        className="px-2.5 py-2 rounded-lg bg-zinc-800 text-zinc-300 text-xs cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDisband(true)}
                      className="px-2.5 py-2 rounded-lg bg-rose-950/60 hover:bg-rose-900/70 border border-rose-500/40 text-xs text-rose-300 flex items-center gap-1 cursor-pointer"
                      title="Disband Party"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">Disband</span>
                    </button>
                  )}
                </div>
              </div>

              {/* 4-SLOT PARTY ROSTER DISPLAY */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {[0, 1, 2, 3].map((slotIdx) => {
                  const member = hydratedMembers[slotIdx];
                  if (!member) {
                    return (
                      <button
                        key={`empty-${slotIdx}`}
                        type="button"
                        onClick={() => setShowInviteModal(true)}
                        className="group min-h-[126px] rounded-xl border-2 border-dashed border-[#1e3550] hover:border-[#0ac8b9] bg-[#040c18]/70 hover:bg-[#091a30]/80 p-4 flex flex-col items-center justify-center gap-2 transition-all cursor-pointer"
                      >
                        <div className="w-10 h-10 rounded-full bg-[#091428] border border-[#1e3550] group-hover:border-[#0ac8b9] flex items-center justify-center text-[#8fa2bd] group-hover:text-[#0ac8b9] transition-colors">
                          <UserPlus className="w-5 h-5" />
                        </div>
                        <div className="text-center">
                          <div className="text-xs font-display font-bold text-[#cbd5e1] group-hover:text-[#f0e6d2]">
                            Slot {slotIdx + 1} · Open
                          </div>
                          <div className="text-[10px] font-mono text-[#64748b] group-hover:text-[#5eead4]">
                            + Invite Champion or Ally
                          </div>
                        </div>
                      </button>
                    );
                  }

                  const isLeader = party.leaderId === member.refId;
                  return (
                    <div
                      key={member.id}
                      className={`relative rounded-xl border p-3.5 flex flex-col justify-between gap-2.5 transition-all ${
                        isLeader
                          ? 'bg-gradient-to-b from-[#1a150a]/95 to-[#091428]/95 border-[#c89b3c] shadow-[0_0_20px_rgba(200,155,60,0.22)]'
                          : 'bg-[#071222]/92 border-[#1e3550] hover:border-[#0ac8b9]/70'
                      }`}
                    >
                      <div className="flex items-start gap-2.5">
                        <div
                          onClick={() => {
                            if (member.kind === 'character' && (member as any).liveChar && onOpenCharacter) {
                              onOpenCharacter((member as any).liveChar);
                            }
                          }}
                          className={`w-12 h-12 rounded-lg overflow-hidden border-2 shrink-0 flex items-center justify-center bg-[#010a13] ${
                            isLeader ? 'border-[#facc15]' : 'border-[#0ac8b9]/70'
                          } ${member.kind === 'character' && onOpenCharacter ? 'cursor-pointer' : ''}`}
                        >
                          {member.portrait ? (
                            <img
                              src={member.portrait}
                              alt={member.name}
                              className="w-full h-full object-cover object-top"
                            />
                          ) : (
                            <span className="text-xl">{member.sigil || '🛡️'}</span>
                          )}
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1">
                            {isLeader && (
                              <span title="Party Leader" className="shrink-0">
                                <Crown className="w-3.5 h-3.5 text-[#facc15]" />
                              </span>
                            )}
                            <span className="font-display font-bold text-sm text-[#f0e6d2] truncate">
                              {member.name}
                            </span>
                          </div>
                          <div className="text-[11px] text-[#94a3b8] truncate">{member.role}</div>
                          <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                            <span
                              className={`px-1.5 py-0.2 rounded text-[9px] font-mono font-bold uppercase ${
                                member.kind === 'character'
                                  ? 'bg-[#0ac8b9]/20 text-[#5eead4] border border-[#0ac8b9]/40'
                                  : 'bg-purple-950/70 text-purple-300 border border-purple-500/40'
                              }`}
                            >
                              {member.kind === 'character'
                                ? `Lv ${member.level || 1} Hero`
                                : 'Companion'}
                            </span>
                            {(member as any).hp !== undefined && (
                              <span className="text-[10px] font-mono text-emerald-300 tabular-nums">
                                HP {(member as any).hp}/{(member as any).maxHp}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center justify-between pt-2 border-t border-[#1e3550]/70 text-[10px] font-mono">
                        {!isLeader ? (
                          <button
                            type="button"
                            onClick={() => handleSetLeader(member.refId, member.name)}
                            className="text-[#c89b3c] hover:text-[#fde047] cursor-pointer"
                          >
                            Make Leader
                          </button>
                        ) : (
                          <span className="text-[#facc15] font-bold">Party Leader</span>
                        )}
                        <button
                          type="button"
                          onClick={() => handleRemoveMember(member.refId, member.name)}
                          className="text-rose-400 hover:text-rose-300 cursor-pointer"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* PARTY STATUS BAR: ACTIVE BUFFS, SYNERGIES & TRAVEL COORDINATION */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 pt-2 border-t border-[#c89b3c]/30">
                {/* 1. Active Buffs */}
                <div className="rounded-lg bg-[#050d1a]/88 border border-emerald-500/35 p-3 space-y-1.5">
                  <div className="text-[10px] font-mono uppercase tracking-wider text-emerald-300 font-bold flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Active Party Buffs</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {campaign.activeFestivalBlessing && (
                      <span className="px-2 py-0.5 rounded bg-amber-950/80 border border-amber-500/50 text-[10px] font-mono text-amber-200">
                        {campaign.activeFestivalBlessing.icon} {campaign.activeFestivalBlessing.name}
                      </span>
                    )}
                    {activeTrophyBuffs.map((t) => (
                      <span
                        key={t.id}
                        className="px-2 py-0.5 rounded bg-emerald-950/80 border border-emerald-500/50 text-[10px] font-mono text-emerald-200"
                        title={t.buffDescription}
                      >
                        {t.icon} {t.buffName} ({t.buffStatSummary})
                      </span>
                    ))}
                    {party.activeBuffNote && (
                      <span className="px-2 py-0.5 rounded bg-cyan-950/80 border border-cyan-500/50 text-[10px] font-mono text-cyan-200">
                        ✦ {party.activeBuffNote}
                      </span>
                    )}
                    {!campaign.activeFestivalBlessing &&
                      activeTrophyBuffs.length === 0 &&
                      !party.activeBuffNote && (
                        <span className="text-[11px] text-[#8fa2bd] italic">
                          No active festival or trophy buffs. Claim a holiday blessing or toggle a Boss Trophy!
                        </span>
                      )}
                  </div>
                </div>

                {/* 2. Party Synergies */}
                <div className="rounded-lg bg-[#050d1a]/88 border border-[#0ac8b9]/35 p-3 space-y-1.5">
                  <div className="text-[10px] font-mono uppercase tracking-wider text-[#5eead4] font-bold flex items-center gap-1.5">
                    <Swords className="w-3.5 h-3.5" />
                    <span>Party Synergies ({activeSynergies.length})</span>
                  </div>
                  {activeSynergies.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5">
                      {activeSynergies.slice(0, 4).map((syn) => (
                        <span
                          key={syn.id}
                          className="px-2 py-0.5 rounded bg-[#091f34] border border-[#0ac8b9]/50 text-[10px] font-mono text-[#e0f2fe]"
                          title={syn.effect}
                        >
                          {syn.icon} {syn.name} ({syn.countLabel})
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className="text-[11px] text-[#8fa2bd] italic">
                      Invite 2+ champions to unlock Runeterra Regional &amp; Archetype Synergy bonuses.
                    </p>
                  )}
                </div>

                {/* 3. Active Travel Coordination */}
                <div className="rounded-lg bg-[#050d1a]/88 border border-[#c89b3c]/40 p-3 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-mono uppercase tracking-wider text-[#facc15] font-bold flex items-center gap-1.5">
                      <Compass className="w-3.5 h-3.5" />
                      <span>Travel Coordination</span>
                    </span>
                    {onOpenMap && (
                      <button
                        type="button"
                        onClick={onOpenMap}
                        className="text-[10px] font-mono text-[#0ac8b9] hover:underline cursor-pointer"
                      >
                        Open Map &rarr;
                      </button>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <select
                      value={currentLoc.id}
                      onChange={(e) => handleQuickTravel(e.target.value)}
                      className="flex-1 min-w-0 bg-[#091428] border border-[#1e3550] rounded px-2 py-1 text-[11px] text-[#f0e6d2] focus:border-[#c89b3c] focus:outline-none"
                      aria-label="Coordinate party travel region"
                    >
                      {MAP_LOCATIONS.map((loc) => (
                        <option key={loc.id} value={loc.id}>
                          📍 {loc.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  {party.travelObjective && (
                    <div className="text-[10px] font-mono text-[#cbd5e1] truncate">
                      Objective: <span className="text-[#f0e6d2]">{party.travelObjective}</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* CREATE / EDIT PARTY MODAL */}
      {showPartyForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/80 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-lg rounded-xl bg-[#091428] border-2 border-[#c89b3c] shadow-2xl p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-[#1e3550] pb-3">
              <div className="flex items-center gap-2">
                <Users className="w-5 h-5 text-[#c89b3c]" />
                <h3 className="font-display font-bold text-lg text-[#f0e6d2]">
                  {party ? 'Edit Adventuring Party' : 'Create Adventuring Party'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowPartyForm(false)}
                className="text-[#a0b0c8] hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSavePartyForm} className="space-y-3.5 text-xs">
              <div>
                <label className="block text-[10px] font-mono uppercase text-[#a0b0c8] mb-1">
                  Party Name *
                </label>
                <input
                  type="text"
                  required
                  value={partyName}
                  onChange={(e) => setPartyName(e.target.value)}
                  placeholder="e.g. The Hextech Vanguard, Bilgewater Privateers"
                  className="w-full bg-[#010a13] border border-[#1e3550] rounded-lg px-3 py-2 text-[#f0e6d2] focus:border-[#c89b3c] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[10px] font-mono uppercase text-[#a0b0c8] mb-1">
                  Party Emblem
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {PARTY_EMBLEMS.map((em) => (
                    <button
                      key={em}
                      type="button"
                      onClick={() => setPartyEmblem(em)}
                      className={`w-9 h-9 rounded-lg text-lg flex items-center justify-center border transition-all cursor-pointer ${
                        partyEmblem === em
                          ? 'bg-[#c89b3c]/25 border-[#facc15] scale-105'
                          : 'bg-[#010a13] border-[#1e3550] hover:border-[#c89b3c]/60'
                      }`}
                    >
                      {em}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-mono uppercase text-[#a0b0c8] mb-1">
                  Party Motto / Oath
                </label>
                <input
                  type="text"
                  value={partyMotto}
                  onChange={(e) => setPartyMotto(e.target.value)}
                  placeholder="e.g. Steel sharpens steel across every realm."
                  className="w-full bg-[#010a13] border border-[#1e3550] rounded-lg px-3 py-2 text-[#f0e6d2] focus:border-[#c89b3c] focus:outline-none"
                />
              </div>

              {!party && characters.length > 0 && (
                <div>
                  <label className="block text-[10px] font-mono uppercase text-[#a0b0c8] mb-1">
                    Founding Party Leader (Slot 1)
                  </label>
                  <select
                    value={leaderCharId}
                    onChange={(e) => setLeaderCharId(e.target.value)}
                    className="w-full bg-[#010a13] border border-[#1e3550] rounded-lg px-3 py-2 text-[#f0e6d2]"
                  >
                    {characters.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} (Lv {c.level} {c.className})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-mono uppercase text-[#a0b0c8] mb-1">
                    Travel Objective
                  </label>
                  <input
                    type="text"
                    value={partyObjective}
                    onChange={(e) => setPartyObjective(e.target.value)}
                    placeholder="e.g. Escort sky-barge to Piltover"
                    className="w-full bg-[#010a13] border border-[#1e3550] rounded-lg px-3 py-2 text-[#f0e6d2] focus:border-[#c89b3c] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-mono uppercase text-[#a0b0c8] mb-1">
                    Custom Party Buff {dmUnlocked ? '(Admin)' : '(Optional)'}
                  </label>
                  <input
                    type="text"
                    value={partyBuffNote}
                    onChange={(e) => setPartyBuffNote(e.target.value)}
                    placeholder="e.g. +1 Initiative on first round"
                    className="w-full bg-[#010a13] border border-[#1e3550] rounded-lg px-3 py-2 text-[#f0e6d2] focus:border-[#c89b3c] focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-[#1e3550]">
                <button
                  type="button"
                  onClick={() => setShowPartyForm(false)}
                  className="px-4 py-2 rounded-lg bg-[#010a13] border border-[#1e3550] text-[#a0b0c8] hover:text-white cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="hextech-btn-gold px-5 py-2 font-bold cursor-pointer"
                >
                  {party ? 'Save Party Changes' : 'Form Party'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* INVITE MEMBERS MODAL */}
      {showInviteModal && party && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/80 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-2xl rounded-xl bg-[#091428] border-2 border-[#0ac8b9] shadow-2xl p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-[#1e3550] pb-3">
              <div>
                <h3 className="font-display font-bold text-lg text-[#f0e6d2] flex items-center gap-2">
                  <UserPlus className="w-5 h-5 text-[#0ac8b9]" />
                  <span>Invite Members to {party.name}</span>
                </h3>
                <p className="text-[11px] font-mono text-[#a0b0c8]">
                  Slots Filled: {party.members.length} / 4 · Recruit Player Champions or Runeterra Companions
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowInviteModal(false)}
                className="text-[#a0b0c8] hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Tabs + Search */}
            <div className="flex flex-col sm:flex-row gap-2">
              <div className="flex items-center gap-1 p-1 rounded-lg bg-[#010a13] border border-[#1e3550] shrink-0">
                <button
                  type="button"
                  onClick={() => setInviteTab('characters')}
                  className={`px-3 py-1.5 rounded text-xs font-bold cursor-pointer ${
                    inviteTab === 'characters'
                      ? 'bg-[#0ac8b9] text-[#010a13]'
                      : 'text-[#a0b0c8] hover:text-white'
                  }`}
                >
                  Player Champions ({characters.length})
                </button>
                <button
                  type="button"
                  onClick={() => setInviteTab('companions')}
                  className={`px-3 py-1.5 rounded text-xs font-bold cursor-pointer ${
                    inviteTab === 'companions'
                      ? 'bg-[#c89b3c] text-[#010a13]'
                      : 'text-[#a0b0c8] hover:text-white'
                  }`}
                >
                  Runeterra Allies ({availableCompanions.length})
                </button>
              </div>

              <div className="relative flex-1">
                <Search className="w-3.5 h-3.5 text-[#64748b] absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={inviteSearch}
                  onChange={(e) => setInviteSearch(e.target.value)}
                  placeholder="Search by name, class, faction, or region..."
                  className="w-full bg-[#010a13] border border-[#1e3550] rounded-lg pl-8 pr-3 py-2 text-xs text-[#f0e6d2] focus:border-[#0ac8b9] focus:outline-none"
                />
              </div>
            </div>

            {/* Candidate List */}
            <div className="max-h-[52vh] overflow-y-auto space-y-2 pr-1">
              {inviteTab === 'characters' ? (
                filteredChars.length === 0 ? (
                  <div className="text-center py-8 text-xs text-[#8fa2bd]">
                    No matching player champions found.
                  </div>
                ) : (
                  filteredChars.map((c) => {
                    const alreadyIn = memberRefIds.has(c.id);
                    return (
                      <div
                        key={c.id}
                        className="flex items-center justify-between gap-3 p-3 rounded-lg bg-[#040c18] border border-[#1e3550] hover:border-[#0ac8b9]/60"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-10 h-10 rounded-lg overflow-hidden border border-[#c89b3c]/70 bg-[#091428] shrink-0 flex items-center justify-center">
                            {c.portrait ? (
                              <img src={c.portrait} alt={c.name} className="w-full h-full object-cover object-top" />
                            ) : (
                              <Shield className="w-5 h-5 text-[#c89b3c]" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <div className="font-display font-bold text-sm text-[#f0e6d2] truncate">
                              {c.name}
                            </div>
                            <div className="text-[11px] font-mono text-[#94a3b8] truncate">
                              Lv {c.level} {c.race} {c.className} · HP {c.hp}/{c.maxHp} · AC {c.ac}
                            </div>
                          </div>
                        </div>

                        <button
                          type="button"
                          disabled={alreadyIn || party.members.length >= 4}
                          onClick={(e) =>
                            handleInviteMember(
                              {
                                kind: 'character',
                                refId: c.id,
                                name: c.name,
                                role: `${c.race} ${c.className}`,
                                level: c.level,
                                portrait: c.portrait,
                              },
                              e
                            )
                          }
                          className={`px-3 py-1.5 rounded text-xs font-bold shrink-0 cursor-pointer ${
                            alreadyIn
                              ? 'bg-emerald-950/70 text-emerald-300 border border-emerald-500/40 cursor-default'
                              : party.members.length >= 4
                                ? 'bg-zinc-800 text-zinc-500 cursor-not-allowed'
                                : 'bg-[#0ac8b9] hover:bg-[#14e0cf] text-[#010a13]'
                          }`}
                        >
                          {alreadyIn ? 'In Party ✓' : '+ Invite'}
                        </button>
                      </div>
                    );
                  })
                )
              ) : filteredCompanions.length === 0 ? (
                <div className="text-center py-8 text-xs text-[#8fa2bd]">
                  No matching companions found.
                </div>
              ) : (
                filteredCompanions.map((npc) => {
                  const alreadyIn = memberRefIds.has(npc.id);
                  return (
                    <div
                      key={npc.id}
                      className="flex items-center justify-between gap-3 p-3 rounded-lg bg-[#040c18] border border-[#1e3550] hover:border-[#c89b3c]/60"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-lg overflow-hidden border border-purple-400/60 bg-[#091428] shrink-0 flex items-center justify-center">
                          {npc.portrait ? (
                            <img src={npc.portrait} alt={npc.name} className="w-full h-full object-cover object-top" />
                          ) : (
                            <span className="text-lg">{npc.sigil}</span>
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="font-display font-bold text-sm text-[#f0e6d2] truncate">
                            {npc.name}
                          </div>
                          <div className="text-[11px] font-mono text-[#94a3b8] truncate">
                            {npc.role} · {npc.region}
                          </div>
                          {npc.assist && (
                            <div className="text-[10px] font-mono text-[#facc15] truncate">
                              Combat Skill: {npc.assist}
                            </div>
                          )}
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={alreadyIn || party.members.length >= 4}
                        onClick={(e) =>
                          handleInviteMember(
                            {
                              kind: 'npc',
                              refId: npc.id,
                              name: npc.name,
                              role: npc.role,
                              region: npc.region,
                              portrait: npc.portrait || GENERATED_ART.soloNpcWardenPortrait,
                              sigil: npc.sigil,
                            },
                            e
                          )
                        }
                        className={`px-3 py-1.5 rounded text-xs font-bold shrink-0 cursor-pointer ${
                          alreadyIn
                            ? 'bg-emerald-950/70 text-emerald-300 border border-emerald-500/40 cursor-default'
                            : party.members.length >= 4
                              ? 'bg-zinc-800 text-zinc-500 cursor-not-allowed'
                              : 'bg-[#c89b3c] hover:bg-[#e0b24d] text-[#010a13]'
                        }`}
                      >
                        {alreadyIn ? 'In Party ✓' : '+ Recruit'}
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
