import { desc, eq } from 'drizzle-orm';
import { db } from './index.ts';
import { maps, users } from './schema.ts';
import type { MapBounds, SubmittedMapRecord, TileEntry } from '../types/map.ts';

export async function getOrCreateUser(uid: string, email: string) {
  try {
    const result = await db
      .insert(users)
      .values({ uid, email })
      .onConflictDoUpdate({
        target: users.uid,
        set: { email },
      })
      .returning();
    return result[0];
  } catch (error) {
    console.error('Database user upsert failed:', error);
    throw new Error('Error en la consulta de base de dades. Torna-ho a provar més tard.', {
      cause: error,
    });
  }
}

export interface CreateMapInput {
  userId: number;
  creatorName: string;
  mapName: string;
  mapNumber: number;
  tiles: TileEntry[];
  bounds: MapBounds;
  gemCount: number;
  boxCount: number;
  tileCount: number;
}

export async function createMapEntry(input: CreateMapInput): Promise<SubmittedMapRecord> {
  try {
    const inserted = await db
      .insert(maps)
      .values({
        userId: input.userId,
        creatorName: input.creatorName,
        mapName: input.mapName,
        mapNumber: input.mapNumber,
        tilesJson: input.tiles,
        boundsJson: input.bounds,
        gemCount: input.gemCount,
        boxCount: input.boxCount,
        tileCount: input.tileCount,
      })
      .returning();

    const row = inserted[0];
    const author = await db
      .select({ uid: users.uid })
      .from(users)
      .where(eq(users.id, row.userId));

    return {
      id: row.id,
      userId: row.userId,
      creatorUid: author[0]?.uid ?? '',
      creatorName: row.creatorName,
      mapName: row.mapName,
      mapNumber: row.mapNumber,
      tiles: row.tilesJson,
      bounds: row.boundsJson,
      gemCount: row.gemCount,
      boxCount: row.boxCount,
      tileCount: row.tileCount,
      createdAt: row.createdAt.toISOString(),
    };
  } catch (error) {
    console.error('Database map insert failed:', error);
    throw new Error('No s’ha pogut desar el mapa a la base de dades.', { cause: error });
  }
}

export async function listSubmittedMaps(): Promise<SubmittedMapRecord[]> {
  try {
    const rows = await db
      .select({
        id: maps.id,
        userId: maps.userId,
        creatorUid: users.uid,
        creatorName: maps.creatorName,
        mapName: maps.mapName,
        mapNumber: maps.mapNumber,
        tiles: maps.tilesJson,
        bounds: maps.boundsJson,
        gemCount: maps.gemCount,
        boxCount: maps.boxCount,
        tileCount: maps.tileCount,
        createdAt: maps.createdAt,
      })
      .from(maps)
      .innerJoin(users, eq(maps.userId, users.id))
      .orderBy(desc(maps.createdAt));

    return rows.map((row) => ({
      ...row,
      createdAt: row.createdAt.toISOString(),
    }));
  } catch (error) {
    console.error('Database map list query failed:', error);
    throw new Error('No s’han pogut carregar els mapes enviats.', { cause: error });
  }
}

export async function deleteSubmittedMap(
  mapId: number,
  requesterUid: string,
): Promise<'deleted' | 'not_found' | 'forbidden'> {
  try {
    const existing = await db
      .select({
        id: maps.id,
        creatorUid: users.uid,
      })
      .from(maps)
      .innerJoin(users, eq(maps.userId, users.id))
      .where(eq(maps.id, mapId));

    if (existing.length === 0) {
      return 'not_found';
    }
    if (existing[0].creatorUid !== requesterUid) {
      return 'forbidden';
    }

    await db.delete(maps).where(eq(maps.id, mapId));
    return 'deleted';
  } catch (error) {
    console.error('Database map delete failed:', error);
    throw new Error('No s’ha pogut eliminar el mapa.', { cause: error });
  }
}
