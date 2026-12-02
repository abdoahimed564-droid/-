import type { ProfileLayoutId, PublicProfile } from '../types/chat';

export type CosmeticCategory =
  | 'Games'
  | 'Animals'
  | 'Fantasy'
  | 'Cosmic'
  | 'Cyber'
  | 'Nature';

export type DecorationMotif =
  | 'cat-ears'
  | 'angry-rage'
  | 'moving-feet'
  | 'fox-ears'
  | 'dragon-horns'
  | 'halo-ring'
  | 'crown-orbit'
  | 'sakura-bloom'
  | 'cyber-visor'
  | 'pixel-spark'
  | 'flame-aura'
  | 'frost-crystals'
  | 'lightning-arc'
  | 'leaf-wreath'
  | 'paw-orbit'
  | 'wings-spread'
  | 'rune-circle'
  | 'crystal-orbit';

export type FrameStyleKind =
  | 'gradient-ring'
  | 'double-ring'
  | 'dashed-orbit'
  | 'neon-glow'
  | 'prismatic'
  | 'gold-bevel';

export type NameplatePattern =
  | 'stars'
  | 'grid'
  | 'waves'
  | 'diagonal'
  | 'dots'
  | 'glow'
  | 'hex'
  | 'petals';

export interface ProfileThemeDef {
  id: string;
  name: string;
  description: string;
  priceCoins: number;
  bannerStyle: string;
  surfaceClass: string;
  isDarkSurface: boolean;
  accentHex: string;
  ringColor: string;
}

export interface ProfileLayoutDef {
  id: ProfileLayoutId;
  name: string;
  description: string;
  priceCoins: number;
}

export interface ProfileDecorationDef {
  id: string;
  name: string;
  category: CosmeticCategory;
  motif: DecorationMotif;
  primaryColor: string;
  secondaryColor: string;
  badgeEmoji: string;
  priceCoins: number;
}

export interface ProfileFrameDef {
  id: string;
  name: string;
  category: CosmeticCategory;
  kind: FrameStyleKind;
  primaryColor: string;
  secondaryColor: string;
  glowColor: string;
  priceCoins: number;
}

export interface ProfileNameplateDef {
  id: string;
  name: string;
  category: CosmeticCategory;
  gradientStyle: string;
  accentHex: string;
  pattern: NameplatePattern;
  priceCoins: number;
}

export type FontCategory =
  | 'Gothic'
  | 'Street'
  | 'Cyber'
  | 'Metal'
  | 'Arcade'
  | 'Poster'
  | 'Luxury'
  | 'Script';

export interface ProfileFontDef {
  id: string;
  name: string;
  category: FontCategory;
  cssFamily: string;
  letterSpacing?: string;
  fontWeight?: number;
  textTransform?: 'uppercase' | 'none';
  tagline: string;
  priceCoins: number;
}

export const COSMETIC_CATEGORIES: CosmeticCategory[] = [
  'Games',
  'Animals',
  'Fantasy',
  'Cosmic',
  'Cyber',
  'Nature',
];

export const FONT_CATEGORIES: FontCategory[] = [
  'Gothic',
  'Street',
  'Cyber',
  'Metal',
  'Arcade',
  'Poster',
  'Luxury',
  'Script',
];

