import { Player } from "@shared/schema";
import { motion } from "framer-motion";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { User } from "lucide-react";
import { cn } from "@/lib/utils";

interface OpponentInfoProps {
  player: Player;
  isCurrentTurn: boolean;
  position: "top" | "left" | "right";
}

export function OpponentInfo({ player, isCurrentTurn, position }: OpponentInfoProps) {
  const cardCount = player.cards.length;
  const initials = player.name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  return (
    <motion.div
      className={cn(
        "flex flex-col items-center gap-2 relative",
        position === "top" && "flex-col",
        position === "left" && "flex-row",
        position === "right" && "flex-row-reverse"
      )}
      animate={
        isCurrentTurn
          ? {
              scale: [1, 1.05, 1],
              transition: { repeat: Infinity, duration: 1.5 },
            }
          : {}
      }
      data-testid={`opponent-${player.id}`}
    >
      {/* Turn Indicator */}
      {isCurrentTurn && (
        <motion.div
          className="absolute -inset-2 rounded-full border-4 border-primary"
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.3 }}
        />
      )}

      {/* Avatar */}
      <Avatar className="h-16 w-16 border-4 border-background">
        <AvatarFallback className="bg-gradient-to-br from-primary/20 to-primary/40 text-foreground font-bold text-lg">
          {initials || <User className="h-8 w-8" />}
        </AvatarFallback>
      </Avatar>

      <div className="flex flex-col items-center gap-1">
        {/* Player Name */}
        <div 
          className="text-sm font-semibold text-foreground px-2 py-1 bg-card rounded-md"
          data-testid={`text-player-name-${player.id}`}
        >
          {player.name}
        </div>

        {/* Card Count */}
        <Badge
          variant={cardCount === 1 ? "destructive" : "secondary"}
          className="text-xs font-bold"
          data-testid={`card-count-${player.id}`}
        >
          {cardCount} {cardCount === 1 ? "card" : "cards"}
        </Badge>

        {/* UNO Called Indicator */}
        {player.hasCalledUno && cardCount === 1 && (
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            className="text-xs font-bold text-primary bg-primary/10 px-2 py-0.5 rounded"
            data-testid={`text-uno-called-${player.id}`}
          >
            UNO!
          </motion.div>
        )}

        {/* Hand Preview (fan of cards) */}
        <div className="flex items-center gap-0.5 mt-1">
          {Array.from({ length: Math.min(5, cardCount) }).map((_, i) => (
            <div
              key={i}
              className="w-4 h-6 bg-gradient-to-br from-red-600 to-red-700 rounded-sm border border-white shadow-sm"
              style={{
                transform: `rotate(${(i - 2) * 5}deg) translateX(${i * -2}px)`,
              }}
            />
          ))}
          {cardCount > 5 && (
            <div className="ml-1 text-xs text-muted-foreground">+{cardCount - 5}</div>
          )}
        </div>
      </div>
    </motion.div>
  );
}
