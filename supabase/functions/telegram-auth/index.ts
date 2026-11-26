/**
 * Telegram Login Edge Function
 *
 * Oqim:
 * 1. Telegram widget → onTelegramAuth(user) callback
 * 2. Frontend → POST /telegram-auth { tgData: {...} }
 * 3. Edge function HMAC-SHA256 bilan signaturani tekshiradi
 * 4. service_role bilan user yaratadi/topadi
 * 5. signInWithPassword orqali real Supabase session qaytaradi
 */

import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function jsonErr(msg: string, status = 500): Response {
  return new Response(JSON.stringify({ error: msg }), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

// Telegram HMAC-SHA256 verification
async function verifyTelegramData(
  data: Record<string, string>,
  botToken: string,
): Promise<boolean> {
  const hash = data.hash;
  if (!hash) return false;

  const entries = Object.entries(data)
    .filter(([k]) => k !== "hash")
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([k, v]) => `${k}=${v}`)
    .join("\n");

  const encoder = new TextEncoder();
  // secret = SHA-256(bot_token)
  const secretBuf = await crypto.subtle.digest("SHA-256", encoder.encode(botToken));
  const key = await crypto.subtle.importKey(
    "raw", secretBuf, { name: "HMAC", hash: "SHA-256" }, false, ["sign"],
  );
  const sig = await crypto.subtle.sign("HMAC", key, encoder.encode(entries));
  const hex = Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");

  return hex === hash;
}

// Random password — user parol bilan login qilmaydi, faqat token orqali
function randomPassword(): string {
  return crypto.randomUUID() + crypto.randomUUID();
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const botToken = Deno.env.get("TELEGRAM_BOT_TOKEN");
    if (!botToken) return jsonErr("TELEGRAM_BOT_TOKEN not configured");

    const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
    const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    let body: { tgData?: Record<string, string> };
    try { body = await req.json(); } catch { return jsonErr("Invalid JSON", 400); }

    const tgData = body.tgData;
    if (!tgData?.id || !tgData?.hash) return jsonErr("invalid_data: id and hash required", 400);

    // 24 soat limit
    const authDate = parseInt(tgData.auth_date || "0");
    if (Date.now() / 1000 - authDate > 86400) return jsonErr("auth_data_expired", 401);

    // Signature tekshirish
    const isValid = await verifyTelegramData(tgData, botToken);
    if (!isValid) return jsonErr("invalid_signature", 401);

    // Admin client
    const admin = createClient(SUPABASE_URL, SERVICE_KEY, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const tgId = tgData.id;
    const displayName =
      [tgData.first_name, tgData.last_name].filter(Boolean).join(" ") ||
      tgData.username ||
      `tg_${tgId}`;
    const photoUrl = tgData.photo_url || "";

    // fake email — Telegram user unique identifier
    const fakeEmail = `tg_${tgId}@tg.eduself.app`;
    // deterministic password based on tgId + secret
    const password = `tg_${tgId}_${botToken.slice(-8)}`;

    // User mavjudligini email orqali tekshir
    const { data: existingList } = await admin.auth.admin.listUsers({ page: 1, perPage: 1000 });
    const existing = existingList?.users?.find((u: any) => u.email === fakeEmail);

    let userId: string;

    if (existing) {
      userId = existing.id;
      // Profile ni yangilash
      await admin.from("profiles")
        .update({ display_name: displayName, ...(photoUrl ? { avatar_url: photoUrl } : {}) })
        .eq("user_id", userId);
    } else {
      // Yangi user yaratish
      const { data: created, error: createErr } = await admin.auth.admin.createUser({
        email: fakeEmail,
        password,
        email_confirm: true,
        user_metadata: {
          display_name: displayName,
          avatar_url: photoUrl,
          telegram_id: tgId,
          telegram_username: tgData.username || "",
          provider: "telegram",
        },
      });

      if (createErr || !created?.user) {
        console.error("createUser error:", createErr);
        return jsonErr(createErr?.message || "user_create_failed");
      }

      userId = created.user.id;

      if (photoUrl) {
        await admin.from("profiles")
          .update({ avatar_url: photoUrl })
          .eq("user_id", userId);
      }
    }

    // signInWithPassword — real Supabase session qaytaradi
    // Anon client ishlatamiz (service role bilan signIn bo'lmaydi)
    const anonClient = createClient(
      SUPABASE_URL,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      { auth: { autoRefreshToken: false, persistSession: false } },
    );

    const { data: signIn, error: signInErr } = await anonClient.auth.signInWithPassword({
      email: fakeEmail,
      password,
    });

    if (signInErr || !signIn?.session) {
      console.error("signIn error:", signInErr);
      return jsonErr(signInErr?.message || "signin_failed");
    }

    return new Response(
      JSON.stringify({
        access_token: signIn.session.access_token,
        refresh_token: signIn.session.refresh_token,
        expires_in: signIn.session.expires_in,
        user: { id: userId, display_name: displayName },
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  } catch (e) {
    console.error("telegram-auth error:", e);
    return jsonErr(e instanceof Error ? e.message : "internal_error");
  }
});
