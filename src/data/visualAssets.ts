import arenaSunlitPlains from '../assets/images/arena_sunlit_plains_1795977815749.jpg';
import arenaFreljordFrostlands from '../assets/images/arena_freljord_frostlands_1795977816693.jpg';
import arenaZaunSump from '../assets/images/arena_zaun_sump_1795977818768.jpg';
import arenaShadowIsles from '../assets/images/arena_shadow_isles_1795977818364.jpg';
import patchSeason1BattlePass from '../assets/images/patch_season1_battlepass_1795977820511.jpg';
import patchOrnnMasterworkForge from '../assets/images/patch_ornn_masterwork_forge_1795977821148.jpg';
import hextechVaultPuzzle from '../assets/images/hextech_vault_puzzle_1795983498079.jpg';
import runeterraTrophyHall from '../assets/images/runeterra_trophy_hall_1795983498532.jpg';
import bilgewaterBlackMarket from '../assets/images/bilgewater_black_market_1795983499657.jpg';
import wantedBountyBoard from '../assets/images/wanted_bounty_board_1795983500594.jpg';
import soloIronReturnLobby from '../assets/images/solo_iron_return_lobby_1796009496391.jpg';
import soloMordekaiserBastion from '../assets/images/solo_mordekaiser_bastion_1796009497210.jpg';
import soloTavernHearth from '../assets/images/solo_tavern_hearth_1796009498566.jpg';
import soloNpcWardenPortrait from '../assets/images/solo_npc_warden_portrait_1796009499909.jpg';
import { ArenaLocation } from '../types';

export const GENERATED_ART = {
  sunlitPlains: arenaSunlitPlains,
  freljordFrostlands: arenaFreljordFrostlands,
  zaunSump: arenaZaunSump,
  shadowIsles: arenaShadowIsles,
  season1BattlePass: patchSeason1BattlePass,
  ornnMasterworkForge: patchOrnnMasterworkForge,
  hextechVaultPuzzle,
  runeterraTrophyHall,
  bilgewaterBlackMarket,
  wantedBountyBoard,
  soloIronReturnLobby,
  soloMordekaiserBastion,
  soloTavernHearth,
  soloNpcWardenPortrait,
} as const;

export type AmbientOverlayKind = 'sunbeams' | 'snow' | 'mist' | 'spores' | 'embers' | 'arcane';

export interface ArenaVisualProfile {
  bannerUrl: string;
  overlayKind: AmbientOverlayKind;
  overlayLabel: string;
  vignetteTint: string;
  accentHex: string;
}

/**
 * Resolves any of the 41 Runeterra Arena Locations to its cinematic 16:9 landscape
 * banner illustration + live GPU-animated weather/ambient overlay.
 */
