import {
  CUBE_DEFINITIONS,
  MAX_BOXES,
  MAX_GEMS,
  MAX_GOALS,
  MAX_STARTS,
  computeBounds,
  type CubeType,
  type MapBounds,
  type TileEntry,
} from '../types/map.ts';

export interface CellDelta {
  x: number;
  y: number;
  prev: CubeType | null;
  next: CubeType | null;
}

export interface SelectionRect {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export interface NormalizedRect {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  width: number;
  height: number;
}

export function makeKey(x: number, y: number): string {
  return `${x},${y}`;
}

export function parseKey(key: string): { x: number; y: number } {
  const comma = key.indexOf(',');
  return {
    x: Number(key.slice(0, comma)),
    y: Number(key.slice(comma + 1)),
  };
}

export function normalizeRect(rect: SelectionRect): NormalizedRect {
  const minX = Math.min(rect.x1, rect.x2);
  const maxX = Math.max(rect.x1, rect.x2);
  const minY = Math.min(rect.y1, rect.y2);
  const maxY = Math.max(rect.y1, rect.y2);
  return {
    minX,
    maxX,
    minY,
    maxY,
    width: maxX - minX + 1,
    height: maxY - minY + 1,
  };
}

export function countMapLimits(cells: Map<string, CubeType>): {
  gems: number;
  boxes: number;
  starts: number;
  goals: number;
} {
  let gems = 0;
  let boxes = 0;
  let starts = 0;
  let goals = 0;
  for (const type of cells.values()) {
    if (type === 'gem') gems++;
    else if (type === 'box') boxes++;
    else if (type === 'start') starts++;
    else if (type === 'goal') goals++;
  }
  return { gems, boxes, starts, goals };
}

export function mapToTiles(cells: Map<string, CubeType>): TileEntry[] {
  const tiles: TileEntry[] = [];
  for (const [key, type] of cells.entries()) {
    const { x, y } = parseKey(key);
    tiles.push({ x, y, type });
  }
  tiles.sort((a, b) => (a.y !== b.y ? a.y - b.y : a.x - b.x));
  return tiles;
}

export function tilesToMap(tiles: TileEntry[]): Map<string, CubeType> {
  const map = new Map<string, CubeType>();
  for (const t of tiles) {
    map.set(makeKey(t.x, t.y), t.type);
  }
  return map;
}

/**
 * Draws a single cube on a 2D canvas context.
 * Normal cubes are strictly flat solid squares with zero textures or inner decoration.
 * Special cubes are yellow squares with a smaller centered square inside.
 */
export function drawCubeOnCanvas(
  ctx: CanvasRenderingContext2D,
  screenX: number,
  screenY: number,
  size: number,
  type: CubeType,
): void {
  const def = CUBE_DEFINITIONS[type];
  ctx.fillStyle = def.color;
  ctx.fillRect(screenX, screenY, size, size);

  if (def.category === 'special' && def.innerColor) {
    const innerSize = Math.max(2, Math.round(size * 0.44));
    const offset = Math.floor((size - innerSize) / 2);
    ctx.fillStyle = def.innerColor;
    ctx.fillRect(screenX + offset, screenY + offset, innerSize, innerSize);
  }
}

/**
 * Bresenham integer line coordinates so dragging paints unbroken lines.
 */
export function getLineCoords(
  x0: number,
  y0: number,
  x1: number,
  y1: number,
): Array<{ x: number; y: number }> {
  const coords: Array<{ x: number; y: number }> = [];
  let cx = x0;
  let cy = y0;
  const dx = Math.abs(x1 - x0);
  const dy = Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1;
  const sy = y0 < y1 ? 1 : -1;
  let err = dx - dy;

  while (true) {
    coords.push({ x: cx, y: cy });
    if (cx === x1 && cy === y1) break;
    const e2 = 2 * err;
    if (e2 > -dy) {
      err -= dy;
      cx += sx;
    }
    if (e2 < dx) {
      err += dx;
      cy += sy;
    }
  }
  return coords;
}

export interface FloodFillResult {
  delta: CellDelta[];
  error?: string;
}

const MAX_FLOOD_FILL_CELLS = 4000;

export function computeFloodFillDelta(
  cells: Map<string, CubeType>,
  startX: number,
  startY: number,
  replacement: CubeType | null,
  viewportBounds: { minX: number; maxX: number; minY: number; maxY: number },
  currentGems: number,
  currentBoxes: number,
  currentStarts: number,
  currentGoals: number,
): FloodFillResult {
  const startKey = makeKey(startX, startY);
  const target = cells.get(startKey) ?? null;

  if (target === replacement) {
    return { delta: [] };
  }

  let minBoundX = viewportBounds.minX - 8;
  let maxBoundX = viewportBounds.maxX + 8;
  let minBoundY = viewportBounds.minY - 8;
  let maxBoundY = viewportBounds.maxY + 8;

  if (cells.size > 0) {
    for (const key of cells.keys()) {
      const { x, y } = parseKey(key);
      if (x - 8 < minBoundX) minBoundX = x - 8;
      if (x + 8 > maxBoundX) maxBoundX = x + 8;
      if (y - 8 < minBoundY) minBoundY = y - 8;
      if (y + 8 > maxBoundY) maxBoundY = y + 8;
    }
  }

  const queue: Array<{ x: number; y: number }> = [{ x: startX, y: startY }];
  const visited = new Set<string>([startKey]);
  const delta: CellDelta[] = [];

  let head = 0;
  let hitEmptyBoundary = false;

  while (head < queue.length) {
    const { x, y } = queue[head++];
    const key = makeKey(x, y);
    const cellVal = cells.get(key) ?? null;
    if (cellVal !== target) continue;

    delta.push({ x, y, prev: cellVal, next: replacement });

    if (delta.length >= MAX_FLOOD_FILL_CELLS) {
      return {
        delta: [],
        error: `La zona supera el límit segur de ${MAX_FLOOD_FILL_CELLS} cel·les per operació. Tanca el perímetre abans d'omplir.`,
      };
    }

    const neighbors = [
      { x: x + 1, y },
      { x: x - 1, y },
      { x, y: y + 1 },
      { x, y: y - 1 },
    ];

    for (const n of neighbors) {
      if (target === null) {
        if (
          n.x < minBoundX ||
          n.x > maxBoundX ||
          n.y < minBoundY ||
          n.y > maxBoundY
        ) {
          hitEmptyBoundary = true;
          continue;
        }
      }
      const nKey = makeKey(n.x, n.y);
      if (!visited.has(nKey)) {
        visited.add(nKey);
        if ((cells.get(nKey) ?? null) === target) {
          queue.push(n);
        }
      }
    }
  }

  if (hitEmptyBoundary && target === null && delta.length > 1500) {
    return {
      delta: [],
      error: "No es pot omplir una zona oberta infinita. Tanca el contorn amb blocs primer.",
    };
  }

  let gemDiff = 0;
  let boxDiff = 0;
  let startDiff = 0;
  let goalDiff = 0;
  for (const d of delta) {
    if (d.prev === 'gem') gemDiff--;
    if (d.next === 'gem') gemDiff++;
    if (d.prev === 'box') boxDiff--;
    if (d.next === 'box') boxDiff++;
    if (d.prev === 'start') startDiff--;
    if (d.next === 'start') startDiff++;
    if (d.prev === 'goal') goalDiff--;
    if (d.next === 'goal') goalDiff++;
  }

  if (currentGems + gemDiff > MAX_GEMS) {
    return {
      delta: [],
      error: `Aquesta operació col·locaria ${currentGems + gemDiff} gemmes (màxim permès: ${MAX_GEMS}).`,
    };
  }

  if (currentBoxes + boxDiff > MAX_BOXES) {
    return {
      delta: [],
      error: `Aquesta operació col·locaria ${currentBoxes + boxDiff} caixes (màxim permès: ${MAX_BOXES}).`,
    };
  }

  if (currentStarts + startDiff > MAX_STARTS) {
    return {
      delta: [],
      error: `Només hi pot haver ${MAX_STARTS} punt d'inici turquesa per mapa.`,
    };
  }

  if (currentGoals + goalDiff > MAX_GOALS) {
    return {
      delta: [],
      error: `Només hi pot haver ${MAX_GOALS} porta final groga per mapa.`,
    };
  }

  return { delta };
}

/**
 * Generates an atomic delta that wraps the bounding box of all non-border tiles
 * with a 1-cube-thick flesh-colored delimiter border, replacing any stale previous border.
 */
export function computeBorderWrapDelta(
  cells: Map<string, CubeType>,
): { delta: CellDelta[]; error?: string } {
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  let hasContent = false;

  for (const [key, type] of cells.entries()) {
    if (type === 'border') continue;
    const { x, y } = parseKey(key);
    hasContent = true;
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }

  if (!hasContent) {
    return {
      delta: [],
      error: 'Pinta alguns blocs al mapa abans de rodejar-lo amb la frontera.',
    };
  }

  const bMinX = minX - 1;
  const bMaxX = maxX + 1;
  const bMinY = minY - 1;
  const bMaxY = maxY + 1;

  const targetBorderKeys = new Set<string>();
  for (let x = bMinX; x <= bMaxX; x++) {
    targetBorderKeys.add(makeKey(x, bMinY));
    targetBorderKeys.add(makeKey(x, bMaxY));
  }
  for (let y = bMinY + 1; y <= bMaxY - 1; y++) {
    targetBorderKeys.add(makeKey(bMinX, y));
    targetBorderKeys.add(makeKey(bMaxX, y));
  }

  if (targetBorderKeys.size > 20000) {
    return {
      delta: [],
      error: 'El perímetre és massa gran per generar la frontera automàticament.',
    };
  }

  const delta: CellDelta[] = [];

  // Remove old border cells that are not on the new perimeter
  for (const [key, type] of cells.entries()) {
    if (type === 'border' && !targetBorderKeys.has(key)) {
      const { x, y } = parseKey(key);
      delta.push({ x, y, prev: 'border', next: null });
    }
  }

  // Place new border cells around perimeter
  for (const key of targetBorderKeys) {
    const prev = cells.get(key) ?? null;
    if (prev !== 'border') {
      const { x, y } = parseKey(key);
      delta.push({ x, y, prev, next: 'border' });
    }
  }

  return { delta };
}

export function applyDeltaToMap(
  cells: Map<string, CubeType>,
  delta: CellDelta[],
  direction: 'forward' | 'backward',
): Map<string, CubeType> {
  const nextMap = new Map(cells);
  for (const item of delta) {
    const val = direction === 'forward' ? item.next : item.prev;
    const key = makeKey(item.x, item.y);
    if (val === null) {
      nextMap.delete(key);
    } else {
      nextMap.set(key, val);
    }
  }
  return nextMap;
}

export interface ExportedMapJson {
  version: number;
  creatorName: string;
  mapName: string;
  mapNumber: number;
  createdAt: string;
  bounds: MapBounds;
  stats: {
    totalTiles: number;
    gems: number;
    boxes: number;
    starts: number;
    goals: number;
  };
  legend: Record<
    CubeType,
    { label: string; color: string; innerColor?: string; category: string }
  >;
  tiles: TileEntry[];
  normalizedTiles: TileEntry[];
  grid?: Array<Array<CubeType | null>>;
}

export function buildExportJson(params: {
  creatorName: string;
  mapName: string;
  mapNumber: number;
  tiles: TileEntry[];
  createdAt?: string;
}): ExportedMapJson {
  const { creatorName, mapName, mapNumber, tiles, createdAt } = params;
  const bounds = computeBounds(tiles);
  let gems = 0;
  let boxes = 0;
  let starts = 0;
  let goals = 0;
  for (const t of tiles) {
    if (t.type === 'gem') gems++;
    else if (t.type === 'box') boxes++;
    else if (t.type === 'start') starts++;
    else if (t.type === 'goal') goals++;
  }

  const normalizedTiles = tiles.map((t) => ({
    x: t.x - bounds.minX,
    y: t.y - bounds.minY,
    type: t.type,
  }));

  const legend = Object.fromEntries(
    Object.entries(CUBE_DEFINITIONS).map(([k, v]) => [
      k,
      {
        label: v.label,
        color: v.color,
        ...(v.innerColor ? { innerColor: v.innerColor } : {}),
        category: v.category,
      },
    ]),
  ) as ExportedMapJson['legend'];

  const exported: ExportedMapJson = {
    version: 1,
    creatorName,
    mapName,
    mapNumber,
    createdAt: createdAt ?? new Date().toISOString(),
    bounds,
    stats: {
      totalTiles: tiles.length,
      gems,
      boxes,
      starts,
      goals,
    },
    legend,
    tiles,
    normalizedTiles,
  };

  if (bounds.width > 0 && bounds.height > 0 && bounds.width * bounds.height <= 250000) {
    const grid: Array<Array<CubeType | null>> = Array.from(
      { length: bounds.height },
      () => Array<CubeType | null>(bounds.width).fill(null),
    );
    for (const t of normalizedTiles) {
      grid[t.y][t.x] = t.type;
    }
    exported.grid = grid;
  }

  return exported;
}

export function triggerJsonDownload(data: ExportedMapJson): void {
  const safeName =
    data.mapName
      .toLowerCase()
      .replace(/[^a-z0-9]+/gi, '-')
      .replace(/^-+|-+$/g, '') || 'mapa';
  const filename = `mapa-${data.mapNumber}-${safeName}.json`;
  const blob = new Blob([JSON.stringify(data, null, 2)], {
    type: 'application/json',
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

export function buildExportTxt(params: {
  creatorName: string;
  mapName: string;
  mapNumber: number;
  tiles: TileEntry[];
  createdAt?: string;
}): string {
  const { creatorName, mapName, mapNumber, tiles, createdAt } = params;
  const bounds = computeBounds(tiles);

  let gems = 0;
  let boxes = 0;
  for (const t of tiles) {
    if (t.type === 'gem') gems++;
    else if (t.type === 'box') boxes++;
  }

  const normalizedTiles = tiles.map((t) => ({
    x: t.x - bounds.minX,
    y: t.y - bounds.minY,
    type: t.type,
  }));

  const lines: string[] = [
    '========================================================================',
    'MAPA PER A JOC DE PLATAFORMES 2D',
    `Nom del mapa: ${mapName}`,
    `Número del mapa: ${mapNumber}`,
    `Creador: ${creatorName}`,
    `Data: ${createdAt ?? new Date().toISOString()}`,
    `Dimensions: ${bounds.width} columnes x ${bounds.height} files`,
    `Total de cubs: ${tiles.length} | GEMMES: ${gems}/${MAX_GEMS} | CAIXES: ${boxes}/${MAX_BOXES}`,
    '========================================================================',
    '',
    'INSTRUCCIONS D’INTERPRETACIÓ PER A LA IA:',
    '1. El mapa és una quadrícula 2D on tots els cubs són quadrats de la mateixa mida.',
    '2. Sistema de coordenades normalitzat: origen (0, 0) a la cantonada superior esquerra.',
    '   - X creix cap a la dreta (0 fins a amplada - 1).',
    '   - Y creix cap avall (0 fins a alçada - 1).',
    '3. Cada caràcter de la graella ASCII correspon a una cel·la exacta (x, y).',
    '4. Els cubs normals tenen colors plans sense decoració; els 3 cubs especials són grocs amb un quadrat interior.',
    '',
    'LLEGENDA DE CUBS NORMALS:',
    '  [.]  Espai buit / aire (sense bloc)',
    '  [#]  NEGRE - Terra o bloc sòlid',
    '  [~]  BLAU - Buit o aigua (zona on el jugador cau cap avall)',
    '  [^]  VERMELL - Plataforma que fa saltar el jugador',
    '  [*]  GRIS - Punxes',
    '  [S]  TURQUESA - Punt d’inici (màxim 1 per mapa)',
    '  [G]  VERD - Gema col·leccionable (màxim 24 per mapa)',
    '  [D]  GROC - Porta de final de nivell (màxim 1 per mapa)',
    '  [B]  TARONJA - Caixa (màxim 6 per mapa)',
    '  [F]  COLOR CARN - Frontera delimitadora del mapa',
    '',
    'LLEGENDA DE CUBS ESPECIALS (CUB GROC AMB QUADRAT INTERIOR):',
    '  [T]  GROC + quadrat interior NEGRE - Turbo',
    '  [V]  GROC + quadrat interior VERD - Velocitat x1',
    '  [Y]  GROC + quadrat interior LILA - Canvi de gravetat',
    '',
  ];

  const area = bounds.width * bounds.height;
  if (bounds.width > 0 && bounds.height > 0 && area <= 60000) {
    const grid: string[][] = Array.from({ length: bounds.height }, () =>
      Array<string>(bounds.width).fill('.'),
    );
    for (const t of normalizedTiles) {
      grid[t.y][t.x] = CUBE_DEFINITIONS[t.type].asciiChar;
    }

    lines.push('REPRESENTACIÓ VISUAL DEL MAPA (GRAELLA ASCII):');
    const colHeaderTens =
      '     ' +
      Array.from({ length: bounds.width }, (_, i) =>
        i % 10 === 0 ? String(Math.floor(i / 10) % 10) : ' ',
      ).join('');
    const colHeaderUnits =
      '     ' +
      Array.from({ length: bounds.width }, (_, i) => String(i % 10)).join('');
    if (bounds.width <= 160) {
      lines.push(colHeaderTens);
      lines.push(colHeaderUnits);
    }
    for (let y = 0; y < bounds.height; y++) {
      const rowLabel = String(y).padStart(3, ' ');
      lines.push(`${rowLabel}: ${grid[y].join('')}`);
    }
    lines.push('');
  } else if (tiles.length > 0) {
    lines.push(
      `[Nota: L'àrea total (${bounds.width}x${bounds.height}) supera les 60.000 cel·les per dibuixar en ASCII complet; consulta la llista de coordenades tot seguit.]`,
    );
    lines.push('');
  }

  lines.push('LLISTA DE COORDENADES NORMALITZADES (x, y, tipus, símbol):');
  for (const t of normalizedTiles) {
    const def = CUBE_DEFINITIONS[t.type];
    lines.push(`(${t.x}, ${t.y}) -> ${t.type} [${def.asciiChar}] (${def.label})`);
  }

  return lines.join('\n');
}

export function triggerTxtDownload(params: {
  creatorName: string;
  mapName: string;
  mapNumber: number;
  tiles: TileEntry[];
  createdAt?: string;
}): void {
  const txtContent = buildExportTxt(params);
  const safeName =
    params.mapName
      .toLowerCase()
      .replace(/[^a-z0-9]+/gi, '-')
      .replace(/^-+|-+$/g, '') || 'mapa';
  const filename = `mapa-${params.mapNumber}-${safeName}.txt`;
  const blob = new Blob([txtContent], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}
