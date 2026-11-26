import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { useAuth } from "./AuthContext";
import { supabase } from "@/integrations/supabase/client";

type Theme = "light" | "dark";

interface ThemeContextType {
  theme: Theme;
  setTheme: (t: Theme) => void;
  canUseDark: boolean; // user has active entitlement or is Pro
  refresh: () => void;
}

const ThemeContext = createContext<ThemeContextType>({
  theme: "light", setTheme: () => {}, canUseDark: false, refresh: () => {},
});

export const useTheme = () => useContext(ThemeContext);

export const ThemeProvider = ({ children }: { children: ReactNode }) => {
  const { user, profile } = useAuth();
  const [theme, setThemeState] = useState<Theme>(
    (localStorage.getItem("theme") as Theme) || "light"
  );
  const [canUseDark, setCanUseDark] = useState(false);

  const refresh = async () => {
    if (!user) { setCanUseDark(false); return; }
    if (profile?.is_pro) { setCanUseDark(true); return; }
    const { data } = await (supabase as any).rpc("get_active_entitlements");
    const hasTheme = (data || []).some((e: any) => e.kind === "theme_dark");
    setCanUseDark(hasTheme);
  };

  useEffect(() => { refresh(); }, [user?.id, profile?.is_pro]);

  useEffect(() => {
    const root = document.documentElement;
    const effective: Theme = theme === "dark" && canUseDark ? "dark" : "light";
    root.classList.toggle("dark", effective === "dark");
    root.setAttribute("data-bs-theme", effective);
  }, [theme, canUseDark]);

  const setTheme = (t: Theme) => {
    setThemeState(t);
    localStorage.setItem("theme", t);
  };

  return (
    <ThemeContext.Provider value={{ theme, setTheme, canUseDark, refresh }}>
      {children}
    </ThemeContext.Provider>
  );
};
