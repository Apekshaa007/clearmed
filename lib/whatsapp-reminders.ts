/**
 * ClearMed WhatsApp Notifications & Server-Side Medication Reminder Engine
 * Integrates directly with Twilio WhatsApp Sandbox, enforcing:
 * - Real Sandbox message dispatching
 * - Patient consent validation
 * - Duplicate notification prevention
 * - Accurate status tracking (accepted, queued, sent, delivered, failed)
 * - Safe server-side credential isolation
 * - Reliable file-backed & Supabase persistence
 */

import fs from "fs";
import path from "path";
import twilio from "twilio";
import { GoogleGenAI } from "@google/genai";
import {
  NotificationDeliveryStatus,
  WhatsAppNotificationLog,
  PatientMedicationSchedule,
  ScheduledDoseSlot,
  MedicationTiming,
} from "./types";
import { generateDoseSlots } from "./scheduler";
import { createAdminClient } from "./supabase/server";

const STORE_PATH = path.resolve(process.cwd(), "data", "whatsapp-store.json");

interface WhatsAppStoreData {
  schedules: PatientMedicationSchedule[];
  logs: WhatsAppNotificationLog[];
}

/**
 * Loads the server-side persistent store
 */
function loadStore(): WhatsAppStoreData {
  try {
    if (!fs.existsSync(STORE_PATH)) {
      const initial: WhatsAppStoreData = { schedules: [], logs: [] };
      fs.mkdirSync(path.dirname(STORE_PATH), { recursive: true });
      fs.writeFileSync(STORE_PATH, JSON.stringify(initial, null, 2), "utf8");
      return initial;
    }
    const raw = fs.readFileSync(STORE_PATH, "utf8");
    return JSON.parse(raw);
  } catch (err) {
    console.error("Error reading WhatsApp store:", err);
    return { schedules: [], logs: [] };
  }
}

/**
 * Saves to the server-side persistent store
 */
function saveStore(data: WhatsAppStoreData): void {
  try {
    fs.mkdirSync(path.dirname(STORE_PATH), { recursive: true });
    fs.writeFileSync(STORE_PATH, JSON.stringify(data, null, 2), "utf8");
  } catch (err) {
    console.error("Error saving WhatsApp store:", err);
  }
}

/**
 * Validates and formats an E.164 phone number
 */
export function validatePhoneNumber(phone: string): {
  isValid: boolean;
  formatted: string;
  error?: string;
} {
  if (!phone || typeof phone !== "string") {
    return { isValid: false, formatted: "", error: "Phone number is missing or empty." };
  }

  // Remove whitespace, dashes, parentheses
  let cleaned = phone.replace(/[\s\(\)\-]/g, "");

  // Remove leading 'whatsapp:' if provided
  cleaned = cleaned.replace(/^whatsapp:/i, "");

  // If no leading +, ensure valid international format
  if (!cleaned.startsWith("+")) {
    // If it's a 10-digit Indian number without country code, prepend +91
    if (/^[6-9]\d{9}$/.test(cleaned)) {
      cleaned = `+91${cleaned}`;
    } else {
      cleaned = `+${cleaned}`;
    }
  }

  // E.164 regex: + followed by 7 to 15 digits
  const e164Regex = /^\+[1-9]\d{6,14}$/;
  if (!e164Regex.test(cleaned)) {
    return {
      isValid: false,
      formatted: cleaned,
      error: `Invalid phone number format: "${phone}". Must be an E.164 international phone number (e.g. +919876543210).`,
    };
  }

  return { isValid: true, formatted: cleaned };
}

/**
 * Formats a phone number for the Twilio WhatsApp API
 */
export function formatWhatsAppAddress(phone: string): string {
  const { formatted } = validatePhoneNumber(phone);
  return `whatsapp:${formatted}`;
}

/**
 * Returns an initialized Twilio client or null if credentials are not configured
 */