export function getArenaVisualProfile(location: ArenaLocation): ArenaVisualProfile {
  const id = (location.id || '').toLowerCase();
  const tag = `${location.name} ${location.regionTag} ${location.subtitle}`.toLowerCase();

  // 1. Freljord / Frost / Mountain / Howling Abyss
  if (
    id.includes('howling_abyss') ||
    id.includes('freljord') ||
    id.includes('mountain') ||
    id.includes('targon') ||
    tag.includes('frost') ||
    tag.includes('ice') ||
    tag.includes('blizzard') ||
    tag.includes('glacier') ||
    tag.includes('rakelstake') ||
    tag.includes('avarosa') ||
    tag.includes('frostguard')
  ) {
    return {
      bannerUrl: GENERATED_ART.freljordFrostlands,
      overlayKind: 'snow',
      overlayLabel: 'Drifting True-Ice Snowfall',
      vignetteTint: 'from-[#03101f]/85 via-[#071a30]/35 to-transparent',
      accentHex: '#38bdf8',
    };
  }

  // 2. Shadow Isles / Void / Dungeon / Mist
  if (
    id.includes('shadow_isles') ||
    id.includes('void') ||
    id.includes('dungeon') ||
    id.includes('helia') ||
    tag.includes('mist') ||
    tag.includes('shadow') ||
    tag.includes('void') ||
    tag.includes('icathia') ||
    tag.includes('ruined')
  ) {
    return {
      bannerUrl: GENERATED_ART.shadowIsles,
      overlayKind: 'mist',
      overlayLabel: id.includes('void') ? 'Void Entropy Spores' : 'Swirling Black Mist',
      vignetteTint: 'from-[#031112]/90 via-[#051d1e]/40 to-transparent',
      accentHex: id.includes('void') ? '#c084fc' : '#2dd4bf',
    };
  }

  // 3. Zaun / Piltover / City / Skyship / Harbor
  if (
    id.includes('zaun') ||
    id.includes('piltover') ||
    id.includes('city_streets') ||
    id.includes('skyship') ||
    id.includes('harbor') ||
    id.includes('bilgewater') ||
    tag.includes('sump') ||
    tag.includes('chem') ||
    tag.includes('hextech')
  ) {
    return {
      bannerUrl: GENERATED_ART.zaunSump,
      overlayKind: id.includes('zaun') || tag.includes('sump') ? 'spores' : 'arcane',
      overlayLabel:
        id.includes('zaun') || tag.includes('sump')
          ? 'Rising Chem-Gray Spores'
          : 'Drifting Hextech Sparks',
      vignetteTint: 'from-[#051218]/90 via-[#091c22]/40 to-transparent',
      accentHex: '#0ac8b9',
    };
  }

  // 4. Noxus / Volcanic / Desert / Reckoning Pit
  if (
    id.includes('noxian') ||
    id.includes('noxus') ||
    id.includes('desert') ||
    id.includes('shurima') ||
    tag.includes('noxus') ||
    tag.includes('pit') ||
    tag.includes('shurima') ||
    tag.includes('sand') ||
    tag.includes('bastion')
  ) {
    return {
      bannerUrl: GENERATED_ART.ornnMasterworkForge,
      overlayKind: 'embers',
      overlayLabel: 'Glowing Arena Embers',
      vignetteTint: 'from-[#180808]/90 via-[#240d09]/40 to-transparent',
      accentHex: '#fb923c',
    };
  }

  // 5. Enchanted Forest / Ionia / Ixtal / Bandle City
  if (
    id.includes('forest') ||
    id.includes('ionia') ||
    id.includes('ixtal') ||
    id.includes('bandle') ||
    tag.includes('forest') ||
    tag.includes('spirit') ||
    tag.includes('canopy')
  ) {
    return {
      bannerUrl: GENERATED_ART.sunlitPlains,
      overlayKind: 'spores',
      overlayLabel: 'Luminous Spirit Spores',
      vignetteTint: 'from-[#051612]/85 via-[#0a221d]/35 to-transparent',
      accentHex: '#34d399',
    };
  }

  // Default: Open Fields & Sunlit Plains / Demacia
  return {
    bannerUrl: GENERATED_ART.sunlitPlains,
    overlayKind: 'sunbeams',
    overlayLabel: 'Golden Horizon Winds',
    vignetteTint: 'from-[#0a1322]/85 via-[#161c24]/30 to-transparent',
    accentHex: '#facc15',
  };
}

export interface PatchVisualBanner {
  bannerUrl: string;
  tagline: string;
  accentBorder: string;
  accentText: string;
}

/**
 * Returns the hero banner illustration & styling for each major release in the Patch Hub.
 */