export const PROFILE_FONTS: ProfileFontDef[] = [
  {
    id: 'default',
    name: 'Haven Clean',
    category: 'Cyber',
    cssFamily: "'Plus Jakarta Sans', sans-serif",
    fontWeight: 700,
    tagline: 'Sharp modern workspace display',
    priceCoins: 0,
  },
  {
    id: 'gothic-blackletter',
    name: 'Dark Blackletter',
    category: 'Gothic',
    cssFamily: "'UnifrakturMaguntia', serif",
    letterSpacing: '0.03em',
    tagline: 'Old-world cathedral blackletter',
    priceCoins: 8,
  },
  {
    id: 'pirate-crimson',
    name: 'Outlaw Serif',
    category: 'Gothic',
    cssFamily: "'Pirata One', serif",
    letterSpacing: '0.03em',
    tagline: 'Bold pirate & outlaw gothic',
    priceCoins: 7,
  },
  {
    id: 'metal-mania',
    name: 'Heavy Metal',
    category: 'Metal',
    cssFamily: "'Metal Mania', cursive",
    letterSpacing: '0.04em',
    tagline: 'Spiked thrash metal stage lettering',
    priceCoins: 10,
  },
  {
    id: 'new-rocker',
    name: 'Hard Rocker',
    category: 'Metal',
    cssFamily: "'New Rocker', cursive",
    letterSpacing: '0.02em',
    tagline: 'Chrome rock & grunge energy',
    priceCoins: 9,
  },
  {
    id: 'nosifer-drip',
    name: 'Blood Drip',
    category: 'Metal',
    cssFamily: "'Nosifer', cursive",
    letterSpacing: '0.02em',
    tagline: 'Dripping horror boss tag',
    priceCoins: 14,
  },
  {
    id: 'creepster-slime',
    name: 'Monster Slime',
    category: 'Metal',
    cssFamily: "'Creepster', cursive",
    letterSpacing: '0.04em',
    tagline: 'Wicked spooky poster title',
    priceCoins: 8,
  },
  {
    id: 'rubik-glitch',
    name: 'Zero-Day Glitch',
    category: 'Cyber',
    cssFamily: "'Rubik Glitch', system-ui",
    letterSpacing: '0.03em',
    tagline: 'Corrupted cybernet interference',
    priceCoins: 16,
  },
  {
    id: 'orbitron-hud',
    name: 'Cyber Orbitron',
    category: 'Cyber',
    cssFamily: "'Orbitron', sans-serif",
    fontWeight: 900,
    letterSpacing: '0.05em',
    tagline: 'Razor sci-fi mech telemetry',
    priceCoins: 11,
  },
  {
    id: 'audiowide-neon',
    name: 'Neon Wide',
    category: 'Cyber',
    cssFamily: "'Audiowide', sans-serif",
    letterSpacing: '0.04em',
    tagline: 'Wide synthwave racing badge',
    priceCoins: 9,
  },
  {
    id: 'chakra-tactical',
    name: 'Mecha Tactical',
    category: 'Cyber',
    cssFamily: "'Chakra Petch', sans-serif",
    fontWeight: 700,
    letterSpacing: '0.04em',
    textTransform: 'uppercase',
    tagline: 'Chamfered armored squad font',
    priceCoins: 7,
  },
  {
    id: 'black-ops-stencil',
    name: 'Spec-Ops Stencil',
    category: 'Poster',
    cssFamily: "'Black Ops One', system-ui",
    letterSpacing: '0.03em',
    tagline: 'Heavy tactical stencil stamp',
    priceCoins: 10,
  },
  {
    id: 'sedgwick-graffiti',
    name: 'Street Tag',
    category: 'Street',
    cssFamily: "'Sedgwick Ave Display', cursive",
    letterSpacing: '0.03em',
    tagline: 'Subway wall wildstyle marker',
    priceCoins: 12,
  },
  {
    id: 'rubik-wet-paint',
    name: 'Spray Drip',
    category: 'Street',
    cssFamily: "'Rubik Wet Paint', system-ui",
    letterSpacing: '0.02em',
    tagline: 'Fresh aerosol graffiti drip',
    priceCoins: 15,
  },
  {
    id: 'permanent-marker',
    name: 'Sharpie Slap',
    category: 'Street',
    cssFamily: "'Permanent Marker', cursive",
    letterSpacing: '0.02em',
    tagline: 'Raw hand-inked street signature',
    priceCoins: 8,
  },
  {
    id: 'trade-winds-slash',
    name: 'Katana Brush',
    category: 'Street',
    cssFamily: "'Trade Winds', system-ui",
    letterSpacing: '0.03em',
    tagline: 'Dynamic ninja ink slash',
    priceCoins: 11,
  },
  {
    id: 'anton-heavy',
    name: 'Titanium Block',
    category: 'Poster',
    cssFamily: "'Anton', sans-serif",
    letterSpacing: '0.04em',
    textTransform: 'uppercase',
    tagline: 'Ultra-bold billboard impact',
    priceCoins: 6,
  },
  {
    id: 'bebas-poster',
    name: 'Highrise Tall',
    category: 'Poster',
    cssFamily: "'Bebas Neue', sans-serif",
    letterSpacing: '0.06em',
    textTransform: 'uppercase',
    tagline: 'Sleek condensed movie title',
    priceCoins: 6,
  },
  {
    id: 'russo-armor',
    name: 'Esports Pro',
    category: 'Poster',
    cssFamily: "'Russo One', sans-serif",
    letterSpacing: '0.03em',
    tagline: 'Championship clan nameplate',
    priceCoins: 8,
  },
  {
    id: 'syne-avant',
    name: 'Avant Hype',
    category: 'Poster',
    cssFamily: "'Syne', sans-serif",
    fontWeight: 800,
    letterSpacing: '-0.02em',
    tagline: 'Hyper-modern editorial flex',
    priceCoins: 9,
  },
  {
    id: 'bangers-comic',
    name: 'Manga Boom',
    category: 'Arcade',
    cssFamily: "'Bangers', system-ui",
    letterSpacing: '0.06em',
    tagline: 'Explosive anime action punch',
    priceCoins: 8,
  },
  {
    id: 'bungee-3d',
    name: 'Arcade Block',
    category: 'Arcade',
    cssFamily: "'Bungee', sans-serif",
    letterSpacing: '0.03em',
    tagline: 'Chunky urban marquee sign',
    priceCoins: 10,
  },
  {
    id: 'press-start-pixel',
    name: '8-Bit Retro',
    category: 'Arcade',
    cssFamily: "'Press Start 2P', monospace",
    letterSpacing: '0.02em',
    tagline: 'Classic console high-score',
    priceCoins: 13,
  },
  {
    id: 'silkscreen-pixel',
    name: 'Crisp Pixel',
    category: 'Arcade',
    cssFamily: "'Silkscreen', monospace",
    fontWeight: 700,
    tagline: 'Readable bitmap HUD type',
    priceCoins: 9,
  },
  {
    id: 'monoton-neon',
    name: 'Laser Tube',
    category: 'Arcade',
    cssFamily: "'Monoton', sans-serif",
    letterSpacing: '0.05em',
    tagline: 'Double-line Miami neon sign',
    priceCoins: 14,
  },
  {
    id: 'righteous-synth',
    name: 'Synthwave Smooth',
    category: 'Cyber',
    cssFamily: "'Righteous', sans-serif",
    letterSpacing: '0.03em',
    tagline: 'Retro-future geometric curve',
    priceCoins: 7,
  },
  {
    id: 'cinzel-sovereign',
    name: 'Royal Sovereign',
    category: 'Luxury',
    cssFamily: "'Cinzel', serif",
    fontWeight: 900,
    letterSpacing: '0.06em',
    textTransform: 'uppercase',
    tagline: 'Carved Roman marble crest',
    priceCoins: 12,
  },
  {
    id: 'playfair-atelier',
    name: 'Vogue Italic',
    category: 'Luxury',
    cssFamily: "'Playfair Display', serif",
    fontWeight: 700,
    tagline: 'High-fashion editorial serif',
    priceCoins: 10,
  },
  {
    id: 'fascinate-deco',
    name: 'Art Deco Inline',
    category: 'Luxury',
    cssFamily: "'Fascinate Inline', system-ui",
    letterSpacing: '0.04em',
    tagline: 'Gilded 1920s penthouse display',
    priceCoins: 13,
  },
  {
    id: 'special-elite',
    name: 'Classified Intel',
    category: 'Luxury',
    cssFamily: "'Special Elite', monospace",
    letterSpacing: '0.02em',
    tagline: 'Declassified dossier typewriter',
    priceCoins: 8,
  },
  {
    id: 'pacifico-neon',
    name: 'Sunset Script',
    category: 'Script',
    cssFamily: "'Pacifico', cursive",
    letterSpacing: '0.01em',
    tagline: 'Smooth brush calligraphy wave',
    priceCoins: 9,
  },
];

