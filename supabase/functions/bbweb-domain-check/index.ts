import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const ALLOWED_ORIGINS = new Set([
  "https://bisabikinweb.site",
  "https://www.bisabikinweb.site",
]);

const HOSTINGER_URL = "https://developers.hostinger.com/api/domains/v1/availability";
const ALLOWED_TLDS = new Set(["com", "id", "co.id", "net", "org", "site", "online", "store", "web.id"]);

function cors(origin: string | null) {
  const allowed = origin && ALLOWED_ORIGINS.has(origin) ? origin : "https://bisabikinweb.site";
  return {
    "Access-Control-Allow-Origin": allowed,
    "Access-Control-Allow-Headers": "content-type, apikey, authorization",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Max-Age": "86400",
    "Vary": "Origin",
    "Cache-Control": "no-store",
    "Content-Type": "application/json; charset=utf-8",
  };
}

function reply(data: unknown, status = 200, origin: string | null = null) {
  return new Response(JSON.stringify(data), { status, headers: cors(origin) });
}

function clean(value: unknown, max = 300) {
  return String(value ?? "").replace(/[\x00-\x1F\x7F]/g, "").trim().slice(0, max);
}

function fail(message: string, status = 400): never {
  throw Object.assign(new Error(message), { status });
}

function parseDomain(input: unknown) {
  const raw = clean(input, 253).toLowerCase().replace(/^https?:\/\//, "").replace(/^www\./, "").split(/[/?#]/)[0];
  const match = raw.match(/^([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)\.([a-z0-9.-]+)$/);
  if (!match) fail("Masukkan domain lengkap, contoh namabisnis.com.");
  const name = match[1];
  const tld = match[2];
  if (!ALLOWED_TLDS.has(tld)) fail("Ekstensi domain ini belum tersedia di pemeriksaan otomatis.");
  if (name.length < 2 || name.length > 63 || name.startsWith("-") || name.endsWith("-")) fail("Nama domain tidak valid.");
  return { name, tld, fqdn: name + "." + tld };
}

async function checkHostinger(domain: { name: string; tld: string; fqdn: string }) {
  const token = Deno.env.get("HOSTINGER_API_TOKEN") || "";
  if (!token) fail("Layanan pengecekan domain belum dikonfigurasi. Hubungi admin.", 503);

  const response = await fetch(HOSTINGER_URL, {
    method: "POST",
    headers: {
      "Authorization": "Bearer " + token,
      "Accept": "application/json",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ domain: domain.name, tlds: [domain.tld], with_alternatives: false }),
    signal: AbortSignal.timeout(12000),
  });

  const raw = await response.text();
  let payload: any = null;
  try { payload = raw ? JSON.parse(raw) : null; } catch { payload = null; }

  if (!response.ok) {
    console.error("Hostinger availability request failed", response.status);
    if (response.status === 401 || response.status === 403) fail("Token Hostinger ditolak. Admin perlu memeriksa API token dan izinnya.", 502);
    if (response.status === 429) fail("Pengecekan terlalu sering. Tunggu sebentar lalu coba lagi.", 429);
    fail("Hostinger belum dapat memeriksa domain saat ini. Coba beberapa saat lagi.", 502);
  }

  const rows = Array.isArray(payload) ? payload : Array.isArray(payload?.data) ? payload.data : Array.isArray(payload?.results) ? payload.results : [];
  const row = rows.find((item: any) => {
    const candidate = String(item?.domain ?? item?.fqdn ?? item?.name ?? "").toLowerCase();
    return !candidate || candidate === domain.fqdn || candidate === domain.name;
  }) ?? rows[0];

  if (!row) fail("Hostinger tidak mengembalikan status domain yang dapat dikenali. Coba lagi.", 502);

  const rawStatus = String(row?.status ?? row?.availability ?? row?.state ?? "").toLowerCase();
  const boolAvailable = typeof row?.available === "boolean" ? row.available
    : typeof row?.is_available === "boolean" ? row.is_available
    : typeof row?.isAvailable === "boolean" ? row.isAvailable
    : null;

  let status: "available" | "unavailable" | "unknown" = "unknown";
  if (boolAvailable !== null) status = boolAvailable ? "available" : "unavailable";
  else if (["available", "free", "active_available"].includes(rawStatus)) status = "available";
  else if (["unavailable", "taken", "registered", "not_available", "unavailable_domain"].includes(rawStatus)) status = "unavailable";

  if (status === "unknown") {
    console.error("Hostinger response shape not recognized for availability check");
    fail("Status domain belum bisa dipastikan oleh Hostinger. Coba lagi atau hubungi admin.", 502);
  }

  return { domain: domain.fqdn, status };
}

async function saveLead(body: any, domain: string) {
  const supabaseUrl = Deno.env.get("SUPABASE_URL") || "";
  const modern = Deno.env.get("SUPABASE_SECRET_KEYS") || "";
  let serviceKey = "";
  if (modern) {
    try {
      const keys = JSON.parse(modern);
      const candidate = keys?.default || Object.values(keys || {})[0];
      if (typeof candidate === "string") serviceKey = candidate;
    } catch {}
  }
  serviceKey = serviceKey || Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || Deno.env.get("SUPABASE_SECRET_KEY") || "";
  if (!supabaseUrl || !serviceKey) fail("Penyimpanan formulir belum tersedia. Coba lagi nanti.", 503);

  const name = clean(body?.name, 120);
  const company = clean(body?.company, 160);
  const phone = clean(body?.phone, 40).replace(/[^0-9+]/g, "");
  const email = clean(body?.email, 160).toLowerCase();
  const requestType = clean(body?.request_type, 80);
  const notes = clean(body?.notes, 1200);

  if (name.length < 2) fail("Nama minimal 2 karakter.");
  if (phone.replace(/\D/g, "").length < 8) fail("Nomor WhatsApp belum valid.");
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) fail("Format email belum valid.");
  if (!["Domain saja", "Domain + Website"].includes(requestType)) fail("Pilih kebutuhan domain yang sesuai.");

  const record = {
    name,
    company,
    phone,
    email,
    website_type: requestType,
    budget: "",
    domain_status: "available",
    features: domain,
    reference_url: "",
    message: ["Permintaan melalui Domain Checker", "Domain: " + domain, notes ? "Catatan: " + notes : ""].filter(Boolean).join("\n"),
    status: "new",
    source: "website",
  };

  const response = await fetch(supabaseUrl + "/rest/v1/bbweb_leads", {
    method: "POST",
    headers: {
      "apikey": serviceKey,
      ...(serviceKey.startsWith("sb_secret_") ? {} : { "Authorization": "Bearer " + serviceKey }),
      "Content-Type": "application/json",
      "Prefer": "return=minimal",
    },
    body: JSON.stringify(record),
    signal: AbortSignal.timeout(10000),
  });

  if (!response.ok) {
    const detail = await response.text();
    console.error("Domain lead insert failed", response.status, detail.slice(0, 250));
    fail("Data belum berhasil disimpan. Silakan coba lagi.", 503);
  }
}

