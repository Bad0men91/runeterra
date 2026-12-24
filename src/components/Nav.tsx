import React, { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useCampaign } from '../context/CampaignContext';
import { Search, X, ArrowRight } from 'lucide-react';

import { clothingData } from '../data/clothingData';
import { jewelryData } from '../data/jewelryData';
import { containersData } from '../data/containersData';
import { itemsData, potionsData } from '../data/itemsData';
import { CRAFTING_MATERIALS } from '../data/professionsData';
import { INITIAL_FACTIONS } from '../data/factionsData';
import { INGREDIENTS_CATALOG, MASTERPIECE_RECIPES } from '../data/cookingData';
import { CANON_VILLAINS } from '../data/villainsData';

export interface NavSection {
  id: string;
  label: string;
  iconImg?: string;
  badge?: number;
}

export const SECTION_ICONS: Record<string, string> = {
  search: '/assets/aistudio/1793393013160_c3e8b773.jpg',
  characters: '/assets/aistudio/1793392734219_d3d0348c.jpg',
  campaign: '/assets/aistudio/1793392839921_ab44e8b8.jpg',
  map: '/assets/aistudio/1793392889225_211a0a3c.jpg',
  workshop: '/assets/aistudio/1793392920750_de27a6fd.jpg',
  cook: '/assets/aistudio/nav_icon_cook.jpg',
  jobs: '/assets/aistudio/1793392920750_de27a6fd.jpg',
  whispers: '/assets/aistudio/1793392951338_70334b29.jpg',
  loot: '/assets/aistudio/1793392986334_37d87444.jpg',
  rules: '/assets/aistudio/1793393013160_c3e8b773.jpg',
  races: '/assets/aistudio/1793393042001_e31ee61b.jpg',
  classes: '/assets/aistudio/1793393071217_65a1c2fa.jpg',
  spells: '/assets/aistudio/1793393196461_347fe770.jpg',
  schools: '/assets/aistudio/1793393231397_2346857a.jpg',
  equipment: '/assets/aistudio/1793393261265_4f02eb4b.jpg',
  lore: '/assets/aistudio/1793393288814_ed6cd18c.jpg',
  religions: '/assets/aistudio/1793393322298_2545575f.jpg',
  tavern: '/assets/aistudio/1793392986334_37d87444.jpg',
  calendar: '/assets/aistudio/1793393288814_ed6cd18c.jpg',
};

export const ATLAS_SECTIONS: NavSection[] = [
  { id: 'map', label: 'Runeterra Map', iconImg: SECTION_ICONS.map },
  { id: 'battle', label: 'Battle Arena', iconImg: SECTION_ICONS.equipment },
  { id: 'trophies', label: 'Party Trophy Room', iconImg: SECTION_ICONS.loot },
  { id: 'wanted', label: 'Wanted & Heat Board', iconImg: SECTION_ICONS.jobs },
  { id: 'campaign', label: 'Campaign Chronicle', iconImg: SECTION_ICONS.campaign },
  { id: 'calendar', label: 'Runeterra Calendar', iconImg: SECTION_ICONS.calendar },
  { id: 'updates', label: 'Realm Updates', iconImg: SECTION_ICONS.lore },
];

export const DOWNTIME_SECTIONS: NavSection[] = [
  { id: 'tavern', label: 'Bilgewater Tavern', iconImg: SECTION_ICONS.tavern },
  { id: 'blackmarket', label: 'Black Market Auction', iconImg: SECTION_ICONS.loot },
  { id: 'cook', label: 'Runeterra Kitchen', iconImg: SECTION_ICONS.cook },
  { id: 'workshop', label: 'Hextech Workshop', iconImg: SECTION_ICONS.workshop },
  { id: 'jobs', label: 'Bounty Board', iconImg: SECTION_ICONS.jobs },
  { id: 'whispers', label: 'Secret Whispers', iconImg: SECTION_ICONS.whispers },
  { id: 'loot', label: 'Party Vault', iconImg: SECTION_ICONS.loot },
];