export const PROFILE_THEMES: ProfileThemeDef[] = [
  {
    id: 'default',
    name: 'Haven Slate',
    description: 'Crisp minimalist card matching your workspace mode.',
    priceCoins: 0,
    bannerStyle: 'linear-gradient(135deg, #0f172a 0%, #334155 100%)',
    surfaceClass: 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white border-slate-200 dark:border-slate-800',
    isDarkSurface: false,
    accentHex: '#059669',
    ringColor: '#10b981',
  },
  {
    id: 'emerald-mist',
    name: 'Emerald Forest',
    description: 'Deep botanical emerald gradient with soft mint glow.',
    priceCoins: 5,
    bannerStyle: 'linear-gradient(135deg, #064e3b 0%, #059669 55%, #34d399 100%)',
    surfaceClass: 'bg-gradient-to-b from-emerald-950 via-slate-950 to-slate-950 text-white border-emerald-700/60',
    isDarkSurface: true,
    accentHex: '#34d399',
    ringColor: '#34d399',
  },
  {
    id: 'midnight-neon',
    name: 'Midnight Pulse',
    description: 'Electric cobalt and cyan Discord Nitro-inspired night palette.',
    priceCoins: 10,
    bannerStyle: 'linear-gradient(135deg, #090d24 0%, #1d4ed8 55%, #06b6d4 100%)',
    surfaceClass: 'bg-gradient-to-b from-slate-950 via-[#0a1230] to-slate-950 text-white border-cyan-500/40',
    isDarkSurface: true,
    accentHex: '#22d3ee',
    ringColor: '#22d3ee',
  },
  {
    id: 'sunset-coral',
    name: 'Sunset Ember',
    description: 'Warm amber, rosewood, and twilight magenta gradient.',
    priceCoins: 12,
    bannerStyle: 'linear-gradient(135deg, #7c2d12 0%, #e11d48 55%, #f59e0b 100%)',
    surfaceClass: 'bg-gradient-to-b from-[#2b1019] via-[#1b101b] to-slate-950 text-white border-rose-500/40',
    isDarkSurface: true,
    accentHex: '#fb7185',
    ringColor: '#f59e0b',
  },
  {
    id: 'cyber-violet',
    name: 'Synth Violet',
    description: 'Rich indigo and ultraviolet gradient for standout profiles.',
    priceCoins: 18,
    bannerStyle: 'linear-gradient(135deg, #31105f 0%, #7c3aed 55%, #ec4899 100%)',
    surfaceClass: 'bg-gradient-to-b from-[#1f0d3b] via-[#130b24] to-slate-950 text-white border-violet-500/45',
    isDarkSurface: true,
    accentHex: '#c084fc',
    ringColor: '#a855f7',
  },
  {
    id: 'gold-obsidian',
    name: 'Obsidian Gold',
    description: 'Luxury matte obsidian card trimmed in brushed 24k gold.',
    priceCoins: 25,
    bannerStyle: 'linear-gradient(135deg, #18181b 0%, #92400e 50%, #fbbf24 100%)',
    surfaceClass: 'bg-gradient-to-b from-zinc-950 via-[#18140c] to-zinc-950 text-amber-50 border-amber-500/50',
    isDarkSurface: true,
    accentHex: '#fbbf24',
    ringColor: '#f59e0b',
  },
];

