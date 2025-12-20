import { useQuery } from "@tanstack/react-query";
import { PlayerStats } from "@shared/schema";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ArrowLeft, Trophy, Medal, Award, Target, Hand } from "lucide-react";
import { motion } from "framer-motion";
import { useLocation } from "wouter";

export default function Leaderboard() {
  const [, setLocation] = useLocation();
  
  const { data: leaderboard, isLoading } = useQuery<PlayerStats[]>({
    queryKey: ["/api/leaderboard"],
  });

  const getRankIcon = (index: number) => {
    switch (index) {
      case 0:
        return <Trophy className="h-6 w-6 text-yellow-500" data-testid={`icon-rank-${index + 1}`} />;
      case 1:
        return <Medal className="h-6 w-6 text-gray-400" data-testid={`icon-rank-${index + 1}`} />;
      case 2:
        return <Award className="h-6 w-6 text-amber-600" data-testid={`icon-rank-${index + 1}`} />;
      default:
        return <span className="w-6 text-center font-bold text-muted-foreground" data-testid={`text-rank-${index + 1}`}>{index + 1}</span>;
    }
  };

  const getWinRate = (stats: PlayerStats) => {
    if (stats.gamesPlayed === 0) return 0;
    return Math.round((stats.gamesWon / stats.gamesPlayed) * 100);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-background to-muted/30 py-8 px-4">
      <div className="max-w-4xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center gap-4 mb-8"
        >
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setLocation("/")}
            data-testid="button-back"
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-3xl font-bold">Leaderboard</h1>
            <p className="text-muted-foreground">Top UNO players ranked by wins</p>
          </div>
        </motion.div>

        {isLoading ? (
          <div className="space-y-4">
            {[...Array(5)].map((_, i) => (
              <Card key={i} className="animate-pulse">
                <CardContent className="h-20" />
              </Card>
            ))}
          </div>
        ) : leaderboard && leaderboard.length > 0 ? (
          <div className="space-y-4">
            {leaderboard.map((player, index) => (
              <motion.div
                key={player.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.05 }}
              >
                <Card
                  className={
                    index === 0
                      ? "border-yellow-500/50 bg-yellow-500/5"
                      : index === 1
                      ? "border-gray-400/50 bg-gray-400/5"
                      : index === 2
                      ? "border-amber-600/50 bg-amber-600/5"
                      : ""
                  }
                  data-testid={`card-player-${player.id}`}
                >
                  <CardContent className="flex items-center gap-4 py-4">
                    <div className="flex items-center justify-center w-10">
                      {getRankIcon(index)}
                    </div>

                    <div className="flex-1">
                      <h3 className="font-semibold text-lg" data-testid={`text-player-name-${player.id}`}>
                        {player.playerName}
                      </h3>
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <span data-testid={`text-games-played-${player.id}`}>{player.gamesPlayed} games</span>
                        <span>|</span>
                        <span data-testid={`text-win-rate-${player.id}`}>{getWinRate(player)}% win rate</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-6">
                      <div className="flex flex-col items-center">
                        <div className="flex items-center gap-1 text-primary">
                          <Trophy className="h-4 w-4" />
                          <span className="font-bold text-xl" data-testid={`text-wins-${player.id}`}>
                            {player.gamesWon}
                          </span>
                        </div>
                        <span className="text-xs text-muted-foreground">Wins</span>
                      </div>

                      <div className="flex flex-col items-center">
                        <div className="flex items-center gap-1">
                          <Target className="h-4 w-4 text-muted-foreground" />
                          <span className="font-bold text-xl" data-testid={`text-cards-${player.id}`}>
                            {player.totalCardsPlayed}
                          </span>
                        </div>
                        <span className="text-xs text-muted-foreground">Cards</span>
                      </div>

                      <div className="flex flex-col items-center">
                        <div className="flex items-center gap-1">
                          <Hand className="h-4 w-4 text-muted-foreground" />
                          <span className="font-bold text-xl" data-testid={`text-uno-calls-${player.id}`}>
                            {player.unoCallsMade}
                          </span>
                        </div>
                        <span className="text-xs text-muted-foreground">UNO!</span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        ) : (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="text-center py-16"
          >
            <Trophy className="h-16 w-16 mx-auto mb-4 text-muted-foreground" />
            <h3 className="text-2xl font-semibold mb-2">No players yet</h3>
            <p className="text-muted-foreground mb-6">
              Be the first to play and claim the top spot!
            </p>
            <Button onClick={() => setLocation("/")} data-testid="button-play-now">
              Play Now
            </Button>
          </motion.div>
        )}
      </div>
    </div>
  );
}
