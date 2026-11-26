import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Brain, Zap, Eye, Puzzle, Swords, Trophy, Music, Grid3x3, Lightbulb, HelpCircle, Palette, Hash, Target, Keyboard, FunctionSquare, Flag, Hammer, Circle, Bomb, Piano, Worm } from "lucide-react";
import MemoryGame from "@/components/games/MemoryGame";
import SpeedMathGame from "@/components/games/SpeedMathGame";
import WordPuzzleGame from "@/components/games/WordPuzzleGame";
import ReactionGame from "@/components/games/ReactionGame";
import SimonGame from "@/components/games/SimonGame";
import Game2048 from "@/components/games/Game2048";
import PatternMatchGame from "@/components/games/PatternMatchGame";
import TriviaQuizGame from "@/components/games/TriviaQuizGame";
import ColorMatchGame from "@/components/games/ColorMatchGame";
import NumberSequenceGame from "@/components/games/NumberSequenceGame";
import AimTrainerGame from "@/components/games/AimTrainerGame";
import TypingSpeedGame from "@/components/games/TypingSpeedGame";
import EquationSolverGame from "@/components/games/EquationSolverGame";
import FlagQuizGame from "@/components/games/FlagQuizGame";
import WhackAMoleGame from "@/components/games/WhackAMoleGame";
import TicTacToeGame from "@/components/games/TicTacToeGame";
import SnakeGame from "@/components/games/SnakeGame";
import MinesweeperGame from "@/components/games/MinesweeperGame";
import PianoMemoryGame from "@/components/games/PianoMemoryGame";

const games = [
  { id: "memory", name: "Xotira", desc: "Kartalarni juftlang", icon: Brain, color: "bg-primary" },
  { id: "speed-math", name: "Tezkor hisob", desc: "5 daraja, 60s", icon: Zap, color: "bg-accent" },
  { id: "word-puzzle", name: "So'z jumboq", desc: "So'zlarni tuzing", icon: Puzzle, color: "bg-secondary" },
  { id: "reaction", name: "Reaksiya", desc: "Chaqqonligingiz", icon: Eye, color: "bg-info" },
  { id: "simon", name: "Simon Says", desc: "Naqshlarni eslang", icon: Music, color: "bg-secondary" },
  { id: "2048", name: "2048", desc: "Strategiya o'yini", icon: Grid3x3, color: "bg-accent" },
  { id: "pattern", name: "Pattern Match", desc: "Tasavvur o'yini", icon: Lightbulb, color: "bg-info" },
  { id: "trivia", name: "Trivia Quiz", desc: "Bilim sinovi", icon: HelpCircle, color: "bg-primary" },
  { id: "color-match", name: "Rang mosligi", desc: "Stroop testi", icon: Palette, color: "bg-secondary" },
  { id: "number-seq", name: "Ketma-ketlik", desc: "Yetishmagan son", icon: Hash, color: "bg-info" },
  { id: "aim", name: "Nishongoh", desc: "5 daraja, aniqlik", icon: Target, color: "bg-accent" },
  { id: "typing", name: "Yozish tezligi", desc: "15 daraja + kod", icon: Keyboard, color: "bg-info" },
  { id: "equation", name: "Tenglama", desc: "5 daraja, x ni top", icon: FunctionSquare, color: "bg-secondary" },
  { id: "flag-quiz", name: "Bayroqlar", desc: "3 daraja, geografiya", icon: Flag, color: "bg-accent" },
  { id: "whack", name: "Mol urish", desc: "5 daraja, refleks", icon: Hammer, color: "bg-primary" },
  { id: "tictactoe", name: "Krestik-Nolik", desc: "3 AI darajasi", icon: Circle, color: "bg-secondary" },
  { id: "snake", name: "Ilon", desc: "4 daraja tezlik", icon: Worm, color: "bg-info" },
  { id: "minesweeper", name: "Minalar", desc: "3 daraja, mantiq", icon: Bomb, color: "bg-destructive" },
  { id: "piano", name: "Pianino xotira", desc: "Cheksiz ohanglar", icon: Piano, color: "bg-accent" },
];

