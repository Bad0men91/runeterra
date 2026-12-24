import React, { useState, useEffect } from 'react';
import { useCampaign } from '../context/CampaignContext';
import { CharacterCookingStudio } from './CharacterCookingStudio';
import { Character } from '../types';
import { User, Sparkles, Plus, Flame, ArrowRight, Utensils } from 'lucide-react';

export const CookTab: React.FC = () => {
  const { 
    characters, 
    saveCharacters, 
    showToast, 
    triggerBurst, 
    setActiveSection 
  } = useCampaign();

  const [selectedCharId, setSelectedCharId] = useState<string>(() => {
    return characters[0]?.id || '';
  });

  // Keep selectedCharId in sync if characters change
  useEffect(() => {
    if (!characters.some(c => c.id === selectedCharId) && characters.length > 0) {
      setSelectedCharId(characters[0].id);
    }
  }, [characters, selectedCharId]);

  const activeCharacter: Character | undefined = characters.find(c => c.id === selectedCharId) || characters[0];

  const handleUpdateCharacter = async (updated: Character) => {
    const nextChars = characters.map(c => c.id === updated.id ? updated : c);
    await saveCharacters(nextChars);
  };

  const handleUpdateCompanion = async (companion: Character) => {
    const nextChars = characters.map(c => c.id === companion.id ? companion : c);
    await saveCharacters(nextChars);
  };

  if (!activeCharacter) {
    return (
      <div className="max-w-xl mx-auto text-center py-16 px-4 space-y-4">
        <div className="w-16 h-16 rounded-2xl bg-amber-950/40 border-2 border-amber-500/50 flex items-center justify-center mx-auto text-3xl shadow-lg">
          🍳
        </div>
        <h3 className="font-display font-bold text-xl text-amber-200">
          The Country Hearth Awaits an Adventurer
        </h3>
        <p className="text-xs text-zinc-400 max-w-md mx-auto leading-relaxed">
          In Runeterra, cooking is tied directly to your champions! Create your hero in the Characters roster so they can maintain their own private pantry, pack meals into their bags, and share food with party companions.
        </p>
        <button
          type="button"
          onClick={() => setActiveSection('characters')}
          className="px-5 py-2.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs flex items-center justify-center gap-2 mx-auto shadow-lg"
        >
          <User className="w-4 h-4" />
          <span>Go to Characters & Create Hero</span>
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4 animate-fade-in">
      {/* Top Chef Picker Bar */}
      <div className="bg-[#18181b] border border-amber-600/30 rounded-xl p-3.5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-md">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-stone-900 border border-amber-500/60 flex items-center justify-center text-lg overflow-hidden shrink-0">
            {activeCharacter.portrait ? (
              <img src={activeCharacter.portrait} alt={activeCharacter.name} className="w-full h-full object-cover" />
            ) : (
              <span>🍳</span>
            )}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 font-bold">
                Galley Workstation
              </span>
              <h2 className="font-display font-bold text-sm sm:text-base text-zinc-100">
                Country Hearth & Cooking
              </h2>
            </div>
            <p className="text-xs text-zinc-400">
              Active Chef: <strong className="text-amber-300">{activeCharacter.name}</strong> &bull; Meals pack directly into {activeCharacter.name}&rsquo;s bags
            </p>
          </div>
        </div>

        {/* Character Switcher Dropdown */}
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <label htmlFor="chef-select" className="text-xs font-mono text-zinc-400 shrink-0">
            Switch Chef:
          </label>
          <select
            id="chef-select"
            value={activeCharacter.id}
            onChange={(e) => setSelectedCharId(e.target.value)}
            className="flex-1 sm:flex-none bg-stone-900 border border-zinc-700 rounded-lg p-1.5 text-xs text-amber-200 font-medium focus:border-amber-500 focus:outline-none"
          >
            {characters.map(c => (
              <option key={c.id} value={c.id}>
                {c.name} ({c.className} &bull; Lv {c.level})
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setActiveSection('characters')}
            className="px-2.5 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 border border-zinc-700 text-xs font-medium flex items-center gap-1 shrink-0"
            title="Open Character Sheets"
          >
            <User className="w-3.5 h-3.5 text-amber-400" />
            <span className="hidden sm:inline">Character Sheets</span>
          </button>
        </div>
      </div>

      {/* Embedded Character Cooking Studio */}
      <CharacterCookingStudio
        key={activeCharacter.id}
        character={activeCharacter}
        allCharacters={characters}
        onUpdateCharacter={handleUpdateCharacter}
        onUpdateCompanion={handleUpdateCompanion}
        showToast={showToast}
        triggerBurst={triggerBurst}
      />
    </div>
  );
};
