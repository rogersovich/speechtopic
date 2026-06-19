// Server-side Cloudflare Workers AI (Whisper) speech-to-text proxy.
// Keeps CF_ACCOUNT_ID / CF_API_TOKEN off the client. One call, no polling.
// Flow: receive audio FormData -> base64 -> POST to Whisper -> return transcript.

import { runCloudflareAI } from "@/lib/cloudflare";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const CF_MODEL = "@cf/openai/whisper-large-v3-turbo";

export async function POST(request) {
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

    const data = await runCloudflareAI(CF_MODEL, { audio: base64Audio, language: lang }, true);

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
      { status: isTimeout ? 504 : 502 }
    );
  }
}
