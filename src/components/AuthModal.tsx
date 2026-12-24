import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useCampaign } from '../context/CampaignContext';
import { LogIn, UserPlus, Shield, X, Mail, Lock, UserCheck, AlertCircle } from 'lucide-react';

export const AuthModal: React.FC = () => {
  const { 
    user, userProfile, isAuthModalOpen, closeAuthModal, 
    loginWithGoogle, loginWithEmail, signUpWithEmail, loginGuest, logout 
  } = useAuth();
  const { showToast, triggerBurst } = useCampaign();

  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isAuthModalOpen) return null;

  const handleGoogleSignIn = async (e: React.MouseEvent) => {
    triggerBurst(e.clientX, e.clientY, { count: 12, spread: 50 });
    setError(null);
    setIsSubmitting(true);
    try {
      await loginWithGoogle();
      showToast('Signed in with Google');
    } catch (err: any) {
      setError(err.message || 'Google sign in failed');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!email || !password) {
      setError('Please provide email and password');
      return;
    }

    setIsSubmitting(true);
    try {
      if (mode === 'signup') {
        if (!displayName.trim()) {
          setError('Please provide a character/display name');
          setIsSubmitting(false);
          return;
        }
        await signUpWithEmail(email, password, displayName);
        showToast('Account created successfully!');
      } else {
        await loginWithEmail(email, password);
        showToast('Welcome back to Runeterra!');
      }
    } catch (err: any) {
      setError(err.message || 'Authentication failed');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleGuestSignIn = async () => {
    setError(null);
    setIsSubmitting(true);
    try {
      await loginGuest();
      showToast('Entered as Guest Adventurer');
    } catch (err: any) {
      setError(err.message || 'Guest sign-in failed');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    closeAuthModal();
    showToast('Signed out of Runeterra');
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm overflow-y-auto p-4 flex justify-center items-start sm:items-center min-h-screen" role="dialog" aria-modal="true" aria-labelledby="auth-modal-title">
      <div className="bg-[var(--bg-elev-2)] border-2 border-[var(--gold)] text-[var(--parchment)] rounded-xl max-w-md w-full p-6 shadow-2xl relative my-auto my-6 sm:my-auto animate-fade-in">
        <button
          id="auth-modal-close-btn"
          onClick={closeAuthModal}
          className="absolute top-4 right-4 text-[var(--parchment-dim)] hover:text-[var(--gold-bright)] text-2xl font-bold focus:outline-none focus:ring-2 focus:ring-[var(--gold)]"
          aria-label="Close Authentication Modal"
        >
          <X className="w-5 h-5" />
        </button>

        {user ? (
          /* User Logged In View */
          <div className="text-center space-y-4 my-2">
            <div className="w-16 h-16 rounded-full bg-[var(--gold)] text-[var(--ink)] font-display font-bold text-2xl flex items-center justify-center mx-auto shadow-md">
              {(userProfile?.displayName || user.email || 'A').charAt(0).toUpperCase()}
            </div>
            <div>
              <h2 id="auth-modal-user-title" className="font-display text-xl text-[var(--gold-bright)]">
                {userProfile?.displayName || 'Adventurer'}
              </h2>
              <p className="font-mono text-xs text-[var(--parchment-dim)] mt-1">
                {user.isAnonymous ? 'Guest Account' : user.email}
              </p>
            </div>

            <div className="p-3 bg-[var(--bg)] border border-[var(--line)] rounded text-xs space-y-1.5 text-left font-mono">
              <p className="text-[var(--gold)] font-bold">User Status:</p>
              <p>User ID: <span className="text-[var(--parchment-dim)] break-all">{user.uid}</span></p>
              <p>Authentication: <span className="text-[var(--emerald-bright)]">{user.isAnonymous ? 'Guest' : 'Authenticated'}</span></p>
              <p>Campaign Sync: <span className="text-[var(--emerald-bright)]">Firestore Active</span></p>
            </div>

            <button
              id="auth-logout-btn"
              onClick={handleLogout}
              className="btn ember w-full py-2.5 flex items-center justify-center gap-2 focus:outline-none focus:ring-2 focus:ring-[var(--ember)]"
            >
              <LogIn className="w-4 h-4 rotate-180" />
              <span>Sign Out</span>
            </button>
          </div>
        ) : (
          /* Sign In / Sign Up Form */
          <div>
            <div className="text-center mb-6">
              <Shield className="w-10 h-10 text-[var(--gold-bright)] mx-auto mb-2" />
              <h2 id="auth-modal-title" className="font-display text-2xl text-[var(--gold-bright)]">
                {mode === 'signin' ? 'Enter Runeterra' : 'Join the Expedition'}
              </h2>
              <p className="text-xs font-mono text-[var(--parchment-dim)] mt-1">
                Secure party state and character sheet synchronization
              </p>
            </div>

            {error && (
              <div className="mb-4 p-3 bg-[var(--ember)]/20 border border-[var(--ember)] rounded text-xs text-[var(--ember-bright)] flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {/* Google Quick Sign-In */}
            <button
              id="google-signin-btn"
              type="button"
              disabled={isSubmitting}
              onClick={handleGoogleSignIn}
              className="w-full bg-white text-gray-900 hover:bg-gray-100 font-sans font-medium py-2.5 px-4 rounded border border-gray-300 flex items-center justify-center gap-3 transition-colors mb-4 focus:outline-none focus:ring-2 focus:ring-[var(--gold)]"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c1.08-1.58 1.71-3.9 1.71-6.09z" />
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
              </svg>
              <span>Continue with Google</span>
            </button>

            <div className="relative flex py-2 items-center mb-4">
              <div className="flex-grow border-t border-[var(--line)]"></div>
              <span className="flex-shrink mx-3 font-mono text-[10px] uppercase text-[var(--parchment-dim)]">or email</span>
              <div className="flex-grow border-t border-[var(--line)]"></div>
            </div>

            {/* Email / Password Form */}
            <form onSubmit={handleEmailAuth} className="space-y-3">
              {mode === 'signup' && (
                <div>
                  <label htmlFor="auth-name-input" className="block text-xs font-mono uppercase text-[var(--parchment-dim)] mb-1">
                    Display Name
                  </label>
                  <div className="relative">
                    <UserCheck className="w-4 h-4 text-[var(--parchment-dim)] absolute left-3 top-3" />
                    <input
                      id="auth-name-input"
                      type="text"
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder="e.g. Vi of Piltover"
                      className="w-full bg-[var(--bg)] border border-[var(--line)] text-[var(--parchment)] pl-9 pr-3 py-2 rounded text-sm focus:border-[var(--gold)] focus:outline-none"
                    />
                  </div>
                </div>
              )}

              <div>
                <label htmlFor="auth-email-input" className="block text-xs font-mono uppercase text-[var(--parchment-dim)] mb-1">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[var(--parchment-dim)] absolute left-3 top-3" />
                  <input
                    id="auth-email-input"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="champion@runeterra.gg"
                    className="w-full bg-[var(--bg)] border border-[var(--line)] text-[var(--parchment)] pl-9 pr-3 py-2 rounded text-sm focus:border-[var(--gold)] focus:outline-none"
                    required
                  />
                </div>
              </div>

              <div>
                <label htmlFor="auth-password-input" className="block text-xs font-mono uppercase text-[var(--parchment-dim)] mb-1">
                  Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[var(--parchment-dim)] absolute left-3 top-3" />
                  <input
                    id="auth-password-input"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full bg-[var(--bg)] border border-[var(--line)] text-[var(--parchment)] pl-9 pr-3 py-2 rounded text-sm focus:border-[var(--gold)] focus:outline-none"
                    required
                  />
                </div>
              </div>

              <button
                id="auth-submit-btn"
                type="submit"
                disabled={isSubmitting}
                className="btn solid w-full py-2.5 flex items-center justify-center gap-2 mt-2 focus:outline-none focus:ring-2 focus:ring-[var(--gold)]"
              >
                {mode === 'signin' ? <LogIn className="w-4 h-4" /> : <UserPlus className="w-4 h-4" />}
                <span>{mode === 'signin' ? 'Sign In' : 'Create Account'}</span>
              </button>
            </form>

            <div className="flex justify-between items-center mt-5 pt-4 border-t border-[var(--line)] text-xs">
              <button
                id="auth-mode-toggle"
                onClick={() => { setMode(mode === 'signin' ? 'signup' : 'signin'); setError(null); }}
                className="text-[var(--gold-bright)] hover:underline focus:outline-none"
              >
                {mode === 'signin' ? "Don't have an account? Sign up" : 'Already registered? Sign in'}
              </button>

              <button
                id="auth-guest-btn"
                onClick={handleGuestSignIn}
                className="text-[var(--parchment-dim)] hover:text-[var(--parchment)] underline font-mono text-[11px] focus:outline-none"
              >
                Guest Access
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
