import React, { useEffect, useState } from 'react';
import { collection, doc, limit, onSnapshot, query, setDoc, where } from 'firebase/firestore';
import { db, sanitizeForFirestore } from '../lib/firebase';
import { useAuth } from '../context/AuthContext';
import { HelpSupportTicket, HelpTicketCategory } from '../types';
import { CheckCircle2, LifeBuoy, MessageSquare, Send, X } from 'lucide-react';

interface HelpSupportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onToast: (msg: string) => void;
}

export const HelpSupportModal: React.FC<HelpSupportModalProps> = ({
  isOpen,
  onClose,
  onToast,
}) => {
  const { user, isGoogleSignedIn } = useAuth();
  const [category, setCategory] = useState<HelpTicketCategory>('gameplay');
  const [username, setUsername] = useState(user?.displayName || '');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [myTickets, setMyTickets] = useState<HelpSupportTicket[]>([]);

  useEffect(() => {
    if (user?.displayName && !username) {
      setUsername(user.displayName);
    }
  }, [user?.displayName, username]);

  // Scoped listener: only runs when modal is open and user has a uid
  useEffect(() => {
    if (!isOpen || !user?.uid) {
      setMyTickets([]);
      return;
    }
    const q = query(
      collection(db, 'coopHelpTickets'),
      where('uid', '==', user.uid),
      limit(15)
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list: HelpSupportTicket[] = [];
        snap.forEach((d) => list.push({ ...(d.data() as HelpSupportTicket), id: d.id }));
        list.sort((a, b) => (b.updatedAt || b.createdAt) - (a.updatedAt || a.createdAt));
        setMyTickets(list);
      },
      () => {}
    );
    return () => unsub();
  }, [isOpen, user?.uid]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim() || !message.trim()) {
      onToast('Please enter both a Subject and Message for the Admin team.');
      return;
    }
    setSending(true);
    try {
      const id = `ticket-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const now = Date.now();
      const ticket: HelpSupportTicket = {
        id,
        uid: user?.uid || `guest-${now}`,
        email: user?.email || undefined,
        username: username.trim() || user?.displayName || 'Runeterra Adventurer',
        category,
        subject: subject.trim(),
        message: message.trim(),
        status: 'open',
        createdAt: now,
        updatedAt: now,
      };
      await setDoc(doc(db, 'coopHelpTickets', id), sanitizeForFirestore(ticket));
      setSubject('');
      setMessage('');
      onToast('Support request sent directly to the Runeterra Admin Console!');
    } catch (err: any) {
      onToast(err?.message || 'Could not send help request right now.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[120] bg-[#010710]/82 backdrop-blur-md flex items-center justify-center p-3 sm:p-5 animate-fade-in"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[90dvh] overflow-y-auto hextech-panel border-2 border-[#0ac8b9]/80 bg-[#040d1a] shadow-[0_24px_80px_rgba(0,0,0,0.92)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-[#1e3550] flex items-center justify-between gap-3 bg-gradient-to-r from-[#061528] to-[#0a1e36]">
          <div className="flex items-center gap-2.5">
            <LifeBuoy className="w-5 h-5 text-[#0ac8b9]" />
            <div>
              <h2 className="font-display text-lg font-bold text-[#f0e6d2]">
                Help &amp; Contact Admin
              </h2>
              <p className="text-[11px] font-mono text-[#94a3b8]">
                Direct message the Runeterra Admins for support, bugs, guilds, or account help
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-[#040c18] border border-[#1e3550] text-[#94a3b8] hover:text-white cursor-pointer"
            aria-label="Close Help Modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-5">
          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="space-y-1 block">
                <span className="text-[11px] font-mono text-[#a0b0c8] uppercase">Your Name / Tag</span>
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Adventurer name"
                  className="w-full px-3 py-2 rounded-lg bg-[#020812] border border-[#1e3550] text-xs text-[#f0e6d2]"
                />
              </label>

              <label className="space-y-1 block">
                <span className="text-[11px] font-mono text-[#a0b0c8] uppercase">Topic</span>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as HelpTicketCategory)}
                  className="w-full px-3 py-2 rounded-lg bg-[#020812] border border-[#1e3550] text-xs text-[#f0e6d2]"
                >
                  <option value="gameplay">Gameplay &amp; Balance</option>
                  <option value="bug">Bug / Technical Issue</option>
                  <option value="account">Account &amp; Character Ownership</option>
                  <option value="guild_event">Guilds &amp; World Events</option>
                  <option value="other">Other Question</option>
                </select>
              </label>
            </div>

            <label className="space-y-1 block">
              <span className="text-[11px] font-mono text-[#a0b0c8] uppercase">Subject *</span>
              <input
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Brief summary of how Admins can help..."
                required
                className="w-full px-3 py-2 rounded-lg bg-[#020812] border border-[#1e3550] text-xs text-[#f0e6d2]"
              />
            </label>

            <label className="space-y-1 block">
              <span className="text-[11px] font-mono text-[#a0b0c8] uppercase">Message to Admin *</span>
              <textarea
                rows={4}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Describe your question, bug report, guild request, or issue in detail..."
                required
                className="w-full px-3 py-2 rounded-lg bg-[#020812] border border-[#1e3550] text-xs text-[#f0e6d2]"
              />
            </label>

            <div className="flex items-center justify-between gap-2 pt-1">
              <span className="text-[10px] font-mono text-[#64748b]">
                {isGoogleSignedIn ? `Signed in as ${user?.email || user?.displayName}` : 'Sending as Guest'}
              </span>
              <button
                type="submit"
                disabled={sending}
                className="hextech-btn-play px-5 py-2 text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{sending ? 'Sending...' : 'Send to Admin'}</span>
              </button>
            </div>
          </form>

          {/* User's Submitted Support Tickets & Admin Replies */}
          {myTickets.length > 0 && (
            <div className="pt-4 border-t border-[#1e3550] space-y-2.5">
              <div className="text-xs font-display font-bold text-[#facc15] flex items-center gap-1.5">
                <MessageSquare className="w-3.5 h-3.5" /> Your Recent Support Messages ({myTickets.length})
              </div>
              <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                {myTickets.map((t) => (
                  <div
                    key={t.id}
                    className="p-3 rounded-xl bg-[#071224] border border-[#1e3550] space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#f0e6d2]">{t.subject}</span>
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-mono uppercase ${
                          t.status === 'resolved'
                            ? 'bg-emerald-950 text-emerald-300 border border-emerald-500/60'
                            : t.status === 'replied'
                              ? 'bg-cyan-950 text-cyan-300 border border-cyan-500/60'
                              : 'bg-amber-950 text-amber-200 border border-amber-500/60'
                        }`}
                      >
                        {t.status}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#cbd5e1] whitespace-pre-wrap">{t.message}</p>
                    {t.adminReply && (
                      <div className="mt-2 p-2.5 rounded-lg bg-[#051b26] border border-[#0ac8b9]/60 text-[11px] text-[#e2f8f5] space-y-0.5">
                        <div className="text-[10px] font-mono font-bold text-[#0ac8b9] flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3" /> Admin Reply ({t.repliedBy || 'Runeterra Admin'})
                        </div>
                        <p className="whitespace-pre-wrap">{t.adminReply}</p>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
