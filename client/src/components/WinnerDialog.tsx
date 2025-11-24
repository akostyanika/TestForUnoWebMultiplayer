import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Trophy, Home } from "lucide-react";
import { motion } from "framer-motion";

interface WinnerDialogProps {
  open: boolean;
  winnerName: string;
  isWinner: boolean;
  onBackToLobby: () => void;
}

export function WinnerDialog({
  open,
  winnerName,
  isWinner,
  onBackToLobby,
}: WinnerDialogProps) {
  return (
    <Dialog open={open}>
      <DialogContent className="sm:max-w-md" data-testid="dialog-winner">
        <DialogHeader>
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: "spring", stiffness: 200 }}
            className="flex justify-center mb-4"
          >
            <Trophy
              className={`w-24 h-24 ${
                isWinner ? "text-yellow-500" : "text-muted-foreground"
              }`}
            />
          </motion.div>
          <DialogTitle className="text-center text-3xl">
            {isWinner ? "🎉 You Won!" : "Game Over"}
          </DialogTitle>
          <DialogDescription className="text-center text-lg">
            {isWinner
              ? "Congratulations! You cleared all your cards!"
              : `${winnerName} won the game!`}
          </DialogDescription>
        </DialogHeader>

        <DialogFooter className="sm:justify-center">
          <Button
            onClick={onBackToLobby}
            size="lg"
            className="w-full"
            data-testid="button-back-to-lobby"
          >
            <Home className="mr-2 h-5 w-5" />
            Back to Lobby
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
