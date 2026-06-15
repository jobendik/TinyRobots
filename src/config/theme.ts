import type { GadgetId } from '../core/types';
import type { TerrainHue } from '../levels/types';

/** Shared UI palette. Mirrored in `src/styles/main.css` via CSS custom props. */
export const PALETTE = {
  bg0: '#070a12',
  bg1: '#0d1320',
  panel: '#0e1422',
  line: '#1e2940',
  ink: '#e6edf3',
  dim: '#8b98a8',
  teal: '#2dd4bf',
  teal2: '#5eead4',
  amber: '#ffb347',
  amber2: '#ff8c42',
  danger: '#ff6b6b',
  good: '#36c46b',
  blue: '#5b9dff',
} as const;

/** Steel/industrial terrain tints used by the level painter. */
export const TERRAIN: Record<'plate' | 'dark' | 'mid' | 'shelf', TerrainHue> = {
  plate: { r: 64, g: 76, b: 92 }, // default deck plating
  dark: { r: 40, g: 50, b: 64 }, // recessed bulkhead
  mid: { r: 54, g: 66, b: 82 }, // structural wall
  shelf: { r: 86, g: 78, b: 64 }, // warm-metal gantry / catwalk
};

/** Robot body colours. */
export const ROBOT_COLORS = {
  shellLight: '#9fb2c9',
  shell: '#6f8197',
  shellDark: '#42505f',
  trim: '#2dd4bf',
  eye: '#5eead4',
  eyeCore: '#06231f',
  antenna: '#2dd4bf',
  accent: '#ffb347',
} as const;

/** Visual grouping for gadgets, with an accent colour for the HUD. */
export type GadgetCategory = 'mobility' | 'control' | 'structure' | 'excavation' | 'demolition';

export interface GadgetMeta {
  id: GadgetId;
  name: string;
  blurb: string;
  icon: string;
  category: GadgetCategory;
}

export const CATEGORY_COLOR: Record<GadgetCategory, string> = {
  mobility: PALETTE.teal,
  control: PALETTE.blue,
  structure: PALETTE.amber,
  excavation: PALETTE.amber2,
  demolition: PALETTE.danger,
};

/**
 * Display metadata for the eight gadgets, in canonical (HUD) order. The `id`
 * order here matches {@link import('../core/gadgets').GADGET_ORDER}.
 */
export const GADGETS: Record<GadgetId, GadgetMeta> = {
  magboots: {
    id: 'magboots',
    name: 'Magnetic Boots',
    blurb: 'Climb vertical surfaces.',
    icon: '🧲',
    category: 'mobility',
  },
  hoverfan: {
    id: 'hoverfan',
    name: 'Hover Fan',
    blurb: 'Drift down from any height.',
    icon: '🌀',
    category: 'mobility',
  },
  shield: {
    id: 'shield',
    name: 'Shield Generator',
    blurb: 'Halt and turn the swarm.',
    icon: '🛡️',
    category: 'control',
  },
  bridge: {
    id: 'bridge',
    name: 'Bridge Kit',
    blurb: 'Build a walkway across gaps.',
    icon: '🌉',
    category: 'structure',
  },
  drill: {
    id: 'drill',
    name: 'Drill Arm',
    blurb: 'Bore a horizontal tunnel.',
    icon: '🦾',
    category: 'excavation',
  },
  tunnel: {
    id: 'tunnel',
    name: 'Tunnel Tool',
    blurb: 'Dig diagonally downward.',
    icon: '⛏️',
    category: 'excavation',
  },
  bore: {
    id: 'bore',
    name: 'Ground Bore',
    blurb: 'Dig straight down.',
    icon: '🔻',
    category: 'excavation',
  },
  overload: {
    id: 'overload',
    name: 'Overload Charge',
    blurb: 'Self-destruct to blast terrain.',
    icon: '💥',
    category: 'demolition',
  },
};