export function getTwilioClient(): {
  client: twilio.Twilio;
  fromNumber: string;
  accountSid: string;
} {
  const accountSid = process.env.TWILIO_ACCOUNT_SID;
  const authToken = process.env.TWILIO_AUTH_TOKEN;
  const fromNumber = process.env.TWILIO_WHATSAPP_NUMBER || "whatsapp:+14155238886";

  if (!accountSid || !authToken) {
    throw new Error(
      "TWILIO_ACCOUNT_SID and TWILIO_AUTH_TOKEN must be configured in environment variables."
    );
  }

  const client = twilio(accountSid, authToken);
  return { client, fromNumber, accountSid };
}

/**
 * Generates an empathetic reminder text in the target language using Google Gemini
 */
export async function generateReminderBody(
  medication: string,
  dosage: string,
  languageCode: string = "hi"
): Promise<string> {
  const hour = new Date().getHours();
  const timeEmoji = hour < 12 ? "☀️" : hour < 17 ? "🌤" : "🌙";

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return `${timeEmoji} ClearMed Reminder: Please take your dose of ${medication} (${dosage}). Reply with "Taken" or send a photo once done.`;
  }

  try {
    const ai = new GoogleGenAI({ apiKey });
    const configuredModel = process.env.GEMINI_MODEL;
    const candidateModels = Array.from(
      new Set(
        [
          configuredModel,
          "gemini-2.5-flash",
          "gemini-3.1-flash-lite",
          "gemini-3.5-flash-lite",
          "gemini-3.8-flash",
        ].filter(Boolean) as string[]
      )
    );

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 8000);

    const prompt =
      "You are ClearMed, a caring healthcare assistant. Write a short (maximum 2 sentences) medication reminder " +
      `in the language with ISO code "${languageCode}". ` +
      "Remind the patient politely to take the medicine with water and reply 'Taken' or send a pill photo. " +
      `Include this emoji: ${timeEmoji}.\n\n` +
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
    return text || `${timeEmoji} ClearMed: Time to take ${medication} (${dosage}). Reply 'Taken' once taken!`;
  } catch {
    return `${timeEmoji} ClearMed Reminder: Please take your dose of ${medication} (${dosage}). Reply with "Taken" once taken.`;
  }
}

export interface SendReminderOptions {
  phone: string;
  medicationName: string;
  dosage: string;
  languageCode?: string;
  patientConsent?: boolean;
  doseId?: string;
  scheduledTime?: string;
  forceSend?: boolean; // bypass duplicate prevention only if explicitly requested
}

export interface SendReminderResult {
  success: boolean;
  code: string;
  messageSid?: string;
  status: NotificationDeliveryStatus;
  sentTo?: string;
  messageBody?: string;
  error?: string;
  twilioCode?: number;
  moreInfo?: string;
  sandboxNotice?: string;
}

/**
 * Dispatches a medication reminder via Twilio WhatsApp Sandbox
 * Enforces phone validation, consent, and duplicate prevention.
 */
