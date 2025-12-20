import { useState, useEffect, useCallback } from "react";
import { useLocation } from "wouter";
import { GameRoom, GameState, WSMessage, CardColor, ChatMessage } from "@shared/schema";
import Lobby from "./lobby";
import Game from "./game";
import { useToast } from "@/hooks/use-toast";

export default function Home() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [socket, setSocket] = useState<WebSocket | null>(null);
  const [rooms, setRooms] = useState<GameRoom[]>([]);
  const [currentRoom, setCurrentRoom] = useState<GameRoom | null>(null);
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [playerId, setPlayerId] = useState<string>("");
  const [isConnected, setIsConnected] = useState(false);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);

  // Initialize WebSocket connection
  useEffect(() => {
    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    const wsUrl = `${protocol}//${window.location.host}/ws`;
    const ws = new WebSocket(wsUrl);

    ws.onopen = () => {
      console.log("WebSocket connected");
      setIsConnected(true);
      requestRoomsList(ws);
    };

    ws.onmessage = (event) => {
      const message: WSMessage = JSON.parse(event.data);
      handleWebSocketMessage(message);
    };

    ws.onerror = (error) => {
      console.error("WebSocket error:", error);
      toast({
        variant: "destructive",
        title: "Connection Error",
        description: "Failed to connect to game server",
      });
    };

    ws.onclose = () => {
      console.log("WebSocket disconnected");
      setIsConnected(false);
      toast({
        variant: "destructive",
        title: "Disconnected",
        description: "Connection to game server lost",
      });
    };

    setSocket(ws);

    return () => {
      ws.close();
    };
  }, []);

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
        }
        break;

      case "game_update":
        setGameState(message.payload.gameState);
        break;

      case "error":
        toast({
          variant: "destructive",
          title: "Error",
          description: message.payload.message,
        });
        break;

      case "chat_update":
        if (message.payload.chatMessage) {
          setChatMessages((prev) => [...prev.slice(-99), message.payload.chatMessage]);
        }
        break;
    }
  }, [toast]);

  const sendMessage = useCallback((message: WSMessage) => {
    if (socket && socket.readyState === WebSocket.OPEN) {
      socket.send(JSON.stringify(message));
    }
  }, [socket]);

  const requestRoomsList = (ws: WebSocket) => {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ type: "rooms_list" }));
    }
  };

  const handleCreateRoom = useCallback(
    (roomName: string, playerName: string, maxPlayers: number) => {
      sendMessage({
        type: "create_room",
        payload: { roomName, playerName, maxPlayers },
      });
    },
    [sendMessage]
  );

  const handleJoinRoom = useCallback(
    (roomId: string, playerName: string) => {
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
    sendMessage({
      type: "leave_room",
    });
    setCurrentRoom(null);
    setGameState(null);
    setPlayerId("");
    if (socket) {
      requestRoomsList(socket);
    }
  }, [sendMessage, socket]);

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

  const [pendingWildCardId, setPendingWildCardId] = useState<string | null>(null);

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
    if (socket) {
      requestRoomsList(socket);
    }
  }, [socket]);

  if (!isConnected) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-background">
        <div className="text-center">
          <div className="text-4xl mb-4">🎮</div>
          <h2 className="text-2xl font-semibold mb-2">Connecting to server...</h2>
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