export const PROFILE_LAYOUTS: ProfileLayoutDef[] = [
  {
    id: 'classic',
    name: 'Classic Card',
    description: 'Clean top banner with stacked bio and security badge.',
    priceCoins: 0,
  },
  {
    id: 'gradient-pro',
    name: 'Nitro Aura',
    description: 'Full-bleed glowing top cover with centered identity header and sleek badge bar.',
    priceCoins: 8,
  },
  {
    id: 'split-showcase',
    name: 'Split Showcase',
    description: 'Two-column profile showcase separating avatar presence from bio & E2EE panel.',
    priceCoins: 15,
  },
  {
    id: 'obsidian-bento',
    name: 'Bento Grid',
    description: 'Structured modular tiles for custom status, bio, and verification.',
    priceCoins: 20,
  },
];

const CATEGORY_SEEDS: Record<
  CosmeticCategory,
  {
    subjects: string[];
    adjectives: string[];
    motifs: DecorationMotif[];
    palettes: Array<[string, string]>;
    emojis: string[];
  }
> = {
  Games: {
    subjects: [
      'Pixel Controller',
      'Raid Boss',
      'Loot Crate',
      'Critical Strike',
      'Speedrun Timer',
      'Respawn Beacon',
      'Quest Scroll',
      'Arcade Cabinet',
      'Mana Flask',
      'High Score',
      'Ranked Trophy',
      'Boss Arena',
      'Save Crystal',
      'Combo Chain',
      'Co-Op Squad',
      'Dungeon Key',
      'Stealth Cloak',
      'Shield Parry',
      'Victory Crown',
      'Retro Cartridge',
    ],
    adjectives: ['8-Bit', 'Mythic', 'Radiant', 'Turbo', 'Overclocked', 'Legendary'],
    motifs: ['pixel-spark', 'crown-orbit', 'lightning-arc', 'crystal-orbit', 'rune-circle'],
    palettes: [
      ['#6366f1', '#22d3ee'],
      ['#f59e0b', '#ef4444'],
      ['#10b981', '#a3e635'],
      ['#ec4899', '#8b5cf6'],
      ['#3b82f6', '#fbbf24'],
    ],
    emojis: ['🎮', '🕹️', '🏆', '⚔️', '🛡️', '💎', '⚡', '🎯'],
  },
  Animals: {
    subjects: [
      'Neko Whiskers',
      'Kitsune Fox',
      'Timber Wolf',
      'Snow Owl',
      'Axolotl Splash',
      'Shiba Inu',
      'Bengal Tiger',
      'Panda Bamboo',
      'Red Panda',
      'Koi Spirit',
      'Arctic Penguin',
      'Crowned Frog',
      'Raven Feather',
      'Honey Bee',
      'Sky Falcon',
      'Bunny Hop',
      'Capybara Chill',
      'Lynx Gaze',
      'Otter Drift',
      'Panther Prowl',
    ],
    adjectives: ['Fluffy', 'Feral', 'Golden', 'Frosty', 'Shadow', 'Lucky'],
    motifs: ['cat-ears', 'moving-feet', 'fox-ears', 'paw-orbit', 'angry-rage', 'wings-spread'],
    palettes: [
      ['#f97316', '#fde047'],
      ['#ec4899', '#f9a8d4'],
      ['#06b6d4', '#38bdf8'],
      ['#22c55e', '#86efac'],
      ['#a855f7', '#c084fc'],
    ],
    emojis: ['🐱', '🦊', '🐺', '🦉', '🐾', '🐼', '🐸', '💢'],
  },
  Fantasy: {
    subjects: [
      'Dragon Sovereign',
      'Phoenix Rebirth',
      'Sakura Shrine',
      'Arcane Grimoire',
      'Valkyrie Wings',
      'Elven Circlet',
      'Alchemist Seal',
      'Demon Horns',
      'Seraph Halo',
      'Chrono Rune',
      'Moonlit Katana',
      'Goblin Gold',
      'Titan Armor',
      'Fairy Dust',
      'Griffin Crest',
      'Shadow Monarch',
      'Celestial Harp',
      'Starlight Wand',
      'Obsidian Fang',
      'Enchanted Rose',
    ],
    adjectives: ['Ancient', 'Cursed', 'Sacred', 'Imperial', 'Mystic', 'Runed'],
    motifs: ['dragon-horns', 'wings-spread', 'sakura-bloom', 'halo-ring', 'rune-circle'],
    palettes: [
      ['#ef4444', '#f59e0b'],
      ['#f472b6', '#fb7185'],
      ['#8b5cf6', '#f43f5e'],
      ['#eab308', '#fef08a'],
      ['#14b8a6', '#a855f7'],
    ],
    emojis: ['🐉', '🔥', '🌸', '✨', '👑', '🪽', '🔮', '🗡️'],
  },
  Cosmic: {
    subjects: [
      'Nebula Drift',
      'Event Horizon',
      'Saturn Rings',
      'Solar Flare',
      'Lunar Eclipse',
      'Pulsar Beam',
      'Supernova Core',
      'Comet Tail',
      'Starfield Orbit',
      'Astral Compass',
      'Meteor Shower',
      'Gravity Well',
      'Void Singularity',
      'Galaxy Spiral',
      'Quasar Pulse',
      'Aurora Zenith',
      'Binary Star',
      'Warp Tunnel',
      'Stardust Veil',
      'Moon Phase',
    ],
    adjectives: ['Deep Space', 'Astral', 'Orbital', 'Quantum', 'Radiant', 'Infinite'],
    motifs: ['halo-ring', 'crystal-orbit', 'rune-circle', 'lightning-arc'],
    palettes: [
      ['#3b82f6', '#a855f7'],
      ['#06b6d4', '#6366f1'],
      ['#f43f5e', '#8b5cf6'],
      ['#0ea5e9', '#34d399'],
      ['#fbbf24', '#ec4899'],
    ],
    emojis: ['🪐', '🌌', '☄️', '🌙', '⭐', '✨', '🛸', '🌞'],
  },
  Cyber: {
    subjects: [
      'Neural Visor',
      'Matrix Code',
      'Synthwave Grid',
      'Laser Matrix',
      'Glitch Protocol',
      'Holo HUD',
      'Circuit Core',
      'Cyber Katana',
      'Zero-Day Shield',
      'Neon Overdrive',
      'Mecha Frame',
      'Plasma Coil',
      'Packet Storm',
      'Byte Pulse',
      'Optical Link',
      'Quantum Chip',
      'Firewall Ring',
      'Chrome Vector',
      'Subspace Radar',
      'Decrypt Key',
    ],
    adjectives: ['Hyper', 'Chrome', 'Encrypted', 'Neon', 'Holo', 'Binary'],
    motifs: ['cyber-visor', 'lightning-arc', 'pixel-spark', 'crystal-orbit'],
    palettes: [
      ['#22d3ee', '#ec4899'],
      ['#10b981', '#06b6d4'],
      ['#f43f5e', '#fbbf24'],
      ['#6366f1', '#e879f9'],
      ['#0ea5e9', '#22c55e'],
    ],
    emojis: ['🤖', '⚡', '🕶️', '💠', '🛰️', '🔐', '📡', '🔋'],
  },
  Nature: {
    subjects: [
      'Sakura Petal',
      'Thunderbolt',
      'Glacier Frost',
      'Inferno Flame',
      'Tidal Wave',
      'Emerald Vine',
      'Autumn Maple',
      'Desert Mirage',
      'Alpine Mist',
      'Storm Cloud',
      'Coral Reef',
      'Bamboo Grove',
      'Sunflower Crown',
      'Crystal Cave',
      'Volcanic Ash',
      'Monsoon Drop',
      'Mossy Stone',
      'Amber Honey',
      'Lotus Pond',
      'Boreal Wind',
    ],
    adjectives: ['Wild', 'Serene', 'Tempest', 'Primal', 'Blazing', 'Dewy'],
    motifs: ['leaf-wreath', 'sakura-bloom', 'frost-crystals', 'flame-aura', 'lightning-arc'],
    palettes: [
      ['#10b981', '#34d399'],
      ['#38bdf8', '#e0f2fe'],
      ['#f97316', '#ef4444'],
      ['#f472b6', '#fbcfe8'],
      ['#eab308', '#84cc16'],
    ],
    emojis: ['🌿', '❄️', '🌊', '🔥', '🌺', '⚡', '🍁', '🪷'],
  },
};

