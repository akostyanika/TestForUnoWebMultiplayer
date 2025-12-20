import { useState, useEffect, useCallback, useRef } from "react";
import { useLocation } from "wouter";
import { GameRoom, GameState, WSMessage, CardColor, ChatMessage, GameSettings } from "@shared/schema";
import Lobby from "./lobby";
import Game from "./game";
import { useToast } from "@/hooks/use-toast";
import { useWebSocket } from "@/hooks/use-websocket";
import { Loader2 } from "lucide-react";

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

  return (
    <Lobby
      rooms={rooms}
      onCreateRoom={handleCreateRoom}
      onJoinRoom={handleJoinRoom}
      onRefresh={handleRefreshRooms}
    />
  );
}
