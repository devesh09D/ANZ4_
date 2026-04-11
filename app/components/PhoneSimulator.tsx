"use client";

import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Phone,
  PhoneOff,
  Mic,
  MicOff,
  Volume2,
  Signal,
  Battery,
  Wifi,
  Lock,
  ShieldAlert,
  Landmark,
  CreditCard,
  MessageSquare,
  Camera,
  Settings,
  User,
  Send,
  Loader2,
} from "lucide-react";
import type { TranscriptMessage } from "./Simulator";

interface PhoneSimulatorProps {
  messages: TranscriptMessage[];
  threatLevel: number;
  isRunning: boolean;
  callMuted: boolean;
  appsLocked: boolean;
  warningActive: boolean;
  mode: "manual" | "auto";
  onSendMessage: (text: string, speaker: "caller" | "user") => Promise<void>;
  isAnalyzing: boolean;
}

export default function PhoneSimulator({
  messages,
  threatLevel,
  isRunning,
  callMuted,
  appsLocked,
  warningActive,
  mode,
  onSendMessage,
  isAnalyzing,
}: PhoneSimulatorProps) {
  const transcriptEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const [currentTime, setCurrentTime] = useState("--:--");
  const [inputText, setInputText] = useState("");
  const [activeSpeaker, setActiveSpeaker] = useState<"caller" | "user">("caller");
  const [callTimer, setCallTimer] = useState(0);
  const [isListening, setIsListening] = useState(false);
  const recognitionRef = useRef<any>(null);

  const activeSpeakerRef = useRef(activeSpeaker);
  useEffect(() => { activeSpeakerRef.current = activeSpeaker; }, [activeSpeaker]);

  const onSendMessageRef = useRef(onSendMessage);
  useEffect(() => { onSendMessageRef.current = onSendMessage; }, [onSendMessage]);

  const isListeningRef = useRef(isListening);
  useEffect(() => { isListeningRef.current = isListening; }, [isListening]);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      if (SpeechRecognition) {
        const recognition = new SpeechRecognition();
        recognition.continuous = true;
        recognition.interimResults = true;
        
        recognition.onresult = (event: any) => {
          let currentTranscript = "";
          for (let i = event.resultIndex; i < event.results.length; i++) {
             const result = event.results[i];
             if (result.isFinal) {
                const finalStr = result[0].transcript.trim();
                if (finalStr) {
                   onSendMessageRef.current(finalStr, activeSpeakerRef.current);
                }
             } else {
                currentTranscript += result[0].transcript;
             }
          }
          setInputText(currentTranscript);
        };
        
        recognition.onerror = (e: any) => {
           if (e.error !== 'no-speech') {
              setIsListening(false);
           }
        };
        
        recognition.onend = () => {
          if (isListeningRef.current) {
            try { recognition.start(); } catch (e) {}
          } else {
            setIsListening(false);
          }
        };
        
        recognitionRef.current = recognition;
      }
    }
  }, []);

  const toggleListening = () => {
    if (isListening) {
      setIsListening(false);
      recognitionRef.current?.stop();
    } else {
      setInputText("");
      setIsListening(true);
      try {
        recognitionRef.current?.start();
      } catch (e) {
        console.error(e);
      }
    }
  };

  useEffect(() => {
    transcriptEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  useEffect(() => {
    const update = () =>
      setCurrentTime(
        new Date().toLocaleTimeString("en-IN", {
          hour: "2-digit",
          minute: "2-digit",
          hour12: false,
        })
      );
    update();
    const id = setInterval(update, 30000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    let interval: ReturnType<typeof setInterval>;
    if (isRunning) {
      interval = setInterval(() => setCallTimer((p) => p + 1), 1000);
    } else if (messages.length === 0) {
      setCallTimer(0);
    }
    return () => clearInterval(interval);
  }, [isRunning, messages.length]);

  const handleSend = async () => {
    if (!inputText.trim() || appsLocked) return;
    if (isListening && recognitionRef.current) {
      recognitionRef.current.stop();
      setIsListening(false);
    }
    const text = inputText;
    setInputText("");
    await onSendMessage(text, activeSpeaker);
    inputRef.current?.focus();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const formatDuration = (secs: number) => {
    const format = (n: number) => n.toString().padStart(2, "0");
    return `${format(Math.floor(secs / 60))}:${format(secs % 60)}`;
  };

  const hasStarted = messages.length > 0;

  return (
    <div className="flex flex-col items-center">
      {/* Phone Frame */}
      <div
        className={`phone-bezel relative w-[340px] h-[700px] p-[3px] transition-all duration-500 ${
          appsLocked ? "animate-threat-pulse" : ""
        }`}
      >
        {/* Screen */}
        <div
          className={`relative w-full h-full rounded-[33px] overflow-hidden transition-colors duration-300 ${
            appsLocked
              ? "bg-red-950/40"
              : "bg-gradient-to-b from-slate-100 to-slate-200"
          }`}
        >
          {/* Flashing red overlay when locked */}
          <AnimatePresence>
            {appsLocked && (
              <motion.div
                className="absolute inset-0 z-50 rounded-[33px]"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
              >
                <div className="animate-flash-red absolute inset-0 rounded-[33px]" />
              </motion.div>
            )}
          </AnimatePresence>

          {/* Notch */}
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[120px] h-[28px] bg-white rounded-b-2xl z-30 flex items-center justify-center">
            <div className="w-[60px] h-[4px] bg-gray-800 rounded-full" />
          </div>

          {/* Status bar */}
          <div className="relative z-20 flex items-center justify-between px-6 pt-[6px] text-[10px] text-slate-500">
            <span className="font-medium">{currentTime}</span>
            <div className="flex items-center gap-1">
              <Signal size={10} />
              <Wifi size={10} />
              <Battery size={10} />
              <span className="text-[9px]">88%</span>
            </div>
          </div>

          {/* ── LOCK SCREEN OVERLAY ──────────────────────── */}
          <AnimatePresence>
            {appsLocked && (
              <motion.div
                className="absolute inset-0 z-40 flex flex-col items-center justify-center bg-white/90 rounded-[33px] backdrop-blur-md"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ duration: 0.4 }}
              >
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{
                    type: "spring",
                    stiffness: 200,
                    damping: 15,
                    delay: 0.2,
                  }}
                >
                  <div className="w-24 h-24 rounded-full bg-red-500/20 flex items-center justify-center mb-6 animate-threat-pulse">
                    <Lock size={48} className="text-red-500" />
                  </div>
                </motion.div>

                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.4 }}
                  className="text-center px-6"
                >
                  <div className="flex items-center gap-2 justify-center mb-3">
                    <ShieldAlert size={20} className="text-red-500" />
                    <h3 className="text-red-500 font-bold text-lg tracking-wider">
                      SEVERE THREAT DETECTED
                    </h3>
                  </div>
                  <div className="space-y-2 text-sm">
                    <p className="text-red-400 font-semibold">
                      🔇 CALL MUTED
                    </p>
                    <p className="text-red-400 font-semibold">
                      🔒 FINANCIAL APPS LOCKED
                    </p>
                    <p className="text-slate-500 text-xs mt-4 leading-relaxed">
                      AI Guardian has detected a Digital Arrest scam with 90%+
                      confidence. All outgoing transactions have been temporarily
                      suspended for your safety.
                    </p>
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* ── Main content area ────────────────────────── */}
          <div className="relative z-10 flex flex-col h-[calc(100%-28px)]">
            {/* Call Interface (shows once there are messages or running) */}
            {hasStarted || isRunning ? (
              <div className="flex-shrink-0 px-4 pt-5 pb-2">
                {/* Caller info */}
                <div className="text-center mb-3">
                  <div className="w-12 h-12 rounded-full bg-gradient-to-br from-blue-100 to-indigo-100 border border-blue-200 mx-auto mb-1.5 flex items-center justify-center">
                    <User size={24} className="text-blue-600" />
                  </div>
                  <p className="text-slate-900 font-semibold text-sm">
                    +91 22-XXXX-XXXX
                  </p>
                  <p className="text-slate-500 text-[11px]">Mumbai, India</p>
                  <div className="flex items-center gap-1.5 justify-center mt-1">
                    <div
                      className={`w-1.5 h-1.5 rounded-full ${
                        callMuted
                          ? "bg-red-500"
                          : "bg-green-500 animate-pulse"
                      }`}
                    />
                    <span className="text-slate-500 text-[11px] font-mono">
                      {callMuted ? "MUTED" : formatDuration(callTimer)}
                    </span>
                  </div>
                </div>

                {/* Call controls */}
                <div className="flex items-center justify-center gap-4 mb-2">
                  <button className="p-2 rounded-full bg-slate-100 border border-slate-200">
                    {callMuted ? (
                      <MicOff size={14} className="text-red-400" />
                    ) : (
                      <Mic size={14} className="text-slate-500" />
                    )}
                  </button>
                  <button className="p-2 rounded-full bg-slate-100 border border-slate-200">
                    <Volume2 size={14} className="text-slate-500" />
                  </button>
                  <button className="p-2.5 rounded-full bg-red-600/80 border border-red-500/50 shadow-lg shadow-red-500/20">
                    <PhoneOff size={16} className="text-slate-900" />
                  </button>
                </div>
              </div>
            ) : (
              /* Home screen with app icons */
              <div className="flex-1 flex flex-col px-4 pt-10">
                <p className="text-center text-slate-500 text-xs mb-6 tracking-widest uppercase">
                  {mode === "manual"
                    ? "Type a message below to start"
                    : "Device Idle — Awaiting Demo"}
                </p>
                <div className="grid grid-cols-4 gap-4 px-2">
                  {[
                    {
                      icon: Phone,
                      label: "Phone",
                      color: "from-green-500 to-green-700",
                    },
                    {
                      icon: MessageSquare,
                      label: "Messages",
                      color: "from-blue-500 to-blue-700",
                    },
                    {
                      icon: Camera,
                      label: "Camera",
                      color: "from-purple-500 to-purple-700",
                    },
                    {
                      icon: Settings,
                      label: "Settings",
                      color: "from-gray-500 to-gray-700",
                    },
                    {
                      icon: Landmark,
                      label: "SBI YONO",
                      color: "from-blue-600 to-indigo-800",
                      isBanking: true,
                    },
                    {
                      icon: CreditCard,
                      label: "Google Pay",
                      color: "from-cyan-500 to-teal-700",
                      isBanking: true,
                    },
                  ].map((app) => (
                    <div
                      key={app.label}
                      className="flex flex-col items-center gap-1"
                    >
                      <div
                        className={`w-12 h-12 rounded-xl bg-gradient-to-br ${app.color} flex items-center justify-center shadow-md relative`}
                      >
                        <app.icon size={22} className="text-slate-900" />
                        {app.isBanking && (
                          <div className="absolute -top-1 -right-1 w-3 h-3 bg-yellow-500 rounded-full flex items-center justify-center">
                            <span className="text-[6px] text-black font-bold">
                              ₹
                            </span>
                          </div>
                        )}
                      </div>
                      <span className="text-[9px] text-slate-500 truncate w-full text-center">
                        {app.label}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Warning Banner (at 50% threat) */}
            <AnimatePresence>
              {warningActive && !appsLocked && (
                <motion.div
                  className="mx-3 mb-2 p-2 rounded-xl bg-gradient-to-r from-amber-500/15 to-orange-500/15 border border-amber-500/30 flex items-start gap-2"
                  initial={{ opacity: 0, y: -10, height: 0 }}
                  animate={{ opacity: 1, y: 0, height: "auto" }}
                  exit={{ opacity: 0, y: -10, height: 0 }}
                  transition={{ duration: 0.4 }}
                >
                  <ShieldAlert
                    size={14}
                    className="text-amber-600 mt-0.5 flex-shrink-0"
                  />
                  <div>
                    <p className="text-amber-600 text-[10px] font-semibold">
                      ⚠️ AI Guardian Warning
                    </p>
                    <p className="text-amber-300/70 text-[9px] leading-relaxed mt-0.5">
                      Potential scam patterns detected. This caller may be
                      impersonating law enforcement.
                    </p>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* ── Live Transcript ─────────────────────────── */}
            <div className="flex-1 mx-3 mb-2 rounded-xl bg-white/80 border border-slate-200 overflow-hidden flex flex-col min-h-[140px]">
              <div className="flex items-center gap-1.5 px-3 py-1.5 border-b border-slate-200 bg-slate-50">
                <div
                  className={`w-1.5 h-1.5 rounded-full ${
                    hasStarted
                      ? "bg-green-500 animate-pulse"
                      : "bg-gray-600"
                  }`}
                />
                <span className="text-[9px] text-slate-500 font-mono uppercase tracking-wider">
                  Live Transcript
                </span>
                {isAnalyzing && (
                  <Loader2 size={10} className="ml-auto text-blue-600 animate-spin" />
                )}
              </div>
              <div className="flex-1 overflow-y-auto p-3 space-y-2.5 max-h-[200px]">
                {messages.length === 0 && (
                  <p className="text-slate-400 text-[10px] font-mono text-center py-4">
                    {mode === "manual"
                      ? "Type scammer dialogue below…"
                      : "Waiting for simulation to start…"}
                  </p>
                )}
                {messages.map((entry) => (
                  <motion.div
                    key={entry.id}
                    initial={{
                      opacity: 0,
                      x: entry.speaker === "caller" ? -15 : 15,
                    }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.35 }}
                    className={`flex flex-col ${
                      entry.speaker === "user"
                        ? "items-end"
                        : "items-start"
                    }`}
                  >
                    <span
                      className={`text-[8px] uppercase tracking-wider mb-0.5 font-mono ${
                        entry.speaker === "caller"
                          ? "text-red-400/60"
                          : "text-blue-600/60"
                      }`}
                    >
                      {entry.speaker === "caller"
                        ? "Unknown Caller"
                        : "You"}{" "}
                      • {entry.timestamp}
                    </span>
                    <div
                      className={`max-w-[85%] px-3 py-2 rounded-2xl text-[11px] leading-relaxed ${
                        entry.speaker === "caller"
                          ? "bg-red-500/10 text-slate-700 rounded-bl-sm border border-red-500/10"
                          : "bg-blue-500/10 text-slate-700 rounded-br-sm border border-cyan-500/10"
                      }`}
                    >
                      {entry.text}
                    </div>
                  </motion.div>
                ))}
                <div ref={transcriptEndRef} />
              </div>
            </div>

            {/* ── Manual Input Area (only in manual mode) ─── */}
            {mode === "manual" && !appsLocked && (
              <div className="mx-3 mb-2 flex flex-col gap-1.5">
                {/* Speaker toggle */}
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => setActiveSpeaker("caller")}
                    className={`flex-1 py-1 rounded-md text-[9px] font-bold font-mono tracking-wider text-center border transition-all ${
                      activeSpeaker === "caller"
                        ? "bg-red-500/15 border-red-500/30 text-red-400"
                        : "bg-slate-50 border-slate-200 text-slate-400 hover:text-slate-500"
                    }`}
                  >
                    📞 CALLER
                  </button>
                  <button
                    onClick={() => setActiveSpeaker("user")}
                    className={`flex-1 py-1 rounded-md text-[9px] font-bold font-mono tracking-wider text-center border transition-all ${
                      activeSpeaker === "user"
                        ? "bg-blue-500/15 border-blue-200 text-blue-600"
                        : "bg-slate-50 border-slate-200 text-slate-400 hover:text-slate-500"
                    }`}
                  >
                    🙋 YOU
                  </button>
                </div>

                {/* Text input */}
                <div className="flex items-end gap-1.5">
                  <textarea
                    ref={inputRef}
                    value={inputText}
                    onChange={(e) => setInputText(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder={
                      activeSpeaker === "caller"
                        ? "Type what the scammer says…"
                        : "Type your response…"
                    }
                    rows={2}
                    className="flex-1 bg-slate-100 border border-slate-200 rounded-xl px-3 py-2 text-[11px] text-slate-700 placeholder-gray-600 resize-none focus:outline-none focus:border-blue-300 focus:ring-1 focus:ring-cyan-500/20 transition-all font-mono"
                    disabled={appsLocked}
                  />
                  <motion.button
                    onClick={toggleListening}
                    disabled={appsLocked}
                    className={`p-2.5 rounded-xl transition-all ${
                      isListening
                        ? "bg-red-500/20 text-red-500 animate-pulse border border-red-500/50"
                        : "bg-slate-100 text-slate-500 hover:bg-white/10"
                    }`}
                  >
                    {isListening ? <MicOff size={16} /> : <Mic size={16} />}
                  </motion.button>
                  <motion.button
                    onClick={handleSend}
                    disabled={!inputText.trim() || appsLocked}
                    className={`p-2.5 rounded-xl transition-all ${
                      inputText.trim() && !isAnalyzing
                        ? "bg-gradient-to-r from-cyan-500 to-blue-600 text-slate-900 shadow-lg shadow-cyan-500/20"
                        : "bg-slate-100 text-slate-400 cursor-not-allowed"
                    }`}
                    whileTap={
                      inputText.trim() && !isAnalyzing
                        ? { scale: 0.9 }
                        : undefined
                    }
                  >
                    {isAnalyzing ? (
                      <Loader2 size={16} className="animate-spin" />
                    ) : (
                      <Send size={16} />
                    )}
                  </motion.button>
                </div>
              </div>
            )}

            {/* Home indicator */}
            <div className="flex-shrink-0 flex justify-center pb-2">
              <div className="w-[100px] h-[4px] bg-gray-700 rounded-full" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
