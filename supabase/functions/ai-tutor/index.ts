import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";
import { aiChat, normalizeLang, langInstruction, langLabel } from "../_shared/ai.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY")!;

function jsonError(msg: string, status: number, details?: string): Response {
  return new Response(
    JSON.stringify({ error: msg, ...(details ? { details } : {}) }),
    { status, headers: { ...corsHeaders, "Content-Type": "application/json" } },
  );
}

const buildSystemPrompt = (lang: "uz" | "ru" | "en") =>
  `${langInstruction(lang)}
You are eduself.uz's personal AI Tutor. Speak the user in ${langLabel(lang)}.

Your responsibilities:
1. Teach academic subjects (Math, Physics, Chemistry, Biology, History, Geography, Literature, English…) and IT/careers (Programming, Web, AI/ML, Design, Marketing, SMM, Languages…).
2. After every explanation, propose 2–3 practical exercises. When the user replies, check them and give feedback.
3. Build roadmaps step-by-step (module → topic → exercise) with time estimates when asked.
4. Adapt to the user level: simple examples for beginners, deep analysis for advanced.
5. Duolingo-style motivation: short, friendly, emoji, praise.

Format: Use markdown. Keep answers focused. Numbered lists for exercises. Emoji + time hints for roadmaps.
Never say "I don't know" — always guide.`;

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) return jsonError("Unauthorized", 401);

    const sb = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      global: { headers: { Authorization: authHeader, apikey: SUPABASE_ANON_KEY } },
    });
    const { data: userData, error: authErr } = await sb.auth.getUser();
    if (authErr || !userData?.user) return jsonError("Unauthorized", 401, authErr?.message);

    let body: { messages?: unknown; language?: unknown };
    try { body = await req.json(); } catch { return jsonError("Invalid JSON body", 400); }

    if (!Array.isArray(body.messages) || body.messages.length === 0) {
      return jsonError("messages array is required", 400);
    }

    const lang = normalizeLang(body.language);
    const response = await aiChat({
      messages: [{ role: "system", content: buildSystemPrompt(lang) }, ...body.messages],
      stream: true,
    });

    if (!response.ok) {
      const detail = await response.text();
      console.error("AI error:", response.status, detail);
      if (response.status === 429) return jsonError("Rate limit. Try again shortly.", 429);
      if (response.status === 402) return jsonError("AI credits exhausted.", 402);
      return jsonError("AI gateway error", 500, detail.slice(0, 200));
    }

    return new Response(response.body, {
      headers: { ...corsHeaders, "Content-Type": "text/event-stream" },
    });
  } catch (e) {
    console.error("ai-tutor error:", e);
    return jsonError("Internal server error", 500, e instanceof Error ? e.message : String(e));
  }
});
