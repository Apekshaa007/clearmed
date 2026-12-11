/**
 * ClearMed Twilio WhatsApp Business API Integration
 * Handles reminder generation with Google Gemini API, caregiver escalations, incoming webhook processing, and signature verification.
 */

import crypto from "crypto";
import twilio from "twilio";
import { GoogleGenAI } from "@google/genai";
import { TwilioWebhookBody } from "./types";
import { createAdminClient } from "./supabase/server";

/**
 * Returns an initialized Twilio client instance
 */
function getTwilioClient(): twilio.Twilio {
  const accountSid = process.env.TWILIO_ACCOUNT_SID;
  const authToken = process.env.TWILIO_AUTH_TOKEN;

  if (!accountSid || !authToken) {
    throw new Error("TWILIO_ACCOUNT_SID and TWILIO_AUTH_TOKEN must be configured.");
  }

  return twilio(accountSid, authToken);
}

/**
 * Formats a phone number into WhatsApp international format
 */
function formatWhatsAppNumber(phone: string): string {
  const cleaned = phone.replace(/[^\d+]/g, "");
  const withPlus = cleaned.startsWith("+") ? cleaned : `+${cleaned}`;
  return withPlus.startsWith("whatsapp:") ? withPlus : `whatsapp:${withPlus}`;
}

/**
 * Generates an empathetic reminder text in the target language using Google Gemini
 */
async function generateReminderText(
  medication: string,
  dosage: string,
  languageCode: string
): Promise<string> {
  const hour = new Date().getHours();
  const timeEmoji = hour < 12 ? "☀️" : hour < 17 ? "🌤" : "🌙";

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    // Deterministic fallback if Gemini key is not provided
    return `${timeEmoji} ClearMed Reminder: Please take your dose of ${medication} (${dosage}). Reply with "Taken" or send a photo once done.`;
  }

  try {
    const ai = new GoogleGenAI({ apiKey });
    const configuredModel = process.env.GEMINI_MODEL;
    const candidateModels = Array.from(
      new Set([configuredModel, "gemini-3.1-flash-lite", "gemini-3.5-flash-lite", "gemini-3.8-flash"].filter(Boolean) as string[])
    );
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 12000);

    const prompt =
      "You are ClearMed, an empathetic medical assistant. Compose a brief (maximum 2 sentences) medication reminder " +
      `in the language/dialect with ISO code "${languageCode}". ` +
      "Politely remind the patient to take the specified medicine with water and reply with 'Taken' or send a photo. " +
      `Include this emoji: ${timeEmoji}. Keep it warm, polite, and simple.\n\n` +
      `Medicine: ${medication}\nDosage: ${dosage}`;

    let text: string | undefined;
    for (const model of candidateModels) {
      try {
        const response = await ai.models.generateContent({
          model,
          contents: prompt,
          config: {
            abortSignal: controller.signal,
            temperature: 0.3,
          },
        });
        text = response.text?.trim();
        if (text) break;
      } catch {
        continue;
      }
    }

    clearTimeout(timeoutId);
    return text || `${timeEmoji} Time for your ${medication} (${dosage}). Reply Taken!`;
  } catch {
    return `${timeEmoji} ClearMed Reminder: Please take your dose of ${medication} (${dosage}). Reply with "Taken" once taken.`;
  }
}

/**
 * 1. Send WhatsApp Medication Reminder via Twilio
 */
export async function sendReminder(
  phone: string,
  medication: string,
  dosage: string,
  languageCode: string = "hi"
): Promise<string> {
  const client = getTwilioClient();
  const fromNumber = process.env.TWILIO_WHATSAPP_NUMBER;

  if (!fromNumber) {
    throw new Error("TWILIO_WHATSAPP_NUMBER is not configured.");
  }

  const messageBody = await generateReminderText(medication, dosage, languageCode);
  const to = formatWhatsAppNumber(phone);
  const from = formatWhatsAppNumber(fromNumber);

  const message = await client.messages.create({
    from,
    to,
    body: messageBody,
  });

  return message.sid;
}

/**
 * 2. Send Gentle Caregiver Escalation when multiple doses are missed
 */
