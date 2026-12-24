import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Character,
  CharacterMilestone,
  MilestoneCategory,
} from '../types';
import {
  BookOpen,
  Sparkles,
  Award,
  Heart,
  Shield,
  Compass,
  AlertTriangle,
  Feather,
  Quote,
  Eye,
  Plus,
  Trash2,
  Edit3,
  Star,
  Search,
  Check,
  X,
  MapPin,
  Users,
  Flame,
  Skull,
  Crown,
  Scroll,
  MessageSquare,
  Wine,
  HelpCircle,
  Clock,
  Bookmark,
} from 'lucide-react';

interface CharacterBiographySectionProps {
  form: Character;
  setForm: React.Dispatch<React.SetStateAction<Character>>;
  onAutoSave?: (updated: Character) => void;
  showToast: (msg: string) => void;
  triggerBurst?: (x: number, y: number, opts?: any) => void;
}

const CATEGORY_META: Record<
  MilestoneCategory,
  { label: string; icon: React.ReactNode; color: string; bg: string; border: string }
> = {
  triumph: {
    label: 'Triumph & Glory',
    icon: <Flame className="w-3.5 h-3.5 text-amber-400" />,
    color: 'text-amber-300',
    bg: 'bg-amber-950/40',
    border: 'border-amber-500/50',
  },
  tragedy: {
    label: 'Tragedy & Loss',
    icon: <Skull className="w-3.5 h-3.5 text-rose-400" />,
    color: 'text-rose-300',
    bg: 'bg-rose-950/40',
    border: 'border-rose-500/50',
  },
  encounter: {
    label: 'Fateful Encounter',
    icon: <Eye className="w-3.5 h-3.5 text-emerald-400" />,
    color: 'text-emerald-300',
    bg: 'bg-emerald-950/40',
    border: 'border-emerald-500/50',
  },
  title: {
    label: 'Title & Accolade',
    icon: <Crown className="w-3.5 h-3.5 text-purple-400" />,
    color: 'text-purple-300',
    bg: 'bg-purple-950/40',
    border: 'border-purple-500/50',
  },
  discovery: {
    label: 'Ancient Discovery',
    icon: <Scroll className="w-3.5 h-3.5 text-cyan-400" />,
    color: 'text-cyan-300',
    bg: 'bg-cyan-950/40',
    border: 'border-cyan-500/50',
  },
  oath: {
    label: 'Sacred Oath & Vow',
    icon: <Shield className="w-3.5 h-3.5 text-yellow-400" />,
    color: 'text-yellow-300',
    bg: 'bg-yellow-950/40',
    border: 'border-yellow-500/50',
  },
  companionship: {
    label: 'Fellowship & Bond',
    icon: <Wine className="w-3.5 h-3.5 text-pink-400" />,
    color: 'text-pink-300',
    bg: 'bg-pink-950/40',
    border: 'border-pink-500/50',
  },
};

const PROMPT_SUGGESTIONS = [
  {
    title: 'Youth & Homeland',
    text: '\n\n### Origins of High Sun\nBorn within the secluded valley of Eldermist, they spent their early winters learning the lore of forgotten stars and the weight of their family\'s ancient sigil...',
  },
  {
    title: 'The Fateful Calamity',
    text: '\n\n### The Night of Ash\nEverything shifted the winter the black dragons descended upon the northern perimeter. Amidst blazing timbers, a solemn oath was carved into their memory: never to falter when innocents cry out...',
  },
  {
    title: 'The Call to Adventure',
    text: '\n\n### Taking the High Road\nWith little more than a worn leather haversack and an heirloom blade passed down through five generations, they set forth toward the border cities in search of truth and restitution...',
  },
  {
    title: 'A Buried Secret',
    text: '\n\n> "Few alive know of the mark burned into my right palm, or the creature that gave it to me."\nThey carry a truth that could topple a barony if ever spoken aloud in royal halls...',
  },
];

const MILESTONE_TEMPLATES: Array<{
  title: string;
  category: MilestoneCategory;
  description: string;
  quote: string;
}> = [
  {
    title: 'Slew the Wyvern of Embercrag',
    category: 'triumph',
    description: 'During a harrowing siege atop the ash-choked cliffs, the party stood united against the flaming beast. Delivered the final strike as the creature crashed down.',
    quote: '"Stand firm, or let the ash swallow our bones!"',
  },
  {
    title: 'The Burning of the Border Keep',
    category: 'tragedy',
    description: 'Caught in a surprise midnight betrayal. We managed to pull three surviving villagers through the sewers, but our bastion was reduced to smoking rubble.',
    quote: '"We lost the stones, but not our spirits."',
  },
  {
    title: 'Audience with the Piltover Council',
    category: 'encounter',
    description: 'Summoned before the Gilded Dais in the City of Progress. Received the Council Writ of Passage after presenting a recovered Hextech Relay.',
    quote: '"Walk under our banner, Champion of Runeterra."',
  },
  {
    title: 'Knighted into the Dauntless Vanguard',
    category: 'title',
    description: 'Sworn before the assembled Demacian lords and received the petricite spur insignia. Now recognized across the Great City and High Silvermere.',
    quote: '"To defend the shieldless and answer the call."',
  },
  {
    title: 'Unearthed the Sunken Vault of Shurima',
    category: 'discovery',
    description: 'Decoded the sandstone runes beneath the buried temple of Nashramae. Recovered an unbroken Sun-Disc relic pulsing with celestial flame.',
    quote: '"Light dormant for three millennia awakens."',
  },
  {
    title: 'Blood Oath of the Iron Vanguard',
    category: 'oath',
    description: 'Pledged mutual survival with the party around the campfire before breaching the Immortal Bastion.',
    quote: '"One blade, one heart, until the dawn breaks."',
  },
];

