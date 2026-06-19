"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronDown, FileText, X } from "lucide-react";

const frameworksList = [
  {
    id: "star",
    short: "STAR",
    tag: "Behavioral",
    steps: [
      { letter: "S", title: "Situation", desc: "Set the scene and give context." },
      { letter: "T", title: "Task", desc: "Describe your specific responsibility." },
      { letter: "A", title: "Action", desc: "Explain the exact steps you took." },
      { letter: "R", title: "Result", desc: "Share the outcome — ideally with numbers." },
    ],
    content: (
      <>
        <strong>S</strong> = Situation: Set the scene and context<br />
        <strong>T</strong> = Task: Describe your responsibility<br />
        <strong>A</strong> = Action: Explain what you did<br />
        <strong>R</strong> = Result: Share the outcome
      </>
    ),
  },
  {
    id: "prep",
    short: "PREP",
    tag: "Structured Opinion",
    steps: [
      { letter: "P", title: "Point", desc: "Lead with your main claim or answer." },
      { letter: "R", title: "Reason", desc: "Explain the core reason why." },
      { letter: "E", title: "Example", desc: "Give a concrete story or data point." },
      { letter: "P", title: "Point", desc: "Restate your position to close strong." },
    ],
    content: (
      <>
        <strong>P</strong> = Point: State your main point<br />
        <strong>R</strong> = Reason: Explain why<br />
        <strong>E</strong> = Example: Give a specific example<br />
        <strong>P</strong> = Point: Restate your point
      </>
    ),
  },
  {
    id: "ppf",
    short: "PPF",
    tag: "Narrative Arc",
    steps: [
      { letter: "P", title: "Past", desc: "Where you started — context and baseline." },
      { letter: "P", title: "Present", desc: "Where you are now and what changed." },
      { letter: "F", title: "Future", desc: "Where you are headed and your plan." },
    ],
    content: (
      <>
        <strong>P</strong> = Past: Where you&apos;ve been<br />
        <strong>P</strong> = Present: Where you are now<br />
        <strong>F</strong> = Future: Where you&apos;re headed
      </>
    ),
  },
  {
    id: "mece",
    short: "MECE",
    tag: "Consulting Logic",
    steps: [
      { letter: "M", title: "Mutually Exclusive", desc: "Each bucket covers a distinct area — no overlap." },
      { letter: "C", title: "Collectively Exhaustive", desc: "Together the buckets cover the full problem space." },
    ],
    content: (
      <>
        <strong>M</strong>utually <strong>E</strong>xclusive: No overlapping buckets<br />
        <strong>C</strong>ollectively <strong>E</strong>xhaustive: Nothing is left out<br /><br />
        1. Break the problem into distinct categories<br />
        2. Ensure categories cover everything<br />
        3. Drill into each bucket systematically
      </>
    ),
  },
];

const containerVariants = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.08 } },
};

const itemVariants = {
  hidden: { opacity: 0, y: 12 },
  show: { opacity: 1, y: 0, transition: { type: "spring", stiffness: 100, damping: 18 } },
};

