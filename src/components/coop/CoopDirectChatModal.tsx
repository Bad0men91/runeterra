import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  collection,
  doc,
  limit,
  onSnapshot,
  query,
  setDoc,
  where,
} from 'firebase/firestore';
import { db, sanitizeForFirestore } from '../../lib/firebase';
import { CoopDirectMessage, CoopPlayerProfile } from '../../types';
import { ProfileAvatarVfx, getProfileVfxPreset } from '../../utils/profileVfx';
import { MessageSquare, Send, X } from 'lucide-react';

interface CoopDirectChatModalProps {
  currentProfile: CoopPlayerProfile;
  targetProfile: CoopPlayerProfile;
  onClose: () => void;
}

export function buildDirectPairId(uidA: string, uidB: string): string {
  return [uidA, uidB].sort().join('_');
}

export const CoopDirectChatModal: React.FC<CoopDirectChatModalProps> = ({
  currentProfile,
  targetProfile,
  onClose,
}) => {
  const pairId = useMemo(
    () => buildDirectPairId(currentProfile.uid, targetProfile.uid),
    [currentProfile.uid, targetProfile.uid]
  );

  const [messages, setMessages] = useState<CoopDirectMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const q = query(
      collection(db, 'coopDirectMessages'),
      where('participantUids', 'array-contains', currentProfile.uid),
      limit(120)
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list = snap.docs
          .map((d) => ({ ...(d.data() as CoopDirectMessage), id: d.id }))
          .filter((m) => m.pairId === pairId)
          .sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
        setMessages(list);
      },
      (err) => console.warn('Direct chat listener warning:', err)
    );
    return () => unsub();
  }, [pairId, currentProfile.uid]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages.length]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = draft.trim();
    if (!clean || sending) return;
    setSending(true);
    try {
      const msgId = `dm_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      const msg: CoopDirectMessage = {
        id: msgId,
        pairId,
        participantUids: [currentProfile.uid, targetProfile.uid].sort(),
        fromUid: currentProfile.uid,
        fromUsername: currentProfile.username,
        fromAvatarUrl: currentProfile.avatarUrl || '',
        fromProfileVfx: currentProfile.profileVfx || 'none',
        toUid: targetProfile.uid,
        toUsername: targetProfile.username,
        text: clean.slice(0, 600),
        createdAt: Date.now(),
      };
      await setDoc(doc(db, 'coopDirectMessages', msgId), sanitizeForFirestore(msg));
      setDraft('');
    } finally {
      setSending(false);
    }
  };

  const targetVfx = getProfileVfxPreset(targetProfile.profileVfx);

  return createPortal(
    <div
      className="fixed inset-0 z-[95] bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label={`Direct Chat with ${targetProfile.username}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`w-full max-w-lg hextech-panel border-2 overflow-hidden flex flex-col max-h-[82vh] shadow-2xl ${targetVfx.cardAuraClass}`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-4 bg-gradient-to-r from-[#07162b] to-[#040c18] border-b border-[#1e3550] flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <ProfileAvatarVfx
              src={targetProfile.avatarUrl}
              name={targetProfile.username}
              vfxId={targetProfile.profileVfx}
              sizeClass="w-11 h-11 text-sm"
              showOnlineDot
              isOnline={targetProfile.online}
            />
            <div className="min-w-0">
              <div className="text-[10px] font-mono uppercase tracking-[0.18em] text-[#0ac8b9] flex items-center gap-1">
                <MessageSquare className="w-3 h-3" />
                <span>Direct Whisper</span>
              </div>
              <h3 className={`font-display text-base font-bold truncate ${targetVfx.nameGlowClass}`}>
                {targetProfile.username}
              </h3>
              <div className="text-[11px] font-mono text-[#94a3b8] truncate">
                {targetProfile.characterName} · Lv.{targetProfile.characterLevel || 1} {targetProfile.characterClass}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-[#091428] hover:bg-[#13294b] border border-[#1e3550] text-[#a0b0c8] hover:text-white cursor-pointer"
            aria-label="Close direct chat"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Message Stream */}
        <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#030914] min-h-[260px]">
          {messages.length === 0 ? (
            <div className="text-center py-12 text-xs text-[#64748b] font-mono">
              You crossed paths with {targetProfile.username}. Send a direct message below!
            </div>
          ) : (
            messages.map((m) => {
              const isMine = m.fromUid === currentProfile.uid;
              return (
                <div key={m.id} className={`flex items-end gap-2 ${isMine ? 'flex-row-reverse' : ''}`}>
                  <ProfileAvatarVfx
                    src={m.fromAvatarUrl}
                    name={m.fromUsername}
                    vfxId={m.fromProfileVfx}
                    sizeClass="w-7 h-7 text-[10px]"
                  />
                  <div
                    className={`max-w-[78%] rounded-xl px-3.5 py-2 border text-xs leading-relaxed ${
                      isMine
                        ? 'bg-[#0b2738] border-[#0ac8b9]/70 text-[#f0e6d2]'
                        : 'bg-[#091529] border-[#1e3550] text-[#e2e8f0]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-0.5 text-[10px] font-mono text-[#94a3b8]">
                      <span className="font-bold text-[#facc15]">{m.fromUsername}</span>
                      <span>
                        {new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                    <p className="whitespace-pre-wrap break-words">{m.text}</p>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Composer */}
        <form onSubmit={handleSend} className="p-3.5 bg-[#060f1e] border-t border-[#1e3550] flex gap-2">
          <input
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            maxLength={600}
            placeholder={`Message ${targetProfile.username}...`}
            className="flex-1 px-3.5 py-2.5 rounded-lg bg-[#010a13] border border-[#1e3550] focus:border-[#0ac8b9] text-xs sm:text-sm text-white focus:outline-none"
          />
          <button
            type="submit"
            disabled={sending || !draft.trim()}
            className="hextech-btn-gold px-4 py-2 text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <Send className="w-3.5 h-3.5" />
            <span>Send</span>
          </button>
        </form>
      </div>
    </div>,
    document.body
  );
};
