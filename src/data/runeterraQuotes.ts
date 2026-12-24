export interface RuneterraQuote {
  id: string;
  quote: string;
  author: string;
  subtext: string;
  category: 'valor' | 'destiny' | 'mystery' | 'survival' | 'magic' | 'brotherhood';
  runeSymbol: string;
}

export const RUNETERRA_QUOTES: RuneterraQuote[] = [
  {
    id: 'quote-1',
    quote: 'In the pursuit of great, we failed to do good—yet a single spark of Hextech can still light the future.',
    author: 'Viktor & Jayce of Piltover',
    subtext: 'Archives of the Piltover Academy · Year 997 AN',
    category: 'destiny',
    runeSymbol: '⚙️',
  },
  {
    id: 'quote-2',
    quote: 'Stand behind Braum! The heart is the strongest muscle in all the Freljord.',
    author: 'Braum, Heart of the Freljord',
    subtext: 'Hearth-Side Tales of the Avarosan',
    category: 'brotherhood',
    runeSymbol: '🛡️',
  },
  {
    id: 'quote-3',
    quote: 'A true master is an eternal student. Balance is not weakness—it is the edge of the blade.',
    author: 'Master Yi of Wuju',
    subtext: 'Scrolls of the Placidium of Navori',
    category: 'valor',
    runeSymbol: '🌸',
  },
  {
    id: 'quote-4',
    quote: 'Never turn your back on the sea, or on Bilgewater. Fortune favors the bold—and the ones who load their pistols twice.',
    author: 'Captain Sarah Fortune',
    subtext: 'Ledger of Slaughter Docks, Bilgewater',
    category: 'survival',
    runeSymbol: '⚓',
  },
  {
    id: 'quote-5',
    quote: 'Strength above all. Vision, Might, and Guile forge an empire that no wall can contain.',
    author: 'Grand General Jericho Swain',
    subtext: 'Decrees of the Immortal Bastion, Noxus',
    category: 'valor',
    runeSymbol: '🦅',
  },
  {
    id: 'quote-6',
    quote: 'Demacia stands not because its walls are petricite, but because its people refuse to bow.',
    author: 'Garen Crownguard',
    subtext: 'Oath of the Dauntless Vanguard',
    category: 'valor',
    runeSymbol: '⚔️',
  },
  {
    id: 'quote-7',
    quote: 'Shurima! Your emperor has returned—and the Sun Disc shall rise again over the endless sands.',
    author: 'Azir, Emperor of the Sands',
    subtext: 'Inscriptions of the Golden Capital',
    category: 'destiny',
    runeSymbol: '☀️',
  },
  {
    id: 'quote-8',
    quote: 'Lady Luck is smiling. Never lose a fair game—or play one, for that matter.',
    author: 'Twisted Fate, The Card Master',
    subtext: 'Backroom Wisdom of Bilgewater',
    category: 'destiny',
    runeSymbol: '🃏',
  },
  {
    id: 'quote-9',
    quote: 'The World Runes broke this world once. Guard magic wisely, or watch the sky burn again.',
    author: 'Ryze, The Rune Mage',
    subtext: 'Fragments of the Forbidden Scroll',
    category: 'magic',
    runeSymbol: '🔮',
  },
  {
    id: 'quote-10',
    quote: 'Stars are born in silence and die in fire. Climb Mount Targon only if you are ready to be remade.',
    author: 'Leona & Diana of Targon',
    subtext: 'Chronicles of the Twin Aspects',
    category: 'mystery',
    runeSymbol: '🌙',
  },
  {
    id: 'quote-11',
    quote: 'Down in the Sump, you either build your own future from scrap and chem-light, or you fade into the gray.',
    author: 'Ekko, The Boy Who Shattered Time',
    subtext: 'Murals of the Firelight Tree, Zaun',
    category: 'survival',
    runeSymbol: '⏳',
  },
  {
    id: 'quote-12',
    quote: 'Never one... without the other. Every blade drawn, every die cast, dances before Lamb and Wolf.',
    author: 'Kindred, The Eternal Hunters',
    subtext: 'Whispers Across All Runeterra',
    category: 'mystery',
    runeSymbol: '🐺',
  },
  {
    id: 'quote-13',
    quote: 'I built this hammer with my own two hands. Do not ask a forge-god for miracles when iron and grit will do.',
    author: 'Ornn, The Fire Below the Mountain',
    subtext: 'Songs of Hearth-Home, The Freljord',
    category: 'valor',
    runeSymbol: '🔥',
  },
  {
    id: 'quote-14',
    quote: 'When the Black Mist rolls ashore, light your relic stones and stand shoulder to shoulder.',
    author: 'Lucian & Senna, Sentinels of Light',
    subtext: 'Codex of the Sentinel Sanctuary',
    category: 'brotherhood',
    runeSymbol: '✨',
  },
  {
    id: 'quote-15',
    quote: 'A single Nat 20 steals Baron Nashor; a single Nat 1 makes a story they’ll sing in Bilgewater for a century.',
    author: 'The Wandering Bard of Runeterra',
    subtext: 'Chimes of the Cosmic Meep',
    category: 'destiny',
    runeSymbol: '🎲',
  },
  {
    id: 'quote-16',
    quote: 'Boop! Mortals gaze at the heavens and think their empires grand—yet every star answers my call.',
    author: 'Aurelion Sol, The Star Forger',
    subtext: 'Celestial Reflections Above Runeterra',
    category: 'magic',
    runeSymbol: '🌌',
  },
];

export function getRandomQuote(): RuneterraQuote {
  const index = Math.floor(Math.random() * RUNETERRA_QUOTES.length);
  return RUNETERRA_QUOTES[index];
}
