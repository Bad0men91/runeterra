import React, { useState } from 'react';
import { useCampaign } from '../context/CampaignContext';
import { CampaignState, SessionLog, Quest, Faction, NPC, Rumor } from '../types';
import { BookOpen, Flag, ShieldAlert, Users, MessageSquare, Coins, Calendar, FileText, Plus, X, Trash2, Sparkles, Package } from 'lucide-react';
import { TreasurySplitterView } from './TreasurySplitterView';
import { PartyStashView } from './PartyStashView';
import { FactionsTrackerView } from './FactionsTrackerView';
import { RUNETERRA_MONTHS } from '../data/calendarData';
import { INITIAL_RUMORS } from '../data/rumorsData';

const CAMPAIGN_TABS = [
  { id: 'sessions', label: 'Session Log', icon: BookOpen },
  { id: 'quests', label: 'Quests', icon: Flag },
  { id: 'factions', label: 'Factions', icon: ShieldAlert },
  { id: 'npcs', label: 'NPCs', icon: Users },
  { id: 'rumors', label: 'Rumor Board', icon: MessageSquare },
  { id: 'treasury', label: 'Party Treasury & Splitter', icon: Coins },
  { id: 'stash', label: 'Bag of Holding & Stash', icon: Package },
  { id: 'worldclock', label: 'World Clock & Weather', icon: Calendar },
  { id: 'notes', label: 'Party Notes', icon: FileText },
];

const MONTH_NAMES = RUNETERRA_MONTHS.map((m) => m.name);

