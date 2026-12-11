/**
 * ClearMed Server-Side Environment Configuration & Health Auditor
 * Audits required credentials for Google Gemini API, Bhashini ULCA, Supabase, and Twilio.
 * Zero paid OCR API dependency (Tesseract.js local engine).
 */

export interface ServiceConfigStatus {
  service: string;
  configured: boolean;
  message: string;
  setupUrl: string;
}

export interface SystemConfigReport {
  ocrEngine: ServiceConfigStatus;
  gemini: ServiceConfigStatus;
  openai?: ServiceConfigStatus;
  bhashini: ServiceConfigStatus;
  supabase: ServiceConfigStatus;
  twilio: ServiceConfigStatus;
  allEssentialConfigured: boolean;
}

export function auditSystemConfiguration(): SystemConfigReport {
  const geminiKey = process.env.GEMINI_API_KEY;
  const bhashiniUserId = process.env.BHASHINI_USER_ID;
  const bhashiniApiKey = process.env.BHASHINI_API_KEY;
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const twilioSid = process.env.TWILIO_ACCOUNT_SID;
  const twilioAuth = process.env.TWILIO_AUTH_TOKEN;

  const ocrEngine: ServiceConfigStatus = {
    service: "Tesseract.js OCR (Open-Source)",
    configured: true,
    message: "Free, local OCR active for JPG, PNG, WebP, and multi-page PDF documents.",
    setupUrl: "https://github.com/naptha/tesseract.js",
  };

  const gemini: ServiceConfigStatus = {
    service: "Google Gemini API Clinical Extraction",
    configured: Boolean(geminiKey && geminiKey.trim().length > 10),
    message: geminiKey
      ? "Google Gemini API key configured for clinical medication entity extraction."
      : "GEMINI_API_KEY is missing. Add your free key to .env.local to enable Gemini structured extraction.",
    setupUrl: "https://aistudio.google.com/app/apikey",
  };

  const bhashini: ServiceConfigStatus = {
    service: "Bhashini ULCA Speech & Translation",
    configured: Boolean(
      bhashiniUserId &&
        bhashiniApiKey &&
        bhashiniUserId.trim().length > 3 &&
        bhashiniApiKey.trim().length > 10
    ),
    message:
      bhashiniUserId && bhashiniApiKey
        ? "Bhashini ULCA credentials are configured."
        : "BHASHINI_USER_ID and/or BHASHINI_API_KEY are missing. Register at https://bhashini.gov.in/ulca to generate credentials.",
    setupUrl: "https://bhashini.gov.in/ulca/",
  };

  const supabase: ServiceConfigStatus = {
    service: "Supabase Database & Storage",
    configured: Boolean(supabaseUrl && supabaseAnon),
    message:
      supabaseUrl && supabaseAnon
        ? "Supabase client is configured."
        : "NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY are missing.",
    setupUrl: "https://supabase.com/dashboard",
  };

  const twilio: ServiceConfigStatus = {
    service: "Twilio WhatsApp Business API",
    configured: Boolean(twilioSid && twilioAuth),
    message:
      twilioSid && twilioAuth
        ? "Twilio credentials configured."
        : "TWILIO_ACCOUNT_SID and TWILIO_AUTH_TOKEN are missing.",
    setupUrl: "https://console.twilio.com/",
  };

  return {
    ocrEngine,
    gemini,
    openai: gemini, // backward compatibility
    bhashini,
    supabase,
    twilio,
    allEssentialConfigured: gemini.configured && bhashini.configured,
  };
}