const FRAME_ADJECTIVES = [
  'Gilded',
  'Prismatic',
  'Chromatic',
  'Vanguard',
  'Celestial',
  'Shadowforged',
  'Emerald',
  'Cobalt',
  'Crimson',
  'Radiant',
  'Abyssal',
  'Solar',
];

const FRAME_KINDS: FrameStyleKind[] = [
  'gradient-ring',
  'double-ring',
  'dashed-orbit',
  'neon-glow',
  'prismatic',
  'gold-bevel',
];

const NAMEPLATE_PATTERNS: NameplatePattern[] = [
  'stars',
  'grid',
  'waves',
  'diagonal',
  'dots',
  'glow',
  'hex',
  'petals',
];

const FEATURED_ANIMATED_DECORATIONS: ProfileDecorationDef[] = [
  {
    id: 'dec-cat-ears-neon',
    name: 'Neko Cat Ears (Animated)',
    category: 'Animals',
    motif: 'cat-ears',
    primaryColor: '#ec4899',
    secondaryColor: '#f9a8d4',
    badgeEmoji: '🐱',
    priceCoins: 8,
  },
  {
    id: 'dec-cat-ears-cyber',
    name: 'Cyber Neko Ears (Animated)',
    category: 'Cyber',
    motif: 'cat-ears',
    primaryColor: '#22d3ee',
    secondaryColor: '#a855f7',
    badgeEmoji: '🎧',
    priceCoins: 12,
  },
  {
    id: 'dec-cat-ears-shadow',
    name: 'Midnight Kitty Ears (Animated)',
    category: 'Animals',
    motif: 'cat-ears',
    primaryColor: '#8b5cf6',
    secondaryColor: '#f472b6',
    badgeEmoji: '🐈‍⬛',
    priceCoins: 10,
  },
  {
    id: 'dec-angry-rage',
    name: 'Angry Rage Mode (Animated)',
    category: 'Games',
    motif: 'angry-rage',
    primaryColor: '#ef4444',
    secondaryColor: '#fbbf24',
    badgeEmoji: '💢',
    priceCoins: 10,
  },
  {
    id: 'dec-angry-crimson',
    name: 'Crimson Fury Vein (Animated)',
    category: 'Fantasy',
    motif: 'angry-rage',
    primaryColor: '#f43f5e',
    secondaryColor: '#fb7185',
    badgeEmoji: '😡',
    priceCoins: 14,
  },
  {
    id: 'dec-moving-feet-sneakers',
    name: 'Walking Feet Sneakers (Animated)',
    category: 'Games',
    motif: 'moving-feet',
    primaryColor: '#22d3ee',
    secondaryColor: '#f59e0b',
    badgeEmoji: '👟',
    priceCoins: 10,
  },
  {
    id: 'dec-moving-feet-paws',
    name: 'Tip-Tap Kitty Feet (Animated)',
    category: 'Animals',
    motif: 'moving-feet',
    primaryColor: '#fb7185',
    secondaryColor: '#fde047',
    badgeEmoji: '🐾',
    priceCoins: 12,
  },
  {
    id: 'dec-moving-feet-turbo',
    name: 'Turbo Dash Feet (Animated)',
    category: 'Cyber',
    motif: 'moving-feet',
    primaryColor: '#10b981',
    secondaryColor: '#38bdf8',
    badgeEmoji: '🦶',
    priceCoins: 15,
  },
  {
    id: 'dec-dragon-horns-inferno',
    name: 'Inferno Dragon Horns',
    category: 'Fantasy',
    motif: 'dragon-horns',
    primaryColor: '#ef4444',
    secondaryColor: '#f59e0b',
    badgeEmoji: '🐉',
    priceCoins: 16,
  },
  {
    id: 'dec-seraph-wings-gold',
    name: 'Seraphim Wings (Animated)',
    category: 'Cosmic',
    motif: 'wings-spread',
    primaryColor: '#fbbf24',
    secondaryColor: '#e0f2fe',
    badgeEmoji: '🪽',
    priceCoins: 18,
  },
];

