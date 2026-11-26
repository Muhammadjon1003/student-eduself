// Shared AI provider helper. Supports Anthropic Claude (default), Gemini, and DeepSeek.

export type Provider = "anthropic" | "gemini" | "deepseek";

export function getProvider(): Provider {
  const explicit = (Deno.env.get("AI_PROVIDER") || "").toLowerCase();
  if (explicit === "anthropic" || explicit === "claude") return "anthropic";
  if (explicit === "deepseek") return "deepseek";
  if (explicit === "gemini" || explicit === "google") return "gemini";

  if (Deno.env.get("ANTHROPIC_API_KEY")) return "anthropic";
  if (Deno.env.get("GEMINI_API_KEY")) return "gemini";
  if (Deno.env.get("DEEPSEEK_API_KEY")) return "deepseek";
  return "anthropic";
}

interface ProviderConfig {
  provider: Provider;
  baseURL: string;
  apiKey: string;
  defaultModel: string;
  liteModel: string;
  fastModel: string;
}

export function getProviderConfig(): ProviderConfig {
  const provider = getProvider();
  if (provider === "deepseek") {
    const key = Deno.env.get("DEEPSEEK_API_KEY");
    if (!key) throw new Error("DEEPSEEK_API_KEY not configured");
    return {
      provider,
      baseURL: "https://api.deepseek.com/v1",
      apiKey: key,
      defaultModel: "deepseek-chat",
      liteModel: "deepseek-chat",
      fastModel: "deepseek-chat",
    };
  }
  if (provider === "gemini") {
    const key = Deno.env.get("GEMINI_API_KEY");
    if (!key) throw new Error("GEMINI_API_KEY not configured");
    return {
      provider,
      baseURL: "https://generativelanguage.googleapis.com/v1beta/openai",
      apiKey: key,
      defaultModel: "gemini-2.5-flash",
      liteModel: "gemini-2.5-flash-lite",
      fastModel: "gemini-2.5-flash",
    };
  }
  const key = Deno.env.get("ANTHROPIC_API_KEY");
  if (!key) throw new Error("ANTHROPIC_API_KEY not configured");
  return {
    provider: "anthropic",
    baseURL: "https://api.anthropic.com/v1",
    apiKey: key,
    defaultModel: "claude-sonnet-5-5",
    liteModel: "claude-haiku-5-5",
    fastModel: "claude-haiku-5-5",
  };
}

function toAnthropicPayload(
  body: Record<string, unknown>,
  model: string,
): Record<string, unknown> {
  const rawMessages = Array.isArray(body.messages)
    ? (body.messages as Array<{ role: string; content: string }>)
    : [];
  const systemParts: string[] = [];
  const messages: Array<{ role: "user" | "assistant"; content: string }> = [];

  for (const m of rawMessages) {
    if (m.role === "system") systemParts.push(String(m.content || ""));
    else if (m.role === "user" || m.role === "assistant") {
      messages.push({ role: m.role, content: String(m.content || "") });
    }
  }

  const payload: Record<string, unknown> = {
    model,
    max_tokens: Number(body.max_tokens) || 8192,
    messages,
  };
  if (systemParts.length) payload.system = systemParts.join("\n\n");
  if (body.stream) payload.stream = true;

  if (Array.isArray(body.tools) && body.tools.length) {
    payload.tools = (body.tools as Array<any>).map((t) => ({
      name: t.function?.name || t.name,
      description: t.function?.description || t.description || "",
      input_schema: t.function?.parameters || t.input_schema || { type: "object", properties: {} },
    }));
  }
  const tc = body.tool_choice as any;
  if (tc?.function?.name) {
    payload.tool_choice = { type: "tool", name: tc.function.name };
  }
  return payload;
}

function anthropicStreamToOpenAi(src: ReadableStream<Uint8Array>): ReadableStream<Uint8Array> {
  const decoder = new TextDecoder();
  const encoder = new TextEncoder();
  let buf = "";

  return new ReadableStream<Uint8Array>({
    async start(controller) {
      const reader = src.getReader();
      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buf += decoder.decode(value, { stream: true });
          const lines = buf.split("\n");
          buf = lines.pop() ?? "";
          for (const line of lines) {
            if (!line.startsWith("data:")) continue;
            const jsonStr = line.slice(5).trim();
            if (!jsonStr || jsonStr === "[DONE]") continue;
            try {
              const evt = JSON.parse(jsonStr);
              if (evt.type === "content_block_delta" && evt.delta?.type === "text_delta" && evt.delta?.text) {
                const chunk = JSON.stringify({
                  choices: [{ delta: { content: evt.delta.text } }],
                });
                controller.enqueue(encoder.encode(`data: ${chunk}\n\n`));
              }
            } catch {
              // ignore non-JSON keepalives
            }
          }
        }
        controller.enqueue(encoder.encode("data: [DONE]\n\n"));
        controller.close();
      } catch (e) {
        controller.error(e);
      }
    },
  });
}

export async function aiChat(
  body: Record<string, unknown>,
  opts?: { model?: "default" | "lite" | "fast" },
): Promise<Response> {
  const cfg = getProviderConfig();
  const pickModel = opts?.model === "lite"
    ? cfg.liteModel
    : opts?.model === "fast"
    ? cfg.fastModel
    : cfg.defaultModel;

  if (cfg.provider === "anthropic") {
    const payload = toAnthropicPayload(body, (body.model as string) || pickModel);
    const resp = await fetch(`${cfg.baseURL}/messages`, {
      method: "POST",
      headers: {
        "x-api-key": cfg.apiKey,
        "anthropic-version": "2023-06-01",
        "content-type": "application/json",
      },
      body: JSON.stringify(payload),
    });
    if (!resp.ok) return resp;

    if (payload.stream && resp.body) {
      return new Response(anthropicStreamToOpenAi(resp.body), {
        status: 200,
        headers: { "Content-Type": "text/event-stream" },
      });
    }

    const data = await resp.json();
    const blocks = Array.isArray(data.content) ? data.content : [];
    const textContent = blocks
      .filter((b: any) => b.type === "text")
      .map((b: any) => b.text)
      .join("");
    const toolBlocks = blocks.filter((b: any) => b.type === "tool_use");
    const toolCalls = toolBlocks.map((b: any, i: number) => ({
      id: b.id || `call_${i}`,
      type: "function",
      function: {
        name: b.name,
        arguments: JSON.stringify(b.input ?? {}),
      },
    }));

    const openAiCompatible = {
      choices: [
        {
          message: {
            role: "assistant",
            content: textContent || null,
            ...(toolCalls.length ? { tool_calls: toolCalls } : {}),
          },
        },
      ],
      usage: data.usage,
    };
    return new Response(JSON.stringify(openAiCompatible), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  }

  const payload = { ...body };
  if (!payload.model) payload.model = pickModel;
  return await fetch(`${cfg.baseURL}/chat/completions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${cfg.apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });
}

export function normalizeLang(l: unknown): "uz" | "ru" | "en" {
  const s = String(l || "uz").toLowerCase();
  if (s.startsWith("ru")) return "ru";
  if (s.startsWith("en")) return "en";
  return "uz";
}

export function langInstruction(lang: "uz" | "ru" | "en"): string {
  if (lang === "ru") return "Отвечай ТОЛЬКО на русском языке.";
  if (lang === "en") return "Reply ONLY in English.";
  return "Faqat o'zbek tilida javob ber.";
}

export function langLabel(lang: "uz" | "ru" | "en"): string {
  return lang === "ru" ? "русском" : lang === "en" ? "English" : "o'zbek";
}
