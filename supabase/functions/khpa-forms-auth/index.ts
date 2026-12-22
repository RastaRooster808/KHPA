// KHPA Forms sign-in: ID number -> code to the email on file -> person sets own password.
// No shared default password is accepted anywhere. Emails never leave the server (only a masked hint).
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2.45.4";

const URL_ = Deno.env.get("SUPABASE_URL")!;
const ANON = Deno.env.get("SUPABASE_ANON_KEY")!;
const SERVICE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const MAX_FAILS = 5, LOCK_MIN = 15, MIN_PW = 8;

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (b: unknown, s = 200) =>
  new Response(JSON.stringify(b), { status: s, headers: { ...cors, "Content-Type": "application/json" } });

const admin = () => createClient(URL_, SERVICE, { auth: { persistSession: false, autoRefreshToken: false } });
const pub = () => createClient(URL_, ANON, { auth: { persistSession: false, autoRefreshToken: false } });

const normId = (s: unknown) => String(s ?? "").toUpperCase().replace(/[^A-Z0-9]/g, "");
const mask = (e: string) => {
  const [u, d] = e.split("@");
  return (u.length <= 2 ? u[0] + "*" : u[0] + "*".repeat(Math.min(6, u.length - 2)) + u[u.length - 1]) + "@" + d;
};

async function account(db: ReturnType<typeof admin>, id: string) {
  const { data } = await db.from("khpa_forms_accounts").select("*").eq("khpa_id", id).maybeSingle();
  return data as null | {
    khpa_id: string; email: string | null; auth_user_id: string | null; password_set: boolean;
    failed_attempts: number; locked_until: string | null; active: boolean;
  };
}
const locked = (a: { locked_until: string | null }) => a.locked_until && new Date(a.locked_until) > new Date();
async function fail(db: ReturnType<typeof admin>, a: { khpa_id: string; failed_attempts: number }) {
  const n = (a.failed_attempts || 0) + 1;
  const patch: Record<string, unknown> = { failed_attempts: n };
  if (n >= MAX_FAILS) { patch.failed_attempts = 0; patch.locked_until = new Date(Date.now() + LOCK_MIN * 60000).toISOString(); }
  await db.from("khpa_forms_accounts").update(patch).eq("khpa_id", a.khpa_id);
}
const ok = (db: ReturnType<typeof admin>, id: string, extra: Record<string, unknown> = {}) =>
  db.from("khpa_forms_accounts").update({ failed_attempts: 0, locked_until: null, ...extra }).eq("khpa_id", id);
const session = (s: { access_token: string; refresh_token: string; expires_at?: number }) =>
  ({ access_token: s.access_token, refresh_token: s.refresh_token, expires_at: s.expires_at });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "Use POST." }, 405);
  let b: Record<string, unknown>;
  try { b = await req.json(); } catch { return json({ error: "Bad request." }, 400); }
  const action = String(b.action || "");
  const id = normId(b.id);
  const db = admin();

  if (action === "status") {
    if (!id) return json({ error: "Type your ID number." }, 400);
    const a = await account(db, id);
    if (!a || !a.active) return json({ found: false, message: "That ID isn't set up for sign-in yet. Ask the office to add it." });
    if (!a.email) return json({ found: true, email: false, message: "There's no email on file for this ID. Ask the office to add one." });
    return json({ found: true, email: true, hint: mask(a.email), password_set: a.password_set });
  }

  if (action === "start") {
    const a = id ? await account(db, id) : null;
    if (!a || !a.active || !a.email) return json({ error: "That ID can't get a code yet. Ask the office." }, 400);
    if (locked(a)) return json({ error: `Too many tries. Wait ${LOCK_MIN} minutes and try again.` }, 429);
    if (!a.auth_user_id) {
      const { data: cu, error: ce } = await db.auth.admin.createUser({ email: a.email, email_confirm: true, app_metadata: { khpa_id: id } });
      if (ce || !cu?.user) return json({ error: "That ID can't get a code yet. Ask the office." }, 400);
      await db.from("khpa_forms_accounts").update({ auth_user_id: cu.user.id }).eq("khpa_id", id);
    }
    const { error } = await pub().auth.signInWithOtp({ email: a.email, options: { shouldCreateUser: false } });
    if (error) return json({ error: /rate|seconds|security/i.test(error.message) ? "A code was just sent. Wait a minute before asking for another." : "The code couldn't be sent. Try again shortly." }, 429);
    return json({ sent: true, hint: mask(a.email) });
  }

  if (action === "verify") {
    const code = String(b.code || "").replace(/\D/g, "");
    const a = id ? await account(db, id) : null;
    if (!a || !a.email) return json({ error: "That ID can't sign in yet." }, 400);
    if (locked(a)) return json({ error: `Too many tries. Wait ${LOCK_MIN} minutes and try again.` }, 429);
    if (code.length < 6) return json({ error: "Type the code from the email." }, 400);
    const { data, error } = await pub().auth.verifyOtp({ email: a.email, token: code, type: "email" });
    if (error || !data.session) { await fail(db, a); return json({ error: "That code didn't match or has expired. Ask for a new one." }, 401); }
    await ok(db, id);
    return json({ verified: true, password_set: a.password_set, session: session(data.session) });
  }

  if (action === "set_password") {
    const pw = String(b.password || "");
    const token = String(b.access_token || "");
    const a = id ? await account(db, id) : null;
    if (!a || !a.auth_user_id) return json({ error: "That ID can't sign in yet." }, 400);
    const { data: u } = await db.auth.getUser(token);
    if (!u?.user || u.user.id !== a.auth_user_id) return json({ error: "Your code sign-in expired. Start again." }, 401);
    if (pw.length < MIN_PW) return json({ error: `Use at least ${MIN_PW} characters.` }, 400);
    if (/^1839$/.test(pw) || pw.toUpperCase() === id) return json({ error: "Pick a password of your own, not 1839 or your ID." }, 400);
    const { error } = await db.auth.admin.updateUserById(a.auth_user_id, { password: pw });
    if (error) return json({ error: "The password couldn't be saved. Try a longer one." }, 400);
    await ok(db, id, { password_set: true, password_set_at: new Date().toISOString() });
    return json({ saved: true });
  }

  if (action === "login") {
    const pw = String(b.password || "");
    const a = id ? await account(db, id) : null;
    if (!a || !a.active || !a.email) return json({ error: "ID or password didn't match." }, 401);
    if (locked(a)) return json({ error: `Too many tries. Wait ${LOCK_MIN} minutes and try again.` }, 429);
    if (!a.password_set) return json({ error: "First time here? Use the email code to set your password.", first_time: true }, 401);
    const { data, error } = await pub().auth.signInWithPassword({ email: a.email, password: pw });
    if (error || !data.session) { await fail(db, a); return json({ error: "ID or password didn't match." }, 401); }
    await ok(db, id);
    return json({ signed_in: true, session: session(data.session) });
  }

  return json({ error: "Unknown action." }, 400);
});
