import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { doc, onSnapshot, setDoc } from 'firebase/firestore';
import { db, sanitizeForFirestore } from '../lib/firebase';
import { useAuth } from '../context/AuthContext';
import { useCampaign } from '../context/CampaignContext';
import { CoopPlayerProfile, ProfileVfxId } from '../types';
import { compressAvatarImageFile } from '../data/coopMultiplayerData';
import { isCharacterOwnedByUser } from '../utils/characterOwnership';
import {
  PROFILE_VFX_PRESETS,
  ProfileAvatarVfx,
  getProfileVfxPreset,
} from '../utils/profileVfx';
import {
  X,
  Upload,
  Sparkles,
  CheckCircle2,
  ShieldAlert,
  LogOut,
  UserCheck,
} from 'lucide-react';

interface PlayerProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const PlayerProfileModal: React.FC<PlayerProfileModalProps> = ({ isOpen, onClose }) => {
  const { user, logout } = useAuth();
  const { characters, showToast } = useCampaign();
  const [profile, setProfile] = useState<CoopPlayerProfile | null>(null);
  const [username, setUsername] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [bio, setBio] = useState('');
  const [profileVfx, setProfileVfx] = useState<ProfileVfxId>('hextech_pulse');
  const [selectedCharId, setSelectedCharId] = useState('');
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const ownedCharacters = user && !user.isAnonymous
    ? characters.filter((c) => isCharacterOwnedByUser(c, user.uid))
    : [];

  useEffect(() => {
    if (!isOpen || !user || user.isAnonymous) return;
    const unsub = onSnapshot(
      doc(db, 'coopProfiles', user.uid),
      (snap) => {
        if (snap.exists()) {
          const data = { ...(snap.data() as CoopPlayerProfile), uid: snap.id };
          setProfile(data);
          setUsername(data.username || user.displayName?.slice(0, 22) || 'Adventurer');
          setAvatarUrl(data.avatarUrl || user.photoURL || '');
          setBio(data.bio || '');
          setProfileVfx(data.profileVfx || 'none');
          setSelectedCharId(data.characterId || ownedCharacters[0]?.id || '');
        } else {
          setProfile(null);
          setUsername((user.displayName || 'RuneterraHero').replace(/[^a-zA-Z0-9 _-]/g, '').slice(0, 22));
          setAvatarUrl(user.photoURL || '');
          setBio('');
          setProfileVfx('hextech_pulse');
          setSelectedCharId(ownedCharacters[0]?.id || '');
        }
      },
      () => {}
    );
    return () => unsub();
  }, [isOpen, user?.uid, user?.isAnonymous]);

  if (!isOpen || !user || user.isAnonymous) return null;

