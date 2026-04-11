# Agentic AI Guardian: Digital Arrest Simulator

A Next.js Hackathon MVP demonstrating a real-time, proactive AI system that intercepts and intervenes in scam calls. 

## 🚀 Features

- **Hands-Free Voice Interception (Web Speech API):** Seamlessly talk naturally into the browser. The system listens in the background via a continuous wiretap mode, transcribes speech, and automatically parses dialogue chunks as they occur without manual clicking.
- **Premium User Experience:** Built with a stunning, modern light theme leveraging dynamic frosted glassmorphism cards, Google's "Outfit" typography, and slick Framer Motion micro-animations perfectly suited for a premium banking UX.
- **Local LLM Backend:** Powered by a local Ollama instance running `llama3:latest` for intelligent, semantic threat analysis without cloud dependencies or latency (also includes a lightning-fast heuristics fallback).
- **Explainable AI (XAI) Engine:** An integrated XAI Reasoning panel that dynamically streams exactly *how* and *why* the AI computed a threat level in plain English, directly citing contextual dialog.
- **Empathic Vulnerability Detection:** Unlike basic systems that only parse scammer keywords, this AI evaluates the interaction dynamically. If a user states they are nervous or frightened, it marks the psychological manipulation as successful and aggressively spikes the Threat Index. 
- **Parallel Asynchronous Processing:** Transcripts instantly populate the UI while background AI queues seamlessly process the heavy inference logic, ensuring the presentation never stutters.
- **Proactive AI Interventions:** Based on the threat level, the AI can:
  - Deploy warning banners
  - Actively lock down integrated financial applications
  - Mute suspicious calls

## 🛠️ Tech Stack

- **Frontend:** Next.js 16 (App Router), React, Tailwind CSS
- **Animations:** Framer Motion
- **Voice:** Web Speech API
- **Icons:** Lucide React
- **Backend/AI:** Next.js API Routes, Ollama (`llama3:latest`) local execution

## ⚡ Getting Started

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Ensure Ollama is running locally:**
   Make sure the Ollama daemon is running on `http://127.0.0.1:11434` with the `llama3:latest` model, as the backend API routes directly to it for threat processing.
   ```bash
   ollama serve
   ```

3. **Start the development server:**
   ```bash
   npm run dev
   ```

4. **Open the app:**
   Navigate to [http://localhost:3000](http://localhost:3000)

## 🎯 How it Works 

The backend API (`/api/analyze`) processes simulated microphone inputs. As it detects predatory behaviors (legal intimidation, financial extraction, isolation tactics) it incrementally builds a "Threat Index". When certain thresholds are reached, the "AI Guardian" executes pre-scripted agentic code hooks to protect the user directly at the OS level.
