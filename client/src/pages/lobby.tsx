import { useState } from "react";
import { useLocation } from "wouter";
import { GameRoom, GameSettings, defaultGameSettings } from "@shared/schema";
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
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, RefreshCw, Gamepad2, Settings, Trophy } from "lucide-react";
import { motion } from "framer-motion";
import { useToast } from "@/hooks/use-toast";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";

interface LobbyProps {
  rooms: GameRoom[];
  onCreateRoom: (roomName: string, playerName: string, settings: GameSettings) => void;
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
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [settings, setSettings] = useState<GameSettings>({ ...defaultGameSettings });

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
    onCreateRoom(roomName, playerName, settings);
    setIsCreateDialogOpen(false);
    setRoomName("");
    setSettings({ ...defaultGameSettings });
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
                  <Label htmlFor="max-players">Maximum Players</Label>
                  <Select
                    value={settings.maxPlayers.toString()}
                    onValueChange={(v) => setSettings({ ...settings, maxPlayers: parseInt(v) })}
                  >
                    <SelectTrigger id="max-players" data-testid="select-max-players">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="2">2 Players</SelectItem>
                      <SelectItem value="3">3 Players</SelectItem>
                      <SelectItem value="4">4 Players</SelectItem>
                      <SelectItem value="5">5 Players</SelectItem>
                      <SelectItem value="6">6 Players</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <Collapsible open={showAdvanced} onOpenChange={setShowAdvanced}>
                  <CollapsibleTrigger asChild>
                    <Button variant="ghost" size="sm" className="w-full justify-start" data-testid="button-advanced-settings">
                      <Settings className="mr-2 h-4 w-4" />
                      {showAdvanced ? "Hide" : "Show"} Advanced Settings
                    </Button>
                  </CollapsibleTrigger>
                  <CollapsibleContent className="space-y-4 pt-4">
                    <div className="space-y-2">
                      <Label htmlFor="turn-timer">Turn Time Limit</Label>
                      <Select
                        value={settings.turnTimeLimit?.toString() || "none"}
                        onValueChange={(v) => setSettings({ ...settings, turnTimeLimit: v === "none" ? null : parseInt(v) })}
                      >
                        <SelectTrigger id="turn-timer" data-testid="select-turn-timer">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="none">No Limit</SelectItem>
                          <SelectItem value="15">15 seconds</SelectItem>
                          <SelectItem value="30">30 seconds</SelectItem>
                          <SelectItem value="60">60 seconds</SelectItem>
                          <SelectItem value="120">2 minutes</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="flex items-center justify-between">
                      <div className="space-y-0.5">
                        <Label htmlFor="stack-draw">Stack Draw Cards</Label>
                        <p className="text-xs text-muted-foreground">Allow +2/+4 stacking</p>
                      </div>
                      <Switch
                        id="stack-draw"
                        checked={settings.stackDrawCards}
                        onCheckedChange={(v) => setSettings({ ...settings, stackDrawCards: v })}
                        data-testid="switch-stack-draw"
                      />
                    </div>

                    <div className="flex items-center justify-between">
                      <div className="space-y-0.5">
                        <Label htmlFor="force-play">Force Play Drawn Card</Label>
                        <p className="text-xs text-muted-foreground">Must play card if drawn card is playable</p>
                      </div>
                      <Switch
                        id="force-play"
                        checked={settings.forcePlayDrawnCard}
                        onCheckedChange={(v) => setSettings({ ...settings, forcePlayDrawnCard: v })}
                        data-testid="switch-force-play"
                      />
                    </div>

                    <div className="flex items-center justify-between">
                      <div className="space-y-0.5">
                        <Label htmlFor="jump-in">Jump In</Label>
                        <p className="text-xs text-muted-foreground">Play identical card out of turn</p>
                      </div>
                      <Switch
                        id="jump-in"
                        checked={settings.jumpIn}
                        onCheckedChange={(v) => setSettings({ ...settings, jumpIn: v })}
                        data-testid="switch-jump-in"
                      />
                    </div>
                  </CollapsibleContent>
                </Collapsible>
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

          <Button
            variant="outline"
            size="lg"
            onClick={() => setLocation("/leaderboard")}
            className="font-semibold"
            data-testid="button-leaderboard"
          >
            <Trophy className="mr-2 h-5 w-5" />
            Leaderboard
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
