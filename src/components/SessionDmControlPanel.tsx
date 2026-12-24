import React, { useState } from 'react';
import {
  Crown,
  X,
  BookOpen,
  Skull,
  Users,
  Swords,
  KeyRound,
  Plus,
  Trash2,
  Check,
  Copy,
  Link2,
  RefreshCw,
  ArrowUp,
  ArrowDown,
  SkipForward,
  Dices,
  UserX,
  Lock,
  Unlock,
  Play,
  Square,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCampaign } from '../context/CampaignContext';
import {
  HostedSessionDiceOverride,
  HostedSessionEncounter,
  HostedSessionNpc,
  HostedSessionPlayer,
  HostedSessionScene,
  HostedSessionTurnEntry,
  HostedSessionWeatherIcon,
} from '../types';
import {
  SESSION_BACKDROP_PRESETS,
  SESSION_WEATHER_OPTIONS,
  buildSessionInviteUrl,
  regenerateHostedSessionInvite,
  toggleHostedSessionInviteRevoked,
  updateHostedSessionPasscode,
} from '../utils/hostedSessions';

type DmPanelTab = 'story' | 'npcs' | 'players' | 'combat' | 'invites';

const QUICK_NPC_PRESETS: Array<Omit<HostedSessionNpc, 'id' | 'alive'>> = [
  {
    name: 'Piltover Enforcer',
    role: 'npc',
    title: 'Wardens Patrol Officer',
    hp: 32,
    maxHp: 32,
    ac: 15,
    attackBonus: 4,
    damageDice: '1d8+2',
    notes: 'Armed with a Hextech rifle.',
  },
  {
    name: 'Zaun Chem-Brute',
    role: 'enemy',
    title: 'Augment Enforcer',
    hp: 48,
    maxHp: 48,
    ac: 14,
    attackBonus: 6,
    damageDice: '2d6+3',
    notes: 'Deals extra poison damage when bloodied.',
  },
  {
    name: 'Noxian War-Captain',
    role: 'boss',
    title: 'Trifarian Commander',
    hp: 115,
    maxHp: 115,
    ac: 17,
    attackBonus: 8,
    damageDice: '2d8+5',
    notes: 'Leads frontline shock troopers.',
  },
  {
    name: 'Void Rift Stalker',
    role: 'enemy',
    title: 'Burrowing Predator',
    hp: 40,
    maxHp: 40,
    ac: 15,
    attackBonus: 7,
    damageDice: '1d10+4',
    notes: 'Ambushes isolated party members.',
  },
];

