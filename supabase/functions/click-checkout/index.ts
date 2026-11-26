// Builds a Click.uz redirect URL server-side using secrets stored in Lovable Cloud.
// Client calls this function; response contains the full my.click.uz payment URL.
import { corsHeaders } from "https://esm.sh/@supabase/supabase-js@2.95.0/cors";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const merchant = Deno.env.get("CLICK_MERCHANT_ID");
    const service = Deno.env.get("CLICK_SERVICE_ID");
    if (!merchant || !service) {
      return new Response(JSON.stringify({ error: "click_not_configured" }), {
        status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const authHeader = req.headers.get("Authorization") || "";
    const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: userRes, error: authErr } = await supabase.auth.getUser();
    if (authErr || !userRes?.user) {
      return new Response(JSON.stringify({ error: "unauthorized" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { months = 1, amount, return_url } = await req.json().catch(() => ({}));
    const m = Math.max(1, Math.min(12, Number(months) || 1));
    const amt = Math.max(1000, Math.min(10_000_000, Number(amount) || 49000));
    const uid = userRes.user.id;
    const ret = typeof return_url === "string" ? return_url : "";

    const url = `https://my.click.uz/services/pay?service_id=${service}&merchant_id=${merchant}` +
      `&amount=${amt}&transaction_param=${uid}:${m}` +
      (ret ? `&return_url=${encodeURIComponent(ret)}` : "");

    return new Response(JSON.stringify({ url }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
