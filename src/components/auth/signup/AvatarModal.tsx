import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { AVATARS, Avatar } from "@/lib/avatars";
import { Check, Shuffle } from "lucide-react";
import { useLanguage } from "@/contexts/LanguageContext";

interface AvatarModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  currentAvatar: string;
  onSelectAvatar: (url: string) => void;
}

type Filter = "all" | "boy" | "girl";

export const AvatarModal = ({
  open,
  onOpenChange,
  currentAvatar,
  onSelectAvatar,
}: AvatarModalProps) => {
  const { t } = useLanguage();
  const [filter, setFilter] = useState<Filter>("all");

  // Bepul avatarlar ro'yxati va sonlari
  const freeAvatars = AVATARS.filter((a) => !a.premium);
  const boysCount = freeAvatars.filter((a) => a.gender === "boy").length;
  const girlsCount = freeAvatars.filter((a) => a.gender === "girl").length;

  const filteredList: Avatar[] =
    filter === "all"
      ? freeAvatars
      : freeAvatars.filter((a) => a.gender === filter);

  const handlePick = (avatarUrl: string) => {
    onSelectAvatar(avatarUrl);
    onOpenChange(false);
  };

  const handleRandom = () => {
    const randomItem = freeAvatars[Math.floor(Math.random() * freeAvatars.length)];
    if (randomItem) {
      onSelectAvatar(randomItem.url);
      onOpenChange(false);
    }
  };

  const filterTabs: { id: Filter; label: string; count: number }[] = [
    { id: "all", label: "Barchasi", count: freeAvatars.length },
    { id: "boy", label: "O'g'il bolalar", count: boysCount },
    { id: "girl", label: "Qizlar", count: girlsCount },
  ];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md w-[94vw] sm:w-full max-h-[85vh] h-auto flex flex-col rounded-3xl p-5 sm:p-6 bg-white dark:bg-[#0F2D1E] border border-[#E5EDE7] dark:border-[#1E4530] shadow-2xl overflow-hidden gap-0">
        {/* Sarlavha qismi - qotirilgan (shrink-0) */}
        <DialogHeader className="pb-3 shrink-0 text-left space-y-1">
          <DialogTitle className="font-display font-black text-lg sm:text-xl text-[#004d24] dark:text-[#F0FDF4] tracking-tight">
            {t("auth.choose_avatar")}
          </DialogTitle>
          <DialogDescription className="text-xs text-[#5E7A66] dark:text-[#86efac]/80 font-medium">
            O'zingizga ma'qul kelgan avatarni tanlang
          </DialogDescription>
        </DialogHeader>

        {/* Filter tablar va Tasodifiy tanlash tugmasi - qotirilgan (shrink-0) */}
        <div className="flex items-center justify-between gap-2 pt-1 pb-3 shrink-0">
          <div className="flex gap-1 p-1 rounded-xl bg-[#F2F7F3] dark:bg-[#0C2418] border border-[#E5EDE7] dark:border-[#1E4530]">
            {filterTabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`px-2.5 sm:px-3 py-1.5 rounded-lg text-[11px] sm:text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                  filter === tab.id
                    ? "bg-white dark:bg-[#143B25] text-[#006830] dark:text-[#3CB84C] shadow-xs"
                    : "text-[#5E7A66] dark:text-[#86efac]/70 hover:text-[#004d24] dark:hover:text-white"
                }`}
              >
                {tab.label} <span className="opacity-70 text-[10px]">({tab.count})</span>
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleRandom}
            className="h-9 px-3 rounded-xl border border-[#E5EDE7] dark:border-[#1E4530] bg-[#F2F7F3] dark:bg-[#0C2418] text-[#006830] dark:text-[#3CB84C] font-bold text-xs hover:border-[#3CB84C]/50 transition-colors flex items-center gap-1.5 cursor-pointer shrink-0 shadow-xs"
          >
            <Shuffle className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Tasodifiy</span>
          </button>
        </div>

        {/* Avatarlar panjarasi - erkin va qulay scroll bo'luvchi qism */}
        <div className="flex-1 min-h-[260px] max-h-[48vh] sm:max-h-[52vh] overflow-y-auto overscroll-contain avatar-modal-scroll pr-2 py-1">
          <div className="grid grid-cols-4 sm:grid-cols-5 gap-2.5 sm:gap-3">
            {filteredList.map((avatar) => {
              const isSelected = currentAvatar === avatar.url;

              return (
                <button
                  key={avatar.id}
                  type="button"
                  onClick={() => handlePick(avatar.url)}
                  className={`relative aspect-square rounded-2xl border-2 overflow-hidden transition-all cursor-pointer bg-[#F2F7F3] dark:bg-[#0C2418] p-1 ${
                    isSelected
                      ? "border-[#3CB84C] ring-2 ring-[#3CB84C]/30 shadow-md scale-102 bg-white dark:bg-[#143B25]"
                      : "border-[#E5EDE7] dark:border-[#1E4530] hover:border-[#3CB84C]/60 hover:scale-102 hover:bg-white dark:hover:bg-[#143B25]"
                  }`}
                >
                  <img
                    src={avatar.url}
                    alt={avatar.id}
                    loading="lazy"
                    className="w-full h-full object-cover rounded-xl"
                  />
                  {isSelected && (
                    <div className="absolute top-1.5 right-1.5 w-5 h-5 rounded-full bg-[#006830] text-white flex items-center justify-center shadow-xs">
                      <Check className="w-3 h-3 stroke-[3.5]" />
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Pastki qism - qotirilgan tugma (shrink-0) */}
        <div className="pt-3.5 mt-2 border-t border-[#E5EDE7] dark:border-[#1E4530] shrink-0 flex items-center justify-between gap-3">
          <span className="text-xs text-[#5E7A66] dark:text-[#86efac]/80 font-medium">
            Jami: {filteredList.length} ta avatar
          </span>

          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className="h-10 px-5 rounded-xl font-bold text-xs uppercase text-[#004d24] dark:text-[#F0FDF4] bg-[#F2F7F3] dark:bg-[#0C2418] hover:bg-[#E5EDE7] dark:hover:bg-[#153D27] border border-[#E5EDE7] dark:border-[#1E4530] transition-all cursor-pointer"
          >
            Yopish
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default AvatarModal;