export const CampaignTab: React.FC = () => {
  const { campaign, saveCampaign, activeCampaignTab, setActiveCampaignTab, dmUnlocked, showToast } = useCampaign();
  const [rumorTypeFilter, setRumorTypeFilter] = useState<string>('All');

  const [modalType, setModalType] = useState<string | null>(null); // 'sessions' | 'quests' | 'factions' | 'npcs' | 'rumors'
  const [editingItem, setSelectedEditingItem] = useState<any>(null);
  const [showSessionRitual, setShowSessionRitual] = useState(false);
  const [recapSession, setRecapSession] = useState<SessionLog | null>(null);

  // Form State
  const [sessionForm, setSessionForm] = useState({ date: '', title: '', summary: '' });
  const [questForm, setQuestForm] = useState<{ title: string; status: 'Active' | 'Completed' | 'Failed'; description: string }>({ title: '', status: 'Active', description: '' });
  const [factionForm, setFactionForm] = useState<{ name: string; reputation: 'Neutral' | 'Hostile' | 'Unfriendly' | 'Friendly' | 'Allied'; description: string }>({ name: '', reputation: 'Neutral', description: '' });
  const [npcForm, setNpcForm] = useState({ name: '', role: '', notes: '' });
  const [rumorForm, setRumorForm] = useState({ type: 'Rumor' as const, source: '', text: '' });

  const handleStartSession = () => {
    setShowSessionRitual(true);
  };

  const handleCompleteRitual = () => {
    setShowSessionRitual(false);
    const count = (campaign.sessions || []).length + 1;
    const dateStr = `Session ${count} — ${new Date().toISOString().slice(0, 10)}`;
    setSessionForm({ date: dateStr, title: '', summary: '' });
    setSelectedEditingItem(null);
    setModalType('sessions');
  };

  const handleSaveSession = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sessionForm.title.trim()) {
      showToast('Please provide a session title');
      return;
    }

    const newSession: SessionLog = {
      id: editingItem ? editingItem.id : Math.random().toString(36).substring(2, 9),
      date: sessionForm.date || new Date().toISOString().slice(0, 10),
      title: sessionForm.title,
      summary: sessionForm.summary,
    };

    const existing = campaign.sessions || [];
    const updated = editingItem
      ? existing.map(s => (s.id === editingItem.id ? newSession : s))
      : [newSession, ...existing];

    await saveCampaign({ sessions: updated });
    setModalType(null);
    setRecapSession(newSession);
    showToast('Session recorded in campaign log!');
  };

  const handleSaveQuest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!questForm.title.trim()) return;

    const newQuest: Quest = {
      id: editingItem ? editingItem.id : Math.random().toString(36).substring(2, 9),
      title: questForm.title,
      status: questForm.status,
      description: questForm.description,
    };

    const existing = campaign.quests || [];
    const updated = editingItem
      ? existing.map(q => (q.id === editingItem.id ? newQuest : q))
      : [newQuest, ...existing];

    await saveCampaign({ quests: updated });
    setModalType(null);
    showToast('Quest updated!');
  };

  const handleSaveFaction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!factionForm.name.trim()) return;

    const newFaction: Faction = {
      id: editingItem ? editingItem.id : Math.random().toString(36).substring(2, 9),
      name: factionForm.name,
      reputation: factionForm.reputation,
      standingScore: editingItem?.standingScore ?? 0,
      description: factionForm.description,
    };

    const existing = campaign.factions || [];
    const updated = editingItem
      ? existing.map(f => (f.id === editingItem.id ? newFaction : f))
      : [newFaction, ...existing];

    await saveCampaign({ factions: updated });
    setModalType(null);
    showToast('Faction standing saved!');
  };

  const handleSaveNpc = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!npcForm.name.trim()) return;

    const newNpc: NPC = {
      id: editingItem ? editingItem.id : Math.random().toString(36).substring(2, 9),
      name: npcForm.name,
      role: npcForm.role,
      notes: npcForm.notes,
    };

    const existing = campaign.npcs || [];
    const updated = editingItem
      ? existing.map(n => (n.id === editingItem.id ? newNpc : n))
      : [newNpc, ...existing];

    await saveCampaign({ npcs: updated });
    setModalType(null);
    showToast('NPC record saved!');
  };

  const handleSaveRumor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rumorForm.text.trim()) return;

    const newRumor: Rumor = {
      id: Math.random().toString(36).substring(2, 9),
      type: rumorForm.type,
      source: rumorForm.source || 'Rumor Board',
      text: rumorForm.text,
      posted: new Date().toISOString().slice(0, 10),
    };

    await saveCampaign({ rumors: [newRumor, ...(campaign.rumors || [])] });
    setModalType(null);
    showToast('Rumor posted to board!');
  };

  return (
    <div className="space-y-4 animate-fade-in" id="section-campaign">
      <div className="flex items-center gap-3 mb-2">
        <img
          src="/assets/aistudio/1793392839921_ab44e8b8.jpg"
          alt="Campaign"
          className="w-10 h-10 rounded-full object-cover border-2 border-[var(--gold)] shadow-md shrink-0"
        />
        <div>
          <h2 className="font-display font-bold text-xl text-[var(--gold-bright)]">
            Runeterra Campaign Codex
          </h2>
          <p className="text-[11px] text-[var(--parchment-dim)]">Chronicles, quests, League of Legends factions, Rumor Board &amp; party treasury</p>
        </div>
      </div>

      {/* Subnav */}
      <div className="flex gap-1.5 overflow-x-auto pb-2 border-b border-[var(--line)]">
        {CAMPAIGN_TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeCampaignTab === tab.id;
          return (
            <button
              key={tab.id}
              id={`campaign-tab-${tab.id}`}
              onClick={() => setActiveCampaignTab(tab.id)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-display whitespace-nowrap transition-colors focus:outline-none focus:ring-2 focus:ring-[var(--gold)] ${
                isActive
                  ? 'bg-[var(--gold)] text-[var(--ink)] font-bold'
                  : 'bg-[var(--bg-elev)] text-[var(--parchment-dim)] hover:text-[var(--parchment)]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TABS CONTENT */}

      {/* SESSIONS LOG */}
      {activeCampaignTab === 'sessions' && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="font-display text-base text-[var(--gold-bright)]">Recorded Chronicles</h3>
            <div className="flex gap-2">
              <button onClick={handleStartSession} className="btn text-xs py-1.5 px-3">
                Begin Session Ritual
              </button>
              <button
                id="add-session-btn"
                onClick={() => {
                  setSelectedEditingItem(null);
                  setSessionForm({ date: new Date().toISOString().slice(0, 10), title: '', summary: '' });
                  setModalType('sessions');
                }}
                className="btn solid text-xs py-1.5 px-3 flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" /> Log Session
              </button>
            </div>
          </div>

          {(campaign.sessions || []).length === 0 ? (
            <p className="text-xs font-mono text-[var(--parchment-dim)] italic py-8 text-center border border-dashed border-[var(--line)] rounded">
              No campaign sessions logged yet. Tap &apos;Begin Session Ritual&apos; to open the tale.
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {(campaign.sessions || []).map((s) => (
                <div
                  key={s.id}
                  onClick={() => {
                    setSelectedEditingItem(s);
                    setSessionForm({ date: s.date, title: s.title, summary: s.summary });
                    setModalType('sessions');
                  }}
                  className="bg-[var(--bg-elev-2)] border border-[var(--line)] hover:border-[var(--gold)] p-4 rounded cursor-pointer space-y-2"
                >
                  <div className="flex justify-between items-start">
                    <h4 className="font-display font-bold text-base text-[var(--parchment)]">{s.title}</h4>
                    <span className="font-mono text-[10px] text-[var(--parchment-dim)]">{s.date}</span>
                  </div>
                  <p className="text-xs text-[var(--parchment-dim)] line-clamp-3 leading-relaxed">
                    {s.summary}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* QUESTS */}
      {activeCampaignTab === 'quests' && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="font-display text-base text-[var(--gold-bright)]">Quest Tracker</h3>
            <button
              id="add-quest-btn"
              onClick={() => {
                setSelectedEditingItem(null);
                setQuestForm({ title: '', status: 'Active', description: '' });
                setModalType('quests');
              }}
              className="btn solid text-xs py-1.5 px-3 flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" /> Track Quest
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {(campaign.quests || []).map((q) => (
              <div
                key={q.id}
                onClick={() => {
                  setSelectedEditingItem(q);
                  setQuestForm({ title: q.title, status: q.status, description: q.description });
                  setModalType('quests');
                }}
                className="bg-[var(--bg-elev-2)] border border-[var(--line)] hover:border-[var(--gold)] p-4 rounded cursor-pointer space-y-2"
              >
                <div className="flex justify-between items-start">
                  <h4 className="font-display font-bold text-sm text-[var(--parchment)]">{q.title}</h4>
                  <span
                    className={`tag text-[9px] ${
                      q.status === 'Completed'
                        ? 'bg-[var(--emerald)] text-white'
                        : q.status === 'Failed'
                        ? 'tag ember'
                        : 'tag gold'
                    }`}
                  >
                    {q.status}
                  </span>
                </div>
                <p className="text-xs text-[var(--parchment-dim)] line-clamp-2">{q.description}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* FACTIONS */}
      {activeCampaignTab === 'factions' && (
        <FactionsTrackerView />
      )}

      {/* NPCS */}
      {activeCampaignTab === 'npcs' && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="font-display text-base text-[var(--gold-bright)]">Notable Characters (NPCs)</h3>
            <button
              id="add-npc-btn"
              onClick={() => {
                setSelectedEditingItem(null);
                setNpcForm({ name: '', role: '', notes: '' });
                setModalType('npcs');
              }}
              className="btn solid text-xs py-1.5 px-3 flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" /> Add NPC
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {(campaign.npcs || []).map((n) => (
              <div
                key={n.id}
                onClick={() => {
                  setSelectedEditingItem(n);
                  setNpcForm({ name: n.name, role: n.role, notes: n.notes });
                  setModalType('npcs');
                }}
                className="bg-[var(--bg-elev-2)] border border-[var(--line)] hover:border-[var(--gold)] p-4 rounded cursor-pointer space-y-1.5"
              >
                <h4 className="font-display font-bold text-sm text-[var(--parchment)]">{n.name}</h4>
                <div className="font-mono text-[10px] text-[var(--gold-bright)] uppercase">{n.role}</div>
                <p className="text-xs text-[var(--parchment-dim)] line-clamp-2">{n.notes}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* RUMORS */}
      {activeCampaignTab === 'rumors' && (() => {
        const allRumors = (campaign.rumors && campaign.rumors.length > 0) ? campaign.rumors : INITIAL_RUMORS;
        const visibleRumors = rumorTypeFilter === 'All'
          ? allRumors
          : allRumors.filter((r) => r.type === rumorTypeFilter);

        const handleDeleteRumor = async (id: string) => {
          const remaining = allRumors.filter((r) => r.id !== id);
          await saveCampaign({ rumors: remaining });
          showToast('Removed posting from the Runeterra Rumor Board.');
        };

        const handleSyncRuneterraRumors = async () => {
          await saveCampaign({ rumors: INITIAL_RUMORS });
          showToast('Loaded official Runeterra Rumor Board dispatches!');
        };

        const getRumorAccent = (type: Rumor['type']) => {
          switch (type) {
            case 'Wanted': return 'border-red-500 text-red-300';
            case 'Warning': return 'border-amber-500 text-amber-300';
            case 'Opportunity': return 'border-emerald-500 text-emerald-300';
            case 'Gossip': return 'border-purple-400 text-purple-300';
            default: return 'border-[#0ac8b9] text-[#0ac8b9]';
          }
        };

        return (
          <div className="space-y-4">
            <div className="flex flex-wrap justify-between items-center gap-2">
              <div>
                <h3 className="font-display text-base text-[var(--gold-bright)]">Runeterra Rumor &amp; Bounty Board</h3>
                <p className="text-xs text-[var(--parchment-dim)]">
                  Whispers from Piltover salons, Zaun Sump alleys, Bilgewater docks, and Noxian war-camps.
                </p>
              </div>
              <div className="flex items-center gap-2">
                {dmUnlocked && (
                  <button
                    type="button"
                    onClick={handleSyncRuneterraRumors}
                    className="btn small text-xs py-1.5 px-3 border-cyan-500/40 text-cyan-300 hover:bg-cyan-950/40"
                    title="Restore canonical League of Legends / Runeterra rumor dispatches"
                  >
                    Sync Runeterra Rumors
                  </button>
                )}
                <button
                  id="add-rumor-btn"
                  onClick={() => {
                    setRumorForm({ type: 'Rumor', source: '', text: '' });
                    setModalType('rumors');
                  }}
                  className="btn solid text-xs py-1.5 px-3 flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" /> Post Rumor
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-mono">
              {['All', 'Wanted', 'Warning', 'Rumor', 'Opportunity', 'Gossip'].map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setRumorTypeFilter(t)}
                  className={`px-2.5 py-1 rounded border transition-colors cursor-pointer ${
                    rumorTypeFilter === t
                      ? 'bg-[var(--gold)]/20 border-[var(--gold)] text-[var(--gold-bright)] font-bold'
                      : 'bg-[var(--bg)] border-[var(--line)] text-[var(--parchment-dim)] hover:text-white'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>

            <div className="space-y-2.5">
              {visibleRumors.map((r) => {
                const accent = getRumorAccent(r.type);
                return (
                  <div
                    key={r.id}
                    className={`bg-[var(--bg-elev-2)] border-l-4 ${accent.split(' ')[0]} p-3.5 rounded space-y-1 text-xs`}
                  >
                    <div className="flex justify-between items-center gap-2 text-[10px] font-mono text-[var(--parchment-dim)]">
                      <span className={`uppercase font-bold ${accent.split(' ')[1]}`}>
                        {r.type} &middot; {r.source}
                      </span>
                      <div className="flex items-center gap-2 shrink-0">
                        <span>{r.posted}</span>
                        {dmUnlocked && (
                          <button
                            type="button"
                            onClick={() => handleDeleteRumor(r.id)}
                            className="text-[var(--parchment-dim)] hover:text-rose-400 p-0.5 cursor-pointer"
                            title="Delete rumor"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    </div>
                    <p className="text-[var(--parchment)] text-sm leading-relaxed">{r.text}</p>
                  </div>
                );
              })}
              {visibleRumors.length === 0 && (
                <p className="text-xs font-mono text-[var(--parchment-dim)] italic py-6 text-center border border-dashed border-[var(--line)] rounded">
                  No dispatches under this filter.
                </p>
              )}
            </div>
          </div>
        );
      })()}

      {/* PARTY TREASURY & COIN SPLITTER */}
      {activeCampaignTab === 'treasury' && (
        <TreasurySplitterView />
      )}

      {/* PARTY STASH & BAG OF HOLDING */}
      {activeCampaignTab === 'stash' && (
        <PartyStashView />
      )}

      {/* WORLD CLOCK & WEATHER */}
      {activeCampaignTab === 'worldclock' && (
        <div className="space-y-4">
          <h3 className="font-display text-base text-[var(--gold-bright)]">World Calendar & Climate</h3>

          <div className="bg-[var(--bg-elev-2)] border-2 border-[var(--gold)] p-6 rounded-lg text-center space-y-2">
            <div className="font-display text-2xl sm:text-3xl text-[var(--gold-bright)]">
              {MONTH_NAMES[(campaign.worldClock?.month || 1) - 1]} {campaign.worldClock?.day || 1}, Year {campaign.worldClock?.year || 1}
            </div>
            <div className="font-mono text-sm text-[var(--parchment-dim)]">
              {campaign.worldClock?.timeOfDay || 'Morning'} &middot; Weather: {campaign.worldClock?.weather || 'Clear'}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-mono uppercase text-[var(--parchment-dim)] mb-1">Day (1-30)</label>
              <input
                type="number"
                min="1"
                max="30"
                value={campaign.worldClock?.day || 1}
                onChange={(e) => {
                  const day = Number(e.target.value) || 1;
                  saveCampaign({ worldClock: { ...campaign.worldClock, day } });
                }}
                className="w-full bg-[var(--bg)] border border-[var(--line)] text-sm p-2 rounded text-[var(--parchment)] text-center"
              />
            </div>

            <div>
              <label className="block text-xs font-mono uppercase text-[var(--parchment-dim)] mb-1">Month</label>
              <select
                value={campaign.worldClock?.month || 1}
                onChange={(e) => {
                  const month = Number(e.target.value) || 1;
                  saveCampaign({ worldClock: { ...campaign.worldClock, month } });
                }}
                className="w-full bg-[var(--bg)] border border-[var(--line)] text-sm p-2 rounded text-[var(--parchment)]"
              >
                {MONTH_NAMES.map((m, idx) => (
                  <option key={idx} value={idx + 1}>{m}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-mono uppercase text-[var(--parchment-dim)] mb-1">Year</label>
              <input
                type="number"
                min="1"
                value={campaign.worldClock?.year || 1}
                onChange={(e) => {
                  const year = Number(e.target.value) || 1;
                  saveCampaign({ worldClock: { ...campaign.worldClock, year } });
                }}
                className="w-full bg-[var(--bg)] border border-[var(--line)] text-sm p-2 rounded text-[var(--parchment)] text-center"
              />
            </div>
          </div>

          <div className="flex gap-2">
            <button
              onClick={() => {
                const wc = campaign.worldClock || { day: 1, month: 1, year: 1, weather: 'Clear', timeOfDay: 'Morning' };
                let nextDay = wc.day + 1;
                let nextMonth = wc.month;
                let nextYear = wc.year;
                if (nextDay > 30) {
                  nextDay = 1;
                  nextMonth += 1;
                }
                if (nextMonth > 12) {
                  nextMonth = 1;
                  nextYear += 1;
                }
                saveCampaign({ worldClock: { ...wc, day: nextDay, month: nextMonth, year: nextYear } });
                showToast('Advanced 1 Day on World Calendar');
              }}
              className="btn small text-xs py-2 flex-1"
            >
              + Advance 1 Day
            </button>

            <button
              onClick={() => {
                const times = ['Dawn', 'Morning', 'Midday', 'Afternoon', 'Dusk', 'Evening', 'Midnight', 'Deep Night'];
                const cur = campaign.worldClock?.timeOfDay || 'Morning';
                const nextIdx = (times.indexOf(cur) + 1) % times.length;
                saveCampaign({ worldClock: { ...campaign.worldClock, timeOfDay: times[nextIdx] } });
                showToast(`Time set to ${times[nextIdx]}`);
              }}
              className="btn small text-xs py-2 flex-1"
            >
              + Shift Time of Day
            </button>
          </div>
        </div>
      )}

      {/* PARTY NOTES */}
      {activeCampaignTab === 'notes' && (
        <div className="space-y-3">
          <h3 className="font-display text-base text-[var(--gold-bright)]">Shared Campaign Journal & Notes</h3>
          <textarea
            value={campaign.notes || ''}
            onChange={(e) => saveCampaign({ notes: e.target.value })}
            rows={12}
            placeholder="Record campaign clues, secrets, dungeon locations, and party objectives..."
            className="w-full bg-[var(--bg)] border border-[var(--line)] text-[var(--parchment)] p-4 rounded text-sm focus:border-[var(--gold)] focus:outline-none leading-relaxed"
          />
        </div>
      )}

      {/* RITUAL OVERLAY */}
      {showSessionRitual && (
        <div className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4">
          <div className="bg-[var(--bg-elev-2)] border-2 border-[var(--gold)] p-8 rounded max-w-md text-center space-y-4 shadow-2xl">
            <Sparkles className="w-10 h-10 text-[var(--gold-bright)] mx-auto animate-pulse" />
            <h3 className="font-display text-2xl text-[var(--gold-bright)]">The Party Gathers</h3>
            <p className="text-sm text-[var(--parchment)] leading-relaxed italic">
              Beneath star-forged skies and crackling Hextech spires, the champions of Runeterra gather once more.
            </p>
            <button onClick={handleCompleteRitual} className="btn solid text-xs px-6 py-2.5">
              Open Session Log
            </button>
          </div>
        </div>
      )}

      {/* SESSION RECAP CARD */}
      {recapSession && (
        <div className="fixed top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 z-50 bg-[var(--bg-elev-2)] border-2 border-[var(--gold)] p-6 rounded max-w-sm w-full text-center space-y-3 shadow-2xl animate-fade-in">
          <span className="font-mono text-[10px] text-[var(--emerald-bright)] uppercase tracking-widest">Chapter Recorded</span>
          <h3 className="font-display text-lg text-[var(--gold-bright)]">{recapSession.title}</h3>
          <p className="text-xs text-[var(--parchment-dim)]">{recapSession.date}</p>
          <p className="text-xs text-[var(--parchment)] italic line-clamp-4">{recapSession.summary}</p>
          <button onClick={() => setRecapSession(null)} className="btn solid text-xs py-1.5 px-4 mt-2">
            Continue Journey
          </button>
        </div>
      )}

      {/* GENERIC MODALS FOR SESSIONS / QUESTS / FACTIONS / NPCS / RUMORS */}
      {modalType && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="bg-[var(--bg-elev-2)] border-2 border-[var(--gold)] text-[var(--parchment)] p-6 rounded max-w-md w-full shadow-2xl relative">
            <button onClick={() => setModalType(null)} className="absolute top-4 right-4 text-[var(--parchment-dim)] hover:text-white">
              <X className="w-5 h-5" />
            </button>

            {modalType === 'sessions' && (
              <form onSubmit={handleSaveSession} className="space-y-3">
                <h3 className="font-display text-lg text-[var(--gold-bright)]">Session Record</h3>
                <input
                  type="text"
                  value={sessionForm.date}
                  onChange={(e) => setSessionForm({ ...sessionForm, date: e.target.value })}
                  placeholder="Date / Session #"
                  className="w-full bg-[var(--bg)] border border-[var(--line)] p-2 rounded text-xs text-[var(--parchment)]"
                />
                <input
                  type="text"
                  value={sessionForm.title}
                  onChange={(e) => setSessionForm({ ...sessionForm, title: e.target.value })}
                  placeholder="Session Title"
                  className="w-full bg-[var(--bg)] border border-[var(--line)] p-2 rounded text-xs text-[var(--parchment)]"
                  required
                />
                <textarea
                  value={sessionForm.summary}
                  onChange={(e) => setSessionForm({ ...sessionForm, summary: e.target.value })}
                  placeholder="What occurred during this chapter..."
                  rows={4}
                  className="w-full bg-[var(--bg)] border border-[var(--line)] p-2 rounded text-xs text-[var(--parchment)]"
                />
                <div className="flex justify-end gap-2 pt-2">
                  <button type="button" onClick={() => setModalType(null)} className="btn text-xs py-1.5 px-3">Cancel</button>
                  <button type="submit" className="btn solid text-xs py-1.5 px-4">Save Session</button>
                </div>
              </form>
            )}

            {modalType === 'quests' && (
              <form onSubmit={handleSaveQuest} className="space-y-3">
                <h3 className="font-display text-lg text-[var(--gold-bright)]">Quest Tracker</h3>
                <input
                  type="text"
                  value={questForm.title}
                  onChange={(e) => setQuestForm({ ...questForm, title: e.target.value })}
                  placeholder="Quest Title"
                  className="w-full bg-[var(--bg)] border border-[var(--line)] p-2 rounded text-xs text-[var(--parchment)]"
                  required
                />
                <select
                  value={questForm.status}
                  onChange={(e) => setQuestForm({ ...questForm, status: e.target.value as any })}
                  className="w-full bg-[var(--bg)] border border-[var(--line)] p-2 rounded text-xs text-[var(--parchment)]"
                >
                  <option value="Active">Active</option>
                  <option value="Completed">Completed</option>
                  <option value="Failed">Failed</option>
                </select>
                <textarea
                  value={questForm.description}
                  onChange={(e) => setQuestForm({ ...questForm, description: e.target.value })}
                  placeholder="Quest details..."
                  rows={3}
                  className="w-full bg-[var(--bg)] border border-[var(--line)] p-2 rounded text-xs text-[var(--parchment)]"
                />
                <div className="flex justify-end gap-2 pt-2">
                  <button type="button" onClick={() => setModalType(null)} className="btn text-xs py-1.5 px-3">Cancel</button>
                  <button type="submit" className="btn solid text-xs py-1.5 px-4">Save Quest</button>
                </div>
              </form>
            )}

            {modalType === 'factions' && (
              <form onSubmit={handleSaveFaction} className="space-y-3">
                <h3 className="font-display text-lg text-[var(--gold-bright)]">Faction Standing</h3>
                <input
                  type="text"
                  value={factionForm.name}
                  onChange={(e) => setFactionForm({ ...factionForm, name: e.target.value })}
                  placeholder="Faction Name"
                  className="w-full bg-[var(--bg)] border border-[var(--line)] p-2 rounded text-xs text-[var(--parchment)]"
                  required
                />
                <select
                  value={factionForm.reputation}
                  onChange={(e) => setFactionForm({ ...factionForm, reputation: e.target.value as any })}
                  className="w-full bg-[var(--bg)] border border-[var(--line)] p-2 rounded text-xs text-[var(--parchment)]"
                >
                  <option value="Hostile">Hostile</option>
                  <option value="Unfriendly">Unfriendly</option>
                  <option value="Neutral">Neutral</option>
                  <option value="Friendly">Friendly</option>
                  <option value="Allied">Allied</option>
                </select>
                <textarea
                  value={factionForm.description}
                  onChange={(e) => setFactionForm({ ...factionForm, description: e.target.value })}
                  placeholder="Faction details & history..."
                  rows={3}
                  className="w-full bg-[var(--bg)] border border-[var(--line)] p-2 rounded text-xs text-[var(--parchment)]"
                />
                <div className="flex justify-end gap-2 pt-2">
                  <button type="button" onClick={() => setModalType(null)} className="btn text-xs py-1.5 px-3">Cancel</button>
                  <button type="submit" className="btn solid text-xs py-1.5 px-4">Save Faction</button>
                </div>
              </form>
            )}

            {modalType === 'npcs' && (
              <form onSubmit={handleSaveNpc} className="space-y-3">
                <h3 className="font-display text-lg text-[var(--gold-bright)]">NPC Entry</h3>
                <input
                  type="text"
                  value={npcForm.name}
                  onChange={(e) => setNpcForm({ ...npcForm, name: e.target.value })}
                  placeholder="NPC Name"
                  className="w-full bg-[var(--bg)] border border-[var(--line)] p-2 rounded text-xs text-[var(--parchment)]"
                  required
                />
                <input
                  type="text"
                  value={npcForm.role}
                  onChange={(e) => setNpcForm({ ...npcForm, role: e.target.value })}
                  placeholder="Role / Location"
                  className="w-full bg-[var(--bg)] border border-[var(--line)] p-2 rounded text-xs text-[var(--parchment)]"
                />
                <textarea
                  value={npcForm.notes}
                  onChange={(e) => setNpcForm({ ...npcForm, notes: e.target.value })}
                  placeholder="NPC notes..."
                  rows={3}
                  className="w-full bg-[var(--bg)] border border-[var(--line)] p-2 rounded text-xs text-[var(--parchment)]"
                />
                <div className="flex justify-end gap-2 pt-2">
                  <button type="button" onClick={() => setModalType(null)} className="btn text-xs py-1.5 px-3">Cancel</button>
                  <button type="submit" className="btn solid text-xs py-1.5 px-4">Save NPC</button>
                </div>
              </form>
            )}

            {modalType === 'rumors' && (
              <form onSubmit={handleSaveRumor} className="space-y-3">
                <h3 className="font-display text-lg text-[var(--gold-bright)]">Post Rumor</h3>
                <select
                  value={rumorForm.type}
                  onChange={(e) => setRumorForm({ ...rumorForm, type: e.target.value as any })}
                  className="w-full bg-[var(--bg)] border border-[var(--line)] p-2 rounded text-xs text-[var(--parchment)]"
                >
                  <option value="Rumor">Rumor</option>
                  <option value="Wanted">Wanted Poster</option>
                  <option value="Warning">Warning</option>
                  <option value="Opportunity">Job Opportunity</option>
                  <option value="Gossip">Local Gossip</option>
                </select>
                <input
                  type="text"
                  value={rumorForm.source}
                  onChange={(e) => setRumorForm({ ...rumorForm, source: e.target.value })}
                  placeholder="e.g. Zaun Sump · The Last Drop or Bilgewater Slaughter Docks"
                  className="w-full bg-[var(--bg)] border border-[var(--line)] p-2 rounded text-xs text-[var(--parchment)]"
                />
                <textarea
                  value={rumorForm.text}
                  onChange={(e) => setRumorForm({ ...rumorForm, text: e.target.value })}
                  placeholder="Share Runeterra rumors, bounties, Black Mist sightings, or Chem-Baron plots..."
                  rows={4}
                  className="w-full bg-[var(--bg)] border border-[var(--line)] p-2 rounded text-xs text-[var(--parchment)]"
                  required
                />
                <div className="flex justify-end gap-2 pt-2">
                  <button type="button" onClick={() => setModalType(null)} className="btn text-xs py-1.5 px-3">Cancel</button>
                  <button type="submit" className="btn solid text-xs py-1.5 px-4">Post Rumor</button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