  const activePreset = getProfileVfxPreset(profileVfx);

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg(null);
    try {
      const compressed = await compressAvatarImageFile(file, 256);
      setAvatarUrl(compressed);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Could not process that image.');
    }
    e.target.value = '';
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = username.trim();
    if (cleanName.length < 3 || cleanName.length > 24) {
      setErrorMsg('Display username must be between 3 and 24 characters.');
      return;
    }
    setErrorMsg(null);
    setSaving(true);
    try {
      const chosenChar =
        ownedCharacters.find((c) => c.id === selectedCharId) || ownedCharacters[0] || null;
      const nowIso = new Date().toISOString();
      const updatedDoc: CoopPlayerProfile = {
        uid: user.uid,
        username: cleanName,
        avatarUrl: avatarUrl || user.photoURL || '',
        email: user.email || '',
        profileComplete: true,
        bio: bio.trim().slice(0, 140),
        profileVfx,
        mapRegionId: profile?.mapRegionId || 'piltover',
        mapX: profile?.mapX ?? 50,
        mapY: profile?.mapY ?? 55,
        characterId: chosenChar?.id || profile?.characterId || '',
        characterName: chosenChar?.name || profile?.characterName || cleanName,
        characterClass: chosenChar?.className || profile?.characterClass || 'Adventurer',
        characterRegion: chosenChar?.home?.location || profile?.characterRegion || 'Piltover',
        characterLevel: chosenChar?.level || profile?.characterLevel || 1,
        characterHp: chosenChar?.hp ?? chosenChar?.maxHp ?? profile?.characterHp ?? 30,
        characterMaxHp: chosenChar?.maxHp ?? profile?.characterMaxHp ?? 30,
        characterMana: chosenChar?.mana ?? chosenChar?.maxMana ?? profile?.characterMana ?? 20,
        characterMaxMana: chosenChar?.maxMana ?? profile?.characterMaxMana ?? 20,
        characterAc: chosenChar?.ac ?? profile?.characterAc ?? 12,
        characterPortrait: chosenChar?.portrait || profile?.characterPortrait || '',
        characterStats: chosenChar?.stats || profile?.characterStats || {
          str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10,
        },
        activePartyId: profile?.activePartyId ?? null,
        online: true,
        lastSeenAt: Date.now(),
        createdAt: profile?.createdAt || nowIso,
        updatedAt: nowIso,
      };

      await setDoc(doc(db, 'coopProfiles', user.uid), sanitizeForFirestore(updatedDoc), { merge: true });
      showToast(`Profile & ${activePreset.name} VFX updated!`);
      onClose();
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to save player profile.');
    } finally {
      setSaving(false);
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[99990] bg-black/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Customize Player Profile & VFX"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="relative w-full max-w-2xl hextech-panel border-2 border-[#0ac8b9]/80 bg-[#040b16] overflow-hidden shadow-[0_24px_64px_rgba(0,0,0,0.85)] my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-5 bg-gradient-to-r from-[#07162b] to-[#040c18] border-b border-[#1e3550] flex items-center justify-between gap-3">
          <div>
            <div className="text-[11px] font-mono uppercase tracking-[0.2em] text-[#0ac8b9] flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Player Identity &amp; Profile VFX</span>
            </div>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-[#f0e6d2] mt-0.5">
              Customize Your Runeterra Profile
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-[#091428] hover:bg-[#13294b] border border-[#1e3550] text-[#a0b0c8] hover:text-white cursor-pointer"
            aria-label="Close profile editor"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSave} className="p-5 space-y-5 max-h-[80vh] overflow-y-auto">
          {errorMsg && (
            <div className="p-3 rounded-lg bg-red-950/60 border border-red-500/70 text-xs text-red-200 flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 shrink-0 text-red-400" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Live Preview Banner + Avatar Upload */}
          <div className={`p-4 rounded-xl bg-[#071224] border-2 transition-all flex flex-col sm:flex-row items-center gap-5 ${activePreset.cardAuraClass}`}>
            <ProfileAvatarVfx
              src={avatarUrl}
              name={username || 'Hero'}
              vfxId={profileVfx}
              sizeClass="w-24 h-24 text-2xl"
              showOnlineDot
              isOnline
            />

            <div className="flex-1 text-center sm:text-left space-y-2 min-w-0">
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                <span className={`font-display text-lg font-bold truncate ${activePreset.nameGlowClass}`}>
                  {username.trim() || 'Adventurer'}
                </span>
                <span
                  className="px-2 py-0.5 rounded text-[10px] font-mono uppercase tracking-wider border"
                  style={{
                    borderColor: `${activePreset.accentHex}99`,
                    color: activePreset.accentHex,
                    backgroundColor: `${activePreset.accentHex}18`,
                  }}
                >
                  {activePreset.name}
                </span>
              </div>
              <p className="text-xs text-[#94a3b8]">
                This preview shows how your portrait and VFX glow appear to other players in the Social Tavern and on the Live Co-op World Map.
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

          {/* Username + Linked Champion */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="modal-profile-username" className="block text-[11px] font-mono uppercase text-[#c89b3c] mb-1.5">
                Display Username (3–24 chars)
              </label>
              <input
                id="modal-profile-username"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                maxLength={24}
                required
                placeholder="e.g. HexbladeKael"
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#010a13] border border-[#1e3550] focus:border-[#0ac8b9] text-sm text-white focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="modal-profile-char" className="block text-[11px] font-mono uppercase text-[#c89b3c] mb-1.5">
                Featured Owned Champion
              </label>
              <select
                id="modal-profile-char"
                value={selectedCharId}
                onChange={(e) => setSelectedCharId(e.target.value)}
                disabled={ownedCharacters.length === 0}
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#010a13] border border-[#1e3550] focus:border-[#0ac8b9] text-sm text-white focus:outline-none disabled:opacity-60"
              >
                {ownedCharacters.length === 0 && <option value="">Claim or create a character in Roster</option>}
                {ownedCharacters.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} — Lv.{c.level || 1} {c.className || 'Adventurer'}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Profile VFX Selector Gallery */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-mono uppercase text-[#c89b3c]">
                Profile VFX (Glows, Auras &amp; Animated Borders)
              </span>
              <span className="text-[10px] font-mono text-[#0ac8b9]">Visible in Tavern &amp; World Map</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {PROFILE_VFX_PRESETS.map((preset) => {
                const selected = profileVfx === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => setProfileVfx(preset.id)}
                    className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer flex flex-col items-center gap-2 ${
                      selected
                        ? 'bg-[#0e2038] border-[#0ac8b9] shadow-[0_0_16px_rgba(10,200,185,0.28)]'
                        : 'bg-[#071122] border-[#1e3550] hover:border-[#c89b3c]/70'
                    }`}
                  >
                    <ProfileAvatarVfx
                      src={avatarUrl}
                      name={username || 'H'}
                      vfxId={preset.id}
                      sizeClass="w-11 h-11 text-xs"
                    />
                    <div className="text-center">
                      <div className="text-[11px] font-display font-bold text-[#f0e6d2] leading-tight">
                        {preset.name}
                      </div>
                      <div className="text-[9px] text-[#94a3b8] leading-tight mt-0.5 line-clamp-2">
                        {preset.tagline}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Status Bio */}
          <div>
            <label htmlFor="modal-profile-bio" className="block text-[11px] font-mono uppercase text-[#c89b3c] mb-1.5">
              Status / Battle Cry (Optional)
            </label>
            <input
              id="modal-profile-bio"
              type="text"
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              maxLength={140}
              placeholder="e.g. Trading relics in Piltover or ready for a Party PvP duel!"
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#010a13] border border-[#1e3550] focus:border-[#0ac8b9] text-sm text-[#f0e6d2] focus:outline-none"
            />
          </div>

          {/* Footer Actions */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#1e3550]">
            <button
              type="button"
              onClick={async () => {
                await logout();
                onClose();
                showToast('Signed out of Google account.');
              }}
              className="px-3.5 py-2 rounded-lg bg-[#091428] hover:bg-red-950/60 border border-[#1e3550] hover:border-red-600/70 text-xs text-[#a0b0c8] hover:text-red-200 flex items-center gap-1.5 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-lg bg-[#091428] border border-[#1e3550] text-xs text-[#cbd5e1] hover:text-white cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="hextech-btn-gold px-5 py-2 text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
              >
                {saving ? <UserCheck className="w-4 h-4 animate-pulse" /> : <CheckCircle2 className="w-4 h-4" />}
                <span>{saving ? 'Saving...' : 'Save Profile & VFX'}</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
};
