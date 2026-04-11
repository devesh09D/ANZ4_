"use client";

import { motion, AnimatePresence } from "framer-motion";
import {
  Activity,
  Brain,
  ShieldCheck,
  ShieldAlert,
  ShieldX,
  AlertTriangle,
  Zap,
  Eye,
  Cpu,
  Loader2,
  Server,
} from "lucide-react";
import ThreatGauge from "./ThreatGauge";
import type { AnalysisResult } from "../lib/analyzer";

interface TelemetryPanelProps {
  threatLevel: number;
  currentStage: "INITIATION" | "MANIPULATION" | "COMPLIANCE" | "IDLE";
  detectedKeywords: { keyword: string; category: string; timestamp: string }[];
  latestAnalysis: AnalysisResult | null;
  isRunning: boolean;
  agenticActions: string[];
  isAnalyzing: boolean;
}

const stageConfig = {
  IDLE: {
    color: "text-slate-500",
    bg: "bg-gray-500/10",
    border: "border-gray-500/20",
    icon: ShieldCheck,
    label: "SYSTEM IDLE",
  },
  INITIATION: {
    color: "text-blue-600",
    bg: "bg-blue-500/10",
    border: "border-blue-500/20",
    icon: Eye,
    label: "INITIATION",
  },
  MANIPULATION: {
    color: "text-amber-600",
    bg: "bg-amber-500/10",
    border: "border-amber-500/20",
    icon: AlertTriangle,
    label: "MANIPULATION",
  },
  COMPLIANCE: {
    color: "text-red-500",
    bg: "bg-red-500/10",
    border: "border-red-500/20",
    icon: ShieldX,
    label: "COMPLIANCE",
  },
};

const stageOrder: Array<"INITIATION" | "MANIPULATION" | "COMPLIANCE"> = [
  "INITIATION",
  "MANIPULATION",
  "COMPLIANCE",
];