Deno.serve(async (req: Request) => {
  const origin = req.headers.get("origin");
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors(origin) });
  if (req.method !== "POST") return reply({ ok: false, message: "Method tidak didukung." }, 405, origin);
  if (origin && !ALLOWED_ORIGINS.has(origin)) return reply({ ok: false, message: "Origin tidak diizinkan." }, 403, origin);

  try {
    const body = await req.json();
    const action = clean(body?.action, 30);
    const domain = parseDomain(body?.domain);

    if (action === "check") {
      const result = await checkHostinger(domain);
      return reply({ ok: true, ...result }, 200, origin);
    }

    if (action === "submit_lead") {
      const result = await checkHostinger(domain);
      if (result.status !== "available") {
        return reply({ ok: false, ...result, message: "Domain sudah tidak tersedia. Silakan pilih nama domain lain." }, 409, origin);
      }
      await saveLead(body, result.domain);
      return reply({ ok: true, ...result, message: "Permintaan berhasil dikirim. Tim BisaBikinWeb akan menghubungi kamu." }, 200, origin);
    }

    return reply({ ok: false, message: "Aksi tidak dikenali." }, 400, origin);
  } catch (error) {
    const status = Number((error as any)?.status) || 500;
    const message = status < 500 ? String((error as Error).message) : String((error as Error).message || "Terjadi gangguan.");
    if (status >= 500) console.error("bbweb-domain-check error", message);
    return reply({ ok: false, message }, status, origin);
  }
});
