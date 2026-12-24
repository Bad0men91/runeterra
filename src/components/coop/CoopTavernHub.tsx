import React, { useMemo, useState } from 'react';
import {
  CoopPartyDocument,
  CoopPartyInvite,
  CoopPlayerProfile,
  CoopTavernMessage,
} from '../../types';
import { ProfileAvatarVfx, getProfileVfxPreset } from '../../utils/profileVfx';
import {
  Beer,
  Send,
  BookOpen,
  Users,
  UserPlus,
  Eye,
  Trash2,
  Shield,
  Heart,
  Sparkles,
  X,
  Check,
  Megaphone,
  Swords,
} from 'lucide-react';

interface CoopTavernHubProps {
  currentProfile: CoopPlayerProfile;
  allProfiles: CoopPlayerProfile[];
  messages: CoopTavernMessage[];
  incomingInvites: CoopPartyInvite[];
  myParty: CoopPartyDocument | null;
  isAdmin: boolean;
  onSendMessage: (payload: { type: 'chat' | 'story' | 'recruit'; title?: string; text: string }) => Promise<void>;
  onDeleteMessage: (msgId: string) => Promise<void>;
  onInvitePlayer: (target: CoopPlayerProfile) => Promise<void>;
  onRespondInvite: (invite: CoopPartyInvite, accept: boolean) => Promise<void>;
  onJoinPartyById: (partyId: string) => Promise<void>;
  onOpenCreateParty: () => void;
}

