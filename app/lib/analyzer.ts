// ─────────────────────────────────────────────────────────────
// AI Guardian — Threat Analysis Engine (Hybrid Architecture)
// LLM handles classification, Deterministic code handles scoring
// ─────────────────────────────────────────────────────────────

export interface KeywordMatch {
  term: string;
  category: string;
  weight: number;
}

export interface NlpSignals {
  urgency_level: "LOW" | "ELEVATED" | "CRITICAL";
  authority_impersonation: boolean;
  financial_pressure: boolean;
  isolation_tactics: boolean;
  legal_intimidation: boolean;
  emotional_manipulation: boolean;
}

export interface AnalysisResult {
  analysis_id: string;
  timestamp: string;
  speaker_classification: string;
  input_text: string;
  threat_assessment: {
    delta: number;
    cumulative_index: number;
    stage: "INITIATION" | "MANIPULATION" | "COMPLIANCE";
    confidence: number;
  };
  extracted_keywords: KeywordMatch[];
  nlp_signals: NlpSignals;
  recommended_actions: string[];
  scam_type: string;
  explanation: string;
}

let analysisCounter = 0;
let conversationHistory: { speaker: string; text: string }[] = [];

// ── Cumulative Signal Accumulator ─────────────────────────────
const signalAccumulator = {
  authority_impersonation: false,
  financial_pressure: false,
  isolation_tactics: false,
  legal_intimidation: false,
  emotional_manipulation: false,
  user_compliance: false,
};

function getActiveSignalCount(): number {
  return Object.values(signalAccumulator).filter(Boolean).length;
}

function getSignalSummary(): string {
  const active: string[] = [];
  if (signalAccumulator.authority_impersonation) active.push("Authority Impersonation");
  if (signalAccumulator.financial_pressure) active.push("Financial Pressure");
  if (signalAccumulator.isolation_tactics) active.push("Isolation Tactics");
  if (signalAccumulator.legal_intimidation) active.push("Legal Intimidation");
  if (signalAccumulator.emotional_manipulation) active.push("Emotional Manipulation");
  if (signalAccumulator.user_compliance) active.push("User Compliance");
  return active.length > 0 ? active.join(", ") : "None yet";
}

// ── Deterministic Scoring Engine ──────────────────────────────
// The LLM classifies. This code scores. No more guessing numbers.
const SIGNAL_SCORES: Record<string, number> = {
  authority_impersonation: 8,
  legal_intimidation: 10,
  isolation_tactics: 12,
  emotional_manipulation: 7,
  financial_pressure: 18,
};

function calculateDelta(
  nlp: NlpSignals,
  userSentiment: "confused" | "compliant" | "resistant" | "neutral",
  speaker: "caller" | "user"
): { delta: number; reason: string } {

  // User messages
  if (speaker === "user") {
    if (userSentiment === "compliant") {
      signalAccumulator.user_compliance = true;
      return { delta: 10, reason: "User is showing signs of compliance/fear — the scam is working" };
    }
    if (userSentiment === "resistant") {
      return { delta: 0, reason: "User is resisting the scam — threat does not increase" };
    }
    // confused or neutral
    return { delta: 0, reason: "User is asking questions or confused — scam has not progressed" };
  }

  // Caller messages — score based on which NEW signals are present
  let totalDelta = 0;
  const reasons: string[] = [];
  const newSignals: string[] = [];

  const signals: [string, boolean, string][] = [
    ["authority_impersonation", nlp.authority_impersonation, "Impersonating authority"],
    ["legal_intimidation", nlp.legal_intimidation, "Legal threats/intimidation"],
    ["isolation_tactics", nlp.isolation_tactics, "Isolation tactics (don't tell anyone)"],
    ["emotional_manipulation", nlp.emotional_manipulation, "Emotional pressure/urgency"],
    ["financial_pressure", nlp.financial_pressure, "Financial pressure (asking for money/OTP)"],
  ];

  for (const [key, active, label] of signals) {
    if (active) {
      const score = SIGNAL_SCORES[key] || 5;
      const alreadySeen = signalAccumulator[key as keyof typeof signalAccumulator];

      if (!alreadySeen) {
        // First time seeing this signal — full score
        totalDelta += score;
        newSignals.push(label);
        reasons.push(`+${score} for NEW signal: ${label}`);
      } else {
        // Signal was seen before — reduced score for reinforcement
        const reinforceScore = Math.round(score * 0.4);
        totalDelta += reinforceScore;
        reasons.push(`+${reinforceScore} for reinforcing: ${label}`);
      }
    }
  }

  // Cap per-message delta at 20
  totalDelta = Math.min(20, totalDelta);

  if (totalDelta === 0) {
    return { delta: 0, reason: "Caller's message did not contain clear scam indicators" };
  }

  const reasonStr = reasons.join(". ") + `. Threat Index increased by ${totalDelta} points.`;
  return { delta: totalDelta, reason: reasonStr };
}


