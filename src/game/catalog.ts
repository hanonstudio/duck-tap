import type { RegularColorId, TileCatalogItem, TileKind } from './types';

export const REGULAR_COLOR_IDS: RegularColorId[] = ['green', 'blue', 'purple'];

export const MASCOT_ASSETS = {
  startDuck: './duck_start.png',
  winDuck: './duck_win.png',
  loseDuck: './duck_lose.png',
  greenStar: './star_green.png',
  megaGreenDuck: './duck_green.png',
} as const;

export const MASCOT_FALLBACKS: Record<keyof typeof MASCOT_ASSETS, readonly string[]> = {
  startDuck: [
    './duck.png',
    './public/assets/aistudio/duck_Small_4d1abbec.jpeg',
    './assets/aistudio/duck_Small_4d1abbec.jpeg',
  ],
  winDuck: [
    './win.png',
    './public/assets/aistudio/win_20aeee20.png',
    './assets/aistudio/win_20aeee20.png',
  ],
  loseDuck: [
    './lose.png',
    './public/assets/aistudio/lose_10199d4d.png',
    './assets/aistudio/lose_10199d4d.png',
  ],
  greenStar: [
    './public/assets/aistudio/green_star_f95b8ae3.png',
    './assets/aistudio/green_star_f95b8ae3.png',
  ],
  megaGreenDuck: [
    './public/assets/aistudio/green_duck_2c8ef9de.png',
    './assets/aistudio/green_duck_2c8ef9de.png',
  ],
};

export const TILE_CATALOG: Record<TileKind, TileCatalogItem> = {
  green: {
    id: 'green',
    name: 'Green Girl',
    roleDescription: 'Regular falling tile · Pop 2+ matching',
    defaultImage: './green.png',
    fallbackImages: [
      './public/assets/aistudio/girl_Small_d615b0fd.jpeg',
      './assets/aistudio/girl_Small_d615b0fd.jpeg',
    ],
    frozenImage: './green_frozen.png',
    frozenFallbackImages: [
      './public/assets/aistudio/hf_20261211_013654_20b88492-8892-4163-8990-239f3e8ba10f.5d278d358ba81313beda6b72b618e5cffd65077ee9b6153c9ed8a3fd9f3690a2_Small_0073c6c7.jpeg',
      './assets/aistudio/hf_20261211_013654_20b88492-8892-4163-8990-239f3e8ba10f.5d278d358ba81313beda6b72b618e5cffd65077ee9b6153c9ed8a3fd9f3690a2_Small_0073c6c7.jpeg',
    ],
    accentHex: '#16A34A',
    ringHex: '#86EFAC',
    softBgHex: '#DCFCE7',
    isPowerUp: false,
  },
  blue: {
    id: 'blue',
    name: 'Blue Boy',
    roleDescription: 'Regular falling tile · Pop 2+ matching',
    defaultImage: './blue.png',
    fallbackImages: [
      './public/assets/aistudio/oud_boy_Small_8d4b3a4a.jpeg',
      './assets/aistudio/oud_boy_Small_8d4b3a4a.jpeg',
    ],
    frozenImage: './blue_frozen.png',
    frozenFallbackImages: [
      './public/assets/aistudio/hf_20261211_013600_a26f095d-5369-4cb6-ab41-060498e924c0.7f1379f62cc27cdc3ae58558df3516e43d8cba7dd889ad0d21ea1ee1b55daa37_Small_9a0959fd.jpeg',
      './assets/aistudio/hf_20261211_013600_a26f095d-5369-4cb6-ab41-060498e924c0.7f1379f62cc27cdc3ae58558df3516e43d8cba7dd889ad0d21ea1ee1b55daa37_Small_9a0959fd.jpeg',
    ],
    accentHex: '#2563EB',
    ringHex: '#93C5FD',
    softBgHex: '#DBEAFE',
    isPowerUp: false,
  },
  purple: {
    id: 'purple',
    name: 'Purple Kid',
    roleDescription: 'Regular falling tile · Pop 2+ matching',
    defaultImage: './purple.png',
    fallbackImages: [
      './public/assets/aistudio/boy_Small_b4041190.jpeg',
      './assets/aistudio/boy_Small_b4041190.jpeg',
    ],
    frozenImage: './purple_frozen.png',
    frozenFallbackImages: [
      './public/assets/aistudio/hf_20261211_013840_58524e65-e94f-4655-a3d3-3134f4021ca2.646e424022a6db643c0d57aacbc6790811a11e4ff55c4fbd4170b2171665aaf1_Small_2a64fa27.jpeg',
      './assets/aistudio/hf_20261211_013840_58524e65-e94f-4655-a3d3-3134f4021ca2.646e424022a6db643c0d57aacbc6790811a11e4ff55c4fbd4170b2171665aaf1_Small_2a64fa27.jpeg',
    ],
    accentHex: '#9333EA',
    ringHex: '#C4B5FD',
    softBgHex: '#F3E8FF',
    isPowerUp: false,
  },
  lobster: {
    id: 'lobster',
    name: 'Red Lobster Bomb',
    roleDescription: '5–6 Match · 3×3 Blast · Fuses with Bombs/Ducks',
    defaultImage: './lobster.png',
    fallbackImages: [
      './public/assets/aistudio/lopster_Small_efce69b0.jpeg',
      './assets/aistudio/lopster_Small_efce69b0.jpeg',
    ],
    accentHex: '#DC2626',
    ringHex: '#FCA5A5',
    softBgHex: '#FEE2E2',
    isPowerUp: true,
  },
  duck: {
    id: 'duck',
    name: 'Yellow Duck Blaster',
    roleDescription: '7+ Match · Clears Row & Column · Fuses with Bombs/Ducks',
    defaultImage: './duck.png',
    fallbackImages: [
      './public/assets/aistudio/duck_Small_4d1abbec.jpeg',
      './assets/aistudio/duck_Small_4d1abbec.jpeg',
    ],
    accentHex: '#EAB308',
    ringHex: '#FDE047',
    softBgHex: '#FEF9C3',
    isPowerUp: true,
  },
  green_star: {
    id: 'green_star',
    name: 'Green Star',
    roleDescription: 'Drop to bottom or blast with a power-up to collect',
    defaultImage: './star_green.png',
    fallbackImages: [
      './public/assets/aistudio/green_star_f95b8ae3.png',
      './assets/aistudio/green_star_f95b8ae3.png',
    ],
    accentHex: '#16A34A',
    ringHex: '#86EFAC',
    softBgHex: '#DCFCE7',
    isPowerUp: false,
  },
};