export const SessionDmControlPanel: React.FC = () => {
  const { user } = useAuth();
  const {
    activeSession,
    isSessionDm,
    characters,
    updateActiveSession,
    showToast,
  } = useCampaign();

  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<DmPanelTab>('story');
  const [saving, setSaving] = useState(false);

  // Story & Scene Editor form state
  const [editingSceneId, setEditingSceneId] = useState<string | null>(null);
  const [sceneChapter, setSceneChapter] = useState(1);
  const [sceneTitle, setSceneTitle] = useState('');
  const [sceneStory, setSceneStory] = useState('');
  const [sceneDialogue, setSceneDialogue] = useState('');
  const [sceneBackdropPreset, setSceneBackdropPreset] = useState(SESSION_BACKDROP_PRESETS[0].id);
  const [sceneBackdropUrl, setSceneBackdropUrl] = useState('');
  const [sceneWeatherIcon, setSceneWeatherIcon] = useState<HostedSessionWeatherIcon>('hextech');
  const [sceneWeatherLabel, setSceneWeatherLabel] = useState('Arcane Surge');

  // NPC & Enemy Manager form state
  const [npcName, setNpcName] = useState('');
  const [npcRole, setNpcRole] = useState<'npc' | 'enemy' | 'boss'>('enemy');
  const [npcTitle, setNpcTitle] = useState('');
  const [npcMaxHp, setNpcMaxHp] = useState(36);
  const [npcAc, setNpcAc] = useState(14);
  const [npcAttack, setNpcAttack] = useState(5);
  const [npcDamage, setNpcDamage] = useState('1d8+3');
  const [npcNotes, setNpcNotes] = useState('');

  // Player inventory input map
  const [newItemByUid, setNewItemByUid] = useState<Record<string, string>>({});

  // Combat & Dice Override form state
  const [encounterTitle, setEncounterTitle] = useState('Ambush at the Bridge');
  const [selectedEnemyIds, setSelectedEnemyIds] = useState<string[]>([]);
  const [overrideRoller, setOverrideRoller] = useState('Dungeon Master');
  const [overrideTarget, setOverrideTarget] = useState('Attack Roll');
  const [overrideFormula, setOverrideFormula] = useState('1d20');
  const [overrideNatural, setOverrideNatural] = useState(20);
  const [overrideModifier, setOverrideModifier] = useState(5);
  const [overrideNote, setOverrideNote] = useState('');

  // Invite Manager state
  const [copiedField, setCopiedField] = useState<null | 'code' | 'link'>(null);
  const [passcodeDraft, setPasscodeDraft] = useState('');

  // STRICT SESSION-SCOPED HOST CHECK: completely hidden & unmounted for non-DM players
  if (!activeSession || !isSessionDm || !user || activeSession.hostId !== user.uid) {
    return null;
  }

  const runSessionUpdate = async (
    patch: Parameters<typeof updateActiveSession>[0],
    successMessage?: string
  ) => {
    setSaving(true);
    try {
      await updateActiveSession(patch);
      if (successMessage) showToast(successMessage);
    } catch (err: any) {
      showToast(err?.message || 'Failed to save session update.');
    } finally {
      setSaving(false);
    }
  };

  // ---------- STORY & SCENE HANDLERS ----------
  const loadSceneIntoEditor = (scene: HostedSessionScene) => {
    setEditingSceneId(scene.id);
    setSceneChapter(scene.chapterNumber);
    setSceneTitle(scene.title);
    setSceneStory(scene.storyText);
    setSceneDialogue(scene.dialogue || '');
    setSceneBackdropPreset(scene.backdropPreset || SESSION_BACKDROP_PRESETS[0].id);
    setSceneBackdropUrl(scene.backdropUrl || '');
    setSceneWeatherIcon(scene.weatherIcon || 'hextech');
    setSceneWeatherLabel(scene.weatherLabel || 'Arcane Surge');
  };

  const resetSceneEditor = () => {
    const nextChapter = (activeSession.scenes?.length || 0) + 1;
    setEditingSceneId(null);
    setSceneChapter(nextChapter);
    setSceneTitle('');
    setSceneStory('');
    setSceneDialogue('');
    setSceneBackdropPreset(SESSION_BACKDROP_PRESETS[0].id);
    setSceneBackdropUrl('');
    setSceneWeatherIcon('hextech');
    setSceneWeatherLabel('Arcane Surge');
  };

  const handleSaveScene = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sceneTitle.trim()) {
      showToast('Enter a chapter or scene title.');
      return;
    }
    const now = Date.now();
    const existingScenes = activeSession.scenes || [];
    if (editingSceneId) {
      const updated = existingScenes.map((s) =>
        s.id === editingSceneId
          ? {
              ...s,
              chapterNumber: Math.max(1, Number(sceneChapter) || 1),
              title: sceneTitle.trim(),
              storyText: sceneStory.trim(),
              dialogue: sceneDialogue.trim(),
              backdropPreset: sceneBackdropPreset,
              backdropUrl: sceneBackdropUrl.trim(),
              weatherIcon: sceneWeatherIcon,
              weatherLabel: sceneWeatherLabel.trim() || 'Clear Skies',
              updatedAt: now,
            }
          : s
      );
      await runSessionUpdate({ scenes: updated }, 'Scene updated for this session.');
      resetSceneEditor();
    } else {
      const newScene: HostedSessionScene = {
        id: `scene-${now.toString(36)}`,
        chapterNumber: Math.max(1, Number(sceneChapter) || existingScenes.length + 1),
        title: sceneTitle.trim(),
        storyText: sceneStory.trim(),
        dialogue: sceneDialogue.trim(),
        backdropPreset: sceneBackdropPreset,
        backdropUrl: sceneBackdropUrl.trim(),
        weatherIcon: sceneWeatherIcon,
        weatherLabel: sceneWeatherLabel.trim() || 'Clear Skies',
        updatedAt: now,
      };
      await runSessionUpdate(
        {
          scenes: [...existingScenes, newScene],
          activeSceneId: newScene.id,
        },
        `Added & activated "${newScene.title}".`
      );
      resetSceneEditor();
    }
  };

  const handleDeleteScene = async (sceneId: string) => {
    const remaining = (activeSession.scenes || []).filter((s) => s.id !== sceneId);
    const nextActive =
      activeSession.activeSceneId === sceneId ? remaining[0]?.id || '' : activeSession.activeSceneId;
    await runSessionUpdate(
      { scenes: remaining, activeSceneId: nextActive },
      'Scene removed from session.'
    );
    if (editingSceneId === sceneId) resetSceneEditor();
  };

  // ---------- NPC & ENEMY HANDLERS ----------
  const handleSpawnNpc = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!npcName.trim()) {
      showToast('Enter an NPC or enemy name.');
      return;
    }
    const hpVal = Math.max(1, Number(npcMaxHp) || 20);
    const created: HostedSessionNpc = {
      id: `npc-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
      name: npcName.trim(),
      role: npcRole,
      title: npcTitle.trim() || (npcRole === 'boss' ? 'Session Boss' : npcRole === 'enemy' ? 'Hostile Combatant' : 'Story NPC'),
      hp: hpVal,
      maxHp: hpVal,
      ac: Math.max(5, Number(npcAc) || 12),
      attackBonus: Number(npcAttack) || 3,
      damageDice: npcDamage.trim() || '1d8+2',
      notes: npcNotes.trim(),
      alive: true,
    };
    await runSessionUpdate(
      { npcs: [...(activeSession.npcs || []), created] },
      `Spawned ${created.name} into this session.`
    );
    setNpcName('');
    setNpcTitle('');
    setNpcNotes('');
  };

  const handleQuickSpawnPreset = async (preset: Omit<HostedSessionNpc, 'id' | 'alive'>) => {
    const created: HostedSessionNpc = {
      ...preset,
      id: `npc-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
      alive: true,
    };
    await runSessionUpdate(
      { npcs: [...(activeSession.npcs || []), created] },
      `Spawned ${created.name}.`
    );
  };

  const handleUpdateNpc = async (npcId: string, patch: Partial<HostedSessionNpc>) => {
    const updated = (activeSession.npcs || []).map((n) => {
      if (n.id !== npcId) return n;
      const merged = { ...n, ...patch };
      merged.hp = Math.max(0, Math.min(merged.maxHp, merged.hp));
      if (patch.hp !== undefined && merged.hp === 0) {
        merged.alive = false;
      }
      return merged;
    });
    await runSessionUpdate({ npcs: updated });
  };

  const handleDeleteNpc = async (npcId: string) => {
    const remaining = (activeSession.npcs || []).filter((n) => n.id !== npcId);
    await runSessionUpdate({ npcs: remaining }, 'Removed NPC from session.');
  };

  // ---------- PLAYER CONTROLS HANDLERS ----------
  const handleUpdatePlayer = async (uid: string, patch: Partial<HostedSessionPlayer>) => {
    const existing = activeSession.players?.[uid];
    if (!existing) return;
    const merged: HostedSessionPlayer = {
      ...existing,
      ...patch,
      stats: patch.stats ? { ...existing.stats, ...patch.stats } : existing.stats,
    };
    merged.hp = Math.max(0, Math.min(merged.maxHp, merged.hp));
    merged.alignmentScore = Math.max(-100, Math.min(100, merged.alignmentScore));

    await runSessionUpdate({
      players: {
        ...(activeSession.players || {}),
        [uid]: merged,
      },
    });
  };

  const handleAssignCharacterToPlayer = async (uid: string, charId: string) => {
    const chosen = characters.find((c) => c.id === charId);
    if (!chosen) {
      await handleUpdatePlayer(uid, { characterId: '', characterName: 'Unassigned Champion' });
      return;
    }
    await handleUpdatePlayer(uid, {
      characterId: chosen.id,
      characterName: chosen.name,
      hp: chosen.hp,
      maxHp: chosen.maxHp,
      ac: chosen.ac || 13,
      stats: { ...chosen.stats },
    });
    showToast(`Assigned ${chosen.name} inside this session.`);
  };

  const handleKickPlayer = async (uid: string) => {
    if (uid === activeSession.hostId) return;
    const nextMembers = (activeSession.memberUids || []).filter((id) => id !== uid);
    const nextKicked = Array.from(new Set([...(activeSession.kickedUids || []), uid]));
    const nextPlayers = { ...(activeSession.players || {}) };
    const kickedName = nextPlayers[uid]?.displayName || 'Player';
    delete nextPlayers[uid];
    await runSessionUpdate(
      {
        memberUids: nextMembers,
        kickedUids: nextKicked,
        players: nextPlayers,
      },
      `Removed ${kickedName} from the session.`
    );
  };

  // ---------- COMBAT & DICE OVERRIDE HANDLERS ----------
  const handleStartEncounter = async () => {
    const enemies = (activeSession.npcs || []).filter(
      (n) => n.alive && (selectedEnemyIds.length > 0 ? selectedEnemyIds.includes(n.id) : n.role !== 'npc')
    );
    const playersList = Object.values(activeSession.players || {}).filter((p) => p.role !== 'dm');

    const rollInit = (bonus = 0) => Math.floor(Math.random() * 20) + 1 + bonus;
    const turnOrder: HostedSessionTurnEntry[] = [
      ...playersList.map((p) => ({
        id: `turn-p-${p.uid}`,
        name: p.characterName && p.characterName !== 'Unassigned Champion' ? p.characterName : p.displayName,
        kind: 'player' as const,
        initiative: rollInit(Math.floor(((p.stats?.dex || 10) - 10) / 2)),
        uidOrNpcId: p.uid,
      })),
      ...enemies.map((e) => ({
        id: `turn-e-${e.id}`,
        name: e.name,
        kind: 'enemy' as const,
        initiative: rollInit(Math.floor((e.attackBonus || 2) / 2)),
        uidOrNpcId: e.id,
      })),
    ].sort((a, b) => b.initiative - a.initiative);

    if (turnOrder.length === 0) {
      showToast('Spawn at least one enemy or have a player connected to start an encounter.');
      return;
    }

    const enc: HostedSessionEncounter = {
      id: `enc-${Date.now().toString(36)}`,
      title: encounterTitle.trim() || 'Session Encounter',
      active: true,
      round: 1,
      turnIndex: 0,
      turnOrder,
      enemyIds: enemies.map((e) => e.id),
      log: [
        {
          id: `log-${Date.now()}`,
          text: `DM started encounter "${encounterTitle.trim() || 'Session Encounter'}". Initiative rolled!`,
          tone: 'dm',
          timestamp: Date.now(),
        },
      ],
    };
    await runSessionUpdate({ activeEncounter: enc }, `Encounter "${enc.title}" is now live!`);
  };

  const handleMoveTurnOrder = async (index: number, delta: -1 | 1) => {
    const enc = activeSession.activeEncounter;
    if (!enc) return;
    const target = index + delta;
    if (target < 0 || target >= enc.turnOrder.length) return;
    const nextOrder = [...enc.turnOrder];
    const [moved] = nextOrder.splice(index, 1);
    nextOrder.splice(target, 0, moved);
    await runSessionUpdate({
      activeEncounter: { ...enc, turnOrder: nextOrder },
    });
  };

  const handleAdvanceTurn = async () => {
    const enc = activeSession.activeEncounter;
    if (!enc || enc.turnOrder.length === 0) return;
    const nextIdx = (enc.turnIndex + 1) % enc.turnOrder.length;
    const nextRound = nextIdx === 0 ? enc.round + 1 : enc.round;
    const activeName = enc.turnOrder[nextIdx]?.name || 'Combatant';
    await runSessionUpdate({
      activeEncounter: {
        ...enc,
        turnIndex: nextIdx,
        round: nextRound,
        log: [
          {
            id: `log-${Date.now()}`,
            text: `Round ${nextRound}: ${activeName}'s turn.`,
            tone: 'dm' as const,
            timestamp: Date.now(),
          },
          ...(enc.log || []),
        ].slice(0, 30),
      },
    });
  };

  const handleEndEncounter = async () => {
    await runSessionUpdate({ activeEncounter: null }, 'Encounter ended.');
  };

  const handleBroadcastDiceOverride = async (e: React.FormEvent) => {
    e.preventDefault();
    const nat = Number(overrideNatural) || 1;
    const mod = Number(overrideModifier) || 0;
    const total = nat + mod;
    const entry: HostedSessionDiceOverride = {
      id: `roll-${Date.now().toString(36)}`,
      rollerName: overrideRoller.trim() || 'Dungeon Master',
      targetLabel: overrideTarget.trim() || 'Check',
      formula: overrideFormula.trim() || '1d20',
      naturalRoll: nat,
      modifier: mod,
      total,
      note: overrideNote.trim(),
      isDmOverride: true,
      timestamp: Date.now(),
    };

    const nextOverrides = [entry, ...(activeSession.diceOverrides || [])].slice(0, 20);
    const nextEncounter = activeSession.activeEncounter
      ? {
          ...activeSession.activeEncounter,
          log: [
            {
              id: `log-${Date.now()}`,
              text: `DM Roll Override · ${entry.rollerName} (${entry.targetLabel}): ${entry.total} [${entry.formula} nat ${entry.naturalRoll}${entry.modifier >= 0 ? `+${entry.modifier}` : entry.modifier}]${entry.note ? ` — ${entry.note}` : ''}`,
              tone: 'dice' as const,
              timestamp: Date.now(),
            },
            ...(activeSession.activeEncounter.log || []),
          ].slice(0, 30),
        }
      : activeSession.activeEncounter;

    await runSessionUpdate(
      {
        diceOverrides: nextOverrides,
        ...(activeSession.activeEncounter ? { activeEncounter: nextEncounter } : {}),
      },
      `Broadcasted DM roll override (${total}).`
    );
    setOverrideNote('');
  };

  // ---------- INVITE MANAGER HANDLERS ----------
  const handleCopyInvite = async (text: string, field: 'code' | 'link') => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(field);
      showToast(field === 'code' ? 'Invite code copied.' : 'Invite link copied.');
      window.setTimeout(() => setCopiedField(null), 1600);
    } catch {
      showToast('Copy failed.');
    }
  };

  const handleToggleRevoke = async () => {
    setSaving(true);
    try {
      const nextRevoked = !activeSession.inviteRevoked;
      await toggleHostedSessionInviteRevoked(activeSession, nextRevoked);
      showToast(nextRevoked ? 'Invite code revoked — new joins paused.' : 'Invite code re-enabled.');
    } catch (err: any) {
      showToast(err?.message || 'Could not update invite status.');
    } finally {
      setSaving(false);
    }
  };

  const handleRegenerateInvite = async () => {
    setSaving(true);
    try {
      const nextCode = await regenerateHostedSessionInvite(activeSession);
      showToast(`Generated new invite code: ${nextCode} (old code invalidated).`);
    } catch (err: any) {
      showToast(err?.message || 'Could not regenerate invite code.');
    } finally {
      setSaving(false);
    }
  };

  const handleSavePasscode = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateHostedSessionPasscode(activeSession, passcodeDraft);
      showToast(passcodeDraft.trim() ? 'Session passcode updated.' : 'Session passcode removed.');
      setPasscodeDraft('');
    } catch (err: any) {
      showToast(err?.message || 'Could not update session passcode.');
    } finally {
      setSaving(false);
    }
  };

  const playersArray = Object.values(activeSession.players || {});

  return (
    <>
      {/* Floating DM Control Panel Button — strictly visible ONLY to session.hostId */}
      <button
        type="button"
        id="floating-dm-control-panel-btn"
        onClick={() => setIsOpen(true)}
        className="fixed bottom-20 right-4 z-[92] px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#241a08] to-[#111f38] hover:from-[#33250c] hover:to-[#192f54] border border-[#c89b3c] text-[#f0e6d2] shadow-[0_8px_28px_rgba(0,0,0,0.65)] flex items-center gap-2 text-xs sm:text-sm font-semibold transition-transform hover:-translate-y-0.5 cursor-pointer whitespace-nowrap"
        aria-label="Open DM Control Panel"
      >
        <Crown className="w-4 h-4 text-[#facc15] shrink-0" />
        <span>DM Control Panel</span>
      </button>

      {/* Full Session-Scoped DM Control Panel Drawer/Modal */}
      {isOpen && (
        <div
          className="fixed inset-0 z-[115] bg-[#010712]/80 backdrop-blur-sm flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label="Session DM Control Panel"
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsOpen(false);
          }}
        >
          <div className="w-full max-w-3xl h-full bg-[#071122] border-l border-[#c89b3c]/60 flex flex-col shadow-[0_0_60px_rgba(0,0,0,0.8)]">
            {/* Drawer Header */}
            <div className="px-5 py-4 bg-[#050d1b] border-b border-[#1e3550] flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-xs text-[#facc15] font-medium">
                  <Crown className="w-4 h-4 shrink-0" />
                  <span>Session-Scoped Dungeon Master Controls</span>
                </div>
                <h2 className="font-display text-lg font-bold text-[#f0e6d2] truncate">
                  {activeSession.name}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="h-9 w-9 rounded-lg bg-[#0b1b33] hover:bg-[#142e54] border border-[#1e3550] hover:border-[#c89b3c] text-[#cbd5e1] flex items-center justify-center cursor-pointer shrink-0"
                aria-label="Close DM Control Panel"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* 5-Tab Bar */}
            <div className="px-4 py-2.5 bg-[#040b17] border-b border-[#1e3550] flex items-center gap-1.5 overflow-x-auto">
              {[
                { id: 'story' as const, label: 'Story & Scenes', icon: BookOpen },
                { id: 'npcs' as const, label: 'NPCs & Enemies', icon: Skull },
                { id: 'players' as const, label: `Players (${playersArray.length})`, icon: Users },
                { id: 'combat' as const, label: 'Combat & Dice', icon: Swords },
                { id: 'invites' as const, label: 'Invite Manager', icon: KeyRound },
              ].map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`px-3 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-[#122645] text-[#f0e6d2] border border-[#c89b3c]/80'
                        : 'text-[#8ea3bf] hover:text-[#f0e6d2] border border-transparent'
                    }`}
                  >
                    <Icon className={`w-3.5 h-3.5 ${active ? 'text-[#facc15]' : 'text-[#6c84a3]'}`} />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Panel Content */}
            <div className="flex-1 overflow-y-auto p-5 space-y-6">
              {/* 1. STORY & SCENE EDITOR */}
              {activeTab === 'story' && (
                <div className="space-y-6">
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-semibold text-[#f0e6d2]">Session Chapters &amp; Scenes</h3>
                      <button
                        type="button"
                        onClick={resetSceneEditor}
                        className="text-xs text-[#0ac8b9] hover:text-[#5eead4] font-medium cursor-pointer"
                      >
                        New Chapter Draft
                      </button>
                    </div>
                    <div className="divide-y divide-[#1e3550]/70 rounded-lg border border-[#1e3550] bg-[#040c18]">
                      {(activeSession.scenes || []).map((sc) => {
                        const isLive = sc.id === activeSession.activeSceneId;
                        return (
                          <div key={sc.id} className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <div className="min-w-0">
                              <div className="text-sm font-semibold text-[#f0e6d2] truncate">
                                Ch. {sc.chapterNumber}: {sc.title}
                              </div>
                              <div className="text-xs text-[#8ea3bf] truncate">
                                {isLive ? 'Active Live Scene · ' : ''}
                                {sc.weatherLabel} · {sc.storyText.slice(0, 72)}
                              </div>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              {!isLive && (
                                <button
                                  type="button"
                                  disabled={saving}
                                  onClick={() =>
                                    runSessionUpdate({ activeSceneId: sc.id }, `Switched live scene to "${sc.title}".`)
                                  }
                                  className="px-2.5 py-1.5 rounded bg-[#0c2938] hover:bg-[#113b50] border border-[#0ac8b9]/60 text-xs text-[#0ac8b9] font-medium cursor-pointer whitespace-nowrap"
                                >
                                  Set Live
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => loadSceneIntoEditor(sc)}
                                className="px-2.5 py-1.5 rounded bg-[#0e203b] hover:bg-[#16325b] border border-[#2a4569] text-xs text-[#f0e6d2] cursor-pointer whitespace-nowrap"
                              >
                                Edit
                              </button>
                              {(activeSession.scenes?.length || 0) > 1 && (
                                <button
                                  type="button"
                                  disabled={saving}
                                  onClick={() => handleDeleteScene(sc.id)}
                                  className="p-1.5 rounded bg-[#210d14] hover:bg-[#35131f] border border-red-500/40 text-red-300 cursor-pointer"
                                  aria-label={`Delete ${sc.title}`}
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Add / Edit Scene Form */}
                  <form onSubmit={handleSaveScene} className="p-4 rounded-lg bg-[#040c18] border border-[#1e3550] space-y-3.5">
                    <div className="text-sm font-semibold text-[#facc15]">
                      {editingSceneId ? 'Edit Chapter / Scene' : 'Add New Chapter / Scene'}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                      <div>
                        <label className="block text-xs text-[#9fb2cb] mb-1">Chapter #</label>
                        <input
                          type="number"
                          min={1}
                          value={sceneChapter}
                          onChange={(e) => setSceneChapter(Number(e.target.value) || 1)}
                          className="w-full px-3 py-2 rounded-lg bg-[#071427] border border-[#1e3550] text-sm text-[#f0e6d2] tabular-nums"
                        />
                      </div>
                      <div className="sm:col-span-3">
                        <label className="block text-xs text-[#9fb2cb] mb-1">Scene Title</label>
                        <input
                          type="text"
                          required
                          value={sceneTitle}
                          onChange={(e) => setSceneTitle(e.target.value)}
                          placeholder="e.g. Ambush at the Zaun Chem-Elevator"
                          className="w-full px-3 py-2 rounded-lg bg-[#071427] border border-[#1e3550] text-sm text-[#f0e6d2]"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs text-[#9fb2cb] mb-1">Story Narration</label>
                      <textarea
                        rows={3}
                        value={sceneStory}
                        onChange={(e) => setSceneStory(e.target.value)}
                        placeholder="Describe what players see, hear, and discover..."
                        className="w-full px-3 py-2 rounded-lg bg-[#071427] border border-[#1e3550] text-sm text-[#f0e6d2]"
                      />
                    </div>

                    <div>
                      <label className="block text-xs text-[#9fb2cb] mb-1">Active NPC Dialogue</label>
                      <input
                        type="text"
                        value={sceneDialogue}
                        onChange={(e) => setSceneDialogue(e.target.value)}
                        placeholder='e.g. "Step away from the hex-core, travelers!"'
                        className="w-full px-3 py-2 rounded-lg bg-[#071427] border border-[#1e3550] text-sm text-[#f0e6d2]"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs text-[#9fb2cb] mb-1">Backdrop Preset</label>
                        <select
                          value={sceneBackdropPreset}
                          onChange={(e) => setSceneBackdropPreset(e.target.value)}
                          className="w-full px-3 py-2 rounded-lg bg-[#071427] border border-[#1e3550] text-sm text-[#f0e6d2]"
                        >
                          {SESSION_BACKDROP_PRESETS.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.label} ({p.region})
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs text-[#9fb2cb] mb-1">Weather Icon &amp; Condition</label>
                        <select
                          value={sceneWeatherIcon}
                          onChange={(e) => {
                            const nextId = e.target.value as HostedSessionWeatherIcon;
                            setSceneWeatherIcon(nextId);
                            const found = SESSION_WEATHER_OPTIONS.find((w) => w.id === nextId);
                            if (found) setSceneWeatherLabel(found.label);
                          }}
                          className="w-full px-3 py-2 rounded-lg bg-[#071427] border border-[#1e3550] text-sm text-[#f0e6d2]"
                        >
                          {SESSION_WEATHER_OPTIONS.map((w) => (
                            <option key={w.id} value={w.id}>
                              {w.symbol} {w.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs text-[#9fb2cb] mb-1">
                        Custom Backdrop Image URL (Optional)
                      </label>
                      <input
                        type="url"
                        value={sceneBackdropUrl}
                        onChange={(e) => setSceneBackdropUrl(e.target.value)}
                        placeholder="https://... (leave blank to use preset artwork)"
                        className="w-full px-3 py-2 rounded-lg bg-[#071427] border border-[#1e3550] text-sm text-[#f0e6d2]"
                      />
                    </div>

                    <div className="flex items-center justify-end gap-2 pt-1">
                      {editingSceneId && (
                        <button
                          type="button"
                          onClick={resetSceneEditor}
                          className="px-3.5 py-2 rounded-lg bg-[#0b1b33] border border-[#1e3550] text-xs text-[#cbd5e1] cursor-pointer"
                        >
                          Cancel
                        </button>
                      )}
                      <button
                        type="submit"
                        disabled={saving}
                        className="px-4 py-2 rounded-lg bg-[#c89b3c] hover:bg-[#dfb355] text-[#050b14] text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>{editingSceneId ? 'Save Scene Changes' : 'Add & Publish Scene'}</span>
                      </button>
                    </div>
                  </form>
                </div>
              )}

              {/* 2. NPC & ENEMY MANAGER */}
              {activeTab === 'npcs' && (
                <div className="space-y-6">
                  {/* Quick Spawn Presets */}
                  <div className="space-y-2">
                    <div className="text-xs font-semibold text-[#9fb2cb]">Quick Spawn Templates</div>
                    <div className="flex flex-wrap gap-2">
                      {QUICK_NPC_PRESETS.map((preset) => (
                        <button
                          key={preset.name}
                          type="button"
                          disabled={saving}
                          onClick={() => handleQuickSpawnPreset(preset)}
                          className="px-3 py-1.5 rounded-lg bg-[#0a1a30] hover:bg-[#132c4f] border border-[#244066] text-xs text-[#f0e6d2] flex items-center gap-1.5 cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5 text-[#0ac8b9]" />
                          <span>{preset.name}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Active NPCs & Enemies List */}
                  <div className="space-y-2.5">
                    <h3 className="text-sm font-semibold text-[#f0e6d2]">
                      Spawned NPCs &amp; Enemies ({(activeSession.npcs || []).length})
                    </h3>
                    {(activeSession.npcs || []).length === 0 ? (
                      <p className="text-xs text-[#8ea3bf]">No NPCs spawned yet.</p>
                    ) : (
                      <div className="space-y-2.5">
                        {(activeSession.npcs || []).map((npc) => (
                          <div
                            key={npc.id}
                            className="p-3.5 rounded-lg bg-[#040c18] border border-[#1e3550] space-y-2.5"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div>
                                <div className="text-sm font-semibold text-[#f0e6d2]">
                                  {npc.name}{' '}
                                  <span className="text-xs font-normal text-[#8ea3bf]">
                                    · {npc.role === 'boss' ? 'Boss' : npc.role === 'enemy' ? 'Enemy' : 'NPC'} · {npc.title}
                                  </span>
                                </div>
                                {npc.notes && <div className="text-xs text-[#8ea3bf]">{npc.notes}</div>}
                              </div>
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => handleUpdateNpc(npc.id, { alive: !npc.alive })}
                                  className={`px-2.5 py-1 rounded text-xs font-medium border cursor-pointer ${
                                    npc.alive
                                      ? 'bg-emerald-950/60 border-emerald-500/50 text-emerald-200'
                                      : 'bg-red-950/60 border-red-500/50 text-red-200'
                                  }`}
                                >
                                  {npc.alive ? 'Active' : 'Defeated'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteNpc(npc.id)}
                                  className="p-1.5 rounded bg-[#210d14] hover:bg-[#35131f] border border-red-500/40 text-red-300 cursor-pointer"
                                  aria-label={`Remove ${npc.name}`}
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-3 text-xs tabular-nums">
                              <div className="flex items-center gap-1.5">
                                <span className="text-[#8ea3bf]">HP:</span>
                                <button
                                  type="button"
                                  onClick={() => handleUpdateNpc(npc.id, { hp: npc.hp - 5 })}
                                  className="px-2 py-1 rounded bg-[#0c1d35] border border-[#244066] text-red-300 cursor-pointer"
                                >
                                  -5
                                </button>
                                <input
                                  type="number"
                                  value={npc.hp}
                                  onChange={(e) => handleUpdateNpc(npc.id, { hp: Number(e.target.value) || 0 })}
                                  className="w-16 px-2 py-1 rounded bg-[#071427] border border-[#1e3550] text-center text-[#f0e6d2]"
                                />
                                <span className="text-[#8ea3bf]">/</span>
                                <input
                                  type="number"
                                  value={npc.maxHp}
                                  onChange={(e) =>
                                    handleUpdateNpc(npc.id, { maxHp: Math.max(1, Number(e.target.value) || 1) })
                                  }
                                  className="w-16 px-2 py-1 rounded bg-[#071427] border border-[#1e3550] text-center text-[#f0e6d2]"
                                />
                                <button
                                  type="button"
                                  onClick={() => handleUpdateNpc(npc.id, { hp: npc.hp + 5, alive: true })}
                                  className="px-2 py-1 rounded bg-[#0c1d35] border border-[#244066] text-emerald-300 cursor-pointer"
                                >
                                  +5
                                </button>
                              </div>
                              <div className="flex items-center gap-1.5">
                                <span className="text-[#8ea3bf]">AC:</span>
                                <input
                                  type="number"
                                  value={npc.ac}
                                  onChange={(e) => handleUpdateNpc(npc.id, { ac: Number(e.target.value) || 10 })}
                                  className="w-14 px-2 py-1 rounded bg-[#071427] border border-[#1e3550] text-center text-[#f0e6d2]"
                                />
                              </div>
                              <div className="text-[#9fb2cb]">
                                Atk +{npc.attackBonus} ({npc.damageDice})
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Custom Spawn Form */}
                  <form onSubmit={handleSpawnNpc} className="p-4 rounded-lg bg-[#040c18] border border-[#1e3550] space-y-3">
                    <div className="text-sm font-semibold text-[#facc15]">Spawn Custom NPC or Enemy</div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <input
                        type="text"
                        required
                        value={npcName}
                        onChange={(e) => setNpcName(e.target.value)}
                        placeholder="Name"
                        className="px-3 py-2 rounded-lg bg-[#071427] border border-[#1e3550] text-sm text-[#f0e6d2]"
                      />
                      <select
                        value={npcRole}
                        onChange={(e) => setNpcRole(e.target.value as 'npc' | 'enemy' | 'boss')}
                        className="px-3 py-2 rounded-lg bg-[#071427] border border-[#1e3550] text-sm text-[#f0e6d2]"
                      >
                        <option value="npc">Friendly / Neutral NPC</option>
                        <option value="enemy">Enemy Combatant</option>
                        <option value="boss">Boss Encounter</option>
                      </select>
                      <input
                        type="text"
                        value={npcTitle}
                        onChange={(e) => setNpcTitle(e.target.value)}
                        placeholder="Title / Role"
                        className="px-3 py-2 rounded-lg bg-[#071427] border border-[#1e3550] text-sm text-[#f0e6d2]"
                      />
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      <div>
                        <label className="block text-[11px] text-[#8ea3bf] mb-1">Max HP</label>
                        <input
                          type="number"
                          min={1}
                          value={npcMaxHp}
                          onChange={(e) => setNpcMaxHp(Number(e.target.value) || 10)}
                          className="w-full px-3 py-1.5 rounded-lg bg-[#071427] border border-[#1e3550] text-sm text-[#f0e6d2] tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-[#8ea3bf] mb-1">Armor Class</label>
                        <input
                          type="number"
                          value={npcAc}
                          onChange={(e) => setNpcAc(Number(e.target.value) || 10)}
                          className="w-full px-3 py-1.5 rounded-lg bg-[#071427] border border-[#1e3550] text-sm text-[#f0e6d2] tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-[#8ea3bf] mb-1">Attack Bonus</label>
                        <input
                          type="number"
                          value={npcAttack}
                          onChange={(e) => setNpcAttack(Number(e.target.value) || 0)}
                          className="w-full px-3 py-1.5 rounded-lg bg-[#071427] border border-[#1e3550] text-sm text-[#f0e6d2] tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-[#8ea3bf] mb-1">Damage Dice</label>
                        <input
                          type="text"
                          value={npcDamage}
                          onChange={(e) => setNpcDamage(e.target.value)}
                          placeholder="1d8+3"
                          className="w-full px-3 py-1.5 rounded-lg bg-[#071427] border border-[#1e3550] text-sm text-[#f0e6d2]"
                        />
                      </div>
                    </div>
                    <input
                      type="text"
                      value={npcNotes}
                      onChange={(e) => setNpcNotes(e.target.value)}
                      placeholder="Tactics, lore, or loot notes..."
                      className="w-full px-3 py-2 rounded-lg bg-[#071427] border border-[#1e3550] text-sm text-[#f0e6d2]"
                    />
                    <div className="flex justify-end">
                      <button
                        type="submit"
                        disabled={saving}
                        className="px-4 py-2 rounded-lg bg-[#0ac8b9] hover:bg-[#14dbcb] text-[#02101a] text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Spawn into Session</span>
                      </button>
                    </div>
                  </form>
                </div>
              )}

              {/* 3. PLAYER CONTROLS */}
              {activeTab === 'players' && (
                <div className="space-y-4">
                  <p className="text-xs text-[#9fb2cb]">
                    Edit connected players&apos; HP, stats, inventory, alignment meter, and character assignments strictly within this session.
                  </p>
                  {playersArray.map((p) => {
                    const isHostPlayer = p.uid === activeSession.hostId;
                    const itemDraft = newItemByUid[p.uid] || '';
                    const alignmentLabel =
                      p.alignmentScore >= 25
                        ? 'Champion'
                        : p.alignmentScore <= -25
                          ? 'Villain'
                          : 'Neutral';

                    return (
                      <div
                        key={p.uid}
                        className="p-4 rounded-lg bg-[#040c18] border border-[#1e3550] space-y-4"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <div className="text-sm font-semibold text-[#f0e6d2]">
                              {p.displayName}{' '}
                              <span className="text-xs font-normal text-[#0ac8b9]">
                                · {isHostPlayer ? 'Dungeon Master' : 'Player'}
                              </span>
                            </div>
                            <div className="text-xs text-[#8ea3bf]">
                              Assigned Character: <strong className="text-[#f0e6d2]">{p.characterName}</strong>
                            </div>
                          </div>
                          {!isHostPlayer && (
                            <button
                              type="button"
                              disabled={saving}
                              onClick={() => handleKickPlayer(p.uid)}
                              className="px-3 py-1.5 rounded-lg bg-[#240d14] hover:bg-[#38141f] border border-red-500/50 text-xs text-red-200 flex items-center gap-1.5 cursor-pointer"
                            >
                              <UserX className="w-3.5 h-3.5" />
                              <span>Kick</span>
                            </button>
                          )}
                        </div>

                        {/* Character Assignment + HP / AC */}
                        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 tabular-nums">
                          <div className="sm:col-span-2">
                            <label className="block text-[11px] text-[#8ea3bf] mb-1">Assign Character</label>
                            <select
                              value={p.characterId || ''}
                              onChange={(e) => handleAssignCharacterToPlayer(p.uid, e.target.value)}
                              className="w-full px-2.5 py-1.5 rounded-lg bg-[#071427] border border-[#1e3550] text-xs text-[#f0e6d2]"
                            >
                              <option value="">Unassigned / Custom</option>
                              {characters.map((ch) => (
                                <option key={ch.id} value={ch.id}>
                                  {ch.name} (Lv.{ch.level} {ch.className})
                                </option>
                              ))}
                            </select>
                          </div>
                          <div>
                            <label className="block text-[11px] text-[#8ea3bf] mb-1">HP / Max HP</label>
                            <div className="flex items-center gap-1">
                              <input
                                type="number"
                                value={p.hp}
                                onChange={(e) => handleUpdatePlayer(p.uid, { hp: Number(e.target.value) || 0 })}
                                className="w-full px-2 py-1.5 rounded bg-[#071427] border border-[#1e3550] text-xs text-[#f0e6d2]"
                              />
                              <span className="text-[#8ea3bf]">/</span>
                              <input
                                type="number"
                                value={p.maxHp}
                                onChange={(e) =>
                                  handleUpdatePlayer(p.uid, { maxHp: Math.max(1, Number(e.target.value) || 1) })
                                }
                                className="w-full px-2 py-1.5 rounded bg-[#071427] border border-[#1e3550] text-xs text-[#f0e6d2]"
                              />
                            </div>
                          </div>
                          <div>
                            <label className="block text-[11px] text-[#8ea3bf] mb-1">AC</label>
                            <input
                              type="number"
                              value={p.ac}
                              onChange={(e) => handleUpdatePlayer(p.uid, { ac: Number(e.target.value) || 10 })}
                              className="w-full px-2 py-1.5 rounded bg-[#071427] border border-[#1e3550] text-xs text-[#f0e6d2]"
                            />
                          </div>
                        </div>

                        {/* 6 Core Stats */}
                        <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 tabular-nums">
                          {(['str', 'dex', 'con', 'int', 'wis', 'cha'] as const).map((statKey) => (
                            <div key={statKey}>
                              <label className="block text-[10px] uppercase text-[#8ea3bf] mb-0.5">
                                {statKey}
                              </label>
                              <input
                                type="number"
                                value={p.stats?.[statKey] ?? 10}
                                onChange={(e) =>
                                  handleUpdatePlayer(p.uid, {
                                    stats: {
                                      ...(p.stats || { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 }),
                                      [statKey]: Number(e.target.value) || 10,
                                    },
                                  })
                                }
                                className="w-full px-2 py-1 rounded bg-[#071427] border border-[#1e3550] text-xs text-center text-[#f0e6d2]"
                              />
                            </div>
                          ))}
                        </div>

                        {/* Alignment Meter */}
                        <div className="space-y-1">
                          <div className="flex items-center justify-between text-xs tabular-nums">
                            <span className="text-[#8ea3bf]">Champion / Villain Alignment</span>
                            <span className="font-medium text-[#facc15]">
                              {alignmentLabel} ({p.alignmentScore > 0 ? `+${p.alignmentScore}` : p.alignmentScore})
                            </span>
                          </div>
                          <input
                            type="range"
                            min={-100}
                            max={100}
                            step={5}
                            value={p.alignmentScore}
                            onChange={(e) =>
                              handleUpdatePlayer(p.uid, { alignmentScore: Number(e.target.value) })
                            }
                            className="w-full accent-[#0ac8b9] cursor-pointer"
                          />
                        </div>

                        {/* Session Inventory */}
                        <div className="space-y-2">
                          <div className="text-xs text-[#8ea3bf]">Session Inventory</div>
                          <div className="flex flex-wrap gap-1.5">
                            {(p.inventory || []).map((item, idx) => (
                              <span
                                key={`${item}-${idx}`}
                                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-[#09182e] border border-[#1e3550] text-xs text-[#f0e6d2]"
                              >
                                <span>{item}</span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleUpdatePlayer(p.uid, {
                                      inventory: (p.inventory || []).filter((_, i) => i !== idx),
                                    })
                                  }
                                  className="text-[#8ea3bf] hover:text-red-300 cursor-pointer"
                                  aria-label={`Remove ${item}`}
                                >
                                  <X className="w-3 h-3" />
                                </button>
                              </span>
                            ))}
                          </div>
                          <div className="flex gap-2">
                            <input
                              type="text"
                              value={itemDraft}
                              onChange={(e) =>
                                setNewItemByUid((prev) => ({ ...prev, [p.uid]: e.target.value }))
                              }
                              placeholder="Give item to player (e.g. Hextech Key)"
                              className="flex-1 px-3 py-1.5 rounded-lg bg-[#071427] border border-[#1e3550] text-xs text-[#f0e6d2]"
                            />
                            <button
                              type="button"
                              onClick={() => {
                                if (!itemDraft.trim()) return;
                                handleUpdatePlayer(p.uid, {
                                  inventory: [...(p.inventory || []), itemDraft.trim()],
                                });
                                setNewItemByUid((prev) => ({ ...prev, [p.uid]: '' }));
                              }}
                              className="px-3 py-1.5 rounded-lg bg-[#0e2240] hover:bg-[#173561] border border-[#2a4569] text-xs text-[#0ac8b9] font-semibold cursor-pointer whitespace-nowrap"
                            >
                              Add Item
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* 4. COMBAT & DICE OVERRIDE */}
              {activeTab === 'combat' && (
                <div className="space-y-6">
                  {/* Encounter Control */}
                  <div className="p-4 rounded-lg bg-[#040c18] border border-[#1e3550] space-y-4">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-sm font-semibold text-[#f0e6d2]">Live Encounter &amp; Turn Order</h3>
                      {activeSession.activeEncounter && (
                        <span className="text-xs font-mono text-red-300 tabular-nums">
                          Round {activeSession.activeEncounter.round}
                        </span>
                      )}
                    </div>

                    {!activeSession.activeEncounter ? (
                      <div className="space-y-3">
                        <input
                          type="text"
                          value={encounterTitle}
                          onChange={(e) => setEncounterTitle(e.target.value)}
                          placeholder="Encounter title"
                          className="w-full px-3 py-2 rounded-lg bg-[#071427] border border-[#1e3550] text-sm text-[#f0e6d2]"
                        />
                        <div className="space-y-1.5">
                          <div className="text-xs text-[#8ea3bf]">Select Enemies to Include (or leave blank for all active enemies):</div>
                          <div className="flex flex-wrap gap-2">
                            {(activeSession.npcs || [])
                              .filter((n) => n.alive)
                              .map((npc) => {
                                const checked = selectedEnemyIds.includes(npc.id);
                                return (
                                  <button
                                    key={npc.id}
                                    type="button"
                                    onClick={() =>
                                      setSelectedEnemyIds((prev) =>
                                        checked ? prev.filter((id) => id !== npc.id) : [...prev, npc.id]
                                      )
                                    }
                                    className={`px-2.5 py-1.5 rounded-lg text-xs border cursor-pointer ${
                                      checked
                                        ? 'bg-red-950/70 border-red-400 text-red-100'
                                        : 'bg-[#071427] border-[#1e3550] text-[#9fb2cb]'
                                    }`}
                                  >
                                    {npc.name} (HP {npc.hp})
                                  </button>
                                );
                              })}
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={saving}
                          onClick={handleStartEncounter}
                          className="px-4 py-2 rounded-lg bg-[#c89b3c] hover:bg-[#deb456] text-[#050b14] text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                        >
                          <Play className="w-3.5 h-3.5" />
                          <span>Trigger Encounter &amp; Roll Initiative</span>
                        </button>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        <div className="divide-y divide-[#1e3550]/70 rounded-lg border border-[#1e3550] bg-[#071427]">
                          {activeSession.activeEncounter.turnOrder.map((entry, idx) => {
                            const isTurn = idx === activeSession.activeEncounter!.turnIndex;
                            return (
                              <div
                                key={entry.id}
                                className={`px-3 py-2 flex items-center justify-between gap-2 text-xs tabular-nums ${
                                  isTurn ? 'bg-[#211707] text-[#facc15] font-semibold' : 'text-[#cbd5e1]'
                                }`}
                              >
                                <span>
                                  {idx + 1}. {entry.name} ({entry.kind === 'player' ? 'Player' : 'Enemy'} · Init {entry.initiative})
                                </span>
                                <div className="flex items-center gap-1">
                                  <button
                                    type="button"
                                    disabled={idx === 0}
                                    onClick={() => handleMoveTurnOrder(idx, -1)}
                                    className="p-1 rounded bg-[#0c1d35] border border-[#244066] disabled:opacity-30 cursor-pointer"
                                    aria-label="Move up in turn order"
                                  >
                                    <ArrowUp className="w-3 h-3" />
                                  </button>
                                  <button
                                    type="button"
                                    disabled={idx === activeSession.activeEncounter!.turnOrder.length - 1}
                                    onClick={() => handleMoveTurnOrder(idx, 1)}
                                    className="p-1 rounded bg-[#0c1d35] border border-[#244066] disabled:opacity-30 cursor-pointer"
                                    aria-label="Move down in turn order"
                                  >
                                    <ArrowDown className="w-3 h-3" />
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            disabled={saving}
                            onClick={handleAdvanceTurn}
                            className="px-4 py-2 rounded-lg bg-[#0ac8b9] hover:bg-[#14dbcb] text-[#02101a] text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                          >
                            <SkipForward className="w-3.5 h-3.5" />
                            <span>Next Turn</span>
                          </button>
                          <button
                            type="button"
                            disabled={saving}
                            onClick={handleEndEncounter}
                            className="px-4 py-2 rounded-lg bg-[#240d14] hover:bg-[#38141f] border border-red-500/50 text-xs text-red-200 flex items-center gap-1.5 cursor-pointer"
                          >
                            <Square className="w-3.5 h-3.5" />
                            <span>End Encounter</span>
                          </button>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Dice Roll Override */}
                  <form onSubmit={handleBroadcastDiceOverride} className="p-4 rounded-lg bg-[#040c18] border border-[#1e3550] space-y-3">
                    <div className="flex items-center gap-2 text-sm font-semibold text-[#facc15]">
                      <Dices className="w-4 h-4" />
                      <span>DM Dice Roll Override</span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <input
                        type="text"
                        value={overrideRoller}
                        onChange={(e) => setOverrideRoller(e.target.value)}
                        placeholder="Roller Name"
                        className="px-3 py-2 rounded-lg bg-[#071427] border border-[#1e3550] text-sm text-[#f0e6d2]"
                      />
                      <input
                        type="text"
                        value={overrideTarget}
                        onChange={(e) => setOverrideTarget(e.target.value)}
                        placeholder="Roll Type (e.g. Boss Saving Throw)"
                        className="px-3 py-2 rounded-lg bg-[#071427] border border-[#1e3550] text-sm text-[#f0e6d2]"
                      />
                    </div>
                    <div className="grid grid-cols-3 gap-3 tabular-nums">
                      <div>
                        <label className="block text-[11px] text-[#8ea3bf] mb-1">Formula</label>
                        <input
                          type="text"
                          value={overrideFormula}
                          onChange={(e) => setOverrideFormula(e.target.value)}
                          className="w-full px-3 py-1.5 rounded-lg bg-[#071427] border border-[#1e3550] text-sm text-[#f0e6d2]"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-[#8ea3bf] mb-1">Forced Roll</label>
                        <input
                          type="number"
                          value={overrideNatural}
                          onChange={(e) => setOverrideNatural(Number(e.target.value) || 0)}
                          className="w-full px-3 py-1.5 rounded-lg bg-[#071427] border border-[#1e3550] text-sm text-[#f0e6d2]"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-[#8ea3bf] mb-1">Modifier</label>
                        <input
                          type="number"
                          value={overrideModifier}
                          onChange={(e) => setOverrideModifier(Number(e.target.value) || 0)}
                          className="w-full px-3 py-1.5 rounded-lg bg-[#071427] border border-[#1e3550] text-sm text-[#f0e6d2]"
                        />
                      </div>
                    </div>
                    <input
                      type="text"
                      value={overrideNote}
                      onChange={(e) => setOverrideNote(e.target.value)}
                      placeholder="Narrative outcome note (visible to players)"
                      className="w-full px-3 py-2 rounded-lg bg-[#071427] border border-[#1e3550] text-sm text-[#f0e6d2]"
                    />
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs text-[#9fb2cb] tabular-nums">
                        Result Total: <strong className="text-[#0ac8b9]">{(Number(overrideNatural) || 0) + (Number(overrideModifier) || 0)}</strong>
                      </span>
                      <button
                        type="submit"
                        disabled={saving}
                        className="px-4 py-2 rounded-lg bg-[#c89b3c] hover:bg-[#dfb355] text-[#050b14] text-xs font-bold cursor-pointer"
                      >
                        Broadcast Override
                      </button>
                    </div>
                  </form>
                </div>
              )}

              {/* 5. INVITE MANAGER */}
              {activeTab === 'invites' && (
                <div className="space-y-5">
                  <div className="p-4 rounded-lg bg-[#040c18] border border-[#1e3550] space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="text-xs text-[#8ea3bf]">Session Invite Code</div>
                        <div className="font-mono text-2xl font-bold tracking-[0.24em] text-[#facc15] tabular-nums mt-0.5">
                          {activeSession.inviteCode}
                        </div>
                      </div>
                      <div className="text-xs font-medium text-[#9fb2cb]">
                        Status:{' '}
                        <span className={activeSession.inviteRevoked ? 'text-red-300' : 'text-emerald-300'}>
                          {activeSession.inviteRevoked ? 'Revoked (Joins Paused)' : 'Active'}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => handleCopyInvite(activeSession.inviteCode, 'code')}
                        className="px-3.5 py-2 rounded-lg bg-[#0e203b] hover:bg-[#17335e] border border-[#2a4569] text-xs font-semibold text-[#f0e6d2] flex items-center gap-1.5 cursor-pointer"
                      >
                        {copiedField === 'code' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5 text-[#0ac8b9]" />}
                        <span>{copiedField === 'code' ? 'Code Copied' : 'Copy Code'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleCopyInvite(buildSessionInviteUrl(activeSession.inviteCode), 'link')}
                        className="px-3.5 py-2 rounded-lg bg-[#0e203b] hover:bg-[#17335e] border border-[#2a4569] text-xs font-semibold text-[#f0e6d2] flex items-center gap-1.5 cursor-pointer"
                      >
                        {copiedField === 'link' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Link2 className="w-3.5 h-3.5 text-[#0ac8b9]" />}
                        <span>{copiedField === 'link' ? 'Link Copied' : 'Copy Invite Link'}</span>
                      </button>
                      <button
                        type="button"
                        disabled={saving}
                        onClick={handleRegenerateInvite}
                        className="px-3.5 py-2 rounded-lg bg-[#1c1608] hover:bg-[#2c220c] border border-[#c89b3c]/70 text-xs font-semibold text-[#facc15] flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        <span>Regenerate Code</span>
                      </button>
                      <button
                        type="button"
                        disabled={saving}
                        onClick={handleToggleRevoke}
                        className={`px-3.5 py-2 rounded-lg border text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-50 ${
                          activeSession.inviteRevoked
                            ? 'bg-emerald-950/60 border-emerald-500/50 text-emerald-200'
                            : 'bg-[#240d14] border-red-500/50 text-red-200'
                        }`}
                      >
                        {activeSession.inviteRevoked ? <Unlock className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                        <span>{activeSession.inviteRevoked ? 'Re-enable Invite' : 'Revoke Invite'}</span>
                      </button>
                    </div>
                  </div>

                  {/* Passcode Management */}
                  <form onSubmit={handleSavePasscode} className="p-4 rounded-lg bg-[#040c18] border border-[#1e3550] space-y-3">
                    <div className="text-sm font-semibold text-[#f0e6d2]">
                      Session Passcode ({activeSession.hasPassword ? 'Enabled' : 'None'})
                    </div>
                    <p className="text-xs text-[#8ea3bf]">
                      Enter a new passcode to require it on join, or leave blank and save to remove password protection.
                    </p>
                    <div className="flex flex-col sm:flex-row gap-2">
                      <input
                        type="password"
                        value={passcodeDraft}
                        onChange={(e) => setPasscodeDraft(e.target.value)}
                        placeholder="New passcode (or leave empty to clear)"
                        className="flex-1 px-3 py-2 rounded-lg bg-[#071427] border border-[#1e3550] text-sm text-[#f0e6d2]"
                      />
                      <button
                        type="submit"
                        disabled={saving}
                        className="px-4 py-2 rounded-lg bg-[#0ac8b9] hover:bg-[#14dbcb] text-[#02101a] text-xs font-bold cursor-pointer whitespace-nowrap"
                      >
                        Update Passcode
                      </button>
                    </div>
                  </form>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
