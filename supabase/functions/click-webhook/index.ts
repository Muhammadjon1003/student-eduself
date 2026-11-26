// Click.uz Merchant API integration — Prepare + Complete webhooks.
// Docs: https://docs.click.uz/click-api-request-en/
// Configure secrets: CLICK_MERCHANT_ID, CLICK_SERVICE_ID, CLICK_SECRET_KEY.
// This function serves as the single webhook endpoint that Click.uz calls
// during payment flow (action 0 = prepare, action 1 = complete).
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.95.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

import { crypto as stdCrypto } from "https://deno.land/std@0.224.0/crypto/mod.ts";

async function md5Hex(input: string): Promise<string> {
  const bytes = new TextEncoder().encode(input);
  const digest = await stdCrypto.subtle.digest("MD5", bytes);
  return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const CLICK_SERVICE_ID = Deno.env.get("CLICK_SERVICE_ID");
    const CLICK_SECRET_KEY = Deno.env.get("CLICK_SECRET_KEY");
    if (!CLICK_SERVICE_ID || !CLICK_SECRET_KEY) {
      return new Response(JSON.stringify({ error: -9, error_note: "Click not configured" }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const form = await req.formData().catch(() => null);
    if (!form) return new Response(JSON.stringify({ error: -8, error_note: "Bad request" }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });

    const click_trans_id = String(form.get("click_trans_id") || "");
    const service_id = String(form.get("service_id") || "");
    const merchant_trans_id = String(form.get("merchant_trans_id") || ""); // user_id or subscription code
    const amount = String(form.get("amount") || "");
    const action = String(form.get("action") || "");
    const sign_time = String(form.get("sign_time") || "");
    const sign_string = String(form.get("sign_string") || "");
    const error = String(form.get("error") || "0");
    const merchant_prepare_id = String(form.get("merchant_prepare_id") || "");

    // Verify sign_string per Click docs:
    // action 0 (prepare): md5(click_trans_id + service_id + SECRET_KEY + merchant_trans_id + amount + action + sign_time)
    // action 1 (complete): md5(click_trans_id + service_id + SECRET_KEY + merchant_trans_id + merchant_prepare_id + amount + action + sign_time)
    const base = action === "1"
      ? `${click_trans_id}${service_id}${CLICK_SECRET_KEY}${merchant_trans_id}${merchant_prepare_id}${amount}${action}${sign_time}`
      : `${click_trans_id}${service_id}${CLICK_SECRET_KEY}${merchant_trans_id}${amount}${action}${sign_time}`;
    const expected = await md5Hex(base);
    if (expected !== sign_string.toLowerCase()) {
      return new Response(JSON.stringify({ error: -1, error_note: "SIGN CHECK FAILED" }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (service_id !== CLICK_SERVICE_ID) {
      return new Response(JSON.stringify({ error: -2, error_note: "Bad service_id" }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );

    if (action === "0") {
      // Prepare: acknowledge with a merchant_prepare_id (echo click_trans_id).
      return new Response(JSON.stringify({
        click_trans_id: Number(click_trans_id),
        merchant_trans_id,
        merchant_prepare_id: Number(click_trans_id),
        error: 0,
        error_note: "Success",
      }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    if (action === "1") {
      // Complete: on error === 0, activate 1 month of Pro for merchant_trans_id (user_id).
      if (error === "0") {
        try {
          await supabase.from("pro_subscriptions").insert({
            user_id: merchant_trans_id,
            plan: "monthly",
            status: "active",
            source: "click",
            expires_at: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
            provider_reference: click_trans_id,
          } as any);
          await supabase.from("profiles").update({ is_pro: true } as any).eq("user_id", merchant_trans_id);
        } catch (e) {
          console.error("Pro activation error", e);
        }
      }
      return new Response(JSON.stringify({
        click_trans_id: Number(click_trans_id),
        merchant_trans_id,
        merchant_confirm_id: Number(click_trans_id),
        error: error === "0" ? 0 : -9,
        error_note: error === "0" ? "Success" : "Cancelled",
      }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    return new Response(JSON.stringify({ error: -3, error_note: "Unknown action" }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("click-webhook:", e);
    return new Response(JSON.stringify({ error: -9, error_note: "Internal" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
