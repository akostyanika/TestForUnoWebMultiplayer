import { GameRoom, Player, GameState, Card, CardColor, GameSettings, defaultGameSettings } from "@shared/schema";
import { randomUUID } from "crypto";
import { UnoGameLogic } from "./game-logic";
import { storage } from "./storage";

interface PlayerGameStats {
  cardsPlayed: number;
  unoCalls: number;
}

export class GameManager {
  private rooms: Map<string, GameRoom> = new Map();
  private gameStates: Map<string, GameState> = new Map();
  private playerRooms: Map<string, string> = new Map();
  private playerGameStats: Map<string, Map<string, PlayerGameStats>> = new Map();

  createRoom(roomName: string, hostName: string, settings?: Partial<GameSettings>): { room: GameRoom; playerId: string } {
    const roomId = randomUUID();
    const playerId = randomUUID();
    const hostPlayer: Player = {
      id: playerId,
      name: hostName,
      cards: [],
      hasCalledUno: false,
    };

    const roomSettings: GameSettings = {
      ...defaultGameSettings,
      ...settings,
    };

    const room: GameRoom = {
      id: roomId,
      name: roomName,
      players: [hostPlayer],
      maxPlayers: roomSettings.maxPlayers,
      status: "waiting",
      hostId: playerId,
      settings: roomSettings,
    };

    this.rooms.set(roomId, room);
    this.playerRooms.set(playerId, roomId);

    return { room, playerId };
  }

  joinRoom(roomId: string, playerName: string): { room: GameRoom; playerId: string } | null {
    const room = this.rooms.get(roomId);
    if (!room) return null;

    if (room.players.length >= room.maxPlayers) {
      throw new Error("Room is full");
    }

    if (room.status !== "waiting") {
      throw new Error("Game already in progress");
    }

    const playerId = randomUUID();
    const player: Player = {
      id: playerId,
      name: playerName,
      cards: [],
      hasCalledUno: false,
    };

    room.players.push(player);
    this.playerRooms.set(playerId, roomId);

    if (room.players.length >= 2) {
      this.startGame(roomId);
    }

    return { room, playerId };
  }

  leaveRoom(playerId: string): void {
    const roomId = this.playerRooms.get(playerId);
    if (!roomId) return;

    const room = this.rooms.get(roomId);
    if (!room) return;

    room.players = room.players.filter((p) => p.id !== playerId);
    this.playerRooms.delete(playerId);

    if (room.players.length === 0) {
      this.rooms.delete(roomId);
      this.gameStates.delete(roomId);
    } else if (room.hostId === playerId && room.players.length > 0) {
      room.hostId = room.players[0].id;
    }

    const gameState = this.gameStates.get(roomId);
    if (gameState && room.players.length < 2) {
      room.status = "waiting";
      this.gameStates.delete(roomId);
    }
  }

  rejoinRoom(roomId: string, playerId: string): { room: GameRoom; gameState: GameState | null } | null {
    const room = this.rooms.get(roomId);
    if (!room) return null;

    const player = room.players.find(p => p.id === playerId);
    if (!player) return null;

    this.playerRooms.set(playerId, roomId);

    const gameState = this.gameStates.get(roomId) || null;
    
    return { room, gameState };
  }

  isPlayerInRoom(playerId: string): string | null {
    return this.playerRooms.get(playerId) || null;
  }

  startGame(roomId: string): GameState | null {
    const room = this.rooms.get(roomId);
    if (!room || room.players.length < 2) return null;

    const deck = UnoGameLogic.createDeck();
    UnoGameLogic.dealInitialCards(room.players, deck);

    const firstCard = deck.pop()!;
    while (firstCard.value === "wild" || firstCard.value === "wild_draw4") {
      deck.unshift(firstCard);
      const newCard = deck.pop()!;
      if (newCard.value !== "wild" && newCard.value !== "wild_draw4") {
        break;
      }
    }

    const gameState: GameState = {
      roomId,
      players: room.players,
      currentPlayerIndex: 0,
      direction: "clockwise",
      drawPile: deck,
      discardPile: [firstCard],
      currentColor: firstCard.color,
      winner: null,
      lastAction: "Game started!",
    };

    this.gameStates.set(roomId, gameState);
    room.status = "playing";

    const statsMap = new Map<string, PlayerGameStats>();
    room.players.forEach(p => {
      statsMap.set(p.id, { cardsPlayed: 0, unoCalls: 0 });
    });
    this.playerGameStats.set(roomId, statsMap);

    return gameState;
  }

  private incrementCardsPlayed(roomId: string, playerId: string): void {
    const roomStats = this.playerGameStats.get(roomId);
    if (roomStats) {
      const stats = roomStats.get(playerId);
      if (stats) {
        stats.cardsPlayed++;
      }
    }
  }

