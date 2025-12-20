import { type PlayerStats, type InsertPlayerStats, playerStats } from "@shared/schema";
import { db } from "./db";
import { eq, desc, sql } from "drizzle-orm";

export interface IStorage {
  getPlayerStats(playerName: string): Promise<PlayerStats | undefined>;
  getLeaderboard(limit?: number): Promise<PlayerStats[]>;
  recordGamePlayed(playerName: string, won: boolean, cardsPlayed: number, unoCalls: number): Promise<PlayerStats>;
}

export class DatabaseStorage implements IStorage {
  async getPlayerStats(playerName: string): Promise<PlayerStats | undefined> {
    const [stats] = await db
      .select()
      .from(playerStats)
      .where(eq(playerStats.playerName, playerName));
    return stats;
  }

  async getLeaderboard(limit: number = 20): Promise<PlayerStats[]> {
    return await db
      .select()
      .from(playerStats)
      .orderBy(desc(playerStats.gamesWon), desc(playerStats.gamesPlayed))
      .limit(limit);
  }

  async recordGamePlayed(
    playerName: string,
    won: boolean,
    cardsPlayed: number,
    unoCalls: number
  ): Promise<PlayerStats> {
    const existing = await this.getPlayerStats(playerName);

    if (existing) {
      const [updated] = await db
        .update(playerStats)
        .set({
          gamesPlayed: sql`${playerStats.gamesPlayed} + 1`,
          gamesWon: won ? sql`${playerStats.gamesWon} + 1` : playerStats.gamesWon,
          totalCardsPlayed: sql`${playerStats.totalCardsPlayed} + ${cardsPlayed}`,
          unoCallsMade: sql`${playerStats.unoCallsMade} + ${unoCalls}`,
          updatedAt: new Date(),
        })
        .where(eq(playerStats.playerName, playerName))
        .returning();
      return updated;
    } else {
      const [created] = await db
        .insert(playerStats)
        .values({
          playerName,
          gamesPlayed: 1,
          gamesWon: won ? 1 : 0,
          totalCardsPlayed: cardsPlayed,
          unoCallsMade: unoCalls,
        })
        .returning();
      return created;
    }
  }
}

export const storage = new DatabaseStorage();