export const COMPENDIUM_SECTIONS: NavSection[] = [
  { id: 'search', label: 'Omni-Search', iconImg: SECTION_ICONS.search },
  { id: 'equipment', label: 'Equipment & Shops', iconImg: SECTION_ICONS.equipment },
  { id: 'spells', label: 'Spells', iconImg: SECTION_ICONS.spells },
  { id: 'schools', label: 'Magic Schools', iconImg: SECTION_ICONS.schools },
  { id: 'races', label: 'Races', iconImg: SECTION_ICONS.races },
  { id: 'classes', label: 'Classes', iconImg: SECTION_ICONS.classes },
  { id: 'lore', label: 'World Lore', iconImg: SECTION_ICONS.lore },
  { id: 'religions', label: 'Religions', iconImg: SECTION_ICONS.religions },
  { id: 'rules', label: 'Quick Rules', iconImg: SECTION_ICONS.rules },
];

export const SEASON_SECTIONS: NavSection[] = [
  { id: 'trailers', label: 'Season Trailers', iconImg: SECTION_ICONS.campaign },
];

export const UTILITY_SECTIONS: NavSection[] = [
  { id: 'ui', label: 'Custom UI' },
  { id: 'dm', label: 'DM Screen' },
];

export const ALL_SECTIONS: NavSection[] = [
  { id: 'characters', label: 'Characters', iconImg: SECTION_ICONS.characters },
  { id: 'solo', label: 'Solo Play', iconImg: SECTION_ICONS.map },
  { id: 'villains', label: 'Villains' },
  ...SEASON_SECTIONS,
  ...ATLAS_SECTIONS,
  ...DOWNTIME_SECTIONS,
  ...COMPENDIUM_SECTIONS,
  ...UTILITY_SECTIONS,
];

export const PRIMARY_SECTIONS: NavSection[] = [
  { id: 'characters', label: 'Characters', iconImg: SECTION_ICONS.characters },
  { id: 'solo', label: 'Solo Play', iconImg: SECTION_ICONS.map },
  { id: 'villains', label: 'Villains' },
  ...SEASON_SECTIONS,
  ...ATLAS_SECTIONS,
  ...DOWNTIME_SECTIONS,
];

interface SpotlightSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const SpotlightSearchModal: React.FC<SpotlightSearchModalProps> = ({ isOpen, onClose }) => {
  const {
    setActiveSection,
    triggerBurst,
    campaign,
    characters,
    spells,
    weapons,
    monsters,
    lore,
    races,
    classes,
    schools,
    religions,
  } = useCampaign();

