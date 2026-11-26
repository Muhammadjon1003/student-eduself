// AI fuzzy answer check for type_answer / writing questions
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";
import { aiChat, normalizeLang, langInstruction } from "../_shared/ai.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY")!;

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const sb = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      global: { headers: { Authorization: authHeader, apikey: SUPABASE_ANON_KEY } },
    });
    const { data: userData, error: authErr } = await sb.auth.getUser();
    if (authErr || !userData?.user) {
      return new Response(JSON.stringify({ error: "Unauthorized", details: authErr?.message }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    let body: Record<string, unknown>;
    try { body = await req.json(); } catch {
      return new Response(JSON.stringify({ error: "Invalid JSON body" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { question, user_answer, accepted_answers, language } = body;
    const ua = String(user_answer || "").trim();
    if (!ua) {
      return new Response(JSON.stringify({ correct: false, score: 0, feedback: "Bo'sh javob" }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Fast path: exact / case-insensitive match
    const accepted: string[] = Array.isArray(accepted_answers) ? accepted_answers : [];
    const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9а-яёўқғҳ\s]/giu, "").trim();
    const uaN = norm(ua);
    if (accepted.some((a) => norm(a) === uaN)) {
      return new Response(JSON.stringify({ correct: true, score: 1, feedback: "To'g'ri!" }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const lang = normalizeLang(language);
    const aiResp = await aiChat({
      messages: [
        { role: "system", content: `${langInstruction(lang)} You grade quiz answers. Be tolerant to spelling and minor mistakes.` },
        { role: "user", content: `Question: ${question}\nExpected: ${accepted.join(" | ")}\nUser answer: ${ua}\nIs it correct?` },
      ],
      tools: [{
        type: "function",
        function: {
          name: "evaluate",
          parameters: {
            type: "object",
            properties: {
              correct: { type: "boolean" },
              score: { type: "number", minimum: 0, maximum: 1 },
              feedback: { type: "string" },
            },
            required: ["correct", "score", "feedback"],
          },
        },
      }],
      tool_choice: { type: "function", function: { name: "evaluate" } },
    });

    if (!aiResp.ok) {
      // Graceful fallback — don't fail the test session
      return new Response(JSON.stringify({ correct: false, score: 0, feedback: "AI xatosi" }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const data = await aiResp.json();
    const tc = data.choices?.[0]?.message?.tool_calls?.[0];
    const parsed = tc
      ? JSON.parse(tc.function.arguments)
      : { correct: false, score: 0, feedback: "Aniqlanmadi" };

    return new Response(JSON.stringify(parsed), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("check-answer error:", e);
    return new Response(
      JSON.stringify({ error: "Internal server error", details: e instanceof Error ? e.message : String(e) }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }
});
