import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useCampaign } from '../context/CampaignContext';
import { Unlock, KeyRound, ShieldAlert, X, Eye, EyeOff } from 'lucide-react';

interface DmUnlockModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const DmUnlockModal: React.FC<DmUnlockModalProps> = ({ isOpen, onClose }) => {
  const { unlockDmScreen, showToast, triggerBurst } = useCampaign();
  const [password, setPassword] = useState('');
  const [showPlain, setShowPlain] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setPassword('');
      setErrorMsg('');
      setTimeout(() => {
        inputRef.current?.focus();
      }, 50);
    }
  }, [isOpen]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!password.trim()) {
      setErrorMsg('Enter the Admin Code to continue.');
      return;
    }
    if (unlockDmScreen(password)) {
      triggerBurst(window.innerWidth / 2, window.innerHeight / 2, { count: 16, spread: 45 });
      showToast('Admin privileges unlocked for this session.');
      onClose();
    } else {
      setErrorMsg('Invalid Admin Code. Access denied.');
      setPassword('');
      triggerBurst(window.innerWidth / 2, window.innerHeight / 2, { count: 6, spread: 20 });
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[99999] bg-black/85 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="dm-unlock-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="relative bg-[var(--bg-elev-2)] border-2 border-[var(--gold)] rounded-xl shadow-[0_0_50px_rgba(0,0,0,0.85),0_0_20px_rgba(200,155,60,0.22)] max-w-md w-full p-5 sm:p-6 text-[var(--parchment)] my-auto animate-in fade-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex justify-between items-start mb-4 border-b border-[var(--line)] pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-[var(--gold)]/15 border border-[var(--gold)] flex items-center justify-center text-[var(--gold-bright)]">
              <KeyRound className="w-5 h-5" />
            </div>
            <div>
              <h2
                id="dm-unlock-title"
                className="font-display text-lg sm:text-xl font-bold text-[var(--gold-bright)] tracking-wide"
              >
                Admin Authorization
              </h2>
              <p className="text-[11px] font-mono text-[var(--parchment-dim)] uppercase tracking-wider">
                Restricted Console Access
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded text-[var(--parchment-dim)] hover:text-white hover:bg-[var(--bg-elev)] transition-colors cursor-pointer"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="text-xs sm:text-sm text-[var(--parchment-dim)] leading-relaxed mb-4">
          Enter your authorized Admin Code to unlock administrative controls, DM tools, and live moderation consoles.
        </p>

        {errorMsg && (
          <div className="mb-4 p-2.5 rounded bg-rose-950/70 border border-rose-600/80 text-rose-200 text-xs flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 shrink-0 text-rose-400" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="dm-secret-input"
              className="block text-xs font-mono uppercase text-[var(--parchment-dim)] mb-1.5"
            >
              Admin Code
            </label>
            <div className="relative">
              <input
                ref={inputRef}
                id="dm-secret-input"
                type={showPlain ? 'text' : 'password'}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (errorMsg) setErrorMsg('');
                }}
                placeholder="Enter Admin Code..."
                className="w-full bg-[var(--bg)] border border-[var(--line-gold)] text-[var(--parchment)] px-3 py-2.5 pr-10 rounded font-mono text-sm focus:border-[var(--gold)] focus:outline-none focus:ring-1 focus:ring-[var(--gold)]"
                autoComplete="off"
              />
              <button
                type="button"
                onClick={() => setShowPlain(!showPlain)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--parchment-dim)] hover:text-[var(--gold)] transition-colors cursor-pointer"
                title={showPlain ? 'Hide code' : 'Show code'}
              >
                {showPlain ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div className="flex justify-end items-center gap-2 pt-2 border-t border-[var(--line)]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-mono uppercase tracking-wider text-[var(--parchment-dim)] hover:text-[var(--parchment)] bg-[var(--bg-elev)] border border-[var(--line)] rounded hover:bg-[var(--bg)] transition-all cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-xs font-display uppercase tracking-wider text-black bg-gradient-to-r from-[var(--gold)] to-[var(--gold-bright)] hover:brightness-110 font-bold rounded shadow-md transition-all flex items-center gap-1.5 cursor-pointer"
            >
              <Unlock className="w-3.5 h-3.5" />
              <span>Authorize</span>
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
};

