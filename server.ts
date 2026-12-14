import express from 'express';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { requireAuth, type AuthRequest } from './src/middleware/auth.ts';
import {
  createMapEntry,
  deleteSubmittedMap,
  getOrCreateUser,
  listSubmittedMaps,
} from './src/db/maps.ts';
import {
  computeBounds,
  isValidCubeType,
  MAX_BOXES,
  MAX_GEMS,
  type TileEntry,
} from './src/types/map.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env['PORT']) || 3000;

app.use(express.json({ limit: '12mb' }));

app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

app.get('/api/maps', requireAuth, async (_req: AuthRequest, res) => {
  try {
    const rows = await listSubmittedMaps();
    res.json({ maps: rows });
  } catch (error: unknown) {
    console.error('Failed to list maps:', error);
    const message =
      error instanceof Error ? error.message : 'No s’han pogut obtenir els mapes.';
    res.status(500).json({ error: message });
  }
});

app.post('/api/maps', requireAuth, async (req: AuthRequest, res) => {
  try {
    const uid = req.user!.uid;
    const email = req.user!.email ?? '';

    const body = req.body as Record<string, unknown>;
    const creatorName =
      typeof body.creatorName === 'string' ? body.creatorName.trim() : '';
    const mapName = typeof body.mapName === 'string' ? body.mapName.trim() : '';
    const rawMapNumber = body.mapNumber;
    const mapNumber =
      typeof rawMapNumber === 'number'
        ? rawMapNumber
        : typeof rawMapNumber === 'string' && rawMapNumber.trim() !== ''
          ? Number(rawMapNumber)
          : NaN;

    if (!creatorName || creatorName.length > 80) {
      res.status(400).json({
        error: 'El nom del creador és obligatori (màxim 80 caràcters).',
      });
      return;
    }

    if (!mapName || mapName.length > 80) {
      res.status(400).json({
        error: 'El nom del mapa és obligatori (màxim 80 caràcters).',
      });
      return;
    }

    if (!Number.isInteger(mapNumber) || mapNumber < 1 || mapNumber > 99999) {
      res.status(400).json({
        error: 'El número del mapa ha de ser un enter positiu (1 - 99999).',
      });
      return;
    }

    if (!Array.isArray(body.tiles) || body.tiles.length === 0) {
      res.status(400).json({
        error: 'El mapa no pot estar buit. Pinta almenys un cub abans d’enviar-lo.',
      });
      return;
    }

    const dedupedMap = new Map<string, TileEntry>();
    for (const rawTile of body.tiles) {
      if (typeof rawTile !== 'object' || rawTile === null) {
        res.status(400).json({ error: 'Format de cub invàlid.' });
        return;
      }
      const tileObj = rawTile as Record<string, unknown>;
      const x = tileObj.x;
      const y = tileObj.y;
      const type = tileObj.type;

      if (
        typeof x !== 'number' ||
        typeof y !== 'number' ||
        !Number.isInteger(x) ||
        !Number.isInteger(y)
      ) {
        res.status(400).json({ error: 'Les coordenades dels cubs han de ser enters.' });
        return;
      }

      if (typeof type !== 'string' || !isValidCubeType(type)) {
        res.status(400).json({ error: `Tipus de cub desconegut: ${String(type)}` });
        return;
      }

      dedupedMap.set(`${x},${y}`, { x, y, type });
    }

    const tiles = Array.from(dedupedMap.values());
    let gemCount = 0;
    let boxCount = 0;
    for (const tile of tiles) {
      if (tile.type === 'gem') gemCount++;
      else if (tile.type === 'box') boxCount++;
    }

    if (gemCount > MAX_GEMS) {
      res.status(400).json({
        error: `S'ha superat el límit màxim de gemmes (${gemCount}/${MAX_GEMS}).`,
      });
      return;
    }

    if (boxCount > MAX_BOXES) {
      res.status(400).json({
        error: `S'ha superat el límit màxim de caixes (${boxCount}/${MAX_BOXES}).`,
      });
      return;
    }

    const bounds = computeBounds(tiles);
    const dbUser = await getOrCreateUser(uid, email);

    const saved = await createMapEntry({
      userId: dbUser.id,
      creatorName,
      mapName,
      mapNumber,
      tiles,
      bounds,
      gemCount,
      boxCount,
      tileCount: tiles.length,
    });

    res.status(201).json({ map: saved });
  } catch (error: unknown) {
    console.error('Failed to submit map:', error);
    const message =
      error instanceof Error ? error.message : 'Error intern en enviar el mapa.';
    res.status(500).json({ error: message });
  }
});

app.delete('/api/maps/:id', requireAuth, async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Identificador de mapa invàlid.' });
      return;
    }
    const result = await deleteSubmittedMap(id, req.user!.uid);
    if (result === 'not_found') {
      res.status(404).json({ error: 'No s’ha trobat el mapa.' });
      return;
    }
    if (result === 'forbidden') {
      res.status(403).json({ error: 'Només el creador original pot eliminar aquest mapa.' });
      return;
    }
    res.json({ ok: true });
  } catch (error: unknown) {
    console.error('Failed to delete map:', error);
    const message =
      error instanceof Error ? error.message : 'Error en eliminar el mapa.';
    res.status(500).json({ error: message });
  }
});

async function startServer() {
  if (process.env['NODE_ENV'] !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
