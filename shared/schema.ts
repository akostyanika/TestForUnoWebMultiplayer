import { z } from "zod";
import { pgTable, serial, varchar, integer, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";

// Database Tables
export const playerStats = pgTable("player_stats", {
  id: serial("id").primaryKey(),
  playerName: varchar("player_name", { length: 100 }).notNull().unique(),
  gamesPlayed: integer("games_played").notNull().default(0),
  gamesWon: integer("games_won").notNull().default(0),
  totalCardsPlayed: integer("total_cards_played").notNull().default(0),
  unoCallsMade: integer("uno_calls_made").notNull().default(0),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertPlayerStatsSchema = createInsertSchema(playerStats).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertPlayerStats = z.infer<typeof insertPlayerStatsSchema>;
export type PlayerStats = typeof playerStats.$inferSelect;

// Card Types
export type CardColor = "red" | "blue" | "green" | "yellow";
export type CardValue = "0" | "1" | "2" | "3" | "4" | "5" | "6" | "7" | "8" | "9" | "skip" | "reverse" | "draw2" | "wild" | "wild_draw4";

export interface Card {
  id: string;
  color: CardColor | null; // null for wild cards before color is chosen
  value: CardValue;
}

// Player
export interface Player {
  id: string;
  name: string;
  cards: Card[];
  hasCalledUno: boolean;
}

// Game Settings
export interface GameSettings {
  maxPlayers: number;
  turnTimeLimit: number | null;
  stackDrawCards: boolean;
  forcePlayDrawnCard: boolean;
  jumpIn: boolean;
}

export const defaultGameSettings: GameSettings = {
  maxPlayers: 4,
  turnTimeLimit: null,
  stackDrawCards: false,
  forcePlayDrawnCard: false,
  jumpIn: false,
};

// Game Room
export interface GameRoom {
  id: string;
  name: string;
  players: Player[];
  maxPlayers: number;
  status: "waiting" | "playing" | "finished";
  hostId: string;
  settings: GameSettings;
}

// Game State
export interface GameState {
  roomId: string;
  players: Player[];
  currentPlayerIndex: number;
  direction: "clockwise" | "counterclockwise";
  drawPile: Card[];
  discardPile: Card[];
  currentColor: CardColor | null; // The current color in play
  winner: string | null;
  lastAction: string | null;
}

// Chat Message
export interface ChatMessage {
  id: string;
  playerId: string;
  playerName: string;
  message: string;
  timestamp: number;
}

// WebSocket Message Types
export type WSMessageType =
  | "join_room"
  | "leave_room"
  | "start_game"
  | "play_card"
  | "draw_card"
  | "call_uno"
  | "choose_color"
  | "room_update"
  | "game_update"
  | "error"
  | "rooms_list"
  | "create_room"
  | "chat_message"
  | "chat_update"
  | "rejoin_room"
  | "reconnected";

export interface WSMessage {
  type: WSMessageType;
  payload?: any;
}

// Zod schemas for validation
export const playCardSchema = z.object({
  cardId: z.string(),
});

export const chooseColorSchema = z.object({
  color: z.enum(["red", "blue", "green", "yellow"]),
});

export const joinRoomSchema = z.object({
  roomId: z.string(),
  playerName: z.string(),
});

export const gameSettingsSchema = z.object({
  maxPlayers: z.number().min(2).max(6).default(4),
  turnTimeLimit: z.number().min(10).max(120).nullable().default(null),
  stackDrawCards: z.boolean().default(false),
  forcePlayDrawnCard: z.boolean().default(false),
  jumpIn: z.boolean().default(false),
});

export const createRoomSchema = z.object({
  roomName: z.string(),
  playerName: z.string(),
  settings: gameSettingsSchema.optional(),
});

export const chatMessageSchema = z.object({
  message: z.string().min(1).max(200),
});

export type PlayCard = z.infer<typeof playCardSchema>;
export type ChooseColor = z.infer<typeof chooseColorSchema>;
export type JoinRoom = z.infer<typeof joinRoomSchema>;
export type CreateRoom = z.infer<typeof createRoomSchema>;
export type ChatMessageInput = z.infer<typeof chatMessageSchema>;
