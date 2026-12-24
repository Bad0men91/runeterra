import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { useCampaign } from '../context/CampaignContext';
import { Faction } from '../types';
import { INITIAL_FACTIONS } from '../data/factionsData';
import { 
  ShieldAlert, Plus, Search, Shield, Award, ChevronDown, 
  ChevronUp, Crown, Sparkles, AlertCircle, ArrowUpRight, ArrowDownRight, Trash2, Edit
} from 'lucide-react';

export const FactionsTrackerView: React.FC = () => {
  const { campaign, saveCampaign, dmUnlocked, showToast, triggerBurst } = useCampaign();

  const factions: Faction[] = (campaign.factions && campaign.factions.length > 0)
    ? campaign.factions
    : INITIAL_FACTIONS;

  const [searchQuery, setSearchQuery] = useState('');
  const [filterTier, setFilterTier] = useState<string>('all');
  const [expandedFactionId, setExpandedFactionId] = useState<string | null>(null);

  // New Faction Modal
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingFaction, setEditingFaction] = useState<Faction | null>(null);
  const [formState, setFormState] = useState<{
    name: string;
    standingScore: number;
    leader: string;
    headquarters: string;
    description: string;
    bannerColor: string;
    perks: string;
  }>({
    name: '',
    standingScore: 0,
    leader: '',
    headquarters: '',
    description: '',
    bannerColor: '#93c5fd',
    perks: '',
  });

  const getTierFromScore = (score: number): Faction['reputation'] => {
    if (score <= -50) return 'Hostile';
    if (score <= -15) return 'Unfriendly';
    if (score < 25) return 'Neutral';
    if (score < 60) return 'Friendly';
    if (score < 85) return 'Allied';
    return 'Exalted';
  };

  const getTierColor = (reputation: string) => {
    switch (reputation) {
      case 'Exalted':
        return 'text-purple-300 border-purple-500/60 bg-purple-950/60';
      case 'Allied':
        return 'text-emerald-300 border-emerald-500/60 bg-emerald-950/60';
      case 'Friendly':
        return 'text-cyan-300 border-cyan-500/60 bg-cyan-950/60';
      case 'Neutral':
        return 'text-slate-300 border-slate-600 bg-slate-900/60';
      case 'Unfriendly':
        return 'text-amber-300 border-amber-500/60 bg-amber-950/60';
      case 'Hostile':
        return 'text-rose-300 border-rose-500/60 bg-rose-950/60';
      default:
        return 'text-slate-300 border-slate-600 bg-slate-900/60';
    }
  };

  const handleAdjustStanding = (factionId: string, delta: number, e: React.MouseEvent) => {
    triggerBurst(e.clientX, e.clientY, { count: 8, spread: 30 });
    const updated = factions.map((f) => {
      if (f.id === factionId) {
        const prev = f.standingScore ?? (f.reputation === 'Allied' ? 70 : f.reputation === 'Friendly' ? 40 : f.reputation === 'Hostile' ? -60 : 0);
        const nextScore = Math.max(-100, Math.min(100, prev + delta));
        const nextTier = getTierFromScore(nextScore);
        return {
          ...f,
          standingScore: nextScore,
          reputation: nextTier,
        };
      }
      return f;
    });

    saveCampaign({ factions: updated });
    const target = updated.find((f) => f.id === factionId);
    showToast(`${target?.name} standing ${delta > 0 ? `+${delta}` : delta} (Now ${target?.standingScore})`);
  };

  const handleSaveFaction = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formState.name.trim()) return;

    const parsedPerks = formState.perks
      .split('\n')
      .map((p) => p.trim())
      .filter(Boolean);

    const score = Number(formState.standingScore) || 0;
    const tier = getTierFromScore(score);

    if (editingFaction) {
      const updated = factions.map((f) =>
        f.id === editingFaction.id
          ? {
              ...f,
              ...formState,
              standingScore: score,
              reputation: tier,
              perks: parsedPerks,
            }
          : f
      );
      saveCampaign({ factions: updated });
      showToast(`Updated faction: ${formState.name}`);
    } else {
      const newFaction: Faction = {
        id: `fac-${Date.now()}`,
        name: formState.name,
        standingScore: score,
        reputation: tier,
        leader: formState.leader,
        headquarters: formState.headquarters,
        description: formState.description,
        bannerColor: formState.bannerColor,
        perks: parsedPerks,
      };
      saveCampaign({ factions: [...factions, newFaction] });
      showToast(`Registered new faction: ${newFaction.name}`);
    }

    setShowAddModal(false);
    setEditingFaction(null);
  };

  const handleDeleteFaction = (factionId: string, name: string) => {
    const updated = factions.filter((f) => f.id !== factionId);
    saveCampaign({ factions: updated });
    showToast(`Removed faction: ${name}`);
  };

  const handleLoadDefaults = () => {
    saveCampaign({ factions: INITIAL_FACTIONS });
    showToast('Loaded Runeterra\'s major factions & houses with full lore & perks!');
  };

  const filteredFactions = factions.filter((f) => {
    if (filterTier !== 'all' && f.reputation !== filterTier) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchName = f.name.toLowerCase().includes(q);
      const matchLead = (f.leader || '').toLowerCase().includes(q);
      const matchHq = (f.headquarters || '').toLowerCase().includes(q);
      const matchDesc = f.description.toLowerCase().includes(q);
      if (!matchName && !matchLead && !matchHq && !matchDesc) return false;
    }
    return true;
  });

  return (
    <div className="space-y-4 animate-fade-in text-[var(--parchment)]">
      {/* Header Banner */}
      <div className="bg-[var(--bg)] border border-[var(--line)] rounded-xl p-4 space-y-3 shadow-inner">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-blue-950/40 border border-blue-500/40 text-blue-300">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-display font-bold text-base text-[var(--gold-bright)]">
                Runeterra Regions &amp; Great Factions
              </h3>
              <p className="text-xs text-[var(--parchment-dim)]">
                Party political standing, Council writs, guild perks, and trade privileges across Runeterra
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {(dmUnlocked || (campaign.factions && campaign.factions.length === 0)) && (
              <button
                type="button"
                onClick={handleLoadDefaults}
                className="btn small text-xs py-1.5 px-3 border-blue-500/40 text-blue-300 hover:bg-blue-950/40"
              >
                ✨ Sync Runeterra Factions
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setEditingFaction(null);
                setFormState({
                  name: '',
                  standingScore: 0,
                  leader: '',
                  headquarters: '',
                  description: '',
                  bannerColor: '#93c5fd',
                  perks: '',
                });
                setShowAddModal(true);
              }}
              className="btn small solid text-xs py-1.5 px-3 flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>+ Add Faction</span>
            </button>
          </div>
        </div>

        {/* Search and Tier Filter Bar */}
        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[var(--line)]">
          <div className="relative flex-1 min-w-[180px]">
            <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--parchment-dim)]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter by faction name, leader, city, or perks..."
              className="w-full bg-[var(--bg-elev-2)] border border-[var(--line)] rounded-lg pl-8 pr-3 py-1.5 text-xs text-[var(--parchment)]"
            />
          </div>

          <div className="flex items-center gap-1 overflow-x-auto text-[11px] font-mono">
            {['all', 'Exalted', 'Allied', 'Friendly', 'Neutral', 'Unfriendly', 'Hostile'].map((tier) => (
              <button
                key={tier}
                type="button"
                onClick={() => setFilterTier(tier)}
                className={`px-2.5 py-1 rounded-md border transition-colors ${
                  filterTier === tier
                    ? 'bg-[var(--gold)]/20 border-[var(--gold)] text-[var(--gold-bright)] font-bold'
                    : 'bg-[var(--bg)] border-[var(--line)] text-[var(--parchment-dim)] hover:text-white'
                }`}
              >
                {tier === 'all' ? 'All Standings' : tier}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Factions Card Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {filteredFactions.map((fac) => {
          const score = fac.standingScore ?? 0;
          const tier = fac.reputation;
          const isExpanded = expandedFactionId === fac.id;
          const normalizedPercent = Math.min(100, Math.max(0, ((score + 100) / 200) * 100));

          return (
            <div
              key={fac.id}
              className="bg-[var(--bg)] border border-[var(--line)] hover:border-[var(--gold)]/60 rounded-xl p-4 space-y-3 transition-all shadow-sm flex flex-col justify-between"
            >
              <div className="space-y-2.5">
                {/* Title & Tier Header */}
                <div className="flex justify-between items-start gap-2">
                  <div className="flex items-center gap-2">
                    <span
                      className="w-3 h-3 rounded-full shrink-0 shadow"
                      style={{ backgroundColor: fac.bannerColor || '#93c5fd' }}
                    />
                    <div>
                      <h4 className="font-display font-bold text-sm text-[var(--gold-bright)] leading-tight">
                        {fac.name}
                      </h4>
                      {(fac.leader || fac.headquarters) && (
                        <p className="text-[11px] font-mono text-[var(--parchment-dim)]">
                          {fac.leader && <span>Leader: <strong>{fac.leader}</strong></span>}
                          {fac.leader && fac.headquarters && <span> &bull; </span>}
                          {fac.headquarters && <span>{fac.headquarters}</span>}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded border ${getTierColor(tier)}`}>
                      {tier} ({score > 0 ? `+${score}` : score})
                    </span>

                    {dmUnlocked && (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingFaction(fac);
                            setFormState({
                              name: fac.name,
                              standingScore: fac.standingScore ?? 0,
                              leader: fac.leader || '',
                              headquarters: fac.headquarters || '',
                              description: fac.description || '',
                              bannerColor: fac.bannerColor || '#93c5fd',
                              perks: (fac.perks || []).join('\n'),
                            });
                            setShowAddModal(true);
                          }}
                          className="p-1 text-[var(--parchment-dim)] hover:text-white"
                          title="Edit Faction"
                        >
                          <Edit className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteFaction(fac.id, fac.name)}
                          className="p-1 text-[var(--parchment-dim)] hover:text-rose-400"
                          title="Delete Faction"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {/* Standing Bar */}
                <div className="space-y-1">
                  <div className="flex justify-between text-[10px] font-mono text-[var(--parchment-dim)]">
                    <span className="text-rose-400">Hostile (-100)</span>
                    <span className="text-slate-400">Neutral (0)</span>
                    <span className="text-purple-300">Exalted (+100)</span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-slate-900 border border-[var(--line)] overflow-hidden relative">
                    <div
                      className={`h-full transition-all duration-300 ${
                        score > 40 ? 'bg-gradient-to-r from-cyan-500 to-purple-400' : score > 0 ? 'bg-emerald-500' : 'bg-rose-500'
                      }`}
                      style={{ width: `${normalizedPercent}%` }}
                    />
                  </div>
                </div>

                {/* Lore Description */}
                <p className="text-xs text-[var(--parchment-dim)] leading-relaxed">
                  {fac.description}
                </p>

                {/* Perks Section */}
                {fac.perks && fac.perks.length > 0 && (
                  <div className="space-y-1.5 pt-1">
                    <div
                      onClick={() => setExpandedFactionId(isExpanded ? null : fac.id)}
                      className="flex items-center justify-between text-[11px] font-mono font-bold text-[var(--gold)] cursor-pointer hover:underline select-none"
                    >
                      <span className="flex items-center gap-1">
                        <Award className="w-3.5 h-3.5" />
                        <span>Faction Perks & Rights ({fac.perks.length})</span>
                      </span>
                      {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                    </div>

                    {isExpanded && (
                      <div className="p-2.5 rounded-lg bg-[var(--bg-elev-2)] border border-[var(--line)] space-y-1.5 animate-fade-in text-xs">
                        {fac.perks.map((perk, pIdx) => (
                          <div key={pIdx} className="flex items-start gap-1.5 text-[11px] text-[var(--parchment)]">
                            <span className="text-[var(--gold)] shrink-0">&bull;</span>
                            <span>{perk}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Adjust Standing Buttons */}
              <div className="pt-2 border-t border-[var(--line)]/60 flex items-center justify-between gap-1 text-[11px] font-mono">
                <span className="text-[10px] text-[var(--parchment-dim)] uppercase">Standing Adjust:</span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={(e) => handleAdjustStanding(fac.id, -5, e)}
                    className="px-2 py-0.5 rounded bg-rose-950/40 hover:bg-rose-900 border border-rose-500/40 text-rose-300 font-bold"
                    title="-5 Standing (Offense / Incident)"
                  >
                    -5
                  </button>
                  <button
                    type="button"
                    onClick={(e) => handleAdjustStanding(fac.id, -1, e)}
                    className="px-2 py-0.5 rounded bg-rose-950/30 hover:bg-rose-900/60 border border-rose-500/30 text-rose-300"
                    title="-1 Minor Infraction"
                  >
                    -1
                  </button>
                  <button
                    type="button"
                    onClick={(e) => handleAdjustStanding(fac.id, 1, e)}
                    className="px-2 py-0.5 rounded bg-emerald-950/30 hover:bg-emerald-900/60 border border-emerald-500/30 text-emerald-300"
                    title="+1 Helpful Service"
                  >
                    +1
                  </button>
                  <button
                    type="button"
                    onClick={(e) => handleAdjustStanding(fac.id, 5, e)}
                    className="px-2 py-0.5 rounded bg-emerald-950/40 hover:bg-emerald-900 border border-emerald-500/40 text-emerald-300 font-bold"
                    title="+5 Major Quest / Favor"
                  >
                    +5
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Add / Edit Faction Modal */}
      {showAddModal && typeof document !== 'undefined' && createPortal(
        <div className="fixed inset-0 z-[100] bg-black/85 backdrop-blur-sm p-4 flex items-center justify-center overflow-y-auto">
          <div className="bg-[var(--bg-elev-2)] border-2 border-[var(--gold)] text-[var(--parchment)] rounded-2xl max-w-lg w-full p-5 sm:p-6 shadow-2xl space-y-4">
            <div className="flex justify-between items-center border-b border-[var(--line)] pb-3">
              <h4 className="font-display font-bold text-base text-[var(--gold-bright)]">
                {editingFaction ? 'Edit Faction & Standing' : 'Register New Runeterra Faction or Guild'}
              </h4>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="text-[var(--parchment-dim)] hover:text-white p-1"
              >
                &times;
              </button>
            </div>

            <form onSubmit={handleSaveFaction} className="space-y-3 text-xs">
              <div>
                <label className="block text-[10px] font-mono uppercase text-[var(--parchment-dim)] mb-0.5">Faction Name</label>
                <input
                  type="text"
                  value={formState.name}
                  onChange={(e) => setFormState({ ...formState, name: e.target.value })}
                  placeholder="e.g. Clan Ferros or The Order of Shadow"
                  className="w-full bg-[var(--bg)] border border-[var(--line)] p-2 rounded text-xs text-[var(--parchment)]"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[10px] font-mono uppercase text-[var(--parchment-dim)] mb-0.5">Initial Standing (-100 to +100)</label>
                  <input
                    type="number"
                    min="-100"
                    max="100"
                    value={formState.standingScore}
                    onChange={(e) => setFormState({ ...formState, standingScore: Number(e.target.value) })}
                    className="w-full bg-[var(--bg)] border border-[var(--line)] p-2 rounded text-xs text-[var(--parchment)] font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-mono uppercase text-[var(--parchment-dim)] mb-0.5">Banner Color</label>
                  <input
                    type="color"
                    value={formState.bannerColor}
                    onChange={(e) => setFormState({ ...formState, bannerColor: e.target.value })}
                    className="w-full h-9 bg-[var(--bg)] border border-[var(--line)] p-1 rounded cursor-pointer"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[10px] font-mono uppercase text-[var(--parchment-dim)] mb-0.5">Leader / Representative</label>
                  <input
                    type="text"
                    value={formState.leader}
                    onChange={(e) => setFormState({ ...formState, leader: e.target.value })}
                    placeholder="e.g. Sheriff Caitlyn Kiramman or Master Zed"
                    className="w-full bg-[var(--bg)] border border-[var(--line)] p-2 rounded text-xs text-[var(--parchment)]"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-mono uppercase text-[var(--parchment-dim)] mb-0.5">Headquarters / Stronghold</label>
                  <input
                    type="text"
                    value={formState.headquarters}
                    onChange={(e) => setFormState({ ...formState, headquarters: e.target.value })}
                    placeholder="e.g. Piltover Academy or Immortal Bastion"
                    className="w-full bg-[var(--bg)] border border-[var(--line)] p-2 rounded text-xs text-[var(--parchment)]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-mono uppercase text-[var(--parchment-dim)] mb-0.5">Lore & Description</label>
                <textarea
                  value={formState.description}
                  onChange={(e) => setFormState({ ...formState, description: e.target.value })}
                  rows={2}
                  placeholder="Political philosophy, goals, and history..."
                  className="w-full bg-[var(--bg)] border border-[var(--line)] p-2 rounded text-xs text-[var(--parchment)]"
                />
              </div>

              <div>
                <label className="block text-[10px] font-mono uppercase text-[var(--parchment-dim)] mb-0.5">Unlocked Perks & Rights (One per line)</label>
                <textarea
                  value={formState.perks}
                  onChange={(e) => setFormState({ ...formState, perks: e.target.value })}
                  rows={3}
                  placeholder="e.g. 10% discount on blacksmithing&#10;Access to high-tier arcane scrolls"
                  className="w-full bg-[var(--bg)] border border-[var(--line)] p-2 rounded text-xs text-[var(--parchment)] font-mono"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-[var(--line)]">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="btn text-xs py-1.5 px-3"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn small solid text-xs py-1.5 px-4"
                >
                  Save Faction
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
};
