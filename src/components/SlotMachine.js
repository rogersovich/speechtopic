"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useMotionValue, useTransform, animate } from "framer-motion";
import { Play, ArrowRight } from "lucide-react";

export default function SlotMachine({ activeTopics, currentLang, currentVocabLang, currentMode, onLanded, landedTopic, onPracticeStart }) {
  const [isSpinning, setIsSpinning] = useState(false);
  const audioCtxRef = useRef(null);
  
  const reelStripRef = useRef(null);
  const topicWindowRef = useRef(null);
  const animationFrameRef = useRef(null);
  const lastTopicIndexRef = useRef(-1);

  // --- Sound Engine (Web Audio API) ---
  const ensureAudioContext = () => {
    if (!audioCtxRef.current) {
      audioCtxRef.current = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (audioCtxRef.current.state === "suspended") {
      audioCtxRef.current.resume();
    }
  };

  const playTick = (progress) => {
    ensureAudioContext();
    const ctx = audioCtxRef.current;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();

    const freq = 1800 - progress * 900;
    osc.type = "triangle";
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.6, now + 0.04);

    filter.type = "bandpass";
    filter.frequency.setValueAtTime(2500, now);
    filter.Q.setValueAtTime(2, now);

    const volume = 0.08 + (1 - progress) * 0.06;
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.06);
  };

  const playLand = () => {
    ensureAudioContext();
    const ctx = audioCtxRef.current;
    const now = ctx.currentTime;

    const chords = [880, 1320, 1760];
    const delays = [0, 0.06, 0.1];
    const volumes = [0.12, 0.08, 0.05];
    const durations = [0.6, 0.5, 0.45];

    chords.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now + delays[i]);
      
      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(volumes[i], now + delays[i]);
      gain.gain.exponentialRampToValueAtTime(0.001, now + delays[i] + durations[i]);
      
      osc.connect(gain);
      gain.connect(ctx.destination);
      
      osc.start(now + delays[i]);
      osc.stop(now + delays[i] + durations[i] + 0.05);
    });
  };

  const playHandleClunk = () => {
    ensureAudioContext();
    const ctx = audioCtxRef.current;
    const now = ctx.currentTime;
    const bufferSize = ctx.sampleRate * 0.05;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(500, now);
    filter.Q.setValueAtTime(1, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    noise.start(now);
    noise.stop(now + 0.06);
  };

  // --- Dynamic Text Sizer ---
  const fitTextToWidth = (items, containerWidth) => {
    if (typeof window === "undefined") return;
    const w = window.innerWidth;
    const maxFontSize = w <= 480 ? 1.4 : (w <= 768 ? 1.6 : 2.5);
    const minFontSize = w <= 480 ? 0.7 : (w <= 768 ? 0.8 : 1.0);
    const wrapThreshold = w <= 480 ? 10 : (w <= 768 ? 12 : 15);

    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      const text = item.textContent;
      const isCJK = /[\u4e00-\u9fff\u3400-\u4dbf]/.test(text);

      if (isCJK) {
        const len = text.length;
        if (len > 18) {
          const b1 = Math.floor(len / 3);
          const b2 = Math.floor(2 * len / 3);
          item.innerHTML = text.substring(0, b1) + "<br>" + text.substring(b1, b2) + "<br>" + text.substring(b2);
          item.style.fontSize = (maxFontSize * 0.35) + "rem";
          item.style.lineHeight = "1.15";
        } else if (len > 8) {
          const mid = Math.floor(len / 2);
          item.innerHTML = text.substring(0, mid) + "<br>" + text.substring(mid);
          item.style.fontSize = (maxFontSize * 0.45) + "rem";
          item.style.lineHeight = "1.15";
        } else {
          item.style.fontSize = maxFontSize + "rem";
        }
      } else if (text.length > wrapThreshold) {
        const mid = Math.floor(text.length / 2);
        let bestBreak = -1;
        for (let j = mid; j >= 0; j--) {
          if (text[j] === " ") { bestBreak = j; break; }
        }
        if (bestBreak === -1) {
          for (let j = mid; j < text.length; j++) {
            if (text[j] === " ") { bestBreak = j; break; }
          }
        }
        const wordCount = text.trim().split(/\s+/).length;
        if (wordCount > 12 && bestBreak > 0) {
          const third1 = Math.floor(text.length / 3);
          const third2 = Math.floor(2 * text.length / 3);
          let break1 = -1, break2 = -1;
          for (let k = third1; k >= 0; k--) { if (text[k] === " ") { break1 = k; break; } }
          if (break1 === -1) { for (let k = third1; k < text.length; k++) { if (text[k] === " ") { break1 = k; break; } } }
          for (let k = third2; k >= break1 + 1; k--) { if (text[k] === " ") { break2 = k; break; } }
          if (break2 === -1 || break2 <= break1) { for (let k = third2; k < text.length; k++) { if (text[k] === " ") { break2 = k; break; } } }
          
          if (break1 > 0 && break2 > break1) {
            item.innerHTML = text.substring(0, break1) + "<br>" + text.substring(break1 + 1, break2) + "<br>" + text.substring(break2 + 1);
          } else if (bestBreak > 0) {
            item.innerHTML = text.substring(0, bestBreak) + "<br>" + text.substring(bestBreak + 1);
          }
        } else if (bestBreak > 0) {
          item.innerHTML = text.substring(0, bestBreak) + "<br>" + text.substring(bestBreak + 1);
        }
        const sizeMultiplier = wordCount > 8 ? 0.45 : 0.6;
        item.style.fontSize = (maxFontSize * sizeMultiplier) + "rem";
        item.style.lineHeight = "1.15";
      } else {
        item.style.fontSize = maxFontSize + "rem";
      }

      const maxItemHeight = getItemHeight();
      if (item.scrollWidth > containerWidth || item.scrollHeight > maxItemHeight) {
        let size = parseFloat(item.style.fontSize);
        while (size > minFontSize && (item.scrollWidth > containerWidth || item.scrollHeight > maxItemHeight)) {
          size -= 0.05;
          item.style.fontSize = size + "rem";
        }
      }
    }
  };

  const getItemHeight = () => {
    if (typeof window === "undefined") return 130;
    if (window.innerWidth <= 480) return 80;
    if (window.innerWidth <= 1024) return 100;
    return 130;
  };

  // Re-populate on activeTopics switch
  useEffect(() => {
    if (activeTopics.length === 0) return;
    reinitReel();
  }, [activeTopics]);

  const styleItemsByPosition = (currentY) => {
    const reelStrip = reelStripRef.current;
    const topicWindow = topicWindowRef.current;
    if (!reelStrip || !topicWindow) return;

    const ITEM_HEIGHT = getItemHeight();
    const WINDOW_HEIGHT = topicWindow.offsetHeight;
    const viewportCenter = WINDOW_HEIGHT / 2;
    const items = reelStrip.children;
    
    for (let i = 0; i < items.length; i++) {
      const itemCenter = i * ITEM_HEIGHT + ITEM_HEIGHT / 2 + currentY;
      const dist = Math.abs(itemCenter - viewportCenter);
      const norm = Math.min(dist / ITEM_HEIGHT, 1);
      const scale = 1.45 - norm * 0.45;
      const opacity = 1 - norm * 0.75;
      items[i].style.transform = `scale(${scale})`;
      items[i].style.opacity = opacity;

      // Apply typography classes based on vertical center alignment
      if (norm < 0.15) {
        items[i].classList.add("landed-serif");
        items[i].classList.remove("faded-sans");
      } else {
        items[i].classList.remove("landed-serif");
        items[i].classList.add("faded-sans");
      }
    }
  };

  const reinitReel = () => {
    const reelStrip = reelStripRef.current;
    const topicWindow = topicWindowRef.current;
    if (!reelStrip || !topicWindow) return;

    const ITEM_HEIGHT = getItemHeight();
    const WINDOW_HEIGHT = topicWindow.offsetHeight;
    const initialTopics = [...activeTopics].sort(() => 0.5 - Math.random()).slice(0, 3);

    reelStrip.innerHTML = "";
    reelStrip.classList.remove("settled");
    reelStrip.style.transition = "";

    initialTopics.forEach(topic => {
      const div = document.createElement("div");
      div.className = "reel-item";
      div.style.height = ITEM_HEIGHT + "px";
      div.textContent = topic;
      reelStrip.appendChild(div);
    });

    fitTextToWidth(reelStrip.children, topicWindow.offsetWidth - 32);

    const middleIndex = 1;
    const offsetY = -(middleIndex * ITEM_HEIGHT + ITEM_HEIGHT / 2 - WINDOW_HEIGHT / 2);
    reelStrip.style.transform = `translateY(${offsetY}px)`;
    reelStrip.classList.add("settled");
    
    // Style the initial reel items
    styleItemsByPosition(offsetY);
  };

  // --- Spin Mechanics ---
  const generateTopic = (initialVelocity = 40) => {
    if (isSpinning || activeTopics.length === 0) return;
    setIsSpinning(true);
    ensureAudioContext();
    onLanded(null);

    const reelStrip = reelStripRef.current;
    const topicWindow = topicWindowRef.current;
    if (!reelStrip || !topicWindow) return;

    const ITEM_HEIGHT = getItemHeight();
    const WINDOW_HEIGHT = topicWindow.offsetHeight;

    const FRICTION = 0.985;
    const STOP_THRESHOLD = 1.5;

    let simVel = initialVelocity;
    let simDist = 0;
    while (simVel >= STOP_THRESHOLD) {
      simDist += simVel;
      simVel *= FRICTION;
    }

    const centerAtStop = simDist + WINDOW_HEIGHT / 2;
    const naturalIndex = Math.round((centerAtStop - ITEM_HEIGHT / 2) / ITEM_HEIGHT);
    const LANDING_INDEX = naturalIndex + 1;
    const REEL_COUNT = LANDING_INDEX + 3;

    let finalIndex = Math.floor(Math.random() * activeTopics.length);
    if (finalIndex === lastTopicIndexRef.current && activeTopics.length > 1) {
      finalIndex = (finalIndex + 1) % activeTopics.length;
    }
    lastTopicIndexRef.current = finalIndex;
    const finalTopic = activeTopics[finalIndex];

    let reelTopics = [];
    while (reelTopics.length < REEL_COUNT) {
      reelTopics = reelTopics.concat([...activeTopics].sort(() => 0.5 - Math.random()));
    }
    reelTopics = reelTopics.slice(0, REEL_COUNT);
    reelTopics[LANDING_INDEX] = finalTopic;

    const TARGET_Y = -(LANDING_INDEX * ITEM_HEIGHT + ITEM_HEIGHT / 2 - WINDOW_HEIGHT / 2);

    reelStrip.innerHTML = "";
    reelStrip.classList.remove("settled");
    reelStrip.style.transition = "";
    reelStrip.style.transform = "translateY(0px)";

    reelTopics.forEach((topic, i) => {
      const div = document.createElement("div");
      div.className = "reel-item";
      div.style.height = ITEM_HEIGHT + "px";
      div.textContent = topic;
      if (i === LANDING_INDEX) {
        div.setAttribute("data-landing", "true");
      }
      reelStrip.appendChild(div);
    });

    fitTextToWidth(reelStrip.children, topicWindow.offsetWidth - 32);



    let position = 0;
    let velocity = initialVelocity;
    let lastBoundaryIndex = 0;
    let lastFrameTime = null;

    const animate = (timestamp) => {
      if (lastFrameTime === null) lastFrameTime = timestamp;
      const rawDt = (timestamp - lastFrameTime) / 16.667;
      const dt = Math.min(rawDt, 3);
      lastFrameTime = timestamp;

      if (dt === 0) {
        animationFrameRef.current = requestAnimationFrame(animate);
        return;
      }

      position += velocity * dt;
      velocity *= Math.pow(FRICTION, dt);

      reelStrip.style.transform = `translateY(${-position}px)`;
      styleItemsByPosition(-position);

      const currentBoundaryIndex = Math.floor(position / ITEM_HEIGHT);
      if (currentBoundaryIndex > lastBoundaryIndex) {
        const progress = 1 - (velocity / initialVelocity);
        playTick(Math.min(progress, 0.95));
        lastBoundaryIndex = currentBoundaryIndex;
      }

      if (velocity < STOP_THRESHOLD) {
        snapToTarget();
        return;
      }

      animationFrameRef.current = requestAnimationFrame(animate);
    };

    const snapToTarget = () => {
      const startY = -position;
      const distance = TARGET_Y - startY;
      const startTime = performance.now();
      const duration = 650;

      const springAnimate = (now) => {
        const elapsed = now - startTime;
        const t = Math.min(elapsed / duration, 1);
        const spring = 1 - Math.exp(-7 * t) * Math.cos(5 * t);
        const y = startY + distance * spring;

        reelStrip.style.transform = `translateY(${y}px)`;
        styleItemsByPosition(y);

        if (t < 1) {
          animationFrameRef.current = requestAnimationFrame(springAnimate);
        } else {
          reelStrip.style.transform = `translateY(${TARGET_Y}px)`;
          onSettleComplete();
        }
      };
      animationFrameRef.current = requestAnimationFrame(springAnimate);
    };

    const onSettleComplete = () => {
      reelStrip.classList.add("settled");
      const landingItem = reelStrip.querySelector('[data-landing="true"]');
      if (landingItem) {
        landingItem.classList.add("landed");
        onLanded(finalTopic);
      }
      playLand();
      setIsSpinning(false);
    };

    animationFrameRef.current = requestAnimationFrame(animate);
  };

  // --- Framer Motion Lever Controls ---
  const leverY = useMotionValue(0);
  const rotateTransform = useTransform(leverY, [0, 150], [0, 180]);
  const shadowBlur = useTransform(leverY, [0, 150], [6, 20]);
  const shadowY = useTransform(leverY, [0, 150], [2, 8]);
  const shadowOpacity = useTransform(leverY, [0, 150], [0.25, 0.5]);

  const handleDragEnd = () => {
    const currentY = leverY.get();
    if (currentY > 40) {
      playHandleClunk();
      const pullRatio = Math.min(currentY / 150, 1.0);
      const velocity = 22 + pullRatio * 33;
      generateTopic(velocity);
    }
    
    // Snap back by animating motion value directly
    animate(leverY, 0, { type: "spring", stiffness: 150, damping: 15 });
  };

  return (
    <div className="flex items-stretch w-full gap-6 mt-0">
      <div className="flex-grow flex flex-col">
        {/* Slot Window Container */}
        <div 
          ref={topicWindowRef}
          className="w-full h-[320px] md:h-[380px] bg-white border border-slate-200/60 rounded-[2.5rem] relative overflow-hidden shadow-[0_20px_40px_-15px_rgba(0,0,0,0.03)]"
          style={{
            WebkitMaskImage: "linear-gradient(to bottom, transparent 0%, black 20%, black 80%, transparent 100%)",
            maskImage: "linear-gradient(to bottom, transparent 0%, black 20%, black 80%, transparent 100%)",
          }}
        >
          <div ref={reelStripRef} className="reel-strip" />
        </div>

        {/* Spin Control & Timer Button Row.
            Mobile: sticky bottom bar, full-width buttons (slot stays the focus). Desktop: inline row. */}
        <div className="mt-8 flex justify-center items-center gap-3 w-full
                        max-lg:fixed max-lg:bottom-0 max-lg:inset-x-0 max-lg:mt-0 max-lg:px-5 max-lg:py-4
                        max-lg:bg-white/95 max-lg:backdrop-blur-md max-lg:border-t max-lg:border-slate-200 max-lg:z-40">
          {/* Spin Machine Button */}
          <button
            disabled={isSpinning}
            onClick={() => { playHandleClunk(); generateTopic(32); }}
            className="flex max-lg:flex-1 items-center justify-center gap-2 py-3.5 px-10 max-lg:px-4 bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-base rounded-2xl lg:rounded-full shadow-lg shadow-indigo-600/15 active:scale-[0.98] transition duration-150 disabled:opacity-40 cursor-pointer"
          >
            <Play className="w-4 h-4 fill-white" />
            <span>Spin!</span>
          </button>

          {/* Start Timer Button */}
          {landedTopic ? (
            <button
              onClick={onPracticeStart}
              className="flex max-lg:flex-1 items-center justify-center gap-2.5 py-3.5 px-10 max-lg:px-4 bg-white border-2 border-indigo-600 hover:bg-indigo-50 text-indigo-600 font-extrabold text-base rounded-2xl lg:rounded-full shadow-md active:scale-[0.98] transition duration-150 cursor-pointer"
            >
              <span>Start Timer</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              disabled
              className="flex max-lg:flex-1 items-center justify-center gap-2.5 py-3.5 px-10 max-lg:px-4 bg-slate-50 border border-slate-200 text-slate-400 font-bold text-base rounded-2xl lg:rounded-full cursor-not-allowed select-none"
            >
              <span>Start Timer</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Mechanical Slot Lever (Desktop only) */}
      <div className="hidden md:block w-16 shrink-0 relative overflow-visible select-none" aria-hidden="true">
        {/* Pivot Socket */}
        <div className="absolute bottom-[170px] left-1/2 -translate-x-1/2 w-[26px] h-[26px] rounded-full bg-slate-200 border-2 border-slate-400 z-10 shadow-inner" />
        
        {/* Visual Lever Arm (Only rotates, fixed at bottom socket pivot) */}
        <motion.div 
          style={{ rotate: rotateTransform, transformOrigin: "center bottom" }}
          className="absolute bottom-[182px] left-1/2 -ml-[3px] w-1.5 h-24 z-[5]"
        >
          {/* Shaft */}
          <div className="w-1.5 h-full rounded-full bg-linear-to-r from-slate-300 to-slate-400" />
          
          {/* Red Knob */}
          <motion.div 
            style={{
              boxShadow: useTransform(
                [shadowY, shadowBlur, shadowOpacity],
                ([y, blur, op]) => `0 ${y}px ${blur}px rgba(244, 63, 94, ${op})`
              )
            }}
            className="absolute -top-5 left-1/2 -translate-x-1/2 w-11 h-11 rounded-full bg-radial from-rose-400 to-rose-600 border border-rose-800 flex items-center justify-center"
          >
            <div className="w-5 h-5 rounded-full bg-repeating-linear-gradient-[0deg,transparent,transparent_3px,rgba(0,0,0,0.06)_3px,rgba(0,0,0,0.06)_5px]" />
          </motion.div>
        </motion.div>

        {/* Invisible Draggable Overlay handle (Translates down, linking user drag cursor to rotation) */}
        <motion.div
          drag="y"
          dragConstraints={{ top: 0, bottom: 150 }}
          dragElastic={0.05}
          style={{ y: leverY }}
          onDragEnd={handleDragEnd}
          className="absolute bottom-[182px] left-1/2 -translate-x-1/2 w-14 h-28 z-20 cursor-grab active:cursor-grabbing bg-transparent rounded-full"
        />
      </div>
    </div>
  );
}