const Games = () => {
  const navigate = useNavigate();
  const [activeGame, setActiveGame] = useState<string | null>(null);

  const renderGame = () => {
    switch (activeGame) {
      case "memory": return <MemoryGame onBack={() => setActiveGame(null)} />;
      case "speed-math": return <SpeedMathGame onBack={() => setActiveGame(null)} />;
      case "word-puzzle": return <WordPuzzleGame onBack={() => setActiveGame(null)} />;
      case "reaction": return <ReactionGame onBack={() => setActiveGame(null)} />;
      case "simon": return <SimonGame onBack={() => setActiveGame(null)} />;
      case "2048": return <Game2048 onBack={() => setActiveGame(null)} />;
      case "pattern": return <PatternMatchGame onBack={() => setActiveGame(null)} />;
      case "trivia": return <TriviaQuizGame onBack={() => setActiveGame(null)} />;
      case "color-match": return <ColorMatchGame onBack={() => setActiveGame(null)} />;
      case "number-seq": return <NumberSequenceGame onBack={() => setActiveGame(null)} />;
      case "aim": return <AimTrainerGame onBack={() => setActiveGame(null)} />;
      case "typing": return <TypingSpeedGame onBack={() => setActiveGame(null)} />;
      case "equation": return <EquationSolverGame onBack={() => setActiveGame(null)} />;
      case "flag-quiz": return <FlagQuizGame onBack={() => setActiveGame(null)} />;
      case "whack": return <WhackAMoleGame onBack={() => setActiveGame(null)} />;
      case "tictactoe": return <TicTacToeGame onBack={() => setActiveGame(null)} />;
      case "snake": return <SnakeGame onBack={() => setActiveGame(null)} />;
      case "minesweeper": return <MinesweeperGame onBack={() => setActiveGame(null)} />;
      case "piano": return <PianoMemoryGame onBack={() => setActiveGame(null)} />;
      default: return null;
    }
  };

  if (activeGame) return renderGame();

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-2xl mx-auto">
        <header className="sticky top-0 z-40 bg-card border-b-2 border-border px-4 py-3 flex items-center gap-3">
          <button onClick={() => navigate("/")} className="p-2 rounded-xl hover:bg-muted/60">
            <ArrowLeft className="w-5 h-5 text-foreground" />
          </button>
          <h1 className="font-display font-black text-lg text-foreground">🎮 O'yinlar</h1>
        </header>

        <main className="px-4 py-6 space-y-4">
          <button onClick={() => navigate("/battles")} className="w-full bg-gradient-to-r from-secondary to-primary text-primary-foreground rounded-3xl p-5 shadow-elevated flex items-center gap-3">
            <Swords className="w-8 h-8" />
            <div className="text-left flex-1">
              <p className="font-display font-black text-base">Do'stlar bilan battle</p>
              <p className="text-xs opacity-90 font-semibold">Real-time raqobat</p>
            </div>
            <span className="font-display font-black text-xl">⚔️</span>
          </button>

          <button onClick={() => navigate("/leaderboard")}
            className="w-full bg-card rounded-2xl border-2 border-border p-4 shadow-card flex items-center gap-3">
            <Trophy className="w-6 h-6 text-accent" />
            <div className="text-left flex-1">
              <div className="font-display font-black text-sm">Reyting jadvali</div>
              <div className="text-xs text-muted-foreground font-semibold">Eng kuchlilarni ko'ring</div>
            </div>
          </button>

          <h3 className="font-display font-black text-sm text-muted-foreground uppercase tracking-wide">Mini-o'yinlar</h3>
          <div className="grid grid-cols-2 gap-3">
            {games.map((game) => (
              <button key={game.id} onClick={() => setActiveGame(game.id)}
                className="bg-card rounded-2xl border-2 border-border p-4 shadow-card text-left hover:shadow-elevated transition-all active:scale-95">
                <div className={`w-12 h-12 ${game.color} rounded-2xl flex items-center justify-center mb-3 shadow-[0_3px_0_0_rgba(0,0,0,0.15)]`}>
                  <game.icon className="w-6 h-6 text-primary-foreground" />
                </div>
                <h4 className="font-display font-black text-sm text-foreground">{game.name}</h4>
                <p className="text-[11px] text-muted-foreground font-semibold mt-0.5">{game.desc}</p>
              </button>
            ))}
          </div>
        </main>
      </div>
    </div>
  );
};

export default Games;
