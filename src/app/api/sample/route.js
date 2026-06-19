// Server-side Cloudflare Workers AI proxy. Generates a short sample speech for a topic
// so users who aren't fluent can read and imitate it. Keeps CF creds off the client.

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const CF_MODEL = "@cf/meta/llama-3.3-70b-instruct-fp8-fast";

// Map app lang codes to full names so the model writes in the right language.
const LANG_NAMES = {
  en: "English", es: "Spanish", fr: "French", de: "German", zh: "Chinese",
  it: "Italian", ar: "Arabic", pt: "Portuguese", ko: "Korean", ja: "Japanese",
  th: "Thai", ur: "Urdu",
};

// Split the model's prose into clean sentences for line-by-line rendering.
function splitSentences(raw) {
  if (!raw) return [];
  return String(raw)
    .replace(/\s+/g, " ")
    .trim()
    // strip any leading "Here is a sample speech:" style preamble before the first real sentence
    .replace(/^[^.!?]*?:\s*/, (m) => (m.length < 60 ? "" : m))
    .match(/[^.!?]+[.!?]+/g)
    ?.map((s) => s.trim())
    .filter((s) => s.length >= 3)
    .slice(0, 8) || [];
}

export async function POST(request) {
  const accountId = process.env.CF_ACCOUNT_ID;
  const apiToken = process.env.CF_API_TOKEN;
  if (!accountId || !apiToken) {
    return Response.json(
      { error: "Cloudflare Workers AI is not configured. Set CF_ACCOUNT_ID and CF_API_TOKEN in .env.local." },
      { status: 500 }
    );
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const topic = (body?.topic || "").toString().trim();
  if (!topic) {
    return Response.json({ error: "Missing 'topic'." }, { status: 400 });
  }
  const langCode = (body?.lang || "en").toString();
  const langName = LANG_NAMES[langCode] || "English";

  const systemPrompt =
    `You write a short sample impromptu speech that a language learner can read aloud and imitate. ` +
    `Given a topic, write 3 to 4 short, natural, easy-to-speak sentences in ${langName}: ` +
    `an opening hook, one or two points, and a brief closing. ` +
    `Use simple everyday words. Write only the speech itself as plain prose — ` +
    `no title, no preamble, no numbering, no quotation marks.`;

  try {
    const cfResponse = await fetch(
      `https://api.cloudflare.com/client/v4/accounts/${accountId}/ai/run/${CF_MODEL}`,
      {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${apiToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: `Topic: ${topic}` },
          ],
          max_tokens: 400,
          temperature: 0.7,
        }),
      }
    );

    if (!cfResponse.ok) {
      const errData = await cfResponse.json().catch(() => ({}));
      const msg = errData?.errors?.[0]?.message || `Cloudflare AI failed with status ${cfResponse.status}`;
      return Response.json({ error: msg }, { status: 502 });
    }

    const data = await cfResponse.json();
    const sentences = splitSentences(data?.result?.response);
    if (sentences.length === 0) {
      return Response.json({ error: "No sample speech generated." }, { status: 502 });
    }

    return Response.json({ sentences });
  } catch (err) {
    return Response.json({ error: err.message || "Unexpected error generating sample speech." }, { status: 500 });
  }
}
