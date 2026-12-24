import React, { useMemo, useState } from 'react';
import { deleteDoc, doc, setDoc } from 'firebase/firestore';
import { db, sanitizeForFirestore } from '../../lib/firebase';
import {
  CoopEventCategory,
  CoopEventStatus,
  CoopWorldEvent,
  SoloRegionId,
} from '../../types';
import { SOLO_REGION_LIST, SOLO_REGIONS } from '../../data/soloStoryData';
import {
  Calendar,
  Flame,
  Gift,
  MapPin,
  Plus,
  Rocket,
  Sparkles,
  Tag,
  Trash2,
  Edit3,
  CheckCircle2,
  Clock,
  Shield,
} from 'lucide-react';

interface CoopEventsTabProps {
  events: CoopWorldEvent[];
  isAdmin: boolean;
  adminName: string;
  onJumpToRegion?: (regionId: SoloRegionId) => void;
  onToast: (msg: string) => void;
}

const CATEGORY_META: Record<
  CoopEventCategory,
  { label: string; color: string; border: string; bg: string }
> = {
  holiday: {
    label: 'Holiday Event',
    color: 'text-amber-300',
    border: 'border-amber-400/70',
    bg: 'bg-amber-950/35',
  },
  festival: {
    label: 'World Festival',
    color: 'text-cyan-300',
    border: 'border-cyan-400/70',
    bg: 'bg-cyan-950/35',
  },
  boss_encounter: {
    label: 'Special Boss Encounter',
    color: 'text-rose-300',
    border: 'border-rose-500/75',
    bg: 'bg-rose-950/40',
  },
  flash_sale: {
    label: 'Flash Sale',
    color: 'text-emerald-300',
    border: 'border-emerald-400/70',
    bg: 'bg-emerald-950/35',
  },
  roadmap: {
    label: 'Roadmap & Future Plans',
    color: 'text-violet-300',
    border: 'border-violet-400/70',
    bg: 'bg-violet-950/35',
  },
};