export async function sendMedicationReminder(
  options: SendReminderOptions
): Promise<SendReminderResult> {
  const {
    phone,
    medicationName,
    dosage,
    languageCode = "hi",
    patientConsent = true,
    doseId,
    scheduledTime,
    forceSend = false,
  } = options;

  // 1. Phone number format validation
  const phoneValidation = validatePhoneNumber(phone);
  if (!phoneValidation.isValid) {
    return {
      success: false,
      code: "INVALID_PHONE_NUMBER",
      status: "failed",
      error: phoneValidation.error,
    };
  }
  const formattedPhone = phoneValidation.formatted;

  // 2. Patient consent check
  if (patientConsent !== true) {
    return {
      success: false,
      code: "CONSENT_REQUIRED",
      status: "failed",
      error:
        "Patient consent is required to dispatch WhatsApp medication reminders. Please verify patient opt-in.",
    };
  }

  // 3. Duplicate prevention check
  const store = loadStore();
  const existingLog = store.logs.find((log) => {
    if (doseId && log.doseId === doseId) {
      return log.status !== "failed";
    }
    // If no doseId, check same phone + medication within past 2 hours
    if (log.patientPhone === formattedPhone && log.medicationName === medicationName) {
      const logTime = new Date(log.sentAt).getTime();
      const twoHoursAgo = Date.now() - 2 * 60 * 60 * 1000;
      return logTime > twoHoursAgo && log.status !== "failed";
    }
    return false;
  });

  if (existingLog && !forceSend) {
    const duplicateLog: WhatsAppNotificationLog = {
      id: `log-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      doseId,
      patientPhone: formattedPhone,
      medicationName,
      dosage,
      languageCode,
      messageSid: existingLog.messageSid,
      status: existingLog.status,
      sentAt: new Date().toISOString(),
      isDuplicate: true,
      errorMessage: `Duplicate reminder prevented. Prior notification SID: ${existingLog.messageSid}`,
    };
    store.logs.push(duplicateLog);
    saveStore(store);

    return {
      success: false,
      code: "DUPLICATE_NOTIFICATION_PREVENTED",
      status: existingLog.status,
      messageSid: existingLog.messageSid,
      sentTo: formattedPhone,
      error: `Duplicate reminder prevented: A notification was already sent to ${formattedPhone} for ${medicationName} (Message SID: ${existingLog.messageSid}).`,
    };
  }

  // 4. Twilio credentials check
  let twilioClientData: ReturnType<typeof getTwilioClient>;
  try {
    twilioClientData = getTwilioClient();
  } catch (credErr) {
    const errorMsg = credErr instanceof Error ? credErr.message : "Missing Twilio credentials.";
    return {
      success: false,
      code: "CREDENTIALS_MISSING",
      status: "failed",
      error: errorMsg,
    };
  }

  // 5. Generate message body
  const messageBody = await generateReminderBody(medicationName, dosage, languageCode);

  // 6. Attempt real Twilio dispatch
  const to = `whatsapp:${formattedPhone}`;
  const from = twilioClientData.fromNumber.startsWith("whatsapp:")
    ? twilioClientData.fromNumber
    : `whatsapp:${twilioClientData.fromNumber}`;

  try {
    const message = await twilioClientData.client.messages.create({
      from,
      to,
      body: messageBody,
    });

    const status = (message.status || "queued") as NotificationDeliveryStatus;

    // Record success in store
    const logEntry: WhatsAppNotificationLog = {
      id: `log-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      doseId,
      patientPhone: formattedPhone,
      medicationName,
      dosage,
      languageCode,
      messageSid: message.sid,
      status,
      sentAt: new Date().toISOString(),
    };
    store.logs.push(logEntry);

    // Update schedule slot if present
    if (doseId) {
      for (const schedule of store.schedules) {
        const slot = schedule.doseSlots.find((s) => s.id === doseId);
        if (slot) {
          slot.reminderSentAt = new Date().toISOString();
          slot.messageSid = message.sid;
          break;
        }
      }
    }

    saveStore(store);

    // Also update Supabase if configured
    try {
      if (doseId) {
        const supabase = createAdminClient();
        await supabase
          .from("doses")
          .update({ reminder_sent_at: new Date().toISOString() })
          .eq("id", doseId);
      }
    } catch {
      // Non-fatal if Supabase is unconfigured
    }

    return {
      success: true,
      code: "REMINDER_DISPATCHED",
      messageSid: message.sid,
      status,
      sentTo: formattedPhone,
      messageBody,
    };
  } catch (err: unknown) {
    const twilioErr = err as {
      code?: number;
      status?: number;
      message?: string;
      moreInfo?: string;
    };

    const errorMessage = twilioErr.message || "Twilio API error occurred.";
    const twilioCode = twilioErr.code || 500;

    let sandboxNotice: string | undefined;
    if (twilioCode === 572002 || twilioCode === 63015 || twilioCode === 21608) {
      sandboxNotice =
        "Twilio Sandbox Requirement: To receive messages from this sandbox, the recipient must text the sandbox join keyword (found in your Twilio Console under Messaging > Try it out) to +1 415 523 8886.";
    }

    // Record failed attempt in store
    const logEntry: WhatsAppNotificationLog = {
      id: `log-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      doseId,
      patientPhone: formattedPhone,
      medicationName,
      dosage,
      languageCode,
      status: "failed",
      sentAt: new Date().toISOString(),
      errorCode: twilioCode,
      errorMessage,
    };
    store.logs.push(logEntry);
    saveStore(store);

    return {
      success: false,
      code: "TWILIO_API_FAILURE",
      status: "failed",
      sentTo: formattedPhone,
      twilioCode,
      error: errorMessage,
      moreInfo: twilioErr.moreInfo,
      sandboxNotice,
    };
  }
}

/**
 * Sends a direct test message via Twilio WhatsApp Sandbox
 */
export async function sendDirectTestMessage(
  recipientPhone: string,
  customMessage?: string
): Promise<SendReminderResult> {
  const phoneValidation = validatePhoneNumber(recipientPhone);
  if (!phoneValidation.isValid) {
    return {
      success: false,
      code: "INVALID_PHONE_NUMBER",
      status: "failed",
      error: phoneValidation.error,
    };
  }

  let twilioClientData: ReturnType<typeof getTwilioClient>;
  try {
    twilioClientData = getTwilioClient();
  } catch (err) {
    return {
      success: false,
      code: "CREDENTIALS_MISSING",
      status: "failed",
      error: err instanceof Error ? err.message : "Missing Twilio credentials.",
    };
  }

  const formattedPhone = phoneValidation.formatted;
  const to = `whatsapp:${formattedPhone}`;
  const from = twilioClientData.fromNumber.startsWith("whatsapp:")
    ? twilioClientData.fromNumber
    : `whatsapp:${twilioClientData.fromNumber}`;

  const body =
    customMessage ||
    "🌿 ClearMed Twilio Sandbox Test: WhatsApp notification pipeline verified. Reply 'Taken' to simulate adherence logging.";

  try {
    const message = await twilioClientData.client.messages.create({
      from,
      to,
      body,
    });

    const status = (message.status || "queued") as NotificationDeliveryStatus;

    const store = loadStore();
    store.logs.push({
      id: `test-${Date.now()}`,
      patientPhone: formattedPhone,
      medicationName: "Test Notification",
      dosage: "1 dose",
      languageCode: "en",
      messageSid: message.sid,
      status,
      sentAt: new Date().toISOString(),
    });
    saveStore(store);

    return {
      success: true,
      code: "TEST_MESSAGE_DISPATCHED",
      messageSid: message.sid,
      status,
      sentTo: formattedPhone,
      messageBody: body,
    };
  } catch (err: unknown) {
    const twilioErr = err as {
      code?: number;
      message?: string;
      moreInfo?: string;
    };

    const errorMessage = twilioErr.message || "Twilio dispatch failed.";
    const twilioCode = twilioErr.code || 500;

    let sandboxNotice: string | undefined;
    if (twilioCode === 572002 || twilioCode === 63015) {
      sandboxNotice =
        "Twilio Sandbox Notice: This recipient has not yet joined your WhatsApp sandbox. Text your sandbox join code to +1 415 523 8886.";
    }

    const store = loadStore();
    store.logs.push({
      id: `test-${Date.now()}`,
      patientPhone: formattedPhone,
      medicationName: "Test Notification",
      dosage: "1 dose",
      languageCode: "en",
      status: "failed",
      sentAt: new Date().toISOString(),
      errorCode: twilioCode,
      errorMessage,
    });
    saveStore(store);

    return {
      success: false,
      code: "TWILIO_API_FAILURE",
      status: "failed",
      sentTo: formattedPhone,
      twilioCode,
      error: errorMessage,
      moreInfo: twilioErr.moreInfo,
      sandboxNotice,
    };
  }
}

/**
 * Registers an active medication schedule in the server-side scheduler
 */
export function registerMedicationSchedule(params: {
  patientId?: string;
  patientName: string;
  patientPhone: string;
  languageCode?: string;
  consentGiven: boolean;
  medicationName: string;
  dosage: string;
  timings: MedicationTiming[];
  durationDays: number;
  startDate?: string;
}): PatientMedicationSchedule {
  const store = loadStore();
  const startDateObj = params.startDate ? new Date(params.startDate) : new Date();

  // Generate slots across the prescribed duration
  const generatedSlots = generateDoseSlots(startDateObj, params.durationDays, params.timings);

  const doseSlots: ScheduledDoseSlot[] = generatedSlots.map((slot, idx) => ({
    id: `slot-${Date.now()}-${idx}`,
    scheduledAt: slot.scheduledAt.toISOString(),
    label: slot.label,
    status: "pending",
    reminderSentAt: null,
    messageSid: null,
  }));

  const schedule: PatientMedicationSchedule = {
    id: `sched-${Date.now()}`,
    patientId: params.patientId || `patient-${Date.now()}`,
    patientName: params.patientName,
    patientPhone: validatePhoneNumber(params.patientPhone).formatted || params.patientPhone,
    languageCode: params.languageCode || "hi",
    consentGiven: params.consentGiven,
    medicationName: params.medicationName,
    dosage: params.dosage,
    timings: params.timings,
    durationDays: params.durationDays,
    startDate: startDateObj.toISOString(),
    doseSlots,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  store.schedules.push(schedule);
  saveStore(store);

  return schedule;
}

/**
 * Server-Side Scheduler: Checks for due medication reminders and dispatches them
 */
export async function processDueMedicationReminders(): Promise<{
  processed: number;
  sent: number;
  duplicatesPrevented: number;
  consentMissing: number;
  failures: number;
  details: Array<{
    slotId: string;
    medication: string;
    phone: string;
    result: SendReminderResult;
  }>;
}> {
  const store = loadStore();
  const now = new Date();
  const results: Array<{
    slotId: string;
    medication: string;
    phone: string;
    result: SendReminderResult;
  }> = [];

  let sent = 0;
  let duplicatesPrevented = 0;
  let consentMissing = 0;
  let failures = 0;

  for (const schedule of store.schedules) {
    if (!schedule.consentGiven) {
      consentMissing++;
      continue;
    }

    for (const slot of schedule.doseSlots) {
      if (slot.status !== "pending") continue;
      if (slot.reminderSentAt !== null) continue;

      const scheduledTime = new Date(slot.scheduledAt);
      const diffMinutes = (scheduledTime.getTime() - now.getTime()) / (1000 * 60);

      // Trigger reminder if dose is due within next 15 minutes OR was due within the last 60 minutes
      if (diffMinutes <= 15 && diffMinutes >= -60) {
        const dispatchResult = await sendMedicationReminder({
          phone: schedule.patientPhone,
          medicationName: schedule.medicationName,
          dosage: schedule.dosage,
          languageCode: schedule.languageCode,
          patientConsent: schedule.consentGiven,
          doseId: slot.id,
          scheduledTime: slot.scheduledAt,
        });

        results.push({
          slotId: slot.id,
          medication: schedule.medicationName,
          phone: schedule.patientPhone,
          result: dispatchResult,
        });

        if (dispatchResult.success) {
          sent++;
          slot.reminderSentAt = new Date().toISOString();
          slot.messageSid = dispatchResult.messageSid || null;
        } else if (dispatchResult.code === "DUPLICATE_NOTIFICATION_PREVENTED") {
          duplicatesPrevented++;
          slot.reminderSentAt = new Date().toISOString();
        } else {
          failures++;
        }
      }
    }
  }

  saveStore(store);

  return {
    processed: results.length,
    sent,
    duplicatesPrevented,
    consentMissing,
    failures,
    details: results,
  };
}

/**
 * Updates notification delivery status from incoming Twilio StatusCallback or Webhook
 */
export function updateNotificationStatus(
  messageSid: string,
  status: NotificationDeliveryStatus
): boolean {
  if (!messageSid) return false;
  const store = loadStore();
  let updated = false;

  for (const log of store.logs) {
    if (log.messageSid === messageSid) {
      log.status = status;
      if (status === "delivered") {
        log.deliveredAt = new Date().toISOString();
      }
      updated = true;
      break;
    }
  }

  if (updated) {
    saveStore(store);
  }

  return updated;
}

/**
 * Retrieves full notification log history
 */
export function getNotificationLogs(): WhatsAppNotificationLog[] {
  const store = loadStore();
  return store.logs.slice().reverse();
}

/**
 * Retrieves all registered schedules
 */
export function getRegisteredSchedules(): PatientMedicationSchedule[] {
  const store = loadStore();
  return store.schedules;
}
