// Cloudflare Worker: receives a bug photo from the app, asks Claude to identify it,
// and returns structured JSON. Keeps ANTHROPIC_API_KEY off the device.

// Minimal KV typing (avoids pulling in @cloudflare/workers-types).
interface KV {
  get(key: string): Promise<string | null>;
  put(key: string, value: string, opts?: { expirationTtl?: number }): Promise<void>;
}

interface Env {
  ANTHROPIC_API_KEY: string;
  LIMITS: KV; // scan counters, see wrangler.toml
  MODEL?: string; // defaults below
  // Daily scan caps (strings, because Worker vars are strings). These bound your spend.
  LIMIT_PER_DEVICE?: string;
  LIMIT_PER_IP?: string;
  LIMIT_GLOBAL?: string;
}

const SYSTEM = `You identify insects, arachnids and other terrestrial arthropods ("bugs") from photos for a fun field-guide app.
Respond with ONLY a JSON object, no prose, matching exactly:
{
  "isBug": boolean,            // false if the photo has no bug
  "confidence": number,        // 0..1 honest confidence in the species ID
  "commonName": string,
  "scientificName": string,    // best species, or genus if species is unclear
  "group": string,             // e.g. "Beetle", "Butterfly", "Spider"
  "habitat": string,
  "region": string,            // where in the world it lives
  "diet": string,
  "size": string,              // typical adult size, metric and imperial
  "danger": "harmless" | "mild" | "caution" | "dangerous",
  "funFacts": string[],        // 3 short, accurate, kid-friendly facts
  "notes": string              // if unsure or not a bug, say why; else ""
}
If isBug is false, fill the other string fields with "" and funFacts with [].
Never guess confidently: lower "confidence" when the photo is blurry or similar species look alike.`;

const DEFAULT_MODEL = 'claude-sonnet-5-5';

const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-headers': 'content-type, x-device-id',
  'access-control-allow-methods': 'GET, POST, OPTIONS',
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', ...CORS } });

/**
 * Daily scan caps per device, per IP and for the whole app (UTC day).
 * The global cap is the real cost ceiling: worst-case daily spend = LIMIT_GLOBAL x cost per scan.
 * KV is not atomic, so counts are approximate under heavy concurrency, which is fine for a cost cap.
 * If counters cannot be read or written we refuse the scan rather than risk unlimited spend.
 */
async function checkAndCount(req: Request, env: Env): Promise<Response | null> {
  if (!env.LIMITS) return json({ error: 'limits_unavailable', message: 'Scanning is temporarily unavailable.' }, 503);
  const day = new Date().toISOString().slice(0, 10);
  const device = (req.headers.get('x-device-id') ?? '').replace(/[^\w-]/g, '').slice(0, 64) || 'unknown';
  const ip = req.headers.get('cf-connecting-ip') ?? 'unknown';
  const num = (v: string | undefined, d: number) => (Number.isFinite(Number(v)) && v ? Number(v) : d);
  const buckets = [
    { key: `${day}:d:${device}`, max: num(env.LIMIT_PER_DEVICE, 10), msg: "You've used today's free scans. Come back tomorrow!" },
    { key: `${day}:i:${ip}`, max: num(env.LIMIT_PER_IP, 30), msg: "You've used today's free scans. Come back tomorrow!" },
    { key: `${day}:global`, max: num(env.LIMIT_GLOBAL, 300), msg: 'Bugsopedia is very busy today. Please try again tomorrow!' },
  ];
  try {
    const counts = await Promise.all(buckets.map(async (b) => Number((await env.LIMITS.get(b.key)) ?? 0)));
    const over = buckets.findIndex((b, i) => counts[i] >= b.max);
    if (over >= 0) return json({ error: 'rate_limited', message: buckets[over].msg }, 429);
    await Promise.all(buckets.map((b, i) => env.LIMITS.put(b.key, String(counts[i] + 1), { expirationTtl: 172800 })));
  } catch {
    return json({ error: 'limits_unavailable', message: 'Scanning is temporarily unavailable.' }, 503);
  }
  return null;
}

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const url = new URL(req.url);
    if (req.method === 'OPTIONS') return new Response(null, { headers: CORS });
    const model = env.MODEL ?? DEFAULT_MODEL;
    // Handy for checking which model is live: curl <worker-url>/health
    if (req.method === 'GET' && url.pathname === '/health') return json({ ok: true, model });
    if (req.method !== 'POST' || url.pathname !== '/identify') return json({ error: 'not found' }, 404);

    const { image, mediaType } = (await req.json().catch(() => ({}))) as { image?: string; mediaType?: string };
    if (!image || image.length > 7_000_000) return json({ error: 'missing or oversized image' }, 400);

    const blocked = await checkAndCount(req, env);
    if (blocked) return blocked;

    const upstream = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-api-key': env.ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model,
        max_tokens: 1024,
        system: SYSTEM,
        messages: [{
          role: 'user',
          content: [
            { type: 'image', source: { type: 'base64', media_type: mediaType ?? 'image/jpeg', data: image } },
            { type: 'text', text: 'Identify the bug in this photo.' },
          ],
        }],
      }),
    });
    if (!upstream.ok) return json({ error: 'identification service error' }, 502);

    const data = (await upstream.json()) as { content: { type: string; text?: string }[] };
    const text = data.content.find((c) => c.type === 'text')?.text ?? '';
    try {
      return json(JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1)));
    } catch {
      return json({ error: 'unreadable model response' }, 502);
    }
  },
};
