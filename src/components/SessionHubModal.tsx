import React, { useEffect, useState, useCallback } from 'react';
import {
  X,
  Crown,
  Users,
  Lock,
  Unlock,
  Copy,
  Check,
  Link2,
  ArrowRight,
  LogIn,
  RefreshCw,
  KeyRound,
  Compass,
  Plus,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCampaign } from '../context/CampaignContext';
import { HostedSessionDocument, SessionInviteRecord } from '../types';
import {
  buildSessionInviteUrl,
  createHostedSession,
  extractInviteCodeFromInput,
  fetchUserHostedSessions,
  joinHostedSessionByCode,
  lookupSessionInvite,
} from '../utils/hostedSessions';

interface SessionHubModalProps {
  isOpen: boolean;
  initialTab?: 'host' | 'join';
  initialInviteCode?: string;
  onClose: () => void;
  onEnterSession: (session: HostedSessionDocument) => void;
  onSwitchToSolo?: () => void;
}

export const SessionHubModal: React.FC<SessionHubModalProps> = ({
  isOpen,
  initialTab = 'host',
  initialInviteCode = '',
  onClose,
  onEnterSession,
  onSwitchToSolo,
}) => {
  const { user, isGoogleSignedIn, loginWithGoogle } = useAuth();
  const { showToast } = useCampaign();

  const [activeTab, setActiveTab] = useState<'host' | 'join'>(initialTab);
  const [signingIn, setSigningIn] = useState(false);

  // Host New Session form state
  const [sessionName, setSessionName] = useState('');
  const [usePassword, setUsePassword] = useState(false);
  const [sessionPassword, setSessionPassword] = useState('');
  const [creating, setCreating] = useState(false);
  const [createdSession, setCreatedSession] = useState<HostedSessionDocument | null>(null);
  const [copiedField, setCopiedField] = useState<null | 'code' | 'link'>(null);

  // Join Session form state
  const [inviteInput, setInviteInput] = useState(initialInviteCode);
  const [joinPassword, setJoinPassword] = useState('');
  const [needsPassword, setNeedsPassword] = useState(false);
  const [previewInvite, setPreviewInvite] = useState<SessionInviteRecord | null>(null);
  const [joining, setJoining] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Recent / Active Sessions list
  const [recentSessions, setRecentSessions] = useState<HostedSessionDocument[]>([]);
  const [loadingRecent, setLoadingRecent] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setErrorMessage(null);
    if (initialInviteCode) {
      setActiveTab('join');
      setInviteInput(initialInviteCode);
    } else {
      setActiveTab(initialTab);
    }
  }, [isOpen, initialTab, initialInviteCode]);

  const loadRecentSessions = useCallback(async () => {
    if (!isGoogleSignedIn || !user) {
      setRecentSessions([]);
      return;
    }
    setLoadingRecent(true);
    try {
      const list = await fetchUserHostedSessions(user.uid);
      setRecentSessions(list);
    } catch (err) {
      console.warn('Could not load recent sessions:', err);
    } finally {
      setLoadingRecent(false);
    }
  }, [isGoogleSignedIn, user]);

  useEffect(() => {
    if (isOpen && isGoogleSignedIn && user) {
      loadRecentSessions();
    }
  }, [isOpen, isGoogleSignedIn, user, loadRecentSessions]);

  // Live lookup when a 6-character code is entered or pasted
  useEffect(() => {
    if (!isOpen || !isGoogleSignedIn) return;
    const extracted = extractInviteCodeFromInput(inviteInput);
    if (extracted.length !== 6) {
      setPreviewInvite(null);
      setNeedsPassword(false);
      return;
    }
    let cancelled = false;
    lookupSessionInvite(extracted)
      .then((rec) => {
        if (cancelled) return;
        setPreviewInvite(rec);
        if (rec && rec.hasPassword && rec.hostId !== user?.uid) {
          setNeedsPassword(true);
        } else {
          setNeedsPassword(false);
        }
      })
      .catch(() => {
        if (!cancelled) setPreviewInvite(null);
      });
    return () => {
      cancelled = true;
    };
  }, [inviteInput, isOpen, isGoogleSignedIn, user?.uid]);

  if (!isOpen) return null;

  const handleGoogleSignIn = async () => {
    setSigningIn(true);
    setErrorMessage(null);
    try {
      const signed = await loginWithGoogle();
      if (signed) {
        showToast(`Signed in as ${signed.displayName || signed.email}`);
      }
    } catch (err: any) {
      setErrorMessage(err?.message || 'Sign-in was cancelled.');
    } finally {
      setSigningIn(false);
    }
  };

  const handleCopy = async (text: string, field: 'code' | 'link') => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(field);
      showToast(field === 'code' ? 'Invite code copied to clipboard.' : 'Invite link copied to clipboard.');
      window.setTimeout(() => setCopiedField(null), 1800);
    } catch {
      showToast('Copy failed — please select and copy manually.');
    }
  };

  const handleCreateSession = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    if (!isGoogleSignedIn || !user) {
      setErrorMessage('Sign in with Google first so your account is assigned as Dungeon Master.');
      return;
    }
    if (sessionName.trim().length < 2) {
      setErrorMessage('Enter a session name with at least 2 characters.');
      return;
    }
    if (usePassword && sessionPassword.trim().length < 3) {
      setErrorMessage('Enter a passcode of at least 3 characters, or disable password protection.');
      return;
    }

    setCreating(true);
    try {
      const created = await createHostedSession({
        user,
        name: sessionName,
        password: usePassword ? sessionPassword : undefined,
      });
      setCreatedSession(created);
      setSessionName('');
      setSessionPassword('');
      setUsePassword(false);
      loadRecentSessions();
      showToast(`Session "${created.name}" created — Invite Code: ${created.inviteCode}`);
    } catch (err: any) {
      setErrorMessage(err?.message || 'Could not create hosted session. Please try again.');
    } finally {
      setCreating(false);
    }
  };

  const handleJoinSession = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    if (!isGoogleSignedIn || !user) {
      setErrorMessage('Sign in with Google first to join a hosted session.');
      return;
    }
    const cleanCode = extractInviteCodeFromInput(inviteInput);
    if (cleanCode.length !== 6) {
      setErrorMessage('Enter a 6-character invite code or paste an invite link.');
      return;
    }

    setJoining(true);
    try {
      const joined = await joinHostedSessionByCode({
        user,
        inviteCodeInput: cleanCode,
        passwordAttempt: joinPassword,
      });
      showToast(`Joined "${joined.name}" as ${joined.hostId === user.uid ? 'Dungeon Master' : 'Player'}.`);
      onEnterSession(joined);
    } catch (err: any) {
      if (err?.message === 'PASSWORD_REQUIRED') {
        setNeedsPassword(true);
        setErrorMessage('This session is password-protected. Enter the passcode to join.');
      } else {
        setErrorMessage(err?.message || 'Could not join session.');
      }
    } finally {
      setJoining(false);
    }
  };

  const handleResumeSession = (sess: HostedSessionDocument) => {
    showToast(`Resuming "${sess.name}" as ${sess.hostId === user?.uid ? 'Dungeon Master' : 'Player'}.`);
    onEnterSession(sess);
  };

  return (
    <div
      className="fixed inset-0 z-[110] bg-[#010712]/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="session-hub-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative w-full max-w-2xl bg-[#071122] border border-[#c89b3c]/60 rounded-xl shadow-[0_24px_80px_rgba(0,0,0,0.75)] overflow-hidden my-auto">
        {/* Top Hextech hairline sheen */}
        <div className="h-[2px] w-full bg-gradient-to-r from-transparent via-[#c89b3c] to-transparent" />

        {/* Header */}
        <div className="flex items-start justify-between gap-4 px-5 sm:px-6 pt-5 pb-4 border-b border-[#1e3550]/80">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs text-[#0ac8b9]">
              <Compass className="w-4 h-4 shrink-0" />
              <span className="font-medium">Tabletop Session Hub</span>
            </div>
            <h2
              id="session-hub-title"
              className="font-display text-xl sm:text-2xl font-bold text-[#f0e6d2] tracking-wide"
            >
              Enter Runeterra
            </h2>
            <p className="text-xs sm:text-sm text-[#9fb2cb]">
              Host your own custom Dungeon Master campaign or join a friend&apos;s session with an invite code.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="h-9 w-9 rounded-lg bg-[#0c1a30] hover:bg-[#13294a] border border-[#1e3550] hover:border-[#c89b3c] text-[#a0b0c8] hover:text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
            aria-label="Close Session Hub"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 sm:p-6 space-y-5 max-h-[75vh] overflow-y-auto">
          {/* Segmented Tab Bar */}
          <div
            className="grid grid-cols-2 gap-1.5 p-1 rounded-lg bg-[#040b17] border border-[#1e3550]"
            role="tablist"
            aria-label="Session Hub Mode"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'host'}
              onClick={() => {
                setActiveTab('host');
                setErrorMessage(null);
              }}
              className={`min-h-[42px] px-4 py-2 rounded-md text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === 'host'
                  ? 'bg-[#122645] text-[#f0e6d2] border border-[#c89b3c]/80'
                  : 'text-[#8ea3bf] hover:text-[#f0e6d2]'
              }`}
            >
              <Crown className="w-4 h-4 text-[#facc15] shrink-0" />
              <span>Host New Session</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'join'}
              onClick={() => {
                setActiveTab('join');
                setErrorMessage(null);
              }}
              className={`min-h-[42px] px-4 py-2 rounded-md text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === 'join'
                  ? 'bg-[#122645] text-[#f0e6d2] border border-[#0ac8b9]/80'
                  : 'text-[#8ea3bf] hover:text-[#f0e6d2]'
              }`}
            >
              <Users className="w-4 h-4 text-[#0ac8b9] shrink-0" />
              <span>Join Session</span>
            </button>
          </div>

          {/* Auth requirement banner if not Google signed in */}
          {!isGoogleSignedIn && (
            <div className="p-4 rounded-lg bg-[#0b182c] border border-[#0ac8b9]/45 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-0.5">
                <div className="text-sm font-semibold text-[#f0e6d2]">Account Sign-In Required</div>
                <p className="text-xs text-[#9fb2cb]">
                  Sign in with Google to host sessions as Dungeon Master, save your edits, or resume joined adventures.
                </p>
              </div>
              <button
                type="button"
                disabled={signingIn}
                onClick={handleGoogleSignIn}
                className="px-4 py-2.5 rounded-lg bg-[#0ac8b9] hover:bg-[#14dbcb] text-[#02101a] text-xs font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-60"
              >
                <LogIn className="w-4 h-4" />
                <span>{signingIn ? 'Signing in...' : 'Sign in with Google'}</span>
              </button>
            </div>
          )}

          {/* Error banner */}
          {errorMessage && (
            <div
              role="alert"
              className="px-4 py-3 rounded-lg bg-[#240d14] border border-red-500/60 text-xs sm:text-sm text-red-200"
            >
              {errorMessage}
            </div>
          )}

          {/* TAB 1: HOST NEW SESSION */}
          {activeTab === 'host' && (
            <div className="space-y-5">
              {createdSession ? (
                <div className="p-5 rounded-lg bg-[#0a182d] border border-[#c89b3c]/70 space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="text-xs text-[#0ac8b9] font-medium">Session Ready · Dungeon Master Assigned</div>
                      <h3 className="font-display text-lg font-bold text-[#f0e6d2] mt-0.5">
                        {createdSession.name}
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => setCreatedSession(null)}
                      className="text-xs text-[#8ea3bf] hover:text-[#f0e6d2] underline cursor-pointer whitespace-nowrap"
                    >
                      Host another
                    </button>
                  </div>

                  {/* Invite Code & Shareable Link */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="p-3.5 rounded-lg bg-[#040c18] border border-[#1e3550] space-y-1.5">
                      <div className="text-xs text-[#9fb2cb]">6-Character Invite Code</div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-xl font-bold tracking-[0.22em] text-[#facc15] tabular-nums">
                          {createdSession.inviteCode}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleCopy(createdSession.inviteCode, 'code')}
                          className="px-2.5 py-1.5 rounded bg-[#0e203b] hover:bg-[#153158] border border-[#2a4569] text-xs text-[#f0e6d2] flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                        >
                          {copiedField === 'code' ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-emerald-400" />
                              <span>Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5 text-[#0ac8b9]" />
                              <span>Copy Code</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>

                    <div className="p-3.5 rounded-lg bg-[#040c18] border border-[#1e3550] space-y-1.5">
                      <div className="text-xs text-[#9fb2cb]">Direct Invite Link</div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-xs text-[#0ac8b9] truncate">
                          {buildSessionInviteUrl(createdSession.inviteCode)}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            handleCopy(buildSessionInviteUrl(createdSession.inviteCode), 'link')
                          }
                          className="px-2.5 py-1.5 rounded bg-[#0e203b] hover:bg-[#153158] border border-[#2a4569] text-xs text-[#f0e6d2] flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                        >
                          {copiedField === 'link' ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-emerald-400" />
                              <span>Copied</span>
                            </>
                          ) : (
                            <>
                              <Link2 className="w-3.5 h-3.5 text-[#0ac8b9]" />
                              <span>Copy Link</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <div className="text-xs text-[#9fb2cb]">
                      Role: <strong className="text-[#facc15]">Dungeon Master</strong> · Full DM Control Panel unlocked inside session
                    </div>
                    <button
                      type="button"
                      onClick={() => onEnterSession(createdSession)}
                      className="px-5 py-2.5 rounded-lg bg-gradient-to-r from-[#c89b3c] to-[#a97b22] hover:from-[#ddb152] hover:to-[#be8c2b] text-[#050b14] text-xs sm:text-sm font-bold flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <span>Enter Session as DM</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleCreateSession} className="space-y-4">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="host-session-name"
                      className="block text-xs sm:text-sm font-medium text-[#f0e6d2]"
                    >
                      Session Name <span className="text-[#facc15]">*</span>
                    </label>
                    <input
                      id="host-session-name"
                      type="text"
                      required
                      maxLength={64}
                      value={sessionName}
                      onChange={(e) => setSessionName(e.target.value)}
                      placeholder="e.g. Shadows Over Piltover"
                      className="w-full px-3.5 py-2.5 rounded-lg bg-[#040c18] border border-[#1e3550] focus:border-[#0ac8b9] focus:outline-none text-sm text-[#f0e6d2] placeholder:text-[#5c7391]"
                    />
                  </div>

                  <div className="p-3.5 rounded-lg bg-[#050e1d] border border-[#1e3550] space-y-3">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        {usePassword ? (
                          <Lock className="w-4 h-4 text-[#facc15] shrink-0" />
                        ) : (
                          <Unlock className="w-4 h-4 text-[#7c94b3] shrink-0" />
                        )}
                        <div>
                          <div className="text-xs sm:text-sm font-medium text-[#f0e6d2]">
                            Session Password (Optional)
                          </div>
                          <div className="text-xs text-[#8ea3bf]">
                            Require players to enter a passcode alongside the 6-character invite code.
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={usePassword}
                        onClick={() => setUsePassword((v) => !v)}
                        className={`relative w-11 h-6 rounded-full transition-colors cursor-pointer shrink-0 ${
                          usePassword ? 'bg-[#0ac8b9]' : 'bg-[#1a2c47]'
                        }`}
                      >
                        <span
                          className={`block w-4 h-4 rounded-full bg-white transition-transform ${
                            usePassword ? 'translate-x-6' : 'translate-x-1'
                          }`}
                        />
                      </button>
                    </div>

                    {usePassword && (
                      <input
                        type="password"
                        maxLength={32}
                        value={sessionPassword}
                        onChange={(e) => setSessionPassword(e.target.value)}
                        placeholder="Enter session passcode (min 3 characters)"
                        className="w-full px-3.5 py-2 rounded-lg bg-[#020812] border border-[#2a4569] focus:border-[#0ac8b9] focus:outline-none text-sm text-[#f0e6d2] placeholder:text-[#5c7391]"
                      />
                    )}
                  </div>

                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
                    <p className="text-xs text-[#8ea3bf]">
                      Your edits stay isolated to your session and never modify global defaults.
                    </p>
                    <button
                      type="submit"
                      disabled={creating || !isGoogleSignedIn}
                      className="px-5 py-2.5 rounded-lg bg-gradient-to-r from-[#c89b3c] to-[#a97b22] hover:from-[#ddb152] hover:to-[#be8c2b] disabled:opacity-50 text-[#050b14] text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Plus className="w-4 h-4" />
                      <span>{creating ? 'Creating Session...' : 'Create & Host'}</span>
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}

          {/* TAB 2: JOIN SESSION */}
          {activeTab === 'join' && (
            <div className="space-y-5">
              <form onSubmit={handleJoinSession} className="space-y-3.5">
                <div className="space-y-1.5">
                  <label
                    htmlFor="join-invite-code"
                    className="block text-xs sm:text-sm font-medium text-[#f0e6d2]"
                  >
                    6-Character Invite Code or Invite Link
                  </label>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      id="join-invite-code"
                      type="text"
                      value={inviteInput}
                      onChange={(e) => {
                        setInviteInput(e.target.value);
                        setErrorMessage(null);
                      }}
                      placeholder="e.g. A7K9PX or paste full invite link"
                      className="flex-1 px-3.5 py-2.5 rounded-lg bg-[#040c18] border border-[#1e3550] focus:border-[#0ac8b9] focus:outline-none font-mono text-sm tracking-wider text-[#f0e6d2] placeholder:font-sans placeholder:tracking-normal placeholder:text-[#5c7391]"
                    />
                    <button
                      type="submit"
                      disabled={joining || !isGoogleSignedIn}
                      className="px-5 py-2.5 rounded-lg bg-[#0ac8b9] hover:bg-[#14dbcb] disabled:opacity-50 text-[#02101a] text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <span>{joining ? 'Joining...' : 'Join Session'}</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Live Invite Preview */}
                {previewInvite && (
                  <div className="px-3.5 py-2.5 rounded-lg bg-[#0a1a30] border border-[#0ac8b9]/40 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="text-[#f0e6d2]">
                      Found: <strong>{previewInvite.sessionName}</strong> · Hosted by {previewInvite.hostName}
                    </div>
                    <div className="text-[#9fb2cb]">
                      {previewInvite.revoked
                        ? 'Invite paused by DM'
                        : previewInvite.hasPassword
                          ? 'Passcode required'
                          : 'Open invite'}
                    </div>
                  </div>
                )}

                {needsPassword && (
                  <div className="space-y-1.5">
                    <label
                      htmlFor="join-session-password"
                      className="flex items-center gap-1.5 text-xs font-medium text-[#facc15]"
                    >
                      <KeyRound className="w-3.5 h-3.5" />
                      <span>Session Passcode</span>
                    </label>
                    <input
                      id="join-session-password"
                      type="password"
                      value={joinPassword}
                      onChange={(e) => setJoinPassword(e.target.value)}
                      placeholder="Enter the DM's session passcode"
                      className="w-full px-3.5 py-2.5 rounded-lg bg-[#040c18] border border-[#c89b3c]/70 focus:border-[#0ac8b9] focus:outline-none text-sm text-[#f0e6d2] placeholder:text-[#5c7391]"
                    />
                  </div>
                )}
              </form>

              {/* Recent / Active Sessions */}
              <div className="pt-4 border-t border-[#1e3550]/80 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold text-[#f0e6d2]">Recent &amp; Active Sessions</h3>
                  <button
                    type="button"
                    onClick={loadRecentSessions}
                    disabled={loadingRecent || !isGoogleSignedIn}
                    className="text-xs text-[#0ac8b9] hover:text-[#5eead4] flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${loadingRecent ? 'animate-spin' : ''}`} />
                    <span>Refresh</span>
                  </button>
                </div>

                {!isGoogleSignedIn ? (
                  <p className="text-xs text-[#8ea3bf] py-3">
                    Sign in to view your hosted and joined sessions.
                  </p>
                ) : loadingRecent ? (
                  <p className="text-xs text-[#8ea3bf] py-3">Loading your sessions...</p>
                ) : recentSessions.length === 0 ? (
                  <div className="p-4 rounded-lg bg-[#040c18] border border-[#1e3550] text-xs text-[#8ea3bf]">
                    You haven&apos;t hosted or joined any sessions yet. Create one in &ldquo;Host New Session&rdquo; or enter an invite code above.
                  </div>
                ) : (
                  <div className="divide-y divide-[#1e3550]/70 rounded-lg border border-[#1e3550] bg-[#040c18] overflow-hidden">
                    {recentSessions.map((sess) => {
                      const isDm = Boolean(user && sess.hostId === user.uid);
                      const playerCount = sess.memberUids?.length || 1;
                      return (
                        <div
                          key={sess.id}
                          className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#09162b] transition-colors"
                        >
                          <div className="min-w-0 space-y-0.5">
                            <div className="text-sm font-semibold text-[#f0e6d2] truncate">
                              {sess.name}
                            </div>
                            <div className="flex flex-wrap items-center gap-2 text-xs text-[#8ea3bf] tabular-nums">
                              <span className={isDm ? 'text-[#facc15] font-medium' : 'text-[#0ac8b9] font-medium'}>
                                {isDm ? 'Dungeon Master' : 'Player'}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span>
                                {playerCount} {playerCount === 1 ? 'member' : 'members'}
                              </span>
                              {isDm && sess.inviteCode && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span className="font-mono text-[#cbd5e1]">
                                    Code {sess.inviteCode}
                                  </span>
                                </>
                              )}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleResumeSession(sess)}
                            className="px-4 py-2 rounded-lg bg-[#0f2442] hover:bg-[#173560] border border-[#2c4e7c] hover:border-[#0ac8b9] text-xs font-semibold text-[#f0e6d2] flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                          >
                            <span>Resume</span>
                            <ArrowRight className="w-3.5 h-3.5 text-[#0ac8b9]" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 sm:px-6 py-3.5 bg-[#040b17] border-t border-[#1e3550]/80 flex flex-wrap items-center justify-between gap-2 text-xs text-[#8ea3bf]">
          <span>Custom sessions are separate from Solo Play &amp; Season Pass progression.</span>
          {onSwitchToSolo && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onSwitchToSolo();
              }}
              className="text-[#0ac8b9] hover:text-[#5eead4] font-medium cursor-pointer whitespace-nowrap"
            >
              Launch Solo Play instead
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
