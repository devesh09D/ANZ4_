// ─────────────────────────────────────────────────────────────
// AI Guardian — Threat Analysis Engine (Ollama Integration)
// Connects to local Ollama instance (e.g. llama3) for real AI analysis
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
// Tracks which scam signals have been detected across the ENTIRE conversation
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

export async function analyzeTranscript(
  text: string,
  speaker: "caller" | "user",
  previousThreat: number
): Promise<AnalysisResult> {
  analysisCounter++;
  const scanId = `SCAN-${String(analysisCounter).padStart(4, "0")}`;

  const signalCount = getActiveSignalCount();
  const signalSummary = getSignalSummary();

  const systemPrompt = `You are the AI Guardian Threat Analysis Engine inside a banking app.
Your job is to analyze real-time phone call transcripts and detect if the user is being scammed (e.g., Digital Arrest, Lottery Scam, Tech Support Scam, OTP Fraud, etc.).

CRITICAL SOCIAL INTELLIGENCE RULES:

The threat index should ONLY increase when the SCAM IS PROGRESSING. You must understand the psychology:

1. CALLER says something threatening/manipulative → INCREASE threat_delta based on severity:
   - Claiming to be police/CBI/officer/federal authority → 15-20 (authority_impersonation)
   - "You have a warrant" / "legal action" / "your account is linked to crime" → 15-20 (legal_intimidation)
   - "Don't tell anyone" / "This is confidential" / "Don't contact a lawyer" → 15-20 (isolation_tactics)
   - "Transfer money" / "secure your funds" / "verification payment" → 20-25 (financial_pressure)
   - "Act now or else" / "immediately" / "time is running out" → 10-15 (emotional_manipulation)
   - When MULTIPLE signals appear in the same message, use the HIGHEST delta, not the average.

2. USER shows CONFUSION or DENIAL (e.g., "I don't understand", "I haven't done anything", "What is this about?") → threat_delta = 0. The scam has NOT progressed.

3. USER shows FEAR or COMPLIANCE (e.g., "I am getting nervous", "OK I will send the OTP", "Please don't arrest me", "What should I do sir?", "I'm not sure…") → INCREASE threat_delta (10-20). The scam IS working.

4. USER shows RESISTANCE (e.g., "This sounds like a scam", "I'm going to hang up") → threat_delta = 0.

SIGNAL STACKING: As the conversation progresses and multiple scam tactics accumulate, EACH NEW caller tactic should receive a HIGHER delta because the overall pattern becomes more dangerous. A caller who has ALREADY impersonated authority AND made legal threats AND is now asking for money is FAR more dangerous than a first-time caller.

Analyze the latest message and return ONLY a JSON response:
{
  "threat_delta": number, // 0 to 25. Be aggressive for caller scam tactics. Use full range.
  "extracted_keywords": [ { "term": "string", "category": "string", "weight": number } ],
  "nlp_signals": {
    "urgency_level": "LOW" | "ELEVATED" | "CRITICAL",
    "authority_impersonation": boolean,
    "financial_pressure": boolean,
    "isolation_tactics": boolean,
    "legal_intimidation": boolean,
    "emotional_manipulation": boolean
  },
  "scam_type": "string",
  "explanation": "string" // MUST state the delta, what the speaker said, and WHY based on the rules.
}

IMPORTANT:
- Output strictly valid JSON only. No markdown.
- If the USER is confused or asking questions, threat_delta MUST be 0.
- If the CALLER uses clear scam language, DO NOT be conservative. Use 15-25.`;

  // Add to history and keep last 12 messages for context
  conversationHistory.push({ speaker, text });
  if (conversationHistory.length > 12) {
    conversationHistory.shift();
  }

  const historyString = conversationHistory
    .map((msg) => `${msg.speaker.toUpperCase()}: "${msg.text}"`)
    .join("\n");

  const userMessage = `CONVERSATION CONTEXT:
${historyString}

ACCUMULATED SCAM SIGNALS SO FAR: ${signalSummary} (${signalCount}/6 signals triggered)
Previous Threat Index: ${previousThreat}%

Target: Analyze the LATEST message only.
Respond with JSON:`;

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

    // ── Update the Signal Accumulator ──────────────────────────
    const nlp = llmResult.nlp_signals;
    if (nlp) {
      if (nlp.authority_impersonation) signalAccumulator.authority_impersonation = true;
      if (nlp.financial_pressure) signalAccumulator.financial_pressure = true;
      if (nlp.isolation_tactics) signalAccumulator.isolation_tactics = true;
      if (nlp.legal_intimidation) signalAccumulator.legal_intimidation = true;
      if (nlp.emotional_manipulation) signalAccumulator.emotional_manipulation = true;
    }

    // ── Signal Boost: amplify delta based on accumulated signals ──
    let llmDelta = Math.min(25, Math.max(0, llmResult.threat_delta || 0));
    const currentSignals = getActiveSignalCount();

    // If LLM returned a positive delta AND we have multiple signals stacked,
    // boost the delta to reflect the compounding danger
    if (llmDelta > 0 && currentSignals >= 3) {
      const boostMultiplier = 1 + (currentSignals - 2) * 0.3; // 3 signals = 1.3x, 4 = 1.6x, 5 = 1.9x
      llmDelta = Math.min(25, Math.round(llmDelta * boostMultiplier));
    }

    const finalDelta = llmDelta;
    const cumulativeThreat = Math.min(100, previousThreat + finalDelta);

    // Track user compliance signal
    if (speaker === "user" && finalDelta > 0) {
      signalAccumulator.user_compliance = true;
    }

    // Determine stage
    let stage: "INITIATION" | "MANIPULATION" | "COMPLIANCE";
    if (cumulativeThreat < 35) {
      stage = "INITIATION";
    } else if (cumulativeThreat < 70) {
      stage = "MANIPULATION";
    } else {
      stage = "COMPLIANCE";
    }

    // Determine recommended actions based on cumulative threat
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
      nlp_signals: llmResult.nlp_signals || {
        urgency_level: "LOW",
        authority_impersonation: false,
        financial_pressure: false,
        isolation_tactics: false,
        legal_intimidation: false,
        emotional_manipulation: false
      },
      recommended_actions: actions,
      scam_type: llmResult.scam_type || "Unknown",
      explanation: llmResult.explanation || "No reasoning provided."
    };

  } catch (error) {
    console.error("Failed to run Ollama analysis:", error);

    // Provide a fallback response if Ollama is down to avoid crashing the app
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
  // Reset signal accumulator
  signalAccumulator.authority_impersonation = false;
  signalAccumulator.financial_pressure = false;
  signalAccumulator.isolation_tactics = false;
  signalAccumulator.legal_intimidation = false;
  signalAccumulator.emotional_manipulation = false;
  signalAccumulator.user_compliance = false;
}