export default function TelemetryPanel({
  threatLevel,
  currentStage,
  detectedKeywords,
  latestAnalysis,
  isRunning,
  agenticActions,
  isAnalyzing,
}: TelemetryPanelProps) {
  return (
    <div className="flex flex-col gap-4 h-full">
      {/* Header */}
      <div className="flex items-center gap-3 mb-1">
        <div className="p-2 rounded-lg bg-blue-500/10 border border-blue-500/20">
          <Brain size={20} className="text-blue-600" />
        </div>
        <div>
          <h2 className="text-lg font-bold gradient-text-light">
            AI Guardian Telemetry
          </h2>
          <p className="text-[11px] text-slate-500 font-mono">
            Real-time threat analysis engine
          </p>
        </div>
        <div className="ml-auto flex items-center gap-3">
          {/* Backend status indicator */}
          <div className="flex items-center gap-1.5 px-2 py-1 rounded-md bg-slate-50 border border-slate-200">
            <Server size={10} className="text-purple-600" />
            <span className="text-[9px] text-slate-500 font-mono">
              /api/analyze
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            {isAnalyzing ? (
              <Loader2 size={12} className="text-blue-600 animate-spin" />
            ) : (
              <div
                className={`w-2 h-2 rounded-full ${
                  isRunning ? "bg-green-500 animate-pulse" : "bg-gray-600"
                }`}
              />
            )}
            <span className="text-[10px] text-slate-500 font-mono">
              {isAnalyzing ? "PROCESSING" : isRunning ? "ACTIVE" : "STANDBY"}
            </span>
          </div>
        </div>
      </div>

      {/* Threat Gauge */}
      <div className="glass-card p-4">
        <ThreatGauge value={threatLevel} />
        {/* Scam Type Badge */}
        {latestAnalysis && latestAnalysis.scam_type !== "No Threat Detected" && (
          <motion.div
            className="mt-3 text-center"
            initial={{ opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            key={latestAnalysis.scam_type}
          >
            <span className="text-[9px] text-slate-500 font-mono uppercase tracking-wider">
              Detected Scam Type
            </span>
            <div className="mt-1 inline-block px-3 py-1 rounded-full bg-red-500/10 border border-red-500/20 text-red-400 text-[11px] font-bold font-mono tracking-wide">
              🎯 {latestAnalysis.scam_type}
            </div>
          </motion.div>
        )}
      </div>

      {/* Scam Stage Pipeline */}
      <div className="glass-card p-4">
        <div className="flex items-center gap-2 mb-3">
          <Cpu size={14} className="text-slate-500" />
          <span className="text-[11px] text-slate-500 font-mono uppercase tracking-wider">
            Scam Stage Classification
          </span>
        </div>
        <div className="flex items-center gap-1">
          {stageOrder.map((s, idx) => {
            const cfg = stageConfig[s];
            const isActive =
              currentStage !== "IDLE" &&
              stageOrder.indexOf(currentStage as typeof s) >= idx;
            const isCurrent = currentStage === s;
            return (
              <div key={s} className="flex items-center gap-1 flex-1">
                <motion.div
                  className={`flex-1 py-2 px-2 rounded-lg text-center text-[9px] font-bold font-mono tracking-wider border transition-all duration-500 ${
                    isActive
                      ? `${cfg.bg} ${cfg.border} ${cfg.color}`
                      : "bg-slate-50 border-slate-200 text-slate-400"
                  } ${isCurrent ? "ring-1 ring-offset-1 ring-offset-transparent" : ""}`}
                  style={
                    isCurrent
                      ? {
                          ringColor:
                            s === "INITIATION"
                              ? "rgba(0,240,255,0.3)"
                              : s === "MANIPULATION"
                              ? "rgba(245,158,11,0.3)"
                              : "rgba(239,68,68,0.3)",
                        }
                      : {}
                  }
                  animate={isCurrent ? { scale: [1, 1.03, 1] } : {}}
                  transition={{
                    duration: 1.5,
                    repeat: Infinity,
                    ease: "easeInOut",
                  }}
                >
                  {cfg.label}
                </motion.div>
                {idx < stageOrder.length - 1 && (
                  <span className="text-slate-400 text-[10px]">→</span>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* XAI Explanation */}
      {(latestAnalysis?.explanation || isAnalyzing) && (
        <div className="glass-card p-4">
          <div className="flex items-center gap-2 mb-2">
            <Brain size={14} className={isAnalyzing ? "text-blue-600 animate-pulse" : "text-purple-600"} />
            <span className="text-[11px] text-slate-500 font-mono uppercase tracking-wider">
              {isAnalyzing && !latestAnalysis?.explanation ? "AI is reasoning..." : "XAI Reasoning"}
            </span>
            {isAnalyzing && latestAnalysis?.explanation && (
              <span className="ml-auto text-[9px] text-blue-600 animate-pulse font-mono tracking-wider">
                UPDATING...
              </span>
            )}
          </div>
          {isAnalyzing && !latestAnalysis?.explanation ? (
             <div className="flex flex-col gap-2 mt-3 animate-pulse">
                <div className="h-2 w-full bg-blue-500/20 rounded" />
                <div className="h-2 w-3/4 bg-blue-500/20 rounded" />
                <div className="h-2 w-1/2 bg-blue-500/20 rounded" />
             </div>
          ) : (
            <p className={`text-[12px] text-slate-700 leading-relaxed font-sans mt-2 border-l-2 pl-3 transition-colors ${isAnalyzing ? 'border-blue-200' : 'border-purple-300'}`}>
              {latestAnalysis?.explanation}
            </p>
          )}
        </div>
      )}

      {/* Detected Keywords Feed */}
      <div className="glass-card p-4 flex-shrink-0">
        <div className="flex items-center gap-2 mb-3">
          <Zap size={14} className="text-amber-600" />
          <span className="text-[11px] text-slate-500 font-mono uppercase tracking-wider">
            Detected Keywords
          </span>
          <span className="ml-auto text-[10px] text-slate-400 font-mono">
            {detectedKeywords.length} found
          </span>
        </div>
        <div className="max-h-[120px] overflow-y-auto space-y-1.5">
          <AnimatePresence mode="popLayout">
            {detectedKeywords
              .slice(-8)
              .reverse()
              .map((kw, idx) => (
                <motion.div
                  key={`${kw.keyword}-${kw.timestamp}-${idx}`}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  transition={{ duration: 0.3, delay: idx * 0.05 }}
                  className="flex items-center gap-2 text-[10px]"
                >
                  <span className="text-red-400 font-mono">▸</span>
                  <span className="text-blue-500 font-mono font-medium flex-shrink-0">
                    &ldquo;{kw.keyword}&rdquo;
                  </span>
                  <span className="text-slate-400">—</span>
                  <span className="text-amber-600/80 font-mono truncate">
                    {kw.category}
                  </span>
                </motion.div>
              ))}
          </AnimatePresence>
          {detectedKeywords.length === 0 && (
            <p className="text-slate-400 text-[10px] font-mono text-center py-2">
              Awaiting input signal...
            </p>
          )}
        </div>
      </div>

      {/* AI Reasoning JSON Feed — now showing actual backend response */}
      <div className="glass-card p-4 flex-1 min-h-0">
        <div className="flex items-center gap-2 mb-3">
          <Activity size={14} className="text-purple-600" />
          <span className="text-[11px] text-slate-500 font-mono uppercase tracking-wider">
            Backend API Response
          </span>
          {isAnalyzing && (
            <div className="ml-auto flex items-center gap-1">
              <Loader2 size={10} className="text-purple-600 animate-spin" />
              <span className="text-[9px] text-purple-600 font-mono">
                ANALYZING
              </span>
            </div>
          )}
        </div>
        <div className="max-h-[200px] overflow-y-auto rounded-lg bg-white/80 border border-slate-200 p-3 font-mono text-[10px] leading-relaxed">
          {latestAnalysis ? (
            <motion.pre
              key={latestAnalysis.analysis_id}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.3 }}
              className="whitespace-pre-wrap break-words"
            >
              <JsonHighlight data={latestAnalysis} />
            </motion.pre>
          ) : (
            <pre className="text-slate-400">
              {`{\n  "status": "AWAITING_SIGNAL",\n  "engine": "guardian-ai-v2.1",\n  "endpoint": "/api/analyze",\n  "method": "POST",\n  "ready": true\n}`}
            </pre>
          )}
        </div>
      </div>

      {/* Agentic Actions Log */}
      <AnimatePresence>
        {agenticActions.length > 0 && (
          <motion.div
            className="glass-card p-4"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
          >
            <div className="flex items-center gap-2 mb-2">
              <ShieldAlert size={14} className="text-red-400" />
              <span className="text-[11px] text-slate-500 font-mono uppercase tracking-wider">
                Agentic Actions Taken
              </span>
            </div>
            <div className="space-y-1.5">
              {agenticActions.map((action, idx) => (
                <motion.div
                  key={idx}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: idx * 0.1 }}
                  className="flex items-start gap-2 text-[10px]"
                >
                  <span className="text-green-400 mt-0.5">✓</span>
                  <span className="text-slate-700 font-mono">{action}</span>
                </motion.div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ── JSON syntax highlighter ──────────────────────────────── */
function JsonHighlight({ data }: { data: object }) {
  const colorize = (json: string): JSX.Element[] => {
    const parts: JSX.Element[] = [];

    const lines = json.split("\n");
    lines.forEach((line, lineIdx) => {
      const tokens: JSX.Element[] = [];

      const allMatches: {
        start: number;
        end: number;
        type: string;
        value: string;
      }[] = [];

      // Find keys
      const keyRegex = /"([^"]+)":/g;
      let match;
      while ((match = keyRegex.exec(line)) !== null) {
        allMatches.push({
          start: match.index,
          end: match.index + match[0].length,
          type: "key",
          value: match[0],
        });
      }

      // Find string values
      const strRegex = /: "([^"]*)"/g;
      while ((match = strRegex.exec(line)) !== null) {
        allMatches.push({
          start: match.index + 2,
          end: match.index + match[0].length,
          type: "string",
          value: `"${match[1]}"`,
        });
      }

      // Find numbers
      const numRegex = /: (\d+\.?\d*)/g;
      while ((match = numRegex.exec(line)) !== null) {
        allMatches.push({
          start: match.index + 2,
          end: match.index + match[0].length,
          type: "number",
          value: match[1],
        });
      }

      // Find booleans
      const boolRegex = /: (true|false)/g;
      while ((match = boolRegex.exec(line)) !== null) {
        allMatches.push({
          start: match.index + 2,
          end: match.index + match[0].length,
          type: "bool",
          value: match[1],
        });
      }

      allMatches.sort((a, b) => a.start - b.start);

      if (allMatches.length === 0) {
        tokens.push(
          <span key={`line-${lineIdx}`} className="json-bracket">
            {line}
          </span>
        );
      } else {
        let cursor = 0;
        allMatches.forEach((m, mIdx) => {
          if (cursor < m.start) {
            tokens.push(
              <span key={`pre-${lineIdx}-${mIdx}`} className="json-bracket">
                {line.slice(cursor, m.start)}
              </span>
            );
          }
          const className =
            m.type === "key"
              ? "json-key"
              : m.type === "string"
              ? "json-string"
              : m.type === "number"
              ? "json-number"
              : "json-bool";
          tokens.push(
            <span key={`match-${lineIdx}-${mIdx}`} className={className}>
              {line.slice(m.start, m.end)}
            </span>
          );
          cursor = m.end;
        });
        if (cursor < line.length) {
          tokens.push(
            <span key={`post-${lineIdx}`} className="json-bracket">
              {line.slice(cursor)}
            </span>
          );
        }
      }

      parts.push(
        <span key={`line-${lineIdx}`}>
          {tokens}
          {lineIdx < lines.length - 1 && "\n"}
        </span>
      );
    });

    return parts;
  };

  const jsonStr = JSON.stringify(data, null, 2);
  return <>{colorize(jsonStr)}</>;
}
