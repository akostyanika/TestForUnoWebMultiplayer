import { useState } from "react";
import { useLocation } from "wouter";
import { GameRoom } from "@shared/schema";
import { RoomCard } from "@/components/RoomCard";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Plus, RefreshCw, Gamepad2 } from "lucide-react";
import { motion } from "framer-motion";
import { useToast } from "@/hooks/use-toast";

interface LobbyProps {
  rooms: GameRoom[];
  onCreateRoom: (roomName: string, playerName: string, maxPlayers: number) => void;
  onJoinRoom: (roomId: string, playerName: string) => void;
  onRefresh: () => void;
}

export default function Lobby({ rooms, onCreateRoom, onJoinRoom, onRefresh }: LobbyProps) {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [isJoinDialogOpen, setIsJoinDialogOpen] = useState(false);
  const [selectedRoomId, setSelectedRoomId] = useState<string | null>(null);
  const [playerName, setPlayerName] = useState("");
  const [roomName, setRoomName] = useState("");
  const [maxPlayers, setMaxPlayers] = useState(4);

  const handleCreateRoom = () => {
    if (!playerName.trim()) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Please enter your name",
      });
      return;
    }
    if (!roomName.trim()) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Please enter a room name",
      });
      return;
    }
    onCreateRoom(roomName, playerName, maxPlayers);
    setIsCreateDialogOpen(false);
    setRoomName("");
  };

  const handleJoinRoom = (roomId: string) => {
    setSelectedRoomId(roomId);
    setIsJoinDialogOpen(true);
  };

  const handleConfirmJoin = () => {
    if (!playerName.trim()) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Please enter your name",
      });
      return;
    }
    if (selectedRoomId) {
      onJoinRoom(selectedRoomId, playerName);
      setIsJoinDialogOpen(false);
    }
  };

  const waitingRooms = rooms.filter((r) => r.status === "waiting");
  const activeRooms = rooms.filter((r) => r.status === "playing");

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-muted/30 to-background">
      <div className="container mx-auto px-4 py-8 max-w-6xl">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-12"
        >
          <div className="flex items-center justify-center gap-3 mb-4">
            <Gamepad2 className="w-12 h-12 text-primary" />
            <h1 className="text-5xl font-bold bg-gradient-to-r from-primary via-accent to-primary bg-clip-text text-transparent">
              UNO
            </h1>
          </div>
          <p className="text-lg text-muted-foreground">
            Play the classic card game with friends in real-time
          </p>
        </motion.div>

        {/* Action Buttons */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="flex flex-wrap gap-4 justify-center mb-8"
        >
          <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
            <DialogTrigger asChild>
              <Button size="lg" className="font-semibold" data-testid="button-create-room">
                <Plus className="mr-2 h-5 w-5" />
                Create Room
              </Button>
            </DialogTrigger>
            <DialogContent data-testid="dialog-create-room">
              <DialogHeader>
                <DialogTitle>Create a New Game Room</DialogTitle>
                <DialogDescription>
                  Set up a room and invite your friends to play
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4 py-4">
                <div className="space-y-2">
                  <Label htmlFor="player-name">Your Name</Label>
                  <Input
                    id="player-name"
                    placeholder="Enter your name"
                    value={playerName}
                    onChange={(e) => setPlayerName(e.target.value)}
                    data-testid="input-player-name"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="room-name">Room Name</Label>
                  <Input
                    id="room-name"
                    placeholder="Enter room name"
                    value={roomName}
                    onChange={(e) => setRoomName(e.target.value)}
                    data-testid="input-room-name"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="max-players">Maximum Players (2-6)</Label>
                  <Input
                    id="max-players"
                    type="number"
                    min="2"
                    max="6"
                    value={maxPlayers}
                    onChange={(e) => setMaxPlayers(parseInt(e.target.value) || 4)}
                    data-testid="input-max-players"
                  />
                </div>
              </div>
              <DialogFooter>
                <Button onClick={handleCreateRoom} data-testid="button-confirm-create">
                  Create Room
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          <Button
            variant="outline"
            size="lg"
            onClick={onRefresh}
            className="font-semibold"
            data-testid="button-refresh-rooms"
          >
            <RefreshCw className="mr-2 h-5 w-5" />
            Refresh Rooms
          </Button>
        </motion.div>

        {/* Join Dialog */}
        <Dialog open={isJoinDialogOpen} onOpenChange={setIsJoinDialogOpen}>
          <DialogContent data-testid="dialog-join-room">
            <DialogHeader>
              <DialogTitle>Join Game Room</DialogTitle>
              <DialogDescription>Enter your name to join the game</DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="join-player-name">Your Name</Label>
                <Input
                  id="join-player-name"
                  placeholder="Enter your name"
                  value={playerName}
                  onChange={(e) => setPlayerName(e.target.value)}
                  data-testid="input-join-player-name"
                />
              </div>
            </div>
            <DialogFooter>
              <Button onClick={handleConfirmJoin} data-testid="button-confirm-join">
                Join Room
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Waiting Rooms */}
        {waitingRooms.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="mb-8"
          >
            <h2 className="text-2xl font-bold mb-4" data-testid="text-waiting-rooms-heading">
              Waiting Rooms
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4" data-testid="grid-waiting-rooms">
              {waitingRooms.map((room) => (
                <RoomCard key={room.id} room={room} onJoin={handleJoinRoom} />
              ))}
            </div>
          </motion.div>
        )}

        {/* Active Games */}
        {activeRooms.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
          >
            <h2 className="text-2xl font-bold mb-4" data-testid="text-active-games-heading">
              Active Games
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4" data-testid="grid-active-games">
              {activeRooms.map((room) => (
                <RoomCard key={room.id} room={room} onJoin={handleJoinRoom} />
              ))}
            </div>
          </motion.div>
        )}

        {/* Empty State */}
        {rooms.length === 0 && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.2 }}
            className="text-center py-16"
          >
            <div className="text-6xl mb-4">🎮</div>
            <h3 className="text-2xl font-semibold mb-2">No rooms available</h3>
            <p className="text-muted-foreground mb-6">
              Be the first to create a room and start playing!
            </p>
          </motion.div>
        )}
      </div>
    </div>
  );
}