  private incrementUnoCalls(roomId: string, playerId: string): void {
    const roomStats = this.playerGameStats.get(roomId);
    if (roomStats) {
      const stats = roomStats.get(playerId);
      if (stats) {
        stats.unoCalls++;
      }
    }
  }

  private async recordGameStats(roomId: string, winnerId: string): Promise<void> {
    const room = this.rooms.get(roomId);
    const roomStats = this.playerGameStats.get(roomId);
    if (!room || !roomStats) return;

    for (const player of room.players) {
      const stats = roomStats.get(player.id) || { cardsPlayed: 0, unoCalls: 0 };
      const won = player.id === winnerId;
      try {
        await storage.recordGamePlayed(player.name, won, stats.cardsPlayed, stats.unoCalls);
      } catch (error) {
        console.error(`Failed to record stats for ${player.name}:`, error);
      }
    }

    this.playerGameStats.delete(roomId);
  }

  playCard(playerId: string, cardId: string, chosenColor?: CardColor): GameState | null {
    const roomId = this.playerRooms.get(playerId);
    if (!roomId) return null;

    const gameState = this.gameStates.get(roomId);
    if (!gameState) return null;

    const currentPlayer = gameState.players[gameState.currentPlayerIndex];
    if (currentPlayer.id !== playerId) {
      throw new Error("Not your turn");
    }

    const card = UnoGameLogic.findCardInHand(currentPlayer, cardId);
    if (!card) {
      throw new Error("Card not found in hand");
    }

    const topCard = gameState.discardPile[gameState.discardPile.length - 1];
    if (!UnoGameLogic.canPlayCard(card, topCard, gameState.currentColor, currentPlayer.cards)) {
      throw new Error("Cannot play this card");
    }

    if ((card.value === "wild" || card.value === "wild_draw4") && !chosenColor) {
      throw new Error("Must choose a color for wild card");
    }

    UnoGameLogic.penalizeForMissedUnoCall(currentPlayer, gameState);

    const removedCard = UnoGameLogic.removeCardFromHand(currentPlayer, cardId);
    if (removedCard) {
      gameState.discardPile.push(removedCard);
      this.incrementCardsPlayed(roomId, playerId);
      const action = UnoGameLogic.applyCardEffect(gameState, removedCard, chosenColor);
      gameState.lastAction = `${currentPlayer.name} played ${removedCard.value}. ${action}`;

      if (UnoGameLogic.checkWinner(currentPlayer)) {
        gameState.winner = currentPlayer.id;
        gameState.lastAction = `${currentPlayer.name} won the game!`;
        const room = this.rooms.get(roomId);
        if (room) {
          room.status = "finished";
        }
        this.recordGameStats(roomId, currentPlayer.id);
      }
    }

    return gameState;
  }

  drawCard(playerId: string): GameState | null {
    const roomId = this.playerRooms.get(playerId);
    if (!roomId) return null;

    const gameState = this.gameStates.get(roomId);
    if (!gameState) return null;

    const currentPlayer = gameState.players[gameState.currentPlayerIndex];
    if (currentPlayer.id !== playerId) {
      throw new Error("Not your turn");
    }

    UnoGameLogic.drawCards(gameState, gameState.currentPlayerIndex, 1);
    
    UnoGameLogic.penalizeForMissedUnoCall(currentPlayer, gameState);

    const drawnCard = currentPlayer.cards[currentPlayer.cards.length - 1];
    const topCard = gameState.discardPile[gameState.discardPile.length - 1];
    
    if (UnoGameLogic.canPlayCard(drawnCard, topCard, gameState.currentColor, currentPlayer.cards)) {
      gameState.lastAction = `${currentPlayer.name} drew a card (can play it)`;
    } else {
      UnoGameLogic.advanceTurn(gameState);
      gameState.lastAction = `${currentPlayer.name} drew a card and turn passed`;
    }

    return gameState;
  }

  callUno(playerId: string): GameState | null {
    const roomId = this.playerRooms.get(playerId);
    if (!roomId) return null;

    const gameState = this.gameStates.get(roomId);
    if (!gameState) return null;

    const player = gameState.players.find((p) => p.id === playerId);
    if (!player) return null;

    if (player.cards.length === 1) {
      player.hasCalledUno = true;
      gameState.lastAction = `${player.name} called UNO!`;
      this.incrementUnoCalls(roomId, playerId);
    }

    return gameState;
  }

  getGameState(roomId: string): GameState | null {
    return this.gameStates.get(roomId) || null;
  }

  getRoom(roomId: string): GameRoom | null {
    return this.rooms.get(roomId) || null;
  }

  getAllRooms(): GameRoom[] {
    return Array.from(this.rooms.values());
  }

  getRoomByPlayerId(playerId: string): GameRoom | null {
    const roomId = this.playerRooms.get(playerId);
    return roomId ? this.rooms.get(roomId) || null : null;
  }
}
