import { useState, useCallback, useRef } from "react";
import { GameRoom, GameState, WSMessage, CardColor, ChatMessage, GameSettings } from "@shared/schema";
import Lobby from "./lobby";
import Game from "./game";
import { useToast } from "@/hooks/use-toast";
import { useWebSocket } from "@/hooks/use-websocket";
import { Loader2, Crown, Users, Play, LogOut, Copy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { motion } from "framer-motion";

const SESSION_KEY = "uno_session";

interface SessionData {
  roomId: string;
  playerId: string;
}

function saveSession(roomId: string, playerId: string) {
  sessionStorage.setItem(SESSION_KEY, JSON.stringify({ roomId, playerId }));
}

function getSession(): SessionData | null {
  try {
    const data = sessionStorage.getItem(SESSION_KEY);
    if (data) return JSON.parse(data);
  } catch {}
  return null;
}

function clearSession() {
  sessionStorage.removeItem(SESSION_KEY);
}

export default function Home() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [rooms, setRooms] = useState<GameRoom[]>([]);
  const [currentRoom, setCurrentRoom] = useState<GameRoom | null>(null);
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [playerId, setPlayerId] = useState<string>("");
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [pendingWildCardId, setPendingWildCardId] = useState<string | null>(null);
  const attemptedReconnectRef = useRef(false);

  const handleWebSocketMessage = useCallback((message: WSMessage) => {
    console.log("Received message:", message);

    switch (message.type) {
      case "rooms_list":
        setRooms(message.payload.rooms || []);
        break;

      case "room_update":
        setCurrentRoom(message.payload.room);
        if (message.payload.playerId) {
          setPlayerId(message.payload.playerId);
          saveSession(message.payload.room.id, message.payload.playerId);
        }
        break;

      case "game_update":
        setGameState(message.payload.gameState);
        break;

      case "reconnected":
        setCurrentRoom(message.payload.room);
        setPlayerId(message.payload.playerId);
        if (message.payload.gameState) {
          setGameState(message.payload.gameState);
        }
        toast({
          title: "Reconnected",
          description: "You've been reconnected to the game",
        });
        break;

      case "error":
        toast({
          variant: "destructive",
          title: "Error",
          description: message.payload.message,
        });
        if (message.payload.message.includes("Session expired")) {
          clearSession();
          setCurrentRoom(null);
          setGameState(null);
          setPlayerId("");
        }
        break;

      case "chat_update":
        if (message.payload.chatMessage) {
          setChatMessages((prev) => [...prev.slice(-99), message.payload.chatMessage]);
        }
        break;
    }
  }, [toast]);

  const sendMessageRef = useRef<(msg: WSMessage) => void>(() => {});

  const handleConnect = useCallback(() => {
    const session = getSession();
    if (session && !attemptedReconnectRef.current) {
      attemptedReconnectRef.current = true;
      sendMessageRef.current({
        type: "rejoin_room",
        payload: { roomId: session.roomId, playerId: session.playerId },
      });
    } else {
      sendMessageRef.current({ type: "rooms_list" });
    }
  }, []);

  const handleDisconnect = useCallback(() => {
    toast({
      variant: "destructive",
      title: "Disconnected",
      description: "Connection lost. Attempting to reconnect...",
    });
  }, [toast]);

  const { isConnected, isReconnecting, reconnectAttempt, sendMessage } = useWebSocket({
    onMessage: handleWebSocketMessage,
    onConnect: handleConnect,
    onDisconnect: handleDisconnect,
  });

  sendMessageRef.current = sendMessage;

  const handleCreateRoom = useCallback(
    (roomName: string, playerName: string, settings: GameSettings) => {
      attemptedReconnectRef.current = false;
      sendMessage({
        type: "create_room",
        payload: { roomName, playerName, settings },
      });
    },
    [sendMessage]
  );

  const handleJoinRoom = useCallback(
    (roomId: string, playerName: string) => {
      attemptedReconnectRef.current = false;
      sendMessage({
        type: "join_room",
        payload: { roomId, playerName },
      });
    },
    [sendMessage]
  );

  const handleSendChatMessage = useCallback(
    (message: string) => {
      sendMessage({
        type: "chat_message",
        payload: { message },
      });
    },
    [sendMessage]
  );

  const handleLeaveRoom = useCallback(() => {
    setChatMessages([]);
    clearSession();
    sendMessage({
      type: "leave_room",
    });
    setCurrentRoom(null);
    setGameState(null);
    setPlayerId("");
    sendMessage({ type: "rooms_list" });
  }, [sendMessage]);

  const handlePlayCard = useCallback(
    (cardId: string, isWild: boolean = false) => {
      if (isWild) {
        setPendingWildCardId(cardId);
      } else {
        sendMessage({
          type: "play_card",
          payload: { cardId },
        });
      }
    },
    [sendMessage]
  );

  const handleDrawCard = useCallback(() => {
    sendMessage({
      type: "draw_card",
    });
  }, [sendMessage]);

  const handleCallUno = useCallback(() => {
    sendMessage({
      type: "call_uno",
    });
  }, [sendMessage]);

  const handleChooseColor = useCallback(
    (color: CardColor) => {
      if (pendingWildCardId) {
        sendMessage({
          type: "play_card",
          payload: { cardId: pendingWildCardId, chosenColor: color },
        });
        setPendingWildCardId(null);
      }
    },
    [sendMessage, pendingWildCardId]
  );

  const handleStartGame = useCallback(() => {
    sendMessage({ type: "start_game" });
  }, [sendMessage]);

  const handleRefreshRooms = useCallback(() => {
    sendMessage({ type: "rooms_list" });
  }, [sendMessage]);

  if (!isConnected) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-background">
        <div className="text-center">
          <Loader2 className="h-12 w-12 animate-spin mx-auto mb-4 text-primary" />
          <h2 className="text-2xl font-semibold mb-2">
            {isReconnecting 
              ? `Reconnecting... (attempt ${reconnectAttempt}/5)`
              : "Connecting to server..."}
          </h2>
          <p className="text-muted-foreground">Please wait</p>
        </div>
      </div>
    );
  }

  if (gameState && currentRoom) {
    return (
      <Game
        gameState={gameState}
        currentPlayerId={playerId}
        onPlayCard={handlePlayCard}
        onDrawCard={handleDrawCard}
        onCallUno={handleCallUno}
        onChooseColor={handleChooseColor}
        onLeaveRoom={handleLeaveRoom}
        chatMessages={chatMessages}
        onSendChatMessage={handleSendChatMessage}
      />
    );
  }

  if (currentRoom && !gameState) {
    const isHost = currentRoom.hostId === playerId;
    const canStart = currentRoom.players.length >= 2;

    return (
      <div className="min-h-screen bg-gradient-to-br from-background via-muted/30 to-background flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="w-full max-w-md"
        >
          <div className="bg-card border rounded-md p-8 space-y-6 shadow-sm">
            <div className="text-center">
              <h1 className="text-2xl font-bold mb-1" data-testid="text-room-name">{currentRoom.name}</h1>
              <p className="text-muted-foreground text-sm">Waiting for players to join...</p>
            </div>

            <div className="space-y-2">
              <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                <Users className="h-4 w-4" />
                <span data-testid="text-player-count">
                  {currentRoom.players.length} / {currentRoom.maxPlayers} players
                </span>
              </div>
              <div className="space-y-2">
                {currentRoom.players.map((player) => (
                  <div
                    key={player.id}
                    className="flex items-center gap-3 px-3 py-2 rounded-md bg-muted"
                    data-testid={`item-player-${player.id}`}
                  >
                    {player.id === currentRoom.hostId && (
                      <Crown className="h-4 w-4 text-yellow-500 shrink-0" />
                    )}
                    {player.id !== currentRoom.hostId && (
                      <div className="h-4 w-4 shrink-0" />
                    )}
                    <span className="font-medium text-sm flex-1" data-testid={`text-waiting-player-name-${player.id}`}>
                      {player.name}
                    </span>
                    {player.id === playerId && (
                      <span className="text-xs text-muted-foreground">(you)</span>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <Copy className="h-3 w-3" />
                <span>Room ID: <span className="font-mono">{currentRoom.id.slice(0, 8)}...</span></span>
              </div>
            </div>

            {isHost && (
              <div className="space-y-2">
                <Button
                  className="w-full"
                  onClick={handleStartGame}
                  disabled={!canStart}
                  data-testid="button-start-game"
                >
                  <Play className="mr-2 h-4 w-4" />
                  {canStart ? "Start Game" : `Need ${2 - currentRoom.players.length} more player${2 - currentRoom.players.length !== 1 ? "s" : ""}`}
                </Button>
                {!canStart && (
                  <p className="text-xs text-center text-muted-foreground">
                    Share the room with a friend to start
                  </p>
                )}
              </div>
            )}

            {!isHost && (
              <p className="text-sm text-center text-muted-foreground">
                Waiting for the host to start the game...
              </p>
            )}

            <Button
              variant="outline"
              className="w-full"
              onClick={handleLeaveRoom}
              data-testid="button-leave-waiting-room"
            >
              <LogOut className="mr-2 h-4 w-4" />
              Leave Room
            </Button>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <Lobby
      rooms={rooms}
      onCreateRoom={handleCreateRoom}
      onJoinRoom={handleJoinRoom}
      onRefresh={handleRefreshRooms}
    />
  );
}
