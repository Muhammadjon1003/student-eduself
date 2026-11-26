import { Trophy, ChevronRight, TrendingUp } from "lucide-react";

const topUsers = [
  { rank: 1, name: "Sardor", xp: 1240, avatar: "🧑‍💻" },
  { rank: 2, name: "Malika", xp: 1180, avatar: "👩‍🎓" },
  { rank: 3, name: "Siz", xp: 980, avatar: "🎯", isYou: true },
];

const LeagueCard = () => {
  return (
    <div className="bg-card rounded-2xl p-4 border-2 border-border">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-accent/15 flex items-center justify-center">
            <Trophy className="w-5 h-5 text-accent" />
          </div>
          <div>
            <h3 className="font-display font-extrabold text-foreground text-sm">Oltin Liga</h3>
            <p className="text-[10px] text-muted-foreground font-semibold">3 kun qoldi</p>
          </div>
        </div>
        <button className="flex items-center gap-1 text-xs font-bold text-primary hover:underline">
          Ko'rish <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      <div className="space-y-2">
        {topUsers.map((user) => (
          <div
            key={user.rank}
            className={`flex items-center gap-3 p-2 rounded-xl transition-all ${
              user.isYou ? "bg-primary/10 border-2 border-primary/30" : "hover:bg-muted/50"
            }`}
          >
            <span className={`w-6 text-center font-display font-black text-sm ${
              user.rank === 1 ? "text-accent" : user.rank === 2 ? "text-muted-foreground" : "text-primary"
            }`}>
              {user.rank}
            </span>
            <span className="text-xl">{user.avatar}</span>
            <span className={`flex-1 font-bold text-sm ${user.isYou ? "text-primary" : "text-foreground"}`}>
              {user.name} {user.isYou && <span className="text-[10px] text-primary bg-primary/10 rounded-full px-2 py-0.5 ml-1">SIZ</span>}
            </span>
            <div className="flex items-center gap-1">
              <TrendingUp className="w-3 h-3 text-primary" />
              <span className="text-xs font-extrabold text-foreground">{user.xp} XP</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default LeagueCard;
