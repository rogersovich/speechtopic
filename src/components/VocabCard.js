"use client";

import { Volume2 } from "lucide-react";

export default function VocabCard({ word, vocabLang, vocabularyData }) {
  const vocab = vocabularyData[vocabLang] || vocabularyData.en;
  const entry = vocab.map[word];

  if (!entry) return null;

  const speakVocabWord = () => {
    if (typeof window === "undefined" || !window.speechSynthesis) return;
    window.speechSynthesis.cancel();

    const speakLangCodes = {
      en: "en-US", es: "es-ES", fr: "fr-FR", de: "de-DE", zh: "zh-CN",
      it: "it-IT", ar: "ar-SA", pt: "pt-BR", ko: "ko-KR", ja: "ja-JP",
      th: "th-TH", ur: "ur-PK"
    };

    const utter = new SpeechSynthesisUtterance(word);
    utter.lang = speakLangCodes[vocabLang] || "en-US";
    window.speechSynthesis.speak(utter);
  };

  return (
    <div className="w-full bg-white border border-slate-200/60 rounded-[2.5rem] p-8 mb-6 shadow-[0_20px_40px_-15px_rgba(0,0,0,0.03)] flex flex-col gap-4 animate-pop-in">
      <div className="flex items-center gap-3">
        <h2 className="font-extrabold text-3xl text-slate-800 tracking-tight">{word}</h2>
        <button
          onClick={speakVocabWord}
          className="flex items-center justify-center w-10 h-10 border border-slate-200 rounded-full bg-slate-50 hover:bg-indigo-50/60 hover:border-indigo-200 text-indigo-600 cursor-pointer transition duration-150 active:scale-[0.92]"
          aria-label="Hear pronunciation"
        >
          <Volume2 className="w-4 h-4" />
        </button>
      </div>

      <div className="text-xs font-bold text-slate-400 italic -mt-2 uppercase tracking-wider">{entry.pos}</div>
      
      <p className="text-base text-slate-700 leading-relaxed font-medium mt-1">{entry.def}</p>
      
      <div className="border-t border-slate-100 pt-4 flex flex-col gap-4">
        <div>
          <span className="block font-bold text-indigo-600 uppercase text-[10px] tracking-wider mb-1">Example Sentence</span>
          <p className="text-sm italic text-slate-600 leading-relaxed font-medium">{entry.sentence}</p>
        </div>

        <div>
          <span className="block font-bold text-pink-600 uppercase text-[10px] tracking-wider mb-1">Speaking Angle</span>
          <p className="text-sm text-slate-600 leading-relaxed font-medium">{entry.angle}</p>
        </div>
      </div>
    </div>
  );
}
