"use client";

import { useState, useEffect, useRef, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Drawer } from "vaul";
import {
  Mic,
  Volume2,
  RotateCcw,
  Play,
  Pause,
  ArrowLeft,
  CheckCircle,
  AlertCircle,
  BookOpen,
  FileText,
  X
} from "lucide-react";

function PracticeContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  // URL Query Parameters
  const topic = searchParams.get("topic") || "Default Topic";
  const mode = searchParams.get("mode") || "topics";
  const lang = searchParams.get("lang") || "en";

  // State Variables
  const [totalDuration, setTotalDuration] = useState(60); // In seconds, default 1:00
  const [timeRemaining, setTimeRemaining] = useState(60);
  const [isRecording, setIsRecording] = useState(false);
  const [recorderStatus, setRecorderStatus] = useState("Idle"); // Idle, Recording, Processing, Success, Error
  const [transcript, setTranscript] = useState("");
  const [vocabWordSpoken, setVocabWordSpoken] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [vocabularyData, setVocabularyData] = useState(null);
  const [sample, setSample] = useState([]);
  const [sampleLoading, setSampleLoading] = useState(true);

  // Mobile bottom-sheet state: which sheet is open + whether a fresh transcript is unseen (badge).
  const [activeSheet, setActiveSheet] = useState(null); // null | "sample" | "transcript"
  const [transcriptUnseen, setTranscriptUnseen] = useState(false);
  
  // Audio Refs
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const timerIntervalRef = useRef(null);
  const audioCtxRef = useRef(null);

  // Fetch Vocabulary details if in vocabulary mode
  useEffect(() => {
    if (mode === "vocabulary") {
      fetch("/data/vocabulary.json")
        .then((r) => r.json())
        .then((data) => setVocabularyData(data))
        .catch((err) => console.error("Failed to load vocabulary data in practice room:", err));
    }
  }, [mode]);

  // Generate a short sample speech for the topic via Cloudflare Workers AI proxy.
  // Silently hide the panel on any failure — never blocks the record flow.
  useEffect(() => {
    if (!topic || topic === "Default Topic") {
      setSampleLoading(false);
      return;
    }

    let cancelled = false;
    setSampleLoading(true);
    setSample([]);

    fetch("/api/sample", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ topic, lang }),
    })
      .then(async (res) => {
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || `status ${res.status}`);
        return data.sentences || [];
      })
      .then((list) => {
        if (!cancelled) setSample(Array.isArray(list) ? list : []);
      })
      .catch((err) => {
        console.error("Sample speech generation failed:", err);
        if (!cancelled) setSample([]);
      })
      .finally(() => {
        if (!cancelled) setSampleLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [topic, lang]);

  // Audio Context check for clunks/synthesized click sounds
  const playSound = (freq, duration, type = "sine") => {
    try {
      if (!audioCtxRef.current) {
        audioCtxRef.current = new (window.AudioContext || window.webkitAudioContext)();
      }
      const ctx = audioCtxRef.current;
      if (ctx.state === "suspended") {
        ctx.resume();
      }
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      
      osc.type = type;
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
      
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + duration + 0.05);
    } catch (e) {
      console.warn("Audio synthesis failed:", e);
    }
  };

  // Sync timeRemaining when totalDuration is adjusted (only if not recording)
  useEffect(() => {
    if (!isRecording && recorderStatus === "Idle") {
      setTimeRemaining(totalDuration);
    }
  }, [totalDuration, isRecording, recorderStatus]);

  // Handle countdown tick
  useEffect(() => {
    if (isRecording) {
      timerIntervalRef.current = setInterval(() => {
        setTimeRemaining((prev) => {
          if (prev <= 1) {
            stopRecording();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } else {
      clearInterval(timerIntervalRef.current);
    }

    return () => clearInterval(timerIntervalRef.current);
  }, [isRecording]);

  // Adjust Target Time Limits (+/- 30s)
  const adjustDuration = (amount) => {
    if (isRecording || recorderStatus === "Processing") return;
    playSound(400, 0.08, "triangle");
    const next = Math.max(30, totalDuration + amount); // Minimum 30 seconds
    // Set both in the same update so the ring never renders with a stale
    // timeRemaining/totalDuration mismatch (which caused the progress flicker).
    setTotalDuration(next);
    setTimeRemaining(next);
  };

  // Start Voice Capture & Recording
  const startRecording = async () => {
    try {
      playSound(520, 0.12, "sine");
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      audioChunksRef.current = [];
      setIsRecording(true);
      setRecorderStatus("Recording");
      setTranscript("");
      setVocabWordSpoken(false);
      setErrorMessage("");

      const options = { mimeType: "audio/webm" };
      if (!MediaRecorder.isTypeSupported("audio/webm")) {
        options.mimeType = "audio/mp4";
      }

      const recorder = new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      recorder.onstop = async () => {
        stream.getTracks().forEach((track) => track.stop());
        await transcribeAudio();
      };

      recorder.start();
    } catch (err) {
      console.error("Microphone access failed:", err);
      setRecorderStatus("Error");
      setErrorMessage("Microphone access denied or failed. Please allow access.");
    }
  };

  // Stop Recording
  const stopRecording = () => {
    if (!isRecording) return;
    playSound(380, 0.15, "sine");
    setIsRecording(false);
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      mediaRecorderRef.current.stop();
    }
  };

  // Reset states
  const resetTimer = () => {
    playSound(300, 0.1, "triangle");
    clearInterval(timerIntervalRef.current);
    setIsRecording(false);
    setRecorderStatus("Idle");
    setTimeRemaining(totalDuration);
    setTranscript("");
    setVocabWordSpoken(false);
    setErrorMessage("");
    audioChunksRef.current = [];
  };

  // Send audio to server-side proxy (/api/transcribe). API key stays on the server.
  const transcribeAudio = async () => {
    setRecorderStatus("Processing");
    const mimeType = mediaRecorderRef.current?.mimeType || "audio/webm";
    const audioBlob = new Blob(audioChunksRef.current, { type: mimeType });

    try {
      const formData = new FormData();
      const audioFile = new File([audioBlob], "recording.webm", { type: mimeType });
      formData.append("audio", audioFile);
      formData.append("lang", lang);

      const response = await fetch("/api/transcribe", {
        method: "POST",
        body: formData,
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data.error || `Transcription failed with status ${response.status}`);
      }

      const text = data.text || "";
      setTranscript(text);
      setRecorderStatus("Success");
      setTranscriptUnseen(true); // light up the mobile transcript badge

      if (mode === "vocabulary") {
        checkVocabularyMatch(text);
      }
    } catch (err) {
      console.error("Transcription failed:", err);
      setRecorderStatus("Error");
      setErrorMessage(err.message || "Failed to transcribe audio. Please try again.");
    }
  };

  const checkVocabularyMatch = (text) => {
    if (!topic) return;
    const cleanWord = topic.trim().toLowerCase();
    const cleanText = text.toLowerCase().replace(/[.,\/#!$%\^&\*;:{}=\-_`~()?]/g, "");
    const words = cleanText.split(/\s+/);

    const isMatch = words.some((w) => w === cleanWord) || cleanText.includes(cleanWord);
    if (isMatch) {
      setVocabWordSpoken(true);
    }
  };

  // Retry: re-send the already-recorded audio without forcing a new recording.
  // If the audio buffer is gone, the user must record again.
  const retryTranscription = () => {
    if (audioChunksRef.current.length === 0) {
      setErrorMessage("No recording to retry. Please record again.");
      return;
    }
    transcribeAudio();
  };

  // Format MM:SS
  const formatTime = (totalSeconds) => {
    const minutes = Math.floor(totalSeconds / 60).toString().padStart(2, "0");
    const secs = (totalSeconds % 60).toString().padStart(2, "0");
    return `${minutes}:${secs}`;
  };

  // SVG Progress Ring calculations
  const radius = 120;
  const strokeWidth = 10;
  const circumference = 2 * Math.PI * radius; // 754
  const strokeDashoffset = circumference - (circumference * timeRemaining) / totalDuration;

  // Retrieve vocabulary meta if applicable
  const wordInfo = vocabularyData && vocabularyData[lang] ? vocabularyData[lang].map[topic] : null;

  // Shared content blocks — rendered both in the desktop panels and the mobile bottom sheets.
  const sampleInner = sampleLoading ? (
    <div className="flex flex-col gap-4">
      {["w-full", "w-10/12", "w-11/12", "w-9/12", "w-10/12"].map((w, i) => (
        <div key={i} className={`h-5 ${w} rounded-full bg-indigo-100 animate-pulse`}></div>
      ))}
    </div>
  ) : (
    <ul className="flex flex-col gap-3.5">
      {sample.map((s, i) => (
        <li
          key={i}
          className="text-lg md:text-xl text-slate-800 font-medium leading-relaxed font-serif pl-4 border-l-2 border-indigo-200"
        >
          {s}
        </li>
      ))}
    </ul>
  );

  const transcriptInner = (
    <>
      <div className="bg-slate-50 border border-slate-200/50 rounded-2xl p-5 min-h-[100px] max-h-[40vh] lg:max-h-[160px] overflow-y-auto text-left">
        {transcript ? (
          <p className="text-sm text-slate-700 leading-relaxed font-semibold">{transcript}</p>
        ) : (
          <p className="text-sm text-slate-400 italic font-medium">
            {recorderStatus === "Processing" ? "Transcribing speech using AI..." : "Press the play button to start recording. Your transcript appears here when finished."}
          </p>
        )}
      </div>

      {vocabWordSpoken && (
        <div className="flex items-center gap-2.5 text-emerald-700 text-xs font-semibold bg-emerald-50 border border-emerald-100 p-3.5 rounded-xl mt-4 animate-fade-in-up">
          <CheckCircle className="w-4.5 h-4.5 shrink-0 text-emerald-600" />
          <span>Vocabulary word `<strong>{topic}</strong>` spoken successfully!</span>
        </div>
      )}

      {recorderStatus === "Error" && (
        <div className="flex flex-col gap-3 text-rose-600 text-xs font-semibold bg-rose-50 border border-rose-100 p-3.5 rounded-xl mt-4 animate-fade-in-up">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4.5 h-4.5 shrink-0 text-rose-600" />
            <span>{errorMessage}</span>
          </div>
          {audioChunksRef.current.length > 0 && (
            <button
              onClick={retryTranscription}
              className="self-start flex items-center gap-1.5 bg-rose-600 text-white py-2 px-4 rounded-full hover:bg-rose-700 transition duration-150 active:scale-95 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Try transcribing again</span>
            </button>
          )}
        </div>
      )}
    </>
  );

  const transcriptStatusNote =
    recorderStatus === "Recording" ? <span className="text-xs text-rose-500 animate-pulse font-semibold">Recording live...</span> :
    recorderStatus === "Processing" ? <span className="text-xs text-indigo-500 animate-pulse font-semibold">Processing...</span> : null;

  const sampleAvailable = sampleLoading || sample.length > 0;

  return (
    <div className="min-h-[100dvh] lg:h-[100dvh] lg:overflow-hidden text-slate-800 font-sans flex flex-col py-6 px-6 md:px-12 relative overflow-x-hidden">
      {/* Top Header bar */}
      <header className="flex justify-between items-center w-full max-w-7xl mx-auto mb-5 shrink-0 z-10">
        <button
          onClick={() => {
            playSound(350, 0.08, "triangle");
            router.push("/");
          }}
          className="flex items-center gap-2 font-bold text-sm text-slate-600 hover:text-slate-900 transition duration-150 py-2.5 px-5 rounded-full bg-white border border-slate-200/50 shadow-sm cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back</span>
        </button>

        <div className="flex items-center gap-4">
          <span className="hidden sm:inline font-bold text-slate-500/80 text-xs italic tracking-wider uppercase select-none">
            Baby steps to the Mic
          </span>
        </div>
      </header>

      {/* Main: two-column on desktop (left = topic + sample speech, right = timer + record + transcript).
          Desktop locks to viewport height with internal scroll; mobile stacks and scrolls the page. */}
      <main className="flex-grow w-full max-w-7xl mx-auto z-10 grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12 lg:min-h-0 lg:items-stretch pb-28 lg:pb-0">

        {/* LEFT COLUMN — topic + sample speech (scrolls internally on desktop) */}
        <div className="flex flex-col lg:min-h-0 lg:overflow-y-auto lg:pr-2">
          {/* Topic header — mobile: gradient card (V2 Card Stack). Desktop: plain heading. */}
          <div className="mb-6 lg:bg-transparent lg:p-0 lg:shadow-none rounded-[2rem] p-6 shadow-lg shadow-indigo-600/20 bg-gradient-to-br from-indigo-500 to-indigo-700 lg:bg-none">
            <span className="block text-[10px] font-bold uppercase tracking-widest text-indigo-200 lg:text-slate-400 mb-2">TOPIC</span>
            <h1 className="text-2xl md:text-4xl xl:text-5xl font-extrabold font-serif tracking-tight text-white lg:text-slate-900 leading-tight">
              {topic}
            </h1>
          </div>

          {/* Vocabulary details (vocab mode only) */}
          {mode === "vocabulary" && wordInfo && (
            <div className="w-full bg-white border border-slate-200/60 rounded-[2rem] p-6 mb-5 shadow-xs animate-fade-in-up">
              <div className="flex items-center gap-3 mb-2">
                <span className="text-xs font-bold text-indigo-600 uppercase tracking-wider">{wordInfo.pos}</span>
                <span className="text-xs font-semibold text-slate-400">Target Word Details</span>
              </div>
              <p className="text-base text-slate-700 font-semibold mb-4">{wordInfo.def}</p>
              <div className="border-t border-slate-100 pt-4 flex flex-col gap-3">
                <div>
                  <span className="block font-bold text-pink-600 uppercase text-[9px] tracking-wider mb-0.5">Speaking Angle</span>
                  <p className="text-xs text-slate-600 font-medium">{wordInfo.angle}</p>
                </div>
                <div>
                  <span className="block font-bold text-slate-400 uppercase text-[9px] tracking-wider mb-0.5">Example Sentence</span>
                  <p className="text-xs italic text-slate-500 font-medium font-serif">"{wordInfo.sentence}"</p>
                </div>
              </div>
            </div>
          )}

          {/* AI sample speech — desktop only; mobile shows it in a bottom sheet.
              Hidden silently on failure so it never blocks the record flow. */}
          {sampleAvailable && (
            <div className="hidden lg:block w-full bg-indigo-50/60 border border-indigo-100 rounded-[2rem] p-6 animate-fade-in-up">
              <div className="flex items-center justify-between mb-4">
                <span className="inline-block bg-indigo-600 text-white font-bold text-[10px] tracking-wider uppercase px-2 py-0.5 rounded-full">
                  Sample speech
                </span>
                <span className="text-[11px] font-medium text-slate-400">Read it aloud, then make it yours</span>
              </div>
              {sampleInner}
            </div>
          )}
        </div>

        {/* RIGHT COLUMN — timer + record controls + transcript (fixed, no page scroll).
            Mobile (V2 Card Stack): timer + controls live inside a white card. Desktop: bare column. */}
        <div className="flex flex-col items-center justify-center lg:min-h-0 gap-6 bg-white border border-slate-200/60 rounded-[2rem] p-6 shadow-sm lg:bg-transparent lg:border-0 lg:rounded-none lg:p-0 lg:shadow-none">

          {/* Circular Progress Timer */}
          <div className="relative w-[240px] h-[240px] xl:w-[260px] xl:h-[260px] flex items-center justify-center shrink-0">
            <svg className="absolute top-0 left-0 w-full h-full transform -rotate-90" viewBox="0 0 280 280">
              <circle cx="140" cy="140" r={radius} fill="transparent" stroke="#e2e8f0" strokeWidth={strokeWidth} />
              <circle
                cx="140"
                cy="140"
                r={radius}
                fill="transparent"
                stroke="#6366f1"
                strokeWidth={strokeWidth}
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                strokeLinecap="round"
                className="ease-linear"
                style={{
                  transitionProperty: "stroke-dashoffset",
                  // Animate the sweep only while recording. When idle (e.g. adjusting the
                  // duration with ±0:30), snap instantly so there's no crawling delay.
                  transitionDuration: isRecording ? "1000ms" : "0ms",
                }}
              />
            </svg>

            <div className="z-10 flex flex-col items-center">
              <span className="text-5xl xl:text-6xl font-extrabold text-slate-800 font-mono tracking-tighter mb-3">
                {formatTime(timeRemaining)}
              </span>
              <div className="flex gap-2.5">
                <button
                  disabled={isRecording || recorderStatus === "Processing"}
                  onClick={() => adjustDuration(-30)}
                  className="py-1 px-3 border border-slate-300 hover:border-slate-400 text-slate-600 font-bold text-xs rounded-full hover:bg-slate-50 transition duration-150 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed select-none active:scale-95"
                >
                  -0:30
                </button>
                <button
                  disabled={isRecording || recorderStatus === "Processing"}
                  onClick={() => adjustDuration(30)}
                  className="py-1 px-3 border border-slate-300 hover:border-slate-400 text-slate-600 font-bold text-xs rounded-full hover:bg-slate-50 transition duration-150 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed select-none active:scale-95"
                >
                  +0:30
                </button>
              </div>
            </div>
          </div>

          {/* Record controls */}
          <div className="flex items-center gap-6 shrink-0">
            <button
              onClick={resetTimer}
              disabled={recorderStatus === "Processing"}
              className="w-12 h-12 flex items-center justify-center rounded-full bg-white border border-slate-200/80 shadow-md text-slate-500 hover:text-slate-800 transition duration-150 active:scale-95 disabled:opacity-40 cursor-pointer"
              title="Reset Timer"
            >
              <RotateCcw className="w-5 h-5" />
            </button>

            <button
              onClick={isRecording ? stopRecording : startRecording}
              disabled={recorderStatus === "Processing"}
              className={`w-18 h-18 flex items-center justify-center rounded-full text-white shadow-xl hover:scale-105 active:scale-95 transition-all duration-200 cursor-pointer disabled:opacity-40 ${
                isRecording
                  ? "bg-[#F43F5E] shadow-rose-500/25 animate-pulse"
                  : "bg-indigo-600 shadow-indigo-600/20"
              }`}
            >
              {isRecording ? <Pause className="w-7 h-7 fill-white" /> : <Play className="w-7 h-7 fill-white translate-x-0.5" />}
            </button>

            <div className="w-12 h-12 flex items-center justify-center">
              {isRecording && <Mic className="w-5 h-5 text-rose-500 animate-bounce" />}
              {recorderStatus === "Processing" && (
                <div className="w-5 h-5 rounded-full border-2 border-indigo-200 border-t-indigo-600 animate-spin"></div>
              )}
              {recorderStatus === "Success" && <CheckCircle className="w-6 h-6 text-emerald-500 animate-pop-in" />}
              {recorderStatus === "Error" && <AlertCircle className="w-6 h-6 text-rose-500 animate-pop-in" />}
            </div>
          </div>

          {/* Transcript — desktop only; mobile shows it in a bottom sheet */}
          <div className="hidden lg:block w-full max-w-xl bg-white border border-slate-200/60 rounded-[2rem] p-6 shadow-[0_20px_40px_-15px_rgba(0,0,0,0.02)]">
            <h3 className="font-bold text-slate-800 text-sm mb-3 border-b border-slate-100 pb-3 flex justify-between items-center">
              <span>Speech Transcription</span>
              {transcriptStatusNote}
            </h3>
            {transcriptInner}
          </div>
        </div>
      </main>

      {/* MOBILE bottom action bar — opens the sample speech / transcript sheets (hidden on desktop) */}
      <div className="lg:hidden fixed bottom-0 inset-x-0 z-40 flex gap-3 px-5 py-4 bg-white/90 backdrop-blur-md border-t border-slate-200">
        {sampleAvailable && (
          <button
            onClick={() => setActiveSheet("sample")}
            className="flex-1 flex items-center justify-center gap-2 py-3 rounded-2xl bg-indigo-50 text-indigo-700 font-bold text-sm border border-indigo-100 active:scale-[0.98] transition"
          >
            <BookOpen className="w-4 h-4" />
            <span>Sample speech</span>
          </button>
        )}
        <button
          onClick={() => { setActiveSheet("transcript"); setTranscriptUnseen(false); }}
          className="relative flex-1 flex items-center justify-center gap-2 py-3 rounded-2xl bg-slate-100 text-slate-700 font-bold text-sm border border-slate-200 active:scale-[0.98] transition"
        >
          <FileText className="w-4 h-4" />
          <span>Transcription</span>
          {transcriptUnseen && (
            <span className="absolute top-2 right-3 w-2.5 h-2.5 rounded-full bg-rose-500 ring-2 ring-white"></span>
          )}
        </button>
      </div>

      {/* MOBILE sheet — Sample speech */}
      <Drawer.Root open={activeSheet === "sample"} onOpenChange={(o) => !o && setActiveSheet(null)}>
        <Drawer.Portal>
          <Drawer.Overlay className="fixed inset-0 bg-slate-900/40 z-50 lg:hidden" />
          <Drawer.Content className="fixed bottom-0 inset-x-0 z-50 lg:hidden bg-white rounded-t-[2rem] max-h-[85vh] flex flex-col outline-none">
            <div className="mx-auto mt-3 mb-2 h-1.5 w-12 rounded-full bg-slate-200 shrink-0" />
            <div className="flex items-center justify-between px-6 pb-3 border-b border-slate-100 shrink-0">
              <Drawer.Title className="font-bold text-slate-800 text-base flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-indigo-600" /> Sample speech
              </Drawer.Title>
              <Drawer.Description className="sr-only">A short example speech for this topic to read aloud and imitate.</Drawer.Description>
              <button onClick={() => setActiveSheet(null)} className="text-slate-400 hover:text-slate-600 p-1.5 rounded-full hover:bg-slate-100">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="overflow-y-auto px-6 py-5">{sampleInner}</div>
          </Drawer.Content>
        </Drawer.Portal>
      </Drawer.Root>

      {/* MOBILE sheet — Transcription */}
      <Drawer.Root open={activeSheet === "transcript"} onOpenChange={(o) => !o && setActiveSheet(null)}>
        <Drawer.Portal>
          <Drawer.Overlay className="fixed inset-0 bg-slate-900/40 z-50 lg:hidden" />
          <Drawer.Content className="fixed bottom-0 inset-x-0 z-50 lg:hidden bg-white rounded-t-[2rem] max-h-[85vh] flex flex-col outline-none">
            <div className="mx-auto mt-3 mb-2 h-1.5 w-12 rounded-full bg-slate-200 shrink-0" />
            <div className="flex items-center justify-between px-6 pb-3 border-b border-slate-100 shrink-0">
              <Drawer.Title className="font-bold text-slate-800 text-base flex items-center gap-2">
                <FileText className="w-4 h-4 text-indigo-600" /> Speech Transcription
                {transcriptStatusNote}
              </Drawer.Title>
              <Drawer.Description className="sr-only">Your speech transcription result.</Drawer.Description>
              <button onClick={() => setActiveSheet(null)} className="text-slate-400 hover:text-slate-600 p-1.5 rounded-full hover:bg-slate-100">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="overflow-y-auto px-6 py-5">{transcriptInner}</div>
          </Drawer.Content>
        </Drawer.Portal>
      </Drawer.Root>

      {/* Footer bar */}
      <footer className="hidden lg:block w-full text-center text-xs text-slate-400 mt-4 shrink-0">
        <p>© Impromptu Speaking Practice. Powered by Cloudflare Workers AI</p>
      </footer>
    </div>
  );
}

export default function PracticePage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex flex-col justify-center items-center">
        <div className="w-12 h-12 rounded-full border-4 border-indigo-200 border-t-indigo-600 animate-spin"></div>
        <p className="mt-4 font-semibold text-slate-500">Loading practice room...</p>
      </div>
    }>
      <PracticeContent />
    </Suspense>
  );
}
