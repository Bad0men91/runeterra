import React, { useEffect, useRef, useState } from 'react';
import { User } from 'firebase/auth';
import { Character, CoopPlayerProfile, CoopUserBan, ProfileVfxId } from '../../types';
import { compressAvatarImageFile } from '../../data/coopMultiplayerData';
import { PROFILE_VFX_PRESETS, ProfileAvatarVfx, getProfileVfxPreset } from '../../utils/profileVfx';
import {
  ShieldAlert,
  Upload,
  UserCheck,
  Users,
  Clock,
  Ban,
  LogOut,
  Sparkles,
  CheckCircle2,
  ArrowLeft,
} from 'lucide-react';

interface CoopProfileGateProps {
  user: User | null;
  authLoading: boolean;
  profile: CoopPlayerProfile | null;
  profileLoading: boolean;
  activeBan: CoopUserBan | null;
  characters: Character[];
  unclaimedCharacters?: Character[];
  editMode?: boolean;
  onGoogleSignIn: () => Promise<any>;
  onSignOut: () => Promise<void>;
  onClaimCharacter?: (char: Character) => Promise<void>;
  onSaveProfile: (data: {
    username: string;
    avatarUrl: string;
    bio: string;
    characterId: string;
    profileVfx: ProfileVfxId;
  }) => Promise<void>;
  onCancelEdit?: () => void;
  onExit: () => void;
}

function formatRemainingBan(expiresAt?: number | null): string {
  if (!expiresAt) return 'Permanent';
  const diffMs = Math.max(0, expiresAt - Date.now());
  if (diffMs <= 0) return 'Expired — refresh to re-enter';
  const totalMins = Math.ceil(diffMs / 60000);
  const days = Math.floor(totalMins / 1440);
  const hours = Math.floor((totalMins % 1440) / 60);
  const mins = totalMins % 60;
  if (days > 0) return `${days}d ${hours}h ${mins}m remaining`;
  if (hours > 0) return `${hours}h ${mins}m remaining`;
  return `${mins}m remaining`;
}

