"use client";

import { useState, useRef, useCallback, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Play,
  RotateCcw,
  ShieldCheck,
  Pause,
  Zap,
  Bot,
  Keyboard,
} from "lucide-react";
import PhoneSimulator from "./PhoneSimulator";
import TelemetryPanel from "./TelemetryPanel";
import { SCAM_TRANSCRIPT } from "../data/transcript";
import type { AnalysisResult } from "../lib/analyzer";

export interface TranscriptMessage {
  id: number;
  speaker: "caller" | "user";
  text: string;
  timestamp: string;
}

export default function Simulator() {
  // ── Mode toggle ────────────────────────────────────────────
  const [mode, setMode] = useState<"manual" | "auto">("manual");

  // ── Shared state ───────────────────────────────────────────
  const [isRunning, setIsRunning] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [threatLevel, setThreatLevel] = useState(0);
  const [currentStage, setCurrentStage] = useState<
    "IDLE" | "INITIATION" | "MANIPULATION" | "COMPLIANCE"
  >("IDLE");
  const [callMuted, setCallMuted] = useState(false);
  const [appsLocked, setAppsLocked] = useState(false);
  const [warningActive, setWarningActive] = useState(false);
  const [agenticActions, setAgenticActions] = useState<string[]>([]);
  const [isComplete, setIsComplete] = useState(false);

  // ── Transcript (manual mode builds this from user input) ───
  const [messages, setMessages] = useState<TranscriptMessage[]>([]);
  const [latestAnalysis, setLatestAnalysis] = useState<AnalysisResult | null>(null);
  const [detectedKeywords, setDetectedKeywords] = useState<
    { keyword: string; category: string; timestamp: string }[]
  >([]);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  // ── Auto mode refs ─────────────────────────────────────────
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const autoIndexRef = useRef(-1);
  const threatRef = useRef(0);
  const msgIdRef = useRef(0);

  const queueRef = useRef<{text: string; speaker: "caller" | "user"}[]>([]);
  const isProcessingRef = useRef(false);

  // ── Call backend API ───────────────────────────────────────
  const analyzeMessage = useCallback(
    async (text: string, speaker: "caller" | "user") => {
      setIsAnalyzing(true);
      try {
        const res = await fetch("/api/analyze", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            text,
            speaker,
            previousThreat: threatRef.current,
          }),
        });

        if (!res.ok) throw new Error("API error");

        const analysis: AnalysisResult = await res.json();
        setLatestAnalysis(analysis);

        // Update threat
        const newThreat = analysis.threat_assessment.cumulative_index;
        threatRef.current = newThreat;
        setThreatLevel(newThreat);

        // Update stage
        if (analysis.threat_assessment.stage) {
          setCurrentStage(analysis.threat_assessment.stage);
        }

        // Collect keywords
        if (analysis.extracted_keywords.length > 0) {
          const now = new Date().toLocaleTimeString("en-IN", {
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
            hour12: false,
          });
          const newKws = analysis.extracted_keywords.map((kw) => ({
            keyword: kw.term,
            category: kw.category,
            timestamp: now,
          }));
          setDetectedKeywords((prev) => [...prev, ...newKws]);
        }

        // Process recommended actions from backend
        for (const action of analysis.recommended_actions) {
          const ts = new Date().toLocaleTimeString("en-IN", {
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
            hour12: false,
          });

          if (action === "DEPLOY_WARNING_BANNER") {
            setWarningActive(true);
            setAgenticActions((prev) => [
              ...prev,
              `[${ts}] WARNING BANNER deployed — Threat Index ${newThreat}%`,
            ]);
          }
          if (action === "MUTE_CALL") {
            setCallMuted(true);
            setAgenticActions((prev) => [
              ...prev,
              `[${ts}] CALL MUTED — Active scam detected`,
            ]);
          }
          if (action === "LOCK_FINANCIAL_APPS") {
            setAppsLocked(true);
            setAgenticActions((prev) => [
              ...prev,
              `[${ts}] FINANCIAL APPS LOCKED — Preventing unauthorized transactions`,
            ]);
          }
          if (action === "ALERT_EMERGENCY_CONTACTS") {
            setAgenticActions((prev) => [
              ...prev,
              `[${ts}] ALERT sent to emergency contacts`,
            ]);
          }
          if (action === "SPEAK_TTS_WARNING") {
            if (typeof window !== "undefined" && "speechSynthesis" in window) {
              const utterance = new SpeechSynthesisUtterance(
                "AI Guardian here. This call appears to be a scam. Please do not share any personal information. Consider hanging up."
              );
              utterance.rate = 0.9;
              utterance.pitch = 1.0;
              utterance.volume = 0.7;
              window.speechSynthesis.speak(utterance);
            }
          }
          if (action === "ESCALATE_TO_HIGH_ALERT") {
            setAgenticActions((prev) => [
              ...prev,
              `[${ts}] ESCALATED to HIGH ALERT — Threat Index ${newThreat}%`,
            ]);
          }
        }

        return analysis;
      } catch (err) {
        console.error("Analysis failed:", err);
        return null;
      } finally {
        setIsAnalyzing(false);
      }
    },
    []
  );

  const processQueue = useCallback(async () => {
    isProcessingRef.current = true;
    while (queueRef.current.length > 0) {
      const nextMsg = queueRef.current[0];
      await analyzeMessage(nextMsg.text, nextMsg.speaker);
      queueRef.current.shift();
    }
    isProcessingRef.current = false;
  }, [analyzeMessage]);

  // ── Manual mode: handle user sending a message ─────────────
  const handleSendMessage = useCallback(
    async (text: string, speaker: "caller" | "user") => {
      if (!text.trim() || appsLocked) return;

      if (!isRunning) setIsRunning(true);

      msgIdRef.current++;
      const now = new Date().toLocaleTimeString("en-IN", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: false,
      });

      const newMsg: TranscriptMessage = {
        id: msgIdRef.current,
        speaker,
        text: text.trim(),
        timestamp: now,
      };

      setMessages((prev) => [...prev, newMsg]);

      queueRef.current.push({ text: text.trim(), speaker });
      if (!isProcessingRef.current) {
        processQueue();
      }
    },
    [appsLocked, isRunning, processQueue]
  );

  // ── Auto mode: iterate through hardcoded transcript ────────
  const startAutoSimulation = useCallback(() => {
    if (isComplete) {
      resetSimulation();
      setTimeout(() => beginAutoSimulation(), 150);
      return;
    }
    beginAutoSimulation();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isComplete]);

  const beginAutoSimulation = () => {
    setIsRunning(true);
    setIsPaused(false);

    const advanceStep = async () => {
      const nextIdx = autoIndexRef.current + 1;
      if (nextIdx >= SCAM_TRANSCRIPT.length) {
        setIsRunning(false);
        setIsComplete(true);
        return;
      }

      autoIndexRef.current = nextIdx;
      const entry = SCAM_TRANSCRIPT[nextIdx];

      // Add message to transcript
      msgIdRef.current++;
      const newMsg: TranscriptMessage = {
        id: msgIdRef.current,
        speaker: entry.speaker === "scammer" ? "caller" : "user",
        text: entry.text,
        timestamp: entry.timestamp,
      };
      setMessages((prev) => [...prev, newMsg]);

      // Call the backend API
      const analysis = await analyzeMessage(
        entry.text,
        entry.speaker === "scammer" ? "caller" : "user"
      );

      // If apps got locked, stop soon
      if (threatRef.current >= 90) {
        setTimeout(() => {
          setIsRunning(false);
          setIsComplete(true);
          if (timerRef.current) clearTimeout(timerRef.current);
        }, 2000);
        return;
      }

      timerRef.current = setTimeout(advanceStep, 3000);
    };

    advanceStep();
  };

  const pauseAutoSimulation = () => {
    setIsPaused(true);
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  const resumeAutoSimulation = () => {
    setIsPaused(false);
    const advanceStep = async () => {
      const nextIdx = autoIndexRef.current + 1;
      if (nextIdx >= SCAM_TRANSCRIPT.length) {
        setIsRunning(false);
        setIsComplete(true);
        return;
      }

      autoIndexRef.current = nextIdx;
      const entry = SCAM_TRANSCRIPT[nextIdx];

      msgIdRef.current++;
      const newMsg: TranscriptMessage = {
        id: msgIdRef.current,
        speaker: entry.speaker === "scammer" ? "caller" : "user",
        text: entry.text,
        timestamp: entry.timestamp,
      };
      setMessages((prev) => [...prev, newMsg]);

      await analyzeMessage(
        entry.text,
        entry.speaker === "scammer" ? "caller" : "user"
      );

      if (threatRef.current >= 90) {
        setTimeout(() => {
          setIsRunning(false);
          setIsComplete(true);
          if (timerRef.current) clearTimeout(timerRef.current);
        }, 2000);
        return;
      }

      timerRef.current = setTimeout(advanceStep, 3000);
    };

    timerRef.current = setTimeout(advanceStep, 3000);
  };

  // ── Reset everything ───────────────────────────────────────
  const resetSimulation = useCallback(async () => {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = null;
    autoIndexRef.current = -1;
    threatRef.current = 0;
    msgIdRef.current = 0;
    setIsRunning(false);
    setIsPaused(false);
    setThreatLevel(0);
    setCurrentStage("IDLE");
    setDetectedKeywords([]);
    setCallMuted(false);
    setAppsLocked(false);
    setWarningActive(false);
    setAgenticActions([]);
    setIsComplete(false);
    setMessages([]);
    setLatestAnalysis(null);
    setIsAnalyzing(false);

    // Clear async queue
    queueRef.current = [];
    isProcessingRef.current = false;

    // Reset backend counter
    await fetch("/api/analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "reset" }),
    }).catch(() => {});

    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  return (
    <div className="min-h-screen flex flex-col">
      {/* ── Top Header Bar ─────────────────────────────────── */}
      <header className="relative z-10 border-b border-slate-200 bg-white/80 backdrop-blur-xl">
        <div className="max-w-[1600px] mx-auto px-6 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="relative">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center shadow-lg shadow-cyan-500/20">
                <ShieldCheck size={22} className="text-slate-900" />
              </div>
              <div className="absolute -top-0.5 -right-0.5 w-3 h-3 bg-green-500 rounded-full border-2 border-white" />
            </div>
            <div>
              <h1 className="text-base font-bold tracking-tight">
                <span className="gradient-text-light">Agentic AI Guardian</span>
              </h1>
              <p className="text-[10px] text-slate-500 font-mono tracking-wider">
                DIGITAL ARREST SCAM SIMULATOR v2.1
              </p>
            </div>
          </div>

          {/* ── Mode Toggle + Controls ─────────────────────── */}
          <div className="flex items-center gap-3">
            {/* Mode toggle */}
            <div className="flex items-center bg-slate-100 rounded-lg border border-slate-200 p-0.5">
              <button
                onClick={() => {
                  if (isRunning) return;
                  setMode("manual");
                }}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-[11px] font-semibold transition-all ${
                  mode === "manual"
                    ? "bg-blue-500/20 text-blue-600 border border-blue-200"
                    : "text-slate-500 hover:text-slate-700"
                }`}
              >
                <Keyboard size={12} />
                Manual
              </button>
              <button
                onClick={() => {
                  if (isRunning) return;
                  setMode("auto");
                }}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-[11px] font-semibold transition-all ${
                  mode === "auto"
                    ? "bg-purple-500/20 text-purple-600 border border-purple-300"
                    : "text-slate-500 hover:text-slate-700"
                }`}
              >
                <Bot size={12} />
                Auto Demo
              </button>
            </div>

            {/* Status badge */}
            <div
              className={`status-pill flex items-center gap-1.5 ${
                isRunning && !isPaused
                  ? "bg-green-500/10 text-green-600 border border-green-500/20"
                  : isComplete
                  ? "bg-red-500/10 text-red-400 border border-red-500/20"
                  : "bg-gray-500/10 text-slate-500 border border-slate-200"
              }`}
            >
              <div
                className={`w-1.5 h-1.5 rounded-full ${
                  isRunning && !isPaused
                    ? "bg-green-400 animate-pulse"
                    : isComplete
                    ? "bg-red-400"
                    : "bg-gray-500"
                }`}
              />
              {isAnalyzing
                ? "ANALYZING"
                : isRunning && !isPaused
                ? "LIVE"
                : isPaused
                ? "PAUSED"
                : isComplete
                ? "INTERCEPTED"
                : "READY"}
            </div>

            {/* Auto mode controls */}
            {mode === "auto" && (
              <>
                {!isRunning && !isPaused ? (
                  <motion.button
                    onClick={startAutoSimulation}
                    className="flex items-center gap-2 px-5 py-2 text-sm font-semibold rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 text-slate-900 shadow-lg shadow-cyan-500/25 hover:shadow-cyan-500/40 transition-all"
                    whileHover={{ scale: 1.03 }}
                    whileTap={{ scale: 0.97 }}
                  >
                    <Play size={16} />
                    {isComplete ? "Restart" : "Start Demo"}
                  </motion.button>
                ) : (
                  <div className="flex items-center gap-2">
                    {isRunning && !isPaused && (
                      <motion.button
                        onClick={pauseAutoSimulation}
                        className="flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-xl bg-amber-500/10 text-amber-600 border border-amber-500/20 hover:bg-amber-500/20 transition-all"
                        whileTap={{ scale: 0.97 }}
                      >
                        <Pause size={16} />
                        Pause
                      </motion.button>
                    )}
                    {isPaused && (
                      <motion.button
                        onClick={resumeAutoSimulation}
                        className="flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-xl bg-green-500/10 text-green-600 border border-green-500/20 hover:bg-green-500/20 transition-all"
                        whileTap={{ scale: 0.97 }}
                      >
                        <Play size={16} />
                        Resume
                      </motion.button>
                    )}
                  </div>
                )}
              </>
            )}

            {/* Reset */}
            {(messages.length > 0 || isComplete) && (
              <motion.button
                onClick={resetSimulation}
                className="flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-xl bg-slate-100 text-slate-500 border border-slate-200 hover:bg-white/10 transition-all"
                whileTap={{ scale: 0.97 }}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
              >
                <RotateCcw size={14} />
                Reset
              </motion.button>
            )}
          </div>
        </div>
      </header>

      {/* ── Main Content ───────────────────────────────────── */}
      <main className="flex-1 max-w-[1600px] mx-auto w-full px-6 py-6">
        <div className="grid grid-cols-1 lg:grid-cols-[380px_1fr] gap-8 h-full">
          {/* LEFT PANEL: Phone Simulator */}
          <div className="flex flex-col items-center">
            <div className="mb-3 flex items-center gap-2">
              <Zap size={14} className="text-blue-600" />
              <h3 className="text-xs font-mono text-slate-500 uppercase tracking-widest">
                User Device Simulator
              </h3>
            </div>
            <PhoneSimulator
              messages={messages}
              threatLevel={threatLevel}
              isRunning={isRunning}
              callMuted={callMuted}
              appsLocked={appsLocked}
              warningActive={warningActive}
              mode={mode}
              onSendMessage={handleSendMessage}
              isAnalyzing={isAnalyzing}
            />
          </div>

          {/* RIGHT PANEL: Telemetry */}
          <div className="min-h-0">
            <TelemetryPanel
              threatLevel={threatLevel}
              currentStage={currentStage}
              detectedKeywords={detectedKeywords}
              latestAnalysis={latestAnalysis}
              isRunning={isRunning && !isPaused}
              agenticActions={agenticActions}
              isAnalyzing={isAnalyzing}
            />
          </div>
        </div>
      </main>

      {/* ── Footer ─────────────────────────────────────────── */}
      <footer className="border-t border-slate-200 bg-white/60 backdrop-blur-md">
        <div className="max-w-[1600px] mx-auto px-6 py-3 flex items-center justify-between">
          <p className="text-[10px] text-slate-400 font-mono">
            {mode === "manual"
              ? "Manual Mode — Type scammer dialogue to test AI detection in real-time"
              : "Auto Demo — Pre-recorded scam transcript plays through the backend analyzer"}
          </p>
          <div className="flex items-center gap-4">
            <span className="text-[10px] text-slate-400 font-mono">
              Backend: /api/analyze • Next.js + Framer Motion
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