function buildProfileDecorations(): ProfileDecorationDef[] {
  const list: ProfileDecorationDef[] = [
    {
      id: 'none',
      name: 'No Decoration',
      category: 'Games',
      motif: 'halo-ring',
      primaryColor: '#64748b',
      secondaryColor: '#94a3b8',
      badgeEmoji: '○',
      priceCoins: 0,
    },
    ...FEATURED_ANIMATED_DECORATIONS,
  ];

  // Fill remaining slots up to 200 total themed decorations!
  let count = 0;
  for (let round = 0; round < 34 && list.length < 200; round++) {
    for (const cat of COSMETIC_CATEGORIES) {
      if (list.length >= 200) break;
      const seed = CATEGORY_SEEDS[cat];
      const subject = seed.subjects[round % seed.subjects.length];
      const adjIdx = Math.floor(round / seed.subjects.length) + (count % seed.adjectives.length);
      const adj = round < seed.subjects.length ? '' : `${seed.adjectives[adjIdx % seed.adjectives.length]} `;
      const name = `${adj}${subject}`;
      const motif = seed.motifs[count % seed.motifs.length];
      const palette = seed.palettes[(count + round) % seed.palettes.length];
      const badgeEmoji = seed.emojis[count % seed.emojis.length];
      const priceCoins = 3 + ((count * 3 + round * 2) % 33);

      list.push({
        id: `dec-${cat.toLowerCase()}-${String(count + 1).padStart(3, '0')}`,
        name,
        category: cat,
        motif,
        primaryColor: palette[0],
        secondaryColor: palette[1],
        badgeEmoji,
        priceCoins,
      });
      count++;
    }
  }
  return list;
}

