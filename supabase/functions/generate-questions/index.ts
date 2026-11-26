// Generate adaptive mixed-type quiz questions.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";
import { aiChat, normalizeLang, langInstruction } from "../_shared/ai.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY")!;

const ALL_TYPES = ["mcq", "truefalse", "type_answer", "match", "puzzle"] as const;

function safeParseJson(raw: string): any {
  const s = String(raw ?? "").replace(/^```json\s*/i, "").replace(/```\s*$/g, "").trim();
  try { return JSON.parse(s); } catch { /* fall through */ }
  const start = s.search(/[\{\[]/);
  if (start === -1) throw new Error("no JSON found in AI output");
  const open = s[start], close = open === "{" ? "}" : "]";
  let depth = 0, inStr = false, esc = false;
  for (let i = start; i < s.length; i++) {
    const c = s[i];
    if (inStr) { if (esc) esc = false; else if (c === "\\") esc = true; else if (c === '"') inStr = false; }
    else { if (c === '"') inStr = true; else if (c === open) depth++; else if (c === close) { depth--; if (depth === 0) return JSON.parse(s.slice(start, i + 1)); } }
  }
  throw new Error("unbalanced JSON");
}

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
    if (!body.subject && !body.topic) return jsonError("subject or topic is required", 400);

    const subject = String(body.subject || "Umumiy bilim").slice(0, 200);
    const topic = body.topic ? String(body.topic).slice(0, 200) : undefined;
    const difficulty = Math.max(1, Math.min(5, Number(body.difficulty) || 1));
    const count = Math.max(1, Math.min(80, Number(body.count) || 8));
    const lang = normalizeLang(body.language);
    const mcqOnly = body.mcq_only === true;
    const skipExplanations = body.skip_explanations === true;
    const includeBoss = body.include_boss !== false;
    const sourceText = body.source_text ? String(body.source_text).slice(0, 12000) : undefined;
    const style = body.style ? String(body.style).slice(0, 40) : undefined;
    const forceFresh = body.force_fresh === true;
    const allowed = mcqOnly ? ["mcq"] : ALL_TYPES;

    // ── #3 Question Bank cache lookup ────────────────────────────────────────
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    const adminSb = serviceKey ? createClient(SUPABASE_URL, serviceKey) : null;
    const cacheKey = [
      subject.toLowerCase().trim(),
      (topic || "").toLowerCase().trim(),
      (style || "").toLowerCase().trim(),
      lang,
      difficulty,
      mcqOnly ? "mcq" : "mix",
    ].join("|");

    let cachedQuestions: any[] = [];
    if (adminSb && !sourceText && !forceFresh) {
      try {
        const { data: bankRows } = await adminSb
          .from("question_bank")
          .select("id, payload")
          .eq("cache_key", cacheKey)
          .limit(Math.max(count * 2, 40));
        if (Array.isArray(bankRows) && bankRows.length > 0) {
          // Shuffle so repeat learners get varied order
          const shuffled = [...bankRows].sort(() => Math.random() - 0.5);
          cachedQuestions = shuffled.slice(0, count).map((r: any, idx: number) => ({
            ...r.payload,
            id: r.id || `bank-${idx}`,
          }));
        }
      } catch {
        // Table may not exist yet; proceed with live AI generation
      }
    }

    if (cachedQuestions.length >= count) {
      return new Response(JSON.stringify({ questions: cachedQuestions.slice(0, count), difficulty, cached: true }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const neededCount = count - cachedQuestions.length;

    const diffMap = {
      uz: ["", "juda oson", "oson", "o'rtacha", "qiyin", "juda qiyin"],
      ru: ["", "очень легко", "легко", "средне", "сложно", "очень сложно"],
      en: ["", "very easy", "easy", "medium", "hard", "very hard"],
    } as const;

    const typesHint = mcqOnly
      ? (lang === "ru" ? `Только "mcq" (4 коротких варианта).` : lang === "en" ? `Only "mcq" (4 short options).` : `Faqat "mcq" (4 qisqa variant).`)
      : (lang === "ru"
        ? `Смешивай: mcq(4), truefalse, type_answer(1-3 слова), match(4-5 пар), puzzle(3-5). ${includeBoss ? "Один is_boss:true." : ""}`
        : lang === "en"
        ? `Mix: mcq(4), truefalse, type_answer(1-3 words), match(4-5 pairs), puzzle(3-5). ${includeBoss ? "Mark ONE is_boss:true." : ""}`
        : `Aralash: mcq(4), truefalse, type_answer(1-3 so'z), match(4-5), puzzle(3-5). ${includeBoss ? "1 ta is_boss:true." : ""}`);

    // ── #2 Concise passages & short options ──────────────────────────────────
    const styleHint: Record<string, string> = {
      dtm: "\nEXAM STYLE: Uzbekistan DTM. Concise numeric/logic problems, short options.",
      milliy: "\nEXAM STYLE: Uzbekistan Milliy Sertifikat — university-level, concise wording, short options.",
      "cefr-reading": "\nEXAM STYLE: CEFR Reading. Passage max 55 words, short options.",
      "cefr-listening": "\nEXAM STYLE: CEFR Listening script max 45 words, short options.",
      "ielts-reading": "\nEXAM STYLE: IELTS Academic Reading. Passage max 60 words, short options.",
      "ielts-listening": "\nEXAM STYLE: IELTS Listening script max 50 words, short options.",
      "sat-math": "\nEXAM STYLE: SAT Math (English). Concise problem, short options.",
      "sat-rw": "\nEXAM STYLE: SAT Reading & Writing (English). Passage max 45 words, short options.",
      "sat-full": "\nEXAM STYLE: Full Digital SAT (mix R&W passage <=45w & Math, English). Short options.",
    };

    // ── #1 Skip or cap explanations ──────────────────────────────────────────
    const explanationRule = skipExplanations
      ? "Omit explanation."
      : `Each needs "explanation" (max 12 words).`;

    const userPrompt = `Subject: "${subject}"${topic ? ` (topic: ${topic})` : ""}. Create ${neededCount} ${diffMap[lang][difficulty]} questions.\n${typesHint}${style ? (styleHint[style] || "") : ""}${sourceText ? `\nSource:\n"""\n${sourceText}\n"""` : ""}\nBe concise; keep questions and options short. ${explanationRule}${mcqOnly ? "" : " type_answer: 2-5 accepted_answers. match: pairs(left/right). puzzle: items in CORRECT order."}`;

    const itemProps: Record<string, unknown> = {
      type: { type: "string", enum: allowed as unknown as string[] },
      question: { type: "string" },
      options: { type: "array", items: { type: "string" } },
      correct_index: { type: "integer", minimum: 0, maximum: 3 },
      ...(!mcqOnly ? {
        correct_bool: { type: "boolean" },
        accepted_answers: { type: "array", items: { type: "string" } },
        pairs: { type: "array", items: { type: "object", properties: { left: { type: "string" }, right: { type: "string" } }, required: ["left", "right"] } },
        items: { type: "array", items: { type: "string" } },
        is_boss: { type: "boolean" },
      } : {}),
      ...(!skipExplanations ? { explanation: { type: "string" } } : {}),
    };

    const aiResp = await aiChat({
      messages: [
        { role: "system", content: `${langInstruction(lang)} Concise quiz creator for eduself.uz. Return via tool call only.` },
        { role: "user", content: userPrompt },
      ],
      tools: [{
        type: "function",
        function: {
          name: "return_questions",
          description: "Return generated quiz questions",
          parameters: {
            type: "object",
            properties: {
              questions: {
                type: "array",
                items: {
                  type: "object",
                  properties: itemProps,
                  required: skipExplanations ? ["type", "question"] : ["type", "question", "explanation"],
                },
              },
            },
            required: ["questions"],
          },
        },
      }],
      tool_choice: { type: "function", function: { name: "return_questions" } },
    }, { model: "fast" });

    if (!aiResp.ok) {
      const detail = await aiResp.text();
      console.error("AI error:", aiResp.status, detail);
      if (aiResp.status === 429) return jsonError("AI rate limit (429). Please wait a moment.", 429, detail.slice(0, 200));
      if (aiResp.status === 402) return jsonError("AI credits exhausted (402).", 402, detail.slice(0, 200));
      return jsonError(`AI API error (${aiResp.status}): ${detail.slice(0, 140)}`, 500, detail.slice(0, 200));
    }

    const aiData = await aiResp.json();
    const toolCall = aiData.choices?.[0]?.message?.tool_calls?.[0];
    const rawContent = toolCall?.function?.arguments ?? aiData.choices?.[0]?.message?.content;
    if (!rawContent) return jsonError("Invalid AI response: empty output", 500);

    let parsed: { questions: any[] };
    try { parsed = safeParseJson(rawContent); }
    catch (e) { return jsonError("Failed to parse AI output", 500, e instanceof Error ? e.message : String(e)); }

    const questions = (parsed.questions || [])
      .map((q: any, i: number) => {
        const base: any = {
          id: `ai-${Date.now()}-${i}`, type: q.type, question_text: q.question,
          explanation: q.explanation || "", difficulty, is_boss: !!q.is_boss,
          time_limit: q.is_boss ? 30 : q.type === "truefalse" ? 8 : (q.type === "match" || q.type === "puzzle") ? 45 : 20,
        };
        if (q.type === "mcq") {
          const opts = Array.isArray(q.options) ? q.options.slice(0, 4) : [];
          while (opts.length < 4) opts.push("—");
          base.options = opts;
          base.correct_index = Math.max(0, Math.min(3, Number(q.correct_index) || 0));
          base.correct_answer = String(base.correct_index);
        } else if (q.type === "truefalse") {
          base.correct_bool = !!q.correct_bool;
        } else if (q.type === "type_answer") {
          base.accepted_answers = Array.isArray(q.accepted_answers) && q.accepted_answers.length
            ? q.accepted_answers.map((a: any) => String(a)) : [];
        } else if (q.type === "match") {
          base.pairs = Array.isArray(q.pairs) ? q.pairs.slice(0, 6) : [];
        } else if (q.type === "puzzle") {
          base.items = Array.isArray(q.items) ? q.items.slice(0, 6) : [];
        }
        return base;
      })
      .filter((q: any) => {
        if (q.type === "mcq") return q.options?.length === 4;
        if (q.type === "truefalse") return typeof q.correct_bool === "boolean";
        if (q.type === "type_answer") return q.accepted_answers?.length > 0;
        if (q.type === "match") return q.pairs?.length >= 2;
        if (q.type === "puzzle") return q.items?.length >= 2;
        return false;
      });

    if (adminSb && !sourceText && questions.length > 0) {
      try {
        await adminSb.from("question_bank").insert(
          questions.map((q: any) => ({
            cache_key: cacheKey,
            subject,
            topic: topic || null,
            style: style || null,
            language: lang,
            difficulty,
            mcq_only: mcqOnly,
            payload: q,
          })),
        );
      } catch {
        // Non-blocking if question_bank migration has not been applied yet
      }
    }

    const combined = [...cachedQuestions, ...questions].slice(0, count);

    return new Response(JSON.stringify({ questions: combined, difficulty, cached: cachedQuestions.length > 0 }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("generate-questions error:", e);
    return jsonError("Internal server error", 500, e instanceof Error ? e.message : String(e));
  }
});
