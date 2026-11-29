import "./lib/error-capture";

import { BUSINESS, normalizeIsraeliPhone } from "./lib/config";
import { consumeLastCapturedError } from "./lib/error-capture";
import { renderErrorPage } from "./lib/error-page";

type ServerEntry = {
  fetch: (request: Request, env: unknown, ctx: unknown) => Promise<Response> | Response;
};

let serverEntryPromise: Promise<ServerEntry> | undefined;

async function getServerEntry(): Promise<ServerEntry> {
  if (!serverEntryPromise) {
    serverEntryPromise = import("@tanstack/react-start/server-entry").then(
      (m) => (m.default ?? m) as ServerEntry,
    );
  }
  return serverEntryPromise;
}

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
    },
  });
}

function isSupabaseServerConfigured(): boolean {
  return Boolean(process.env["SUPABASE_URL"] && process.env["SUPABASE_SERVICE_ROLE_KEY"]);
}

async function handleCustomerRegister(request: Request): Promise<Response> {
  if (request.method !== "POST") return json({ ok: false, error: "METHOD_NOT_ALLOWED" }, 405);

  let body: { full_name?: unknown; phone?: unknown; language?: unknown };
  try {
    body = (await request.json()) as { full_name?: unknown; phone?: unknown; language?: unknown };
  } catch {
    return json({ ok: false, error: "INVALID_JSON" }, 400);
  }

  const fullName = String(body.full_name ?? "").trim();
  const cleanPhone = normalizeIsraeliPhone(String(body.phone ?? ""));
  const language = body.language === "he" ? "he" : "ar";

  if (fullName.length < 2 || fullName.length > 80) {
    return json({ ok: false, error: "INVALID_NAME" }, 400);
  }
  if (!/^05\d{8}$/.test(cleanPhone)) {
    return json({ ok: false, error: "INVALID_PHONE" }, 400);
  }

  if (!isSupabaseServerConfigured()) {
    return json({ ok: false, configured: false });
  }

  try {
    const { supabaseAdmin } = await import("./integrations/supabase/client.server");
    const intlPhone = `+972${cleanPhone.slice(1)}`;

    const { data: existingList, error: findErr } = await supabaseAdmin
      .from("customers")
      .select("*")
      .in("phone", [cleanPhone, intlPhone])
      .limit(1);

    if (findErr) {
      if (/invalid api key|jwt|fetch failed/i.test(findErr.message)) {
        return json({ ok: false, configured: false });
      }
      return json({ ok: false, configured: true, error: findErr.message }, 500);
    }

    const existing = existingList?.[0];
    if (existing) {
      const { data: updated, error: updErr } = await supabaseAdmin
        .from("customers")
        .update({ full_name: fullName, language })
        .eq("id", existing.id)
        .select("*")
        .single();

      if (updErr) {
        return json({ ok: false, configured: true, error: updErr.message }, 500);
      }

      return json({
        ok: true,
        configured: true,
        isNew: false,
        customer: {
          ...updated,
          threshold: BUSINESS.vipThreshold,
        },
      });
    }

    const { data: inserted, error: insErr } = await supabaseAdmin
      .from("customers")
      .insert({
        full_name: fullName,
        phone: cleanPhone,
        language,
        completed_visits: 0,
        rewards_redeemed: 0,
      })
      .select("*")
      .single();

    if (insErr) {
      return json({ ok: false, configured: true, error: insErr.message }, 500);
    }

    return json({
      ok: true,
      configured: true,
      isNew: true,
      customer: {
        ...inserted,
        threshold: BUSINESS.vipThreshold,
      },
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "REGISTER_ERROR";
    if (/invalid api key|jwt|fetch failed/i.test(msg)) {
      return json({ ok: false, configured: false });
    }
    return json({ ok: false, configured: true, error: msg }, 500);
  }
}

async function handleVipLookup(request: Request): Promise<Response> {
  if (request.method !== "POST") return json({ ok: false, error: "METHOD_NOT_ALLOWED" }, 405);

  let body: { phone?: unknown; member_no?: unknown };
  try {
    body = (await request.json()) as { phone?: unknown; member_no?: unknown };
  } catch {
    return json({ ok: false, error: "INVALID_JSON" }, 400);
  }

  const cleanPhone = normalizeIsraeliPhone(String(body.phone ?? ""));
  if (!/^05\d{8}$/.test(cleanPhone)) {
    return json({ ok: false, error: "INVALID_PHONE" }, 400);
  }

  if (!isSupabaseServerConfigured()) {
    return json({ ok: false, configured: false });
  }

  try {
    const { supabaseAdmin } = await import("./integrations/supabase/client.server");
    const intlPhone = `+972${cleanPhone.slice(1)}`;
    const memberNo = Number(body.member_no);

    let query = supabaseAdmin.from("customers").select("*").in("phone", [cleanPhone, intlPhone]);

    if (Number.isFinite(memberNo) && memberNo > 0) {
      query = query.eq("member_no", memberNo);
    }

    const { data, error } = await query.limit(1);
    if (error) {
      if (/invalid api key|jwt|fetch failed/i.test(error.message)) {
        return json({ ok: false, configured: false });
      }
      return json({ ok: false, configured: true, error: error.message }, 500);
    }

    const cust = data?.[0] ?? null;
    return json({
      ok: true,
      configured: true,
      customer: cust ? { ...cust, threshold: BUSINESS.vipThreshold } : null,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "LOOKUP_ERROR";
    if (/invalid api key|jwt|fetch failed/i.test(msg)) {
      return json({ ok: false, configured: false });
    }
    return json({ ok: false, configured: true, error: msg }, 500);
  }
}

// h3 swallows in-handler throws into a normal 500 Response with body
// {"unhandled":true,"message":"HTTPError"} — try/catch alone never fires for those.
async function normalizeCatastrophicSsrResponse(response: Response): Promise<Response> {
  if (response.status < 500) return response;
  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) return response;

  const body = await response.clone().text();
  if (!isH3SwallowedErrorBody(body)) return response;

  console.error(consumeLastCapturedError() ?? new Error(`h3 swallowed SSR error: ${body}`));
  return new Response(renderErrorPage(), {
    status: 500,
    headers: { "content-type": "text/html; charset=utf-8" },
  });
}

function isH3SwallowedErrorBody(body: string): boolean {
  try {
    const payload = JSON.parse(body) as { unhandled?: unknown; message?: unknown };
    return payload.unhandled === true && payload.message === "HTTPError";
  } catch {
    return false;
  }
}

// Hosting compresses every response at the edge. Never compress a body (gzip, brotli,
// CompressionStream) or set content-encoding here or in a server route: the body gets encoded
// twice and renders garbled.
export default {
  async fetch(request: Request, env: unknown, ctx: unknown) {
    try {
      const url = new URL(request.url);
      if (url.pathname === "/api/customer-register") {
        return await handleCustomerRegister(request);
      }
      if (url.pathname === "/api/vip-lookup") {
        return await handleVipLookup(request);
      }
      const handler = await getServerEntry();
      const response = await handler.fetch(request, env, ctx);
      return await normalizeCatastrophicSsrResponse(response);
    } catch (error) {
      console.error(error);
      return new Response(renderErrorPage(), {
        status: 500,
        headers: { "content-type": "text/html; charset=utf-8" },
      });
    }
  },
};
