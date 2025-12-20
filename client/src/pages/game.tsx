import { useState, useEffect, useCallback } from "react";
import { useLocation } from "wouter";
import { GameState, Card as UnoCardType, CardColor, ChatMessage } from "@shared/schema";
import { GameTable } from "@/components/GameTable";
import { ColorPickerDialog } from "@/components/ColorPickerDialog";
import { WinnerDialog } from "@/components/WinnerDialog";
import { ChatPanel } from "@/components/ChatPanel";
import { Button } from "@/components/ui/button";
import { LogOut, Volume2, VolumeX } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useGameSounds, useSoundEffects } from "@/hooks/use-game-sounds";

interface GameProps {
  gameState: GameState;
  currentPlayerId: string;
  onPlayCard: (cardId: string, isWild?: boolean) => void;
  onDrawCard: () => void;
  onCallUno: () => void;
  onChooseColor: (color: CardColor) => void;
  onLeaveRoom: () => void;
  chatMessages: ChatMessage[];
  onSendChatMessage: (message: string) => void;
}

export default function Game({
  gameState,
  currentPlayerId,
  onPlayCard,
  onDrawCard,
  onCallUno,
  onChooseColor,
  onLeaveRoom,
  chatMessages,
  onSendChatMessage,
}: GameProps) {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [showColorPicker, setShowColorPicker] = useState(false);
  const [pendingWildCard, setPendingWildCard] = useState<UnoCardType | null>(null);
  const [playableCards, setPlayableCards] = useState<Set<string>>(new Set());
  const { enabled: soundEnabled, toggleSound, play } = useGameSounds();
  
  useSoundEffects(gameState, currentPlayerId);

  const currentPlayer = gameState.players.find((p) => p.id === currentPlayerId);
  const isMyTurn = gameState.players[gameState.currentPlayerIndex]?.id === currentPlayerId;
  const topCard = gameState.discardPile[gameState.discardPile.length - 1];

  // Calculate which cards can be played
  useEffect(() => {
    if (!currentPlayer || !topCard || !isMyTurn) {
      setPlayableCards(new Set());
      return;
    }

    const playable = new Set<string>();
    const currentColor = gameState.currentColor || topCard.color;

    currentPlayer.cards.forEach((card) => {
      if (card.value === "wild") {
        playable.add(card.id);
        return;
      }

      if (card.value === "wild_draw4") {
        const hasMatchingColor = currentPlayer.cards.some(
          (c) => c.color === currentColor && c.id !== card.id
        );
        if (!hasMatchingColor) {
          playable.add(card.id);
        }
        return;
      }

      if (card.color === currentColor) {
        playable.add(card.id);
        return;
      }

      if (card.value === topCard.value) {
        playable.add(card.id);
        return;
      }
    });

    setPlayableCards(playable);
  }, [currentPlayer, topCard, isMyTurn, gameState.currentColor]);

  const handlePlayCard = useCallback(
    (card: UnoCardType) => {
      if (card.value === "wild" || card.value === "wild_draw4") {
        setPendingWildCard(card);
        onPlayCard(card.id, true);
        setShowColorPicker(true);
      } else {
        onPlayCard(card.id, false);
      }
    },
    [onPlayCard]
  );

  const handleChooseColor = useCallback(
    (color: CardColor) => {
      onChooseColor(color);
      setShowColorPicker(false);
      setPendingWildCard(null);
    },
    [onChooseColor]
  );

  const handleLeaveGame = () => {
    if (confirm("Are you sure you want to leave the game?")) {
      onLeaveRoom();
      setLocation("/");
    }
  };

  const handleBackToLobby = () => {
    onLeaveRoom();
    setLocation("/");
  };

  const winner = gameState.players.find((p) => p.id === gameState.winner);
  const showWinner = !!gameState.winner;

  return (
    <div className="relative">
      {/* Top Controls */}
      <div className="absolute top-4 left-4 z-50 flex gap-2">
        <Button
          variant="ghost"
          size="sm"
          onClick={handleLeaveGame}
          data-testid="button-leave-game"
        >
          <LogOut className="mr-2 h-4 w-4" />
          Leave Game
        </Button>
        <Button
          variant="ghost"
          size="icon"
          onClick={toggleSound}
          data-testid="button-toggle-sound"
        >
          {soundEnabled ? (
            <Volume2 className="h-4 w-4" />
          ) : (
            <VolumeX className="h-4 w-4" />
          )}
        </Button>
      </div>

      {/* Game Table */}
      <GameTable
        gameState={gameState}
        currentPlayerId={currentPlayerId}
        onPlayCard={handlePlayCard}
        onDrawCard={onDrawCard}
        onCallUno={onCallUno}
        onChooseColor={() => setShowColorPicker(true)}
        playableCards={playableCards}
        needsColorChoice={showColorPicker}
      />

      {/* Color Picker Dialog */}
      <ColorPickerDialog open={showColorPicker} onChooseColor={handleChooseColor} />

      {/* Winner Dialog */}
      <WinnerDialog
        open={showWinner}
        winnerName={winner?.name || "Unknown"}
        isWinner={gameState.winner === currentPlayerId}
        onBackToLobby={handleBackToLobby}
      />

      {/* Chat Panel */}
      <ChatPanel
        messages={chatMessages}
        currentPlayerId={currentPlayerId}
        onSendMessage={onSendChatMessage}
      />
    </div>
  );
}
