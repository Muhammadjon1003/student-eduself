import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, UserPlus, Search, Check, X, Users, Swords } from "lucide-react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";

const Friends = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { toast } = useToast();
  const qc = useQueryClient();
  const [tab, setTab] = useState<"friends" | "requests" | "search">("friends");
  const [searchTerm, setSearchTerm] = useState("");

  const { data: friendships } = useQuery({
    queryKey: ["friendships", user?.id],
    queryFn: async () => {
      const { data } = await supabase
        .from("friendships")
        .select("*")
        .or(`user_id.eq.${user!.id},friend_id.eq.${user!.id}`);
      return data || [];
    },
    enabled: !!user,
  });

  const acceptedFriends = friendships?.filter((f) => f.status === "accepted") || [];
  const incomingRequests = friendships?.filter((f) => f.status === "pending" && f.friend_id === user?.id) || [];

  const friendIds = acceptedFriends.map((f) => (f.user_id === user?.id ? f.friend_id : f.user_id));
  const requesterIds = incomingRequests.map((f) => f.user_id);

  const { data: friendProfiles } = useQuery({
    queryKey: ["friend-profiles", friendIds.join(",")],
    queryFn: async () => {
      if (friendIds.length === 0) return [];
      const { data } = await (supabase as any).from("public_profiles").select("*").in("user_id", friendIds);
      return data || [];
    },
    enabled: friendIds.length > 0,
  });

  const { data: requestProfiles } = useQuery({
    queryKey: ["request-profiles", requesterIds.join(",")],
    queryFn: async () => {
      if (requesterIds.length === 0) return [];
      const { data } = await (supabase as any).from("public_profiles").select("*").in("user_id", requesterIds);
      return data || [];
    },
    enabled: requesterIds.length > 0,
  });

  const { data: searchResults } = useQuery({
    queryKey: ["search-users", searchTerm],
    queryFn: async () => {
      if (!searchTerm.trim()) return [];
      const { data } = await (supabase as any)
        .from("public_profiles")
        .select("*")
        .ilike("display_name", `%${searchTerm}%`)
        .neq("user_id", user!.id)
        .limit(20);
      return data || [];
    },
    enabled: tab === "search" && !!searchTerm.trim() && !!user,
  });

  const sendRequest = async (friendId: string) => {
    const { error } = await supabase.from("friendships").insert({ user_id: user!.id, friend_id: friendId, status: "pending" });
    if (error) toast({ title: "Xatolik", description: error.message, variant: "destructive" });
    else { toast({ title: "So'rov yuborildi! ✉️" }); qc.invalidateQueries({ queryKey: ["friendships"] }); }
  };

  const respond = async (id: string, status: "accepted" | "rejected") => {
    const { error } = await supabase.from("friendships").update({ status }).eq("id", id);
    if (error) toast({ title: "Xatolik", description: error.message, variant: "destructive" });
    else { toast({ title: status === "accepted" ? "Do'st qo'shildi! 🎉" : "Rad etildi" }); qc.invalidateQueries({ queryKey: ["friendships"] }); }
  };

  const challengeFriend = (friendId: string) => navigate(`/battles?challenge=${friendId}`);

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-2xl mx-auto">
        <header className="sticky top-0 z-40 bg-card border-b-2 border-border px-4 py-3 flex items-center gap-3">
          <button onClick={() => navigate(-1)} className="p-2 rounded-xl hover:bg-muted/60"><ArrowLeft className="w-5 h-5" /></button>
          <div className="flex items-center gap-2"><Users className="w-5 h-5 text-primary" /><h1 className="font-display font-black text-lg">Do'stlar</h1></div>
        </header>

        <div className="px-4 py-3 flex gap-2 overflow-x-auto">
          {[
            { id: "friends", label: `Do'stlar (${acceptedFriends.length})` },
            { id: "requests", label: `So'rovlar (${incomingRequests.length})` },
            { id: "search", label: "Qidirish" },
          ].map((t) => (
            <button key={t.id} onClick={() => setTab(t.id as any)}
              className={`px-4 py-2 rounded-full text-xs font-extrabold whitespace-nowrap ${tab === t.id ? "btn-3d-green" : "bg-card border-2 border-border"}`}>
              {t.label}
            </button>
          ))}
        </div>

        <main className="px-4 pb-8">
          {tab === "friends" && (
            <div className="space-y-2">
              {acceptedFriends.length === 0 && <p className="text-center text-sm text-muted-foreground font-semibold py-8">Hali do'stingiz yo'q. Qidirib qo'shing!</p>}
              {friendProfiles?.map((p) => (
                <div key={p.user_id} className="flex items-center gap-3 p-3 bg-card rounded-2xl border-2 border-border">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary to-secondary flex items-center justify-center text-primary-foreground font-display font-black">
                    {(p.display_name || "U")[0].toUpperCase()}
                  </div>
                  <div className="flex-1">
                    <p className="font-display font-black text-sm">{p.display_name || "Foydalanuvchi"}</p>
                    <p className="text-[11px] font-bold text-muted-foreground">Lv.{p.level} • {p.total_xp} XP</p>
                  </div>
                  <button onClick={() => challengeFriend(p.user_id)} className="btn-3d-purple px-3 py-2 rounded-xl font-display font-black text-xs flex items-center gap-1">
                    <Swords className="w-3 h-3" /> Battle
                  </button>
                </div>
              ))}
            </div>
          )}

          {tab === "requests" && (
            <div className="space-y-2">
              {incomingRequests.length === 0 && <p className="text-center text-sm text-muted-foreground font-semibold py-8">Yangi so'rovlar yo'q</p>}
              {requestProfiles?.map((p) => {
                const f = incomingRequests.find((x) => x.user_id === p.user_id);
                return (
                  <div key={p.user_id} className="flex items-center gap-3 p-3 bg-card rounded-2xl border-2 border-border">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary to-secondary flex items-center justify-center text-primary-foreground font-display font-black">
                      {(p.display_name || "U")[0].toUpperCase()}
                    </div>
                    <div className="flex-1"><p className="font-display font-black text-sm">{p.display_name}</p></div>
                    <button onClick={() => respond(f!.id, "accepted")} className="w-9 h-9 btn-3d-green rounded-xl flex items-center justify-center"><Check className="w-4 h-4" /></button>
                    <button onClick={() => respond(f!.id, "rejected")} className="w-9 h-9 btn-3d-red rounded-xl flex items-center justify-center"><X className="w-4 h-4" /></button>
                  </div>
                );
              })}
            </div>
          )}

          {tab === "search" && (
            <div>
              <div className="relative mb-3">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <input value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Ism bo'yicha qidirish..."
                  className="w-full h-11 pl-10 pr-4 rounded-2xl border-2 border-border bg-background font-semibold focus:border-primary focus:outline-none" />
              </div>
              <div className="space-y-2">
                {searchResults?.map((p) => {
                  const exists = friendships?.find((f) => (f.user_id === p.user_id || f.friend_id === p.user_id));
                  return (
                    <div key={p.user_id} className="flex items-center gap-3 p-3 bg-card rounded-2xl border-2 border-border">
                      <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary to-secondary flex items-center justify-center text-primary-foreground font-display font-black">
                        {(p.display_name || "U")[0].toUpperCase()}
                      </div>
                      <div className="flex-1">
                        <p className="font-display font-black text-sm">{p.display_name}</p>
                        <p className="text-[11px] font-bold text-muted-foreground">Lv.{p.level} • {p.total_xp} XP</p>
                      </div>
                      {!exists ? (
                        <button onClick={() => sendRequest(p.user_id)} className="btn-3d-green px-3 py-2 rounded-xl font-display font-black text-xs flex items-center gap-1">
                          <UserPlus className="w-3 h-3" /> Qo'shish
                        </button>
                      ) : (
                        <span className="text-[10px] font-bold text-muted-foreground uppercase">{exists.status}</span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
};

export default Friends;
