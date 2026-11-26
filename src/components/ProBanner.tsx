import { Crown, Sparkles, ChevronRight } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";

const BASE_PRICE = 49000;

const ProBanner = () => {
  const navigate = useNavigate();
  const { profile } = useAuth();

  return (
    <button
      onClick={() => navigate("/pro")}
      className="w-full bg-gradient-to-r from-[#004d24] via-[#006830] to-[#0A1F14] border border-amber-400/30 rounded-2xl p-4.5 relative overflow-hidden shadow-[0_4px_20px_rgba(245,158,11,0.15)] hover:scale-[1.01] active:scale-[0.99] transition-all group text-left"
    >
      <div className="absolute inset-0 overflow-hidden rounded-2xl pointer-events-none">
        <div className="absolute top-0 -left-full w-1/2 h-full bg-gradient-to-r from-transparent via-white/15 to-transparent skew-x-12 group-hover:animate-[shine_0.8s_ease-in-out]" />
      </div>
      <div className="flex items-center justify-between relative z-10">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-amber-400 via-amber-500 to-amber-600 flex items-center justify-center shadow-[0_2px_12px_rgba(245,158,11,0.35)] shrink-0">
            <Crown className="w-6 h-6 text-amber-950 fill-amber-950" />
          </div>
          <div>
            <h3 className="font-display font-black text-white flex items-center gap-1.5 text-base tracking-tight">
              {profile?.is_pro ? "SUPER EduSelf ✓" : "SUPER EduSelf"} <Sparkles className="w-4 h-4 text-amber-400 fill-amber-400" />
            </h3>
            <p className="text-xs text-emerald-100/85 font-medium mt-0.5 font-mono">
              {profile?.is_pro ? "Obuna faol" : `${BASE_PRICE.toLocaleString()} so'm/oy dan`}
            </p>
          </div>
        </div>
        <ChevronRight className="w-5 h-5 text-amber-400 group-hover:translate-x-1 transition-transform" />
      </div>
    </button>
  );
};

export default ProBanner;