export const CoopProfileGate: React.FC<CoopProfileGateProps> = ({
  user,
  authLoading,
  profile,
  profileLoading,
  activeBan,
  characters,
  unclaimedCharacters = [],
  editMode = false,
  onGoogleSignIn,
  onSignOut,
  onClaimCharacter,
  onSaveProfile,
  onCancelEdit,
  onExit,
}) => {
  const [signingIn, setSigningIn] = useState(false);
  const [claimingCharId, setClaimingCharId] = useState<string | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);

  const [username, setUsername] = useState(profile?.username || user?.displayName?.slice(0, 22) || '');
  const [avatarUrl, setAvatarUrl] = useState(profile?.avatarUrl || user?.photoURL || '');
  const [bio, setBio] = useState(profile?.bio || '');
  const [profileVfx, setProfileVfx] = useState<ProfileVfxId>(profile?.profileVfx || 'hextech_pulse');
  const [selectedCharId, setSelectedCharId] = useState(
    profile?.characterId || characters[0]?.id || ''
  );
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [nowTick, setNowTick] = useState(Date.now());
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (profile) {
      setUsername(profile.username || '');
      setAvatarUrl(profile.avatarUrl || user?.photoURL || '');
      setBio(profile.bio || '');
      setProfileVfx(profile.profileVfx || 'none');
      if (profile.characterId) setSelectedCharId(profile.characterId);
    } else if (user && !username) {
      setUsername((user.displayName || 'RuneterraHero').replace(/[^a-zA-Z0-9 _-]/g, '').slice(0, 22));
      if (user.photoURL && !avatarUrl) setAvatarUrl(user.photoURL);
    }
  }, [profile, user]);

  useEffect(() => {
    if (characters.length === 0) {
      setSelectedCharId('');
      return;
    }
    if (!selectedCharId || !characters.some((c) => c.id === selectedCharId)) {
      setSelectedCharId(characters[0].id);
    }
  }, [characters, selectedCharId]);

  useEffect(() => {
    if (!activeBan || activeBan.type !== 'temporary') return;
    const t = window.setInterval(() => setNowTick(Date.now()), 15000);
    return () => window.clearInterval(t);
  }, [activeBan]);

  // 1. Loading Auth/Profile State
  if (authLoading || (user && profileLoading && !editMode)) {
    return (
      <div className="max-w-xl mx-auto my-12 hextech-panel p-8 text-center space-y-3 border-[#0ac8b9]/60">
        <div className="w-10 h-10 mx-auto rounded-full border-2 border-[#0ac8b9] border-t-transparent animate-spin" />
        <h2 className="font-display text-lg font-bold text-[#f0e6d2]">Connecting to Runeterra Co-op Realm</h2>
        <p className="text-xs font-mono text-[#a0b0c8]">Verifying Google credentials and player profile...</p>
      </div>
    );
  }

  // 2. Require Google Sign-In before entering Co-op/Multiplayer
  if (!user || user.isAnonymous) {
    return (
      <div className="max-w-2xl mx-auto my-8 hextech-panel overflow-hidden border-[#c89b3c]/80 shadow-[0_18px_60px_rgba(0,0,0,0.75)]">
        <div className="relative p-6 sm:p-8 bg-gradient-to-br from-[#081529] via-[#061121] to-[#030812] border-b border-[#1e3550]">
          <div className="flex items-center justify-between gap-3 mb-4">
            <span className="text-[11px] font-mono uppercase tracking-[0.2em] text-[#0ac8b9]">
              Online Co-op Story Mode · Early Access
            </span>
            <button
              type="button"
              onClick={onExit}
              className="px-3 py-1.5 rounded bg-[#091428] hover:bg-[#102642] border border-[#1e3550] text-xs text-[#a0b0c8] hover:text-white flex items-center gap-1.5 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Return</span>
            </button>
          </div>

          <div className="flex items-start gap-4">
            <div className="w-14 h-14 rounded-xl bg-[#091b33] border-2 border-[#0ac8b9]/75 flex items-center justify-center shrink-0 shadow-[0_0_24px_rgba(10,200,185,0.25)]">
              <Users className="w-7 h-7 text-[#0ac8b9]" />
            </div>
            <div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#f0e6d2] tracking-wide">
                Sign In to Enter Co-op Multiplayer
              </h1>
              <p className="text-sm text-[#cbd5e1] mt-1.5 leading-relaxed">
                Google Sign-In is required for Online Co-op Story Mode, the live Social Tavern, Party Destination
                Voting, and real-time shared dice rolls with other Runeterra adventurers.
              </p>
            </div>
          </div>
        </div>

        <div className="p-6 sm:p-8 space-y-5 bg-[#040a15]">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div className="p-3.5 rounded-lg bg-[#091428] border border-[#1e3550]">
              <div className="font-display font-bold text-[#f0e6d2] mb-1">Player-Only Squads</div>
              <p className="text-[#94a3b8] leading-relaxed">
                Recruit up to 4 real players in the Social Tavern—NPC combat allies are disabled in Co-op.
              </p>
            </div>
            <div className="p-3.5 rounded-lg bg-[#091428] border border-[#1e3550]">
              <div className="font-display font-bold text-[#f0e6d2] mb-1">Full 5 Runestones + Side Quests</div>
              <p className="text-[#94a3b8] leading-relaxed">
                Tackle the entire campaign plus 8 regional NPC-given Co-op quests with fair party voting.
              </p>
            </div>
            <div className="p-3.5 rounded-lg bg-[#091428] border border-[#1e3550]">
              <div className="font-display font-bold text-[#f0e6d2] mb-1">Shared Visual Dice</div>
              <p className="text-[#94a3b8] leading-relaxed">
                Watch every player and enemy d20 roll animate live on screen across the whole squad.
              </p>
            </div>
          </div>

          {authError && (
            <div className="p-3 rounded-lg bg-red-950/60 border border-red-500/70 text-xs text-red-200 flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 shrink-0 text-red-400" />
              <span>{authError}</span>
            </div>
          )}

          <button
            type="button"
            disabled={signingIn}
            onClick={async () => {
              setAuthError(null);
              setSigningIn(true);
              try {
                await onGoogleSignIn();
              } catch (err: any) {
                setAuthError(err?.message || 'Google Sign-In failed or was cancelled.');
              } finally {
                setSigningIn(false);
              }
            }}
            className="w-full py-3.5 px-5 rounded-lg bg-white hover:bg-slate-100 text-slate-900 font-semibold text-sm flex items-center justify-center gap-3 shadow-lg transition-colors cursor-pointer disabled:opacity-60"
          >
            <svg className="w-5 h-5" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c1.08-1.58 1.71-3.9 1.71-6.09z"
              />
              <path
                fill="#34A853"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="#FBBC05"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
              />
              <path
                fill="#EA4335"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
              />
            </svg>
            <span>{signingIn ? 'Signing in with Google...' : 'Sign in with Google to Enter Co-op'}</span>
          </button>
        </div>
      </div>
    );
  }

  // 3. Active Ban Enforcement Screen
  const isBanStillActive =
    activeBan &&
    activeBan.active &&
    (activeBan.type === 'permanent' || (activeBan.expiresAt && activeBan.expiresAt > nowTick));

  if (isBanStillActive && activeBan) {
    return (
      <div className="max-w-xl mx-auto my-10 hextech-panel border-2 border-red-600/80 overflow-hidden shadow-[0_18px_60px_rgba(127,29,29,0.45)]">
        <div className="p-6 bg-gradient-to-r from-[#2c080d] to-[#13060a] border-b border-red-900/70 flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-red-950 border border-red-500 flex items-center justify-center shrink-0">
            <Ban className="w-6 h-6 text-red-400" />
          </div>
          <div>
            <div className="text-[11px] font-mono uppercase tracking-[0.2em] text-red-400">
              Multiplayer Access Restricted
            </div>
            <h2 className="font-display text-2xl font-bold text-red-100">
              {activeBan.type === 'permanent' ? 'Account Permanently Banned' : 'Account Temporarily Suspended'}
            </h2>
          </div>
        </div>

        <div className="p-6 space-y-4 bg-[#08090f] text-sm">
          <p className="text-[#cbd5e1] leading-relaxed">
            Your account (<strong className="text-white">{user.email || user.uid}</strong>) is currently restricted from
            entering Online Co-op Story Mode, the Multiplayer Social Tavern, and Co-op Parties.
          </p>

          <div className="p-4 rounded-lg bg-[#120b10] border border-red-900/60 space-y-2 text-xs font-mono">
            <div className="flex justify-between gap-2">
              <span className="text-[#94a3b8]">Ban Type:</span>
              <span className="text-red-300 font-bold uppercase">{activeBan.type}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-[#94a3b8]">Duration:</span>
              <span className="text-[#facc15] font-bold flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5" />
                {formatRemainingBan(activeBan.expiresAt)}
              </span>
            </div>
            <div className="pt-2 border-t border-red-950">
              <span className="text-[#94a3b8] block mb-1">Moderator Reason:</span>
              <p className="text-red-100 font-sans text-xs">{activeBan.reason || 'Violation of Co-op realm rules.'}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
            <button
              type="button"
              onClick={onExit}
              className="px-4 py-2 rounded bg-[#091428] hover:bg-[#102642] border border-[#1e3550] text-xs font-semibold text-[#f0e6d2] cursor-pointer"
            >
              Return to Solo / Tabletop Client
            </button>
            <button
              type="button"
              onClick={onSignOut}
              className="px-4 py-2 rounded bg-red-950/70 hover:bg-red-900/70 border border-red-700/70 text-xs font-semibold text-red-200 flex items-center gap-1.5 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // 4. First-Time Profile Onboarding OR Profile Editor
  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFormError(null);
    try {
      const compressed = await compressAvatarImageFile(file, 256);
      setAvatarUrl(compressed);
    } catch (err: any) {
      setFormError(err?.message || 'Could not process that profile picture.');
    }
    e.target.value = '';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = username.trim();
    if (cleanName.length < 3 || cleanName.length > 24) {
      setFormError('Username must be between 3 and 24 characters.');
      return;
    }
    if (!avatarUrl) {
      setFormError('Please upload a profile picture (or keep your Google portrait) before continuing.');
      return;
    }
    if (characters.length === 0 || !selectedCharId) {
      setFormError('Claim an unclaimed character below or create a Champion in the Roster first—Co-op Story requires an owned character.');
      return;
    }
    setFormError(null);
    setSaving(true);
    try {
      await onSaveProfile({
        username: cleanName,
        avatarUrl,
        bio: bio.trim().slice(0, 140),
        characterId: selectedCharId,
        profileVfx,
      });
    } catch (err: any) {
      setFormError(err?.message || 'Failed to save player profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto my-6 hextech-panel overflow-hidden border-[#0ac8b9]/75 shadow-[0_18px_56px_rgba(0,0,0,0.7)]">
      <div className="p-6 bg-gradient-to-r from-[#07162b] to-[#040c18] border-b border-[#1e3550] flex items-center justify-between gap-3">
        <div>
          <div className="text-[11px] font-mono uppercase tracking-[0.2em] text-[#0ac8b9] flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5" />
            <span>{editMode ? 'Multiplayer Player Profile' : 'First-Time Co-op Setup'}</span>
          </div>
          <h2 className="font-display text-2xl font-bold text-[#f0e6d2] mt-0.5">
            {editMode ? 'Customize Your Runeterra Identity' : 'Create Your Adventurer Profile'}
          </h2>
          <p className="text-xs text-[#a0b0c8] mt-1">
            Signed in as <strong className="text-[#f0e6d2]">{user.email}</strong>. Choose your public Tavern username,
            upload a profile picture, and link your Champion.
          </p>
        </div>
        {editMode && onCancelEdit && (
          <button
            type="button"
            onClick={onCancelEdit}
            className="px-3 py-1.5 rounded bg-[#091428] border border-[#1e3550] text-xs text-[#a0b0c8] hover:text-white cursor-pointer"
          >
            Close
          </button>
        )}
      </div>

      <form onSubmit={handleSubmit} className="p-6 space-y-5 bg-[#040a15]">
        {formError && (
          <div className="p-3 rounded-lg bg-red-950/60 border border-red-500/70 text-xs text-red-200 flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 shrink-0 text-red-400" />
            <span>{formError}</span>
          </div>
        )}

        {/* Avatar Upload Row with Live VFX Preview */}
        <div className={`flex flex-col sm:flex-row items-center gap-5 p-4 rounded-xl bg-[#071224] border-2 transition-all ${getProfileVfxPreset(profileVfx).cardAuraClass}`}>
          <ProfileAvatarVfx
            src={avatarUrl}
            name={username || 'Hero'}
            vfxId={profileVfx}
            sizeClass="w-24 h-24 text-2xl"
            showOnlineDot
            isOnline
          />

          <div className="flex-1 text-center sm:text-left space-y-2">
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
              <div className={`text-sm font-display font-bold ${getProfileVfxPreset(profileVfx).nameGlowClass}`}>
                {username.trim() || 'Profile Picture'}
              </div>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#030b16] border border-[#1e3550] text-[#0ac8b9]">
                {getProfileVfxPreset(profileVfx).name}
              </span>
            </div>
            <p className="text-xs text-[#94a3b8]">
              Upload a custom portrait for the Social Tavern, Party Frames, and Live Dice Roll feed. Saved permanently
              in cloud storage.
            </p>
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 pt-1">
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                onChange={handleAvatarUpload}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="px-3.5 py-2 rounded-lg bg-[#0d223d] hover:bg-[#14335a] border border-[#0ac8b9]/75 text-xs font-semibold text-[#0ac8b9] flex items-center gap-1.5 cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Upload Profile Picture</span>
              </button>
              {user.photoURL && avatarUrl !== user.photoURL && (
                <button
                  type="button"
                  onClick={() => setAvatarUrl(user.photoURL || '')}
                  className="px-3 py-2 rounded-lg bg-[#091428] hover:bg-[#102642] border border-[#1e3550] text-xs text-[#a0b0c8] cursor-pointer"
                >
                  Use Google Photo
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Username + Bio */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="coop-username-input" className="block text-[11px] font-mono uppercase text-[#c89b3c] mb-1.5">
              Custom Username (3–24 chars)
            </label>
            <input
              id="coop-username-input"
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              maxLength={24}
              placeholder="e.g. HexbladeKael"
              required
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#010a13] border border-[#1e3550] focus:border-[#0ac8b9] text-sm text-white focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="coop-character-select" className="block text-[11px] font-mono uppercase text-[#c89b3c] mb-1.5">
              Your Owned Champion Sheet
            </label>
            <select
              id="coop-character-select"
              value={selectedCharId}
              onChange={(e) => setSelectedCharId(e.target.value)}
              disabled={characters.length === 0}
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#010a13] border border-[#1e3550] focus:border-[#0ac8b9] text-sm text-white focus:outline-none disabled:opacity-60"
            >
              {characters.length === 0 && <option value="">No owned character yet — claim or create one</option>}
              {characters.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} — Lv.{c.level || 1} {c.className || 'Adventurer'}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Inline Unclaimed Character Claim Helper if player owns 0 characters */}
        {characters.length === 0 && (
          <div className="p-4 rounded-xl bg-amber-950/25 border border-amber-500/50 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="text-xs font-display font-bold text-[#facc15]">
                Claim a Character to Play Co-op Story
              </div>
              <button
                type="button"
                onClick={onExit}
                className="text-[11px] font-mono text-[#0ac8b9] underline cursor-pointer"
              >
                Or Create New Champion →
              </button>
            </div>
            {unclaimedCharacters.length > 0 && onClaimCharacter ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-40 overflow-y-auto pr-1">
                {unclaimedCharacters.map((uc) => (
                  <div
                    key={uc.id}
                    className="p-2 rounded-lg bg-[#071224] border border-[#1e3550] flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-[#f0e6d2] truncate">{uc.name}</div>
                      <div className="text-[10px] font-mono text-[#94a3b8] truncate">
                        Lv.{uc.level || 1} {uc.className}
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={claimingCharId === uc.id}
                      onClick={async () => {
                        setClaimingCharId(uc.id);
                        try {
                          await onClaimCharacter(uc);
                          setSelectedCharId(uc.id);
                          setFormError(null);
                        } finally {
                          setClaimingCharId(null);
                        }
                      }}
                      className="px-2.5 py-1 rounded bg-emerald-800 hover:bg-emerald-700 border border-emerald-400 text-[10px] font-bold text-white shrink-0 cursor-pointer disabled:opacity-60"
                    >
                      {claimingCharId === uc.id ? 'Claiming...' : 'Claim'}
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-[#cbd5e1]">
                No unclaimed characters remain. Return to the Champions Roster to create your own character bound to your Google account.
              </p>
            )}
          </div>
        )}

        {/* Profile VFX Selector */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-mono uppercase text-[#c89b3c]">
              Profile VFX (Aura, Glow &amp; Border)
            </span>
            <span className="text-[10px] font-mono text-[#0ac8b9]">Shown in Tavern &amp; World Map</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {PROFILE_VFX_PRESETS.map((preset) => {
              const selected = profileVfx === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => setProfileVfx(preset.id)}
                  className={`p-2 rounded-lg border text-center transition-all cursor-pointer flex flex-col items-center gap-1.5 ${
                    selected
                      ? 'bg-[#0e2038] border-[#0ac8b9] shadow-[0_0_14px_rgba(10,200,185,0.28)]'
                      : 'bg-[#071122] border-[#1e3550] hover:border-[#c89b3c]/70'
                  }`}
                >
                  <ProfileAvatarVfx
                    src={avatarUrl}
                    name={username || 'H'}
                    vfxId={preset.id}
                    sizeClass="w-10 h-10 text-xs"
                  />
                  <div className="text-[11px] font-display font-bold text-[#f0e6d2] leading-tight">
                    {preset.name}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <label htmlFor="coop-bio-input" className="block text-[11px] font-mono uppercase text-[#c89b3c] mb-1.5">
            Tavern Status / Battle Cry (Optional)
          </label>
          <input
            id="coop-bio-input"
            type="text"
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            maxLength={140}
            placeholder="e.g. Looking for a 4-player squad to hunt the Freljord Runestone!"
            className="w-full px-3.5 py-2.5 rounded-lg bg-[#010a13] border border-[#1e3550] focus:border-[#0ac8b9] text-sm text-[#f0e6d2] focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#1e3550]">
          <button
            type="button"
            onClick={onSignOut}
            className="px-3.5 py-2 rounded-lg bg-[#091428] hover:bg-red-950/50 border border-[#1e3550] hover:border-red-700/60 text-xs text-[#a0b0c8] hover:text-red-200 flex items-center gap-1.5 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Switch Google Account</span>
          </button>

          <button
            type="submit"
            disabled={saving}
            className="hextech-btn-gold px-6 py-2.5 text-xs font-bold uppercase tracking-wider flex items-center gap-2 cursor-pointer disabled:opacity-60"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>{saving ? 'Saving Profile...' : editMode ? 'Save Profile Changes' : 'Enter Multiplayer Tavern'}</span>
          </button>
        </div>
      </form>
    </div>
  );
};
