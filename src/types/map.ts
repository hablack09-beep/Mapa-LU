export type CubeType =
  | 'solid'
  | 'void'
  | 'bounce'
  | 'spikes'
  | 'start'
  | 'gem'
  | 'goal'
  | 'box'
  | 'border'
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

export interface MapDataPayload {
  bounds: MapBounds;
  tiles: TileEntry[];
  normalizedTiles: TileEntry[];
}

export interface SubmittedMapRecord {
  id: number;
  creador: string;
  nom_mapa: string;
  numero_mapa: number;
  amplada: number;
  alcada: number;
  gemmes_count: number;
  caixes_count: number;
  dades_mapa: MapDataPayload;
  created_at: string;
}

export const MAX_GEMS = 24;
export const MAX_BOXES = 6;
export const MAX_STARTS = 1;
export const MAX_GOALS = 1;

export interface CubeDefinition {
  type: CubeType;
  label: string;
  description: string;
  color: string;
  innerColor?: string;
  category: 'normal' | 'special';
  asciiChar: string;
  limit?: number;
}

export const CUBE_DEFINITIONS: Record<CubeType, CubeDefinition> = {
  solid: {
    type: 'solid',
    label: 'Terra negre',
    description: 'Terra o bloc sòlid',
    color: '#09090B',
    category: 'normal',
    asciiChar: '#',
  },
  void: {
    type: 'void',
    label: 'Buit blau',
    description: 'Buit o aigua on el jugador cau cap avall',
    color: '#2563EB',
    category: 'normal',
    asciiChar: '~',
  },
  bounce: {
    type: 'bounce',
    label: 'Plataforma de salt vermella',
    description: 'Plataforma que fa saltar el jugador',
    color: '#DC2626',
    category: 'normal',
    asciiChar: '^',
  },
  spikes: {
    type: 'spikes',
    label: 'Punxes grises',
    description: 'Punxes',
    color: '#71717A',
    category: 'normal',
    asciiChar: '*',
  },
  start: {
    type: 'start',
    label: "Punt d'inici",
    description: 'Punt d’inici turquesa del jugador',
    color: '#14B8A6',
    category: 'normal',
    asciiChar: 'S',
    limit: MAX_STARTS,
  },
  gem: {
    type: 'gem',
    label: 'Gema verda',
    description: 'Gema col·leccionable',
    color: '#16A34A',
    category: 'normal',
    asciiChar: 'G',
    limit: MAX_GEMS,
  },
  goal: {
    type: 'goal',
    label: 'Porta final groga',
    description: 'Porta de final de nivell',
    color: '#FACC15',
    category: 'normal',
    asciiChar: 'D',
    limit: MAX_GOALS,
  },
  box: {
    type: 'box',
    label: 'Caixa taronja',
    description: 'Caixa',
    color: '#EA580C',
    category: 'normal',
    asciiChar: 'B',
    limit: MAX_BOXES,
  },
  border: {
    type: 'border',
    label: 'Frontera delimitadora',
    description: 'Bloc color carn que rodeja i delimita el mapa',
    color: '#F5C6A5',
    category: 'normal',
    asciiChar: 'F',
  },
  turbo: {
    type: 'turbo',
    label: 'Turbo',
    description: 'Cub groc amb quadrat interior negre (turbo)',
    color: '#FACC15',
    innerColor: '#09090B',
    category: 'special',
    asciiChar: 'T',
  },
  speed_x1: {
    type: 'speed_x1',
    label: 'Velocitat x1',
    description: 'Cub groc amb quadrat interior verd (velocitat x1)',
    color: '#FACC15',
    innerColor: '#16A34A',
    category: 'special',
    asciiChar: 'V',
  },
  gravity: {
    type: 'gravity',
    label: 'Canvi de gravetat',
    description: 'Cub groc amb quadrat interior lila (canvi de gravetat)',
    color: '#FACC15',
    innerColor: '#9333EA',
    category: 'special',
    asciiChar: 'Y',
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
  { id: 'start', order: 6, label: "Punt d'inici", swatchColor: '#14B8A6', shortcut: 'I' },
  { id: 'gem', order: 7, label: 'Gema verda', swatchColor: '#16A34A', shortcut: '5' },
  { id: 'goal', order: 8, label: 'Porta final groga', swatchColor: '#FACC15', shortcut: '6' },
  { id: 'box', order: 9, label: 'Caixa taronja', swatchColor: '#EA580C', shortcut: '7' },
  { id: 'border', order: 10, label: 'Frontera delimitadora', swatchColor: '#F5C6A5', shortcut: 'F' },
  { id: 'turbo', order: 11, label: 'Turbo', swatchColor: '#FACC15', innerColor: '#09090B', shortcut: '8' },
  { id: 'speed_x1', order: 12, label: 'Velocitat x1', swatchColor: '#FACC15', innerColor: '#16A34A', shortcut: '9' },
  { id: 'gravity', order: 13, label: 'Canvi de gravetat', swatchColor: '#FACC15', innerColor: '#9333EA', shortcut: '0' },
  { id: 'eraser', order: 14, label: "Goma d'esborrar", shortcut: 'E' },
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