function buildProfileFrames(): ProfileFrameDef[] {
  const list: ProfileFrameDef[] = [
    {
      id: 'none',
      name: 'Clean Circle',
      category: 'Games',
      kind: 'gradient-ring',
      primaryColor: '#334155',
      secondaryColor: '#64748b',
      glowColor: 'rgba(100,116,139,0.2)',
      priceCoins: 0,
    },
  ];

  let count = 0;
  for (let round = 0; round < 34 && list.length < 200; round++) {
    for (const cat of COSMETIC_CATEGORIES) {
      if (list.length >= 200) break;
      const seed = CATEGORY_SEEDS[cat];
      const subject = seed.subjects[(round + 3) % seed.subjects.length];
      const adj = FRAME_ADJECTIVES[(count + round) % FRAME_ADJECTIVES.length];
      const kind = FRAME_KINDS[(count + round) % FRAME_KINDS.length];
      const palette = seed.palettes[(count * 2 + round) % seed.palettes.length];

      list.push({
        id: `frm-${cat.toLowerCase()}-${String(count + 1).padStart(3, '0')}`,
        name: `${adj} ${subject.split(' ')[0]} Frame`,
        category: cat,
        kind,
        primaryColor: palette[0],
        secondaryColor: palette[1],
        glowColor: `${palette[0]}66`,
        priceCoins: 4 + ((count * 5 + round) % 36),
      });
      count++;
    }
  }
  return list;
}

