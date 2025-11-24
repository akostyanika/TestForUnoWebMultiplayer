import { GameState, Player, Card as UnoCardType } from "@shared/schema";
import { UnoCard } from "./UnoCard";
import { OpponentInfo } from "./OpponentInfo";
import { PlayerHand } from "./PlayerHand";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { ArrowRight, RefreshCw, Palette } from "lucide-react";
import { cn } from "@/lib/utils";

interface GameTableProps {
  gameState: GameState;
  currentPlayerId: string;
  onPlayCard: (card: UnoCardType) => void;
  onDrawCard: () => void;
  onCallUno: () => void;
  onChooseColor?: () => void;
  playableCards: Set<string>;
  needsColorChoice: boolean;
}

export function GameTable({
  gameState,
  currentPlayerId,
  onPlayCard,
  onDrawCard,
  onCallUno,
  onChooseColor,
  playableCards,
  needsColorChoice,
}: GameTableProps) {
  const currentPlayer = gameState.players.find((p) => p.id === currentPlayerId);
  const opponents = gameState.players.filter((p) => p.id !== currentPlayerId);
  const isMyTurn = gameState.players[gameState.currentPlayerIndex]?.id === currentPlayerId;

  const topCard = gameState.discardPile[gameState.discardPile.length - 1];
  const canCallUno = currentPlayer && currentPlayer.cards.length === 1 && !currentPlayer.hasCalledUno;

  const getOpponentPosition = (index: number, total: number): "top" | "left" | "right" => {
    if (total === 1) return "top";
    if (total === 2) return index === 0 ? "left" : "right";
    if (total === 3) {
      if (index === 0) return "left";
      if (index === 1) return "top";
      return "right";
    }
    if (index === 0 || index === 1) return "top";
    if (index === total - 2) return "left";
    return "right";
  };

  return (
    <div className="relative w-full h-screen overflow-hidden bg-gradient-to-br from-background to-muted">
      {/* Background Pattern */}
      <div className="absolute inset-0 opacity-5">
        <div className="absolute inset-0" style={{
          backgroundImage: `radial-gradient(circle at 2px 2px, currentColor 1px, transparent 0)`,
          backgroundSize: '40px 40px'
        }} />
      </div>

      {/* Game Table Container */}
      <div className="relative z-10 w-full h-full flex flex-col">
        {/* Top Opponents */}
        <div className="flex-none h-32 flex items-center justify-center gap-8 px-4">
          {opponents.map((opponent, idx) => {
            const pos = getOpponentPosition(idx, opponents.length);
            if (pos !== "top") return null;
            const opponentIndex = gameState.players.findIndex((p) => p.id === opponent.id);
            return (
              <OpponentInfo
                key={opponent.id}
                player={opponent}
                isCurrentTurn={gameState.currentPlayerIndex === opponentIndex}
                position="top"
              />
            );
          })}
        </div>

        {/* Middle Section: Side Opponents + Center Area */}
        <div className="flex-1 flex items-center justify-between px-8">
          {/* Left Opponent */}
          <div className="flex-none">
            {opponents.map((opponent, idx) => {
              const pos = getOpponentPosition(idx, opponents.length);
              if (pos !== "left") return null;
              const opponentIndex = gameState.players.findIndex((p) => p.id === opponent.id);
              return (
                <OpponentInfo
                  key={opponent.id}
                  player={opponent}
                  isCurrentTurn={gameState.currentPlayerIndex === opponentIndex}
                  position="left"
                />
              );
            })}
          </div>

          {/* Center Play Area */}
          <div className="flex-1 flex items-center justify-center gap-8">
            {/* Draw Pile */}
            <motion.div
              className="relative"
              whileHover={{ scale: isMyTurn ? 1.05 : 1 }}
              whileTap={isMyTurn ? { scale: 0.95 } : {}}
            >
              <Button
                onClick={onDrawCard}
                disabled={!isMyTurn || needsColorChoice}
                variant="ghost"
                className="p-0 h-auto hover:bg-transparent"
                data-testid="button-draw-card"
              >
                <div className="relative">
                  <UnoCard
                    card={{ id: "back", color: null, value: "0" }}
                    showBack
                    size="lg"
                    disabled={!isMyTurn}
                  />
                  <div className="absolute -bottom-8 left-1/2 -translate-x-1/2 text-sm font-medium text-muted-foreground whitespace-nowrap">
                    Draw Pile
                  </div>
                </div>
              </Button>
            </motion.div>

            {/* Discard Pile */}
            <div className="relative">
              {topCard && (
                <>
                  <UnoCard card={topCard} size="lg" disabled />
                  <div className="absolute -bottom-8 left-1/2 -translate-x-1/2 text-sm font-medium text-muted-foreground">
                    Discard
                  </div>
                </>
              )}
            </div>

            {/* Direction Indicator */}
            <motion.div
              className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none"
              animate={{ rotate: gameState.direction === "clockwise" ? 0 : 180 }}
              transition={{ duration: 0.5 }}
              data-testid="direction-indicator"
            >
              <div className="bg-card/80 backdrop-blur-sm rounded-full p-3 border-2 border-border">
                <RefreshCw className="w-6 h-6 text-muted-foreground" />
              </div>
            </motion.div>
          </div>

          {/* Right Opponent */}
          <div className="flex-none">
            {opponents.map((opponent, idx) => {
              const pos = getOpponentPosition(idx, opponents.length);
              if (pos !== "right") return null;
              const opponentIndex = gameState.players.findIndex((p) => p.id === opponent.id);
              return (
                <OpponentInfo
                  key={opponent.id}
                  player={opponent}
                  isCurrentTurn={gameState.currentPlayerIndex === opponentIndex}
                  position="right"
                />
              );
            })}
          </div>
        </div>

        {/* Current Player Hand */}
        <div className="flex-none pb-4">
          <div className="flex flex-col items-center gap-4">
            {/* Player Info */}
            <div className="flex items-center gap-4">
              <div 
                className="text-lg font-semibold"
                data-testid="text-current-player-name"
              >
                {currentPlayer?.name || "You"}
              </div>
              {isMyTurn && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="text-sm font-medium text-primary bg-primary/10 px-3 py-1 rounded-full"
                  data-testid="text-your-turn"
                >
                  Your Turn
                </motion.div>
              )}
            </div>

            {/* Action Buttons */}
            <div className="flex items-center gap-2">
              <AnimatePresence>
                {canCallUno && isMyTurn && (
                  <motion.div
                    initial={{ scale: 0, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0, opacity: 0 }}
                  >
                    <Button
                      onClick={onCallUno}
                      variant="destructive"
                      size="lg"
                      className="font-bold text-lg px-8 animate-pulse"
                      data-testid="button-call-uno"
                    >
                      Call UNO!
                    </Button>
                  </motion.div>
                )}
              </AnimatePresence>

              {needsColorChoice && onChooseColor && (
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                >
                  <Button
                    onClick={onChooseColor}
                    variant="default"
                    size="lg"
                    className="font-bold"
                    data-testid="button-choose-color"
                  >
                    <Palette className="mr-2 h-5 w-5" />
                    Choose Color
                  </Button>
                </motion.div>
              )}
            </div>

            {/* Player Hand */}
            {currentPlayer && (
              <PlayerHand
                cards={currentPlayer.cards}
                onCardClick={onPlayCard}
                playableCards={playableCards}
                isCurrentPlayer
              />
            )}
          </div>
        </div>

        {/* Last Action Toast */}
        <AnimatePresence>
          {gameState.lastAction && (
            <motion.div
              initial={{ opacity: 0, y: -50 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -50 }}
              className="absolute top-4 right-4 bg-card border border-border rounded-lg px-4 py-2 shadow-lg"
              data-testid="text-last-action"
            >
              <div className="text-sm font-medium">{gameState.lastAction}</div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