export function getPatchVisualBanner(version: string, category: string): PatchVisualBanner {
  const v = version.toLowerCase();
  if (v.includes('3.1') || v.includes('3.0')) {
    return {
      bannerUrl: GENERATED_ART.soloMordekaiserBastion,
      tagline: 'Solo Play RPG · The Iron Return (10 Chapters) · 14 Regions · AI Battle Allies',
      accentBorder: 'border-[#0ac8b9]',
      accentText: 'text-[#0ac8b9]',
    };
  }
  if (v.includes('2.8')) {
    return {
      bannerUrl: GENERATED_ART.hextechVaultPuzzle,
      tagline: 'Hextech Vaults · Void Corruption · Wanted Posters · Trophy Room',
      accentBorder: 'border-fuchsia-400/75',
      accentText: 'text-fuchsia-300',
    };
  }
  if (v.includes('2.7')) {
    return {
      bannerUrl: GENERATED_ART.ornnMasterworkForge,
      tagline: 'Living Warzone · Ornn Masterworks · Mastery Crests & 100 Titles',
      accentBorder: 'border-[#c89b3c]',
      accentText: 'text-[#facc15]',
    };
  }
  if (v.includes('2.6')) {
    return {
      bannerUrl: GENERATED_ART.season1BattlePass,
      tagline: 'Season 1 Battle Pass · Trailers Cinema · Live Terrain Synergies',
      accentBorder: 'border-[#0ac8b9]',
      accentText: 'text-[#0ac8b9]',
    };
  }
  if (v.includes('2.5')) {
    return {
      bannerUrl: GENERATED_ART.zaunSump,
      tagline: 'Hextech Combat Engine · Q/W/E/R Kits · Persistent Item Artwork',
      accentBorder: 'border-cyan-400/70',
      accentText: 'text-cyan-300',
    };
  }
  if (v.includes('2.4') || v.includes('2.2')) {
    return {
      bannerUrl: GENERATED_ART.shadowIsles,
      tagline: 'Villains of Runeterra · Threat Meters · Canon Factions',
      accentBorder: 'border-emerald-400/60',
      accentText: 'text-emerald-300',
    };
  }
  if (v.includes('2.3') || v.includes('1.0')) {
    return {
      bannerUrl: GENERATED_ART.season1BattlePass,
      tagline: 'Hextech Client HUD · 6-Step Champion Creator · 3D Dice',
      accentBorder: 'border-amber-400/60',
      accentText: 'text-amber-300',
    };
  }
  if (v.includes('1.1')) {
    return {
      bannerUrl: GENERATED_ART.freljordFrostlands,
      tagline: 'Dynamic Regional Climates · 1-Year Weather Almanac',
      accentBorder: 'border-sky-400/60',
      accentText: 'text-sky-300',
    };
  }
  if (category === 'World Feature' || v.includes('2.1') || v.includes('2.0')) {
    return {
      bannerUrl: GENERATED_ART.sunlitPlains,
      tagline: 'World of Runeterra · Party Synergies · Multiplayer Sync',
      accentBorder: 'border-[#c89b3c]/70',
      accentText: 'text-[#f0e6d2]',
    };
  }
  return {
    bannerUrl: GENERATED_ART.zaunSump,
    tagline: 'Runeterra Campaign Patch Release',
    accentBorder: 'border-[#785a28]/80',
    accentText: 'text-[#c89b3c]',
  };
}

export interface PatchHighlightThumb {
  thumbUrl: string;
  label: string;
  borderClass: string;
  badgeText: string;
}

/**
 * Matches a patch note bullet point to a framed miniature artwork thumbnail
 * so every highlight reads like an illustrated League of Legends Patch Hub card.
 */
