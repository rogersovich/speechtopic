"use client";

import { useEffect, useRef, useState } from "react";
import { Mic, CheckCircle, AlertCircle } from "lucide-react";

export default function SpeechRecorder({ landedTopic, currentMode, vocabLang }) {
  const [isRecording, setIsRecording] = useState(false);
  const [recorderStatus, setRecorderStatus] = useState("Idle"); // Idle, Recording, Processing, Success, Error
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [transcript, setTranscript] = useState("");
  const [vocabWordSpoken, setVocabWordSpoken] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const timerIntervalRef = useRef(null);

  // Reset recorder states when a new topic is spun
  useEffect(() => {
    resetRecorderState();
  }, [landedTopic]);

  const resetRecorderState = () => {
    clearInterval(timerIntervalRef.current);
    setIsRecording(false);
    setRecorderStatus("Idle");
    setRecordSeconds(0);
    setTranscript("");
    setVocabWordSpoken(false);
    setErrorMessage("");
    audioChunksRef.current = [];
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      audioChunksRef.current = [];
      setRecordSeconds(0);
      setIsRecording(true);
      setRecorderStatus("Recording");
      setTranscript("");
      setVocabWordSpoken(false);
      setErrorMessage("");

      timerIntervalRef.current = setInterval(() => {
        setRecordSeconds((prev) => {
          if (prev >= 120) { // Limit to 2 minutes max
            stopRecording();
            return prev;
          }
          return prev + 1;
        });
      }, 1000);

      const options = { mimeType: "audio/webm" };
      if (!MediaRecorder.isTypeSupported("audio/webm")) {
        // Fallback for Safari/iOS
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
        await processAudioAndTranscribe();
      };

      recorder.start();
    } catch (err) {
      console.error("Microphone access failed:", err);
      setRecorderStatus("Error");
      setErrorMessage("Microphone access denied or failed. Please allow access.");
    }
  };

  const stopRecording = () => {
    if (!isRecording) return;
    setIsRecording(false);
    clearInterval(timerIntervalRef.current);
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      mediaRecorderRef.current.stop();
    }
  };

  const processAudioAndTranscribe = async () => {
    setRecorderStatus("Processing");
    
    // Fallback mime type check
    const mimeType = mediaRecorderRef.current?.mimeType || "audio/webm";
    const audioBlob = new Blob(audioChunksRef.current, { type: mimeType });

    try {
      if (typeof window === "undefined" || !window.puter) {
        throw new Error("Puter.js cloud SDK is not available.");
      }

      // Send recording file directly to free, unlimited Puter.js STT API
      const result = await window.puter.ai.speech2txt(audioBlob, {
        model: "gpt-4o-transcribe" // Premium OpenAI transcription
      });

      const text = result.text || result;
      setTranscript(text);
      setRecorderStatus("Success");

      if (currentMode === "vocabulary") {
        checkVocabularyMatch(text);
      }
    } catch (err) {
      console.error("Transcription via Puter.js failed:", err);
      setRecorderStatus("Error");
      setErrorMessage(err.message || "Failed to transcribe audio. Please try again.");
    }
  };

  const checkVocabularyMatch = (text) => {
    if (!landedTopic) return;
    const cleanWord = landedTopic.trim().toLowerCase();
    const cleanText = text.toLowerCase().replace(/[.,\/#!$%\^&\*;:{}=\-_`~()?]/g, "");
    const words = cleanText.split(/\s+/);

    const isMatch = words.some((w) => w === cleanWord) || cleanText.includes(cleanWord);
    if (isMatch) {
      setVocabWordSpoken(true);
    }
  };

  // Helper to format MM:SS
  const formatTime = (totalSeconds) => {
    const minutes = Math.floor(totalSeconds / 60).toString().padStart(2, "0");
    const secs = (totalSeconds % 60).toString().padStart(2, "0");
    return `${minutes}:${secs}`;
  };

  return (
    <div className="w-full bg-white border border-slate-200/60 rounded-[2.5rem] p-8 mt-6 shadow-[0_20px_40px_-15px_rgba(0,0,0,0.03)] flex flex-col gap-5">
      <div className="flex justify-between items-center pb-4 border-b border-slate-100">
        <h3 className="font-bold text-slate-800 text-base">Practice & Transcribe Speech</h3>
        <span className={`text-xs font-bold px-3 py-1 rounded-full transition-all duration-200 ${
          recorderStatus === "Recording" ? "bg-rose-100 text-rose-600 animate-pulse" :
          recorderStatus === "Processing" ? "bg-amber-100 text-amber-600" :
          recorderStatus === "Success" ? "bg-emerald-100 text-emerald-600" :
          recorderStatus === "Error" ? "bg-rose-100 text-rose-600" :
          "bg-slate-100 text-slate-500"
        }`}>
          {recorderStatus}
        </span>
      </div>

      <div className="flex items-center gap-4">
        {/* Record Button */}
        <button
          onClick={isRecording ? stopRecording : startRecording}
          disabled={recorderStatus === "Processing"}
          className={`flex items-center gap-2.5 py-3 px-6 rounded-full font-bold text-sm transition-all duration-200 border select-none ${
            isRecording 
              ? "bg-rose-500 border-rose-600 text-white shadow-lg shadow-rose-500/25" 
              : "bg-slate-100 border-slate-200 hover:bg-slate-200 text-slate-700 hover:text-slate-800"
          }`}
        >
          <Mic className={`w-4 h-4 ${isRecording ? "animate-bounce" : ""}`} />
          <span>{isRecording ? "Stop Recording" : "Record Speech"}</span>
        </button>
        
        {/* Digital Timer */}
        <span className="font-mono text-xl font-bold text-slate-600">{formatTime(recordSeconds)}</span>
      </div>

      {/* Transcript Textbox */}
      <div className="bg-slate-50 border border-slate-200/60 rounded-2xl p-5 min-h-24 max-h-48 overflow-y-auto">
        {transcript ? (
          <p className="text-sm text-slate-700 leading-relaxed font-medium">{transcript}</p>
        ) : (
          <p className="text-sm text-slate-400 italic font-medium">
            {recorderStatus === "Processing" ? "Transcribing speech using AI..." : "Your speech transcript will appear here automatically..."}
          </p>
        )}
      </div>

      {/* Error Output */}
      {recorderStatus === "Error" && (
        <div className="flex items-center gap-2 text-rose-600 text-xs font-semibold bg-rose-50 border border-rose-100 p-3.5 rounded-xl">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Vocabulary Success Match Banner */}
      {vocabWordSpoken && (
        <div className="flex items-center gap-2 text-emerald-700 text-xs font-semibold bg-emerald-50 border border-emerald-100 p-3.5 rounded-xl animate-fade-in-up">
          <CheckCircle className="w-4 h-4 shrink-0 text-emerald-600" />
          <span>Vocabulary word `{landedTopic}` diucapkan dengan sukses!</span>
        </div>
      )}
    </div>
  );
}
