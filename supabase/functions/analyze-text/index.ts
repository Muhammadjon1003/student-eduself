import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";
import { aiChat, normalizeLang, langInstruction } from "../_shared/ai.ts";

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

    let body: Record<string, unknown>;
    try { body = await req.json(); } catch { return jsonError("Invalid JSON body", 400); }

    const text = String(body.text || "").slice(0, 20000);
    if (text.length < 50) return jsonError("Matn juda qisqa (min 50 belgi)", 400);

    const mode: "analyze" | "slides" = body.mode === "slides" ? "slides" : "analyze";
    const lang = normalizeLang(body.language);

    const tools = mode === "analyze"
      ? [{
          type: "function",
          function: {
            name: "return_analysis",
            description: "Return structured text analysis",
            parameters: {
              type: "object",
              properties: {
                summary: { type: "string" },
                key_points: { type: "array", items: { type: "object", properties: { title: { type: "string" }, explanation: { type: "string" } }, required: ["title", "explanation"], additionalProperties: false } },
                definitions: { type: "array", items: { type: "object", properties: { term: { type: "string" }, meaning: { type: "string" } }, required: ["term", "meaning"], additionalProperties: false } },
                takeaways: { type: "array", items: { type: "string" } },
              },
              required: ["summary", "key_points", "definitions", "takeaways"],
              additionalProperties: false,
            },
          },
        }]
      : [{
          type: "function",
          function: {
            name: "return_slides",
            description: "Return presentation slides",
            parameters: {
              type: "object",
              properties: {
                slides: {
                  type: "array",
                  items: {
                    type: "object",
                    properties: {
                      title: { type: "string" },
                      subtitle: { type: "string" },
                      body: { type: "array", items: { type: "string" } },
                      layout: { type: "string", enum: ["title", "bullets", "quote", "stat"] },
                    },
                    required: ["title", "body", "layout"],
                    additionalProperties: false,
                  },
                },
              },
              required: ["slides"],
              additionalProperties: false,
            },
          },
        }];

    const toolName = mode === "analyze" ? "return_analysis" : "return_slides";
    const systemPrompt = mode === "analyze"
      ? `${langInstruction(lang)} You are a teacher and text analyst. Extract key parts clearly.`
      : `${langInstruction(lang)} You are a presentation designer. Build 6-10 slides: title, bullets(3-5), one quote, one stat, conclusion.`;
    const userPrompt = mode === "analyze"
      ? `Analyze this text:\n\n${text}`
      : `Turn this text into slides:\n\n${text}`;

    const aiResp = await aiChat({
      messages: [{ role: "system", content: systemPrompt }, { role: "user", content: userPrompt }],
      tools,
      tool_choice: { type: "function", function: { name: toolName } },
    }, { model: "fast" });

    if (!aiResp.ok) {
      const detail = await aiResp.text();
      console.error("AI error:", aiResp.status, detail);
      if (aiResp.status === 429) return jsonError("AI band, biroz kuting", 429);
      if (aiResp.status === 402) return jsonError("AI kreditlar tugagan", 402);
      return jsonError("AI xatosi", 500, detail.slice(0, 200));
    }

    const data = await aiResp.json();
    const toolCall = data.choices?.[0]?.message?.tool_calls?.[0];
    if (!toolCall) return jsonError("AI javobi noto'g'ri", 500);

    const parsed = JSON.parse(toolCall.function.arguments);
    return new Response(
      JSON.stringify(mode === "analyze" ? { analysis: parsed } : { slides: parsed.slides }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  } catch (e) {
    console.error("analyze-text error:", e);
    return jsonError("Internal server error", 500, e instanceof Error ? e.message : String(e));
  }
});
