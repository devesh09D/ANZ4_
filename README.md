# Agentic AI Guardian: Digital Arrest Simulator

A Next.js Hackathon MVP demonstrating a real-time, proactive AI system that intercepts and intervenes in scam calls. 

## 🚀 Features

- **Real-Time Threat Telemetry:** Live dashboard showing scam stage classification (Initiation, Manipulation, Compliance), detected keywords, and a real-time threat index gauge.
- **Local LLM Backend:** Powered by a local Ollama instance running `llama3:latest` for intelligent, semantic threat analysis without cloud dependencies or latency (also includes a lightning-fast heuristics fallback).
- **Proactive AI Interventions:** Based on the threat level, the AI can:
  - Deploy warning banners
  - Actively lock down integrated financial applications
  - Mute suspicious calls
- **Dual Mode Simulator:**
  - **Manual Mode:** Type scammer dialogue in real-time to test the AI.
  - **Auto Demo Mode:** Pre-recorded transcript plays out to guarantee a flawless live presentation.
- **Cyberpunk Dark Theme:** Polished, responsive UI using Tailwind CSS, Framer Motion, and custom glassmorphism.

## 🛠️ Tech Stack

- **Frontend:** Next.js 16 (App Router), React, Tailwind CSS
- **Animations:** Framer Motion
- **Icons:** Lucide React
- **Backend/AI:** Next.js API Routes, Ollama (`llama3:latest`) local execution

## ⚡ Getting Started

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Ensure Ollama is running locally:**
   Make sure the Ollama daemon is running on `http://127.0.0.1:11434` with the `llama3:latest` model, as the backend API routes directly to it for threat processing.

3. **Start the development server:**
   ```bash
   npm run dev
   ```

4. **Open the app:**
   Navigate to [http://localhost:3000](http://localhost:3000)

## 🎯 How it Works 

The backend API (`/api/analyze`) processes simulated microphone inputs. As it detects predatory behaviors (legal intimidation, financial extraction, isolation tactics) it incrementally builds a "Threat Index". When certain thresholds are reached, the "AI Guardian" executes pre-scripted agentic code hooks to protect the user directly at the OS level.
