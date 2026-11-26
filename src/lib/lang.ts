// Helper to read the current user-selected UI language from anywhere (including non-React code).
// Mirrors src/contexts/LanguageContext.tsx.
export type Lang = "uz" | "ru" | "en";
export function getCurrentLang(): Lang {
  try {
    const v = localStorage.getItem("eduself-lang");
    if (v === "uz" || v === "ru" || v === "en") return v;
  } catch {}
  return "uz";
}