  const [spotlightQuery, setSpotlightQuery] = useState('');
  const spotlightInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => spotlightInputRef.current?.focus(), 40);
    } else {
      setSpotlightQuery('');
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const getSpotlightResults = () => {
    if (!spotlightQuery.trim()) return [];
    const q = spotlightQuery.toLowerCase();
    const results: Array<{ id: string; title: string; category: string; targetSection: string; desc?: string }> = [];

    ALL_SECTIONS.forEach((s) => {
      if (s.label.toLowerCase().includes(q)) {
        results.push({ id: `nav_${s.id}`, title: s.label, category: 'Navigation', targetSection: s.id, desc: 'Jump to section' });
      }
    });

    (characters || []).forEach((c) => {
      if (c.name.toLowerCase().includes(q) || c.className?.toLowerCase().includes(q)) {
        results.push({ id: `char_${c.id}`, title: c.name, category: 'Champion', targetSection: 'characters', desc: `Lv ${c.level} ${c.className}` });
      }
    });

    [...(campaign?.customVillains || []), ...CANON_VILLAINS].forEach((v) => {
      if (
        v.name.toLowerCase().includes(q) ||
        v.epithet.toLowerCase().includes(q) ||
        v.region.toLowerCase().includes(q) ||
        v.faction.toLowerCase().includes(q)
      ) {
        results.push({
          id: `vil_${v.id}`,
          title: `${v.name} — ${v.epithet}`,
          category: v.isHomebrew ? 'Homebrew Villain' : 'Runeterra Villain',
          targetSection: 'villains',
          desc: `${v.region} · ${v.threatTier} (${v.cr})`,
        });
      }
    });

    (spells || []).forEach((sp) => {
      if (sp.name.toLowerCase().includes(q) || sp.school?.toLowerCase().includes(q)) {
        results.push({ id: `sp_${sp.id}`, title: sp.name, category: 'Spell', targetSection: 'spells', desc: `Tier ${sp.level} ${sp.school}` });
      }
    });

    (weapons || []).forEach((w) => {
      if (w.name.toLowerCase().includes(q) || (w.properties && w.properties.toLowerCase().includes(q))) {
        results.push({ id: `w_${w.id}`, title: w.name, category: 'Weapon', targetSection: 'equipment', desc: `${w.damageDice} ${w.damageType}` });
      }
    });

    (itemsData || []).forEach((item) => {
      if (item.name.toLowerCase().includes(q) || (item.desc && item.desc.toLowerCase().includes(q))) {
        results.push({ id: `item_${item.id}`, title: item.name, category: item.category || 'Gear', targetSection: 'equipment', desc: item.desc ? item.desc.slice(0, 60) + '...' : 'Adventuring gear' });
      }
    });

    (clothingData || []).forEach((c) => {
      if (c.name.toLowerCase().includes(q) || (c.desc && c.desc.toLowerCase().includes(q)) || (c.material && c.material.toLowerCase().includes(q))) {
        results.push({ id: `cloth_${c.id}`, title: c.name, category: 'Clothing', targetSection: 'equipment', desc: `${c.subCategory} · ${c.styleBonus || c.material}` });
      }
    });

    (jewelryData || []).forEach((j) => {
      if (j.name.toLowerCase().includes(q) || (j.desc && j.desc.toLowerCase().includes(q)) || (j.material && j.material.toLowerCase().includes(q))) {
        results.push({ id: `jewel_${j.id}`, title: j.name, category: 'Jewelry', targetSection: 'equipment', desc: `${j.subCategory} · ${j.material || j.styleBonus || 'Ornament'}` });
      }
    });

    (containersData || []).forEach((bag) => {
      if (bag.name.toLowerCase().includes(q) || (bag.desc && bag.desc.toLowerCase().includes(q))) {
        results.push({ id: `bag_${bag.id}`, title: bag.name, category: 'Container', targetSection: 'equipment', desc: `Capacity: ${bag.capacityLbs} lbs · ${bag.containerType}` });
      }
    });

    (potionsData || []).forEach((pot) => {
      if (pot.name.toLowerCase().includes(q) || (pot.effect && pot.effect.toLowerCase().includes(q))) {
        results.push({ id: `pot_${pot.id}`, title: pot.name, category: 'Potion', targetSection: 'equipment', desc: pot.effect });
      }
    });

    (CRAFTING_MATERIALS || []).forEach((mat) => {
      if (mat.name.toLowerCase().includes(q) || (mat.description && mat.description.toLowerCase().includes(q))) {
        results.push({ id: `mat_${mat.id}`, title: mat.name, category: 'Crafting Material', targetSection: 'workshop', desc: `${mat.category} · ${mat.rarity} (${mat.valueGold} GG)` });
      }
    });

    (INGREDIENTS_CATALOG || []).forEach((ing) => {
      if (ing.name.toLowerCase().includes(q) || ing.description.toLowerCase().includes(q)) {
        results.push({ id: `cook_ing_${ing.id}`, title: ing.name, category: 'Ingredient', targetSection: 'cook', desc: `${ing.category} · ${ing.tasteProfile.join(', ')}` });
      }
    });

    (MASTERPIECE_RECIPES || []).forEach((rec) => {
      if (rec.name.toLowerCase().includes(q) || rec.description.toLowerCase().includes(q) || rec.buff.name.toLowerCase().includes(q)) {
        results.push({ id: `cook_rec_${rec.id}`, title: rec.name, category: 'Recipe', targetSection: 'cook', desc: `Perk: ${rec.buff.name}` });
      }
    });

    (monsters || []).forEach((m) => {
      if (m.name.toLowerCase().includes(q) || (m.category && m.category.toLowerCase().includes(q))) {
        results.push({ id: `mon_${m.id}`, title: m.name, category: 'Creature', targetSection: 'dm', desc: `${m.category} · HP ${m.hp} AC ${m.ac}` });
      }
    });

    (lore || []).forEach((l) => {
      if (l.title.toLowerCase().includes(q) || (l.content && l.content.toLowerCase().includes(q))) {
        results.push({ id: `lore_${l.id}`, title: l.title, category: 'World Lore', targetSection: 'lore', desc: l.category });
      }
    });

    (races || []).forEach((r) => {
      if (r.name.toLowerCase().includes(q) || (r.desc && r.desc.toLowerCase().includes(q))) {
        results.push({ id: `race_${r.id}`, title: r.name, category: 'Ancestry', targetSection: 'races', desc: 'Playable Lineage' });
      }
    });

    (classes || []).forEach((cl) => {
      if (cl.name.toLowerCase().includes(q) || (cl.desc && cl.desc.toLowerCase().includes(q))) {
        results.push({ id: `class_${cl.id}`, title: cl.name, category: 'Class', targetSection: 'classes', desc: `Hit Die: ${cl.hitDie}` });
      }
    });

    (schools || []).forEach((sc) => {
      if (sc.name.toLowerCase().includes(q) || (sc.desc && sc.desc.toLowerCase().includes(q))) {
        results.push({ id: `sch_${sc.id}`, title: sc.name, category: 'Magic School', targetSection: 'schools', desc: `${sc.location} · ${sc.legendaryPath}` });
      }
    });

    (religions || []).forEach((rel) => {
      if (rel.name.toLowerCase().includes(q) || (rel.god && rel.god.toLowerCase().includes(q))) {
        results.push({ id: `rel_${rel.id}`, title: rel.name, category: 'Belief / Aspect', targetSection: 'religions', desc: `Patron: ${rel.god}` });
      }
    });

    (campaign?.quests || []).forEach((qu) => {
      if (qu.title.toLowerCase().includes(q) || (qu.description && qu.description.toLowerCase().includes(q))) {
        results.push({ id: `qu_${qu.id}`, title: qu.title, category: 'Quest', targetSection: 'campaign', desc: `${qu.status}: ${qu.description}` });
      }
    });

    ((campaign?.factions && campaign.factions.length > 0) ? campaign.factions : INITIAL_FACTIONS).forEach((fac) => {
      if (fac.name.toLowerCase().includes(q) || (fac.description && fac.description.toLowerCase().includes(q))) {
        results.push({ id: `fac_${fac.id}`, title: fac.name, category: 'Faction', targetSection: 'campaign', desc: `Standing: ${fac.reputation}` });
      }
    });

    (campaign?.npcs || []).forEach((npc) => {
      if (npc.name.toLowerCase().includes(q) || (npc.role && npc.role.toLowerCase().includes(q))) {
        results.push({ id: `npc_${npc.id}`, title: npc.name, category: 'NPC', targetSection: 'campaign', desc: `${npc.role} · ${npc.notes || 'Runeterra Denizen'}` });
      }
    });

    return results.slice(0, 24);
  };

  const spotlightResults = getSpotlightResults();

  return createPortal(
    <div
      className="fixed inset-0 z-[90] bg-[#010a13]/85 backdrop-blur-sm flex items-start justify-center p-3 sm:pt-20 animate-fade-in"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Quick Search Runeterra"
    >
      <div
        className="hextech-panel max-w-2xl w-full overflow-hidden shadow-[0_0_50px_rgba(1,10,19,0.95)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search Input Header */}
        <div className="flex items-center gap-3 px-4 py-3 border-b border-[#785a28]/50 bg-[#091428]">
          <Search className="w-5 h-5 text-[#0ac8b9] shrink-0" />
          <input
            ref={spotlightInputRef}
            type="text"
            value={spotlightQuery}
            onChange={(e) => setSpotlightQuery(e.target.value)}
            placeholder="Search champions, villains, spells, League items, lore, or sections..."
            className="w-full bg-transparent text-sm text-[#f0e6d2] placeholder-[#7e91ab] focus:outline-none"
          />
          {spotlightQuery && (
            <button
              type="button"
              onClick={() => setSpotlightQuery('')}
              className="text-xs text-[#a0b0c8] hover:text-white cursor-pointer"
            >
              Clear
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded bg-[#010a13] border border-[#1e3550] hover:border-[#c89b3c] text-[#a0b0c8] hover:text-white cursor-pointer"
            aria-label="Close Quick Search"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Results */}
        <div className="max-h-[60vh] overflow-y-auto divide-y divide-[#1e3550]/60 bg-[#010a13]/90">
          {!spotlightQuery.trim() ? (
            <div className="p-5 space-y-3">
              <div className="text-[11px] font-mono uppercase tracking-wider text-[#c89b3c]">
                Quick Jumps
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {[
                  { id: 'characters', label: 'Characters' },
                  { id: 'solo', label: 'Solo Play RPG' },
                  { id: 'battle', label: 'Battle Arena' },
                  { id: 'trailers', label: 'Season Trailers' },
                  { id: 'map', label: 'Runeterra Map' },
                  { id: 'villains', label: 'Villains Codex' },
                  { id: 'equipment', label: 'League Items' },
                  { id: 'spells', label: 'Spellbook' },
                ].map((qItem) => (
                  <button
                    key={qItem.id}
                    type="button"
                    onClick={(e) => {
                      triggerBurst(e.clientX, e.clientY, { count: 6, spread: 24 });
                      setActiveSection(qItem.id);
                      onClose();
                    }}
                    className="px-3 py-2 rounded bg-[#091428] hover:bg-[#112645] border border-[#1e3550] hover:border-[#0ac8b9]/60 text-left text-xs font-medium text-[#f0e6d2] flex items-center justify-between transition-colors cursor-pointer"
                  >
                    <span>{qItem.label}</span>
                    <ArrowRight className="w-3.5 h-3.5 text-[#0ac8b9]" />
                  </button>
                ))}
              </div>
            </div>
          ) : spotlightResults.length === 0 ? (
            <div className="p-8 text-center text-xs text-[#a0b0c8]">
              No matches found for &ldquo;{spotlightQuery}&rdquo; across Runeterra.
            </div>
          ) : (
            spotlightResults.map((res) => (
              <button
                key={res.id}
                type="button"
                onClick={(e) => {
                  triggerBurst(e.clientX, e.clientY, { count: 6, spread: 26 });
                  setActiveSection(res.targetSection);
                  onClose();
                }}
                className="w-full px-4 py-2.5 hover:bg-[#091428] text-left flex items-center justify-between gap-3 transition-colors cursor-pointer"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-[#f0e6d2] truncate">{res.title}</span>
                    <span className="text-[10px] font-mono text-[#0ac8b9] shrink-0">
                      {res.category}
                    </span>
                  </div>
                  {res.desc && (
                    <p className="text-xs text-[#a0b0c8] truncate mt-0.5">{res.desc}</p>
                  )}
                </div>
                <ArrowRight className="w-4 h-4 text-[#c89b3c] shrink-0" />
              </button>
            ))
          )}
        </div>
      </div>
    </div>,
    document.body
  );
};

export const Nav: React.FC = () => null;