function buildProfileNameplates(): ProfileNameplateDef[] {
  const list: ProfileNameplateDef[] = [
    {
      id: 'none',
      name: 'Standard Plate',
      category: 'Games',
      gradientStyle: 'transparent',
      accentHex: '#10b981',
      pattern: 'glow',
      priceCoins: 0,
    },
  ];

  let count = 0;
  for (let round = 0; round < 17 && list.length < 100; round++) {
    for (const cat of COSMETIC_CATEGORIES) {
      if (list.length >= 100) break;
      const seed = CATEGORY_SEEDS[cat];
      const subject = seed.subjects[(round + 7) % seed.subjects.length];
      const adj = seed.adjectives[(count + round) % seed.adjectives.length];
      const palette = seed.palettes[(count + round * 2) % seed.palettes.length];
      const pattern = NAMEPLATE_PATTERNS[(count + round) % NAMEPLATE_PATTERNS.length];

      list.push({
        id: `np-${cat.toLowerCase()}-${String(count + 1).padStart(3, '0')}`,
        name: `${adj} ${subject} Plate`,
        category: cat,
        gradientStyle: `linear-gradient(115deg, ${palette[0]}38 0%, ${palette[1]}28 60%, rgba(15,23,42,0.75) 100%)`,
        accentHex: palette[0],
        pattern,
        priceCoins: 5 + ((count * 4 + round * 3) % 30),
      });
      count++;
    }
  }
  return list;
}

export const PROFILE_DECORATIONS: ProfileDecorationDef[] = buildProfileDecorations();
export const PROFILE_FRAMES: ProfileFrameDef[] = buildProfileFrames();
export const PROFILE_NAMEPLATES: ProfileNameplateDef[] = buildProfileNameplates();

export function isVipActive(profile: PublicProfile | null | undefined): boolean {
  return Boolean(profile?.isVip);
}

export function isLifetimeVip(profile: PublicProfile | null | undefined): boolean {
  return Boolean(profile?.isVip && profile?.vipTier === 'lifetime');
}

export function hasCosmeticUnlocked(
  profile: PublicProfile | null | undefined,
  cosmeticKey: string,
  priceCoins: number
): boolean {
  if (priceCoins === 0) return true;
  if (isVipActive(profile)) return true;
  return Boolean(profile?.unlockedCosmetics?.includes(cosmeticKey));
}

export function getProfileTheme(themeId?: string): ProfileThemeDef {
  return PROFILE_THEMES.find((t) => t.id === themeId) || PROFILE_THEMES[0];
}

export function getProfileLayout(layoutId?: string): ProfileLayoutDef {
  return PROFILE_LAYOUTS.find((l) => l.id === layoutId) || PROFILE_LAYOUTS[0];
}

export function getProfileDecoration(decorationId?: string): ProfileDecorationDef | null {
  if (!decorationId || decorationId === 'none') return null;
  return PROFILE_DECORATIONS.find((d) => d.id === decorationId) || null;
}

export function getProfileFrame(frameId?: string): ProfileFrameDef | null {
  if (!frameId || frameId === 'none') return null;
  return PROFILE_FRAMES.find((f) => f.id === frameId) || null;
}

export function getProfileNameplate(nameplateId?: string): ProfileNameplateDef | null {
  if (!nameplateId || nameplateId === 'none') return null;
  return PROFILE_NAMEPLATES.find((n) => n.id === nameplateId) || null;
}

export function getProfileFont(fontId?: string): ProfileFontDef {
  return PROFILE_FONTS.find((f) => f.id === fontId) || PROFILE_FONTS[0];
}
