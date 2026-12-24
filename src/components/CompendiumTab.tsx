import React, { useState, useMemo, useRef } from 'react';
import { useCampaign } from '../context/CampaignContext';
import { Search, Plus, BookOpen, Shield, Sparkles, X, ChevronRight, Bookmark, Zap, Flame, Coins, Scale, Swords, Layers, AlertTriangle, Compass, Hammer, ChevronDown, Briefcase, Eye, ArrowUpRight, Upload, ImagePlus } from 'lucide-react';
import { DowntimeWorkshopModal } from './DowntimeWorkshopModal';
import { SECTION_ICONS } from './Nav';
import { clothingData } from '../data/clothingData';
import { jewelryData } from '../data/jewelryData';
import { containersData } from '../data/containersData';
import { itemsData, potionsData } from '../data/itemsData';
import { CRAFTING_MATERIALS } from '../data/professionsData';
import { INITIAL_FACTIONS } from '../data/factionsData';
import { Character, GearItem } from '../types';
import { AnimatedBookReaderModal } from './AnimatedBookReaderModal';
import { AdminBookWriterModal } from './AdminBookWriterModal';
import { ANIMALS_CATALOG, VEHICLES_CATALOG, purchaseAssetForCharacter } from '../data/assetsData';
import { ItemArtLightboxModal, getCategoryFallbackEmoji } from './ItemArtLightboxModal';
import { normalizeItemImageKey, getItemStatProfile, formatStatProfileBadges } from '../utils/equipmentStats';
import { compressImageFileToDataUrl } from '../utils/imageUpload';

interface CompendiumTabProps {
  kind: string; // 'search' | 'races' | 'classes' | 'spells' | 'schools' | 'equipment' | 'jobs' | 'lore' | 'rules' | 'religions'
  isSubTab?: boolean;
}

const COMPENDIUM_NAV_ITEMS = [
  { id: 'search', label: 'Omni-Search', icon: '🔍' },
  { id: 'equipment', label: 'Equipment & Gear', icon: '⚔️' },
  { id: 'spells', label: 'Arcane Spells', icon: '✨' },
  { id: 'schools', label: 'Magic Schools', icon: '🔮' },
  { id: 'races', label: 'Races', icon: '👑' },
  { id: 'classes', label: 'Classes', icon: '🛡️' },
  { id: 'lore', label: 'World Lore', icon: '📜' },
  { id: 'religions', label: 'Religions', icon: '⚡' },
  { id: 'jobs', label: 'Notice Board', icon: '📋' },
  { id: 'rules', label: 'Rulebook', icon: '📖' },
];

const CompendiumSubNav: React.FC<{ activeKind: string; onSelect: (id: string) => void }> = ({ activeKind, onSelect }) => (
  <div className="hextech-panel p-2.5 mb-5 space-y-2">
    <div className="flex flex-wrap items-center justify-between gap-2 px-1">
      <p className="text-xs text-[#a0b0c8]">
        Browse League of Legends gear, Runeterra spells, ancestries, classes, world lore, and tabletop rules.
      </p>
    </div>
    <div className="flex items-center flex-wrap gap-1.5">
      {COMPENDIUM_NAV_ITEMS.map((item) => {
        const isActive = activeKind === item.id;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onSelect(item.id)}
            className={`px-2.5 py-1.5 rounded text-xs transition-colors flex items-center gap-1.5 border whitespace-nowrap shrink-0 cursor-pointer ${
              isActive
                ? 'bg-[#0f223d] text-[#0ac8b9] border-[#0ac8b9]/70 font-semibold shadow-[0_0_10px_rgba(10,200,185,0.18)]'
                : 'bg-[#010a13]/85 text-[#a0b0c8] hover:text-[#f0e6d2] hover:bg-[#091428] border-[#1e3550] font-medium'
            }`}
          >
            <span>{item.icon}</span>
            <span>{item.label}</span>
          </button>
        );
      })}
    </div>
  </div>
);

