import { Card as UnoCardType, CardColor } from "@shared/schema";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { 
  ArrowRightLeft, 
  Ban, 
  Plus, 
  RotateCcw,
  Palette
} from "lucide-react";

interface UnoCardProps {
  card: UnoCardType;
  onClick?: () => void;
  disabled?: boolean;
  className?: string;
  size?: "sm" | "md" | "lg";
  showBack?: boolean;
  index?: number;
}

const getCardColor = (color: CardColor | null): string => {
  if (!color) return "bg-gradient-to-br from-gray-800 to-gray-900";
  const colors = {
    red: "bg-gradient-to-br from-red-500 to-red-600",
    blue: "bg-gradient-to-br from-blue-500 to-blue-600",
    green: "bg-gradient-to-br from-green-600 to-green-700",
    yellow: "bg-gradient-to-br from-yellow-400 to-yellow-500",
  };
  return colors[color];
};

const getCardIcon = (value: string) => {
  switch (value) {
    case "skip":
      return <Ban className="w-8 h-8" />;
    case "reverse":
      return <RotateCcw className="w-8 h-8" />;
    case "draw2":
      return <Plus className="w-8 h-8" />;
    case "wild":
      return <ArrowRightLeft className="w-8 h-8" />;
    case "wild_draw4":
      return (
        <div className="flex items-center gap-1">
          <Palette className="w-6 h-6" />
          <Plus className="w-6 h-6" />
        </div>
      );
    default:
      return <span className="text-5xl font-bold">{value}</span>;
  }
};

const getCardLabel = (value: string) => {
  switch (value) {
    case "skip":
      return "SKIP";
    case "reverse":
      return "REVERSE";
    case "draw2":
      return "+2";
    case "wild":
      return "WILD";
    case "wild_draw4":
      return "WILD +4";
    default:
      return null;
  }
};

const sizeClasses = {
  sm: "w-16 h-24",
  md: "w-20 h-32",
  lg: "w-24 h-36",
};

export function UnoCard({
  card,
  onClick,
  disabled = false,
  className,
  size = "md",
  showBack = false,
  index = 0,
}: UnoCardProps) {
  const isWild = card.value === "wild" || card.value === "wild_draw4";
  const cardColor = isWild && !card.color ? null : card.color;

  return (
    <motion.button
      type="button"
      initial={false}
      whileHover={!disabled && onClick ? { scale: 1.05, y: -8 } : {}}
      whileTap={!disabled && onClick ? { scale: 0.95 } : {}}
      animate={{ rotate: 0 }}
      transition={{ type: "spring", stiffness: 300, damping: 20 }}
      className={cn(
        sizeClasses[size],
        "relative rounded-lg select-none border-0 p-0 bg-transparent",
        disabled && "opacity-50 cursor-not-allowed pointer-events-none",
        !disabled && onClick && "hover:shadow-card-hover cursor-pointer pointer-events-auto",
        !onClick && "cursor-default pointer-events-none",
        className
      )}
      onClick={!disabled && onClick ? onClick : undefined}
      disabled={disabled || !onClick}
      data-testid={`card-${card.id}`}
      aria-label={`${card.color || 'wild'} ${card.value}`}
    >
      <div
        className={cn(
          "w-full h-full rounded-lg shadow-card transition-all duration-200",
          showBack 
            ? "bg-gradient-to-br from-red-600 to-red-700 border-4 border-white"
            : cn(
                getCardColor(cardColor),
                "border-4 border-white dark:border-gray-200"
              )
        )}
      >
        {showBack ? (
          <div className="w-full h-full flex items-center justify-center">
            <div className="text-white text-xl font-bold transform -rotate-12">
              UNO
            </div>
          </div>
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center p-2 text-white">
            <div className="flex-1 flex items-center justify-center">
              {getCardIcon(card.value)}
            </div>
            {getCardLabel(card.value) && (
              <div className="text-xs font-bold mt-1">
                {getCardLabel(card.value)}
              </div>
            )}
            
            {/* Corner values */}
            <div className="absolute top-1 left-1 text-sm font-bold">
              {card.value === "skip" ? "⊘" : 
               card.value === "reverse" ? "⟲" :
               card.value === "draw2" ? "+2" :
               card.value === "wild" ? "W" :
               card.value === "wild_draw4" ? "W+4" :
               card.value}
            </div>
            <div className="absolute bottom-1 right-1 text-sm font-bold transform rotate-180">
              {card.value === "skip" ? "⊘" : 
               card.value === "reverse" ? "⟲" :
               card.value === "draw2" ? "+2" :
               card.value === "wild" ? "W" :
               card.value === "wild_draw4" ? "W+4" :
               card.value}
            </div>
          </div>
        )}
      </div>
    </motion.button>
  );
}
