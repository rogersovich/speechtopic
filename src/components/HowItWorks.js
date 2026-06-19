"use client";

import { motion } from "framer-motion";
import { Dices, Timer, FileText, BookOpen, Lightbulb, CheckCircle } from "lucide-react";

// Per-mode walkthrough steps. Each step has an icon, title, and one-line description.
const STEPS = {
  topics: [
    { Icon: Dices, title: "Spin the lever", desc: "Pull the slot machine to land on a random speaking topic." },
    { Icon: Timer, title: "Start the timer & record", desc: "Speak your thoughts out loud before the clock runs out." },
    { Icon: FileText, title: "Read your transcript", desc: "Review what you actually said and spot filler or gaps." },
  ],
  vocabulary: [
    { Icon: BookOpen, title: "Spin a word", desc: "Land on a vocabulary card pulled from your chosen level." },
    { Icon: Lightbulb, title: "Learn its meaning", desc: "Study the definition, part of speech, and a speaking angle." },
    { Icon: CheckCircle, title: "Record & weave it in", desc: "Use the word in your speech — we confirm when you say it." },
  ],
};

const container = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.08, delayChildren: 0.05 } },
};

const item = {
  hidden: { opacity: 0, y: 12 },
  show: { opacity: 1, y: 0, transition: { type: "spring", stiffness: 100, damping: 18 } },
};

export default function HowItWorks({ mode = "topics" }) {
  const steps = STEPS[mode] || STEPS.topics;

  return (
    <div className="w-full">
      <span className="inline-block bg-indigo-600 text-white font-bold text-[10px] tracking-wider uppercase px-2 py-0.5 rounded-full mb-4">
        How it works
      </span>

      {/* Vertical step list — connected by a guide line, numbers + icons per step. */}
      <motion.ol
        variants={container}
        initial="hidden"
        animate="show"
        className="relative flex flex-col gap-3"
      >
        {steps.map(({ Icon, title, desc }, i) => (
          <motion.li
            key={i}
            variants={item}
            className="group relative flex items-start gap-4 bg-white border border-slate-200/60 rounded-2xl p-4 shadow-xs transition-all duration-300 hover:border-indigo-200 hover:shadow-md hover:shadow-indigo-600/5"
          >
            {/* Icon medallion with step number badge */}
            <div className="relative shrink-0">
              <div className="w-11 h-11 flex items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 transition-colors duration-200 group-hover:bg-indigo-600 group-hover:text-white">
                <Icon className="w-5 h-5" strokeWidth={2} />
              </div>
              <span className="absolute -top-1.5 -left-1.5 w-5 h-5 flex items-center justify-center rounded-full bg-slate-900 text-white text-[10px] font-black">
                {i + 1}
              </span>
            </div>

            <div className="flex-1 pt-0.5">
              <h4 className="font-bold text-slate-800 text-sm leading-snug">{title}</h4>
              <p className="text-xs text-slate-500 font-medium leading-relaxed mt-0.5">{desc}</p>
            </div>
          </motion.li>
        ))}
      </motion.ol>
    </div>
  );
}
