import { useState } from "react";
import { AVATARS, Avatar } from "@/lib/avatars";
import { Shuffle, Check, Lock, Crown } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useToast } from "@/hooks/use-toast";

interface AvatarPickerProps {
  value: string | null;
  onChange: (url: string) => void;
  compact?: boolean;
  isPro?: boolean;
}

type Filter = "all" | "boy" | "girl" | "premium";

const AvatarPicker = ({ value, onChange, compact, isPro = false }: AvatarPickerProps) => {
  const [filter, setFilter] = useState<Filter>("all");
  const navigate = useNavigate();
  const { toast } = useToast();

  const list: Avatar[] =
    filter === "all" ? AVATARS :
    filter === "premium" ? AVATARS.filter((a) => a.premium) :
    AVATARS.filter((a) => a.gender === filter);

  const pickRandom = () => {
    const pool = isPro ? AVATARS : AVATARS.filter((a) => !a.premium);
    const r = pool[Math.floor(Math.random() * pool.length)];
    onChange(r.url);
  };

  const handlePick = (a: Avatar) => {
    if (a.premium && !isPro) {
      toast({
        title: "Premium avatar 👑",
        description: "Bu avatar faqat Pro obunachilar uchun. Pro obunani oling.",
      });
      navigate("/pro");
      return;
    }
    onChange(a.url);
  };

  const filters: { id: Filter; label: string }[] = [
    { id: "all", label: "Barchasi" },
    { id: "boy", label: "👦 O'g'il" },
    { id: "girl", label: "👧 Qiz" },
    { id: "premium", label: "👑 Premium" },
  ];

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <div className="flex gap-1 flex-1 flex-wrap">
          {filters.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id)}
              className={`flex-1 min-w-[64px] h-8 rounded-lg text-[10px] font-black uppercase transition-all ${
                filter === f.id ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={pickRandom}
          title="Tasodifiy"
          className="h-8 px-3 rounded-lg bg-accent/20 text-accent flex items-center gap-1 text-[10px] font-black uppercase"
        >
          <Shuffle className="w-3.5 h-3.5" />
          Random
        </button>
      </div>

      <div className={`grid ${compact ? "grid-cols-5" : "grid-cols-5 sm:grid-cols-6"} gap-2 max-h-64 overflow-y-auto`}>
        {list.map((a) => {
          const selected = value === a.url;
          const locked = a.premium && !isPro;
          return (
            <button
              key={a.id}
              type="button"
              onClick={() => handlePick(a)}
              className={`relative aspect-square rounded-xl border-2 overflow-hidden transition-all ${
                selected ? "border-primary shadow-[0_2px_0_0_hsl(145_63%_38%)] scale-105" : "border-border hover:border-primary/40"
              } ${locked ? "opacity-70" : ""}`}
            >
              <img src={a.url} alt={a.id} loading="lazy" className="w-full h-full object-cover bg-muted" />
              {a.premium && (
                <div className="absolute top-0.5 right-0.5 w-5 h-5 rounded-full bg-accent flex items-center justify-center">
                  <Crown className="w-3 h-3 text-accent-foreground" />
                </div>
              )}
              {locked && (
                <div className="absolute inset-0 bg-background/60 flex items-center justify-center">
                  <Lock className="w-5 h-5 text-foreground" />
                </div>
              )}
              {selected && !locked && (
                <div className="absolute inset-0 bg-primary/20 flex items-center justify-center">
                  <div className="w-6 h-6 rounded-full bg-primary flex items-center justify-center">
                    <Check className="w-4 h-4 text-primary-foreground" />
                  </div>
                </div>
              )}
            </button>
          );
        })}
      </div>
      {!isPro && (
        <p className="text-[10px] font-bold text-muted-foreground text-center">
          👑 Premium avatarlar Pro obuna bilan ochiladi
        </p>
      )}
    </div>
  );
};

export default AvatarPicker;