export const CharacterBiographySection: React.FC<CharacterBiographySectionProps> = ({
  form,
  setForm,
  onAutoSave,
  showToast,
  triggerBurst,
}) => {
  const [activeTab, setActiveTab] = useState<'chronicle' | 'traits' | 'memories' | 'faith'>('chronicle');
  const [previewMode, setPreviewMode] = useState<'edit' | 'preview'>('edit');

  // Milestone filtering & search
  const [milestoneFilter, setMilestoneFilter] = useState<string>('all');
  const [milestoneSearch, setMilestoneSearch] = useState<string>('');
  const [onlyStarred, setOnlyStarred] = useState<boolean>(false);

  // New / Edit milestone modal state
  const [showMilestoneModal, setShowMilestoneModal] = useState<boolean>(false);
  const [editingMilestoneId, setEditingMilestoneId] = useState<string | null>(null);
  const [milestoneForm, setMilestoneForm] = useState<Partial<CharacterMilestone>>({
    title: '',
    category: 'triumph',
    dateOrEra: '',
    location: '',
    companions: '',
    description: '',
    mementoOrQuote: '',
    isMajorMemory: false,
  });

  // Calculate backstory stats
  const backstoryText = form.backstory || '';
  const wordCount = backstoryText.trim() ? backstoryText.trim().split(/\s+/).length : 0;
  const readTimeMin = Math.max(1, Math.ceil(wordCount / 180));
  const memoriesList = form.milestones || [];
  const starredMemoriesCount = memoriesList.filter(m => m.isMajorMemory).length;

  // Insert formatting into backstory textarea
  const insertFormatting = (prefix: string, suffix: string = '') => {
    const textarea = document.getElementById('char-backstory-input') as HTMLTextAreaElement | null;
    if (!textarea) return;

    const start = textarea.selectionStart || 0;
    const end = textarea.selectionEnd || 0;
    const selected = backstoryText.substring(start, end);
    const replacement = prefix + (selected || 'text') + suffix;

    const nextText =
      backstoryText.substring(0, start) + replacement + backstoryText.substring(end);

    setForm(p => ({ ...p, backstory: nextText }));

    // Reposition cursor
    setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(start + prefix.length, start + prefix.length + (selected ? selected.length : 4));
    }, 10);
  };

  // Insert creative prompt
  const insertPrompt = (promptText: string) => {
    setForm(p => ({
      ...p,
      backstory: (p.backstory || '') + promptText,
    }));
    showToast('Chronicle prompt added to narrative');
  };

  // Render markdown-like preview safely
  const renderFormattedPreview = (raw: string) => {
    if (!raw.trim()) {
      return (
        <div className="text-center py-12 text-[var(--parchment-dim)] italic font-serif">
          The parchment remains untouched. Begin penning your adventurer’s chronicle in the editor.
        </div>
      );
    }

    const lines = raw.split('\n');
    return (
      <div className="space-y-3 font-serif leading-relaxed text-[var(--parchment)] text-sm">
        {lines.map((line, idx) => {
          const trimmed = line.trim();

          if (!trimmed) {
            return <div key={idx} className="h-2" />;
          }

          if (trimmed.startsWith('### ')) {
            return (
              <h4
                key={idx}
                className="font-display text-base font-bold text-[var(--gold-bright)] pt-2 border-b border-[var(--line-gold)]/40 pb-1"
              >
                {trimmed.replace('### ', '')}
              </h4>
            );
          }

          if (trimmed.startsWith('## ')) {
            return (
              <h3
                key={idx}
                className="font-display text-lg font-bold text-[var(--gold)] pt-3 pb-1 border-b border-[var(--gold)]/50 tracking-wide"
              >
                {trimmed.replace('## ', '')}
              </h3>
            );
          }

          if (trimmed.startsWith('> ')) {
            return (
              <blockquote
                key={idx}
                className="border-l-3 border-[var(--gold)] pl-3.5 italic text-[var(--parchment)]/90 bg-[var(--bg)]/50 py-1.5 rounded-r my-2"
              >
                &ldquo;{trimmed.replace('> ', '')}&rdquo;
              </blockquote>
            );
          }

          if (trimmed.startsWith('- ') || trimmed.startsWith('• ')) {
            return (
              <li key={idx} className="list-disc ml-5 text-[var(--parchment)]/90 pl-1">
                {trimmed.replace(/^[-•]\s*/, '')}
              </li>
            );
          }

          if (/^\d+\.\s/.test(trimmed)) {
            return (
              <li key={idx} className="list-decimal ml-5 text-[var(--parchment)]/90 pl-1">
                {trimmed.replace(/^\d+\.\s*/, '')}
              </li>
            );
          }

          if (trimmed === '---') {
            return (
              <div key={idx} className="flex items-center justify-center my-4 gap-2 text-[var(--gold)]/60">
                <span className="h-px bg-gradient-to-r from-transparent via-[var(--gold)]/40 to-transparent flex-1" />
                <Sparkles className="w-3.5 h-3.5" />
                <span className="h-px bg-gradient-to-r from-transparent via-[var(--gold)]/40 to-transparent flex-1" />
              </div>
            );
          }

          // Parse bold, italics, highlights in inline text
          let formattedLine = trimmed;
          // Simple highlight ==text==
          formattedLine = formattedLine.replace(/==([^=]+)==/g, '<mark class="bg-amber-500/20 text-amber-200 px-1 rounded border border-amber-500/40">$1</mark>');
          // Bold **text**
          formattedLine = formattedLine.replace(/\*\*([^*]+)\*\*/g, '<strong class="text-[var(--gold-bright)] font-semibold">$1</strong>');
          // Italic *text*
          formattedLine = formattedLine.replace(/\*([^*]+)\*/g, '<em class="italic text-[var(--parchment-bright)]">$1</em>');

          return (
            <p
              key={idx}
              className="text-[13px] leading-relaxed"
              dangerouslySetInnerHTML={{ __html: formattedLine }}
            />
          );
        })}
      </div>
    );
  };

  // Milestone actions
  const openNewMilestone = () => {
    setEditingMilestoneId(null);
    setMilestoneForm({
      title: '',
      category: 'triumph',
      dateOrEra: `Campaign Year 422 · Session ${form.level || 1}`,
      location: '',
      companions: '',
      description: '',
      mementoOrQuote: '',
      isMajorMemory: false,
    });
    setShowMilestoneModal(true);
  };

  const openEditMilestone = (milestone: CharacterMilestone) => {
    setEditingMilestoneId(milestone.id);
    setMilestoneForm({ ...milestone });
    setShowMilestoneModal(true);
  };

  const handleSaveMilestone = () => {
    if (!milestoneForm.title?.trim()) {
      showToast('Please provide a title for this memory');
      return;
    }

    const currentList = form.milestones || [];
    let updatedList: CharacterMilestone[];

    if (editingMilestoneId) {
      updatedList = currentList.map(m =>
        m.id === editingMilestoneId
          ? {
              ...m,
              ...(milestoneForm as CharacterMilestone),
              id: editingMilestoneId,
            }
          : m
      );
      showToast('Memory updated in chronicle');
    } else {
      const newMilestone: CharacterMilestone = {
        id: 'memory_' + Math.random().toString(36).substring(2, 9),
        title: milestoneForm.title.trim(),
        dateOrEra: milestoneForm.dateOrEra?.trim() || 'Undated Era',
        category: (milestoneForm.category as MilestoneCategory) || 'triumph',
        description: milestoneForm.description?.trim() || '',
        location: milestoneForm.location?.trim() || '',
        companions: milestoneForm.companions?.trim() || '',
        mementoOrQuote: milestoneForm.mementoOrQuote?.trim() || '',
        isMajorMemory: !!milestoneForm.isMajorMemory,
        createdAt: new Date().toISOString(),
      };
      updatedList = [newMilestone, ...currentList];
      showToast('New personal milestone enshrined!');
    }

    const updatedForm = { ...form, milestones: updatedList };
    setForm(updatedForm);
    if (onAutoSave) onAutoSave(updatedForm);
    setShowMilestoneModal(false);
  };

  const handleDeleteMilestone = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const updated = (form.milestones || []).filter(m => m.id !== id);
    const updatedForm = { ...form, milestones: updated };
    setForm(updatedForm);
    if (onAutoSave) onAutoSave(updatedForm);
    showToast('Memory removed from chronicle');
  };

  const handleToggleStar = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const updated = (form.milestones || []).map(m =>
      m.id === id ? { ...m, isMajorMemory: !m.isMajorMemory } : m
    );
    const updatedForm = { ...form, milestones: updated };
    setForm(updatedForm);
    if (onAutoSave) onAutoSave(updatedForm);
    const target = updated.find(m => m.id === id);
    if (target?.isMajorMemory && triggerBurst) {
      triggerBurst(e.clientX, e.clientY, { count: 12, colors: ['#ffd700', '#f59e0b'] });
    }
  };

  // Filtered milestones
  const filteredMilestones = (form.milestones || []).filter(m => {
    if (milestoneFilter !== 'all' && m.category !== milestoneFilter) return false;
    if (onlyStarred && !m.isMajorMemory) return false;
    if (milestoneSearch.trim()) {
      const q = milestoneSearch.toLowerCase();
      const matchTitle = m.title.toLowerCase().includes(q);
      const matchDesc = m.description.toLowerCase().includes(q);
      const matchLoc = (m.location || '').toLowerCase().includes(q);
      const matchComp = (m.companions || '').toLowerCase().includes(q);
      const matchQuote = (m.mementoOrQuote || '').toLowerCase().includes(q);
      if (!matchTitle && !matchDesc && !matchLoc && !matchComp && !matchQuote) return false;
    }
    return true;
  });

  return (
    <div id="sec-bio" className="space-y-4 pt-3 border-t border-[var(--line)]/50 scroll-mt-16">
      {/* Top Section Header */}
      <div className="bg-[var(--bg-elev-2)] border-2 border-[var(--line-gold)] p-3.5 rounded-xl shadow-md flex flex-wrap justify-between items-center gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-lg bg-[var(--bg)] border border-[var(--gold)] flex items-center justify-center text-[var(--gold-bright)] shadow-inner">
            <BookOpen className="w-5 h-5 text-[var(--gold-bright)]" />
          </div>
          <div>
            <h3 className="font-display font-bold text-base text-[var(--gold-bright)] flex items-center gap-2">
              <span>Chronicle, Backstory & Memory Ledger</span>
            </h3>
            <p className="text-[11px] text-[var(--parchment-dim)]">
              Enshrine defining deeds, personality matrix, moral oaths, and treasured keepsakes
            </p>
          </div>
        </div>

        {/* Actions & Sub-Tabs Nav */}
        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => {
              if (onAutoSave) onAutoSave(form);
              showToast('💾 Chronicle, Backstory & Memory Ledger permanently saved!');
              if (triggerBurst) {
                triggerBurst(window.innerWidth / 2, 120, { count: 18, colors: ['#ffd700', '#10b981', '#ffffff'] });
              }
            }}
            className="px-3.5 py-1.5 bg-gradient-to-r from-amber-600 via-amber-500 to-[var(--gold)] hover:brightness-110 text-black font-display font-bold text-xs uppercase tracking-wider rounded-lg shadow-md flex items-center gap-1.5 transition-all hover:scale-105 active:scale-95"
            title="Permanently save all memories, backstory, traits, and milestones to ledger"
          >
            <Check className="w-3.5 h-3.5 text-black stroke-[3]" />
            <span>Save Memories & Bio</span>
          </button>

          {/* Sub-Tabs Nav */}
          <div className="flex items-center gap-1.5 bg-[var(--bg)] p-1 rounded-lg border border-[var(--line)] text-xs flex-wrap">
          <button
            type="button"
            onClick={() => setActiveTab('chronicle')}
            className={`px-3 py-1.5 rounded font-display font-bold text-[11px] uppercase tracking-wider flex items-center gap-1.5 transition-all ${
              activeTab === 'chronicle'
                ? 'bg-[var(--gold)]/20 text-[var(--gold-bright)] border border-[var(--gold)] shadow-sm'
                : 'text-[var(--parchment-dim)] hover:text-white'
            }`}
          >
            <Feather className="w-3.5 h-3.5 text-[var(--gold)]" />
            <span>Narrative Backstory</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('traits')}
            className={`px-3 py-1.5 rounded font-display font-bold text-[11px] uppercase tracking-wider flex items-center gap-1.5 transition-all ${
              activeTab === 'traits'
                ? 'bg-[var(--gold)]/20 text-[var(--gold-bright)] border border-[var(--gold)] shadow-sm'
                : 'text-[var(--parchment-dim)] hover:text-white'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 text-[var(--gold)]" />
            <span>Personality Matrix</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('memories')}
            className={`px-3 py-1.5 rounded font-display font-bold text-[11px] uppercase tracking-wider flex items-center gap-1.5 transition-all ${
              activeTab === 'memories'
                ? 'bg-amber-950/50 text-amber-300 border border-amber-500/70 shadow-sm'
                : 'text-[var(--parchment-dim)] hover:text-amber-300'
            }`}
          >
            <Award className="w-3.5 h-3.5 text-amber-400" />
            <span>Memories & Milestones</span>
            <span className="px-1.5 py-0.2 rounded-full text-[9px] bg-amber-500/20 text-amber-300 font-mono font-bold">
              {memoriesList.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('faith')}
            className={`px-3 py-1.5 rounded font-display font-bold text-[11px] uppercase tracking-wider flex items-center gap-1.5 transition-all ${
              activeTab === 'faith'
                ? 'bg-[var(--gold)]/20 text-[var(--gold-bright)] border border-[var(--gold)] shadow-sm'
                : 'text-[var(--parchment-dim)] hover:text-white'
            }`}
          >
            <Compass className="w-3.5 h-3.5 text-[var(--gold)]" />
            <span>Faith & Creed</span>
          </button>
        </div>
        </div>
      </div>

      {/* ----------------- SUB-TAB 1: CHRONICLE & BACKSTORY ----------------- */}
      {activeTab === 'chronicle' && (
        <div className="space-y-3 animate-fade-in">
          {/* Editor Header & Toolbar */}
          <div className="bg-[var(--bg)] border border-[var(--line)] p-3 rounded-lg space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--line)]/60 pb-2">
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono uppercase text-[var(--parchment-dim)] font-bold">
                  Illuminated Backstory & Lore
                </span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[var(--bg-elev)] text-[var(--gold-bright)] border border-[var(--line)]">
                  {wordCount} words · ~{readTimeMin} min read
                </span>
              </div>

              {/* Edit / Preview Toggle */}
              <div className="flex items-center gap-1 bg-[var(--bg-elev)] p-0.5 rounded border border-[var(--line)] text-xs">
                <button
                  type="button"
                  onClick={() => setPreviewMode('edit')}
                  className={`px-2.5 py-1 rounded text-[11px] font-mono flex items-center gap-1 transition-all ${
                    previewMode === 'edit'
                      ? 'bg-[var(--gold)] text-black font-bold shadow'
                      : 'text-[var(--parchment-dim)] hover:text-white'
                  }`}
                >
                  <Edit3 className="w-3 h-3" />
                  <span>Editor</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewMode('preview')}
                  className={`px-2.5 py-1 rounded text-[11px] font-mono flex items-center gap-1 transition-all ${
                    previewMode === 'preview'
                      ? 'bg-[var(--gold)] text-black font-bold shadow'
                      : 'text-[var(--parchment-dim)] hover:text-white'
                  }`}
                >
                  <Eye className="w-3 h-3" />
                  <span>Parchment Preview</span>
                </button>
              </div>
            </div>

            {/* Quick Formatting Bar (visible in edit mode) */}
            {previewMode === 'edit' && (
              <div className="flex flex-wrap items-center gap-1 pt-1 text-xs">
                <button
                  type="button"
                  onClick={() => insertFormatting('**', '**')}
                  className="px-2 py-1 bg-[var(--bg-elev)] hover:bg-[var(--line)]/50 border border-[var(--line)] rounded text-[var(--parchment)] font-bold text-xs"
                  title="Bold (**text**)"
                >
                  B
                </button>
                <button
                  type="button"
                  onClick={() => insertFormatting('*', '*')}
                  className="px-2 py-1 bg-[var(--bg-elev)] hover:bg-[var(--line)]/50 border border-[var(--line)] rounded text-[var(--parchment)] italic text-xs"
                  title="Italic (*text*)"
                >
                  I
                </button>
                <button
                  type="button"
                  onClick={() => insertFormatting('## ', '')}
                  className="px-2 py-1 bg-[var(--bg-elev)] hover:bg-[var(--line)]/50 border border-[var(--line)] rounded text-[var(--gold-bright)] text-xs font-mono font-bold"
                  title="Heading 2 (## Title)"
                >
                  H2
                </button>
                <button
                  type="button"
                  onClick={() => insertFormatting('### ', '')}
                  className="px-2 py-1 bg-[var(--bg-elev)] hover:bg-[var(--line)]/50 border border-[var(--line)] rounded text-[var(--gold)] text-xs font-mono"
                  title="Heading 3 (### Subtitle)"
                >
                  H3
                </button>
                <button
                  type="button"
                  onClick={() => insertFormatting('> ', '')}
                  className="px-2 py-1 bg-[var(--bg-elev)] hover:bg-[var(--line)]/50 border border-[var(--line)] rounded text-[var(--parchment)] text-xs flex items-center gap-1"
                  title="Quote Excerpt (> quote)"
                >
                  <Quote className="w-3 h-3 text-[var(--gold)]" />
                  <span>Quote</span>
                </button>
                <button
                  type="button"
                  onClick={() => insertFormatting('- ', '')}
                  className="px-2 py-1 bg-[var(--bg-elev)] hover:bg-[var(--line)]/50 border border-[var(--line)] rounded text-[var(--parchment)] text-xs font-mono"
                  title="Bullet List (- item)"
                >
                  • List
                </button>
                <button
                  type="button"
                  onClick={() => insertFormatting('==', '==')}
                  className="px-2 py-1 bg-[var(--bg-elev)] hover:bg-[var(--line)]/50 border border-[var(--line)] rounded text-amber-300 text-xs font-mono"
                  title="Golden Highlight (==marked==)"
                >
                  ==Mark==
                </button>
                <button
                  type="button"
                  onClick={() => insertFormatting('\n---\n')}
                  className="px-2 py-1 bg-[var(--bg-elev)] hover:bg-[var(--line)]/50 border border-[var(--line)] rounded text-[var(--gold)] text-xs font-mono"
                  title="Parchment Divider (---)"
                >
                  Divider
                </button>

                <div className="ml-auto flex items-center gap-1.5">
                  <span className="text-[10px] text-[var(--parchment-dim)] hidden sm:inline">Lore Prompts:</span>
                  {PROMPT_SUGGESTIONS.map((s, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => insertPrompt(s.text)}
                      className="text-[10px] px-2 py-0.5 rounded bg-[var(--gold)]/10 hover:bg-[var(--gold)]/20 text-[var(--gold-bright)] border border-[var(--gold)]/40 transition-colors"
                      title={`Append "${s.title}" prompt to narrative`}
                    >
                      + {s.title}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Backstory Input or Preview */}
            {previewMode === 'edit' ? (
              <div className="relative mt-2">
                <textarea
                  id="char-backstory-input"
                  value={form.backstory || ''}
                  onChange={(e) => setForm({ ...form, backstory: e.target.value })}
                  onBlur={() => onAutoSave?.(form)}
                  rows={10}
                  placeholder="Where did your champion hail from? Pen their lineage, the mentor who trained them, their early trials, the oath they swore, and the fateful calamity that drove them across Runeterra..."
                  className="w-full bg-[var(--bg-elev)] border border-[var(--line)] text-[var(--parchment)] p-3 rounded-lg text-sm leading-relaxed font-serif focus:border-[var(--gold)] focus:outline-none resize-y min-h-[220px]"
                />
              </div>
            ) : (
              <div className="bg-[var(--bg-elev)] border border-[var(--line-gold)]/60 rounded-lg p-5 min-h-[220px] shadow-inner bg-gradient-to-b from-[var(--bg-elev)] to-[var(--bg)]">
                {renderFormattedPreview(form.backstory || '')}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ----------------- SUB-TAB 2: PERSONALITY MATRIX ----------------- */}
      {activeTab === 'traits' && (
        <div className="space-y-4 animate-fade-in">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {/* Ideals Card */}
            <div className="bg-[var(--bg)] border border-[var(--line)] hover:border-[var(--gold)]/60 p-3.5 rounded-lg space-y-2 transition-all">
              <div className="flex items-center justify-between">
                <label className="text-xs font-mono uppercase text-[var(--gold-bright)] font-bold flex items-center gap-1.5">
                  <Compass className="w-3.5 h-3.5 text-[var(--gold)]" />
                  <span>Ideals & Moral Compass</span>
                </label>
                <span className="text-[10px] text-[var(--parchment-dim)] font-mono">What drives you</span>
              </div>
              <textarea
                value={form.ideals || ''}
                onChange={(e) => setForm({ ...form, ideals: e.target.value })}
                onBlur={() => onAutoSave?.(form)}
                rows={2}
                placeholder="e.g. Justice: The weak must be sheltered regardless of royal decree. Independence: No lord dictates my path."
                className="w-full bg-[var(--bg-elev)] border border-[var(--line)] text-[var(--parchment)] p-2 rounded text-xs focus:border-[var(--gold)] focus:outline-none"
              />
              <div className="flex flex-wrap gap-1 pt-0.5">
                {['Greater Good', 'Unshakable Honor', 'Freedom & Autonomy', 'Arcane Knowledge', 'Loyalty to Kin'].map(tag => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => {
                      const updated = { ...form, ideals: (form.ideals ? form.ideals + '; ' : '') + tag };
                      setForm(updated);
                      if (onAutoSave) onAutoSave(updated);
                    }}
                    className="text-[9px] px-1.5 py-0.5 rounded bg-[var(--bg-elev)] hover:bg-[var(--gold)]/20 text-[var(--parchment-dim)] hover:text-[var(--gold-bright)] border border-[var(--line)]"
                  >
                    + {tag}
                  </button>
                ))}
              </div>
            </div>

            {/* Bonds Card */}
            <div className="bg-[var(--bg)] border border-[var(--line)] hover:border-[var(--gold)]/60 p-3.5 rounded-lg space-y-2 transition-all">
              <div className="flex items-center justify-between">
                <label className="text-xs font-mono uppercase text-emerald-400 font-bold flex items-center gap-1.5">
                  <Heart className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Bonds & Loyalties</span>
                </label>
                <span className="text-[10px] text-[var(--parchment-dim)] font-mono">Who anchors you</span>
              </div>
              <textarea
                value={form.bonds || ''}
                onChange={(e) => setForm({ ...form, bonds: e.target.value })}
                onBlur={() => onAutoSave?.(form)}
                rows={2}
                placeholder="e.g. My sister was taken by the cult of Ash; every step I take brings me closer to her rescue. Sworn to protect the party."
                className="w-full bg-[var(--bg-elev)] border border-[var(--line)] text-[var(--parchment)] p-2 rounded text-xs focus:border-[var(--gold)] focus:outline-none"
              />
              <div className="flex flex-wrap gap-1 pt-0.5">
                {['Childhood Companion', 'Ancestral Homeland', 'Sworn Knightly Oath', 'Debt of Blood', 'Ancient Guild'].map(tag => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => {
                      const updated = { ...form, bonds: (form.bonds ? form.bonds + '; ' : '') + tag };
                      setForm(updated);
                      if (onAutoSave) onAutoSave(updated);
                    }}
                    className="text-[9px] px-1.5 py-0.5 rounded bg-[var(--bg-elev)] hover:bg-emerald-950/40 text-[var(--parchment-dim)] hover:text-emerald-300 border border-[var(--line)]"
                  >
                    + {tag}
                  </button>
                ))}
              </div>
            </div>

            {/* Flaws & Weaknesses Card */}
            <div className="bg-[var(--bg)] border border-[var(--line)] hover:border-rose-500/60 p-3.5 rounded-lg space-y-2 transition-all">
              <div className="flex items-center justify-between">
                <label className="text-xs font-mono uppercase text-rose-400 font-bold flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5 text-rose-400" />
                  <span>Flaws & Vices</span>
                </label>
                <span className="text-[10px] text-[var(--parchment-dim)] font-mono">Your vulnerability</span>
              </div>
              <textarea
                value={form.flaws || ''}
                onChange={(e) => setForm({ ...form, flaws: e.target.value })}
                onBlur={() => onAutoSave?.(form)}
                rows={2}
                placeholder="e.g. Terrible temper when questioned. Cannot resist gambling on rare artifacts. Distrusts spellcasters implicitly."
                className="w-full bg-[var(--bg-elev)] border border-[var(--line)] text-[var(--parchment)] p-2 rounded text-xs focus:border-rose-400 focus:outline-none"
              />
              <div className="flex flex-wrap gap-1 pt-0.5">
                {['Reckless Pride', 'Greed for Relics', 'Quick to Wrath', 'Haunted by Regret', 'Secret Addiction'].map(tag => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => {
                      const updated = { ...form, flaws: (form.flaws ? form.flaws + '; ' : '') + tag };
                      setForm(updated);
                      if (onAutoSave) onAutoSave(updated);
                    }}
                    className="text-[9px] px-1.5 py-0.5 rounded bg-[var(--bg-elev)] hover:bg-rose-950/40 text-[var(--parchment-dim)] hover:text-rose-300 border border-[var(--line)]"
                  >
                    + {tag}
                  </button>
                ))}
              </div>
            </div>

            {/* Mannerisms & Speech Quirks */}
            <div className="bg-[var(--bg)] border border-[var(--line)] hover:border-[var(--gold)]/60 p-3.5 rounded-lg space-y-2 transition-all">
              <div className="flex items-center justify-between">
                <label className="text-xs font-mono uppercase text-amber-300 font-bold flex items-center gap-1.5">
                  <MessageSquare className="w-3.5 h-3.5 text-amber-400" />
                  <span>Mannerisms & Speech Habits</span>
                </label>
                <span className="text-[10px] text-[var(--parchment-dim)] font-mono">Quirks & ticks</span>
              </div>
              <textarea
                value={form.mannerisms || ''}
                onChange={(e) => setForm({ ...form, mannerisms: e.target.value })}
                onBlur={() => onAutoSave?.(form)}
                rows={2}
                placeholder="e.g. Constantly polishes daggers with velvet cloth; always sits facing tavern doors; speaks in hushed proverbs."
                className="w-full bg-[var(--bg-elev)] border border-[var(--line)] text-[var(--parchment)] p-2 rounded text-xs focus:border-[var(--gold)] focus:outline-none"
              />
              <div className="flex flex-wrap gap-1 pt-0.5">
                {['Rolls Lucky Coin', 'Speaks in Riddles', 'Never Turns Back', 'Hums Old Ballads', 'Always Inspects Food'].map(tag => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => {
                      const updated = { ...form, mannerisms: (form.mannerisms ? form.mannerisms + '; ' : '') + tag };
                      setForm(updated);
                      if (onAutoSave) onAutoSave(updated);
                    }}
                    className="text-[9px] px-1.5 py-0.5 rounded bg-[var(--bg-elev)] hover:bg-amber-950/40 text-[var(--parchment-dim)] hover:text-amber-300 border border-[var(--line)]"
                  >
                    + {tag}
                  </button>
                ))}
              </div>
            </div>

            {/* Deepest Fear / Phobia */}
            <div className="bg-[var(--bg)] border border-[var(--line)] hover:border-purple-500/60 p-3.5 rounded-lg space-y-2 transition-all">
              <div className="flex items-center justify-between">
                <label className="text-xs font-mono uppercase text-purple-300 font-bold flex items-center gap-1.5">
                  <Skull className="w-3.5 h-3.5 text-purple-400" />
                  <span>Deepest Fear or Phobia</span>
                </label>
                <span className="text-[10px] text-[var(--parchment-dim)] font-mono">Existential dread</span>
              </div>
              <input
                type="text"
                value={form.fears || ''}
                onChange={(e) => setForm({ ...form, fears: e.target.value })}
                onBlur={() => onAutoSave?.(form)}
                placeholder="e.g. Being drowned in pitch black water; dying forgotten without a song; betrayal by a blood-brother."
                className="w-full bg-[var(--bg-elev)] border border-[var(--line)] text-[var(--parchment)] p-2 rounded text-xs focus:border-purple-400 focus:outline-none"
              />
            </div>

            {/* Cherished Trinket & Memento */}
            <div className="bg-[var(--bg)] border border-[var(--line)] hover:border-cyan-500/60 p-3.5 rounded-lg space-y-2 transition-all">
              <div className="flex items-center justify-between">
                <label className="text-xs font-mono uppercase text-cyan-300 font-bold flex items-center gap-1.5">
                  <Bookmark className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Cherished Trinket & Keepsake</span>
                </label>
                <span className="text-[10px] text-[var(--parchment-dim)] font-mono">Sentimental relic</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input
                  type="text"
                  value={form.cherishedTrinket || ''}
                  onChange={(e) => setForm({ ...form, cherishedTrinket: e.target.value })}
                  onBlur={() => onAutoSave?.(form)}
                  placeholder="e.g. Charred Wooden Dragon"
                  className="bg-[var(--bg-elev)] border border-[var(--line)] text-[var(--parchment)] p-2 rounded text-xs focus:border-cyan-400 focus:outline-none"
                />
                <input
                  type="text"
                  value={form.cherishedTrinketNotes || ''}
                  onChange={(e) => setForm({ ...form, cherishedTrinketNotes: e.target.value })}
                  onBlur={() => onAutoSave?.(form)}
                  placeholder="Significance: Carved by a fallen sibling..."
                  className="bg-[var(--bg-elev)] border border-[var(--line)] text-[var(--parchment)] p-2 rounded text-xs focus:border-cyan-400 focus:outline-none"
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ----------------- SUB-TAB 3: MEMORIES & MILESTONES ----------------- */}
      {activeTab === 'memories' && (
        <div className="space-y-4 animate-fade-in">
          {/* Milestone Action Header */}
          <div className="bg-[var(--bg)] border border-[var(--line)] p-3.5 rounded-lg space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 className="font-display font-bold text-sm text-[var(--gold-bright)] flex items-center gap-2">
                  <Award className="w-4 h-4 text-amber-400" />
                  <span>Personal Milestones & Memories ({memoriesList.length})</span>
                  {starredMemoriesCount > 0 && (
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40 flex items-center gap-1">
                      <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                      <span>{starredMemoriesCount} Major Memories</span>
                    </span>
                  )}
                </h4>
                <p className="text-[11px] text-[var(--parchment-dim)]">
                  Log campaign turning points, epic triumphs, tragedy, titles earned, and memorable quotes
                </p>
              </div>

              <button
                type="button"
                onClick={openNewMilestone}
                className="btn solid text-xs py-1.5 px-3 flex items-center gap-1.5 shadow"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Record New Memory</span>
              </button>
            </div>

            {/* Filter and Search Bar */}
            <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-[var(--line)]/50">
              <div className="relative flex-1 min-w-[160px]">
                <Search className="w-3.5 h-3.5 text-[var(--parchment-dim)] absolute left-2.5 top-2" />
                <input
                  type="text"
                  value={milestoneSearch}
                  onChange={(e) => setMilestoneSearch(e.target.value)}
                  placeholder="Search memories by title, location, quote..."
                  className="w-full bg-[var(--bg-elev)] border border-[var(--line)] text-xs text-[var(--parchment)] pl-8 pr-2 py-1.5 rounded focus:border-[var(--gold)] focus:outline-none"
                />
              </div>

              {/* Category pills */}
              <div className="flex flex-wrap items-center gap-1 text-[10px]">
                <button
                  type="button"
                  onClick={() => setMilestoneFilter('all')}
                  className={`px-2 py-1 rounded border font-mono transition-colors ${
                    milestoneFilter === 'all'
                      ? 'bg-[var(--gold)]/20 text-[var(--gold-bright)] border-[var(--gold)]'
                      : 'text-[var(--parchment-dim)] border-[var(--line)] hover:text-white'
                  }`}
                >
                  All ({memoriesList.length})
                </button>

                {(Object.keys(CATEGORY_META) as MilestoneCategory[]).map(cat => {
                  const meta = CATEGORY_META[cat];
                  const count = memoriesList.filter(m => m.category === cat).length;
                  if (count === 0 && milestoneFilter !== cat) return null;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setMilestoneFilter(cat)}
                      className={`px-2 py-1 rounded border font-mono flex items-center gap-1 transition-colors ${
                        milestoneFilter === cat
                          ? `${meta.bg} ${meta.color} ${meta.border} font-bold`
                          : 'text-[var(--parchment-dim)] border-[var(--line)] hover:text-white'
                      }`}
                    >
                      {meta.icon}
                      <span>{meta.label.split(' ')[0]} ({count})</span>
                    </button>
                  );
                })}

                <button
                  type="button"
                  onClick={() => setOnlyStarred(!onlyStarred)}
                  className={`px-2 py-1 rounded border font-mono flex items-center gap-1 transition-colors ${
                    onlyStarred
                      ? 'bg-amber-500/20 text-amber-300 border-amber-500 font-bold'
                      : 'text-[var(--parchment-dim)] border-[var(--line)] hover:text-amber-300'
                  }`}
                  title="Show only major life-defining memories"
                >
                  <Star className={`w-3 h-3 ${onlyStarred ? 'fill-amber-400 text-amber-400' : 'text-[var(--parchment-dim)]'}`} />
                  <span>Starred</span>
                </button>
              </div>
            </div>
          </div>

          {/* Memories List Grid */}
          {filteredMilestones.length === 0 ? (
            <div className="bg-[var(--bg)] border-2 border-dashed border-[var(--line)] rounded-xl p-8 text-center space-y-3">
              <div className="w-12 h-12 rounded-full bg-[var(--bg-elev)] border border-[var(--line)] mx-auto flex items-center justify-center text-[var(--parchment-dim)]">
                <Bookmark className="w-6 h-6 text-amber-400/80" />
              </div>
              <h5 className="font-display text-base text-[var(--parchment)]">No Memories Recorded Yet</h5>
              <p className="text-xs text-[var(--parchment-dim)] max-w-md mx-auto leading-relaxed">
                Log the pivotal events of your journey so you and your party never forget: the monsters slain, allies lost, titles granted, and sacred vows made in the dark.
              </p>
              <div className="pt-2 flex flex-wrap justify-center gap-2">
                <button
                  type="button"
                  onClick={openNewMilestone}
                  className="btn solid text-xs py-1.5 px-4"
                >
                  + Enshrine First Milestone
                </button>
              </div>

              {/* Sample starter inspirations */}
              <div className="pt-4 border-t border-[var(--line)]/50 text-left">
                <div className="text-[11px] font-mono uppercase text-[var(--parchment-dim)] mb-2 text-center">
                  Or load a starter milestone:
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                  {MILESTONE_TEMPLATES.slice(0, 3).map((tpl, i) => (
                    <div
                      key={i}
                      onClick={() => {
                        setEditingMilestoneId(null);
                        setMilestoneForm({
                          title: tpl.title,
                          category: tpl.category,
                          dateOrEra: `Year 997 AN · Session ${form.level || 1}`,
                          location: 'Runeterra — Piltover & Zaun',
                          companions: 'The Adventuring Party',
                          description: tpl.description,
                          mementoOrQuote: tpl.quote,
                          isMajorMemory: true,
                        });
                        setShowMilestoneModal(true);
                      }}
                      className="p-2.5 rounded bg-[var(--bg-elev)] hover:bg-[var(--bg-elev)]/80 border border-[var(--line)] hover:border-[var(--gold)] cursor-pointer transition-all text-xs space-y-1"
                    >
                      <div className="flex items-center gap-1.5 font-bold text-[var(--gold-bright)]">
                        {CATEGORY_META[tpl.category].icon}
                        <span>{tpl.title}</span>
                      </div>
                      <p className="text-[11px] text-[var(--parchment-dim)] line-clamp-2">
                        {tpl.description}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {filteredMilestones.map((m) => {
                const meta = CATEGORY_META[m.category] || CATEGORY_META.triumph;
                return (
                  <div
                    key={m.id}
                    onClick={() => openEditMilestone(m)}
                    className={`card p-4 rounded-xl cursor-pointer transition-all hover:-translate-y-0.5 relative group border ${
                      m.isMajorMemory
                        ? 'bg-[var(--bg-elev-2)] border-amber-500/60 shadow-lg shadow-amber-950/20'
                        : `bg-[var(--bg)] ${meta.border} hover:border-[var(--gold)]`
                    }`}
                  >
                    {/* Header */}
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <div className="flex items-center gap-2">
                        <span className={`p-1.5 rounded-lg ${meta.bg} border ${meta.border} shrink-0`}>
                          {meta.icon}
                        </span>
                        <div>
                          <h4 className="font-display font-bold text-sm text-[var(--parchment-bright)] group-hover:text-[var(--gold-bright)] transition-colors leading-snug">
                            {m.title}
                          </h4>
                          <div className="flex items-center gap-2 text-[10px] font-mono text-[var(--parchment-dim)] flex-wrap">
                            <span className={meta.color}>{meta.label}</span>
                            <span>&middot;</span>
                            <span className="flex items-center gap-1">
                              <Clock className="w-2.5 h-2.5" />
                              {m.dateOrEra}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Major Star Toggle & Actions */}
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={(e) => handleToggleStar(m.id, e)}
                          className="p-1 rounded hover:bg-[var(--bg-elev)] text-[var(--parchment-dim)] hover:text-amber-400 transition-colors"
                          title={m.isMajorMemory ? 'Major life memory (Click to unpin)' : 'Mark as major life-defining memory'}
                        >
                          <Star
                            className={`w-4 h-4 ${
                              m.isMajorMemory
                                ? 'fill-amber-400 text-amber-400'
                                : 'text-[var(--parchment-dim)]'
                            }`}
                          />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => handleDeleteMilestone(m.id, e)}
                          className="p-1 rounded hover:bg-rose-950/50 text-[var(--parchment-dim)] hover:text-rose-400 transition-colors opacity-0 group-hover:opacity-100"
                          title="Delete memory"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Metadata tags: Location & Companions */}
                    {(m.location || m.companions) && (
                      <div className="flex flex-wrap items-center gap-1.5 my-2 text-[10px]">
                        {m.location && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[var(--bg-elev)] border border-[var(--line)] text-[var(--parchment)]">
                            <MapPin className="w-2.5 h-2.5 text-[var(--gold)]" />
                            <span className="truncate max-w-[160px]">{m.location}</span>
                          </span>
                        )}
                        {m.companions && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[var(--bg-elev)] border border-[var(--line)] text-[var(--parchment)]">
                            <Users className="w-2.5 h-2.5 text-cyan-400" />
                            <span className="truncate max-w-[160px]">{m.companions}</span>
                          </span>
                        )}
                      </div>
                    )}

                    {/* Narrative Description */}
                    {m.description && (
                      <p className="text-xs text-[var(--parchment)]/90 leading-relaxed font-serif line-clamp-3 mb-2">
                        {m.description}
                      </p>
                    )}

                    {/* Memorable Quote / Token */}
                    {m.mementoOrQuote && (
                      <div className="border-l-2 border-[var(--gold)]/70 pl-2.5 py-1 text-[11px] italic text-[var(--gold-bright)] bg-[var(--bg-elev)]/50 rounded-r font-serif mt-1">
                        &ldquo;{m.mementoOrQuote}&rdquo;
                      </div>
                    )}

                    {/* Edit prompt hint on hover */}
                    <div className="mt-2 pt-1 border-t border-[var(--line)]/40 flex justify-between items-center text-[10px] text-[var(--parchment-dim)] font-mono">
                      <span>Click card to inspect or expand details</span>
                      <span className="text-[var(--gold)] group-hover:underline flex items-center gap-1">
                        <Edit3 className="w-3 h-3" />
                        <span>Edit</span>
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ----------------- SUB-TAB 4: FAITH & CREED ----------------- */}
      {activeTab === 'faith' && (
        <div className="space-y-3 animate-fade-in">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 bg-[var(--bg)] border border-[var(--line)] p-4 rounded-lg">
            <div>
              <label htmlFor="char-deity-input" className="block text-xs font-mono uppercase text-[var(--gold-bright)] mb-1 font-bold">
                Deity / Patron / Higher Entity
              </label>
              <input
                id="char-deity-input"
                type="text"
                value={form.deity || ''}
                onChange={(e) => setForm({ ...form, deity: e.target.value })}
                placeholder="e.g. Solari Sun Aspect, Kindred, Nagakabouros, Ornn..."
                className="w-full bg-[var(--bg-elev)] border border-[var(--line)] text-[var(--parchment)] p-2 rounded text-sm focus:border-[var(--gold)] focus:outline-none"
              />
              <p className="text-[10px] text-[var(--parchment-dim)] mt-1">
                The deity, celestial aspect, demigod, or ancestor spirits your champion invokes.
              </p>
            </div>

            <div>
              <label htmlFor="char-religion-input" className="block text-xs font-mono uppercase text-[var(--gold-bright)] mb-1 font-bold">
                Religious Order / Cult / Circle
              </label>
              <input
                id="char-religion-input"
                type="text"
                value={form.religion || ''}
                onChange={(e) => setForm({ ...form, religion: e.target.value })}
                placeholder="e.g. Kinkou Order, Solari Sun-Temple, Buhru Serpent Priests..."
                className="w-full bg-[var(--bg-elev)] border border-[var(--line)] text-[var(--parchment)] p-2 rounded text-sm focus:border-[var(--gold)] focus:outline-none"
              />
              <p className="text-[10px] text-[var(--parchment-dim)] mt-1">
                The holy order, temple hierarchy, or monastic oath you adhere to.
              </p>
            </div>
          </div>

          {/* Motto / Battle Cry */}
          <div className="bg-[var(--bg)] border border-[var(--line)] p-4 rounded-lg space-y-2">
            <label htmlFor="char-motto-input" className="block text-xs font-mono uppercase text-[var(--gold-bright)] font-bold">
              Personal Motto / Battle Cry / Sacred Axiom
            </label>
            <input
              id="char-motto-input"
              type="text"
              value={form.motto || ''}
              onChange={(e) => setForm({ ...form, motto: e.target.value })}
              placeholder="e.g. Steel breaks, but honor endures across the ages."
              className="w-full bg-[var(--bg-elev)] border border-[var(--line)] text-[var(--parchment)] p-2 rounded text-sm focus:border-[var(--gold)] focus:outline-none"
            />
            <p className="text-[10px] text-[var(--parchment-dim)]">
              Shouted when charging into battle, inscribed on shield rims, or whispered when facing death.
            </p>
          </div>
        </div>
      )}

      {/* ----------------- MILESTONE MODAL (ADD / EDIT) ----------------- */}
      {showMilestoneModal && typeof document !== 'undefined' && createPortal(
        <div className="fixed inset-0 z-[100] bg-black/85 backdrop-blur-sm flex items-start justify-center p-3 sm:p-4 overflow-y-auto min-h-screen">
          <div className="bg-[var(--bg-elev-2)] border-2 border-[var(--gold)] p-5 sm:p-6 rounded-xl max-w-xl w-full shadow-2xl my-auto space-y-4">
            {/* Modal Header */}
            <div className="flex justify-between items-center border-b border-[var(--line)] pb-3">
              <div className="flex items-center gap-2">
                <Award className="w-5 h-5 text-amber-400" />
                <h3 className="font-display font-bold text-base sm:text-lg text-[var(--gold-bright)]">
                  {editingMilestoneId ? 'Edit Personal Milestone' : 'Record New Memory & Milestone'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowMilestoneModal(false)}
                className="text-[var(--parchment-dim)] hover:text-white p-1 rounded hover:bg-[var(--bg)]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Category Selector */}
            <div>
              <label className="block text-xs font-mono uppercase text-[var(--parchment-dim)] mb-1.5 font-bold">
                Memory Category
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                {(Object.keys(CATEGORY_META) as MilestoneCategory[]).map(cat => {
                  const meta = CATEGORY_META[cat];
                  const isSelected = milestoneForm.category === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setMilestoneForm({ ...milestoneForm, category: cat })}
                      className={`p-2 rounded-lg text-xs font-mono flex items-center gap-1.5 border transition-all ${
                        isSelected
                          ? `${meta.bg} ${meta.color} ${meta.border} font-bold shadow`
                          : 'bg-[var(--bg)] border-[var(--line)] text-[var(--parchment-dim)] hover:text-white'
                      }`}
                    >
                      {meta.icon}
                      <span className="truncate">{meta.label.split(' ')[0]}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Title */}
            <div>
              <label className="block text-xs font-mono uppercase text-[var(--gold-bright)] mb-1 font-bold">
                Memory Title *
              </label>
              <input
                type="text"
                required
                value={milestoneForm.title || ''}
                onChange={(e) => setMilestoneForm({ ...milestoneForm, title: e.target.value })}
                placeholder="e.g. Slaying the Wyvern of Embercrag, Coronation of King Kenneth..."
                className="w-full bg-[var(--bg)] border border-[var(--line)] text-sm text-[var(--parchment)] p-2.5 rounded focus:border-[var(--gold)] focus:outline-none"
              />
            </div>

            {/* Date / Era and Location */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-mono uppercase text-[var(--parchment-dim)] mb-1">
                  In-Game Era / Session Date
                </label>
                <input
                  type="text"
                  value={milestoneForm.dateOrEra || ''}
                  onChange={(e) => setMilestoneForm({ ...milestoneForm, dateOrEra: e.target.value })}
                  placeholder="e.g. Year 997 AN, Month of Progress · Session 12"
                  className="w-full bg-[var(--bg)] border border-[var(--line)] text-xs text-[var(--parchment)] p-2 rounded focus:border-[var(--gold)] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-mono uppercase text-[var(--parchment-dim)] mb-1">
                  Location / Region
                </label>
                <input
                  type="text"
                  value={milestoneForm.location || ''}
                  onChange={(e) => setMilestoneForm({ ...milestoneForm, location: e.target.value })}
                  placeholder="e.g. The Immortal Bastion, Great City of Demacia"
                  className="w-full bg-[var(--bg)] border border-[var(--line)] text-xs text-[var(--parchment)] p-2 rounded focus:border-[var(--gold)] focus:outline-none"
                />
              </div>
            </div>

            {/* Companions & NPCs present */}
            <div>
              <label className="block text-xs font-mono uppercase text-[var(--parchment-dim)] mb-1">
                Companions & NPCs Present
              </label>
              <input
                type="text"
                value={milestoneForm.companions || ''}
                onChange={(e) => setMilestoneForm({ ...milestoneForm, companions: e.target.value })}
                placeholder="e.g. Brother Sean, Lord Garyth, Lady Vesper"
                className="w-full bg-[var(--bg)] border border-[var(--line)] text-xs text-[var(--parchment)] p-2 rounded focus:border-[var(--gold)] focus:outline-none"
              />
            </div>

            {/* Description Narrative */}
            <div>
              <label className="block text-xs font-mono uppercase text-[var(--parchment-dim)] mb-1">
                Memory Chronicle Narrative
              </label>
              <textarea
                value={milestoneForm.description || ''}
                onChange={(e) => setMilestoneForm({ ...milestoneForm, description: e.target.value })}
                rows={4}
                placeholder="What happened? Record the courage shown, the desperate gamble, the tragedy, or the hard-won celebration..."
                className="w-full bg-[var(--bg)] border border-[var(--line)] text-xs text-[var(--parchment)] p-2.5 rounded leading-relaxed focus:border-[var(--gold)] focus:outline-none font-serif"
              />
            </div>

            {/* Memorable Quote or Token */}
            <div>
              <label className="block text-xs font-mono uppercase text-[var(--parchment-dim)] mb-1">
                Memorable Quote or Relic Kept
              </label>
              <input
                type="text"
                value={milestoneForm.mementoOrQuote || ''}
                onChange={(e) => setMilestoneForm({ ...milestoneForm, mementoOrQuote: e.target.value })}
                placeholder="e.g. 'Steel breaks, but honor endures' or 'Shattered shard of True Ice'"
                className="w-full bg-[var(--bg)] border border-[var(--line)] text-xs text-[var(--parchment)] p-2 rounded focus:border-[var(--gold)] focus:outline-none italic"
              />
            </div>

            {/* Major Life Memory Toggle */}
            <div className="flex items-center gap-2 p-2.5 rounded bg-[var(--bg)] border border-[var(--line)]">
              <input
                type="checkbox"
                id="modal-major-memory-toggle"
                checked={!!milestoneForm.isMajorMemory}
                onChange={(e) => setMilestoneForm({ ...milestoneForm, isMajorMemory: e.target.checked })}
                className="rounded accent-amber-500 w-4 h-4 cursor-pointer"
              />
              <label htmlFor="modal-major-memory-toggle" className="text-xs text-[var(--parchment)] cursor-pointer flex items-center gap-1.5">
                <Star className={`w-3.5 h-3.5 ${milestoneForm.isMajorMemory ? 'fill-amber-400 text-amber-400' : 'text-[var(--parchment-dim)]'}`} />
                <span className="font-bold text-amber-300">Life-Defining Event:</span>
                <span className="text-[var(--parchment-dim)] text-[11px]">Pin with golden border as a core campaign memory</span>
              </label>
            </div>

            {/* Modal Actions */}
            <div className="flex justify-between items-center pt-2 border-t border-[var(--line)]">
              <button
                type="button"
                onClick={() => setShowMilestoneModal(false)}
                className="btn text-xs px-4 py-2"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveMilestone}
                className="btn solid text-xs px-5 py-2 flex items-center gap-1.5 shadow"
              >
                <Check className="w-4 h-4" />
                <span>{editingMilestoneId ? 'Update Memory' : 'Enshrine Memory'}</span>
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
};