export default function Frameworks({ landedQuestion, interviewData }) {
  const [expandedCard, setExpandedCard] = useState(null);
  const [showModal, setShowModal] = useState(false);

  useEffect(() => {
    if (!landedQuestion || !interviewData.frameworkMap) return;
    const fw = interviewData.frameworkMap[landedQuestion];
    if (fw) setExpandedCard(fw);
  }, [landedQuestion, interviewData]);

  const toggleCard = (id) => setExpandedCard(expandedCard === id ? null : id);

  const hasExample = landedQuestion && interviewData.examples && interviewData.examples[landedQuestion];

  const activefw = frameworksList.find((f) => f.id === expandedCard) || frameworksList[0];

  const getExampleMarkup = () => {
    if (!hasExample) return null;
    const example = interviewData.examples[landedQuestion];
    if (example.s) {
      return (
        <div className="flex flex-col gap-4 text-sm leading-relaxed text-slate-700">
          <div><span className="block font-bold text-indigo-600 uppercase text-[10px] tracking-wider mb-0.5">Situation</span>{example.s}</div>
          <div><span className="block font-bold text-indigo-600 uppercase text-[10px] tracking-wider mb-0.5">Task</span>{example.t}</div>
          <div><span className="block font-bold text-indigo-600 uppercase text-[10px] tracking-wider mb-0.5">Action</span>{example.a}</div>
          <div><span className="block font-bold text-indigo-600 uppercase text-[10px] tracking-wider mb-0.5">Result</span>{example.r}</div>
        </div>
      );
    } else if (example.p1) {
      return (
        <div className="flex flex-col gap-4 text-sm leading-relaxed text-slate-700">
          <div><span className="block font-bold text-indigo-600 uppercase text-[10px] tracking-wider mb-0.5">Point</span>{example.p1}</div>
          <div><span className="block font-bold text-indigo-600 uppercase text-[10px] tracking-wider mb-0.5">Reason</span>{example.r}</div>
          <div><span className="block font-bold text-indigo-600 uppercase text-[10px] tracking-wider mb-0.5">Example</span>{example.e}</div>
          <div><span className="block font-bold text-indigo-600 uppercase text-[10px] tracking-wider mb-0.5">Point Restated</span>{example.p2}</div>
        </div>
      );
    } else if (example.past) {
      return (
        <div className="flex flex-col gap-4 text-sm leading-relaxed text-slate-700">
          <div><span className="block font-bold text-indigo-600 uppercase text-[10px] tracking-wider mb-0.5">Past</span>{example.past}</div>
          <div><span className="block font-bold text-indigo-600 uppercase text-[10px] tracking-wider mb-0.5">Present</span>{example.present}</div>
          <div><span className="block font-bold text-indigo-600 uppercase text-[10px] tracking-wider mb-0.5">Future</span>{example.future}</div>
        </div>
      );
    } else if (example.buckets) {
      return (
        <div className="flex flex-col gap-4 text-sm leading-relaxed text-slate-700">
          <div><span className="block font-bold text-indigo-600 uppercase text-[10px] tracking-wider mb-0.5">Structure / Buckets</span>{example.buckets}</div>
          <div><span className="block font-bold text-indigo-600 uppercase text-[10px] tracking-wider mb-0.5">Analysis Points</span>{example.analysis}</div>
          <div><span className="block font-bold text-indigo-600 uppercase text-[10px] tracking-wider mb-0.5">Recommendation</span>{example.recommendation}</div>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="w-full flex flex-col gap-4">

      {/* ── MOBILE: Chips + Inline Detail ── */}
      <div className="lg:hidden w-full flex flex-col gap-3">
        {/* Horizontal chip row */}
        <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1" style={{ scrollbarWidth: "none" }}>
          {frameworksList.map((fw) => {
            const isActive = (expandedCard ?? frameworksList[0].id) === fw.id;
            const isRecommended = landedQuestion && interviewData.frameworkMap?.[landedQuestion] === fw.id;
            return (
              <button
                key={fw.id}
                onClick={() => setExpandedCard(fw.id)}
                className={`flex-shrink-0 flex items-center gap-1.5 px-4 py-2 rounded-full border font-bold text-xs transition-all duration-200 active:scale-95 ${
                  isActive
                    ? "border-indigo-200 bg-indigo-50 text-indigo-600"
                    : "border-slate-200 bg-white text-slate-500"
                }`}
              >
                <span className="font-hand text-base leading-none">{fw.short}</span>
                {isRecommended && (
                  <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 flex-shrink-0" />
                )}
              </button>
            );
          })}
        </div>

        {/* Inline detail panel */}
        <AnimatePresence mode="wait">
          <motion.div
            key={activefw.id}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.18, ease: "easeOut" }}
            className="bg-white border border-slate-200 rounded-2xl p-4"
          >
            <div className="flex items-center justify-between mb-3">
              <span className="font-hand text-2xl text-indigo-600 leading-none">{activefw.short}</span>
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider bg-slate-100 px-2 py-1 rounded-full">
                {activefw.tag}
              </span>
            </div>
            <div className="flex flex-col gap-2.5">
              {activefw.steps.map((s, i) => (
                <div key={i} className="flex items-start gap-3">
                  <span className="w-6 h-6 rounded-full bg-indigo-100 text-indigo-600 text-[11px] font-extrabold flex items-center justify-center flex-shrink-0 mt-0.5">
                    {s.letter}
                  </span>
                  <div>
                    <p className="text-xs font-bold text-slate-700">{s.title}</p>
                    <p className="text-[11px] text-slate-400 leading-snug">{s.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* ── DESKTOP: Accordion Cards ── */}
      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="show"
        className="hidden lg:flex flex-col gap-3 w-full"
      >
        {frameworksList.map((fw) => {
          const isLandedRecommend = landedQuestion && interviewData.frameworkMap[landedQuestion] === fw.id;
          const isExpanded = expandedCard === fw.id;
          return (
            <motion.div
              key={fw.id}
              variants={itemVariants}
              className={`bg-white border rounded-2xl overflow-hidden transition-all duration-300 ${
                isLandedRecommend ? "border-indigo-600 shadow-md shadow-indigo-600/5" : "border-slate-200/60 shadow-xs"
              }`}
            >
              <button
                onClick={() => toggleCard(fw.id)}
                className="w-full py-4 px-6 flex justify-between items-center bg-transparent border-none cursor-pointer hover:bg-slate-50 transition duration-150"
              >
                <div className="flex items-center gap-3">
                  <span className={`font-hand text-3xl leading-none tracking-wide transition-colors duration-200 ${
                    isLandedRecommend ? "text-indigo-700" : "text-indigo-600"
                  }`}>
                    {fw.short}
                  </span>
                  {isLandedRecommend && (
                    <span className="bg-indigo-100 text-indigo-600 text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider">
                      Recommended
                    </span>
                  )}
                </div>
                <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform duration-300 ${isExpanded ? "rotate-180" : ""}`} />
              </button>
              <AnimatePresence initial={false}>
                {isExpanded && (
                  <motion.div
                    initial={{ height: 0 }}
                    animate={{ height: "auto" }}
                    exit={{ height: 0 }}
                    transition={{ duration: 0.25, ease: "easeInOut" }}
                    className="overflow-hidden"
                  >
                    <div className="p-6 border-t border-slate-100 text-sm leading-relaxed text-slate-600">
                      {fw.content}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          );
        })}
      </motion.div>

      {/* Sample Answer button — both breakpoints */}
      {hasExample && (
        <button
          onClick={() => setShowModal(true)}
          className="mt-2 flex items-center gap-2 py-3 px-8 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm rounded-full shadow-lg shadow-indigo-600/20 active:scale-[0.98] transition duration-150 self-center"
        >
          <FileText className="w-4 h-4" />
          <span>Show Sample Answer</span>
        </button>
      )}

      {/* Example Answer Modal */}
      <AnimatePresence>
        {showModal && (
          <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex justify-center items-center z-[1000] p-6">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              transition={{ type: "spring", stiffness: 150, damping: 18 }}
              className="bg-white rounded-[2.5rem] w-full max-w-lg overflow-hidden shadow-2xl relative"
            >
              <button
                onClick={() => setShowModal(false)}
                className="absolute top-5 right-5 text-slate-400 hover:text-slate-600 bg-slate-100 p-2 rounded-full hover:bg-slate-200 transition duration-150 border-none cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
              <div className="bg-indigo-600 text-white p-8 pr-16">
                <span className="bg-indigo-500 text-indigo-100 text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider mb-2 inline-block">
                  Sample Answer
                </span>
                <h4 className="font-extrabold text-lg tracking-tight leading-tight">{landedQuestion}</h4>
              </div>
              <div className="p-8 max-h-[60vh] overflow-y-auto">
                {getExampleMarkup()}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