export async function sendEscalation(
  caregiverPhone: string,
  patientName: string,
  medicationName: string,
  missedCount: number,
  lang: string = "hi"
): Promise<void> {
  const client = getTwilioClient();
  const fromNumber = process.env.TWILIO_WHATSAPP_NUMBER;

  if (!fromNumber) {
    throw new Error("TWILIO_WHATSAPP_NUMBER is not configured.");
  }

  let text: string;
  if (lang === "en") {
    text = `⚠️ ClearMed Caregiver Notice: ${patientName} has missed ${missedCount} dose(s) of ${medicationName}. Please check in to assist them.`;
  } else {
    text = `⚠️ ClearMed सूचना: ${patientName} की ${medicationName} की ${missedCount} खुराक छूट गई है। कृपया सुनिश्चित करें कि वे अपनी दवा समय पर ले लें।`;
  }

  await client.messages.create({
    from: formatWhatsAppNumber(fromNumber),
    to: formatWhatsAppNumber(caregiverPhone),
    body: text,
  });
}

/**
 * 3. Handle Incoming WhatsApp Webhook Messages
 * - Intent /taken/ -> mark dose as taken
 * - Media attachment -> download and attach verification photo
 * - Fallback -> resend pending dose reminder
 */
export async function handleIncomingMessage(body: TwilioWebhookBody): Promise<void> {
  const supabase = createAdminClient();
  const rawSender = body.From || "";
  const phone = rawSender.replace(/^whatsapp:/, "").trim();
  const text = (body.Body || "").trim();

  // Find patient record
  const { data: patient } = await supabase
    .from("patients")
    .select("id, name, language_code")
    .eq("phone_whatsapp", phone)
    .single();

  if (!patient) {
    // If patient not registered by exact phone, lookup by ending digits or log
    return;
  }

  // Find active pending dose for this patient
  const { data: pendingDoses } = await supabase
    .from("doses")
    .select(`
      id,
      scheduled_at,
      status,
      medication:medications (
        id,
        name,
        dosage
      )
    `)
    .eq("status", "pending")
    .order("scheduled_at", { ascending: true })
    .limit(1);

  const currentDose = pendingDoses?.[0];

  const takenPattern = /taken|✅|ले लिया|खा लिया|li|haan|done|took/i;
  const isTakenAck = takenPattern.test(text);

  if (isTakenAck && currentDose) {
    await supabase
      .from("doses")
      .update({
        status: "taken",
        taken_at: new Date().toISOString(),
      })
      .eq("id", currentDose.id);
    return;
  }

  // Handle photo verification
  if (body.MediaUrl0 && currentDose) {
    try {
      const mediaResponse = await fetch(body.MediaUrl0);
      const arrayBuffer = await mediaResponse.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);
      const filename = `dose_${currentDose.id}_${Date.now()}.jpg`;

      const { data: uploadData, error: uploadError } = await supabase.storage
        .from("dose-verifications")
        .upload(filename, buffer, {
          contentType: body.MediaContentType0 || "image/jpeg",
          upsert: true,
        });

      if (!uploadError && uploadData) {
        const { data: publicUrlData } = supabase.storage
          .from("dose-verifications")
          .getPublicUrl(filename);

        await supabase
          .from("doses")
          .update({
            status: "taken",
            taken_at: new Date().toISOString(),
            photo_url: publicUrlData.publicUrl,
          })
          .eq("id", currentDose.id);
      }
    } catch (e) {
      console.error("Failed to process dose photo verification:", e);
    }
    return;
  }

  // If neither, resend reminder for the pending medication
  if (currentDose && currentDose.medication) {
    // Cast medication object
    const med = Array.isArray(currentDose.medication)
      ? currentDose.medication[0]
      : currentDose.medication;

    if (med) {
      await sendReminder(phone, med.name, med.dosage, patient.language_code || "hi");
    }
  }
}

/**
 * 4. Validates Twilio Request Signature using HMAC-SHA1
 */
export function validateTwilioSignature(
  req: Request,
  bodyParams: Record<string, string> = {}
): boolean {
  const authToken = process.env.TWILIO_AUTH_TOKEN;
  if (!authToken) return false;

  const twilioSignature = req.headers.get("x-twilio-signature") || "";
  if (!twilioSignature) return false;

  const url = req.url;

  // Use Twilio's official validation algorithm:
  // Sort parameters alphabetically by key, append key+value to URL, HMAC-SHA1 with authToken, Base64
  const sortedKeys = Object.keys(bodyParams).sort();
  let dataToSign = url;
  for (const key of sortedKeys) {
    dataToSign += `${key}${bodyParams[key]}`;
  }

  const expectedSignature = crypto
    .createHmac("sha1", authToken)
    .update(dataToSign, "utf8")
    .digest("base64");

  return crypto.timingSafeEqual(
    Buffer.from(twilioSignature),
    Buffer.from(expectedSignature)
  );
}
