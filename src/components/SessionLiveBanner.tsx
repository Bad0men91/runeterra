import React, { useState } from 'react';
import {
  Crown,
  Users,
  ChevronDown,
  ChevronUp,
  LogOut,
  Copy,
  Check,
  Swords,
  Dices,
  Shield,
  BookOpen,
} from 'lucide-react';
import { useCampaign } from '../context/CampaignContext';
import {
  SESSION_BACKDROP_PRESETS,
  SESSION_WEATHER_OPTIONS,
} from '../utils/hostedSessions';

interface SessionLiveBannerProps {
  onLeaveSession: () => void;
}

export const SessionLiveBanner: React.FC<SessionLiveBannerProps> = ({ onLeaveSession }) => {
  const { activeSession, isSessionDm, showToast } = useCampaign();
  const [expanded, setExpanded] = useState(true);
  const [copiedCode, setCopiedCode] = useState(false);

  if (!activeSession) return null;

  const activeScene =
    activeSession.scenes?.find((s) => s.id === activeSession.activeSceneId) ||
    activeSession.scenes?.[0] ||
    null;

  const backdropPreset =
    SESSION_BACKDROP_PRESETS.find((p) => p.id === activeScene?.backdropPreset) ||
    SESSION_BACKDROP_PRESETS[0];

  const weatherMeta =
    SESSION_WEATHER_OPTIONS.find((w) => w.id === activeScene?.weatherIcon) ||
    SESSION_WEATHER_OPTIONS[0];

  const backdropImage = activeScene?.backdropUrl?.trim() || backdropPreset.imageUrl || '';
  const memberCount = activeSession.memberUids?.length || 1;
  const activeEncounter = activeSession.activeEncounter?.active ? activeSession.activeEncounter : null;
  const latestOverride = activeSession.diceOverrides?.[0] || null;
  const aliveNpcs = (activeSession.npcs || []).filter((n) => n.alive);

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(activeSession.inviteCode);
      setCopiedCode(true);
      showToast(`Invite code ${activeSession.inviteCode} copied.`);
      window.setTimeout(() => setCopiedCode(false), 1600);
    } catch {
      showToast('Could not copy invite code.');
    }
  };

  return (
    <section
      aria-label="Active Hosted Session Stage"
      className="mb-5 rounded-xl border border-[#c89b3c]/55 bg-[#071122]/95 overflow-hidden shadow-[0_12px_36px_rgba(0,0,0,0.45)]"
    >
      {/* Top Session Control Strip */}
      <div className="px-4 py-3 bg-[#050d1b] border-b border-[#1e3550]/80 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 min-w-0">
          <div className="flex items-center gap-2 min-w-0">
            {isSessionDm ? (
              <Crown className="w-4 h-4 text-[#facc15] shrink-0" />
            ) : (
              <Users className="w-4 h-4 text-[#0ac8b9] shrink-0" />
            )}
            <h2 className="font-display text-sm sm:text-base font-bold text-[#f0e6d2] truncate">
              {activeSession.name}
            </h2>
          </div>
          <div className="flex items-center gap-2 text-xs text-[#9fb2cb] tabular-nums">
            <span className={isSessionDm ? 'text-[#facc15] font-medium' : 'text-[#0ac8b9] font-medium'}>
              {isSessionDm ? 'Dungeon Master' : 'Player'}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {memberCount} {memberCount === 1 ? 'connected' : 'connected'}
            </span>
            {activeScene && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-[#cbd5e1]">
                  {weatherMeta.symbol} {activeScene.weatherLabel || weatherMeta.label}
                </span>
              </>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {isSessionDm && (
            <button
              type="button"
              onClick={handleCopyCode}
              className="px-2.5 py-1.5 rounded-md bg-[#0b1b33] hover:bg-[#132c52] border border-[#2a4569] text-xs font-mono text-[#facc15] flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
              title="Copy 6-character session invite code"
            >
              {copiedCode ? (
                <Check className="w-3.5 h-3.5 text-emerald-400" />
              ) : (
                <Copy className="w-3.5 h-3.5 text-[#0ac8b9]" />
              )}
              <span>{activeSession.inviteCode}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className="px-2.5 py-1.5 rounded-md bg-[#0b1b33] hover:bg-[#132c52] border border-[#1e3550] text-xs text-[#cbd5e1] flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap"
          >
            <span>{expanded ? 'Collapse Stage' : 'Show Stage'}</span>
            {expanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
          <button
            type="button"
            onClick={onLeaveSession}
            className="px-2.5 py-1.5 rounded-md bg-[#1c0d14] hover:bg-[#2c131f] border border-red-500/40 text-xs text-red-200 flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Leave</span>
          </button>
        </div>
      </div>

      {expanded && (
        <div className="divide-y divide-[#1e3550]/75">
          {/* Active Scene Stage */}
          {activeScene && (
            <div className={`relative bg-gradient-to-br ${backdropPreset.gradientClass} p-4 sm:p-5`}>
              {backdropImage && (
                <>
                  <img
                    src={backdropImage}
                    alt={activeScene.title}
                    referrerPolicy="no-referrer"
                    className="absolute inset-0 w-full h-full object-cover object-center opacity-35 pointer-events-none"
                    onError={(e) => {
                      e.currentTarget.style.display = 'none';
                    }}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#040a14]/92 via-[#061020]/70 to-[#061020]/50 pointer-events-none" />
                </>
              )}

              <div className="relative z-10 grid grid-cols-1 lg:grid-cols-3 gap-4 items-start">
                <div className="lg:col-span-2 space-y-2">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#0ac8b9]">
                    <BookOpen className="w-3.5 h-3.5 shrink-0" />
                    <span>Chapter {activeScene.chapterNumber}</span>
                    <span aria-hidden="true">·</span>
                    <span>{backdropPreset.region}</span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {weatherMeta.symbol} {activeScene.weatherLabel || weatherMeta.label}
                    </span>
                  </div>
                  <h3 className="font-display text-lg sm:text-xl font-bold text-[#f0e6d2]">
                    {activeScene.title}
                  </h3>
                  <p className="text-sm text-[#dce5f2] leading-relaxed whitespace-pre-line">
                    {activeScene.storyText}
                  </p>
                  {activeScene.dialogue?.trim() && (
                    <p className="pt-2 text-xs sm:text-sm italic text-[#facc15]/95 border-t border-[#c89b3c]/30">
                      {activeScene.dialogue}
                    </p>
                  )}
                </div>

                {/* Right summary column: Present NPCs & Latest DM Roll */}
                <div className="space-y-3 bg-[#040b17]/80 border border-[#1e3550] rounded-lg p-3.5">
                  <div className="space-y-1.5">
                    <div className="text-xs font-semibold text-[#c89b3c] flex items-center justify-between">
                      <span>Scene Roster</span>
                      <span className="font-mono text-[#8ea3bf] tabular-nums">{aliveNpcs.length} active</span>
                    </div>
                    {aliveNpcs.length === 0 ? (
                      <p className="text-xs text-[#8ea3bf]">No NPCs or enemies spawned in this scene.</p>
                    ) : (
                      <div className="space-y-1.5 max-h-32 overflow-y-auto pr-1">
                        {aliveNpcs.slice(0, 5).map((npc) => (
                          <div
                            key={npc.id}
                            className="flex items-center justify-between gap-2 text-xs py-1 border-b border-[#1e3550]/60 last:border-b-0"
                          >
                            <div className="min-w-0">
                              <div className="font-medium text-[#f0e6d2] truncate">{npc.name}</div>
                              <div className="text-[11px] text-[#8ea3bf] truncate">
                                {npc.role === 'boss' ? 'Boss' : npc.role === 'enemy' ? 'Enemy' : 'NPC'} · {npc.title}
                              </div>
                            </div>
                            <div className="font-mono text-[11px] text-[#0ac8b9] tabular-nums whitespace-nowrap shrink-0">
                              HP {npc.hp}/{npc.maxHp} · AC {npc.ac}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {latestOverride && (
                    <div className="pt-2.5 border-t border-[#1e3550] space-y-1">
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-[#facc15]">
                        <Dices className="w-3.5 h-3.5 shrink-0" />
                        <span>Latest Session Roll</span>
                      </div>
                      <div className="text-xs text-[#f0e6d2] tabular-nums">
                        <strong>{latestOverride.rollerName}</strong> ({latestOverride.targetLabel}):{' '}
                        <span className="font-mono text-[#0ac8b9] font-bold">
                          {latestOverride.total}
                        </span>{' '}
                        <span className="text-[#8ea3bf]">
                          [{latestOverride.formula}: {latestOverride.naturalRoll}
                          {latestOverride.modifier >= 0 ? `+${latestOverride.modifier}` : latestOverride.modifier}]
                        </span>
                      </div>
                      {latestOverride.note && (
                        <div className="text-[11px] text-[#9fb2cb]">{latestOverride.note}</div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Active Encounter Strip (if DM triggered combat) */}
          {activeEncounter && (
            <div className="px-4 py-3 bg-[#150b12]/90 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 text-xs sm:text-sm">
                <Swords className="w-4 h-4 text-red-400 shrink-0" />
                <span className="font-semibold text-red-200">{activeEncounter.title}</span>
                <span className="text-[#9fb2cb] tabular-nums">· Round {activeEncounter.round}</span>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs tabular-nums">
                {activeEncounter.turnOrder.map((entry, idx) => {
                  const isCurrent = idx === activeEncounter.turnIndex;
                  return (
                    <span
                      key={entry.id}
                      className={`px-2.5 py-1 rounded-md border ${
                        isCurrent
                          ? 'bg-[#2a1808] border-[#facc15] text-[#facc15] font-semibold'
                          : 'bg-[#081222] border-[#1e3550] text-[#9fb2cb]'
                      }`}
                    >
                      {idx + 1}. {entry.name} ({entry.initiative})
                    </span>
                  );
                })}
              </div>
            </div>
          )}

          {/* Connected Players Compact Strip */}
          {Object.keys(activeSession.players || {}).length > 0 && (
            <div className="px-4 py-2.5 bg-[#050d1b] flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs tabular-nums">
              <span className="text-[#8ea3bf] font-medium flex items-center gap-1.5">
                <Shield className="w-3.5 h-3.5 text-[#0ac8b9]" />
                <span>Party Status:</span>
              </span>
              {Object.values(activeSession.players).map((p) => (
                <span key={p.uid} className="text-[#cbd5e1]">
                  <strong className={p.role === 'dm' ? 'text-[#facc15]' : 'text-[#f0e6d2]'}>
                    {p.displayName}
                  </strong>
                  {p.role !== 'dm' && (
                    <span className="text-[#8ea3bf]">
                      {' '}
                      ({p.characterName} · HP {p.hp}/{p.maxHp} · AC {p.ac})
                    </span>
                  )}
                </span>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
};
