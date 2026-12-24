import React, { useState, useMemo } from 'react';
import { useCampaign } from '../context/CampaignContext';
import { STATIC_UPDATES } from '../data/updatesData';
import { getHighlightThumbnail, getPatchVisualBanner, GENERATED_ART } from '../data/visualAssets';
import { UpdateEntry } from '../types';
import { Plus, Calendar, ShieldCheck, Trash2, ScrollText, Megaphone, Sparkles } from 'lucide-react';

export const UpdatesTab: React.FC = () => {
  const { campaign, saveCampaign, dmUnlocked, showToast, triggerBurst } = useCampaign();

  const [showAddForm, setShowAddForm] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [newVersion, setNewVersion] = useState('v3.1.1');
  const [newTitle, setNewTitle] = useState('');
  const [newCategory, setNewCategory] = useState<UpdateEntry['category']>('World Feature');
  const [newSummary, setNewSummary] = useState('');
  const [newHighlightsText, setNewHighlightsText] = useState('');

  const customUpdates: UpdateEntry[] = (campaign as any)?.customUpdates || [];
  const allUpdates = useMemo(() => [...customUpdates, ...STATIC_UPDATES], [customUpdates]);
  const latestVersion = allUpdates[0]?.version || 'v3.1.0';

  const filteredUpdates = useMemo(() => {
    if (selectedCategory === 'All') return allUpdates;
    return allUpdates.filter((u) => u.category === selectedCategory);
  }, [allUpdates, selectedCategory]);

  const handleAddUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newSummary.trim()) {
      showToast('Please enter a patch title and summary!');
      return;
    }

    const highlights = newHighlightsText
      .split('\n')
      .map((line) => line.replace(/^[-•*]\s*/, '').trim())
      .filter((line) => line.length > 0);

    const newEntry: UpdateEntry = {
      id: `custom-upd-${Date.now()}`,
      version: newVersion.trim() || 'v2.7.1',
      date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
      title: newTitle.trim(),
      category: newCategory,
      icon: newCategory === 'Major Expansion' ? '⚔️' : newCategory === 'Bug Fix' ? '🛠️' : '✨',
      summary: newSummary.trim(),
      highlights: highlights.length > 0 ? highlights : ['Campaign patch published by DM.'],
      isCustom: true,
    };

    const nextCustom = [newEntry, ...customUpdates];
    await saveCampaign({ ...(campaign as any), customUpdates: nextCustom } as any);

    setNewTitle('');
    setNewSummary('');
    setNewHighlightsText('');
    setShowAddForm(false);
    showToast(`Patch ${newEntry.version} published to Runeterra Patch Hub!`);
    triggerBurst(window.innerWidth / 2, window.innerHeight / 3, {
      count: 20,
      colors: ['#0ac8b9', '#c89b3c', '#facc15'],
    });
  };

  const handleDeleteCustomUpdate = async (id: string) => {
    const nextCustom = customUpdates.filter((u) => u.id !== id);
    await saveCampaign({ ...(campaign as any), customUpdates: nextCustom } as any);
    showToast('Custom patch entry removed.');
  };

  const categories = ['All', 'Major Expansion', 'World Feature', 'UI Polish', 'Core System', 'Bug Fix'];

  return (
    <div className="space-y-6 animate-fade-in max-w-5xl mx-auto" id="section-updates">
      {/* League Patch Hub Hero Header */}
      <div className="hextech-panel overflow-hidden relative border-[#c89b3c]/80">
        <div className="relative h-44 sm:h-52 w-full overflow-hidden">
          <img
            src={GENERATED_ART.season1BattlePass}
            alt="Adventures in Runeterra League Patch Hub splash art"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#010a13] via-[#010a13]/75 to-[#010a13]/35" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#010a13]/90 via-[#010a13]/45 to-transparent" />

          <div className="absolute inset-0 p-5 sm:p-6 flex flex-col justify-end">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 text-[11px] font-mono uppercase tracking-[0.18em] text-[#0ac8b9]">
                  <ScrollText className="w-3.5 h-3.5" />
                  <span>League Patch Hub · Client {latestVersion} · {allUpdates.length} Releases</span>
                </div>
                <h2 className="font-display font-bold text-2xl sm:text-3xl text-[#f0e6d2] mt-1 tracking-wide drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)]">
                  Runeterra Patch Notes &amp; Realm Chronicle
                </h2>
                <p className="text-xs sm:text-sm text-[#e2e8f0] mt-1 max-w-2xl leading-relaxed">
                  Explore every illustrated expansion—including the full Solo Play open-world Story Mode (&ldquo;The Iron Return&rdquo;), autonomous AI battle allies, Admin Story Studio, Battle Arena evolutions, Villain codex releases, and Season 1 Battle Pass milestones.
                </p>
              </div>

              {dmUnlocked && (
                <button
                  type="button"
                  onClick={() => setShowAddForm(!showAddForm)}
                  className="hextech-btn-gold px-4 py-2 text-xs font-bold flex items-center gap-1.5 shrink-0 cursor-pointer self-start sm:self-end"
                >
                  <Plus className="w-4 h-4" />
                  <span>{showAddForm ? 'Close Composer' : 'Post Custom Patch'}</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div className="px-5 py-3 bg-[#020a14] border-t border-[#1e3550] flex flex-wrap items-center gap-1.5">
          {categories.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1 rounded text-xs font-mono border transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#0f223d] text-[#0ac8b9] border-[#0ac8b9] font-semibold'
                    : 'bg-[#010a13] text-[#a0b0c8] border-[#1e3550] hover:text-[#f0e6d2] hover:border-[#c89b3c]/60'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </div>

      {/* Admin Publish Form */}
      {dmUnlocked && showAddForm && (
        <form onSubmit={handleAddUpdate} className="hextech-panel p-5 space-y-4 border-[#c89b3c]">
          <div className="flex items-center gap-2 border-b border-[#1e3550] pb-2">
            <Megaphone className="w-4 h-4 text-[#c89b3c]" />
            <h3 className="font-display font-bold text-base text-[#f0e6d2]">
              Publish Custom Campaign Patch Note (DM Only)
            </h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="text-[10px] font-mono uppercase text-[#a0b0c8] block mb-1">Version</label>
              <input
                type="text"
                value={newVersion}
                onChange={(e) => setNewVersion(e.target.value)}
                placeholder="v3.1.1"
                className="w-full bg-[#010a13] border border-[#1e3550] p-2 rounded text-xs text-[#f0e6d2] font-mono focus:border-[#0ac8b9] focus:outline-none"
                required
              />
            </div>

            <div>
              <label className="text-[10px] font-mono uppercase text-[#a0b0c8] block mb-1">Category</label>
              <select
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value as UpdateEntry['category'])}
                className="w-full bg-[#010a13] border border-[#1e3550] p-2 rounded text-xs text-[#f0e6d2] focus:border-[#0ac8b9] focus:outline-none"
              >
                <option value="Major Expansion">Major Expansion</option>
                <option value="World Feature">World Feature</option>
                <option value="UI Polish">UI Polish</option>
                <option value="Core System">Core System</option>
                <option value="Bug Fix">Bug Fix</option>
              </select>
            </div>

            <div>
              <label className="text-[10px] font-mono uppercase text-[#a0b0c8] block mb-1">Patch Title</label>
              <input
                type="text"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="e.g. Bilgewater Raid Balancing"
                className="w-full bg-[#010a13] border border-[#1e3550] p-2 rounded text-xs text-[#f0e6d2] focus:border-[#0ac8b9] focus:outline-none"
                required
              />
            </div>
          </div>

          <div>
            <label className="text-[10px] font-mono uppercase text-[#a0b0c8] block mb-1">Summary</label>
            <input
              type="text"
              value={newSummary}
              onChange={(e) => setNewSummary(e.target.value)}
              placeholder="Brief overview of what changed for the party..."
              className="w-full bg-[#010a13] border border-[#1e3550] p-2 rounded text-xs text-[#f0e6d2] focus:border-[#0ac8b9] focus:outline-none"
              required
            />
          </div>

          <div>
            <label className="text-[10px] font-mono uppercase text-[#a0b0c8] block mb-1">
              Changelog Highlights (One per line — use &quot;Title: Description&quot; for best cards)
            </label>
            <textarea
              value={newHighlightsText}
              onChange={(e) => setNewHighlightsText(e.target.value)}
              rows={4}
              placeholder="New Shuriman Raid Boss: Added Azir's Sun-Disc Guardian encounter&#10;Hextech Forge Balance: Buffed Rocketbelt range"
              className="w-full bg-[#010a13] border border-[#1e3550] p-2.5 rounded text-xs text-[#f0e6d2] focus:border-[#0ac8b9] focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setShowAddForm(false)} className="btn small text-xs">
              Cancel
            </button>
            <button type="submit" className="hextech-btn-gold px-4 py-1.5 text-xs font-bold cursor-pointer">
              Publish Patch Note
            </button>
          </div>
        </form>
      )}

      {/* Illustrated Release Cards */}
      <div className="space-y-6">
        {filteredUpdates.map((upd, index) => {
          const isLatest = index === 0 && selectedCategory === 'All';
          const visual = getPatchVisualBanner(upd.version, upd.category);

          return (
            <article
              key={upd.id}
              className={`hextech-panel overflow-hidden border transition-all ${
                isLatest
                  ? 'border-[#0ac8b9]/85 shadow-[0_0_28px_rgba(10,200,185,0.18)]'
                  : visual.accentBorder
              }`}
            >
              {/* Wide Illustrated Release Hero Banner */}
              <div className="relative h-40 sm:h-48 w-full overflow-hidden border-b border-[#1e3550]">
                <img
                  src={visual.bannerUrl}
                  alt={`${upd.version} — ${upd.title}`}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover object-center transition-transform duration-500 hover:scale-[1.03]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#010a13] via-[#010a13]/72 to-[#010a13]/25" />
                <div className="absolute inset-0 bg-gradient-to-r from-[#010a13]/90 via-[#010a13]/40 to-transparent" />

                {/* Top Corner Controls */}
                <div className="absolute top-3 left-4 right-4 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-[11px] font-mono uppercase tracking-[0.16em]">
                    <span className="font-bold text-[#f0e6d2] bg-[#010a13]/85 px-2.5 py-0.5 rounded border border-[#c89b3c]">
                      {upd.version}
                    </span>
                    <span className="text-[#cbd5e1] drop-shadow">
                      {upd.category} · {upd.date}
                    </span>
                    {isLatest && (
                      <span className="text-[#0ac8b9] font-bold flex items-center gap-1 drop-shadow">
                        · <Sparkles className="w-3 h-3" /> LATEST PATCH
                      </span>
                    )}
                  </div>

                  {dmUnlocked && upd.isCustom && (
                    <button
                      type="button"
                      onClick={() => handleDeleteCustomUpdate(upd.id)}
                      className="p-1.5 rounded bg-[#010a13]/85 border border-red-900/70 text-red-400 hover:text-red-200 cursor-pointer"
                      title="Delete custom patch note"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {/* Bottom Overlay Title */}
                <div className="absolute bottom-3.5 left-4 right-4">
                  <div className={`text-[10px] font-mono uppercase tracking-[0.18em] ${visual.accentText}`}>
                    {visual.tagline}
                  </div>
                  <h3 className="font-display font-bold text-lg sm:text-2xl text-[#f0e6d2] mt-0.5 leading-snug drop-shadow-[0_2px_8px_rgba(0,0,0,0.95)]">
                    {upd.title}
                  </h3>
                </div>
              </div>

              {/* Release Summary & Embedded Illustrated Highlight Cards */}
              <div className="p-4 sm:p-5 space-y-4">
                <p className="text-xs sm:text-sm text-[#e2e8f0]/90 leading-relaxed border-l-2 border-[#c89b3c] pl-3">
                  {upd.summary}
                </p>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {upd.highlights.map((hl, i) => {
                    const thumb = getHighlightThumbnail(hl);
                    const colonIdx = hl.indexOf(':');
                    const heading = colonIdx > 0 && colonIdx < 70 ? hl.slice(0, colonIdx).trim() : null;
                    const body = heading ? hl.slice(colonIdx + 1).trim() : hl;

                    return (
                      <div
                        key={i}
                        className="flex items-start gap-3 rounded-md bg-[#030b16]/90 border border-[#1e3550]/90 hover:border-[#c89b3c]/70 p-2.5 transition-colors"
                      >
                        {/* Framed Illustrative Preview Thumbnail */}
                        <div
                          className={`relative w-16 h-16 sm:w-20 sm:h-20 rounded overflow-hidden border shrink-0 bg-[#010a13] ${thumb.borderClass}`}
                        >
                          <img
                            src={thumb.thumbUrl}
                            alt={thumb.label}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                          <div className="absolute inset-x-0 bottom-0 bg-[#010a13]/85 py-0.5 text-center text-[9px] font-mono font-bold tracking-wider text-[#f0e6d2]">
                            {thumb.badgeText}
                          </div>
                        </div>

                        <div className="min-w-0 flex-1">
                          {heading && (
                            <div className="font-display font-bold text-xs sm:text-[13px] text-[#f0e6d2] leading-snug mb-1">
                              {heading}
                            </div>
                          )}
                          <p className="text-[11px] sm:text-xs text-[#a0b0c8] leading-relaxed">
                            {body}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="pt-2 border-t border-[#1e3550]/60 flex items-center justify-between text-[11px] font-mono text-[#64748b]">
                  <span className="flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-[#c89b3c]" />
                    <span>{upd.date}</span>
                  </span>
                  <span>{upd.highlights.length} Feature Highlights</span>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {/* Footer Verification */}
      <div className="text-center text-[11px] font-mono text-[#a0b0c8] flex items-center justify-center gap-2 pt-2">
        <ShieldCheck className="w-4 h-4 text-[#0ac8b9]" />
        <span>Adventures in Runeterra · All save data, compendium vaults &amp; artwork synchronized via cloud storage</span>
      </div>
    </div>
  );
};
