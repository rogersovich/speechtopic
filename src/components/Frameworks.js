"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronDown, FileText, X } from "lucide-react";

export default function Frameworks({ landedQuestion, interviewData }) {
  const [expandedCard, setExpandedCard] = useState(null);
  const [showModal, setShowModal] = useState(false);

  // Staggered reveals variants
  const containerVariants = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: {
        staggerChildren: 0.08,
      },
    },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 12 },
    show: { 
      opacity: 1, 
      y: 0, 
      transition: { type: "spring", stiffness: 100, damping: 18 } 
    },
  };

  // Auto-expand framework if a question is spun
  useEffect(() => {
    if (!landedQuestion || !interviewData.frameworkMap) return;
    const fw = interviewData.frameworkMap[landedQuestion];
    if (fw) {
      setExpandedCard(fw);
    }
  }, [landedQuestion, interviewData]);

  const toggleCard = (frameworkName) => {
    setExpandedCard(expandedCard === frameworkName ? null : frameworkName);
  };

  const hasExample = landedQuestion && interviewData.examples && interviewData.examples[landedQuestion];

  // Hand-drawn SVG wordmarks — every letter is a stroke path (no font dependency, identical
  // on all devices). Rounded caps give the marker/handwritten look. currentColor so the
  // recommend/hover state recolors the whole mark. Letters step ~30px on a 8..40 cap height.
  const strokeProps = {
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 3.4,
    strokeLinecap: "round",
    strokeLinejoin: "round",
  };

  const wordmarks = {
    // S T A R  + flanking sparkles
    star: (
      <svg viewBox="0 0 168 48" className="h-9 w-auto" aria-label="STAR" role="img">
        <g {...strokeProps}>
          {/* S */}
          <path d="M30 12c-7-4-16-2-16 5 0 8 14 5 14 13 0 7-10 8-16 4" />
          {/* T */}
          <path d="M38 11h22 M49 11v29" />
          {/* A */}
          <path d="M70 40l9-29 9 29 M73.5 30h11" />
          {/* R */}
          <path d="M98 40V11h9c6 0 8 4 8 7s-2 7-8 7h-9 M106 25l10 15" />
          {/* sparkle ornaments */}
          <path d="M132 14l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" strokeWidth="2" />
          <path d="M150 28l1.3 3.4 3.4 1.3-3.4 1.3-1.3 3.4-1.3-3.4-3.4-1.3 3.4-1.3z" strokeWidth="1.6" />
        </g>
      </svg>
    ),
    // P R E P  + light bulb
    prep: (
      <svg viewBox="0 0 176 48" className="h-9 w-auto" aria-label="PREP" role="img">
        <g {...strokeProps}>
          {/* P */}
          <path d="M14 40V11h9c6 0 8 3.5 8 7.5S29 26 23 26h-9" />
          {/* R */}
          <path d="M44 40V11h9c6 0 8 4 8 7s-2 7-8 7h-9 M52 25l10 15" />
          {/* E */}
          <path d="M92 11H75v29h17 M75 25h13" />
          {/* P */}
          <path d="M104 40V11h9c6 0 8 3.5 8 7.5S119 26 113 26h-9" />
          {/* light bulb ornament */}
          <path d="M146 13a8 8 0 0 0-5 14c1 .8 1.4 1.7 1.4 2.8v1h7.2v-1c0-1.1.4-2 1.4-2.8a8 8 0 0 0-5-14z" strokeWidth="2.2" />
          <path d="M143 34h6 M144 38h4" strokeWidth="2.2" />
        </g>
      </svg>
    ),
    // P P F  + flower
    ppf: (
      <svg viewBox="0 0 150 48" className="h-9 w-auto" aria-label="PPF" role="img">
        <g {...strokeProps}>
          {/* P */}
          <path d="M14 40V11h9c6 0 8 3.5 8 7.5S29 26 23 26h-9" />
          {/* P */}
          <path d="M44 40V11h9c6 0 8 3.5 8 7.5S59 26 53 26h-9" />
          {/* F */}
          <path d="M92 11H75v29 M75 25h13" />
          {/* flower ornament */}
          <g strokeWidth="2.2" transform="translate(122 24)">
            <circle cx="0" cy="-7" r="3.4" />
            <circle cx="0" cy="7" r="3.4" />
            <circle cx="-7" cy="0" r="3.4" />
            <circle cx="7" cy="0" r="3.4" />
            <circle cx="0" cy="0" r="2.4" fill="currentColor" />
          </g>
        </g>
      </svg>
    ),
    // M E C E  + four-point sparkle
    mece: (
      <svg viewBox="0 0 196 48" className="h-9 w-auto" aria-label="MECE" role="img">
        <g {...strokeProps}>
          {/* M */}
          <path d="M14 40V11l11 18 11-18v29" />
          {/* E */}
          <path d="M66 11H49v29h17 M49 25h13" />
          {/* C */}
          <path d="M104 16c-4-5-13-5-17 1-4 7 0 18 8 18 4 0 7-1.5 9-4" />
          {/* E */}
          <path d="M138 11h-17v29h17 M121 25h13" />
          {/* four-point sparkle ornaments */}
          <path d="M160 12c.5 5 1.5 6 6.5 6.5-5 .5-6 1.5-6.5 6.5-.5-5-1.5-6-6.5-6.5 5-.5 6-1.5 6.5-6.5z" strokeWidth="1.8" />
          <path d="M180 28c.3 3 .9 3.6 3.9 3.9-3 .3-3.6.9-3.9 3.9-.3-3-.9-3.6-3.9-3.9 3-.3 3.6-.9 3.9-3.9z" strokeWidth="1.4" />
        </g>
      </svg>
    ),
  };

  const frameworksList = [
    {
      id: "star",
      title: "STAR Framework",
      short: "STAR",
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
      title: "PREP Framework",
      short: "PREP",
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
      title: "PPF Framework",
      short: "PPF",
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
      title: "MECE Framework",
      short: "MECE",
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

  const getExampleMarkup = () => {
    if (!hasExample) return null;
    const example = interviewData.examples[landedQuestion];

    if (example.s) { // STAR
      return (
        <div className="flex flex-col gap-4 text-sm leading-relaxed text-slate-700">
          <div><span className="block font-bold text-indigo-600 uppercase text-[10px] tracking-wider mb-0.5">Situation</span>{example.s}</div>
          <div><span className="block font-bold text-indigo-600 uppercase text-[10px] tracking-wider mb-0.5">Task</span>{example.t}</div>
          <div><span className="block font-bold text-indigo-600 uppercase text-[10px] tracking-wider mb-0.5">Action</span>{example.a}</div>
          <div><span className="block font-bold text-indigo-600 uppercase text-[10px] tracking-wider mb-0.5">Result</span>{example.r}</div>
        </div>
      );
    } else if (example.p1) { // PREP
      return (
        <div className="flex flex-col gap-4 text-sm leading-relaxed text-slate-700">
          <div><span className="block font-bold text-indigo-600 uppercase text-[10px] tracking-wider mb-0.5">Point</span>{example.p1}</div>
          <div><span className="block font-bold text-indigo-600 uppercase text-[10px] tracking-wider mb-0.5">Reason</span>{example.r}</div>
          <div><span className="block font-bold text-indigo-600 uppercase text-[10px] tracking-wider mb-0.5">Example</span>{example.e}</div>
          <div><span className="block font-bold text-indigo-600 uppercase text-[10px] tracking-wider mb-0.5">Point Restated</span>{example.p2}</div>
        </div>
      );
    } else if (example.past) { // PPF
      return (
        <div className="flex flex-col gap-4 text-sm leading-relaxed text-slate-700">
          <div><span className="block font-bold text-indigo-600 uppercase text-[10px] tracking-wider mb-0.5">Past</span>{example.past}</div>
          <div><span className="block font-bold text-indigo-600 uppercase text-[10px] tracking-wider mb-0.5">Present</span>{example.present}</div>
          <div><span className="block font-bold text-indigo-600 uppercase text-[10px] tracking-wider mb-0.5">Future</span>{example.future}</div>
        </div>
      );
    } else if (example.buckets) { // MECE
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
      {/* Framework Accordion Cards List */}
      <motion.div 
        variants={containerVariants}
        initial="hidden"
        animate="show"
        className="flex flex-col gap-3 w-full"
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
                  {/* Hand-drawn SVG wordmark — recolors via currentColor on recommend */}
                  <span className={`transition-colors duration-200 ${
                    isLandedRecommend ? "text-indigo-600" : "text-emerald-800"
                  }`}>
                    {wordmarks[fw.id]}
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

      {/* Show Sample Answer Button */}
      {hasExample && (
        <button
          onClick={() => setShowModal(true)}
          className="mt-2 flex items-center gap-2 py-3 px-8 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm rounded-full shadow-lg shadow-indigo-600/20 active:scale-[0.98] transition duration-150 self-center"
        >
          <FileText className="w-4 h-4" />
          <span>Show Sample Answer</span>
        </button>
      )}

      {/* Example Answer Modal Overlay (AnimatePresence transitions) */}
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
              {/* Close Button */}
              <button
                onClick={() => setShowModal(false)}
                className="absolute top-5 right-5 text-slate-400 hover:text-slate-600 bg-slate-100 p-2 rounded-full hover:bg-slate-200 transition duration-150 border-none cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>

              {/* Modal Header */}
              <div className="bg-indigo-600 text-white p-8 pr-16">
                <span className="bg-indigo-500 text-indigo-100 text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider mb-2 inline-block">Sample Answer</span>
                <h4 className="font-extrabold text-lg tracking-tight leading-tight">{landedQuestion}</h4>
              </div>

              {/* Modal Body */}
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
