import { Card as UnoCardType } from "@shared/schema";
import { UnoCard } from "./UnoCard";
import { motion } from "framer-motion";

interface PlayerHandProps {
  cards: UnoCardType[];
  onCardClick?: (card: UnoCardType) => void;
  playableCards?: Set<string>;
  isCurrentPlayer?: boolean;
}

export function PlayerHand({
  cards,
  onCardClick,
  playableCards,
  isCurrentPlayer = false,
}: PlayerHandProps) {
  const maxCardsToShow = 13;
  const cardsToDisplay = cards.slice(0, maxCardsToShow);
  const hasMoreCards = cards.length > maxCardsToShow;

  const getCardOffset = (index: number, total: number) => {
    const maxSpread = 300;
    const cardWidth = 80;
    const overlap = Math.max(12, Math.min(40, maxSpread / Math.max(total - 1, 1)));
    return index * overlap;
  };

  return (
    <div className="relative flex justify-center items-end min-h-[140px]">
      <div className="relative" style={{ width: `${Math.min(600, cards.length * 40)}px` }}>
        {cardsToDisplay.map((card, index) => {
          const isPlayable = playableCards?.has(card.id);
          const offset = getCardOffset(index, cardsToDisplay.length);
          const rotation = (index - cardsToDisplay.length / 2) * 2;

          return (
            <motion.div
              key={card.id}
              className="absolute bottom-0"
              style={{
                left: `${offset}px`,
                zIndex: index,
              }}
              initial={{ y: 20, opacity: 0 }}
              animate={{
                y: 0,
                opacity: 1,
                rotate: isCurrentPlayer ? rotation : 0,
              }}
              transition={{
                type: "spring",
                stiffness: 260,
                damping: 20,
                delay: index * 0.02,
              }}
            >
              <UnoCard
                card={card}
                onClick={
                  isCurrentPlayer && isPlayable && onCardClick
                    ? () => onCardClick(card)
                    : undefined
                }
                disabled={isCurrentPlayer && !isPlayable}
                size="md"
              />
            </motion.div>
          );
        })}
        {hasMoreCards && (
          <div className="absolute bottom-0 right-0 bg-card border border-border rounded-lg px-2 py-1 text-xs text-muted-foreground">
            +{cards.length - maxCardsToShow} more
          </div>
        )}
      </div>
    </div>
  );
}
