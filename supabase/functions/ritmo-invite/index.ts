import { createClient } from "npm:@supabase/supabase-js@2.121.0";

Deno.serve(async (req: Request) => {
  const site = Deno.env.get("RITMO_SITE_URL") ?? "";
  let origin = "";
  try { origin = new URL(site).origin; } catch { /* configuration missing */ }
  const cors = {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Vary": "Origin",
    "Content-Type": "application/json",
  };
  const reply = (status: number, body: object) => new Response(JSON.stringify(body), { status, headers: cors });
  if (!origin || req.headers.get("origin") !== origin) return reply(403, { error: "Origem não autorizada." });
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
  if (req.method !== "POST") return reply(405, { error: "Método não permitido." });
  const url = Deno.env.get("SUPABASE_URL") ?? "";
  const anon = Deno.env.get("SUPABASE_ANON_KEY") ?? "";
  const secret = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  const authorization = req.headers.get("authorization") ?? "";
  if (!url || !anon || !secret || !authorization.startsWith("Bearer ")) return reply(401, { error: "Acesso não autorizado." });
  const options = { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } };
  const caller = createClient(url, anon, { ...options, global: { headers: { Authorization: authorization } } });
  const { data: identity, error: authError } = await caller.auth.getUser(authorization.slice(7));
  if (authError || !identity.user) return reply(401, { error: "Sessão inválida." });
  const { data: authorized, error: permissionError } = await caller.rpc("ritmo_is_manager");
  if (permissionError || authorized !== true) return reply(403, { error: "Gestor com MFA obrigatório." });
  let input: { email?: unknown; name?: unknown };
  try { input = await req.json(); } catch { return reply(400, { error: "Dados inválidos." }); }
  const email = typeof input.email === "string" ? input.email.trim().toLowerCase() : "";
  const name = typeof input.name === "string" ? input.name.trim().slice(0, 80) : "";
  if (!email || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return reply(400, { error: "E-mail inválido." });
  const { data: allowed, error: rateError } = await caller.rpc("ritmo_manager_invite_allowed");
  if (rateError || allowed !== true) return reply(429, { error: "Não foi possível autorizar o convite agora." });
  const admin = createClient(url, secret, options);
  const redirectTo = new URL(site);
  redirectTo.searchParams.set("auth", "invite");
  const { error } = await admin.auth.admin.inviteUserByEmail(email, {
    data: { display_name: name },
    redirectTo: redirectTo.href
  });
  if (error) return reply(400, { error: "Não foi possível enviar o convite. Confira o endereço e as configurações de e-mail." });
  return reply(200, { ok: true });
});
