import React, { useEffect, useState } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  updateDoc,
  limit,
} from 'firebase/firestore';
import { db, sanitizeForFirestore } from '../../lib/firebase';
import {
  CoopGuildDocument,
  CoopPartyDocument,
  CoopPlayerProfile,
  CoopTavernMessage,
  CoopUserBan,
  HelpSupportTicket,
  SoloRegionId,
} from '../../types';
import { SOLO_ENEMIES, SOLO_REGION_LIST, SOLO_REGIONS } from '../../data/soloStoryData';
import { scaleEnemyForCoopParty } from '../../data/coopMultiplayerData';
import {
  Shield,
  Ban,
  CheckCircle2,
  Eye,
  Trash2,
  Megaphone,
  Heart,
  Swords,
  Compass,
  Users,
  Clock,
  AlertTriangle,
  XCircle,
  Building2,
  Coins,
  LifeBuoy,
  Send,
  Sparkles,
} from 'lucide-react';

interface CoopAdminConsoleProps {
  adminLabel: string;
  canWriteCloudAdmin: boolean;
  onRequireGoogleAdmin?: () => void;
  onGrantAdminSandboxResources?: () => Promise<void>;
  onToast: (msg: string) => void;
}

export const CoopAdminConsole: React.FC<CoopAdminConsoleProps> = ({
  adminLabel,
  canWriteCloudAdmin,
  onRequireGoogleAdmin,
  onGrantAdminSandboxResources,
  onToast,
}) => {
  const [subTab, setSubTab] = useState<'sessions' | 'bans' | 'tavern' | 'guilds' | 'help'>('sessions');
  const [parties, setParties] = useState<CoopPartyDocument[]>([]);
  const [profiles, setProfiles] = useState<CoopPlayerProfile[]>([]);
  const [bans, setBans] = useState<Record<string, CoopUserBan>>({});
  const [tavernMessages, setTavernMessages] = useState<CoopTavernMessage[]>([]);
  const [guilds, setGuilds] = useState<CoopGuildDocument[]>([]);
  const [helpTickets, setHelpTickets] = useState<HelpSupportTicket[]>([]);
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [spectatedPartyId, setSpectatedPartyId] = useState<string>('');

  // Broadcast & Intervention inputs
  const [globalBroadcast, setGlobalBroadcast] = useState('');
  const [partyNoteText, setPartyNoteText] = useState('');
  const [warpRegion, setWarpRegion] = useState<SoloRegionId>('piltover');
  const [ambushEnemyId, setAmbushEnemyId] = useState<string>(Object.values(SOLO_ENEMIES)[0]?.id || 'boss_zaun_inquisitor');

  // Ban Modal State
  const [banTarget, setBanTarget] = useState<CoopPlayerProfile | null>(null);
  const [banType, setBanType] = useState<'temporary' | 'permanent'>('temporary');
  const [banHours, setBanHours] = useState<number>(24);
  const [banReason, setBanReason] = useState('Disruptive conduct in Co-op Multiplayer.');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const unsubParties = onSnapshot(
      query(collection(db, 'coopParties'), limit(50)),
      (snap) => {
        const list = snap.docs
          .map((d) => ({ ...(d.data() as CoopPartyDocument), id: d.id }))
          .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
        setParties(list);
      },
      (err) => console.warn('Admin parties stream error:', err)
    );

    const unsubProfiles = onSnapshot(
      query(collection(db, 'coopProfiles'), limit(60)),
      (snap) => {
        const list = snap.docs
          .map((d) => ({ ...(d.data() as CoopPlayerProfile), uid: d.id }))
          .sort((a, b) => (b.lastSeenAt || 0) - (a.lastSeenAt || 0));
        setProfiles(list);
      },
      (err) => console.warn('Admin profiles stream error:', err)
    );

    const unsubBans = onSnapshot(
      query(collection(db, 'coopBans'), limit(50)),
      (snap) => {
        const map: Record<string, CoopUserBan> = {};
        snap.docs.forEach((d) => {
          map[d.id] = { ...(d.data() as CoopUserBan), uid: d.id };
        });
        setBans(map);
      },
      (err) => console.warn('Admin bans stream error:', err)
    );

    const unsubChat = onSnapshot(
      query(collection(db, 'coopTavernChat'), orderBy('createdAt', 'desc'), limit(40)),
      (snap) => {
        setTavernMessages(snap.docs.map((d) => ({ ...(d.data() as CoopTavernMessage), id: d.id })));
      },
      (err) => console.warn('Admin tavern stream error:', err)
    );

    const unsubGuilds = onSnapshot(
      query(collection(db, 'coopGuilds'), limit(40)),
      (snap) => {
        const list = snap.docs
          .map((d) => ({ ...(d.data() as CoopGuildDocument), id: d.id }))
          .sort((a, b) => (b.updatedAt || b.createdAt) - (a.updatedAt || a.createdAt));
        setGuilds(list);
      },
      (err) => console.warn('Admin guilds stream error:', err)
    );

    const unsubHelp = onSnapshot(
      query(collection(db, 'coopHelpTickets'), limit(40)),
      (snap) => {
        const list = snap.docs
          .map((d) => ({ ...(d.data() as HelpSupportTicket), id: d.id }))
          .sort((a, b) => (b.updatedAt || b.createdAt) - (a.updatedAt || a.createdAt));
        setHelpTickets(list);
      },
      (err) => console.warn('Admin help tickets stream error:', err)
    );

    return () => {
      unsubParties();
      unsubProfiles();
      unsubBans();
      unsubChat();
      unsubGuilds();
      unsubHelp();
    };
  }, []);

  const spectatedParty = parties.find((p) => p.id === spectatedPartyId) || parties[0] || null;

  const ensureAdminReady = (): boolean => {
    if (!canWriteCloudAdmin) {
      onToast('Sign in with the Admin Google account to execute live cloud moderation.');
      onRequireGoogleAdmin?.();
      return false;
    }
    return true;
  };

  const handleGlobalBroadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ensureAdminReady() || !globalBroadcast.trim()) return;
    setSubmitting(true);
    try {
      const msgId = `admin-msg-${Date.now()}`;
      await setDoc(
        doc(db, 'coopTavernChat', msgId),
        sanitizeForFirestore({
          id: msgId,
          uid: 'admin-console',
          username: `${adminLabel} (Admin)`,
          type: 'admin',
          title: 'Realm Admin Announcement',
          text: globalBroadcast.trim(),
          createdAt: Date.now(),
        })
      );
      setGlobalBroadcast('');
      onToast('Broadcast sent live to the Social Tavern.');
    } catch (err: any) {
      onToast(`Broadcast failed: ${err?.message || 'Permission denied'}`);
    } finally {
      setSubmitting(false);
    }
  };

  const handleHealParty = async (party: CoopPartyDocument) => {
    if (!ensureAdminReady()) return;
    const healedMembers: CoopPartyDocument['members'] = {};
    Object.entries(party.members || {}).forEach(([uid, m]) => {
      healedMembers[uid] = { ...m, hp: m.maxHp, mana: m.maxMana, down: false };
    });
    await updateDoc(
      doc(db, 'coopParties', party.id),
      sanitizeForFirestore({
        members: healedMembers,
        storyLog: [
          {
            id: `adm-heal-${Date.now()}`,
            speaker: 'Admin Intervention',
            text: `${adminLabel} restored the entire squad to full HP & Mana!`,
            tone: 'admin',
            timestamp: Date.now(),
          },
          ...(party.storyLog || []),
        ].slice(0, 40),
        updatedAt: Date.now(),
      })
    );
    onToast(`Restored ${party.name} to full HP & Mana.`);
  };

  const handleSendPartyNotice = async (party: CoopPartyDocument) => {
    if (!ensureAdminReady() || !partyNoteText.trim()) return;
    await updateDoc(
      doc(db, 'coopParties', party.id),
      sanitizeForFirestore({
        adminAnnouncement: partyNoteText.trim(),
        storyLog: [
          {
            id: `adm-note-${Date.now()}`,
            speaker: 'Admin Notice',
            text: partyNoteText.trim(),
            tone: 'admin',
            timestamp: Date.now(),
          },
          ...(party.storyLog || []),
        ].slice(0, 40),
        updatedAt: Date.now(),
      })
    );
    setPartyNoteText('');
    onToast(`Sent live Admin directive to ${party.name}.`);
  };

  const handleWarpParty = async (party: CoopPartyDocument) => {
    if (!ensureAdminReady()) return;
    const regName = SOLO_REGIONS[warpRegion]?.name || warpRegion;
    await updateDoc(
      doc(db, 'coopParties', party.id),
      sanitizeForFirestore({
        currentRegionId: warpRegion,
        activeVote: null,
        storyLog: [
          {
            id: `adm-warp-${Date.now()}`,
            speaker: 'Admin Intervention',
            text: `${adminLabel} warped the party directly to ${regName}.`,
            tone: 'admin',
            timestamp: Date.now(),
          },
          ...(party.storyLog || []),
        ].slice(0, 40),
        updatedAt: Date.now(),
      })
    );
    onToast(`Warped ${party.name} to ${regName}.`);
  };

  const handleTriggerPartyAmbush = async (party: CoopPartyDocument) => {
    if (!ensureAdminReady()) return;
    const baseEnemy = SOLO_ENEMIES[ambushEnemyId] || Object.values(SOLO_ENEMIES)[0];
    const scaled = scaleEnemyForCoopParty(baseEnemy, party.memberUids.length);
    const turnOrder: Array<{ kind: 'player' | 'enemy'; id: string; name: string; initiative: number }> = [
      ...Object.values(party.members || {}).map((m) => ({
        kind: 'player' as const,
        id: m.uid,
        name: m.characterName,
        initiative: 1 + Math.floor(Math.random() * 20) + Math.floor(((m.stats?.dex || 10) - 10) / 2),
      })),
      {
        kind: 'enemy' as const,
        id: scaled.id,
        name: scaled.name,
        initiative: 1 + Math.floor(Math.random() * 20) + 2,
      },
    ].sort((a, b) => b.initiative - a.initiative);

    await updateDoc(
      doc(db, 'coopParties', party.id),
      sanitizeForFirestore({
        status: 'combat',
        activeVote: null,
        activeBattle: {
          id: `adm-battle-${Date.now()}`,
          enemyId: scaled.id,
          enemyName: scaled.name,
          enemyTitle: scaled.title,
          enemyRegion: scaled.regionId,
          enemyPortrait: '',
          enemyHp: scaled.hp,
          enemyMaxHp: scaled.hp,
          enemyShield: 0,
          enemyAc: scaled.ac,
          enemyAttackBonus: scaled.attackBonus,
          enemyDamageDice: scaled.damageDice,
          enemySpecialName: scaled.specialName,
          enemySpecialDesc: `${scaled.specialName} (${scaled.specialType} damage)`,
          enemySpecialDamageDice: scaled.specialDice,
          enemyXpReward: scaled.xpReward,
          enemyBpXpReward: scaled.bpXpReward,
          enemyGoldReward: scaled.goldReward,
          enemyLootItem: scaled.lootItemName || '',
          round: 1,
          turnOrder,
          turnIndex: 0,
          log: [
            {
              id: `adm-bstart-${Date.now()}`,
              tone: 'system',
              text: `Admin Intervention: ${scaled.name} (${scaled.hp} HP) ambushes the party!`,
              timestamp: Date.now(),
            },
          ],
          status: 'active',
          rewardClaimedByUids: [],
        },
        updatedAt: Date.now(),
      })
    );
    onToast(`Triggered live encounter (${scaled.name}) for ${party.name}.`);
  };

  const handleDisbandParty = async (party: CoopPartyDocument) => {
    if (!ensureAdminReady()) return;
    await deleteDoc(doc(db, 'coopParties', party.id));
    onToast(`Disbanded party "${party.name}".`);
  };

  const handleIssueBan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ensureAdminReady() || !banTarget) return;
    setSubmitting(true);
    try {
      const expiresAt = banType === 'temporary' ? Date.now() + Math.max(0.25, banHours) * 3600 * 1000 : null;
      const banRecord: CoopUserBan = {
        uid: banTarget.uid,
        username: banTarget.username,
        email: banTarget.email || '',
        reason: banReason.trim() || 'Multiplayer rule violation.',
        type: banType,
        expiresAt,
        bannedBy: adminLabel,
        bannedAt: Date.now(),
        active: true,
      };
      await setDoc(doc(db, 'coopBans', banTarget.uid), sanitizeForFirestore(banRecord));
      onToast(
        `${banTarget.username} has been ${banType === 'permanent' ? 'permanently banned' : `temporarily banned for ${banHours}h`}.`
      );
      setBanTarget(null);
    } catch (err: any) {
      onToast(`Failed to issue ban: ${err?.message || 'Permission denied'}`);
    } finally {
      setSubmitting(false);
    }
  };

  const handleRevokeBan = async (uid: string, name?: string) => {
    if (!ensureAdminReady()) return;
    await deleteDoc(doc(db, 'coopBans', uid));
    onToast(`Unbanned ${name || uid}. Multiplayer access restored.`);
  };

  return (
    <div className="space-y-4">
      {/* Header & Auth Notice */}
      <div className="hextech-panel p-4 border-violet-500/70 bg-gradient-to-r from-[#130a24] to-[#081224] flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-violet-950 border border-violet-400 flex items-center justify-center shrink-0">
            <Shield className="w-5 h-5 text-violet-300" />
          </div>
          <div>
            <h2 className="font-display text-lg font-bold text-[#f0e6d2]">
              Live Multiplayer Admin Authority &amp; Moderation
            </h2>
            <p className="text-xs text-[#cbd5e1]">
              Spectate active Co-op sessions, intervene live in parties &amp; Tavern chat, and manage timed or permanent
              account bans.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {([
            { id: 'sessions', label: `Parties (${parties.length})` },
            { id: 'guilds', label: `Guilds & Sandbox (${guilds.length})` },
            { id: 'help', label: `Help Desk (${helpTickets.filter((t) => t.status === 'open').length})` },
            { id: 'bans', label: `Accounts & Bans (${profiles.length})` },
            { id: 'tavern', label: `Tavern (${tavernMessages.length})` },
          ] as const).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSubTab(tab.id)}
              className={`px-3 py-1.5 rounded text-xs font-semibold cursor-pointer ${
                subTab === tab.id
                  ? 'bg-violet-950 text-violet-200 border border-violet-400'
                  : 'bg-[#091428] text-[#a0b0c8] border border-[#1e3550] hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {!canWriteCloudAdmin && (
        <div className="p-3.5 rounded-xl bg-amber-950/60 border border-amber-500/70 text-xs text-amber-100 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
            <span>
              You are viewing in DM read-only mode. Sign in with your Admin Google account to execute live bans and
              cloud interventions.
            </span>
          </div>
          {onRequireGoogleAdmin && (
            <button
              type="button"
              onClick={onRequireGoogleAdmin}
              className="px-3 py-1.5 rounded bg-amber-500 text-slate-950 font-bold text-xs cursor-pointer"
            >
              Sign In as Admin
            </button>
          )}
        </div>
      )}

      {/* TAB 1: LIVE SESSIONS & PARTY INTERVENTIONS */}
      {subTab === 'sessions' && (
        <div className="grid grid-cols-1 lg:grid-cols-[320px_1fr] gap-4 items-start">
          <div className="hextech-panel p-3.5 space-y-2.5 border-[#1e3550]">
            <div className="text-xs font-mono uppercase tracking-wider text-[#c89b3c] flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5" />
              <span>Live Co-op Parties ({parties.length})</span>
            </div>
            {parties.length === 0 ? (
              <p className="text-xs text-[#64748b] py-6 text-center">No active multiplayer parties right now.</p>
            ) : (
              parties.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setSpectatedPartyId(p.id)}
                  className={`w-full text-left p-3 rounded-lg border transition-colors cursor-pointer ${
                    spectatedParty?.id === p.id
                      ? 'bg-[#10223d] border-[#0ac8b9]'
                      : 'bg-[#060f1e] border-[#1e3550] hover:border-[#c89b3c]/70'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display font-bold text-sm text-[#f0e6d2] truncate">{p.name}</span>
                    <span className="text-[10px] font-mono uppercase text-[#0ac8b9] shrink-0">{p.status}</span>
                  </div>
                  <div className="text-[11px] font-mono text-[#94a3b8] mt-1">
                    {p.memberUids.length}/{p.maxMembers} Players · Ch.{p.chapter} ·{' '}
                    {SOLO_REGIONS[p.currentRegionId]?.name || p.currentRegionId}
                  </div>
                </button>
              ))
            )}
          </div>

          {spectatedParty ? (
            <div className="hextech-panel p-5 space-y-4 border-[#0ac8b9]/60">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1e3550] pb-3">
                <div>
                  <div className="text-[10px] font-mono uppercase tracking-wider text-violet-300 flex items-center gap-1.5">
                    <Eye className="w-3.5 h-3.5" /> Live Spectating Session
                  </div>
                  <h3 className="font-display text-xl font-bold text-[#f0e6d2]">{spectatedParty.name}</h3>
                  <div className="text-xs font-mono text-[#94a3b8]">
                    Leader: {spectatedParty.leaderName} · Region:{' '}
                    {SOLO_REGIONS[spectatedParty.currentRegionId]?.name || spectatedParty.currentRegionId} · Runestones:{' '}
                    {spectatedParty.runestonesFound?.length || 0}/5
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => handleHealParty(spectatedParty)}
                    className="px-3 py-1.5 rounded bg-emerald-950/80 hover:bg-emerald-900 border border-emerald-500/70 text-xs font-semibold text-emerald-200 flex items-center gap-1.5 cursor-pointer"
                  >
                    <Heart className="w-3.5 h-3.5" />
                    <span>Heal Squad</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDisbandParty(spectatedParty)}
                    className="px-3 py-1.5 rounded bg-red-950/80 hover:bg-red-900 border border-red-500/70 text-xs font-semibold text-red-200 flex items-center gap-1.5 cursor-pointer"
                  >
                    <XCircle className="w-3.5 h-3.5" />
                    <span>Disband</span>
                  </button>
                </div>
              </div>

              {/* Squad Members Live Status */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {Object.values(spectatedParty.members || {}).map((m) => (
                  <div key={m.uid} className="p-3 rounded-lg bg-[#050d1b] border border-[#1e3550] flex items-center gap-3">
                    <div className="w-9 h-9 rounded-full overflow-hidden border border-[#c89b3c] bg-[#010a13] shrink-0">
                      {m.avatarUrl ? (
                        <img src={m.avatarUrl} alt={m.username} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-xs font-bold text-[#c89b3c]">
                          {m.username.charAt(0)}
                        </div>
                      )}
                    </div>
                    <div className="min-w-0 flex-1 text-xs">
                      <div className="font-bold text-[#f0e6d2] truncate">
                        {m.username} <span className="text-[#0ac8b9] font-mono">({m.characterName} Lv.{m.characterLevel})</span>
                      </div>
                      <div className="text-[11px] font-mono tabular-nums text-[#94a3b8]">
                        HP {m.hp}/{m.maxHp} · Mana {m.mana}/{m.maxMana} · AC {m.ac}
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Live Admin Interventions */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2 border-t border-[#1e3550]">
                <div className="p-3 rounded-lg bg-[#040b16] border border-[#1e3550] space-y-2">
                  <div className="text-[11px] font-mono uppercase text-[#c89b3c] flex items-center gap-1.5">
                    <Compass className="w-3.5 h-3.5" /> Warp Party Region
                  </div>
                  <div className="flex gap-2">
                    <select
                      value={warpRegion}
                      onChange={(e) => setWarpRegion(e.target.value as SoloRegionId)}
                      className="flex-1 px-2.5 py-1.5 rounded bg-[#010a13] border border-[#1e3550] text-xs text-white"
                    >
                      {SOLO_REGION_LIST.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.name}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => handleWarpParty(spectatedParty)}
                      className="px-3 py-1.5 rounded bg-[#0f223d] border border-[#0ac8b9] text-xs font-semibold text-[#0ac8b9] cursor-pointer"
                    >
                      Warp
                    </button>
                  </div>
                </div>

                <div className="p-3 rounded-lg bg-[#040b16] border border-[#1e3550] space-y-2">
                  <div className="text-[11px] font-mono uppercase text-red-400 flex items-center gap-1.5">
                    <Swords className="w-3.5 h-3.5" /> Trigger Live Encounter
                  </div>
                  <div className="flex gap-2">
                    <select
                      value={ambushEnemyId}
                      onChange={(e) => setAmbushEnemyId(e.target.value)}
                      className="flex-1 px-2.5 py-1.5 rounded bg-[#010a13] border border-[#1e3550] text-xs text-white"
                    >
                      {Object.values(SOLO_ENEMIES).map((en) => (
                        <option key={en.id} value={en.id}>
                          {en.name} ({en.hp} HP)
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => handleTriggerPartyAmbush(spectatedParty)}
                      className="px-3 py-1.5 rounded bg-red-950/90 border border-red-500 text-xs font-semibold text-red-200 cursor-pointer"
                    >
                      Spawn
                    </button>
                  </div>
                </div>
              </div>

              <div className="flex gap-2">
                <input
                  type="text"
                  value={partyNoteText}
                  onChange={(e) => setPartyNoteText(e.target.value)}
                  placeholder="Send live DM / Admin narrative directive directly into this party..."
                  className="flex-1 px-3 py-2 rounded bg-[#010a13] border border-[#1e3550] text-xs text-white focus:border-violet-400 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => handleSendPartyNotice(spectatedParty)}
                  className="px-4 py-2 rounded bg-violet-900/80 hover:bg-violet-800 border border-violet-400 text-xs font-bold text-white cursor-pointer"
                >
                  Inject Notice
                </button>
              </div>
            </div>
          ) : (
            <div className="hextech-panel p-8 text-center text-xs text-[#64748b]">
              Select an active party on the left to spectate and intervene live.
            </div>
          )}
        </div>
      )}

      {/* TAB 2: ACCOUNTS & TIMED / PERMANENT BAN CONTROLS */}
      {subTab === 'bans' && (
        <div className="hextech-panel p-4 space-y-3 border-[#1e3550]">
          <div className="text-xs font-mono uppercase tracking-wider text-[#c89b3c]">
            Registered Co-op Accounts &amp; Ban Enforcement
          </div>
          <div className="space-y-2">
            {profiles.length === 0 ? (
              <p className="text-xs text-[#64748b] py-6 text-center">No players have registered Co-op profiles yet.</p>
            ) : (
              profiles.map((p) => {
                const ban = bans[p.uid];
                const isBanned =
                  ban && ban.active && (ban.type === 'permanent' || (ban.expiresAt && ban.expiresAt > Date.now()));
                return (
                  <div
                    key={p.uid}
                    className={`p-3.5 rounded-lg border flex flex-wrap items-center justify-between gap-3 ${
                      isBanned ? 'bg-red-950/35 border-red-700/70' : 'bg-[#060f1e] border-[#1e3550]'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-full overflow-hidden border border-[#c89b3c] bg-[#010a13] shrink-0">
                        {p.avatarUrl ? (
                          <img src={p.avatarUrl} alt={p.username} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-xs font-bold text-[#c89b3c]">
                            {p.username.charAt(0)}
                          </div>
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-display font-bold text-[#f0e6d2] truncate">
                          {p.username}{' '}
                          <span className="text-xs font-mono text-[#0ac8b9]">
                            ({p.characterName || 'Hero'} Lv.{p.characterLevel || 1})
                          </span>
                        </div>
                        <div className="text-[11px] font-mono text-[#94a3b8] truncate">
                          UID: {p.uid.slice(0, 14)}… {p.email ? `· ${p.email}` : ''}
                        </div>
                        {isBanned && ban && (
                          <div className="text-[11px] font-mono text-red-300 mt-0.5 flex items-center gap-1.5">
                            <Clock className="w-3 h-3" />
                            <span>
                              {ban.type === 'permanent'
                                ? 'PERMANENT BAN'
                                : `TEMP BAN until ${new Date(ban.expiresAt!).toLocaleString()}`}{' '}
                              — {ban.reason}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {isBanned ? (
                        <button
                          type="button"
                          onClick={() => handleRevokeBan(p.uid, p.username)}
                          className="px-3.5 py-1.5 rounded bg-emerald-950 hover:bg-emerald-900 border border-emerald-500 text-xs font-bold text-emerald-200 flex items-center gap-1.5 cursor-pointer"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Unban Account</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setBanTarget(p);
                            setBanType('temporary');
                            setBanHours(24);
                            setBanReason('Disruptive conduct in Co-op Multiplayer.');
                          }}
                          className="px-3.5 py-1.5 rounded bg-red-950/90 hover:bg-red-900 border border-red-500/80 text-xs font-bold text-red-200 flex items-center gap-1.5 cursor-pointer"
                        >
                          <Ban className="w-3.5 h-3.5" />
                          <span>Ban User</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* TAB 3: LIVE TAVERN CHAT MODERATION & GLOBAL BROADCAST */}
      {subTab === 'tavern' && (
        <div className="hextech-panel p-4 space-y-4 border-[#1e3550]">
          <form onSubmit={handleGlobalBroadcast} className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={globalBroadcast}
              onChange={(e) => setGlobalBroadcast(e.target.value)}
              placeholder="Broadcast an official Admin announcement to all players in the Social Tavern..."
              className="flex-1 px-3.5 py-2 rounded bg-[#010a13] border border-violet-500/70 text-xs text-white focus:outline-none"
            />
            <button
              type="submit"
              disabled={submitting || !globalBroadcast.trim()}
              className="px-4 py-2 rounded bg-violet-900 hover:bg-violet-800 border border-violet-400 text-xs font-bold text-white flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Megaphone className="w-3.5 h-3.5" />
              <span>Broadcast to Tavern</span>
            </button>
          </form>

          <div className="space-y-2 max-h-[420px] overflow-y-auto">
            {tavernMessages.map((m) => (
              <div
                key={m.id}
                className="p-3 rounded-lg bg-[#060f1e] border border-[#1e3550] flex items-start justify-between gap-3"
              >
                <div className="min-w-0 text-xs">
                  <div className="font-bold text-[#f0e6d2]">
                    {m.username}{' '}
                    <span className="text-[10px] font-mono text-[#64748b] uppercase">({m.type})</span>
                  </div>
                  <p className="text-[#cbd5e1] mt-0.5 break-words">{m.text}</p>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    if (!ensureAdminReady()) return;
                    await deleteDoc(doc(db, 'coopTavernChat', m.id));
                    onToast('Message removed from Tavern.');
                  }}
                  className="p-1.5 rounded bg-red-950/70 hover:bg-red-900 border border-red-700/70 text-red-300 cursor-pointer shrink-0"
                  title="Delete Tavern message"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: ADMIN TESTING MODE (UNLIMITED RESOURCES) & GUILD DELETION */}
      {subTab === 'guilds' && (
        <div className="space-y-4">
          <div className="hextech-panel p-4 border-violet-400/75 bg-gradient-to-r from-[#130928] to-[#081529] flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="text-[11px] font-mono uppercase tracking-wider text-violet-300 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" /> Admin Testing Mode Active (Unlimited Resources)
              </div>
              <p className="text-xs text-[#cbd5e1]">
                While unlocked via the Admin Code, Founding Guilds (10,000 GG), Co-op Regional Shop purchases, and Guild Bank deposits automatically cost <strong>0 GG</strong> for rapid live testing.
              </p>
            </div>
            {onGrantAdminSandboxResources && (
              <button
                type="button"
                onClick={onGrantAdminSandboxResources}
                className="hextech-btn-gold px-4 py-2 text-xs font-bold flex items-center gap-1.5 shrink-0 cursor-pointer"
              >
                <Coins className="w-4 h-4" />
                <span>+50,000 Test GG &amp; Full Restore</span>
              </button>
            )}
          </div>

          <div className="hextech-panel p-4 space-y-3 border-[#1e3550]">
            <div className="text-xs font-mono uppercase tracking-wider text-[#facc15] flex items-center gap-1.5">
              <Building2 className="w-4 h-4" /> All Chartered Guilds ({guilds.length}) — Admin Deletion Authority
            </div>
            {guilds.length === 0 ? (
              <p className="text-xs text-[#64748b] py-6 text-center">No guilds currently exist.</p>
            ) : (
              <div className="space-y-2">
                {guilds.map((g) => (
                  <div
                    key={g.id}
                    className="p-3.5 rounded-lg bg-[#060f1e] border border-[#1e3550] flex flex-wrap items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="font-display font-bold text-sm text-[#f0e6d2]">
                        [{g.tag}] {g.name}
                      </div>
                      <div className="text-[11px] font-mono text-[#94a3b8]">
                        Founder: {g.ownerName} · {(g.memberUids || []).length}/{g.maxMembers || 50} Members · HQ:{' '}
                        {SOLO_REGIONS[g.hqRegionId]?.name || g.hqRegionId} · Bank: {(g.bankGold || 0).toLocaleString()} GG
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        await deleteDoc(doc(db, 'coopGuilds', g.id));
                        onToast(`[Admin] Deleted guild "${g.name}".`);
                      }}
                      className="px-3.5 py-1.5 rounded bg-red-950/90 hover:bg-red-900 border border-red-500 text-xs font-bold text-red-100 flex items-center gap-1.5 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete Guild</span>
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 5: PLAYER HELP DESK & SUPPORT MESSAGES */}
      {subTab === 'help' && (
        <div className="hextech-panel p-4 space-y-3 border-[#0ac8b9]/65">
          <div className="text-xs font-mono uppercase tracking-wider text-[#0ac8b9] flex items-center gap-1.5">
            <LifeBuoy className="w-4 h-4" /> Player Support &amp; Contact Admin Inbox ({helpTickets.length})
          </div>

          {helpTickets.length === 0 ? (
            <p className="text-xs text-[#64748b] py-6 text-center">
              No support requests submitted yet. Messages sent via the universal Help button appear here live.
            </p>
          ) : (
            <div className="space-y-3 max-h-[540px] overflow-y-auto pr-1">
              {helpTickets.map((t) => (
                <div key={t.id} className="p-4 rounded-xl bg-[#060f1e] border border-[#1e3550] space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="font-display font-bold text-sm text-[#f0e6d2]">{t.subject}</div>
                      <div className="text-[11px] font-mono text-[#94a3b8]">
                        From: {t.username} {t.email ? `(${t.email})` : ''} · Topic: {t.category} ·{' '}
                        {new Date(t.createdAt).toLocaleString()}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-mono uppercase border ${
                          t.status === 'resolved'
                            ? 'bg-emerald-950 border-emerald-400 text-emerald-200'
                            : t.status === 'replied'
                              ? 'bg-cyan-950 border-cyan-400 text-cyan-200'
                              : 'bg-amber-950 border-amber-400 text-amber-200'
                        }`}
                      >
                        {t.status}
                      </span>
                      <button
                        type="button"
                        onClick={async () => {
                          await updateDoc(
                            doc(db, 'coopHelpTickets', t.id),
                            sanitizeForFirestore({
                              status: t.status === 'resolved' ? 'open' : 'resolved',
                              updatedAt: Date.now(),
                            })
                          );
                          onToast(`Ticket "${t.subject}" updated.`);
                        }}
                        className="px-2.5 py-1 rounded bg-[#09172a] border border-emerald-500/60 text-[11px] font-bold text-emerald-200 cursor-pointer"
                      >
                        {t.status === 'resolved' ? 'Reopen' : 'Mark Resolved'}
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await deleteDoc(doc(db, 'coopHelpTickets', t.id));
                          onToast('Support ticket deleted.');
                        }}
                        className="p-1.5 rounded bg-red-950/80 border border-red-600/70 text-red-200 cursor-pointer"
                        title="Delete ticket"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <p className="text-xs text-[#e2e8f0] whitespace-pre-wrap bg-[#030914] p-3 rounded-lg border border-[#1e3550]/70">
                    {t.message}
                  </p>

                  {t.adminReply && (
                    <div className="p-2.5 rounded-lg bg-[#051a24] border border-[#0ac8b9]/60 text-xs text-[#dcf8f4]">
                      <div className="text-[10px] font-mono text-[#0ac8b9] font-bold">
                        Current Reply ({t.repliedBy || adminLabel}):
                      </div>
                      <p className="whitespace-pre-wrap mt-0.5">{t.adminReply}</p>
                    </div>
                  )}

                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={replyDrafts[t.id] || ''}
                      onChange={(e) => setReplyDrafts((prev) => ({ ...prev, [t.id]: e.target.value }))}
                      placeholder="Write an Admin reply to this player..."
                      className="flex-1 px-3 py-1.5 rounded-lg bg-[#020812] border border-[#1e3550] text-xs text-[#f0e6d2]"
                    />
                    <button
                      type="button"
                      disabled={!(replyDrafts[t.id] || '').trim()}
                      onClick={async () => {
                        const text = (replyDrafts[t.id] || '').trim();
                        if (!text) return;
                        await updateDoc(
                          doc(db, 'coopHelpTickets', t.id),
                          sanitizeForFirestore({
                            adminReply: text,
                            repliedBy: adminLabel,
                            status: 'replied',
                            updatedAt: Date.now(),
                          })
                        );
                        setReplyDrafts((prev) => ({ ...prev, [t.id]: '' }));
                        onToast(`Sent Admin reply to ${t.username}!`);
                      }}
                      className="px-3.5 py-1.5 rounded-lg bg-[#0c273b] hover:bg-[#133b59] border border-[#0ac8b9] text-xs font-bold text-[#0ac8b9] flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
                    >
                      <Send className="w-3.5 h-3.5" /> Reply
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Ban Issuance Modal */}
      {banTarget && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm p-4 flex items-center justify-center"
          onClick={(e) => {
            if (e.target === e.currentTarget) setBanTarget(null);
          }}
        >
          <form
            onSubmit={handleIssueBan}
            className="max-w-md w-full hextech-panel border-2 border-red-500 p-5 space-y-4 bg-[#070b14]"
          >
            <div className="flex items-center gap-2.5 border-b border-red-900/60 pb-3">
              <Ban className="w-5 h-5 text-red-400" />
              <h3 className="font-display text-lg font-bold text-red-100">
                Ban Account: {banTarget.username}
              </h3>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setBanType('temporary')}
                className={`py-2 px-3 rounded border text-xs font-bold cursor-pointer ${
                  banType === 'temporary'
                    ? 'bg-amber-950 border-amber-400 text-amber-200'
                    : 'bg-[#091428] border-[#1e3550] text-[#a0b0c8]'
                }`}
              >
                Temporary (Timed)
              </button>
              <button
                type="button"
                onClick={() => setBanType('permanent')}
                className={`py-2 px-3 rounded border text-xs font-bold cursor-pointer ${
                  banType === 'permanent'
                    ? 'bg-red-950 border-red-500 text-red-200'
                    : 'bg-[#091428] border-[#1e3550] text-[#a0b0c8]'
                }`}
              >
                Permanent Ban
              </button>
            </div>

            {banType === 'temporary' && (
              <div className="space-y-2">
                <label className="block text-[11px] font-mono uppercase text-[#c89b3c]">Duration (Hours)</label>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    { label: '15m', hrs: 0.25 },
                    { label: '1h', hrs: 1 },
                    { label: '6h', hrs: 6 },
                    { label: '24h', hrs: 24 },
                    { label: '7d', hrs: 168 },
                  ].map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => setBanHours(preset.hrs)}
                      className={`px-2.5 py-1 rounded text-xs font-mono border cursor-pointer ${
                        banHours === preset.hrs
                          ? 'bg-amber-900/80 border-amber-400 text-amber-100'
                          : 'bg-[#010a13] border-[#1e3550] text-[#a0b0c8]'
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
                <input
                  type="number"
                  min={0.25}
                  step={0.25}
                  value={banHours}
                  onChange={(e) => setBanHours(Math.max(0.25, Number(e.target.value) || 1))}
                  className="w-full px-3 py-2 rounded bg-[#010a13] border border-[#1e3550] text-xs font-mono text-white"
                />
              </div>
            )}

            <div>
              <label className="block text-[11px] font-mono uppercase text-[#c89b3c] mb-1">Ban Reason</label>
              <textarea
                rows={3}
                value={banReason}
                onChange={(e) => setBanReason(e.target.value)}
                required
                className="w-full px-3 py-2 rounded bg-[#010a13] border border-[#1e3550] text-xs text-white focus:border-red-400 focus:outline-none"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-[#1e3550]">
              <button
                type="button"
                onClick={() => setBanTarget(null)}
                className="px-4 py-2 rounded bg-[#091428] border border-[#1e3550] text-xs text-[#a0b0c8] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-4 py-2 rounded bg-red-700 hover:bg-red-600 text-xs font-bold text-white cursor-pointer"
              >
                {submitting ? 'Applying Ban...' : 'Confirm Ban'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