export const CompendiumTab: React.FC<CompendiumTabProps> = ({ kind, isSubTab = false }) => {
  const {
    races, classes, spells, schools, weapons, potions, items, books, jobs, lore, monsters, religions,
    characters, campaign, saveCampaign, saveCharacter, saveCharacters, saveCompendiumItem, deleteCompendiumItem, showToast, activeEquipmentTab,
    setActiveEquipmentTab, setActiveSection, triggerBurst, dmUnlocked, itemImages, saveItemImage
  } = useCampaign();
  const [trophyShopBuyerId, setTrophyShopBuyerId] = useState<string>('');

  const [searchTerm, setSearchTerm] = useState('');
  const [omniCategory, setOmniCategory] = useState<string>('All');
  const [omniSearch, setOmniSearch] = useState<string>('');
  const [omniDetail, setOmniDetail] = useState<any | null>(null);
  const [selectedSchool, setSelectedSchool] = useState<string>('All');
  const [selectedMonsterCategory, setSelectedMonsterCategory] = useState<string>('All');
  const [selectedGod, setSelectedGod] = useState<string>('All');
  const [selectedJobCategory, setSelectedJobCategory] = useState<string>('All');
  const [selectedItemSubCat, setSelectedItemSubCat] = useState<string>('All');
  const [expandedJobs, setExpandedJobs] = useState<Record<string, boolean>>({});
  const [isWorkshopOpen, setIsWorkshopOpen] = useState(false);
  const [workshopCharacter, setWorkshopCharacter] = useState<any | null>(null);
  const [devotionCharMap, setDevotionCharMap] = useState<Record<string, string>>({});
  const [readingScripture, setReadingScripture] = useState<any | null>(null);

  const [detailItem, setDetailItem] = useState<any | null>(null);
  const [artPreviewItem, setArtPreviewItem] = useState<any | null>(null);
  const [uploadingItemKey, setUploadingItemKey] = useState<string | null>(null);
  const inlineFileInputRef = useRef<HTMLInputElement | null>(null);
  const pendingUploadTargetRef = useRef<{ key: string; name: string } | null>(null);
  const [showBookReader, setShowBookReader] = useState<any | null>(null);
  const [showBookWriter, setShowBookWriter] = useState<boolean>(false);
  const [editingBookForWriter, setEditingBookForWriter] = useState<any | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [assetBuyerMap, setAssetBuyerMap] = useState<Record<string, string>>({});

  // Rulebook Chapter Selection
  const [activeRuleChapter, setActiveRuleChapter] = useState<'overview' | 'mana' | 'combat' | 'world'>('overview');

  // Form State
  const [newItemName, setNewItemName] = useState('');
  const [newItemDesc, setNewItemDesc] = useState('');

  // Unified Omni Catalog indexing every entity in Runeterra
  const omniCatalog = useMemo(() => {
    const list: Array<{
      id: string;
      name: string;
      category: string;
      subcategory: string;
      desc: string;
      badge?: string;
      badgeColor?: string;
      statPrimary?: string;
      statSecondary?: string;
      targetSection: string;
      rawItem?: any;
    }> = [];

    // 1. Weapons
    (weapons || []).forEach(w => {
      list.push({
        id: `w_${w.id}`,
        name: w.name,
        category: 'Weapons & Armor',
        subcategory: `Weapon · ${w.category}`,
        desc: w.desc,
        badge: '⚔️ Weapon',
        badgeColor: 'bg-amber-950/40 text-amber-300 border-amber-500/50',
        statPrimary: `${w.damageDice} ${w.damageType}`,
        statSecondary: `Key: ${(w.keyAbility || 'str').toUpperCase()}`,
        targetSection: 'equipment',
        rawItem: w,
      });
    });

    // 2. Armor & Shields
    (itemsData || []).filter(i => i.category === 'Armor' || i.category === 'Shield').forEach(arm => {
      list.push({
        id: `arm_${arm.id}`,
        name: arm.name,
        category: 'Weapons & Armor',
        subcategory: `${arm.category} · ${arm.armorType || 'Protective'}`,
        desc: arm.desc,
        badge: '🛡️ Armor',
        badgeColor: 'bg-blue-950/40 text-blue-300 border-blue-500/50',
        statPrimary: `Base AC: ${arm.baseAc || 11}`,
        statSecondary: `${arm.weightLbs || 10} lbs`,
        targetSection: 'equipment',
        rawItem: arm,
      });
    });

    // 3. Clothing & Attire
    (clothingData || []).forEach(cl => {
      list.push({
        id: `cl_${cl.id}`,
        name: cl.name,
        category: 'Clothing & Jewelry',
        subcategory: `Clothing · ${cl.subCategory}`,
        desc: cl.desc,
        badge: '👘 Clothing',
        badgeColor: 'bg-purple-950/40 text-purple-300 border-purple-500/50',
        statPrimary: cl.styleBonus || cl.material || 'Attire',
        statSecondary: `${cl.costGold ?? 5} GP`,
        targetSection: 'equipment',
        rawItem: cl,
      });
    });

    // 4. Jewelry & Trinkets
    (jewelryData || []).forEach(j => {
      list.push({
        id: `jewel_${j.id}`,
        name: j.name,
        category: 'Clothing & Jewelry',
        subcategory: `Jewelry · ${j.subCategory}`,
        desc: j.desc,
        badge: '💍 Jewelry',
        badgeColor: 'bg-yellow-950/40 text-yellow-300 border-yellow-500/50',
        statPrimary: j.material || j.styleBonus || 'Forged Ornament',
        statSecondary: `${j.costGold ?? 25} GP`,
        targetSection: 'equipment',
        rawItem: j,
      });
    });

    // 5. Backpacks & Containers
    (containersData || []).forEach(bag => {
      list.push({
        id: `bag_${bag.id}`,
        name: bag.name,
        category: 'Bags & Haversacks',
        subcategory: `Container · ${bag.containerType}`,
        desc: bag.desc,
        badge: '🎒 Bag / Haversack',
        badgeColor: 'bg-emerald-950/40 text-emerald-300 border-emerald-500/50',
        statPrimary: `Capacity: ${bag.capacityLbs} lbs`,
        statSecondary: bag.weightReductionPercent ? `${bag.weightReductionPercent}% Wt Reduction` : `${bag.costGold ?? 5} GP`,
        targetSection: 'equipment',
        rawItem: bag,
      });
    });

    // 6. Potions & Elixirs
    (potionsData || []).forEach(pot => {
      list.push({
        id: `pot_${pot.id}`,
        name: pot.name,
        category: 'Potions & Materials',
        subcategory: `Potion · ${pot.rarity || 'Common'}`,
        desc: pot.desc,
        badge: '🧪 Potion',
        badgeColor: 'bg-rose-950/40 text-rose-300 border-rose-500/50',
        statPrimary: pot.effect,
        statSecondary: pot.duration,
        targetSection: 'equipment',
        rawItem: pot,
      });
    });

    // 7. Crafting Materials
    (CRAFTING_MATERIALS || []).forEach(mat => {
      list.push({
        id: `mat_${mat.id}`,
        name: mat.name,
        category: 'Potions & Materials',
        subcategory: `Crafting · ${mat.category}`,
        desc: mat.description,
        badge: '🧵 Material',
        badgeColor: 'bg-amber-950/40 text-amber-200 border-amber-600/50',
        statPrimary: `${mat.valueGold} GP Value`,
        statSecondary: mat.rarity,
        targetSection: 'workshop',
        rawItem: mat,
      });
    });

    // 8. Spells
    (spells || []).forEach(sp => {
      list.push({
        id: `sp_${sp.id}`,
        name: sp.name,
        category: 'Spells & Magic Schools',
        subcategory: `Spell · Tier ${sp.level} ${sp.school}`,
        desc: sp.desc,
        badge: '✨ Arcane Spell',
        badgeColor: 'bg-indigo-950/40 text-indigo-300 border-indigo-500/50',
        statPrimary: `${sp.manaCost} MP`,
        statSecondary: sp.range,
        targetSection: 'spells',
        rawItem: sp,
      });
    });

    // 9. Magic Schools
    (schools || []).forEach(sc => {
      list.push({
        id: `sch_${sc.id}`,
        name: sc.name,
        category: 'Spells & Magic Schools',
        subcategory: 'Arcane Sphere of Mastery',
        desc: sc.desc,
        badge: '🔮 Magic School',
        badgeColor: 'bg-cyan-950/40 text-cyan-300 border-cyan-500/50',
        statPrimary: sc.location,
        statSecondary: 'Runeterra Tradition',
        targetSection: 'schools',
        rawItem: sc,
      });
    });

    // 10. Monsters & Beasts
    (monsters || []).forEach(m => {
      list.push({
        id: `mon_${m.id}`,
        name: m.name,
        category: 'Monsters & Beasts',
        subcategory: `Monster · ${m.category}`,
        desc: m.desc || m.attack || 'Creature of Runeterra',
        badge: '🐉 Bestiary',
        badgeColor: 'bg-red-950/40 text-red-300 border-red-500/50',
        statPrimary: `HP ${m.hp} | AC ${m.ac}`,
        statSecondary: m.category,
        targetSection: 'dm',
        rawItem: m,
      });
    });

    // 11. World Lore & Books
    (lore || []).forEach(l => {
      list.push({
        id: `lore_${l.id}`,
        name: l.title,
        category: 'World Lore & Books',
        subcategory: `Lore · ${l.category}`,
        desc: l.content,
        badge: '📜 Lore Chronicle',
        badgeColor: 'bg-stone-900 text-stone-200 border-stone-600',
        statPrimary: l.category,
        statSecondary: 'Canon History',
        targetSection: 'lore',
        rawItem: l,
      });
    });
    (books || []).forEach(b => {
      list.push({
        id: `book_${b.id}`,
        name: b.name,
        category: 'World Lore & Books',
        subcategory: `Tome · ${b.author}`,
        desc: b.content,
        badge: '📖 World Tome',
        badgeColor: 'bg-amber-950/40 text-amber-300 border-amber-600/40',
        statPrimary: b.author,
        statSecondary: 'Readable Tome',
        targetSection: 'equipment',
        rawItem: b,
      });
    });

    // 12. Races & Classes
    (races || []).forEach(r => {
      list.push({
        id: `race_${r.id}`,
        name: r.name,
        category: 'Races & Classes',
        subcategory: 'Ancestral Lineage',
        desc: r.desc,
        badge: '👑 Race',
        badgeColor: 'bg-teal-950/40 text-teal-300 border-teal-500/50',
        statPrimary: r.abilityBonuses || 'Ancestral Traits',
        statSecondary: 'Runeterra Ancestry',
        targetSection: 'races',
        rawItem: r,
      });
    });
    (classes || []).forEach(cl => {
      list.push({
        id: `class_${cl.id}`,
        name: cl.name,
        category: 'Races & Classes',
        subcategory: `Class · ${cl.castingType}`,
        desc: cl.desc,
        badge: '🛡️ Class',
        badgeColor: 'bg-sky-950/40 text-sky-300 border-sky-500/50',
        statPrimary: `Hit Die: ${cl.hitDie}`,
        statSecondary: `Primary: ${cl.primaryAbility}`,
        targetSection: 'classes',
        rawItem: cl,
      });
    });

    // 13. Religions & Pantheons
    (religions || []).forEach(rel => {
      list.push({
        id: `rel_${rel.id}`,
        name: rel.name,
        category: 'Religions & Pantheons',
        subcategory: `Pantheon · Deity: ${rel.god}`,
        desc: rel.dogma || rel.desc,
        badge: '⚡ Religion',
        badgeColor: 'bg-yellow-950/40 text-yellow-300 border-yellow-500/50',
        statPrimary: rel.god,
        statSecondary: rel.sectType || 'Divine Domain',
        targetSection: 'religions',
        rawItem: rel,
      });
    });

    // 14. Quests & Factions
    (campaign?.quests || []).forEach(q => {
      list.push({
        id: `quest_${q.id}`,
        name: q.title,
        category: 'Quests & Factions',
        subcategory: `Quest · ${q.status || 'Active'}`,
        desc: q.description,
        badge: '📜 Bounty / Quest',
        badgeColor: 'bg-orange-950/40 text-orange-300 border-orange-500/50',
        statPrimary: `Status: ${q.status}`,
        statSecondary: 'Campaign Quest',
        targetSection: 'campaign',
        rawItem: q,
      });
    });
    ((campaign?.factions && campaign.factions.length > 0) ? campaign.factions : INITIAL_FACTIONS).forEach(fac => {
      list.push({
        id: `fac_${fac.id}`,
        name: fac.name,
        category: 'Quests & Factions',
        subcategory: `Faction · Standing: ${fac.reputation}`,
        desc: fac.description,
        badge: '🏰 Faction',
        badgeColor: 'bg-indigo-950/40 text-indigo-300 border-indigo-500/50',
        statPrimary: fac.leader || 'Leader',
        statSecondary: fac.headquarters || 'Citadel',
        targetSection: 'campaign',
        rawItem: fac,
      });
    });

    // 15. Hero Characters
    (characters || []).forEach(ch => {
      list.push({
        id: `char_${ch.id}`,
        name: ch.name,
        category: 'Hero Characters',
        subcategory: `Adventurer · Level ${ch.level} ${ch.race} ${ch.className}`,
        desc: ch.motto || ch.backstory || 'Hero of the realm',
        badge: '👤 Adventurer',
        badgeColor: 'bg-emerald-950/40 text-emerald-300 border-emerald-500/50',
        statPrimary: `HP ${ch.hp}/${ch.maxHp} · AC ${ch.ac}`,
        statSecondary: `Purse: ${ch.wallet?.goldGears ?? 0} GG`,
        targetSection: 'characters',
        rawItem: ch,
      });
    });

    return list;
  }, [weapons, itemsData, clothingData, jewelryData, containersData, potionsData, spells, schools, monsters, lore, books, races, classes, religions, campaign?.quests, campaign?.factions, characters]);

  // Omni Search Filter categories
  const OMNI_CATEGORIES = [
    'All',
    'Weapons & Armor',
    'Clothing & Jewelry',
    'Bags & Haversacks',
    'Potions & Materials',
    'Spells & Magic Schools',
    'Monsters & Beasts',
    'World Lore & Books',
    'Races & Classes',
    'Religions & Pantheons',
    'Quests & Factions',
    'Hero Characters',
  ];

  const filteredOmniResults = useMemo(() => {
    const q = omniSearch.toLowerCase().trim();
    return omniCatalog.filter(item => {
      if (omniCategory !== 'All' && item.category !== omniCategory) return false;
      if (!q) return true;
      const matchName = item.name.toLowerCase().includes(q);
      const matchDesc = item.desc.toLowerCase().includes(q);
      const matchSub = item.subcategory.toLowerCase().includes(q);
      const matchStat = (item.statPrimary || '').toLowerCase().includes(q) || (item.statSecondary || '').toLowerCase().includes(q);
      return matchName || matchDesc || matchSub || matchStat;
    });
  }, [omniCatalog, omniCategory, omniSearch]);

  // RENDER DEDICATED OMNI-SEARCH TAB
  if (kind === 'search') {
    return (
      <div className="space-y-6 animate-fade-in" id="section-search">
        {!isSubTab && <CompendiumSubNav activeKind={kind} onSelect={(k) => setActiveSection(k)} />}

        {/* Title Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#27272a] pb-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-[#18181b] border border-[#27272a] flex items-center justify-center text-zinc-300 shrink-0">
              <Search className="w-5 h-5 stroke-[2]" />
            </div>
            <div>
              <h2 className="font-semibold text-lg sm:text-xl text-zinc-100 flex items-center gap-2">
                <span>Runeterra Omni-Search & Encyclopedia</span>
              </h2>
              <p className="text-xs text-zinc-400">
                Unified live search across weapons, armor, attire, trinkets, bags, potions, materials, spells, lore, monsters & heroes
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="px-2.5 py-1 bg-[#18181b] border border-[#27272a] rounded text-xs font-mono text-zinc-300 font-medium">
              📚 {omniCatalog.length} Entries
            </span>
          </div>
        </div>

        {/* Search Bar Input */}
        <div className="bg-[#18181b] border border-[#27272a] p-3.5 sm:p-4 rounded-lg space-y-3">
          <div className="relative">
            <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-3" />
            <input
              type="text"
              placeholder="Search anything in Runeterra by name, effect, material, capacity, damage, spell tier, or monster type..."
              value={omniSearch}
              onChange={(e) => setOmniSearch(e.target.value)}
              className="w-full bg-[#09090b] border border-[#27272a] text-xs sm:text-sm text-zinc-100 pl-9 pr-9 py-2 rounded-md focus:border-zinc-500 focus:outline-none"
              autoFocus
            />
            {omniSearch && (
              <button
                type="button"
                onClick={() => setOmniSearch('')}
                className="absolute right-2.5 top-2.5 p-0.5 rounded text-zinc-400 hover:text-white"
                title="Clear search"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Category Filter Chips */}
          <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
            {OMNI_CATEGORIES.map(cat => {
              const count = cat === 'All' 
                ? omniCatalog.length 
                : omniCatalog.filter(c => c.category === cat).length;
              const isActive = omniCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setOmniCategory(cat)}
                  className={`px-2 py-1 rounded text-xs font-mono transition-colors flex items-center gap-1.5 border ${
                    isActive
                      ? 'bg-[#27272a] text-white font-semibold border-[#3f3f46]'
                      : 'bg-[#09090b] text-zinc-400 hover:text-zinc-200 border-[#27272a] hover:border-zinc-600'
                  }`}
                >
                  <span>{cat}</span>
                  <span className={`px-1.5 py-0.2 rounded text-[10px] ${
                    isActive ? 'bg-[#3f3f46] text-white' : 'bg-[#18181b] text-zinc-400'
                  }`}>
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex justify-between items-center text-[11px] font-mono text-zinc-400 pt-1 border-t border-[#27272a]">
            <span>
              Showing <b className="text-zinc-200">{filteredOmniResults.length}</b> matches {omniCategory !== 'All' ? `in ${omniCategory}` : 'across all Runeterra categories'}
            </span>
            {omniSearch && (
              <button
                type="button"
                onClick={() => { setOmniSearch(''); setOmniCategory('All'); }}
                className="text-amber-400 hover:underline"
              >
                Reset Filters
              </button>
            )}
          </div>
        </div>

        {/* Results Grid */}
        {filteredOmniResults.length === 0 ? (
          <div className="p-10 text-center bg-[#18181b] border border-[#27272a] rounded-lg space-y-2">
            <Search className="w-8 h-8 text-zinc-500 mx-auto" />
            <h3 className="font-semibold text-base text-zinc-200">No Runeterra records found</h3>
            <p className="text-xs text-zinc-400 max-w-md mx-auto">
              No entries matched &ldquo;{omniSearch}&rdquo; in category {omniCategory}. Try searching broader keywords like &ldquo;iron&rdquo;, &ldquo;leather&rdquo;, &ldquo;fire&rdquo;, &ldquo;cloak&rdquo;, or &ldquo;ring&rdquo;.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {filteredOmniResults.map(item => (
              <div
                key={item.id}
                onClick={() => setOmniDetail(item)}
                className="p-3.5 bg-[#18181b] border border-[#27272a] hover:border-zinc-600 hover:bg-[#202024] rounded-lg space-y-2 transition-colors cursor-pointer group flex flex-col justify-between"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="px-2 py-0.5 rounded text-[10px] font-mono font-medium border bg-[#09090b] text-zinc-300 border-[#27272a]">
                      {item.badge}
                    </span>
                    <span className="text-[10px] font-mono text-zinc-400 truncate max-w-[140px]">
                      {item.subcategory}
                    </span>
                  </div>

                  <h3 className="font-semibold text-sm text-zinc-100 group-hover:text-white transition-colors">
                    {item.name}
                  </h3>

                  {(item.statPrimary || item.statSecondary) && (
                    <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                      {item.statPrimary && (
                        <span className="px-2 py-0.5 rounded bg-[#09090b] border border-[#27272a] text-zinc-300 font-mono text-[11px] font-medium">
                          {item.statPrimary}
                        </span>
                      )}
                      {item.statSecondary && (
                        <span className="px-2 py-0.5 rounded bg-[#09090b] border border-[#27272a] text-zinc-400 font-mono text-[11px]">
                          {item.statSecondary}
                        </span>
                      )}
                    </div>
                  )}

                  <p className="text-xs text-zinc-300 leading-relaxed line-clamp-3">
                    {item.desc}
                  </p>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-[#27272a] text-xs">
                  <span className="text-[10px] font-mono text-zinc-400 flex items-center gap-1 group-hover:text-zinc-200">
                    <Eye className="w-3 h-3" />
                    <span>Inspect</span>
                  </span>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setActiveSection(item.targetSection);
                    }}
                    className="px-2 py-0.5 rounded bg-[#27272a] hover:bg-[#3f3f46] text-zinc-200 border border-[#3f3f46] font-mono text-[10px] flex items-center gap-1 transition-colors"
                  >
                    <span>View Section</span>
                    <ArrowUpRight className="w-3 h-3" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Detail Inspection Modal */}
        {omniDetail && (
          <div className="fixed inset-0 z-[100] bg-black/80 flex items-center justify-center p-3 sm:p-4">
            <div className="bg-[#18181b] border border-[#27272a] p-4 sm:p-5 rounded-lg max-w-lg w-full max-h-[85vh] flex flex-col justify-between shadow-2xl relative animate-in fade-in duration-100">
              <div className="flex justify-between items-start border-b border-[#27272a] pb-3 shrink-0">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="px-2 py-0.5 rounded text-[10px] font-mono font-medium border bg-[#09090b] text-zinc-300 border-[#27272a]">
                      {omniDetail.badge}
                    </span>
                    <span className="text-xs text-zinc-400 font-mono">
                      {omniDetail.subcategory}
                    </span>
                  </div>
                  <h3 className="font-semibold text-lg text-zinc-100">
                    {omniDetail.name}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setOmniDetail(null)}
                  className="p-1 rounded bg-[#09090b] border border-[#27272a] text-zinc-400 hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {(omniDetail.statPrimary || omniDetail.statSecondary) && (
                <div className="flex flex-wrap gap-2 my-2 p-2 bg-[#09090b] rounded border border-[#27272a] font-mono text-xs shrink-0">
                  {omniDetail.statPrimary && (
                    <div className="px-2 py-0.5 rounded bg-[#18181b] border border-[#27272a] text-zinc-200 font-medium">
                      {omniDetail.statPrimary}
                    </div>
                  )}
                  {omniDetail.statSecondary && (
                    <div className="px-2 py-0.5 rounded bg-[#18181b] border border-[#27272a] text-zinc-400">
                      {omniDetail.statSecondary}
                    </div>
                  )}
                </div>
              )}

              <div className="p-3 bg-[#09090b] rounded border border-[#27272a] text-xs text-zinc-300 leading-relaxed space-y-2 flex-1 overflow-y-auto">
                <p className="whitespace-pre-line">{omniDetail.desc}</p>
              </div>

              <div className="flex justify-between items-center pt-3 mt-3 border-t border-[#27272a] shrink-0">
                <button
                  type="button"
                  onClick={() => setOmniDetail(null)}
                  className="bg-[#27272a] hover:bg-[#3f3f46] text-zinc-200 border border-[#3f3f46] rounded px-3 py-1.5 text-xs transition-colors"
                >
                  Close
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setActiveSection(omniDetail.targetSection);
                    setOmniDetail(null);
                  }}
                  className="bg-zinc-100 hover:bg-white text-zinc-950 font-medium text-xs px-4 py-1.5 rounded flex items-center gap-1.5 transition-colors"
                >
                  <span>Go to {omniDetail.targetSection.toUpperCase()}</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  if (kind === 'rules') {
    return (
      <div className="space-y-6 animate-fade-in" id="section-rules">
        {!isSubTab && <CompendiumSubNav activeKind={kind} onSelect={(k) => setActiveSection(k)} />}

        {/* Title Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#27272a] pb-3">
          <div className="flex items-center gap-3">
            <img
              src={SECTION_ICONS.rules}
              alt="Runeterra Rules"
              className="w-10 h-10 rounded object-cover border border-[#27272a] shrink-0"
            />
            <div>
              <h2 className="font-semibold text-xl text-zinc-100">
                The Runeterra Rulebook & Game Mechanics
              </h2>
              <p className="text-xs text-zinc-400">
                Official guide to Hextech & Rune Weaving, Dynamic Mana, Active Defense & How Adventures in Runeterra differs from standard d20 TTRPGs.
              </p>
            </div>
          </div>

          <span className="px-2.5 py-1 bg-[#18181b] border border-[#27272a] rounded text-xs font-mono text-zinc-300 font-medium">
            System v3.8 &bull; Rules Reference
          </span>
        </div>

        {/* Chapter Navigation Tabs */}
        <div className="flex flex-wrap gap-1.5 border-b border-[#27272a] pb-2">
          {[
            { id: 'overview', label: '🌟 Runeterra vs Other TTRPGs', icon: Sparkles },
            { id: 'mana', label: '✨ Dynamic Mana Engine & Tiers', icon: Zap },
            { id: 'combat', label: '⚔️ Combat, Defense & Runic Socketing', icon: Swords },
            { id: 'world', label: '🪙 Currencies, Laws & World Fluctuations', icon: Coins },
          ].map((ch) => {
            const Icon = ch.icon;
            const isActive = activeRuleChapter === ch.id;
            return (
              <button
                key={ch.id}
                onClick={(e) => {
                  triggerBurst(e.clientX, e.clientY, { count: 5, spread: 20 });
                  setActiveRuleChapter(ch.id as any);
                }}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded text-xs transition-colors shrink-0 border ${
                  isActive
                    ? 'bg-[#27272a] text-zinc-100 font-semibold border-[#3f3f46]'
                    : 'bg-[#18181b] border-[#27272a] text-zinc-400 hover:text-white hover:bg-[#27272a] font-medium'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{ch.label}</span>
              </button>
            );
          })}
        </div>

        {/* CHAPTER 1: OVERVIEW & TTRPG DIFFERENCES */}
        {activeRuleChapter === 'overview' && (
          <div className="space-y-4 text-xs leading-relaxed text-[var(--parchment)] animate-fade-in">
            <div className="bg-[var(--bg-elev-2)] border-2 border-[var(--line-gold)] p-5 rounded-xl space-y-4 shadow-xl">
              <div className="border-b border-[var(--line)] pb-3">
                <h3 className="font-display font-bold text-lg text-[var(--gold-bright)] flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-[var(--gold)]" />
                  What Makes Adventures in Runeterra Unique Compared to Standard TTRPGs?
                </h3>
                <p className="text-xs text-[var(--parchment-dim)] mt-0.5">
                  Adventures in Runeterra moves away from rigid Vancian spell slots, static AC numbers, and generic fantasy tropes to deliver a tactical, living League of Legends tabletop world.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Comparison Card 1 */}
                <div className="p-4 bg-[var(--bg)] border border-[var(--line)] rounded-lg space-y-2">
                  <h4 className="font-display font-bold text-sm text-[var(--gold-bright)] flex items-center gap-2">
                    <Zap className="w-4 h-4 text-cyan-400" />
                    1. Fluid Mana Pool vs Vancian Spell Slots
                  </h4>
                  <p className="text-[var(--parchment-dim)] text-[11px] leading-relaxed">
                    <b>Other TTRPGs (D&D 5e / Pathfinder):</b> Mages memorize static spell slots (e.g. four 1st-level slots, three 2nd-level slots).
                  </p>
                  <p className="text-[var(--parchment)] text-[11px] leading-relaxed">
                    <b>Runeterra Engine:</b> All spellcasters possess a unified, fluid <b>Mana Pool</b>. You can spend 2 Mana on a quick Hextech barrier or pour 45 Mana into a cataclysmic World Rune blast. You control your spell budget freely!
                  </p>
                </div>

                {/* Comparison Card 2 */}
                <div className="p-4 bg-[var(--bg)] border border-[var(--line)] rounded-lg space-y-2">
                  <h4 className="font-display font-bold text-sm text-[var(--gold-bright)] flex items-center gap-2">
                    <Flame className="w-4 h-4 text-amber-400" />
                    2. Channeled Spell Exposure & Spell Tiers (0–10)
                  </h4>
                  <p className="text-[var(--parchment-dim)] text-[11px] leading-relaxed">
                    <b>Other TTRPGs:</b> High-level fireballs cast instantly on the player's turn with zero risk of interruption.
                  </p>
                  <p className="text-[var(--parchment)] text-[11px] leading-relaxed">
                    <b>Runeterra Engine:</b> Spells are ranked in 11 Tiers (Tier 0 to Tier 10). High-tier ultimates (Tier 4+) require 1 to 3 combat turns to channel. While chanting, enemies can target the caster to break concentration or trigger counter-weaves!
                  </p>
                </div>

                {/* Comparison Card 3 */}
                <div className="p-4 bg-[var(--bg)] border border-[var(--line)] rounded-lg space-y-2">
                  <h4 className="font-display font-bold text-sm text-[var(--gold-bright)] flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-rose-400" />
                    3. Arcane Overload / Mana Burn
                  </h4>
                  <p className="text-[var(--parchment-dim)] text-[11px] leading-relaxed">
                    <b>Other TTRPGs:</b> When out of spell slots, mages are rendered useless and forced to spam basic cantrips.
                  </p>
                  <p className="text-[var(--parchment)] text-[11px] leading-relaxed">
                    <b>Runeterra Engine:</b> In dire emergencies, casters can tap into <b>Arcane Overload</b> at 0 Mana by burning their own Maximum HP or taking Exhaustion, rolling on the Backfire Table for clutch game-saving casts!
                  </p>
                </div>

                {/* Comparison Card 4 */}
                <div className="p-4 bg-[var(--bg)] border border-[var(--line)] rounded-lg space-y-2">
                  <h4 className="font-display font-bold text-sm text-[var(--gold-bright)] flex items-center gap-2">
                    <Shield className="w-4 h-4 text-emerald-400" />
                    4. Active Shield Block & Flat Damage Reduction
                  </h4>
                  <p className="text-[var(--parchment-dim)] text-[11px] leading-relaxed">
                    <b>Other TTRPGs:</b> Armor Class (AC) is a passive binary check (either hits or misses).
                  </p>
                  <p className="text-[var(--parchment)] text-[11px] leading-relaxed">
                    <b>Runeterra Engine:</b> Heavy armor provides flat <b>Damage Reduction (DR)</b> against physical impacts. Shields grant the <b>Active Block Reaction</b>, letting vanguards roll 1d8 + STR to absorb incoming strikes!
                  </p>
                </div>

                {/* Comparison Card 5 */}
                <div className="p-4 bg-[var(--bg)] border border-[var(--line)] rounded-lg space-y-2">
                  <h4 className="font-display font-bold text-sm text-[var(--gold-bright)] flex items-center gap-2">
                    <Coins className="w-4 h-4 text-yellow-400" />
                    5. Multi-Currency Regional Economics
                  </h4>
                  <p className="text-[var(--parchment-dim)] text-[11px] leading-relaxed">
                    <b>Other TTRPGs:</b> Gold coins are universally accepted everywhere across all planes.
                  </p>
                  <p className="text-[var(--parchment)] text-[11px] leading-relaxed">
                    <b>Runeterra Engine:</b> Piltover mints Gold Gears and trades Hex Crystals, Bilgewater docks run on Silver Serpents, Zaun Sump alleys accept Bronze Cogs, and Noxian warbands demand Iron Marks!
                  </p>
                </div>

                {/* Comparison Card 6 */}
                <div className="p-4 bg-[var(--bg)] border border-[var(--line)] rounded-lg space-y-2">
                  <h4 className="font-display font-bold text-sm text-[var(--gold-bright)] flex items-center gap-2">
                    <Compass className="w-4 h-4 text-purple-400" />
                    6. Living Dynamic Cities & Sojourn Perks
                  </h4>
                  <p className="text-[var(--parchment-dim)] text-[11px] leading-relaxed">
                    <b>Other TTRPGs:</b> Towns are static backdrop locations for buying potions.
                  </p>
                  <p className="text-[var(--parchment)] text-[11px] leading-relaxed">
                    <b>Runeterra Engine:</b> City crime rates and danger levels fluctuate dynamically. Resting in different regions unlocks unique <b>Sojourn Perks</b> (e.g. Freljord Hearth-Home grants +10 Temp HP and Cold Resistance).
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* CHAPTER 2: DYNAMIC MANA & SPELL TIERS */}
        {activeRuleChapter === 'mana' && (
          <div className="space-y-4 text-xs leading-relaxed text-[var(--parchment)] animate-fade-in">
            <div className="bg-[var(--bg-elev-2)] border-2 border-[var(--line-gold)] p-5 rounded-xl space-y-5 shadow-xl">
              <div className="border-b border-[var(--line)] pb-3">
                <h3 className="font-display font-bold text-lg text-[var(--gold-bright)] flex items-center gap-2">
                  <Zap className="w-5 h-5 text-cyan-400" />
                  The Arcane Mana Engine & Spellcasting Rules
                </h3>
                <p className="text-xs text-[var(--parchment-dim)] mt-0.5">
                  How spellcasting, mana pools, spell tiers, channeling exposure, and arcane overload function.
                </p>
              </div>

              {/* Mana Calculation Box */}
              <div className="p-4 bg-[var(--bg)] border border-cyan-500/40 rounded-xl space-y-2">
                <h4 className="font-mono text-xs uppercase text-cyan-300 font-bold flex items-center gap-1.5">
                  ✨ Character Max Mana Formula
                </h4>
                <div className="p-3 bg-cyan-950/40 border border-cyan-500/30 rounded-lg text-center font-mono text-sm text-cyan-200">
                  Max Mana = (Base Class Mana + Spellcasting Ability Mod) &times; Character Level
                </div>
                <ul className="list-disc pl-5 text-[11px] text-[var(--parchment-dim)] space-y-1">
                  <li><b>Spellcasting Ability Modifiers:</b> Intelligence (Wizard/Artificer), Wisdom (Cleric/Druid), or Charisma (Sorcerer/Warlock/Bard).</li>
                  <li><b>Short Rest Recovery:</b> Restores 50% of Maximum Mana.</li>
                  <li><b>Long Rest Recovery:</b> Restores 100% Maximum Mana and removes 1 level of Exhaustion.</li>
                </ul>
              </div>

              {/* Spell Tiers & Channeling Table */}
              <div className="space-y-2">
                <h4 className="font-display font-bold text-sm text-[var(--gold-bright)]">
                  Spell Tiers, Mana Costs & Channeling Exposure
                </h4>

                <div className="overflow-x-auto border border-[var(--line)] rounded-lg">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[var(--bg)] text-[var(--gold)] font-mono text-[10px] uppercase border-b border-[var(--line)]">
                      <tr>
                        <th className="p-2.5">Spell Tier</th>
                        <th className="p-2.5">Mana Cost</th>
                        <th className="p-2.5">Channel Time</th>
                        <th className="p-2.5">Tactical Exposure & Notes</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--line)] text-[11px]">
                      <tr className="hover:bg-[var(--bg)]/50">
                        <td className="p-2.5 font-bold text-emerald-400">Tier 0 (Cantrips)</td>
                        <td className="p-2.5 font-mono">0 Mana</td>
                        <td className="p-2.5 font-mono">Instant (0 Turns)</td>
                        <td className="p-2.5 text-[var(--parchment-dim)]">Free, unlimited weaves with zero exposure.</td>
                      </tr>
                      <tr className="hover:bg-[var(--bg)]/50">
                        <td className="p-2.5 font-bold text-cyan-400">Tier 1 &ndash; 3 (Minor Weaves)</td>
                        <td className="p-2.5 font-mono">3 &ndash; 10 Mana</td>
                        <td className="p-2.5 font-mono">Instant to 1 Turn</td>
                        <td className="p-2.5 text-[var(--parchment-dim)]">Standard combat spells. Fast execution.</td>
                      </tr>
                      <tr className="hover:bg-[var(--bg)]/50">
                        <td className="p-2.5 font-bold text-amber-400">Tier 4 &ndash; 6 (High Sorcery)</td>
                        <td className="p-2.5 font-mono">15 &ndash; 28 Mana</td>
                        <td className="p-2.5 font-mono">1 Combat Turn</td>
                        <td className="p-2.5 text-[var(--parchment-dim)]">Requires 1 turn channeling. Enemy hits provoke Concentration Checks.</td>
                      </tr>
                      <tr className="hover:bg-[var(--bg)]/50">
                        <td className="p-2.5 font-bold text-rose-400">Tier 7 &ndash; 9 (Master Eldritch)</td>
                        <td className="p-2.5 font-mono">32 &ndash; 55 Mana</td>
                        <td className="p-2.5 font-mono">2 Combat Turns</td>
                        <td className="p-2.5 text-[var(--parchment-dim)]">Cataclysmic area spells. Vulnerable to interrupt attacks while chanting.</td>
                      </tr>
                      <tr className="hover:bg-[var(--bg)]/50">
                        <td className="p-2.5 font-bold text-purple-400">Tier 10 (Apex Wonders)</td>
                        <td className="p-2.5 font-mono">75+ Mana</td>
                        <td className="p-2.5 font-mono">3 Combat Turns</td>
                        <td className="p-2.5 text-[var(--parchment-dim)]">Unlocked only by top Magic Academy graduates or legendary spellbooks.</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Arcane Overload Risk Table */}
              <div className="p-4 bg-rose-950/30 border border-rose-500/40 rounded-xl space-y-2">
                <h4 className="font-mono text-xs uppercase text-rose-300 font-bold flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4 text-rose-400" />
                  Arcane Overload / Mana Burn Rules (Casting at 0 Mana)
                </h4>
                <p className="text-[11px] text-rose-100/90 leading-relaxed">
                  When a spellcaster reaches 0 Mana, they can choose to force a spell cast by rolling a <b>d20 + Arcane Modifier</b> on the Overload Table:
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px] pt-1">
                  <div className="p-2.5 bg-[var(--bg)] border border-rose-500/50 rounded-lg">
                    <strong className="text-rose-400 block font-mono">d20 Roll 1 &ndash; 5: Backfire</strong>
                    <span className="text-[var(--parchment-dim)]">Spell casts, but caster takes 1d10 Force damage per spell tier and is Stunned for 1 turn.</span>
                  </div>

                  <div className="p-2.5 bg-[var(--bg)] border border-amber-500/50 rounded-lg">
                    <strong className="text-amber-400 block font-mono">d20 Roll 6 &ndash; 15: Mana Burn</strong>
                    <span className="text-[var(--parchment-dim)]">Spell casts successfully; caster loses HP equal to 2x the spell tier cost.</span>
                  </div>

                  <div className="p-2.5 bg-[var(--bg)] border border-emerald-500/50 rounded-lg">
                    <strong className="text-emerald-400 block font-mono">d20 Roll 16 &ndash; 20: Arcane Triumph</strong>
                    <span className="text-[var(--parchment-dim)]">Spell casts flawlessly with 0 HP loss and grants +2 AC until next turn!</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* CHAPTER 3: COMBAT, DEFENSE & RUNIC SOCKETS */}
        {activeRuleChapter === 'combat' && (
          <div className="space-y-4 text-xs leading-relaxed text-[var(--parchment)] animate-fade-in">
            <div className="bg-[var(--bg-elev-2)] border-2 border-[var(--line-gold)] p-5 rounded-xl space-y-5 shadow-xl">
              <div className="border-b border-[var(--line)] pb-3">
                <h3 className="font-display font-bold text-lg text-[var(--gold-bright)] flex items-center gap-2">
                  <Swords className="w-5 h-5 text-[var(--gold)]" />
                  Tactical Combat, Active Defense & Runic Sockets
                </h3>
                <p className="text-xs text-[var(--parchment-dim)] mt-0.5">
                  How action economy, damage reduction, shield blocks, and runic socketing function in Runeterra.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Action Economy */}
                <div className="p-4 bg-[var(--bg)] border border-[var(--line)] rounded-xl space-y-2">
                  <h4 className="font-display font-bold text-sm text-[var(--gold-bright)] flex items-center gap-1.5">
                    <Layers className="w-4 h-4 text-amber-400" /> Action Economy Per Turn
                  </h4>
                  <ul className="list-disc pl-4 space-y-1 text-[11px] text-[var(--parchment-dim)]">
                    <li><b>Standard Action:</b> Attack with weapon, cast spell weave, use item, or channel magic.</li>
                    <li><b>Bonus Action:</b> Off-hand attack, quick potion drink, or class feature trigger.</li>
                    <li><b>Reaction:</b> Opportunity attack, Active Shield Block, or Counter-Spell weave.</li>
                    <li><b>Movement:</b> Base speed (typically 30ft or 6 squares).</li>
                  </ul>
                </div>

                {/* Armor & Damage Reduction */}
                <div className="p-4 bg-[var(--bg)] border border-[var(--line)] rounded-xl space-y-2">
                  <h4 className="font-display font-bold text-sm text-[var(--gold-bright)] flex items-center gap-1.5">
                    <Shield className="w-4 h-4 text-emerald-400" /> Armor Classes & Damage Reduction (DR)
                  </h4>
                  <ul className="list-disc pl-4 space-y-1 text-[11px] text-[var(--parchment-dim)]">
                    <li><b>Light Armor:</b> 11-12 AC + Full Dexterity Modifier. High mobility.</li>
                    <li><b>Medium Armor:</b> 13-15 AC + Dexterity Modifier (max +2). Balanced.</li>
                    <li><b>Heavy Armor:</b> 16-18 Fixed AC + <b>+2 Flat Damage Reduction (DR)</b> against physical hits! Stealth Disadvantage.</li>
                    <li><b>Shields:</b> +2 AC + unlocks the <b>Active Shield Block</b> reaction.</li>
                  </ul>
                </div>
              </div>

              {/* Runic Forging Feature Highlight */}
              <div className="p-4 bg-gradient-to-r from-amber-950/40 via-[var(--bg)] to-purple-950/40 border-2 border-[var(--gold)]/60 rounded-xl space-y-2">
                <h4 className="font-display font-bold text-sm text-[var(--gold-bright)] flex items-center gap-2">
                  ⚒️ The Runic Forge Socketing System
                </h4>
                <p className="text-[11px] text-[var(--parchment)] leading-relaxed">
                  Every weapon, shield, and artifact in Runeterra can be taken to a <b>Hextech & Runic Forge</b> to carve sockets and embed elemental runes:
                </p>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] pt-1">
                  <div className="p-2 bg-[var(--bg)] border border-amber-500/40 rounded text-amber-200">
                    🔥 <b>Ignis Rune:</b> +1d6 Fire damage & ignites target.
                  </div>
                  <div className="p-2 bg-[var(--bg)] border border-cyan-500/40 rounded text-cyan-200">
                    ❄️ <b>Glacies Rune:</b> +1d6 Frost damage & reduces target speed by 10ft.
                  </div>
                  <div className="p-2 bg-[var(--bg)] border border-yellow-500/40 rounded text-yellow-200">
                    ⚡ <b>Fulgur Rune:</b> +1d6 Lightning damage & arc to nearby enemy.
                  </div>
                  <div className="p-2 bg-[var(--bg)] border border-purple-500/40 rounded text-purple-200">
                    💀 <b>Umbra Rune:</b> +1d6 Necrotic damage & lifesteal 50%.
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* CHAPTER 4: CURRENCIES, LAWS & WORLD FLUCTUATIONS */}
        {activeRuleChapter === 'world' && (
          <div className="space-y-4 text-xs leading-relaxed text-[var(--parchment)] animate-fade-in">
            <div className="bg-[var(--bg-elev-2)] border-2 border-[var(--line-gold)] p-5 rounded-xl space-y-5 shadow-xl">
              <div className="border-b border-[var(--line)] pb-3">
                <h3 className="font-display font-bold text-lg text-[var(--gold-bright)] flex items-center gap-2">
                  <Coins className="w-5 h-5 text-yellow-400" />
                  Currencies, Territory Laws & Living World Fluctuations
                </h3>
                <p className="text-xs text-[var(--parchment-dim)] mt-0.5">
                  How multi-currency economies, territory decrees, and fluctuating city crime rates operate.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Currencies Breakdown */}
                <div className="p-4 bg-[var(--bg)] border border-[var(--line)] rounded-xl space-y-2">
                  <h4 className="font-display font-bold text-sm text-[var(--gold-bright)] flex items-center gap-1.5">
                    ⚙️ Runeterra Currencies
                  </h4>
                  <ul className="list-disc pl-4 space-y-1.5 text-[11px] text-[var(--parchment-dim)]">
                    <li><b>Gold Gears (GG):</b> Piltover & Runeterra standard gold coinage (1 GG = 10 Silver Serpents).</li>
                    <li><b>Silver Serpents (SS):</b> Bilgewater & coastal port currency prized by sea-hunters and dock brokers.</li>
                    <li><b>Bronze Cogs (BC):</b> Zaun Sump & common trade scrip (100 BC = 1 GG).</li>
                    <li><b>Hex Crystals & Noxian Marks:</b> High-value Piltover arcane shards (50 GG) and Noxus imperial iron marks (5 GG).</li>
                  </ul>
                </div>

                {/* City Crime & Danger Fluctuations */}
                <div className="p-4 bg-[var(--bg)] border border-[var(--line)] rounded-xl space-y-2">
                  <h4 className="font-display font-bold text-sm text-[var(--gold-bright)] flex items-center gap-1.5">
                    🗡️ Fluctuating Crime & Danger Status
                  </h4>
                  <ul className="list-disc pl-4 space-y-1.5 text-[11px] text-[var(--parchment-dim)]">
                    <li><b>Underworld Crime Rate:</b> Shifted manually by the DM or via the <b>"🎲 Fluctuate World Status"</b> button on the Gazetteer tab!</li>
                    <li><b>High / Anarchic Crime Impact:</b> Merchant prices increase by up to +40%, guards require bribes, but contraband black markets become available.</li>
                    <li><b>Safe / Low Crime Impact:</b> Cheaper inn lodgings, active town watch protection, and reliable trade routes.</li>
                  </ul>
                </div>
              </div>

              {/* Territory Laws Box */}
              <div className="p-4 bg-[var(--bg)] border border-[var(--line-gold)] rounded-xl space-y-2">
                <h4 className="font-display font-bold text-sm text-[var(--gold-bright)] flex items-center gap-2">
                  <Scale className="w-4 h-4 text-[var(--gold)]" />
                  Territory Laws & Regional Decrees
                </h4>
                <p className="text-[11px] text-[var(--parchment)] leading-relaxed">
                  Every region enforces unique legal decrees listed in the <b>Codex of Territory Laws</b> on the Gazetteer tab:
                </p>
                <ul className="list-disc pl-5 text-[11px] text-[var(--parchment-dim)] space-y-1">
                  <li><b>Great City of Demacia:</b> Casting unregistered arcane magic inside city walls triggers immediate Mageseeker arrest or petricite suppression.</li>
                  <li><b>Piltover (Sun Gates):</b> Exporting unstable Hex-crystals without a Council Seal results in total cargo seizure.</li>
                  <li><b>Immortal Bastion (Noxus):</b> Refusing a lawful Reckoning challenge brings dishonor and a 500 GG fine.</li>
                </ul>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // Equipment sub-tabs selector
  if (kind === 'equipment') {
    const fallenRelicCount = (campaign.partyTrophies || []).filter((t) => t.status === 'for_sale_in_shop').length;
    const eqTabs = [
      { id: 'weapons', label: '⚔️ Weapons' },
      { id: 'items', label: '🛡️ Armor & Gear' },
      { id: 'potions', label: '🧪 Potions & Shimmer' },
      { id: 'clothing', label: '👘 Attire' },
      { id: 'jewelry', label: '💍 Relics & Jewelry' },
      { id: 'containers', label: '🎒 Bags & Satchels' },
      { id: 'books', label: '📖 World Books' },
      { id: 'animals', label: '🐎 Mounts & Pets' },
      { id: 'vehicles', label: '⛵ Airships & Vessels' },
      { id: 'fallen_trophies', label: `🏆 Fallen Relics${fallenRelicCount > 0 ? ` (${fallenRelicCount})` : ''}` },
    ];

    return (
      <div className="space-y-4 animate-fade-in" id="section-equipment">
        {!isSubTab && <CompendiumSubNav activeKind={kind} onSelect={(k) => setActiveSection(k)} />}

        <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
          <div className="flex items-center gap-3">
            <img
              src={SECTION_ICONS.equipment}
              alt="Equipment"
              className="w-10 h-10 rounded object-cover border border-[#c89b3c]/50 shrink-0"
            />
            <div>
              <h2 className="font-display font-bold text-lg text-[#f0e6d2]">Runeterra Armory, Items &amp; Vehicles</h2>
              <p className="text-xs text-[#a0b0c8]">
                Click any item for full art &amp; live combat stats. {dmUnlocked ? 'Admin Mode active: upload custom artwork directly onto any item.' : 'Equip gear on your character sheet to gain live AC, MR, HP, AP & Attack bonuses.'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setActiveSection('trophies')}
              className="px-3 py-1.5 bg-[#091428] hover:bg-[#102340] text-amber-200 border border-[#c89b3c]/50 text-xs font-medium rounded flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <span>🏆 Trophy Room</span>
            </button>
            <button
              onClick={() => setActiveSection('loot')}
              className="px-3 py-1.5 bg-[#091428] hover:bg-[#102340] text-[#f0e6d2] border border-[#c89b3c]/60 text-xs font-medium rounded flex items-center gap-2 transition-colors hextech-sheen cursor-pointer"
            >
              <span>🎁 Chest &amp; Loot Generator</span>
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5 border-b border-[#1e3550] pb-2">
          {eqTabs.map((t) => (
            <button
              key={t.id}
              onClick={() => setActiveEquipmentTab(t.id)}
              className={`px-3 py-1.5 rounded text-xs transition-colors border whitespace-nowrap cursor-pointer ${
                activeEquipmentTab === t.id
                  ? 'bg-[#0f223d] text-[#0ac8b9] border-[#0ac8b9]/70 font-semibold shadow-[0_0_10px_rgba(10,200,185,0.2)]'
                  : 'bg-[#010a13]/85 text-[#a0b0c8] hover:text-[#f0e6d2] hover:bg-[#091428] border-[#1e3550] font-medium'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <CompendiumTab kind={activeEquipmentTab} isSubTab={true} />
      </div>
    );
  }

  // Fallen Hero Trophies Shop (trophies sent here automatically when a champion falls in battle)
  if (kind === 'fallen_trophies') {
    const shopTrophies = (campaign.partyTrophies || []).filter((t) => t.status === 'for_sale_in_shop');
    const selectedBuyerId = trophyShopBuyerId || characters[0]?.id || '';
    const buyer = characters.find((c) => c.id === selectedBuyerId) || characters[0];

    const handlePurchaseFallenTrophy = async (trophyId: string) => {
      const trophy = shopTrophies.find((t) => t.id === trophyId);
      if (!trophy || !buyer) return;
      const price = trophy.shopPriceGold || 120;
      const buyerGold = buyer.wallet?.goldGears || 0;
      if (buyerGold < price) {
        showToast(`${buyer.name} needs ${price} GG (currently has ${buyerGold} GG).`);
        return;
      }

      const updatedBuyer: Character = {
        ...buyer,
        wallet: {
          ...(buyer.wallet || { goldGears: 0, silverSerpents: 0, bronzeCogs: 0, hexCrystals: 0, noxianMarks: 0 }),
          goldGears: buyerGold - price,
        },
        ledger: [
          {
            id: `tx_${Date.now()}`,
            date: new Date().toLocaleDateString(),
            direction: 'spend' as const,
            amount: price,
            currency: 'goldGears' as const,
            note: `Bought Fallen Relic: ${trophy.name} (Slain by ${trophy.slainByCharacterName})`,
          },
          ...(buyer.ledger || []),
        ],
      };

      const nextTrophies = (campaign.partyTrophies || []).map((t) =>
        t.id === trophy.id
          ? {
              ...t,
              status: 'claimed' as const,
              ownerCharacterId: buyer.id,
              displayedOnSheet: true,
            }
          : t
      );

      await saveCharacter(updatedBuyer);
      await saveCampaign({ ...campaign, partyTrophies: nextTrophies });
      showToast(`${buyer.name} acquired "${trophy.name}" (permanently engraved: Slain by ${trophy.slainByCharacterName})!`);
    };

    return (
      <div className="space-y-4 animate-fade-in">
        <div className="hextech-panel p-4 flex flex-wrap items-center justify-between gap-3 border-amber-500/40">
          <div>
            <h3 className="font-display font-bold text-base text-[#f0e6d2]">
              🏆 Fallen Heroes&apos; Relic Exchange
            </h3>
            <p className="text-xs text-[#a0b0c8] mt-0.5">
              When a champion dies, their boss trophies arrive here for any adventurer to buy. Each trophy permanently bears the name of the original hero who slayed the beast.
            </p>
          </div>
          {characters.length > 0 && (
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-mono text-[#a0b0c8]">Buying as:</span>
              <select
                value={selectedBuyerId}
                onChange={(e) => setTrophyShopBuyerId(e.target.value)}
                className="bg-[#010a13] border border-[#785a28]/60 rounded px-2.5 py-1.5 text-xs text-[#f0e6d2] focus:outline-none focus:border-[#c89b3c]"
              >
                {characters.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.wallet?.goldGears || 0} GG)
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {shopTrophies.length === 0 ? (
          <div className="hextech-panel p-10 text-center space-y-2 border-dashed border-[#785a28]/40">
            <div className="text-3xl">🏆</div>
            <p className="font-display font-bold text-sm text-[#f0e6d2]">No Fallen Relics in Stock</p>
            <p className="text-xs text-[#a0b0c8] max-w-md mx-auto">
              All party boss trophies remain in the hands of living champions. If a hero falls in combat, their trophies will automatically appear here for sale.
            </p>
            <button
              type="button"
              onClick={() => setActiveSection('trophies')}
              className="mt-2 px-3 py-1.5 rounded bg-[#091428] border border-[#c89b3c]/60 text-xs font-semibold text-amber-200 hover:bg-[#102340] cursor-pointer"
            >
              Open Party Trophy Room →
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {shopTrophies.map((trophy) => (
              <div
                key={trophy.id}
                className="hextech-panel p-4 border-amber-500/45 flex flex-col justify-between gap-3"
              >
                <div className="space-y-2">
                  <div className="flex items-start gap-3">
                    <div className="w-11 h-11 rounded-lg bg-[#010a13] border border-[#c89b3c]/60 flex items-center justify-center text-2xl shrink-0">
                      {trophy.icon}
                    </div>
                    <div className="min-w-0 flex-1">
                      <h4 className="font-display font-bold text-sm text-[#f0e6d2] truncate">{trophy.name}</h4>
                      <p className="text-[11px] text-[#a0b0c8] truncate">
                        {trophy.bossName} · {trophy.dateDefeated}
                      </p>
                    </div>
                  </div>

                  {/* Permanent Engraved Provenance */}
                  <div className="px-2.5 py-2 rounded bg-[#010a13]/90 border border-[#c89b3c]/40 text-xs space-y-1">
                    <div className="font-mono text-[10px] uppercase tracking-wider text-amber-300 font-bold">
                      Engraved Provenance
                    </div>
                    <p className="text-[#f0e6d2]">
                      Slain by <strong className="text-amber-300">{trophy.slainByCharacterName}</strong>
                    </p>
                    {trophy.fallenOwnerName && (
                      <p className="text-[11px] text-rose-300/90">
                        Recovered after the fall of {trophy.fallenOwnerName}
                      </p>
                    )}
                  </div>

                  <p className="text-xs text-[#c7d3e3] leading-relaxed">{trophy.buffDescription}</p>
                  <div className="text-[11px] text-[#0ac8b9] font-medium">
                    Party Buff: {trophy.buffName} — {trophy.buffStatSummary}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#1e3550]">
                  <span className="font-display font-bold text-base text-amber-300 tabular-nums">
                    {(trophy.shopPriceGold || 120).toLocaleString()} GG
                  </span>
                  <button
                    type="button"
                    onClick={() => handlePurchaseFallenTrophy(trophy.id)}
                    disabled={!buyer}
                    className="hextech-btn-gold px-3 py-1.5 text-xs font-bold cursor-pointer disabled:opacity-40"
                  >
                    Buy for {buyer?.name || 'Hero'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  // Determine current list
  let dataList: any[] = [];
  if (kind === 'races') dataList = races;
  else if (kind === 'classes') dataList = classes;
  else if (kind === 'spells') dataList = spells;
  else if (kind === 'schools') dataList = schools;
  else if (kind === 'weapons') dataList = weapons;
  else if (kind === 'potions') dataList = potions;
  else if (kind === 'items') dataList = items;
  else if (kind === 'clothing') dataList = clothingData;
  else if (kind === 'jewelry') dataList = jewelryData;
  else if (kind === 'containers') dataList = containersData;
  else if (kind === 'books') dataList = books;
  else if (kind === 'jobs') dataList = jobs;
  else if (kind === 'lore') dataList = lore;
  else if (kind === 'monsters') dataList = monsters;
  else if (kind === 'religions') dataList = religions || [];
  else if (kind === 'animals') dataList = ANIMALS_CATALOG;
  else if (kind === 'vehicles') dataList = VEHICLES_CATALOG;

  const isEquipmentKind = ['weapons', 'potions', 'items', 'clothing', 'jewelry', 'containers', 'animals', 'vehicles'].includes(kind);

  const triggerInlineArtUpload = (itemName: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const key = normalizeItemImageKey(itemName);
    if (!key) return;
    pendingUploadTargetRef.current = { key, name: itemName };
    inlineFileInputRef.current?.click();
  };

  const handleInlineArtChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    const target = pendingUploadTargetRef.current;
    e.target.value = '';
    if (!file || !target) return;
    setUploadingItemKey(target.key);
    try {
      const dataUrl = await compressImageFileToDataUrl(file, 440, 0.82);
      await saveItemImage(target.key, target.name, dataUrl);
      showToast(`Uploaded custom artwork for ${target.name}!`);
    } catch (err: any) {
      showToast(err?.message || 'Could not upload item artwork.');
    } finally {
      setUploadingItemKey(null);
      pendingUploadTargetRef.current = null;
    }
  };

  // Filter list
  const filteredList = dataList.filter((item) => {
    const term = searchTerm.toLowerCase();
    const nameMatch = (item.name || item.title || '').toLowerCase().includes(term);
    const descMatch = (item.desc || item.description || item.content || item.traits || item.dogma || item.god || item.effect || '').toLowerCase().includes(term);
    const schoolMatch = kind === 'spells' && (selectedSchool === 'All' || item.school?.includes(selectedSchool));
    const monsterMatch = kind === 'monsters' && (selectedMonsterCategory === 'All' || item.category === selectedMonsterCategory);
    const godMatch = kind === 'religions' && (selectedGod === 'All' || (item.god || '').toLowerCase().includes(selectedGod.toLowerCase()));
    const jobMatch = kind === 'jobs' && (selectedJobCategory === 'All' || item.category === selectedJobCategory);
    const itemCatMatch = kind === 'items' && (selectedItemSubCat === 'All' || (item.category || '').toLowerCase() === selectedItemSubCat.toLowerCase());

    return (nameMatch || descMatch) &&
      (kind !== 'spells' || schoolMatch) &&
      (kind !== 'monsters' || monsterMatch) &&
      (kind !== 'religions' || godMatch) &&
      (kind !== 'jobs' || jobMatch) &&
      (kind !== 'items' || itemCatMatch);
  });

  const handleSwearDevotion = async (religion: any, characterId: string, e: React.MouseEvent) => {
    if (!characterId) {
      showToast('Please select an adventurer to swear devotion!');
      return;
    }
    const charIndex = characters.findIndex(c => c.id === characterId);
    if (charIndex < 0) return;

    const updatedChar: Character = {
      ...characters[charIndex],
      deity: religion.god,
      religion: religion.name
    };

    await saveCharacter(updatedChar);
    triggerBurst(e.clientX, e.clientY, { count: 12, colors: ['#e0b578', '#38bdf8', '#f59e0b'] });
    showToast(`Sworn! ${updatedChar.name} is now a devout follower of ${religion.name}!`);
  };

  const handleBuyAsset = async (asset: any, charId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const targetChar = characters.find(c => c.id === charId);
    if (!targetChar) {
      showToast('Please select a hero adventurer to purchase this asset!');
      return;
    }
    const res = purchaseAssetForCharacter(targetChar, asset);
    if (!res.success) {
      showToast(res.message);
      return;
    }
    await saveCharacter(res.updatedChar);
    showToast(res.message);
    triggerBurst(e.clientX, e.clientY, { count: 18, spread: 35 });
  };

  const handleCreateHomebrew = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newItemName.trim()) return;

    const newItem = {
      id: Math.random().toString(36).substring(2, 9),
      name: newItemName,
      title: newItemName,
      desc: newItemDesc,
      content: newItemDesc,
    };

    await saveCompendiumItem(kind, newItem);
    setNewItemName('');
    setNewItemDesc('');
    setShowAddModal(false);
    showToast(`Homebrew ${newItemName} added to compendium`);
  };

  return (
    <div className="space-y-4 animate-fade-in" id={`section-${kind}`}>
      {!isSubTab && <CompendiumSubNav activeKind={kind} onSelect={(k) => setActiveSection(k)} />}

      <div className="flex flex-wrap justify-between items-center gap-3">
        <div className="flex items-center gap-3">
          {SECTION_ICONS[kind] ? (
            <img
              src={SECTION_ICONS[kind]}
              alt={kind}
              className="w-10 h-10 rounded object-cover border border-[#27272a] shrink-0"
            />
          ) : (
            <span className="w-3.5 h-3.5 border border-zinc-500 transform rotate-45 shrink-0"></span>
          )}
          <div>
            <h2 className="font-semibold text-lg text-zinc-100 capitalize">
              {kind === 'lore' ? 'World Lore' : kind === 'schools' ? 'Magic Schools' : kind === 'jobs' ? 'Notice Board' : kind === 'religions' ? 'Pantheon & Religions' : kind === 'animals' ? 'Livestock & Mounts Market' : kind === 'vehicles' ? 'Vehicles, Carriages & Shipwright' : `${kind} Compendium`}
            </h2>
            <p className="text-xs text-zinc-400">
              {kind === 'races' && 'Origins, ancestral traits, and world lineage'}
              {kind === 'classes' && 'Martial, divine, and arcane character archetypes'}
              {kind === 'spells' && 'Grimoire of spells across 11 arcane tiers'}
              {kind === 'schools' && 'The arcane traditions and magical paths of Runeterra'}
              {kind === 'lore' && 'Chronicles, histories, and secrets of Runeterra'}
              {kind === 'religions' && 'Pantheon of deities, doctrines, and sacred tenets'}
              {kind === 'jobs' && 'Available bounties, guild contracts & downtime professions'}
              {kind === 'animals' && 'Domestic livestock, work beasts, and war mounts for party purchase and home stabling'}
              {kind === 'vehicles' && 'Overland carriages, freight wagons, rowboats, caravels, and warships for road & ocean voyages'}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {kind === 'books' && (
            <button
              type="button"
              onClick={() => {
                setEditingBookForWriter(null);
                setShowBookWriter(true);
              }}
              className="bg-amber-600/30 hover:bg-amber-600/50 text-amber-200 border border-amber-500/50 text-xs font-semibold py-1.5 px-3 rounded flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>+ Write World Book (Admin)</span>
            </button>
          )}
          <button
            onClick={() => setShowAddModal(true)}
            className="bg-[#27272a] hover:bg-[#3f3f46] text-zinc-100 border border-[#3f3f46] text-xs font-medium py-1.5 px-3 rounded flex items-center gap-1 transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Homebrew {kind.slice(0, -1)}</span>
          </button>
        </div>
      </div>

      {/* Shared Hidden File Input for Inline Admin Item Art Uploads */}
      <input
        ref={inlineFileInputRef}
        type="file"
        accept="image/*"
        onChange={handleInlineArtChange}
        className="hidden"
      />

      {/* Search Input */}
      <div className="relative">
        <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-2.5" />
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder={`Search ${kind}...`}
          className="w-full bg-[#09090b] border border-[#27272a] text-zinc-100 pl-9 pr-3 py-2 rounded-md text-xs focus:border-zinc-500 focus:outline-none"
        />
      </div>

      {/* Equipment Item Sub-Category Filters */}
      {kind === 'items' && (
        <div className="flex flex-wrap items-center gap-1.5">
          {['All', 'Armor', 'Shield', 'Wondrous', 'Tool', 'Gear', 'Consumable'].map((subCat) => (
            <button
              key={subCat}
              type="button"
              onClick={() => setSelectedItemSubCat(subCat)}
              className={`px-2.5 py-1 text-[11px] rounded border transition-colors cursor-pointer ${
                selectedItemSubCat === subCat
                  ? 'bg-[#c89b3c] text-[#010a13] font-bold border-[#c89b3c]'
                  : 'bg-[#091428] text-[#a0b0c8] border-[#1e3550] hover:border-[#c89b3c]/60 hover:text-[#f0e6d2]'
              }`}
            >
              {subCat}
            </button>
          ))}
        </div>
      )}

      {/* Spell School Filters */}
      {kind === 'spells' && (
        <div className="flex flex-wrap gap-1.5">
          {['All', 'Hextech', 'Chemtech', 'Elemental/Ixtali', 'Spirit/Ionian', 'Celestial/Targonian', 'Hemomancy/Noxian', 'Shadow/Black Mist', 'Void', 'Petricite/Anti-Magic', 'Rune Magic'].map((sc) => (
            <button
              key={sc}
              onClick={() => setSelectedSchool(sc)}
              className={`px-2.5 py-1 text-[11px] rounded border transition-colors ${
                selectedSchool === sc
                  ? 'bg-[var(--gold)] text-[var(--ink)] font-bold border-[var(--gold)]'
                  : 'bg-[var(--bg-elev)] text-[var(--parchment-dim)] border-[var(--line)]'
              }`}
            >
              {sc}
            </button>
          ))}
        </div>
      )}

      {/* Monster Category Filters */}
      {kind === 'monsters' && (
        <div className="flex flex-wrap gap-1.5">
          {['All', 'Beast', 'Animal', 'Undead', 'Aberration', 'Monstrosity', 'Dragon', 'Construct', 'Elemental', 'Plant', 'Fiend', 'Humanoid'].map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedMonsterCategory(cat)}
              className={`px-2.5 py-1 text-[11px] rounded border transition-colors ${
                selectedMonsterCategory === cat
                  ? 'bg-[var(--gold)] text-[var(--ink)] font-bold border-[var(--gold)]'
                  : 'bg-[var(--bg-elev)] text-[var(--parchment-dim)] border-[var(--line)]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      )}

      {/* Religions God Filters */}
      {kind === 'religions' && (
        <div className="space-y-2">
          <p className="text-xs text-[var(--parchment-dim)] italic">
            ⛩️ Runeterra is home to rival celestial orders, spirit faiths, and technocratic creeds—from the Solari and Lunari of Mount Targon to the Buhru priesthood of Bilgewater.
          </p>
          <div className="flex flex-wrap gap-1.5">
            {['All', 'Aspect of the Sun', 'Aspect of the Moon', 'Nagakabouros', 'Freljordian Spirit Gods', 'Kindred', 'Janna', 'Hexcore', 'Spirit of Ionia', 'Sun Disc', 'Void'].map((god) => (
              <button
                key={god}
                onClick={() => setSelectedGod(god)}
                className={`px-3 py-1 text-xs rounded border font-display transition-colors ${
                  selectedGod === god
                    ? 'bg-[var(--gold)] text-[var(--ink)] font-bold border-[var(--gold)]'
                    : 'bg-[var(--bg-elev)] text-[var(--parchment-dim)] border-[var(--line)] hover:text-white'
                }`}
              >
                {god === 'All' ? 'All Faiths & Orders' : god}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Jobs / Notice Board Category Filter & Downtime Banner */}
      {kind === 'jobs' && (
        <div className="space-y-3">
          <div className="bg-[var(--bg-elev-2)] border-2 border-[var(--line-gold)] p-4 rounded-xl shadow-lg flex flex-col md:flex-row items-start md:items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Briefcase className="w-5 h-5 text-[var(--gold)]" />
                <h3 className="font-display font-bold text-base text-[var(--gold-bright)]">
                  Runeterra Notice Board & Downtime Crafting Guilds
                </h3>
              </div>
              <p className="text-xs text-[var(--parchment-dim)] leading-relaxed">
                Postings across Piltover, Zaun, Demacia, Noxus, Ionia, Bilgewater, and Shurima. Take guild contracts, claim monster bounties, or spend downtime in artisan workshops crafting rare Hextech equipment, master weapons, and elixirs.
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                if (characters.length > 0 && !workshopCharacter) {
                  setWorkshopCharacter(characters[0]);
                }
                setIsWorkshopOpen(true);
              }}
              className="btn solid text-xs py-2 px-4 whitespace-nowrap flex items-center gap-2 shrink-0 shadow-md"
            >
              <Hammer className="w-4 h-4" />
              <span>🛠️ Open Crafting Workshop</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              {[
                { id: 'All', label: 'All Postings' },
                { id: 'Downtime Profession', label: '🛠️ Downtime Crafting' },
                { id: 'Bounty', label: '🎯 Monster Bounties' },
                { id: 'Guild Contract', label: '📜 Guild Contracts' },
                { id: 'Academic', label: '📚 Academic & Arcane' },
                { id: 'Military', label: '🛡️ Military & Legion' },
                { id: 'Labor', label: '⛏️ Labor & Exploration' },
              ].map((cat) => {
                const count = jobs.filter(j => cat.id === 'All' || j.category === cat.id).length;
                const isActive = selectedJobCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    onClick={() => setSelectedJobCategory(cat.id)}
                    className={`px-3 py-1.5 text-xs rounded-lg border font-mono transition-all flex items-center gap-1.5 ${
                      isActive
                        ? 'bg-[var(--gold)] text-[var(--ink)] font-bold border-[var(--gold)] shadow-sm'
                        : 'bg-[var(--bg-elev)] text-[var(--parchment-dim)] border-[var(--line)] hover:text-white hover:border-[var(--gold)]/50'
                    }`}
                  >
                    <span>{cat.label}</span>
                    <span className={`text-[10px] px-1.5 py-0.5 rounded-full ${isActive ? 'bg-black/25 text-black font-bold' : 'bg-[var(--bg)] text-[var(--parchment-dim)]'}`}>
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Expand / Collapse All Accordions Toggle */}
            <button
              type="button"
              onClick={() => {
                const allExpanded = filteredList.every(j => expandedJobs[j.id]);
                const nextState: Record<string, boolean> = {};
                filteredList.forEach(j => {
                  nextState[j.id] = !allExpanded;
                });
                setExpandedJobs(nextState);
              }}
              className="text-[11px] font-mono text-[var(--gold-bright)] hover:underline flex items-center gap-1 px-2.5 py-1 bg-[var(--bg)] border border-[var(--line)] rounded"
            >
              <span>{filteredList.every(j => expandedJobs[j.id]) ? '▲ Collapse All Cards' : '▼ Expand All Details'}</span>
            </button>
          </div>
        </div>
      )}

      {/* Cards Grid */}
      {kind === 'religions' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredList.map((rel: any) => (
            <div
              key={rel.id}
              className="bg-[var(--bg-elev-2)] border-2 border-[var(--gold)]/60 hover:border-[var(--gold)] rounded-lg p-5 space-y-3.5 shadow-lg transition-all"
            >
              <div className="flex justify-between items-start gap-2 border-b border-[var(--line)] pb-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-2xl">{rel.icon || '⛩️'}</span>
                    <h3 className="font-display font-bold text-base text-[var(--gold-bright)]">
                      {rel.name}
                    </h3>
                  </div>
                  <div className="flex items-center gap-2 mt-1.5">
                    <span className="text-[10px] font-mono px-2 py-0.5 bg-[var(--gold)]/20 border border-[var(--gold)] rounded text-[var(--gold-bright)]">
                      Patron Deity: {rel.god}
                    </span>
                    <span className="text-[10px] font-mono px-2 py-0.5 bg-[var(--bg)] border border-[var(--line)] rounded text-[var(--parchment-dim)]">
                      {rel.sectType}
                    </span>
                  </div>
                </div>
              </div>

              {/* Sacred Symbol */}
              {rel.holySymbol && (
                <div className="bg-[var(--bg)] p-2.5 rounded border border-[var(--line)] text-xs text-[var(--parchment)]">
                  <span className="font-mono text-[10px] uppercase text-[var(--gold)] block mb-0.5">Sacred Holy Symbol:</span>
                  <p className="font-serif italic text-[var(--parchment)]">{rel.holySymbol}</p>
                </div>
              )}

              {/* Dogma (Claim to Truth) */}
              {rel.dogma && (
                <div className="bg-[var(--bg)] p-2.5 rounded border border-[var(--line)] text-xs text-[var(--parchment)]">
                  <span className="font-mono text-[10px] uppercase text-[var(--gold-bright)] block mb-0.5">📜 The Divine Truth (Dogma):</span>
                  <p className="leading-relaxed text-[var(--parchment)]">&ldquo;{rel.dogma}&rdquo;</p>
                </div>
              )}

              {/* Rivalry Claim (Why rival sects are false) */}
              {rel.rivalryClaim && (
                <div className="bg-[var(--ember)]/10 p-2.5 rounded border border-[var(--ember)]/40 text-xs text-[var(--parchment)]">
                  <span className="font-mono text-[10px] uppercase text-rose-300 block mb-0.5">⚔️ Sect Doctrine on Rivals of {rel.god}:</span>
                  <p className="text-[11px] text-rose-100/90 italic">&ldquo;{rel.rivalryClaim}&rdquo;</p>
                </div>
              )}

              {/* Blessing & Center */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                {rel.blessing && (
                  <div className="p-2 bg-[var(--gold)]/10 border border-[var(--gold)]/40 rounded">
                    <span className="font-mono text-[9px] uppercase text-[var(--gold-bright)] block">✨ Divine Blessing:</span>
                    <span className="text-[11px] font-bold text-[var(--gold-bright)]">{rel.blessing}</span>
                  </div>
                )}
                {rel.sacredCenter && (
                  <div className="p-2 bg-[var(--bg)] border border-[var(--line)] rounded">
                    <span className="font-mono text-[9px] uppercase text-[var(--parchment-dim)] block">🏛️ Sacred Sanctuary:</span>
                    <span className="text-[11px] text-[var(--parchment)]">{rel.sacredCenter}</span>
                  </div>
                )}
              </div>

              {/* Description */}
              {rel.desc && (
                <p className="text-xs text-[var(--parchment-dim)] leading-relaxed">
                  {rel.desc}
                </p>
              )}

              {/* Read Holy Text / Scripture Button */}
              {rel.sacredScripture && (
                <button
                  type="button"
                  onClick={() => setReadingScripture(rel)}
                  className="w-full py-2.5 px-3 bg-[var(--gold)]/10 hover:bg-[var(--gold)]/20 border-2 border-[var(--gold)] text-[var(--gold-bright)] text-xs rounded font-display font-bold flex items-center justify-center gap-2 transition-all shadow-md group"
                >
                  <BookOpen className="w-4 h-4 text-[var(--gold)] group-hover:scale-110 transition-transform" />
                  <span>📖 Read Ancient Sacred Scripture ({rel.holyTextTitle?.split(':')[0] || 'Holy Chapter'})</span>
                </button>
              )}

              {/* Swear Devotion Bar */}
              <div className="pt-3 border-t border-[var(--line)] flex flex-col sm:flex-row gap-2 items-center">
                <select
                  value={devotionCharMap[rel.id] || ''}
                  onChange={(e) => setDevotionCharMap({ ...devotionCharMap, [rel.id]: e.target.value })}
                  className="w-full sm:w-auto flex-1 bg-[var(--bg)] border border-[var(--line)] text-xs p-2 rounded text-[var(--parchment)] focus:border-[var(--gold)] focus:outline-none"
                >
                  <option value="">-- Choose Adventurer to Swear Devotion --</option>
                  {characters.map(c => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.className} Lv {c.level}) {c.religion ? `[Current: ${c.religion}]` : ''}
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  onClick={(e) => handleSwearDevotion(rel, devotionCharMap[rel.id], e)}
                  className="btn solid text-xs py-2 px-3.5 w-full sm:w-auto whitespace-nowrap flex items-center justify-center gap-1.5"
                >
                  <span>🙏 Swear Faith</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : kind === 'jobs' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {filteredList.map((job: any) => {
            const isExpanded = !!expandedJobs[job.id];
            const getCategoryStyle = (cat?: string) => {
              switch (cat) {
                case 'Downtime Profession':
                  return 'bg-emerald-950/60 border-emerald-500/50 text-emerald-300';
                case 'Bounty':
                  return 'bg-rose-950/60 border-rose-500/50 text-rose-300';
                case 'Guild Contract':
                  return 'bg-sky-950/60 border-sky-500/50 text-sky-300';
                case 'Academic':
                  return 'bg-purple-950/60 border-purple-500/50 text-purple-300';
                case 'Military':
                  return 'bg-amber-950/60 border-amber-500/50 text-amber-300';
                default:
                  return 'bg-zinc-800 border-zinc-600 text-zinc-300';
              }
            };

            return (
              <div
                key={job.id}
                className="bg-[var(--bg-elev-2)] border border-[var(--line)] hover:border-[var(--gold)]/80 rounded-lg p-3.5 space-y-2.5 transition-all shadow-sm flex flex-col justify-between"
              >
                <div>
                  {/* Header Row */}
                  <div
                    className="flex items-start justify-between gap-2 cursor-pointer select-none"
                    onClick={() => setExpandedJobs(prev => ({ ...prev, [job.id]: !prev[job.id] }))}
                  >
                    <div className="space-y-1 flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="font-display font-bold text-sm text-[var(--gold-bright)]">
                          {job.name}
                        </h3>
                        {job.category && (
                          <span className={`text-[10px] font-mono px-2 py-0.5 rounded border ${getCategoryStyle(job.category)}`}>
                            {job.category}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-2 flex-wrap text-[11px] font-mono text-[var(--parchment-dim)]">
                        <span className="flex items-center gap-1 text-amber-300 font-bold">
                          <Coins className="w-3.5 h-3.5 text-[var(--gold)]" />
                          {job.pay}
                        </span>
                        <span>&bull;</span>
                        <span className="text-[var(--parchment)]">📍 {job.land || 'Runeterra'}</span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setExpandedJobs(prev => ({ ...prev, [job.id]: !prev[job.id] }));
                      }}
                      className="p-1 text-[var(--parchment-dim)] hover:text-white shrink-0 bg-[var(--bg)] border border-[var(--line)] rounded"
                      aria-label="Toggle details"
                    >
                      {isExpanded ? <ChevronDown className="w-3.5 h-3.5 transform rotate-180" /> : <ChevronDown className="w-3.5 h-3.5" />}
                    </button>
                  </div>

                  {/* Brief Requirements Pill */}
                  {job.requirements && (
                    <div className="text-[11px] text-[var(--parchment-dim)] bg-[var(--bg)] px-2.5 py-1 rounded border border-[var(--line)] mt-2">
                      <span className="font-mono text-[10px] uppercase text-[var(--gold)] font-bold mr-1">Req:</span>
                      <span>{job.requirements}</span>
                    </div>
                  )}

                  {/* Expandable Accordion Content */}
                  {isExpanded ? (
                    <div className="pt-2 border-t border-[var(--line)]/60 space-y-2 text-xs mt-2 animate-fade-in">
                      <p className="text-[var(--parchment)] leading-relaxed bg-[var(--bg)]/70 p-2.5 rounded border border-[var(--line)]/50">
                        {job.desc}
                      </p>
                    </div>
                  ) : (
                    <p className="text-xs text-[var(--parchment-dim)] line-clamp-1 leading-relaxed mt-2 italic">
                      {job.desc}
                    </p>
                  )}
                </div>

                {/* Card Action footer */}
                <div className="pt-2 border-t border-[var(--line)]/60 flex items-center justify-between gap-2 mt-2">
                  {job.category === 'Downtime Profession' ? (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (characters.length > 0 && !workshopCharacter) {
                          setWorkshopCharacter(characters[0]);
                        }
                        setIsWorkshopOpen(true);
                      }}
                      className="btn small solid text-[11px] py-1 px-3 flex items-center gap-1.5 w-full justify-center"
                    >
                      <Hammer className="w-3.5 h-3.5" />
                      <span>Enter Crafting Workshop for this Trade</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        triggerBurst(e.clientX, e.clientY, { count: 12, colors: ['#ffd700', '#f59e0b'] });
                        showToast(`Contract accepted: ${job.name}! Check quest log.`);
                      }}
                      className="btn small text-[11px] py-1 px-3 flex items-center gap-1.5 w-full justify-center border-[var(--line-gold)] text-[var(--gold-bright)] hover:bg-[var(--gold)]/10"
                    >
                      <Briefcase className="w-3.5 h-3.5" />
                      <span>Accept Contract & Log Posting</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : kind === 'books' ? (
        filteredList.length === 0 ? (
          <div className="p-8 rounded-xl bg-[#18181b] border border-[#27272a] text-center space-y-3">
            <div className="w-12 h-12 rounded-full bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 mx-auto text-2xl shadow-inner">
              📖
            </div>
            <h3 className="font-serif font-bold text-base text-zinc-100">No World Books in Archives</h3>
            <p className="text-xs text-zinc-400 max-w-md mx-auto leading-relaxed">
              AI-created books have been removed as only admins can create books. As an administrator, you can craft lore books up to 150 pages, upload your own cover artwork, and distribute them to town shops and open-world ruins.
            </p>
            <div className="pt-2">
              <button
                type="button"
                onClick={() => {
                  setEditingBookForWriter(null);
                  setShowBookWriter(true);
                }}
                className="px-4 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 text-zinc-950 font-bold text-xs inline-flex items-center gap-1.5 shadow-lg shadow-amber-600/30 transition-all cursor-pointer"
              >
                <BookOpen className="w-4 h-4" />
                <span>+ Write World Book (Admin)</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredList.map((item) => {
              const pageCount = item.pages?.length || (item.content ? Math.max(1, Math.ceil(item.content.split(/\s+/).length / 200)) : 1);
              const coverStyle = item.coverStyle || 'leather';
              
              const coverBorder = 
                coverStyle === 'dragonhide' ? 'border-red-900/60 bg-gradient-to-br from-red-950/40 to-zinc-950' :
                coverStyle === 'arcane' ? 'border-indigo-800/60 bg-gradient-to-br from-indigo-950/40 to-zinc-950' :
                coverStyle === 'ironbound' ? 'border-zinc-600/60 bg-gradient-to-br from-zinc-800/40 to-zinc-950' :
                coverStyle === 'velvet' ? 'border-emerald-900/60 bg-gradient-to-br from-emerald-950/40 to-zinc-950' :
                coverStyle === 'bone' ? 'border-zinc-400/50 bg-gradient-to-br from-zinc-900 to-zinc-950' :
                coverStyle === 'ancient' ? 'border-amber-800/60 bg-gradient-to-br from-amber-950/40 to-zinc-950' :
                'border-[#3f2010] bg-gradient-to-br from-[#241208]/60 to-zinc-950';

              return (
                <div
                  key={item.id}
                  className={`border rounded-xl p-4 flex flex-col justify-between space-y-3 transition-all hover:border-amber-500/60 shadow-lg ${coverBorder}`}
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <div className="w-10 h-10 rounded-lg bg-black/50 border border-amber-500/40 flex items-center justify-center text-xl shrink-0 shadow-inner overflow-hidden">
                          {item.coverImage ? (
                            <img src={item.coverImage} alt="Cover" className="w-full h-full object-cover rounded-lg" />
                          ) : (
                            item.coverEmblem || '📖'
                          )}
                        </div>
                        <div>
                          <span className="text-[10px] font-mono uppercase tracking-wider text-amber-400/90 font-semibold block">
                            {item.category || 'Tome & Lore'}
                          </span>
                          <h3 className="font-serif font-bold text-sm text-zinc-100 line-clamp-1">
                            {item.name || item.title}
                          </h3>
                        </div>
                      </div>

                      <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-black/60 border border-zinc-700 text-zinc-300 shrink-0">
                        🪙 {item.costGold || 25} GP
                      </span>
                    </div>

                    {item.subtitle && (
                      <p className="font-serif italic text-xs text-amber-200/80 line-clamp-1">
                        {item.subtitle}
                      </p>
                    )}

                    <p className="text-xs text-zinc-400 line-clamp-2 leading-relaxed">
                      {item.description || item.desc || item.content || 'A manuscript waiting to be opened.'}
                    </p>

                    <div className="flex flex-wrap items-center gap-2 text-[10px] font-mono text-zinc-400 pt-1">
                      <span className="px-1.5 py-0.5 rounded bg-zinc-900 border border-zinc-800">
                        📄 {pageCount} {pageCount === 1 ? 'Page' : 'Pages'}
                      </span>
                      <span className="px-1.5 py-0.5 rounded bg-zinc-900 border border-zinc-800 truncate max-w-[170px]">
                        📍 {item.locationFound || 'Open World'}
                      </span>
                      <span className="text-zinc-500 italic truncate">
                        By {item.author || 'Anonymous'}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 pt-2 border-t border-zinc-800/80">
                    <button
                      type="button"
                      onClick={() => setShowBookReader(item)}
                      className="flex-1 py-1.5 px-3 rounded-lg bg-amber-600/20 hover:bg-amber-600/40 text-amber-200 border border-amber-500/40 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <BookOpen className="w-3.5 h-3.5" />
                      <span>Read Book</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setEditingBookForWriter(item);
                        setShowBookWriter(true);
                      }}
                      className="py-1.5 px-2.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 border border-zinc-700 text-xs transition-colors cursor-pointer"
                      title="Edit book (Admin)"
                    >
                      ✏️
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )
      ) : (kind === 'animals' || kind === 'vehicles') ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {filteredList.map((asset: any) => {
            const selectedCharId = assetBuyerMap[asset.id] || characters[0]?.id || '';
            const selectedChar = characters.find(c => c.id === selectedCharId);
            const canAfford = (selectedChar?.wallet?.goldGears || 0) >= asset.costGold;
            const itemKey = normalizeItemImageKey(asset.name);
            const customArt = itemImages[itemKey];

            return (
              <div
                key={asset.id}
                onClick={() => setArtPreviewItem(asset)}
                className="bg-[#091428]/95 border border-[#1e3550] hover:border-[#c89b3c] rounded-xl p-4 flex flex-col justify-between space-y-3 transition-all shadow-md cursor-pointer hextech-card-hover"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <div className="w-12 h-12 rounded-lg bg-[#010a13] border border-[#c89b3c]/50 flex items-center justify-center text-2xl shrink-0 shadow-inner overflow-hidden">
                        {customArt ? (
                          <img src={customArt} alt={asset.name} className="w-full h-full object-cover" />
                        ) : (
                          asset.icon
                        )}
                      </div>
                      <div>
                        <span className="text-[10px] font-mono uppercase tracking-wider text-[#0ac8b9] font-semibold block">
                          {asset.category?.replace('_', ' ')}
                        </span>
                        <h3 className="font-display font-bold text-sm text-[#f0e6d2]">
                          {asset.name}
                        </h3>
                      </div>
                    </div>

                    <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-black/60 border border-[#c89b3c] text-[#f0d07a] shrink-0">
                      ⚙️ {asset.costGold} GG
                    </span>
                  </div>

                  <p className="text-xs text-[#a0b0c8] mt-2 leading-relaxed">
                    {asset.description}
                  </p>

                  {asset.perk && (
                    <div className="mt-2 p-2 rounded bg-[#c89b3c]/10 border border-[#c89b3c]/30 text-[11px] text-[#f0d07a] font-mono">
                      ✨ {asset.perk}
                    </div>
                  )}

                  <div className="flex flex-wrap gap-1.5 text-[10px] font-mono text-[#a0b0c8] mt-2">
                    {asset.speed && <span className="px-1.5 py-0.5 rounded bg-[#010a13] border border-[#1e3550]">Speed: {asset.speed}</span>}
                    {asset.capacity && <span className="px-1.5 py-0.5 rounded bg-[#010a13] border border-[#1e3550]">Capacity: {asset.capacity}</span>}
                    {asset.upkeep && <span className="px-1.5 py-0.5 rounded bg-[#010a13] border border-[#1e3550]">Upkeep: {asset.upkeep}</span>}
                  </div>
                </div>

                {/* Purchase Bar + Admin Art Button */}
                <div className="pt-2.5 border-t border-[#1e3550] space-y-2" onClick={(e) => e.stopPropagation()}>
                  <div className="flex items-center gap-1.5">
                    <select
                      value={selectedCharId}
                      onChange={(e) => setAssetBuyerMap({ ...assetBuyerMap, [asset.id]: e.target.value })}
                      className="flex-1 bg-[#010a13] border border-[#1e3550] text-xs p-1.5 rounded text-[#f0e6d2] focus:border-[#c89b3c] focus:outline-none"
                    >
                      {characters.map(c => (
                        <option key={c.id} value={c.id}>
                          {c.name} ({c.wallet?.goldGears || 0} GG)
                        </option>
                      ))}
                    </select>

                    <button
                      type="button"
                      disabled={!canAfford || !selectedChar}
                      onClick={(e) => handleBuyAsset(asset, selectedCharId, e)}
                      className={`py-1.5 px-3 rounded text-xs font-bold transition-all shadow shrink-0 ${
                        canAfford && selectedChar
                          ? 'btn solid text-stone-950 font-bold cursor-pointer'
                          : 'bg-zinc-800 text-zinc-500 border border-zinc-700 cursor-not-allowed'
                      }`}
                    >
                      {canAfford ? 'Purchase' : 'Need Gold'}
                    </button>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] text-[#7a8ca8] italic">
                      Delivered to Home Vault
                    </span>
                    {dmUnlocked && (
                      <button
                        type="button"
                        onClick={(e) => triggerInlineArtUpload(asset.name, e)}
                        disabled={uploadingItemKey === itemKey}
                        className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#0f223d] hover:bg-[#163055] border border-[#0ac8b9]/50 text-[#0ac8b9] flex items-center gap-1 cursor-pointer"
                      >
                        <Upload className="w-2.5 h-2.5" />
                        <span>{uploadingItemKey === itemKey ? 'Saving...' : customArt ? 'Change Art' : 'Upload Art'}</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {filteredList.map((item) => {
          const name = item.name || item.title || 'Unnamed';

          if (isEquipmentKind) {
            const itemKey = normalizeItemImageKey(name);
            const customArt = itemImages[itemKey];
            const statProfile = getItemStatProfile(item);
            const statBadges = formatStatProfileBadges(statProfile);
            const isUploading = uploadingItemKey === itemKey;
            const fallbackEmoji = getCategoryFallbackEmoji(item.category || kind);
            const costLabel = item.cost || (item.costGold !== undefined ? `${item.costGold} GG` : '');

            return (
              <div
                key={item.id || name}
                onClick={() => setArtPreviewItem(item)}
                className="bg-[#091428]/95 border border-[#1e3550] hover:border-[#c89b3c] p-3.5 rounded-lg cursor-pointer transition-all hover:-translate-y-0.5 flex flex-col justify-between gap-2.5 hextech-card-hover"
              >
                <div className="space-y-2">
                  <div className="flex items-start gap-3">
                    {/* Item Art Thumbnail */}
                    <div className="w-14 h-14 rounded-lg bg-[#010a13] border border-[#c89b3c]/50 flex items-center justify-center shrink-0 overflow-hidden shadow-inner relative">
                      {customArt ? (
                        <img src={customArt} alt={name} className="w-full h-full object-cover" />
                      ) : (
                        <span className="text-2xl opacity-85">{fallbackEmoji}</span>
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-1.5">
                        <h3 className="font-display font-bold text-sm text-[#f0e6d2] leading-snug truncate" title={name}>
                          {name}
                        </h3>
                        {costLabel && (
                          <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[#010a13] border border-[#c89b3c]/50 text-[#f0d07a] shrink-0">
                            {costLabel}
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-1 mt-1">
                        {(item.category || item.subCategory) && (
                          <span className="text-[9px] font-mono uppercase px-1.5 py-0.5 rounded bg-[#0f223d] border border-[#1e3550] text-[#0ac8b9]">
                            {item.subCategory || item.category}
                          </span>
                        )}
                        {item.rarity && (
                          <span className="text-[9px] font-mono uppercase px-1.5 py-0.5 rounded bg-[#c89b3c]/15 border border-[#c89b3c]/40 text-[#f0d07a]">
                            {item.rarity}
                          </span>
                        )}
                        {item.damageDice && (
                          <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-orange-950/60 border border-orange-500/40 text-orange-300 font-bold">
                            {item.damageDice} {item.damageType || ''}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Live Mechanical Stat Bonuses */}
                  {statBadges.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {statBadges.slice(0, 4).map((b, i) => (
                        <span
                          key={i}
                          className={`text-[9px] font-mono font-bold px-1.5 py-0.5 rounded border ${b.color}`}
                        >
                          {b.label}
                        </span>
                      ))}
                    </div>
                  )}

                  <p className="text-xs text-[#a0b0c8] line-clamp-2 leading-relaxed">
                    {item.effect || item.desc || item.description || item.properties || ''}
                  </p>
                </div>

                {/* Card Footer: Preview hint + Admin Upload */}
                <div className="flex items-center justify-between pt-2 border-t border-[#1e3550]/80">
                  <span className="text-[10px] font-mono text-[#7a8ca8] flex items-center gap-1">
                    <Eye className="w-3 h-3 text-[#0ac8b9]" />
                    <span>Inspect Art &amp; Stats</span>
                  </span>

                  {dmUnlocked && (
                    <button
                      type="button"
                      onClick={(e) => triggerInlineArtUpload(name, e)}
                      disabled={isUploading}
                      className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#0f223d] hover:bg-[#173257] border border-[#0ac8b9]/50 text-[#0ac8b9] flex items-center gap-1 transition-colors cursor-pointer"
                    >
                      <ImagePlus className="w-3 h-3" />
                      <span>{isUploading ? 'Saving...' : customArt ? 'Change Art' : 'Upload Art'}</span>
                    </button>
                  )}
                </div>
              </div>
            );
          }

          return (
            <div
              key={item.id}
              onClick={() => {
                if (kind === 'books') setShowBookReader(item);
                else setDetailItem(item);
              }}
              className="bg-[var(--bg-elev-2)] border border-[var(--line)] hover:border-[var(--gold)] p-3.5 rounded cursor-pointer transition-all hover:-translate-y-0.5 space-y-2 hextech-card-hover"
            >
              <h3 className="font-display font-bold text-sm text-[var(--parchment)]">{name}</h3>

              {kind === 'spells' && (
                <div className="font-mono text-[10px] text-[var(--gold-bright)]">
                  Tier {item.level} &middot; {item.school} &middot; {item.manaCost} Mana
                </div>
              )}

              {kind === 'monsters' && (
                <div className="font-mono text-[10px] text-[var(--parchment-dim)]">
                  HP {item.hp} &middot; AC {item.ac} &middot; {item.category}
                </div>
              )}

              <p className="text-xs text-[var(--parchment-dim)] line-clamp-2 leading-relaxed">
                {item.desc || item.content || item.traits || item.effect || ''}
              </p>
            </div>
          );
        })}
      </div>
      )}

      {/* Full-Art Equipment & Item Lightbox Modal (with Admin Upload) */}
      {artPreviewItem && (
        <ItemArtLightboxModal
          item={artPreviewItem}
          onClose={() => setArtPreviewItem(null)}
          onDeleteCompendiumItem={
            ['weapons', 'potions', 'items'].includes(kind) && artPreviewItem.id
              ? async () => {
                  await deleteCompendiumItem(kind, artPreviewItem.id);
                  setArtPreviewItem(null);
                  showToast('Removed item from compendium');
                }
              : undefined
          }
        />
      )}

      {/* Detail Modal */}
      {detailItem && (
        <div className="fixed inset-0 z-50 bg-black/80 overflow-y-auto p-2 sm:p-4 flex flex-col items-center justify-start sm:justify-center min-h-full">
          <div className="bg-[var(--bg-elev-2)] border-2 border-[var(--gold)] text-[var(--parchment)] p-5 sm:p-8 rounded-lg max-w-2xl w-full shadow-2xl relative my-auto min-h-[75vh] max-h-[96vh] flex flex-col justify-between overflow-y-auto space-y-4">
            <button onClick={() => setDetailItem(null)} className="absolute top-4 right-4 text-[var(--parchment-dim)] hover:text-white bg-[var(--bg)] border border-[var(--line)] rounded p-1">
              <X className="w-5 h-5" />
            </button>

            <h3 className="font-display text-2xl text-[var(--gold-bright)]">{detailItem.name || detailItem.title}</h3>

            <div className="space-y-3 text-xs leading-relaxed text-[var(--parchment-dim)] flex-1 overflow-y-auto pr-1">
              {Object.entries(detailItem).map(([k, v]) => {
                if (['id', 'name', 'title'].includes(k) || !v) return null;
                return (
                  <div key={k} className="p-2 bg-[var(--bg)] border border-[var(--line)] rounded">
                    <span className="font-mono text-[10px] uppercase text-[var(--gold)] block mb-0.5">{k}</span>
                    <p className="text-[var(--parchment)] whitespace-pre-wrap">{String(v)}</p>
                  </div>
                );
              })}
            </div>

            <div className="flex justify-between pt-4 border-t border-[var(--line)]">
              <button
                onClick={async () => {
                  await deleteCompendiumItem(kind, detailItem.id);
                  setDetailItem(null);
                  showToast('Removed item from compendium');
                }}
                className="btn ember text-xs py-1.5 px-3"
              >
                Delete Item
              </button>
              <button onClick={() => setDetailItem(null)} className="btn text-xs py-1.5 px-4">Close</button>
            </div>
          </div>
        </div>
      )}

      {/* Morrowind-Style Animated Book Reader Modal */}
      {showBookReader && (
        <AnimatedBookReaderModal
          book={showBookReader}
          onClose={() => setShowBookReader(null)}
        />
      )}

      {/* Admin Book Writer Modal */}
      {showBookWriter && (
        <AdminBookWriterModal
          editingBook={editingBookForWriter}
          onClose={() => {
            setShowBookWriter(false);
            setEditingBookForWriter(null);
          }}
        />
      )}

      {/* Add Homebrew Item Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-black/80 overflow-y-auto p-2 sm:p-4 flex flex-col items-center justify-start sm:justify-center min-h-full">
          <div className="bg-[var(--bg-elev-2)] border-2 border-[var(--gold)] text-[var(--parchment)] p-5 sm:p-7 rounded-lg max-w-lg w-full shadow-2xl relative my-auto min-h-[60vh] max-h-[96vh] flex flex-col justify-between space-y-3">
            <button onClick={() => setShowAddModal(false)} className="absolute top-4 right-4 text-[var(--parchment-dim)] hover:text-white bg-[var(--bg)] border border-[var(--line)] rounded p-1">
              <X className="w-5 h-5" />
            </button>

            <h3 className="font-display text-xl text-[var(--gold-bright)] capitalize">Add Homebrew {kind.slice(0, -1)}</h3>

            <form onSubmit={handleCreateHomebrew} className="space-y-4 flex-1 flex flex-col justify-between">
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-mono uppercase text-[var(--parchment-dim)] mb-1">Name / Title</label>
                  <input
                    type="text"
                    value={newItemName}
                    onChange={(e) => setNewItemName(e.target.value)}
                    className="w-full bg-[var(--bg)] border border-[var(--line)] p-2.5 rounded text-xs text-[var(--parchment)]"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-mono uppercase text-[var(--parchment-dim)] mb-1">Description / Content</label>
                  <textarea
                    value={newItemDesc}
                    onChange={(e) => setNewItemDesc(e.target.value)}
                    rows={6}
                    className="w-full bg-[var(--bg)] border border-[var(--line)] p-2.5 rounded text-xs text-[var(--parchment)] min-h-[140px]"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-[var(--line)]">
                <button type="button" onClick={() => setShowAddModal(false)} className="btn text-xs py-1.5 px-3">Cancel</button>
                <button type="submit" className="btn solid text-xs py-1.5 px-4">Save Entry</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Sacred Scripture Book Reader Modal */}
      {readingScripture && (
        <div className="fixed inset-0 z-50 bg-black/85 overflow-y-auto p-2 sm:p-6 flex flex-col items-center justify-start sm:justify-center min-h-full backdrop-blur-sm animate-fade-in">
          <div className="bg-[var(--bg-elev-2)] border-2 border-[var(--gold)] text-[var(--parchment)] p-4 sm:p-8 rounded-xl max-w-4xl w-full shadow-2xl relative my-auto min-h-[88vh] max-h-[96vh] flex flex-col justify-between space-y-3 sm:space-y-4 overflow-hidden">
            
            {/* Header */}
            <div className="flex justify-between items-start gap-3 border-b border-[var(--gold)]/40 pb-3">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-lg bg-[var(--gold)]/10 border border-[var(--gold)] flex items-center justify-center text-3xl shadow-inner shrink-0">
                  {readingScripture.icon || '📖'}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono text-[var(--gold)] uppercase tracking-wider">{readingScripture.sectType}</span>
                    <span className="text-xs font-mono px-2 py-0.5 bg-[var(--gold)]/20 text-[var(--gold-bright)] rounded">Patron: {readingScripture.god}</span>
                  </div>
                  <h3 className="font-display font-bold text-xl text-[var(--gold-bright)]">
                    {readingScripture.holyTextTitle || `${readingScripture.name} Holy Tome`}
                  </h3>
                  <p className="text-xs text-[var(--parchment-dim)] italic">Sacred Codex of {readingScripture.name}</p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setReadingScripture(null)}
                className="text-[var(--parchment-dim)] hover:text-white p-1 rounded-lg bg-[var(--bg)] border border-[var(--line)]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Book Reader Body (Parchment Codex) */}
            <div className="flex-1 overflow-y-auto pr-2 space-y-4 bg-[var(--bg)] p-4 sm:p-6 rounded-lg border border-[var(--line)] font-serif shadow-inner">
              {/* Holy Symbol & Dogma Banner */}
              <div className="bg-[var(--gold)]/10 border-l-4 border-[var(--gold)] p-3 rounded text-xs space-y-1">
                <span className="font-mono text-[10px] uppercase text-[var(--gold-bright)] block font-bold">📜 Sacred Holy Symbol & Dogma</span>
                <p className="italic text-[var(--parchment)]">&ldquo;{readingScripture.dogma}&rdquo;</p>
              </div>

              {/* Scripture Passage */}
              <div className="space-y-3 pt-2">
                <h4 className="font-display text-sm font-bold text-[var(--gold-bright)] border-b border-[var(--line)] pb-1 flex items-center gap-2">
                  <span>📜 Chapter Verse Text</span>
                </h4>
                
                <div className="text-sm leading-relaxed text-[var(--parchment)] space-y-3 font-serif">
                  {(readingScripture.sacredScripture || 'No ancient scripture text recorded for this sect.').split('\n\n').map((paragraph: string, idx: number) => (
                    <p key={idx} className="leading-relaxed bg-[var(--bg-elev)]/40 p-3 rounded border border-[var(--line)]/50">
                      {paragraph}
                    </p>
                  ))}
                </div>
              </div>

              {/* Theological Rivalry Doctrine */}
              {readingScripture.rivalryClaim && (
                <div className="bg-[var(--ember)]/10 border border-[var(--ember)]/40 p-3.5 rounded text-xs space-y-1 mt-4">
                  <span className="font-mono text-[10px] uppercase text-rose-300 font-bold block">⚔️ Doctrine on False & Heretical Rival Sects</span>
                  <p className="text-rose-100/90 italic">&ldquo;{readingScripture.rivalryClaim}&rdquo;</p>
                </div>
              )}

              {/* Divine Blessing */}
              {readingScripture.blessing && (
                <div className="bg-[var(--gold)]/10 border border-[var(--gold)]/40 p-3 rounded text-xs flex items-center justify-between gap-2">
                  <div>
                    <span className="font-mono text-[10px] uppercase text-[var(--gold-bright)] block font-bold">✨ Devout Blessing</span>
                    <span className="font-bold text-[var(--gold-bright)]">{readingScripture.blessing}</span>
                  </div>
                  <span className="text-2xl">⚡</span>
                </div>
              )}
            </div>

            {/* Footer Action Bar */}
            <div className="pt-2 border-t border-[var(--line)] flex flex-col sm:flex-row items-center justify-between gap-3">
              <div className="w-full sm:w-auto flex-1 flex items-center gap-2">
                <select
                  value={devotionCharMap[readingScripture.id] || ''}
                  onChange={(e) => setDevotionCharMap({ ...devotionCharMap, [readingScripture.id]: e.target.value })}
                  className="bg-[var(--bg)] border border-[var(--line)] text-xs p-2 rounded text-[var(--parchment)] focus:border-[var(--gold)] focus:outline-none w-full"
                >
                  <option value="">-- Select Adventurer to Swear Devotion --</option>
                  {characters.map(c => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.className} Lv {c.level}) {c.religion ? `[Current: ${c.religion}]` : ''}
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  onClick={(e) => {
                    handleSwearDevotion(readingScripture, devotionCharMap[readingScripture.id], e);
                  }}
                  className="btn solid text-xs py-2 px-4 whitespace-nowrap flex items-center gap-1.5 shrink-0"
                >
                  <span>🙏 Swear Devotion</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => setReadingScripture(null)}
                className="btn text-xs py-2 px-4 w-full sm:w-auto"
              >
                Close Codex
              </button>
            </div>

          </div>
        </div>
      )}

      {/* Interactive Downtime Crafting Workshop Modal */}
      <DowntimeWorkshopModal
        character={workshopCharacter || (characters.length > 0 ? characters[0] : null)}
        isOpen={isWorkshopOpen}
        onClose={() => setIsWorkshopOpen(false)}
        onUpdateCharacter={async (updated) => {
          setWorkshopCharacter(updated);
          const idx = characters.findIndex(c => c.id === updated.id);
          if (idx >= 0) {
            const newChars = [...characters];
            newChars[idx] = updated;
            await saveCharacters(newChars);
          }
        }}
        showToast={showToast}
      />
    </div>
  );
};