export const CoopTavernHub: React.FC<CoopTavernHubProps> = ({
  currentProfile,
  allProfiles,
  messages,
  incomingInvites,
  myParty,
  isAdmin,
  onSendMessage,
  onDeleteMessage,
  onInvitePlayer,
  onRespondInvite,
  onJoinPartyById,
  onOpenCreateParty,
}) => {
  const [composerMode, setComposerMode] = useState<'chat' | 'story'>('chat');
  const [storyTitle, setStoryTitle] = useState('');
  const [messageText, setMessageText] = useState('');
  const [sending, setSending] = useState(false);
  const [inspectedProfile, setInspectedProfile] = useState<CoopPlayerProfile | null>(null);
  const [filterMode, setFilterMode] = useState<'all' | 'story' | 'recruit'>('all');

  const now = Date.now();
  const sortedProfiles = useMemo(() => {
    return [...allProfiles].sort((a, b) => {
      const aOnline = a.online && now - (a.lastSeenAt || 0) < 10 * 60 * 1000 ? 1 : 0;
      const bOnline = b.online && now - (b.lastSeenAt || 0) < 10 * 60 * 1000 ? 1 : 0;
      if (aOnline !== bOnline) return bOnline - aOnline;
      return (b.characterLevel || 1) - (a.characterLevel || 1);
    });
  }, [allProfiles, now]);

  const filteredMessages = useMemo(() => {
    if (filterMode === 'all') return messages;
    return messages.filter((m) => m.type === filterMode);
  }, [messages, filterMode]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = messageText.trim();
    if (!clean) return;
    setSending(true);
    try {
      await onSendMessage({
        type: composerMode,
        title: composerMode === 'story' ? storyTitle.trim() || 'A Tale from the Road' : undefined,
        text: clean,
      });
      setMessageText('');
      setStoryTitle('');
    } finally {
      setSending(false);
    }
  };

  const handlePostRecruit = async () => {
    if (!myParty) {
      onOpenCreateParty();
      return;
    }
    const openSlots = Math.max(0, myParty.maxMembers - myParty.memberUids.length);
    if (openSlots <= 0) return;
    setSending(true);
    try {
      await onSendMessage({
        type: 'recruit',
        title: `Recruiting for ${myParty.name}`,
        text: `Seeking ${openSlots} real adventurer${openSlots > 1 ? 's' : ''} for Chapter ${myParty.chapter} in ${myParty.currentRegionId.replace('_', ' ')}! Click Join Squad to rally up.`,
      });
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Incoming Party Invites Banner */}
      {incomingInvites.length > 0 && (
        <div className="rounded-xl border border-[#0ac8b9]/80 bg-[#061c2c]/95 p-4 space-y-2.5 shadow-[0_0_24px_rgba(10,200,185,0.18)]">
          <div className="text-xs font-display font-bold uppercase tracking-wider text-[#0ac8b9] flex items-center gap-2">
            <UserPlus className="w-4 h-4" />
            <span>Incoming Co-op Party Invitations ({incomingInvites.length})</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {incomingInvites.map((inv) => (
              <div
                key={inv.id}
                className="flex items-center justify-between gap-3 p-3 rounded-lg bg-[#040d1a] border border-[#1e3550]"
              >
                <div className="min-w-0">
                  <div className="text-xs font-bold text-[#f0e6d2] truncate">{inv.partyName}</div>
                  <div className="text-[11px] text-[#94a3b8] truncate">
                    Invited by <strong className="text-[#0ac8b9]">{inv.fromUsername}</strong>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => onRespondInvite(inv, true)}
                    className="px-3 py-1.5 rounded bg-emerald-900/80 hover:bg-emerald-800 border border-emerald-400/70 text-[11px] font-bold text-emerald-100 flex items-center gap-1 cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Join</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onRespondInvite(inv, false)}
                    className="px-2.5 py-1.5 rounded bg-[#091428] hover:bg-red-950/60 border border-[#1e3550] text-[11px] text-[#a0b0c8] hover:text-red-200 cursor-pointer"
                  >
                    Decline
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Main 2-Column Social Tavern Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_340px] gap-5 items-start">
        {/* LEFT: Live Tavern Chat & Adventure Stories */}
        <section className="hextech-panel border-[#c89b3c]/70 overflow-hidden flex flex-col">
          <div className="p-4 bg-gradient-to-r from-[#0a1628] via-[#091426] to-[#060f1d] border-b border-[#1e3550] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-[#1c1408] border border-[#c89b3c] flex items-center justify-center shrink-0">
                <Beer className="w-5 h-5 text-[#facc15]" />
              </div>
              <div>
                <h2 className="font-display text-lg font-bold text-[#f0e6d2]">
                  Runeterra Social Tavern &amp; Story Hall
                </h2>
                <p className="text-xs text-[#94a3b8]">
                  Chat live, share adventure tales, inspect heroes, and recruit real players into your party.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              {(['all', 'story', 'recruit'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setFilterMode(tab)}
                  className={`px-3 py-1.5 rounded text-xs font-semibold capitalize cursor-pointer transition-colors ${
                    filterMode === tab
                      ? 'bg-[#0f223d] text-[#0ac8b9] border border-[#0ac8b9]/80'
                      : 'bg-[#010a13] text-[#a0b0c8] border border-[#1e3550] hover:text-white'
                  }`}
                >
                  {tab === 'all' ? 'All Feed' : tab === 'story' ? 'Shared Tales' : 'Recruiting'}
                </button>
              ))}
            </div>
          </div>

          {/* Live Feed Stream */}
          <div className="p-4 space-y-3 h-[460px] overflow-y-auto bg-[#030914]">
            {filteredMessages.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center text-xs text-[#64748b] space-y-2">
                <Beer className="w-8 h-8 text-[#c89b3c]/50" />
                <p>The Tavern hearth is warm and quiet. Say hello, post a story, or recruit a squad!</p>
              </div>
            ) : (
              filteredMessages.map((msg) => {
                const isStory = msg.type === 'story';
                const isRecruit = msg.type === 'recruit';
                const isAdminPost = msg.type === 'admin';
                const canDelete = isAdmin || msg.uid === currentProfile.uid;

                return (
                  <article
                    key={msg.id}
                    className={`rounded-lg border p-3.5 transition-colors ${
                      isAdminPost
                        ? 'bg-[#1f1030]/80 border-violet-500/70'
                        : isStory
                        ? 'bg-[#141108]/90 border-[#c89b3c]/70'
                        : isRecruit
                        ? 'bg-[#061c26]/90 border-[#0ac8b9]/70'
                        : 'bg-[#081222]/90 border-[#1e3550]'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <ProfileAvatarVfx
                        src={msg.avatarUrl}
                        name={msg.username}
                        vfxId={msg.profileVfx || allProfiles.find((ap) => ap.uid === msg.uid)?.profileVfx}
                        sizeClass="w-9 h-9 text-xs"
                      />

                      <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-1.5 text-xs">
                            <span
                              className={`font-display font-bold ${
                                getProfileVfxPreset(
                                  msg.profileVfx || allProfiles.find((ap) => ap.uid === msg.uid)?.profileVfx
                                ).nameGlowClass
                              }`}
                            >
                              {msg.username}
                            </span>
                            {msg.characterName && (
                              <>
                                <span className="text-[#64748b]" aria-hidden="true">·</span>
                                <span className="text-[#0ac8b9] font-mono text-[11px]">
                                  {msg.characterName} Lv.{msg.characterLevel || 1}
                                </span>
                              </>
                            )}
                            <span className="text-[#64748b]" aria-hidden="true">·</span>
                            <span className="text-[10px] font-mono text-[#64748b] tabular-nums">
                              {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </span>
                            {isAdminPost && (
                              <span className="text-[10px] font-mono font-bold text-violet-300 uppercase">
                                · Admin Broadcast
                              </span>
                            )}
                            {isStory && (
                              <span className="text-[10px] font-mono font-bold text-[#facc15] uppercase">
                                · Tavern Tale
                              </span>
                            )}
                          </div>

                          {canDelete && (
                            <button
                              type="button"
                              onClick={() => onDeleteMessage(msg.id)}
                              title="Delete message"
                              className="text-[#64748b] hover:text-red-400 p-1 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>

                        {msg.title && (
                          <div className="font-display font-bold text-sm text-[#facc15] mt-1">{msg.title}</div>
                        )}
                        <p className="text-xs sm:text-[13px] text-[#e2e8f0] mt-1 leading-relaxed whitespace-pre-wrap break-words">
                          {msg.text}
                        </p>

                        {isRecruit && msg.partyId && (!myParty || myParty.id !== msg.partyId) && (
                          <div className="mt-2.5">
                            <button
                              type="button"
                              onClick={() => onJoinPartyById(msg.partyId!)}
                              className="px-3.5 py-1.5 rounded bg-[#0d2d3b] hover:bg-[#124054] border border-[#0ac8b9] text-xs font-bold text-[#0ac8b9] inline-flex items-center gap-1.5 cursor-pointer"
                            >
                              <Swords className="w-3.5 h-3.5" />
                              <span>Join {msg.partyName || 'Co-op Squad'}</span>
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })
            )}
          </div>

          {/* Tavern Composer */}
          <form onSubmit={handleSubmit} className="p-4 bg-[#060f1e] border-t border-[#1e3550] space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setComposerMode('chat')}
                  className={`px-3 py-1.5 rounded text-xs font-semibold cursor-pointer ${
                    composerMode === 'chat'
                      ? 'bg-[#0f223d] text-[#0ac8b9] border border-[#0ac8b9]'
                      : 'bg-[#010a13] text-[#a0b0c8] border border-[#1e3550]'
                  }`}
                >
                  Live Chat
                </button>
                <button
                  type="button"
                  onClick={() => setComposerMode('story')}
                  className={`px-3 py-1.5 rounded text-xs font-semibold flex items-center gap-1.5 cursor-pointer ${
                    composerMode === 'story'
                      ? 'bg-[#241a08] text-[#facc15] border border-[#c89b3c]'
                      : 'bg-[#010a13] text-[#a0b0c8] border border-[#1e3550]'
                  }`}
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>Share Story</span>
                </button>
              </div>

              <button
                type="button"
                onClick={handlePostRecruit}
                disabled={sending}
                className="px-3 py-1.5 rounded bg-[#092431] hover:bg-[#0e364a] border border-[#0ac8b9]/75 text-xs font-semibold text-[#0ac8b9] flex items-center gap-1.5 cursor-pointer"
              >
                <Megaphone className="w-3.5 h-3.5" />
                <span>{myParty ? 'Post Squad Recruit Ad' : 'Create & Recruit Party'}</span>
              </button>
            </div>

            {composerMode === 'story' && (
              <input
                type="text"
                value={storyTitle}
                onChange={(e) => setStoryTitle(e.target.value)}
                maxLength={80}
                placeholder="Story Title (e.g. How We Barely Survived the Freljord Shaman)"
                className="w-full px-3 py-2 rounded bg-[#010a13] border border-[#c89b3c]/60 text-xs text-[#facc15] placeholder:text-[#64748b] focus:outline-none"
              />
            )}

            <div className="flex gap-2">
              <input
                type="text"
                value={messageText}
                onChange={(e) => setMessageText(e.target.value)}
                maxLength={500}
                placeholder={
                  composerMode === 'story'
                    ? 'Share a legendary battle tale or discovery with the Tavern...'
                    : 'Chat with fellow Runeterra adventurers...'
                }
                className="flex-1 px-3.5 py-2.5 rounded-lg bg-[#010a13] border border-[#1e3550] focus:border-[#0ac8b9] text-xs sm:text-sm text-white focus:outline-none"
              />
              <button
                type="submit"
                disabled={sending || !messageText.trim()}
                className="hextech-btn-gold px-4 py-2 text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50 shrink-0"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Send</span>
              </button>
            </div>
          </form>
        </section>

        {/* RIGHT: Live Adventurer Roster & Player Profile Inspector */}
        <aside className="hextech-panel border-[#1e3550] overflow-hidden flex flex-col">
          <div className="p-4 bg-[#071326] border-b border-[#1e3550] flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-[#0ac8b9]" />
              <h3 className="font-display text-sm font-bold uppercase tracking-wider text-[#f0e6d2]">
                Tavern Adventurers
              </h3>
            </div>
            <span className="text-xs font-mono tabular-nums text-[#0ac8b9]">{sortedProfiles.length} Players</span>
          </div>

          <div className="p-3 space-y-2 max-h-[560px] overflow-y-auto bg-[#030914]">
            {sortedProfiles.map((p) => {
              const isOnline = p.online && now - (p.lastSeenAt || 0) < 10 * 60 * 1000;
              const isSelf = p.uid === currentProfile.uid;
              const alreadyInMyParty = Boolean(myParty && myParty.memberUids.includes(p.uid));

              const vfxPreset = getProfileVfxPreset(p.profileVfx);

              return (
                <div
                  key={p.uid}
                  className={`p-3 rounded-lg bg-[#081324] border transition-colors space-y-2 ${vfxPreset.cardAuraClass}`}
                >
                  <div className="flex items-center gap-2.5">
                    <ProfileAvatarVfx
                      src={p.avatarUrl}
                      name={p.username}
                      vfxId={p.profileVfx}
                      sizeClass="w-10 h-10 text-sm"
                      showOnlineDot
                      isOnline={isOnline}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1">
                        <span className={`font-display font-bold text-xs truncate ${vfxPreset.nameGlowClass}`}>
                          {p.username} {isSelf ? '(You)' : ''}
                        </span>
                        <span className={`text-[10px] font-mono ${isOnline ? 'text-emerald-300' : 'text-[#64748b]'}`}>
                          {isOnline ? 'Online' : 'Offline'}
                        </span>
                      </div>
                      <div className="text-[11px] font-mono text-[#0ac8b9] truncate">
                        {p.characterName || 'Adventurer'} · Lv.{p.characterLevel || 1} {p.characterClass || ''}
                      </div>
                    </div>
                  </div>

                  {p.bio && <p className="text-[11px] text-[#94a3b8] line-clamp-2">{p.bio}</p>}

                  <div className="flex items-center gap-1.5 pt-1">
                    <button
                      type="button"
                      onClick={() => setInspectedProfile(p)}
                      className="flex-1 py-1.5 px-2.5 rounded bg-[#040d1a] hover:bg-[#102642] border border-[#1e3550] text-[11px] font-semibold text-[#cbd5e1] flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5 text-[#c89b3c]" />
                      <span>Inspect</span>
                    </button>

                    {!isSelf && !alreadyInMyParty && (
                      <button
                        type="button"
                        onClick={() => onInvitePlayer(p)}
                        className="flex-1 py-1.5 px-2.5 rounded bg-[#092431] hover:bg-[#10394d] border border-[#0ac8b9]/75 text-[11px] font-semibold text-[#0ac8b9] flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <UserPlus className="w-3.5 h-3.5" />
                        <span>Invite</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </aside>
      </div>

      {/* Player & Character Profile Inspection Modal */}
      {inspectedProfile && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm p-4 flex items-center justify-center"
          onClick={(e) => {
            if (e.target === e.currentTarget) setInspectedProfile(null);
          }}
        >
          <div className={`max-w-lg w-full hextech-panel border-2 overflow-hidden shadow-2xl ${getProfileVfxPreset(inspectedProfile.profileVfx).cardAuraClass}`}>
            <div className="p-5 bg-gradient-to-r from-[#0a182e] to-[#050d1a] border-b border-[#1e3550] flex items-center justify-between gap-3">
              <div className="flex items-center gap-3.5 min-w-0">
                <ProfileAvatarVfx
                  src={inspectedProfile.avatarUrl}
                  name={inspectedProfile.username}
                  vfxId={inspectedProfile.profileVfx}
                  sizeClass="w-14 h-14 text-xl"
                />
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className={`font-display text-xl font-bold truncate ${getProfileVfxPreset(inspectedProfile.profileVfx).nameGlowClass}`}>
                      {inspectedProfile.username}
                    </h3>
                    {inspectedProfile.profileVfx && inspectedProfile.profileVfx !== 'none' && (
                      <span className="px-1.5 py-0.5 rounded bg-[#020812] border border-[#1e3550] text-[9px] font-mono text-[#0ac8b9] uppercase">
                        {getProfileVfxPreset(inspectedProfile.profileVfx).badgeText}
                      </span>
                    )}
                  </div>
                  <div className="text-xs font-mono text-[#0ac8b9] truncate">
                    {inspectedProfile.characterName || 'Adventurer'} · Level {inspectedProfile.characterLevel || 1}{' '}
                    {inspectedProfile.characterClass || ''}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setInspectedProfile(null)}
                className="p-1.5 rounded bg-[#091428] border border-[#1e3550] text-[#a0b0c8] hover:text-white cursor-pointer"
                aria-label="Close player inspection modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 bg-[#040a15]">
              {inspectedProfile.bio && (
                <p className="text-xs text-[#cbd5e1] italic">&ldquo;{inspectedProfile.bio}&rdquo;</p>
              )}

              <div className="grid grid-cols-3 gap-2.5 text-center font-mono tabular-nums">
                <div className="p-2.5 rounded-lg bg-[#081324] border border-[#1e3550]">
                  <div className="text-[10px] uppercase text-[#94a3b8] flex items-center justify-center gap-1">
                    <Heart className="w-3 h-3 text-emerald-400" /> HP
                  </div>
                  <div className="text-sm font-bold text-emerald-300 mt-0.5">
                    {inspectedProfile.characterHp}/{inspectedProfile.characterMaxHp}
                  </div>
                </div>
                <div className="p-2.5 rounded-lg bg-[#081324] border border-[#1e3550]">
                  <div className="text-[10px] uppercase text-[#94a3b8] flex items-center justify-center gap-1">
                    <Sparkles className="w-3 h-3 text-cyan-400" /> Mana
                  </div>
                  <div className="text-sm font-bold text-cyan-300 mt-0.5">
                    {inspectedProfile.characterMana}/{inspectedProfile.characterMaxMana}
                  </div>
                </div>
                <div className="p-2.5 rounded-lg bg-[#081324] border border-[#1e3550]">
                  <div className="text-[10px] uppercase text-[#94a3b8] flex items-center justify-center gap-1">
                    <Shield className="w-3 h-3 text-[#facc15]" /> AC
                  </div>
                  <div className="text-sm font-bold text-[#facc15] mt-0.5">{inspectedProfile.characterAc || 12}</div>
                </div>
              </div>

              {inspectedProfile.characterStats && (
                <div className="grid grid-cols-6 gap-1.5 text-center font-mono tabular-nums">
                  {(['str', 'dex', 'con', 'int', 'wis', 'cha'] as const).map((stat) => (
                    <div key={stat} className="p-2 rounded bg-[#081324] border border-[#1e3550]">
                      <div className="text-[10px] uppercase text-[#64748b]">{stat}</div>
                      <div className="text-sm font-bold text-[#f0e6d2]">
                        {inspectedProfile.characterStats?.[stat] ?? 10}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2 border-t border-[#1e3550]">
                <button
                  type="button"
                  onClick={() => setInspectedProfile(null)}
                  className="px-4 py-2 rounded bg-[#091428] border border-[#1e3550] text-xs text-[#a0b0c8] cursor-pointer"
                >
                  Close
                </button>
                {inspectedProfile.uid !== currentProfile.uid && (
                  <button
                    type="button"
                    onClick={async () => {
                      await onInvitePlayer(inspectedProfile);
                      setInspectedProfile(null);
                    }}
                    className="hextech-btn-gold px-4 py-2 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    <span>Recruit to Co-op Party</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