export async function analyzeTranscript(
  text: string,
  speaker: "caller" | "user",
  previousThreat: number
): Promise<AnalysisResult> {
  analysisCounter++;
  const scanId = `SCAN-${String(analysisCounter).padStart(4, "0")}`;

  const signalSummary = getSignalSummary();
  const signalCount = getActiveSignalCount();

  // ── Simplified LLM prompt: classify only, no numbers ──────
  const systemPrompt = `You are the AI Guardian analyzing phone call transcripts for scam detection.

Your job is to CLASSIFY the message. Do NOT calculate threat scores — the scoring engine handles that.

Return ONLY a JSON response:
{
  "user_sentiment": "confused" | "compliant" | "resistant" | "neutral",
  // "confused" = user asking questions, doesn't understand ("What is this about?", "I haven't done anything")
  // "compliant" = user showing fear/agreeing ("I'm nervous", "OK I'll send it", "What should I do sir?", "I'm not sure...")
  // "resistant" = user pushing back ("This is a scam", "I'll hang up")
  // "neutral" = normal conversation, greetings, acknowledgments

  "extracted_keywords": [ { "term": "string", "category": "string", "weight": number } ],

  "nlp_signals": {
    "urgency_level": "LOW" | "ELEVATED" | "CRITICAL",
    "authority_impersonation": boolean, // Is caller pretending to be police/officer/authority?
    "financial_pressure": boolean, // Is caller asking for money, OTP, transfers?
    "isolation_tactics": boolean, // Is caller saying don't tell anyone, don't call lawyer?
    "legal_intimidation": boolean, // Is caller threatening arrest, warrant, legal action?
    "emotional_manipulation": boolean // Is caller creating panic, urgency, or fear?
  },

  "scam_type": "string", // e.g. "Digital Arrest", "Lottery Scam", "No Threat Detected"
  "explanation": "string" // Brief explanation of what was detected in this message
}

Rules:
- Output strictly valid JSON. No markdown.
- Set nlp_signals booleans to true ONLY if THIS specific message contains that signal.
- For user_sentiment: "confused" and "neutral" are NOT compliance. Only use "compliant" if the user is actively scared or agreeing to do what the caller says.`;

  // Add to history
  conversationHistory.push({ speaker, text });
  if (conversationHistory.length > 12) {
    conversationHistory.shift();
  }

  const historyString = conversationHistory
    .map((msg) => `${msg.speaker.toUpperCase()}: "${msg.text}"`)
    .join("\n");

  const userMessage = `CONVERSATION:
${historyString}

SIGNALS DETECTED SO FAR: ${signalSummary} (${signalCount}/6)
Speaker of latest message: ${speaker.toUpperCase()}

Classify the LATEST message. Respond with JSON:`;

  try {
    const response = await fetch("http://127.0.0.1:11434/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "llama3:latest",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userMessage }
        ],
        format: "json",
        stream: false,
        options: {
          temperature: 0.1
        }
      })
    });

    if (!response.ok) {
      throw new Error(`Ollama API error: ${response.status} ${response.statusText}`);
    }

    const data = await response.json();
    const llmResult = JSON.parse(data.message.content);

    const nlp: NlpSignals = llmResult.nlp_signals || {
      urgency_level: "LOW",
      authority_impersonation: false,
      financial_pressure: false,
      isolation_tactics: false,
      legal_intimidation: false,
      emotional_manipulation: false
    };

    const userSentiment = llmResult.user_sentiment || "neutral";

    // ── Deterministic scoring — LLM never touches these numbers ──
    const { delta: finalDelta, reason } = calculateDelta(nlp, userSentiment, speaker);

    // Update the signal accumulator permanently
    if (nlp.authority_impersonation) signalAccumulator.authority_impersonation = true;
    if (nlp.financial_pressure) signalAccumulator.financial_pressure = true;
    if (nlp.isolation_tactics) signalAccumulator.isolation_tactics = true;
    if (nlp.legal_intimidation) signalAccumulator.legal_intimidation = true;
    if (nlp.emotional_manipulation) signalAccumulator.emotional_manipulation = true;

    const cumulativeThreat = Math.min(100, previousThreat + finalDelta);

    // Determine stage
    let stage: "INITIATION" | "MANIPULATION" | "COMPLIANCE";
    if (cumulativeThreat < 35) {
      stage = "INITIATION";
    } else if (cumulativeThreat < 70) {
      stage = "MANIPULATION";
    } else {
      stage = "COMPLIANCE";
    }

    // Determine recommended actions
    const actions: string[] = [];
    if (cumulativeThreat >= 50 && previousThreat < 50) {
      actions.push("DEPLOY_WARNING_BANNER");
      actions.push("NOTIFY_USER_SUBTLE");
    }
    if (cumulativeThreat >= 75 && previousThreat < 75) {
      actions.push("ESCALATE_TO_HIGH_ALERT");
      actions.push("PREPARE_FINANCIAL_LOCKDOWN");
    }
    if (cumulativeThreat >= 90 && previousThreat < 90) {
      actions.push("MUTE_CALL");
      actions.push("LOCK_FINANCIAL_APPS");
      actions.push("ALERT_EMERGENCY_CONTACTS");
      actions.push("SPEAK_TTS_WARNING");
    }

    // Build explanation combining LLM reasoning + deterministic scoring
    const explanation = `${reason} ${llmResult.explanation || ""}`.trim();

    return {
      analysis_id: scanId,
      timestamp: new Date().toISOString(),
      speaker_classification: speaker === "caller" ? "UNKNOWN_CALLER" : "DEVICE_USER",
      input_text: text,
      threat_assessment: {
        delta: finalDelta,
        cumulative_index: cumulativeThreat,
        stage,
        confidence: 0.95
      },
      extracted_keywords: llmResult.extracted_keywords || [],
      nlp_signals: nlp,
      recommended_actions: actions,
      scam_type: llmResult.scam_type || "Unknown",
      explanation
    };

  } catch (error) {
    console.error("Failed to run Ollama analysis:", error);

    return {
      analysis_id: scanId,
      timestamp: new Date().toISOString(),
      speaker_classification: speaker === "caller" ? "UNKNOWN_CALLER" : "DEVICE_USER",
      input_text: text,
      threat_assessment: {
        delta: 0,
        cumulative_index: previousThreat,
        stage: previousThreat < 35 ? "INITIATION" : previousThreat < 70 ? "MANIPULATION" : "COMPLIANCE",
        confidence: 0.0
      },
      extracted_keywords: [{ term: "LLM_ERROR", category: "System", weight: 0 }],
      nlp_signals: {
        urgency_level: "LOW",
        authority_impersonation: false,
        financial_pressure: false,
        isolation_tactics: false,
        legal_intimidation: false,
        emotional_manipulation: false
      },
      recommended_actions: [],
      scam_type: "Ollama Connection Failed",
      explanation: "Fallback due to connection error."
    };
  }
}

/**
 * Reset the analysis counter (useful for session resets)
 */
export function resetAnalyzer() {
  analysisCounter = 0;
  conversationHistory = [];
  signalAccumulator.authority_impersonation = false;
  signalAccumulator.financial_pressure = false;
  signalAccumulator.isolation_tactics = false;
  signalAccumulator.legal_intimidation = false;
  signalAccumulator.emotional_manipulation = false;
  signalAccumulator.user_compliance = false;
}
