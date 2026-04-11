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

export async function analyzeTranscript(
  text: string,
  speaker: "caller" | "user",
  previousThreat: number
): Promise<AnalysisResult> {
  analysisCounter++;
  const scanId = `SCAN-${String(analysisCounter).padStart(4, "0")}`;

  const systemPrompt = `You are the AI Guardian Threat Analysis Engine inside a banking app.
Your job is to analyze real-time phone call transcripts and detect if the user is being scammed (e.g., Digital Arrest, Lottery Scam, Tech Support Scam, OTP Fraud, etc.).

Analyze the latest message and return ONLY a JSON response matching this schema:
{
  "threat_delta": number, // Amount to increase the threat index (0 to 25). Only increase if the caller is saying threatening/scam things. If the user is speaking, it's usually 0.
  "extracted_keywords": [ { "term": "string", "category": "string", "weight": number } ], // e.g. "lottery", "OTP", "CBI", "transfer money"
  "nlp_signals": {
    "urgency_level": "LOW" | "ELEVATED" | "CRITICAL",
    "authority_impersonation": boolean,
    "financial_pressure": boolean,
    "isolation_tactics": boolean,
    "legal_intimidation": boolean,
    "emotional_manipulation": boolean
  },
  "scam_type": "string", // e.g. "Lottery Scam", "Digital Arrest", "No Threat Detected"
  "explanation": "string" // MUST explicitly state how much you increased the threat index by and WHY. Example: "Because the caller demanded an OTP and used a physical threat, the Threat Index was increased by 25 points."
}

IMPORTANT:
- You must output strictly valid JSON.
- Do not output any markdown formatting, only the JSON block.
- Threat delta should be aggressive (e.g. 15-25) if clear scam language is used (like "non-bailable warrant" or "won a prize").`;

  // Add to history and keep last 8 messages for context
  conversationHistory.push({ speaker, text });
  if (conversationHistory.length > 8) {
    conversationHistory.shift();
  }

  const historyString = conversationHistory
    .map((msg) => `${msg.speaker.toUpperCase()}: "${msg.text}"`)
    .join("\n");

  const userMessage = `Recent Conversation History:\n${historyString}\n\nTarget to Analyze: The latest message.\nPrevious Threat Index: ${previousThreat}\nRespond with JSON:`;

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

    // Calculate new cumulative
    const delta = Math.min(25, Math.max(0, llmResult.threat_delta || 0));
    // Neutralize delta if it's the user talking
    const finalDelta = speaker === "user" ? 0 : delta;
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
}
