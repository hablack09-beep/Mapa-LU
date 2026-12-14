export type CubeType =
  | 'solid'
  | 'void'
  | 'bounce'
  | 'spikes'
  | 'gem'
  | 'goal'
  | 'box'
  | 'turbo'
  | 'speed_x1'
  | 'gravity';

export type EditorToolId = 'select' | CubeType | 'eraser';

export type PaintMode = 'brush' | 'fill';

export interface TileEntry {
  x: number;
  y: number;
  type: CubeType;
}

export interface MapBounds {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  width: number;
  height: number;
}

export interface SubmittedMapRecord {
  id: number;
  userId: number;
  creatorUid: string;
  creatorName: string;
  mapName: string;
  mapNumber: number;
  tiles: TileEntry[];
  bounds: MapBounds;
  gemCount: number;
  boxCount: number;
  tileCount: number;
  createdAt: string;
}

export const MAX_GEMS = 24;
export const MAX_BOXES = 6;

export interface CubeDefinition {
  type: CubeType;
  label: string;
  description: string;
  color: string;
  innerColor?: string;
  category: 'normal' | 'special';
  limit?: number;
}

export const CUBE_DEFINITIONS: Record<CubeType, CubeDefinition> = {
  solid: {
    type: 'solid',
    label: 'Terra negre',
    description: 'Terra o bloc sòlid',
    color: '#09090B',
    category: 'normal',
  },
  void: {
    type: 'void',
    label: 'Buit blau',
    description: 'Buit o aigua on el jugador cau',
    color: '#2563EB',
    category: 'normal',
  },
  bounce: {
    type: 'bounce',
    label: 'Plataforma de salt vermella',
    description: 'Plataforma que fa saltar el jugador',
    color: '#DC2626',
    category: 'normal',
  },
  spikes: {
    type: 'spikes',
    label: 'Punxes grises',
    description: 'Punxes perilloses',
    color: '#71717A',
    category: 'normal',
  },
  gem: {
    type: 'gem',
    label: 'Gema verda',
    description: 'Gema col·leccionable',
    color: '#16A34A',
    category: 'normal',
    limit: MAX_GEMS,
  },
  goal: {
    type: 'goal',
    label: 'Porta final groga',
    description: 'Porta de final de nivell',
    color: '#FACC15',
    category: 'normal',
  },
  box: {
    type: 'box',
    label: 'Caixa taronja',
    description: 'Caixa interactiva',
    color: '#EA580C',
    category: 'normal',
    limit: MAX_BOXES,
  },
  turbo: {
    type: 'turbo',
    label: 'Turbo',
    description: 'Groc amb quadrat interior negre',
    color: '#FACC15',
    innerColor: '#09090B',
    category: 'special',
  },
  speed_x1: {
    type: 'speed_x1',
    label: 'Velocitat x1',
    description: 'Groc amb quadrat interior verd',
    color: '#FACC15',
    innerColor: '#16A34A',
    category: 'special',
  },
  gravity: {
    type: 'gravity',
    label: 'Canvi de gravetat',
    description: 'Groc amb quadrat interior lila',
    color: '#FACC15',
    innerColor: '#9333EA',
    category: 'special',
  },
};

export interface SidebarToolItem {
  id: EditorToolId;
  order: number;
  label: string;
  swatchColor?: string;
  innerColor?: string;
  shortcut: string;
}

export const SIDEBAR_TOOLS: SidebarToolItem[] = [
  { id: 'select', order: 1, label: 'Selecció', shortcut: 'V' },
  { id: 'solid', order: 2, label: 'Terra negre', swatchColor: '#09090B', shortcut: '1' },
  { id: 'void', order: 3, label: 'Buit blau', swatchColor: '#2563EB', shortcut: '2' },
  { id: 'bounce', order: 4, label: 'Plataforma de salt vermella', swatchColor: '#DC2626', shortcut: '3' },
  { id: 'spikes', order: 5, label: 'Punxes grises', swatchColor: '#71717A', shortcut: '4' },
  { id: 'gem', order: 6, label: 'Gema verda', swatchColor: '#16A34A', shortcut: '5' },
  { id: 'goal', order: 7, label: 'Porta final groga', swatchColor: '#FACC15', shortcut: '6' },
  { id: 'box', order: 8, label: 'Caixa taronja', swatchColor: '#EA580C', shortcut: '7' },
  { id: 'turbo', order: 9, label: 'Turbo', swatchColor: '#FACC15', innerColor: '#09090B', shortcut: '8' },
  { id: 'speed_x1', order: 10, label: 'Velocitat x1', swatchColor: '#FACC15', innerColor: '#16A34A', shortcut: '9' },
  { id: 'gravity', order: 11, label: 'Canvi de gravetat', swatchColor: '#FACC15', innerColor: '#9333EA', shortcut: '0' },
  { id: 'eraser', order: 12, label: "Goma d'esborrar", shortcut: 'E' },
];

export const VALID_CUBE_TYPES = new Set<string>(Object.keys(CUBE_DEFINITIONS));

export function isValidCubeType(value: string): value is CubeType {
  return VALID_CUBE_TYPES.has(value);
}

export function computeBounds(tiles: TileEntry[]): MapBounds {
  if (tiles.length === 0) {
    return { minX: 0, maxX: 0, minY: 0, maxY: 0, width: 0, height: 0 };
  }
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const t of tiles) {
    if (t.x < minX) minX = t.x;
    if (t.x > maxX) maxX = t.x;
    if (t.y < minY) minY = t.y;
    if (t.y > maxY) maxY = t.y;
  }
  return {
    minX,
    maxX,
    minY,
    maxY,
    width: maxX - minX + 1,
    height: maxY - minY + 1,
  };
}
