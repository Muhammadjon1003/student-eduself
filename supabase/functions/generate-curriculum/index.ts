// AI-generates chapters (modules) + topics for a given subject.
// Idempotent: only creates chapters if none exist (unless force=true).
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";
import { aiChat } from "../_shared/ai.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

function jsonError(msg: string, status: number, details?: string): Response {
  return new Response(
    JSON.stringify({ error: msg, ...(details ? { details } : {}) }),
    { status, headers: { ...corsHeaders, "Content-Type": "application/json" } },
  );
}

const SYSTEM = `Sen — eduself.uz uchun o'quv reja (curriculum) tuzuvchi AI'san. Berilgan fan/yo'nalish uchun strukturani O'ZBEK tilida yarat.
Format: JSON tool call orqali. 5-8 ta MODUL (bob), har bir bobda 4-7 ta MAVZU. Boshlang'ichdan murakkabga qarab tartiblangan.
Har biriga emoji icon va qisqa tavsif yoz. Mavzular amaliy va aniq nomlangan bo'lsin.`;

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  try {
    let body: Record<string, unknown>;
    try { body = await req.json(); } catch { return jsonError("Invalid JSON body", 400); }

    const { subjectId, subjectName, force, level } = body;
    if (!subjectId || !subjectName) return jsonError("subjectId and subjectName required", 400);

    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

    // Skip if chapters already exist (unless force)
    const { data: existing } = await supabase
      .from("chapters").select("id").eq("subject_id", subjectId).limit(1);
    if (existing && existing.length > 0 && !force) {
      return new Response(JSON.stringify({ ok: true, skipped: true }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (force) {
      await supabase.from("topics").delete().eq("subject_id", subjectId);
      await supabase.from("chapters").delete().eq("subject_id", subjectId);
    }

    const userLevel = Number(level) || 1;
    const levelHint = userLevel <= 1 ? "boshlang'ich (asoslar)"
      : userLevel === 2 ? "boshlang'ich-o'rta"
      : userLevel === 3 ? "o'rta"
      : userLevel === 4 ? "o'rta-yuqori"
      : "yuqori";

    const aiResp = await aiChat({
      messages: [
        { role: "system", content: SYSTEM },
        { role: "user", content: `Fan/yo'nalish: "${subjectName}". Foydalanuvchi darajasi: ${levelHint} (${userLevel}/5). To'liq o'quv reja (5-8 modul, har birida 4-7 mavzu) yarat.` },
      ],
      tools: [{
        type: "function",
        function: {
          name: "save_curriculum",
          description: "Save the generated curriculum",
          parameters: {
            type: "object",
            properties: {
              chapters: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    name: { type: "string" },
                    description: { type: "string" },
                    icon: { type: "string" },
                    topics: {
                      type: "array",
                      items: {
                        type: "object",
                        properties: {
                          name: { type: "string" },
                          description: { type: "string" },
                          icon: { type: "string" },
                          difficulty_level: { type: "integer", minimum: 1, maximum: 5 },
                        },
                        required: ["name", "description", "icon", "difficulty_level"],
                      },
                    },
                  },
                  required: ["name", "description", "icon", "topics"],
                },
              },
            },
            required: ["chapters"],
          },
        },
      }],
      tool_choice: { type: "function", function: { name: "save_curriculum" } },
    });

    if (!aiResp.ok) {
      const detail = await aiResp.text();
      console.error("AI error:", aiResp.status, detail);
      if (aiResp.status === 429) return jsonError("Rate limit", 429);
      if (aiResp.status === 402) return jsonError("Credits exhausted", 402);
      return jsonError("AI gateway error", 500, detail.slice(0, 200));
    }

    const aiJson = await aiResp.json();
    const toolCall = aiJson.choices?.[0]?.message?.tool_calls?.[0];
    if (!toolCall) return jsonError("AI returned no tool call", 500);

    const args = JSON.parse(toolCall.function.arguments);
    if (!args?.chapters?.length) return jsonError("No curriculum returned by AI", 500);

    const inserted: { chapter: string; topics: number }[] = [];
    for (let ci = 0; ci < args.chapters.length; ci++) {
      const ch = args.chapters[ci];
      const { data: chapter, error: chErr } = await supabase.from("chapters").insert({
        subject_id: subjectId,
        name: ch.name,
        description: ch.description,
        icon: ch.icon || "📦",
        order_index: ci,
        ai_generated: true,
      }).select().single();

      if (chErr || !chapter) { console.error("chapter insert err", chErr); continue; }

      const topicsRows = (ch.topics || []).map((t: any, ti: number) => ({
        subject_id: subjectId,
        chapter_id: chapter.id,
        name: t.name,
        description: t.description,
        icon: t.icon || "📘",
        difficulty_level: t.difficulty_level || 1,
        order_index: ci * 100 + ti,
        is_active: true,
        ai_generated: true,
        xp_reward: 10 + (t.difficulty_level || 1) * 5,
      }));

      if (topicsRows.length) await supabase.from("topics").insert(topicsRows);
      inserted.push({ chapter: chapter.name, topics: topicsRows.length });
    }

    return new Response(JSON.stringify({ ok: true, inserted }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("generate-curriculum error:", e);
    return jsonError("Internal server error", 500, e instanceof Error ? e.message : String(e));
  }
});