export const CoopEventsTab: React.FC<CoopEventsTabProps> = ({
  events,
  isAdmin,
  adminName,
  onJumpToRegion,
  onToast,
}) => {
  const [filterCat, setFilterCat] = useState<'all' | CoopEventCategory>('all');
  const [showEditor, setShowEditor] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<CoopEventCategory>('festival');
  const [status, setStatus] = useState<CoopEventStatus>('live');
  const [summary, setSummary] = useState('');
  const [details, setDetails] = useState('');
  const [regionId, setRegionId] = useState<string>('');
  const [rewardHighlight, setRewardHighlight] = useState('');
  const [discountNote, setDiscountNote] = useState('');
  const [startsAt, setStartsAt] = useState(() => new Date().toISOString().slice(0, 10));
  const [endsAt, setEndsAt] = useState('');

  const resetForm = () => {
    setEditingId(null);
    setTitle('');
    setCategory('festival');
    setStatus('live');
    setSummary('');
    setDetails('');
    setRegionId('');
    setRewardHighlight('');
    setDiscountNote('');
    setStartsAt(new Date().toISOString().slice(0, 10));
    setEndsAt('');
  };

  const openEdit = (ev: CoopWorldEvent) => {
    setEditingId(ev.id);
    setTitle(ev.title);
    setCategory(ev.category);
    setStatus(ev.status);
    setSummary(ev.summary);
    setDetails(ev.details);
    setRegionId(ev.regionId || '');
    setRewardHighlight(ev.rewardHighlight || '');
    setDiscountNote(ev.discountNote || '');
    setStartsAt(ev.startsAt || '');
    setEndsAt(ev.endsAt || '');
    setShowEditor(true);
  };

  const handlePublishEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin) return;
    if (!title.trim() || !summary.trim()) {
      onToast('Enter an Event Title and Summary before publishing.');
      return;
    }
    setSaving(true);
    try {
      const id = editingId || `evt-${Date.now()}`;
      const existing = events.find((ev) => ev.id === editingId);
      const payload: CoopWorldEvent = {
        id,
        title: title.trim(),
        category,
        status,
        summary: summary.trim(),
        details: details.trim() || summary.trim(),
        regionId: (regionId as SoloRegionId) || undefined,
        rewardHighlight: rewardHighlight.trim() || undefined,
        discountNote: discountNote.trim() || undefined,
        startsAt: startsAt.trim() || new Date().toISOString().slice(0, 10),
        endsAt: endsAt.trim() || undefined,
        createdBy: existing?.createdBy || adminName || 'Runeterra Admin',
        createdAt: existing?.createdAt || Date.now(),
        updatedAt: Date.now(),
      };
      await setDoc(doc(db, 'coopEvents', id), sanitizeForFirestore(payload));
      onToast(editingId ? `Updated world event "${payload.title}"!` : `Published "${payload.title}" to all players!`);
      resetForm();
      setShowEditor(false);
    } catch (err: any) {
      onToast(err?.message || 'Failed to publish event.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteEvent = async (ev: CoopWorldEvent) => {
    if (!isAdmin) return;
    try {
      await deleteDoc(doc(db, 'coopEvents', ev.id));
      onToast(`Removed event "${ev.title}".`);
    } catch (err: any) {
      onToast(err?.message || 'Could not delete event.');
    }
  };

  const handleToggleStatus = async (ev: CoopWorldEvent, nextStatus: CoopEventStatus) => {
    if (!isAdmin) return;
    try {
      await setDoc(
        doc(db, 'coopEvents', ev.id),
        sanitizeForFirestore({ ...ev, status: nextStatus, updatedAt: Date.now() }),
        { merge: true }
      );
      onToast(`Event "${ev.title}" marked ${nextStatus.toUpperCase()}.`);
    } catch (err: any) {
      onToast(err?.message || 'Status update failed.');
    }
  };

  const filteredEvents = useMemo(() => {
    const base = filterCat === 'all' ? events : events.filter((ev) => ev.category === filterCat);
    const weight: Record<CoopEventStatus, number> = { live: 0, scheduled: 1, ended: 2 };
    return [...base].sort((a, b) => {
      if (weight[a.status] !== weight[b.status]) return weight[a.status] - weight[b.status];
      return (b.updatedAt || b.createdAt) - (a.updatedAt || a.createdAt);
    });
  }, [events, filterCat]);

  const liveCount = events.filter((e) => e.status === 'live').length;

  return (
    <div className="space-y-5">
      {/* Header Banner */}
      <section className="hextech-panel p-5 border-[#c89b3c]/75 bg-gradient-to-r from-[#061224] via-[#0c1b33] to-[#1a1126] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="text-[11px] font-mono uppercase tracking-[0.22em] text-[#facc15] flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5" />
            <span>Runeterra World Events · Holidays · Bosses · Flash Sales · Roadmap</span>
          </div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#f0e6d2]">
            Live Events &amp; World Calendar
          </h2>
          <p className="text-xs text-[#cbd5e1] max-w-2xl">
            Stay up to date with seasonal festivals, limited-time boss hunts, merchant flash sales, and upcoming Runeterra roadmap dispatches published live by Admins.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="px-3 py-1.5 rounded-lg bg-[#040c18] border border-emerald-500/60 text-xs font-mono text-emerald-300">
            {liveCount} Live Now
          </span>
          {isAdmin && (
            <button
              type="button"
              onClick={() => {
                if (showEditor && editingId) resetForm();
                setShowEditor((prev) => !prev);
              }}
              className="hextech-btn-gold px-4 py-2 text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{showEditor ? 'Close Event Creator' : 'Publish World Event'}</span>
            </button>
          )}
        </div>
      </section>

      {/* Admin Event Creator & Publisher Panel */}
      {isAdmin && showEditor && (
        <form
          onSubmit={handlePublishEvent}
          className="hextech-panel p-5 border-2 border-violet-400/75 bg-[#090d1f]/95 space-y-4 animate-fade-in"
        >
          <div className="flex items-center justify-between gap-2 border-b border-violet-900/60 pb-3">
            <div className="flex items-center gap-2 text-violet-200 font-display font-bold text-base">
              <Shield className="w-4 h-4 text-violet-400" />
              <span>{editingId ? 'Edit World Event' : 'Admin Event Creator & Publisher'}</span>
            </div>
            <span className="text-[10px] font-mono uppercase tracking-wider text-[#facc15]">
              Visible Immediately to All Co-op Players
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <label className="space-y-1 block md:col-span-2">
              <span className="text-[11px] font-mono text-[#a0b0c8] uppercase">Event Title *</span>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Snowdown Showdown Festival, Black Mist Boss Raid, Weekend Flash Sale..."
                className="w-full px-3 py-2 rounded-lg bg-[#040b16] border border-[#1e3550] text-sm text-[#f0e6d2]"
                required
              />
            </label>

            <label className="space-y-1 block">
              <span className="text-[11px] font-mono text-[#a0b0c8] uppercase">Category</span>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as CoopEventCategory)}
                className="w-full px-3 py-2 rounded-lg bg-[#040b16] border border-[#1e3550] text-sm text-[#f0e6d2]"
              >
                <option value="holiday">Holiday Event</option>
                <option value="festival">World Festival</option>
                <option value="boss_encounter">Special Boss Encounter</option>
                <option value="flash_sale">Flash Sale</option>
                <option value="roadmap">Roadmap &amp; Future Plans</option>
              </select>
            </label>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <label className="space-y-1 block">
              <span className="text-[11px] font-mono text-[#a0b0c8] uppercase">Status</span>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as CoopEventStatus)}
                className="w-full px-3 py-2 rounded-lg bg-[#040b16] border border-[#1e3550] text-xs text-[#f0e6d2]"
              >
                <option value="live">Live Now</option>
                <option value="scheduled">Upcoming / Scheduled</option>
                <option value="ended">Archived / Ended</option>
              </select>
            </label>

            <label className="space-y-1 block">
              <span className="text-[11px] font-mono text-[#a0b0c8] uppercase">Featured Region</span>
              <select
                value={regionId}
                onChange={(e) => setRegionId(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#040b16] border border-[#1e3550] text-xs text-[#f0e6d2]"
              >
                <option value="">All of Runeterra</option>
                {SOLO_REGION_LIST.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1 block">
              <span className="text-[11px] font-mono text-[#a0b0c8] uppercase">Starts On / Date</span>
              <input
                type="text"
                value={startsAt}
                onChange={(e) => setStartsAt(e.target.value)}
                placeholder="2026-12-20 or This Friday"
                className="w-full px-3 py-2 rounded-lg bg-[#040b16] border border-[#1e3550] text-xs text-[#f0e6d2]"
              />
            </label>

            <label className="space-y-1 block">
              <span className="text-[11px] font-mono text-[#a0b0c8] uppercase">Ends On (Optional)</span>
              <input
                type="text"
                value={endsAt}
                onChange={(e) => setEndsAt(e.target.value)}
                placeholder="2026-12-28"
                className="w-full px-3 py-2 rounded-lg bg-[#040b16] border border-[#1e3550] text-xs text-[#f0e6d2]"
              />
            </label>
          </div>

          <label className="space-y-1 block">
            <span className="text-[11px] font-mono text-[#a0b0c8] uppercase">Headline Summary *</span>
            <input
              type="text"
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="Short exciting banner summary shown on the event card..."
              className="w-full px-3 py-2 rounded-lg bg-[#040b16] border border-[#1e3550] text-sm text-[#f0e6d2]"
              required
            />
          </label>

          <label className="space-y-1 block">
            <span className="text-[11px] font-mono text-[#a0b0c8] uppercase">Full Event Details / Roadmap Notes</span>
            <textarea
              rows={3}
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              placeholder="Describe boss spawn notes, festival lore, special prizes, sale details, or future patch plans..."
              className="w-full px-3 py-2 rounded-lg bg-[#040b16] border border-[#1e3550] text-xs text-[#f0e6d2]"
            />
          </label>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <label className="space-y-1 block">
              <span className="text-[11px] font-mono text-[#a0b0c8] uppercase">Reward / Loot Highlight</span>
              <input
                type="text"
                value={rewardHighlight}
                onChange={(e) => setRewardHighlight(e.target.value)}
                placeholder="e.g. Double XP Weekend, +2,500 GG Bounty, Exclusive Relic"
                className="w-full px-3 py-2 rounded-lg bg-[#040b16] border border-[#1e3550] text-xs text-[#f0e6d2]"
              />
            </label>
            <label className="space-y-1 block">
              <span className="text-[11px] font-mono text-[#a0b0c8] uppercase">Flash Sale / Promo Highlight</span>
              <input
                type="text"
                value={discountNote}
                onChange={(e) => setDiscountNote(e.target.value)}
                placeholder="e.g. 40% Off Piltover Hextech Wares"
                className="w-full px-3 py-2 rounded-lg bg-[#040b16] border border-[#1e3550] text-xs text-[#f0e6d2]"
              />
            </label>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => {
                resetForm();
                setShowEditor(false);
              }}
              className="px-4 py-2 rounded-lg bg-[#040c18] border border-[#1e3550] text-xs text-[#a0b0c8] hover:text-white cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="hextech-btn-play px-5 py-2 text-xs font-bold uppercase tracking-wider cursor-pointer disabled:opacity-50"
            >
              {saving ? 'Publishing...' : editingId ? 'Save Changes' : 'Publish Live Event'}
            </button>
          </div>
        </form>
      )}

      {/* Category Filter Bar */}
      <div className="flex flex-wrap items-center gap-2">
        {(
          [
            ['all', 'All Events'],
            ['holiday', 'Holidays'],
            ['festival', 'Festivals'],
            ['boss_encounter', 'Special Bosses'],
            ['flash_sale', 'Flash Sales'],
            ['roadmap', 'Roadmap & Plans'],
          ] as Array<['all' | CoopEventCategory, string]>
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setFilterCat(key)}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
              filterCat === key
                ? 'bg-[#0d2842] text-[#0ac8b9] border border-[#0ac8b9]'
                : 'bg-[#071224] text-[#cbd5e1] border border-[#1e3550] hover:border-[#c89b3c]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Events Grid */}
      {filteredEvents.length === 0 ? (
        <div className="hextech-panel p-8 text-center space-y-2 border-[#1e3550]">
          <Sparkles className="w-8 h-8 text-[#c89b3c] mx-auto opacity-80" />
          <h3 className="font-display text-lg font-bold text-[#f0e6d2]">
            No World Events Published Yet
          </h3>
          <p className="text-xs text-[#94a3b8] max-w-md mx-auto">
            {isAdmin
              ? 'Click "Publish World Event" above to schedule holidays, festivals, flash sales, special boss encounters, or upcoming roadmaps for all players.'
              : 'Check back soon! Runeterra Admins post seasonal festivals, boss hunts, flash sales, and upcoming roadmap announcements right here.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {filteredEvents.map((ev) => {
            const cat = CATEGORY_META[ev.category] || CATEGORY_META.festival;
            const regionObj = ev.regionId ? SOLO_REGIONS[ev.regionId] : null;
            return (
              <article
                key={ev.id}
                className={`hextech-panel p-5 border ${cat.border} ${cat.bg} flex flex-col justify-between gap-4`}
              >
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className={`text-[11px] font-mono font-bold uppercase tracking-wider ${cat.color} flex items-center gap-1.5`}>
                      {ev.category === 'boss_encounter' ? (
                        <Flame className="w-3.5 h-3.5" />
                      ) : ev.category === 'flash_sale' ? (
                        <Tag className="w-3.5 h-3.5" />
                      ) : ev.category === 'roadmap' ? (
                        <Rocket className="w-3.5 h-3.5" />
                      ) : (
                        <Sparkles className="w-3.5 h-3.5" />
                      )}
                      <span>{cat.label}</span>
                    </span>

                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase border ${
                        ev.status === 'live'
                          ? 'bg-emerald-950/90 border-emerald-400 text-emerald-200'
                          : ev.status === 'scheduled'
                            ? 'bg-amber-950/90 border-amber-400 text-amber-200'
                            : 'bg-slate-900/90 border-slate-600 text-slate-400'
                      }`}
                    >
                      {ev.status === 'live' ? '● LIVE NOW' : ev.status === 'scheduled' ? 'UPCOMING' : 'ENDED'}
                    </span>
                  </div>

                  <div>
                    <h3 className="font-display text-xl font-bold text-[#f0e6d2]">{ev.title}</h3>
                    <p className="text-xs font-semibold text-[#e2e8f0] mt-1">{ev.summary}</p>
                  </div>

                  {ev.details && ev.details !== ev.summary && (
                    <p className="text-xs text-[#cbd5e1] leading-relaxed whitespace-pre-wrap">
                      {ev.details}
                    </p>
                  )}

                  <div className="flex flex-wrap gap-2 text-[11px] font-mono">
                    <span className="px-2.5 py-1 rounded bg-[#030a15]/85 border border-[#1e3550] text-[#cbd5e1] flex items-center gap-1">
                      <Clock className="w-3 h-3 text-[#c89b3c]" />
                      {ev.startsAt}
                      {ev.endsAt ? ` → ${ev.endsAt}` : ''}
                    </span>

                    {regionObj && (
                      <button
                        type="button"
                        onClick={() => onJumpToRegion?.(regionObj.id)}
                        className="px-2.5 py-1 rounded bg-[#051829] hover:bg-[#0c2e4d] border border-[#0ac8b9]/65 text-[#0ac8b9] flex items-center gap-1 cursor-pointer"
                      >
                        <MapPin className="w-3 h-3" />
                        <span>Visit {regionObj.name}</span>
                      </button>
                    )}

                    {ev.rewardHighlight && (
                      <span className="px-2.5 py-1 rounded bg-amber-950/75 border border-amber-400/60 text-amber-200 flex items-center gap-1">
                        <Gift className="w-3 h-3" />
                        {ev.rewardHighlight}
                      </span>
                    )}

                    {ev.discountNote && (
                      <span className="px-2.5 py-1 rounded bg-emerald-950/75 border border-emerald-400/60 text-emerald-200 flex items-center gap-1">
                        <Tag className="w-3 h-3" />
                        {ev.discountNote}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-white/10 text-[10px] font-mono text-[#94a3b8]">
                  <span>Published by {ev.createdBy}</span>
                  {isAdmin && (
                    <div className="flex items-center gap-1.5">
                      {ev.status !== 'live' && (
                        <button
                          type="button"
                          onClick={() => handleToggleStatus(ev, 'live')}
                          className="px-2 py-1 rounded bg-emerald-950/80 border border-emerald-500/70 text-emerald-200 hover:bg-emerald-900 flex items-center gap-1 cursor-pointer"
                        >
                          <CheckCircle2 className="w-3 h-3" /> Set Live
                        </button>
                      )}
                      {ev.status === 'live' && (
                        <button
                          type="button"
                          onClick={() => handleToggleStatus(ev, 'ended')}
                          className="px-2 py-1 rounded bg-slate-900 border border-slate-600 text-slate-300 hover:text-white cursor-pointer"
                        >
                          End Event
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => openEdit(ev)}
                        className="px-2 py-1 rounded bg-[#091428] border border-[#1e3550] hover:border-[#0ac8b9] text-[#cbd5e1] flex items-center gap-1 cursor-pointer"
                      >
                        <Edit3 className="w-3 h-3" /> Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteEvent(ev)}
                        className="px-2 py-1 rounded bg-red-950/70 border border-red-600/70 text-red-200 hover:bg-red-900 flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" /> Delete
                      </button>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
