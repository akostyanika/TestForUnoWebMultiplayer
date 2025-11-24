import { CardColor } from "@shared/schema";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

interface ColorPickerDialogProps {
  open: boolean;
  onChooseColor: (color: CardColor) => void;
}

const colors: { value: CardColor; label: string; gradient: string }[] = [
  { value: "red", label: "Red", gradient: "from-red-500 to-red-600" },
  { value: "blue", label: "Blue", gradient: "from-blue-500 to-blue-600" },
  { value: "green", label: "Green", gradient: "from-green-600 to-green-700" },
  { value: "yellow", label: "Yellow", gradient: "from-yellow-400 to-yellow-500" },
];

export function ColorPickerDialog({ open, onChooseColor }: ColorPickerDialogProps) {
  return (
    <Dialog open={open}>
      <DialogContent className="sm:max-w-md" data-testid="dialog-color-picker">
        <DialogHeader>
          <DialogTitle className="text-center text-2xl">Choose a Color</DialogTitle>
          <DialogDescription className="text-center">
            Select which color to continue with
          </DialogDescription>
        </DialogHeader>
        <div className="grid grid-cols-2 gap-4 p-4">
          {colors.map((color, index) => (
            <motion.button
              key={color.value}
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: index * 0.1 }}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => onChooseColor(color.value)}
              className={cn(
                "aspect-square rounded-lg bg-gradient-to-br",
                color.gradient,
                "border-4 border-white dark:border-gray-200 shadow-lg",
                "flex items-center justify-center text-white font-bold text-xl",
                "hover:shadow-xl transition-shadow duration-200"
              )}
              data-testid={`button-choose-${color.value}`}
            >
              {color.label}
            </motion.button>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}