export function getHighlightThumbnail(text: string): PatchHighlightThumb {
  const lower = text.toLowerCase();

  if (lower.includes('iron return') || lower.includes('runestone') || lower.includes('mordekaiser') || lower.includes('citadel')) {
    return {
      thumbUrl: GENERATED_ART.soloMordekaiserBastion,
      label: 'The Iron Return',
      borderClass: 'border-emerald-400/80',
      badgeText: 'STORY',
    };
  }
  if (lower.includes('solo play') || lower.includes('14 story') || lower.includes('zoomable') || lower.includes('story studio') || lower.includes('6-choice')) {
    return {
      thumbUrl: GENERATED_ART.soloIronReturnLobby,
      label: 'Solo Play RPG',
      borderClass: 'border-[#0ac8b9]/80',
      badgeText: 'SOLO',
    };
  }
  if (lower.includes('tavern') || lower.includes('wager') || lower.includes('grimm')) {
    return {
      thumbUrl: GENERATED_ART.soloTavernHearth,
      label: 'Solo Tavern & Bar',
      borderClass: 'border-amber-400/80',
      badgeText: 'TAVERN',
    };
  }
  if (lower.includes('ai battle') || lower.includes('npc personalit') || lower.includes('bond system') || lower.includes('companion')) {
    return {
      thumbUrl: GENERATED_ART.soloNpcWardenPortrait,
      label: 'Allies & Bonds',
      borderClass: 'border-sky-400/80',
      badgeText: 'ALLIES',
    };
  }
  if (lower.includes('vault') || lower.includes('puzzle') || lower.includes('cipher') || lower.includes('bootstrapping') || lower.includes('cloud')) {
    return {
      thumbUrl: GENERATED_ART.hextechVaultPuzzle,
      label: 'Hextech & Cloud',
      borderClass: 'border-[#0ac8b9]/80',
      badgeText: 'VAULT',
    };
  }
  if (lower.includes('trophy') || lower.includes('black market') || lower.includes('auction')) {
    return {
      thumbUrl: GENERATED_ART.runeterraTrophyHall,
      label: 'Trophies & Market',
      borderClass: 'border-[#c89b3c]/80',
      badgeText: 'HALL',
    };
  }
  if (lower.includes('wanted') || lower.includes('heat') || lower.includes('shimmer') || lower.includes('corruption')) {
    return {
      thumbUrl: GENERATED_ART.wantedBountyBoard,
      label: 'Bounties & Heat',
      borderClass: 'border-rose-400/80',
      badgeText: 'WANTED',
    };
  }
  if (lower.includes('battle pass') || lower.includes('season 1') || lower.includes('reward') || lower.includes('trailer')) {
    return {
      thumbUrl: GENERATED_ART.season1BattlePass,
      label: 'Battle Pass & Cinema',
      borderClass: 'border-[#c89b3c]/80',
      badgeText: 'PASS',
    };
  }
  if (lower.includes('ornn') || lower.includes('masterwork') || lower.includes('weapon') || lower.includes('gear') || lower.includes('armory') || lower.includes('forge') || lower.includes('evolution')) {
    return {
      thumbUrl: GENERATED_ART.ornnMasterworkForge,
      label: 'Forge & Gear',
      borderClass: 'border-orange-400/80',
      badgeText: 'FORGE',
    };
  }
  if (lower.includes('villain') || lower.includes('boss') || lower.includes('shadow') || lower.includes('wicked') || lower.includes('threat') || lower.includes('bounty') || lower.includes('shutdown')) {
    return {
      thumbUrl: GENERATED_ART.shadowIsles,
      label: 'Villains & Bounties',
      borderClass: 'border-emerald-400/75',
      badgeText: 'THREAT',
    };
  }
  if (lower.includes('weather') || lower.includes('climate') || lower.includes('freljord') || lower.includes('rest') || lower.includes('camp')) {
    return {
      thumbUrl: GENERATED_ART.freljordFrostlands,
      label: 'Camp & Climate',
      borderClass: 'border-sky-400/75',
      badgeText: 'REALM',
    };
  }
  if (lower.includes('arena') || lower.includes('combat') || lower.includes('dice') || lower.includes('hextech') || lower.includes('hud') || lower.includes('vfx') || lower.includes('mastery')) {
    return {
      thumbUrl: GENERATED_ART.zaunSump,
      label: 'Arena & Hextech',
      borderClass: 'border-[#0ac8b9]/80',
      badgeText: 'ARENA',
    };
  }
  return {
    thumbUrl: GENERATED_ART.sunlitPlains,
    label: 'Runeterra World',
    borderClass: 'border-amber-400/70',
    badgeText: 'LORE',
  };
}
