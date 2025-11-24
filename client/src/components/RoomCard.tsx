import { GameRoom } from "@shared/schema";
import { Card, CardHeader, CardContent, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Users, Play, Lock } from "lucide-react";
import { motion } from "framer-motion";

interface RoomCardProps {
  room: GameRoom;
  onJoin: (roomId: string) => void;
}

export function RoomCard({ room, onJoin }: RoomCardProps) {
  const isFull = room.players.length >= room.maxPlayers;
  const isPlaying = room.status === "playing";
  const canJoin = !isFull && room.status === "waiting";

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -4 }}
      transition={{ duration: 0.2 }}
      data-testid={`room-card-${room.id}`}
    >
      <Card className="hover-elevate">
        <CardHeader className="pb-3">
          <div className="flex items-start justify-between">
            <div>
              <h3 className="font-semibold text-lg">{room.name}</h3>
              <p className="text-sm text-muted-foreground">
                Host: {room.players.find((p) => p.id === room.hostId)?.name || "Unknown"}
              </p>
            </div>
            <Badge
              variant={
                room.status === "waiting"
                  ? "secondary"
                  : room.status === "playing"
                  ? "default"
                  : "outline"
              }
            >
              {room.status === "waiting" && "Waiting"}
              {room.status === "playing" && "In Progress"}
              {room.status === "finished" && "Finished"}
            </Badge>
          </div>
        </CardHeader>

        <CardContent className="pb-3">
          <div className="flex items-center gap-2 text-sm">
            <Users className="h-4 w-4 text-muted-foreground" />
            <span className="font-medium">
              {room.players.length} / {room.maxPlayers}
            </span>
            <span className="text-muted-foreground">players</span>
          </div>

          {room.players.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1">
              {room.players.map((player) => (
                <Badge key={player.id} variant="outline" className="text-xs">
                  {player.name}
                </Badge>
              ))}
            </div>
          )}
        </CardContent>

        <CardFooter className="pt-0">
          <Button
            onClick={() => onJoin(room.id)}
            disabled={!canJoin}
            className="w-full"
            variant={canJoin ? "default" : "secondary"}
            data-testid={`button-join-${room.id}`}
          >
            {isFull && <Lock className="mr-2 h-4 w-4" />}
            {isPlaying && <Play className="mr-2 h-4 w-4" />}
            {isFull ? "Room Full" : isPlaying ? "In Progress" : "Join Room"}
          </Button>
        </CardFooter>
      </Card>
    </motion.div>
  );
}
