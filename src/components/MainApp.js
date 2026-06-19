"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { 
  Globe, 
  Settings, 
  HelpCircle,
  Volume2,
  Mic,
  ArrowRight,
  Clock,
  ChevronDown
} from "lucide-react";
import SlotMachine from "./SlotMachine";
import Frameworks from "./Frameworks";
import VocabCard from "./VocabCard";
import HowItWorks from "./HowItWorks";

export default function MainApp() {
  const router = useRouter();
  // --- State Variables ---
  const [currentMode, setCurrentMode] = useState("topics");
  const [currentDifficulty, setCurrentDifficulty] = useState("random");
  const [currentCategory, setCurrentCategory] = useState("random");
  const [currentLang, setCurrentLang] = useState("en");
  const [currentVocabLang, setCurrentVocabLang] = useState("en");

  const [topicsByLang, setTopicsByLang] = useState({});
  const [topicsByCategory, setTopicsByCategory] = useState({});
  const [interviewData, setInterviewData] = useState({});
  const [vocabularyData, setVocabularyData] = useState({});
  const [dataLoaded, setDataLoaded] = useState(false);

  const [activeTopics, setActiveTopics] = useState([]);
  const [landedTopic, setLandedTopic] = useState(null);

  // --- Dynamic Option Trigger Lists ---
  const [langDropdownOpen, setLangDropdownOpen] = useState(false);
  const [vocabLangDropdownOpen, setVocabLangDropdownOpen] = useState(false);
  const [diffDropdownOpen, setDiffDropdownOpen] = useState(false);
  const [catDropdownOpen, setCatDropdownOpen] = useState(false);

  const dropdownRowRef = useRef(null);

  // Mobile only: how-it-works collapsed by default to keep the slot machine in focus.
  const [howItWorksOpen, setHowItWorksOpen] = useState(false);

  const closeAllDropdowns = () => {
    setLangDropdownOpen(false);
    setVocabLangDropdownOpen(false);
    setDiffDropdownOpen(false);
    setCatDropdownOpen(false);
  };

  // Close any open dropdown when the user clicks outside the control row.
  useEffect(() => {
    const handlePointerDown = (e) => {
      if (dropdownRowRef.current && !dropdownRowRef.current.contains(e.target)) {
        closeAllDropdowns();
      }
    };
    document.addEventListener("mousedown", handlePointerDown);
    return () => document.removeEventListener("mousedown", handlePointerDown);
  }, []);

  // --- Load JSON data asynchronously ---
  useEffect(() => {
    async function fetchData() {
      try {
        const [topicsRes, categoriesRes, interviewRes, vocabRes] = await Promise.all([
          fetch("/data/topics.json").then((r) => r.json()),
          fetch("/data/categories.json").then((r) => r.json()),
          fetch("/data/interview.json").then((r) => r.json()),
          fetch("/data/vocabulary.json").then((r) => r.json()),
        ]);

        setTopicsByLang(topicsRes);
        setTopicsByCategory({ ...categoriesRes, general: topicsRes.en });
        setInterviewData(interviewRes);
        setVocabularyData(vocabRes);
        setDataLoaded(true);
      } catch (err) {
        console.error("Failed to load JSON data in Next.js:", err);
      }
    }
    fetchData();
  }, []);

  // --- Sync Active Topics List ---
  useEffect(() => {
    if (!dataLoaded) return;

    if (currentMode === "interview") {
      const cat = currentCategory === "random" ? "all" : currentCategory;
      if (cat === "finance") {
        setActiveTopics(interviewData.consultingQuestions.map((q) => q.q));
      } else {
        setActiveTopics(interviewData.questions.map((q) => q.q));
      }
      return;
    }

    if (currentMode === "vocabulary") {
      const vocab = vocabularyData[currentVocabLang] || vocabularyData.en;
      if (currentDifficulty === "easy") setActiveTopics(vocab.easy);
      else if (currentDifficulty === "medium") setActiveTopics(vocab.medium);
      else if (currentDifficulty === "hard") setActiveTopics(vocab.hard);
      else setActiveTopics(vocab.all);
      return;
    }

    // Topics mode
    const langTopics = topicsByLang[currentLang] || topicsByLang.en;
    const catMap = topicsByCategory[currentCategory];

    if (!catMap || currentCategory === "random") {
      if (currentDifficulty === "easy") setActiveTopics(langTopics.easy);
      else if (currentDifficulty === "medium") setActiveTopics(langTopics.medium);
      else if (currentDifficulty === "hard") setActiveTopics(langTopics.hard);
      else setActiveTopics(langTopics.easy.concat(langTopics.medium, langTopics.hard));
    } else {
      if (currentDifficulty === "easy") setActiveTopics(catMap.easy || []);
      else if (currentDifficulty === "medium") setActiveTopics(catMap.medium || []);
      else if (currentDifficulty === "hard") setActiveTopics(catMap.hard || []);
      else setActiveTopics((catMap.easy || []).concat(catMap.medium || [], catMap.hard || []));
    }
  }, [dataLoaded, currentMode, currentDifficulty, currentCategory, currentLang, currentVocabLang, topicsByLang, topicsByCategory, interviewData, vocabularyData]);

  // Dropdown list mappings (replacing emojis with text descriptions/clean visuals)
  const languages = [
    { code: "en", flag: "🇺🇸", label: "English" },
    { code: "es", flag: "🇪🇸", label: "Español" },
    { code: "fr", flag: "🇫🇷", label: "Français" },
    { code: "de", flag: "🇩🇪", label: "Deutsch" },
    { code: "zh", flag: "🇨🇳", label: "中文" },
    { code: "it", flag: "🇮🇹", label: "Italiano" },
    { code: "ar", flag: "🇸🇦", label: "العربية" },
    { code: "pt", flag: "🇧🇷", label: "Português" },
    { code: "ko", flag: "🇰🇷", label: "한국어" },
    { code: "ja", flag: "🇯🇵", label: "日本語" },
    { code: "th", flag: "🇹🇭", label: "ไทย" },
    { code: "ur", flag: "🇵🇰", label: "اردو" }
  ];

  const difficulties = [
    { code: "random", icon: "🎲", label: "Random" },
    { code: "easy", icon: "🟢", label: "Easy" },
    { code: "medium", icon: "🟡", label: "Medium" },
    { code: "hard", icon: "🔴", label: "Hard" }
  ];

  const categories = [
    { code: "random", label: "Random" },
    { code: "general", label: "General" },
    { code: "tech", label: "Tech" },
    { code: "finance", label: "Finance" },
    { code: "roast", label: "Roast" },
    { code: "pitch", label: "Pitch" },
    { code: "worsttake", label: "Worst Take" },
    { code: "eli5", label: "Explain Like 5" },
    { code: "conspiracy", label: "Conspiracy" },
    { code: "hottakes", label: "Hot Takes" },
    { code: "millennial", label: "Millennial" },
    { code: "genz", label: "Gen Z" }
  ];

  const activeLangObj = languages.find(l => l.code === (currentMode === "vocabulary" ? currentVocabLang : currentLang)) || languages[0];
  const activeDiffObj = difficulties.find(d => d.code === currentDifficulty) || difficulties[0];
  const activeCatObj = categories.find(c => c.code === currentCategory) || categories[0];

  if (!dataLoaded) {
    return (
      <div className="min-h-[100dvh] flex flex-col justify-center items-center">
        <div className="w-12 h-12 rounded-full border-4 border-indigo-200 border-t-indigo-600 animate-spin"></div>
        <p className="mt-4 font-semibold text-slate-500">Loading playbooks...</p>
      </div>
    );
  }

  return (
    <div className="w-full flex-grow flex flex-col justify-center items-center py-6 lg:py-12 px-6 lg:px-12 max-lg:pb-28">
      {/* Tab Bar Navigation */}
      <div className="tab-bar">
        <button 
          className={`tab-btn ${currentMode === "topics" ? "active" : ""}`}
          onClick={() => { setCurrentMode("topics"); setLandedTopic(null); }}
        >
          Random Topics
        </button>
        <button 
          className={`tab-btn ${currentMode === "interview" ? "active" : ""}`}
          onClick={() => { setCurrentMode("interview"); setLandedTopic(null); }}
        >
          Interview Prep
        </button>
        <button 
          className={`tab-btn ${currentMode === "vocabulary" ? "active" : ""}`}
          onClick={() => { setCurrentMode("vocabulary"); setLandedTopic(null); }}
        >
          Learn Vocab
        </button>
      </div>

      {/* Main Grid Wrapper */}
      <div className="container mt-6 lg:mt-12 grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-12 max-w-7xl mx-auto w-full items-start">
        
        {/* LEFT PANEL - Layout info & interactive details */}
        <div className="left-panel flex flex-col items-start w-full text-left">
          
          {/* Main Title Group */}
          <div className="mb-6">
            {currentMode === "topics" && (
              <>
                <h1 className="text-3xl md:text-5xl font-extrabold tracking-tight text-slate-900 mb-2">Impromptu Speaking</h1>
                <p className="text-slate-500 font-medium leading-relaxed">Pull the lever to grab a topic, record your speech, and verify your performance.</p>
              </>
            )}
            {currentMode === "interview" && (
              <>
                <h1 className="text-3xl md:text-5xl font-extrabold tracking-tight text-slate-900 mb-2">Interview Preparation</h1>
                <p className="text-slate-500 font-medium leading-relaxed">Practice behavioral and case-study questions utilizing dynamic structures.</p>
              </>
            )}
            {currentMode === "vocabulary" && (
              <>
                <h1 className="text-3xl md:text-5xl font-extrabold tracking-tight text-slate-900 mb-2">Vocabulary Builder</h1>
                <p className="text-slate-500 font-medium leading-relaxed">Pick a vocabulary card, learn its meaning, and weave it into your response.</p>
              </>
            )}
          </div>

          {/* How-it-works walkthrough — desktop: always shown. Mobile: collapsed behind a
              toggle so the slot machine stays the focus. Topics: always. Vocab: until landed. */}
          {((currentMode === "topics") || (currentMode === "vocabulary" && !landedTopic)) && (
            <div className="w-full">
              {/* mobile toggle */}
              <button
                onClick={() => setHowItWorksOpen((v) => !v)}
                className="lg:hidden flex items-center gap-1.5 text-xs font-bold text-indigo-600 mb-3"
              >
                <HelpCircle className="w-4 h-4" />
                <span>How it works</span>
                <ChevronDown className={`w-3.5 h-3.5 transition-transform ${howItWorksOpen ? "rotate-180" : ""}`} />
              </button>
              {/* content: hidden on mobile unless toggled; always visible on desktop */}
              <div className={`${howItWorksOpen ? "block" : "hidden"} lg:block`}>
                <HowItWorks mode={currentMode === "vocabulary" ? "vocabulary" : "topics"} />
              </div>
            </div>
          )}

          {/* Contextual Vocab Cards */}
          {currentMode === "vocabulary" && landedTopic && (
            <VocabCard
              word={landedTopic}
              vocabLang={currentVocabLang}
              vocabularyData={vocabularyData}
            />
          )}

          {/* Contextual Framework List */}
          {currentMode === "interview" && (
            <Frameworks
              landedQuestion={landedTopic}
              interviewData={interviewData}
            />
          )}

        </div>

        {/* RIGHT PANEL - Slot machine, Lever, Controls */}
        <div className="right-panel flex flex-col w-full">
          
          {/* Custom Dropdown Control Row */}
          <div ref={dropdownRowRef} className="flex flex-wrap items-center gap-3 w-full justify-start lg:justify-end mb-6 z-50">
            
            {/* Language Dropdown Selector */}
            {currentMode !== "vocabulary" && (
              <div className="relative">
                <button 
                  onClick={(e) => { e.stopPropagation(); setLangDropdownOpen(!langDropdownOpen); setDiffDropdownOpen(false); setCatDropdownOpen(false); }}
                  className="flex items-center gap-2 py-2 px-3.5 sm:py-2.5 sm:px-5 bg-white border border-slate-200/80 rounded-full font-semibold text-xs sm:text-sm text-slate-700 hover:border-slate-300 hover:bg-slate-50 transition duration-150"
                >
                  <Globe className="w-4 h-4 text-slate-400" />
                  <span>{activeLangObj.label}</span>
                </button>
                {langDropdownOpen && (
                  <div className="absolute top-[110%] left-0 lg:left-auto lg:right-0 w-48 bg-white border border-slate-200 rounded-2xl shadow-xl py-1 z-[100] max-h-60 overflow-y-auto">
                    {languages.map((l) => (
                      <button
                        key={l.code}
                        onClick={() => { setCurrentLang(l.code); setLangDropdownOpen(false); }}
                        className={`w-full flex items-center justify-between py-2.5 px-4 text-left text-sm font-medium hover:bg-slate-50 ${currentLang === l.code ? "text-indigo-600 bg-indigo-50/40" : "text-slate-600"}`}
                      >
                        <span>{l.flag} {l.label}</span>
                        {currentLang === l.code && <span className="text-indigo-600 font-bold">✓</span>}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Vocabulary Mode Specific Language Dropdown */}
            {currentMode === "vocabulary" && (
              <div className="relative">
                <button 
                  onClick={(e) => { e.stopPropagation(); setVocabLangDropdownOpen(!vocabLangDropdownOpen); setDiffDropdownOpen(false); setCatDropdownOpen(false); }}
                  className="flex items-center gap-2 py-2 px-3.5 sm:py-2.5 sm:px-5 bg-white border border-slate-200/80 rounded-full font-semibold text-xs sm:text-sm text-slate-700 hover:border-slate-300 hover:bg-slate-50 transition duration-150"
                >
                  <Globe className="w-4 h-4 text-slate-400" />
                  <span>{activeLangObj.label}</span>
                </button>
                {vocabLangDropdownOpen && (
                  <div className="absolute top-[110%] left-0 lg:left-auto lg:right-0 w-48 bg-white border border-slate-200 rounded-2xl shadow-xl py-1 z-[100] max-h-60 overflow-y-auto">
                    {languages.map((l) => (
                      <button
                        key={l.code}
                        onClick={() => { setCurrentVocabLang(l.code); setVocabLangDropdownOpen(false); }}
                        className={`w-full flex items-center justify-between py-2.5 px-4 text-left text-sm font-medium hover:bg-slate-50 ${currentVocabLang === l.code ? "text-indigo-600 bg-indigo-50/40" : "text-slate-600"}`}
                      >
                        <span>{l.flag} {l.label}</span>
                        {currentVocabLang === l.code && <span className="text-indigo-600 font-bold">✓</span>}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Difficulty Dropdown Selector */}
            {currentMode !== "interview" && (
              <div className="relative">
                <button 
                  onClick={(e) => { e.stopPropagation(); setDiffDropdownOpen(!diffDropdownOpen); setLangDropdownOpen(false); setVocabLangDropdownOpen(false); setCatDropdownOpen(false); }}
                  className="flex items-center gap-2 py-2 px-3.5 sm:py-2.5 sm:px-5 bg-white border border-slate-200/80 rounded-full font-semibold text-xs sm:text-sm text-slate-700 hover:border-slate-300 hover:bg-slate-50 transition duration-150"
                >
                  <Settings className="w-4 h-4 text-slate-400" />
                  <span><span className="hidden sm:inline">Difficulty: </span>{activeDiffObj.label}</span>
                </button>
                {diffDropdownOpen && (
                  <div className="absolute top-[110%] left-0 lg:left-auto lg:right-0 w-48 bg-white border border-slate-200 rounded-2xl shadow-xl py-1 z-[100]">
                    {difficulties.map((d) => (
                      <button
                        key={d.code}
                        onClick={() => { setCurrentDifficulty(d.code); setDiffDropdownOpen(false); }}
                        className={`w-full flex items-center justify-between py-2.5 px-4 text-left text-sm font-medium hover:bg-slate-50 ${currentDifficulty === d.code ? "text-indigo-600 bg-indigo-50/40" : "text-slate-600"}`}
                      >
                        <span>{d.label}</span>
                        {currentDifficulty === d.code && <span className="text-indigo-600 font-bold">✓</span>}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Category Dropdown Selector */}
            {currentMode === "topics" && (
              <div className="relative">
                <button 
                  onClick={(e) => { e.stopPropagation(); setCatDropdownOpen(!catDropdownOpen); setLangDropdownOpen(false); setVocabLangDropdownOpen(false); setDiffDropdownOpen(false); }}
                  className="flex items-center gap-2 py-2 px-3.5 sm:py-2.5 sm:px-5 bg-white border border-slate-200/80 rounded-full font-semibold text-xs sm:text-sm text-slate-700 hover:border-slate-300 hover:bg-slate-50 transition duration-150"
                >
                  <HelpCircle className="w-4 h-4 text-slate-400" />
                  <span><span className="hidden sm:inline">Category: </span>{activeCatObj.label}</span>
                </button>
                {catDropdownOpen && (
                  <div className="absolute top-[110%] left-0 lg:left-auto lg:right-0 w-56 bg-white border border-slate-200 rounded-2xl shadow-xl py-1 z-[100] max-h-60 overflow-y-auto">
                    {categories.map((c) => (
                      <button
                        key={c.code}
                        onClick={() => { setCurrentCategory(c.code); setCatDropdownOpen(false); }}
                        className={`w-full flex items-center justify-between py-2.5 px-4 text-left text-sm font-medium hover:bg-slate-50 ${currentCategory === c.code ? "text-indigo-600 bg-indigo-50/40" : "text-slate-600"}`}
                      >
                        <span>{c.label}</span>
                        {currentCategory === c.code && <span className="text-indigo-600 font-bold">✓</span>}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Slot Machine Display (Client Physics component) */}
          <SlotMachine 
            activeTopics={activeTopics}
            currentLang={currentLang}
            currentVocabLang={currentVocabLang}
            currentMode={currentMode}
            onLanded={setLandedTopic}
            landedTopic={landedTopic}
            onPracticeStart={() => {
              const targetLang = currentMode === "vocabulary" ? currentVocabLang : currentLang;
              router.push(`/practice?topic=${encodeURIComponent(landedTopic)}&mode=${currentMode}&lang=${targetLang}`);
            }}
          />
        </div>
      </div>
    </div>
  );
}
