import { NextRequest, NextResponse } from "next/server";
import { analyzeTranscript, resetAnalyzer } from "@/app/lib/analyzer";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { text, speaker, previousThreat, action } = body;

    // Handle reset action
    if (action === "reset") {
      resetAnalyzer();
      return NextResponse.json({ status: "reset", message: "Analyzer reset successfully" });
    }

    // Validate inputs
    if (!text || typeof text !== "string") {
      return NextResponse.json(
        { error: "Missing or invalid 'text' field" },
        { status: 400 }
      );
    }

    if (!speaker || !["caller", "user"].includes(speaker)) {
      return NextResponse.json(
        { error: "'speaker' must be 'caller' or 'user'" },
        { status: 400 }
      );
    }

    const threat = typeof previousThreat === "number" ? previousThreat : 0;

    // Run analysis
    const result = await analyzeTranscript(text, speaker, threat);

    return NextResponse.json(result);
  } catch (error) {
    console.error("Analysis API error:", error);
    return NextResponse.json(
      { error: "Internal analysis error" },
      { status: 500 }
    );
  }
}
