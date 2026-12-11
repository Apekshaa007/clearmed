# ClearMed (क्लियरमेड) 🌿

> **AI-Powered Medical Communication Assistant for Indian Vernacular Dialects & Automated WhatsApp Medication Adherence.**

[![License: MIT](https://img.shields.io/badge/License-MIT-emerald.svg)](https://opensource.org/licenses/MIT)
[![Next.js](https://img.shields.io/badge/Next.js-14.2-black?logo=next.js)](https://nextjs.org/)
[![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL%20%2B%20Edge-3ECF8E?logo=supabase)](https://supabase.com/)
[![Twilio](https://img.shields.io/badge/Twilio-WhatsApp%20Business-F22F46?logo=twilio)](https://www.twilio.com/)
[![Bhashini](https://img.shields.io/badge/Bhashini-ULCA%20Dialect%20ASR-blue)](https://bhashini.gov.in/ulca/)
[![Gemini](https://img.shields.io/badge/Google-Gemini%20Flash-4285F4?logo=google)](https://aistudio.google.com/)

---

## 📖 Overview & Problem Statement

Over **65% of chronic disease patients in India experience treatment dropouts** due to two compounding barriers:
1. **The Dialect & Literacy Barrier**: Medical prescriptions and discharge summaries are almost exclusively written in technical English or Latin shorthand (e.g. `Tab. Metformin 500mg PO TID PC`), while over 500 million patients speak regional dialects (Bhojpuri, Maithili, Magahi, Tamil, Bengali) that generic voice assistants fail to recognize.
2. **The App-Fatigue Barrier**: Rural and semi-urban patients rarely download specialized healthcare mobile applications due to storage limits and cognitive friction, but are daily active users of **WhatsApp**.

**ClearMed** closes this critical gap:
- **Medication Adherence via WhatsApp**: Automated daily dose notifications sent directly on WhatsApp in the patient's mother tongue. Patients log adherence by replying *"Taken"* (`ले लिया`) or uploading a picture of the pill. Overdue doses (>90 minutes) automatically trigger gentle caregiver escalations via `pg_cron`.
- **Vernacular Voice Mode**: Integrates the Government of India's **Bhashini ULCA** speech models to accurately identify regional dialects, perform phonetic ASR transcription, and translate symptoms and clinical queries into standard pharmacological English.
- **Prescription Decoder**: Free, local OCR powered by **Tesseract.js** for images and multi-page PDFs (rendered via Canvas + PDF.js), coupled with Google Gemini API acting as a clinical pharmacist to extract medications, strengths, frequencies, and durations. Patients can review and correct recognized handwriting before generating their schedule.

---

## 🏛️ Architecture

```
                       ┌────────────────────────────────────────────────────────┐
                       │                   PATIENT CHANNELS                     │
                       │  • WhatsApp Interface (Replies, Pill Photos)           │
                       │  • Web Application (Voice Recorder, Rx Uploader)       │
                       └───────────────────┬────────────────────────────────────┘
                                           │
                                           ▼
                       ┌────────────────────────────────────────────────────────┐
                       │           NEXT.JS 14 (APP ROUTER) API GATEWAY          │
                       │  • /api/whatsapp/webhook (HMAC Signature Verified)     │
                       │  • /api/prescription/parse (OCR + Clinical Extractor)  │
                       │  • /api/voice/transcribe (15s Timeout, Dialect Race)   │
                       └───────────┬───────────────────────┬────────────────────┘
                                   │                       │
                 ┌─────────────────▼────────┐     ┌────────▼────────────────────┐
                 │       AI & OCR           │     │     COMMUNICATION ENGINE    │
                 │  • Tesseract.js (Local)  │     │  • Twilio WhatsApp API      │
                 │  • Bhashini ULCA ASR/NMT │     │  • Multilingual Prompts     │
                 │  • Google Gemini API     │     │  • Caregiver Alert Dispatch │
                 └─────────────────┬────────┘     └────────┬────────────────────┘
                                   │                       │
                                   ▼                       ▼
                       ┌────────────────────────────────────────────────────────┐
                       │                 SUPABASE INFRASTRUCTURE                │
                       │  • Postgres with Row-Level Security (RLS)              │
                       │  • pg_cron 5-Minute Evaluation Job                     │
                       │  • Deno Edge Function (/send-reminders)                │
                       │  • Storage Buckets (prescriptions, dose-verifications) │
                       └────────────────────────────────────────────────────────┘
```

---

## ✨ Core Features

| Feature | Description |
| :--- | :--- |
| **WhatsApp Adherence Engine** | Automated personalized reminders sent via Twilio WhatsApp with day-part emojis (`☀️`, `🌤`, `🌙`). Accepts text acknowledgements and visual photo proofs. |
| **Vernacular Voice Mode** | Real-time audio recording in WebM Opus format, processed through Bhashini ULCA pipelines with 3× exponential backoff and 15s timeout protection. |
| **Prescription Decoder** | Optical character recognition on doctor slips, enforcing a 30-character minimum legibility threshold and extracting structured dosing schedules. |
| **Caregiver Escalation** | Supabase `pg_cron` worker evaluates overdue doses every 5 minutes; if a dose remains pending >90 min, an escalation notification is sent to the caregiver. |
| **Interactive 3D Landing** | Hardware-accelerated Three.js scenes featuring a floating two-tone pharmaceutical capsule, 400 drifting particles, and an interactive 12-marker regional dialect globe. |
| **Clinician Cockpit** | Comprehensive provider dashboard displaying population adherence rates, 7-day cohort compliance graphs, and one-click manual patient check-in nudges. |

---

## 🛠️ Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Framework** | Next.js 14 (App Router) + TypeScript (Strict Mode) |
| **Styling & Design** | Tailwind CSS + shadcn/ui design tokens + Framer Motion |
| **3D Graphics** | Three.js (r160) + Canvas Procedural Textures + Bezier Curves |
| **Database & Auth** | Supabase (PostgreSQL, Storage, Row-Level Security, Edge Functions) |
| **Adherence Messaging**| Twilio WhatsApp Business API with HMAC-SHA1 Webhook Validation |
| **Dialect Speech** | Bhashini ULCA API (dhruva-api.bhashini.gov.in) |
| **Document OCR** | Tesseract.js + @napi-rs/canvas + PDF.js (Free & Local) |
| **Clinical Intelligence** | Google Gemini API (`@google/genai` structured clinical schema) |
| **Job Scheduling** | Supabase `pg_cron` + Deno Edge Functions |

---

## 🚀 Step-by-Step Setup Instructions

### 1. Clone the Repository
```bash
git clone https://github.com/your-org/clearmed.git
cd clearmed
```

### 2. Install Dependencies
```bash
npm install
```

### 3. Create Supabase Project & Run Migrations
1. Sign in to [Supabase](https://supabase.com/) and create a new project.
2. In the Supabase Dashboard, open the **SQL Editor**.
3. Copy and execute the contents of `supabase/migrations/001_schema.sql`. This provisions the 6 core tables (`patients`, `prescriptions`, `medications`, `doses`, `escalations`, `voice_interactions`), enables Row Level Security (RLS), and sets up the `pg_cron` overdue evaluation routine.
4. Navigate to **Storage** in the Supabase Dashboard and create two public buckets:
   - `prescriptions`
   - `dose-verifications`

### 4. Configure Environment Variables
Copy `.env.example` to `.env.local`:
```bash
cp .env.example .env.local
```
Fill in your credentials as detailed in `.env.example`.

### 5. Set Up Twilio WhatsApp Sandbox
1. Create a free account at [Twilio Console](https://console.twilio.com/).
2. In the Twilio Console, navigate to **Messaging** > **Try it out** > **Send a WhatsApp message**.
3. Follow the instructions to join your sandbox by sending the activation keyword (e.g., `join <sandbox-code>`) from your WhatsApp phone to `+1 415 523 8886`.
4. Copy your **Account SID**, **Auth Token**, and set `TWILIO_WHATSAPP_NUMBER=whatsapp:+14155238886` in `.env.local`.

### 6. Register Bhashini ULCA API
1. Navigate to the Government of India [Bhashini ULCA Portal](https://bhashini.gov.in/ulca/).
2. Register for developer access and generate your API Key and User ID.
3. Add `BHASHINI_API_KEY` and `BHASHINI_USER_ID` to `.env.local`.

### 7. Run the Development Server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser. Note: Prescription OCR is powered completely free and locally via Tesseract.js (no paid OCR API setup required).

### 9. Expose Webhook for Twilio WhatsApp (Local Testing)
To receive incoming WhatsApp messages and status callbacks locally:
```bash
npx ngrok http 3000
```
Copy your forwarding HTTPS URL (e.g., `https://abcd-123.ngrok-free.app`) and configure it in Twilio Console under **Messaging > Settings > WhatsApp Sandbox Settings**:
- **WHEN A MESSAGE COMES IN**: `https://abcd-123.ngrok-free.app/api/whatsapp/webhook` (HTTP POST)

---

## 📡 API Endpoint Reference

| Method | Endpoint | Description | Payload / Parameters |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/whatsapp/webhook` | Receives incoming WhatsApp messages & photos from Twilio. Validates HMAC signature. | `FormData` (Twilio Webhook Body) |
| `POST` | `/api/whatsapp/send-reminder` | Dispatches on-demand or scheduled WhatsApp reminder to a patient. | `{ phone, medicationName, dosage, languageCode }` or `{ doseId }` |
| `POST` | `/api/prescription/parse` | Ingests prescription image/PDF, runs OCR + GPT-4o, and creates dose schedules. | `multipart/form-data` with `file`, `patientPhone`, `languageCode` |
| `POST` | `/api/voice/transcribe` | Ingests audio base64, runs dialect detection, Bhashini ASR, and clinical translation. | `{ audioBase64: string, hintLanguage?: string }` |

---

## 🗣️ Supported Vernacular Dialects

ClearMed currently supports 14 key Indian languages and regional dialects via Bhashini ULCA:

| Language / Dialect | BCP-47 Code | Primary Region |
| :--- | :--- | :--- |
| **Bhojpuri (भोजपुरी)** | `bho` | Bihar, Eastern Uttar Pradesh |
| **Hindi (हिन्दी)** | `hi` | Northern & Central India |
| **Tamil (தமிழ்)** | `ta` | Tamil Nadu, Puducherry |
| **Telugu (తెలుగు)** | `te` | Andhra Pradesh, Telangana |
| **Bengali (বাংলা)** | `bn` | West Bengal, Tripura |
| **Marathi (मराठी)** | `mr` | Maharashtra |
| **Maithili (मैथिली)** | `mai` | Northern Bihar, Mithila Region |
| **Magahi (मगही)** | `mag` | South Bihar |
| **Gujarati (ગુજરાતી)** | `gu` | Gujarat |
| **Kannada (ಕನ್ನಡ)** | `kn` | Karnataka |
| **Malayalam (മലയാളം)** | `ml` | Kerala |
| **Punjabi (ਪੰਜਾਬੀ)** | `pa` | Punjab |
| **Chhattisgarhi (छत्तीसगढ़ी)** | `hne` | Chhattisgarh |
| **Urdu (اردو)** | `ur` | Pan-India |

---

## 🔒 Security & Compliance

- **Zero `any` TypeScript Policy**: Strict type checking across all data transfer objects, external payloads, and database records.
- **Webhook Authenticity**: Every request to `/api/whatsapp/webhook` undergoes timing-safe HMAC-SHA1 validation against your Twilio Auth Token.
- **Row Level Security (RLS)**: Database tables enforce strict PostgreSQL security policies separating public patient self-service from authenticated clinician views.
- **Fail-Safe Timeouts**: All external API calls to Bhashini ULCA, Twilio, and Google Gemini are capped with 12–15 second `AbortController` timeouts to prevent hanging connections.

---

## 🤝 Contributing

Contributions are welcome! Please follow these steps:
1. Fork the repository.
2. Create a feature branch: `git checkout -b feature/dialect-expansion`.
3. Commit your changes: `git commit -m 'Add support for Odia dialect'`.
4. Push to the branch: `git push origin feature/dialect-expansion`.
5. Open a Pull Request.

---

## 📄 License

This project is licensed under the [MIT License](LICENSE).
