import type { Express } from "express";
import { createServer, type Server } from "http";
import { WebSocketServer, WebSocket } from "ws";
import { WSMessage, CardColor } from "@shared/schema";
import { GameManager } from "./game-manager";
import { storage } from "./storage";

const gameManager = new GameManager();

interface ClientConnection {
  ws: WebSocket;
  playerId: string | null;
}

const clients: Map<WebSocket, ClientConnection> = new Map();

export async function registerRoutes(app: Express): Promise<Server> {
  app.get("/api/leaderboard", async (req, res) => {
    try {
      const limit = parseInt(req.query.limit as string) || 20;
      const leaderboard = await storage.getLeaderboard(limit);
      res.json(leaderboard);
    } catch (error) {
      console.error("Error fetching leaderboard:", error);
      res.status(500).json({ error: "Failed to fetch leaderboard" });
    }
  });

  app.get("/api/stats/:playerName", async (req, res) => {
    try {
      const stats = await storage.getPlayerStats(req.params.playerName);
      if (!stats) {
        res.status(404).json({ error: "Player not found" });
        return;
      }
      res.json(stats);
    } catch (error) {
      console.error("Error fetching player stats:", error);
      res.status(500).json({ error: "Failed to fetch player stats" });
    }
  });

  const httpServer = createServer(app);
  
  const wss = new WebSocketServer({ server: httpServer, path: '/ws' });

  wss.on('connection', (ws: WebSocket) => {
    console.log('New WebSocket connection');
    
    clients.set(ws, { ws, playerId: null });

    ws.on('message', (data: string) => {
      try {
        const message: WSMessage = JSON.parse(data.toString());
        handleMessage(ws, message);
      } catch (error) {
        console.error('Error parsing message:', error);
        sendError(ws, 'Invalid message format');
      }
    });

    ws.on('close', () => {
      console.log('WebSocket disconnected');
      clients.delete(ws);
    });

    ws.on('error', (error) => {
      console.error('WebSocket error:', error);
    });
  });

  function handleMessage(ws: WebSocket, message: WSMessage) {
    const client = clients.get(ws);
    if (!client) return;

    try {
      switch (message.type) {
        case 'rooms_list':
          sendRoomsList(ws);
          break;

        case 'create_room':
          {
            const { roomName, playerName, settings } = message.payload;
            if (!roomName || !playerName) {
              throw new Error("Room name and player name are required");
            }
            const { room, playerId } = gameManager.createRoom(roomName.trim(), playerName.trim(), settings);
            client.playerId = playerId;
            
            sendToClient(ws, {
              type: 'room_update',
              payload: { room, playerId },
            });
            
            broadcastRoomsList();
          }
          break;

        case 'join_room':
          {
            const { roomId, playerName } = message.payload;
            if (!roomId || !playerName) {
              throw new Error("Room ID and player name are required");
            }
            const result = gameManager.joinRoom(roomId, playerName.trim());
            
            if (result) {
              client.playerId = result.playerId;
              
              sendToClient(ws, {
                type: 'room_update',
                payload: { room: result.room, playerId: result.playerId },
              });
              
              const gameState = gameManager.getGameState(roomId);
              if (gameState) {
                broadcastToRoom(roomId, {
                  type: 'game_update',
                  payload: { gameState },
                });
              } else {
                broadcastToRoom(roomId, {
                  type: 'room_update',
                  payload: { room: result.room },
                });
              }
              
              broadcastRoomsList();
            }
          }
          break;

        case 'leave_room':
          if (client.playerId) {
            const room = gameManager.getRoomByPlayerId(client.playerId);
            const roomId = room?.id;
            
            gameManager.leaveRoom(client.playerId);
            client.playerId = null;
            
            if (roomId) {
              const updatedRoom = gameManager.getRoom(roomId);
              if (updatedRoom) {
                broadcastToRoom(roomId, {
                  type: 'room_update',
                  payload: { room: updatedRoom },
                });
              }
            }
            
            broadcastRoomsList();
          }
          break;

        case 'play_card':
          if (client.playerId) {
            const { cardId, chosenColor } = message.payload;
            if (!cardId) {
              throw new Error("Card ID is required");
            }
            const gameState = gameManager.playCard(client.playerId, cardId, chosenColor);
            
            if (gameState) {
              broadcastToRoom(gameState.roomId, {
                type: 'game_update',
                payload: { gameState },
              });
            }
          }
          break;

        case 'draw_card':
          if (client.playerId) {
            const gameState = gameManager.drawCard(client.playerId);
            
            if (gameState) {
              broadcastToRoom(gameState.roomId, {
                type: 'game_update',
                payload: { gameState },
              });
            }
          }
          break;

        case 'call_uno':
          if (client.playerId) {
            const room = gameManager.getRoomByPlayerId(client.playerId);
            if (room) {
              const gameState = gameManager.callUno(client.playerId);
              if (gameState) {
                broadcastToRoom(gameState.roomId, {
                  type: 'game_update',
                  payload: { gameState },
                });
              }
            }
          }
          break;

        case 'start_game':
          if (client.playerId) {
            const room = gameManager.getRoomByPlayerId(client.playerId);
            if (!room) throw new Error("Room not found");
            if (room.hostId !== client.playerId) throw new Error("Only the host can start the game");
            if (room.players.length < 2) throw new Error("Need at least 2 players to start");
            const gameState = gameManager.startGame(room.id);
            if (gameState) {
              broadcastToRoom(room.id, {
                type: 'game_update',
                payload: { gameState },
              });
              broadcastRoomsList();
            }
          }
          break;

        case 'choose_color':
          // Color is now sent with play_card message, no need to handle separately
          break;

        case 'chat_message':
          if (client.playerId) {
            const room = gameManager.getRoomByPlayerId(client.playerId);
            if (room) {
              const player = room.players.find(p => p.id === client.playerId);
              if (player && message.payload?.message) {
                const chatMessage = {
                  id: `chat_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
                  playerId: client.playerId,
                  playerName: player.name,
                  message: message.payload.message.slice(0, 200),
                  timestamp: Date.now(),
                };
                
                broadcastToRoom(room.id, {
                  type: 'chat_update',
                  payload: { chatMessage },
                });
              }
            }
          }
          break;

        case 'rejoin_room':
          {
            const { roomId, playerId: rejoinPlayerId } = message.payload;
            if (!roomId || !rejoinPlayerId) {
              throw new Error("Room ID and player ID are required for rejoin");
            }
            
            const result = gameManager.rejoinRoom(roomId, rejoinPlayerId);
            if (result) {
              client.playerId = rejoinPlayerId;
              
              sendToClient(ws, {
                type: 'reconnected',
                payload: { 
                  room: result.room, 
                  playerId: rejoinPlayerId,
                  gameState: result.gameState
                },
              });
            } else {
              sendToClient(ws, {
                type: 'error',
                payload: { message: 'Session expired. Please join a new game.' },
              });
            }
          }
          break;

        default:
          sendError(ws, 'Unknown message type');
      }
    } catch (error) {
      console.error('Error handling message:', error);
      sendError(ws, error instanceof Error ? error.message : 'An error occurred');
    }
  }

  function sendToClient(ws: WebSocket, message: WSMessage) {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(message));
    }
  }

  function sendError(ws: WebSocket, errorMessage: string) {
    sendToClient(ws, {
      type: 'error',
      payload: { message: errorMessage },
    });
  }

  function sendRoomsList(ws: WebSocket) {
    const rooms = gameManager.getAllRooms();
    sendToClient(ws, {
      type: 'rooms_list',
      payload: { rooms },
    });
  }

  function broadcastRoomsList() {
    const rooms = gameManager.getAllRooms();
    const message: WSMessage = {
      type: 'rooms_list',
      payload: { rooms },
    };

    clients.forEach((client) => {
      if (client.ws.readyState === WebSocket.OPEN && !client.playerId) {
        client.ws.send(JSON.stringify(message));
      }
    });
  }

  function broadcastToRoom(roomId: string, message: WSMessage) {
    const room = gameManager.getRoom(roomId);
    if (!room) return;

    const playerIds = new Set(room.players.map((p) => p.id));

    clients.forEach((client) => {
      if (client.playerId && playerIds.has(client.playerId) && client.ws.readyState === WebSocket.OPEN) {
        client.ws.send(JSON.stringify(message));
      }
    });
  }

  return httpServer;
}
