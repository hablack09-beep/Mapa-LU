import { relations } from 'drizzle-orm';
import { integer, jsonb, pgTable, serial, text, timestamp } from 'drizzle-orm/pg-core';
import type { MapBounds, TileEntry } from '../types/map.ts';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const maps = pgTable('maps', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id)
    .notNull(),
  creatorName: text('creator_name').notNull(),
  mapName: text('map_name').notNull(),
  mapNumber: integer('map_number').notNull(),
  tilesJson: jsonb('tiles_json').$type<TileEntry[]>().notNull(),
  boundsJson: jsonb('bounds_json').$type<MapBounds>().notNull(),
  gemCount: integer('gem_count').notNull(),
  boxCount: integer('box_count').notNull(),
  tileCount: integer('tile_count').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const usersRelations = relations(users, ({ many }) => ({
  maps: many(maps),
}));

export const mapsRelations = relations(maps, ({ one }) => ({
  author: one(users, {
    fields: [maps.userId],
    references: [users.id],
  }),
}));
