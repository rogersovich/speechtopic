// Server-side Cloudflare Workers AI (Whisper) speech-to-text proxy.
// Keeps CF_ACCOUNT_ID / CF_API_TOKEN off the client. One call, no polling.
// Flow: receive audio FormData -> base64 -> POST to Whisper -> return transcript.

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const CF_MODEL = "@cf/openai/whisper-large-v3-turbo";
const FETCH_TIMEOUT_MS = 60000; // Whisper runs the whole job in one request

// fetch with an abort timeout so a hung request can't block forever.
async function fetchWithTimeout(url, options = {}, timeoutMs = FETCH_TIMEOUT_MS) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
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

  let incoming;
  try {
    incoming = await request.formData();
  } catch {
    return Response.json({ error: "Invalid request body. Expected multipart/form-data." }, { status: 400 });
  }

  const audio = incoming.get("audio");
  if (!audio || typeof audio === "string") {
    return Response.json({ error: "Missing audio file in 'audio' field." }, { status: 400 });
  }

  const lang = (incoming.get("lang") || "en").toString();

  try {
    // Whisper expects base64-encoded audio in the JSON body.
    const bytes = Buffer.from(await audio.arrayBuffer());
    const base64Audio = bytes.toString("base64");

    const cfResponse = await fetchWithTimeout(
      `https://api.cloudflare.com/client/v4/accounts/${accountId}/ai/run/${CF_MODEL}`,
      {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${apiToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ audio: base64Audio, language: lang }),
      }
    );

    if (!cfResponse.ok) {
      const errData = await cfResponse.json().catch(() => ({}));
      const msg = errData?.errors?.[0]?.message || `Cloudflare Whisper failed with status ${cfResponse.status}`;
      console.error(`[transcribe] CF error: ${msg}`);
      return Response.json({ error: msg }, { status: 502 });
    }

    const data = await cfResponse.json();
    // Transcript lives in result.text (and result.transcription_info.text on newer models).
    const result = data?.result || {};
    const text = result.text || result.transcription_info?.text || "";

    if (!text) {
      console.warn("[transcribe] empty transcript from Whisper");
      return Response.json({ error: "No speech detected. Please try recording again." }, { status: 502 });
    }

    return Response.json({ text });
  } catch (err) {
    const isTimeout = err.name === "AbortError";
    console.error("[transcribe] error:", err);
    return Response.json(
      {
        error: isTimeout
          ? "Transcription is taking longer than expected. Please try recording again."
          : err.message || "Unexpected transcription error.",
      },
      { status: isTimeout ? 504 : 500 }
    );
  }
}
