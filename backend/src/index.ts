// Cloudflare Worker: receives a bug photo from the app, asks Claude to identify it,
// and returns structured JSON. Keeps ANTHROPIC_API_KEY off the device.

interface Env {
  ANTHROPIC_API_KEY: string;
  MODEL?: string; // defaults below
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
  'access-control-allow-headers': 'content-type',
  'access-control-allow-methods': 'GET, POST, OPTIONS',
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', ...CORS } });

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
