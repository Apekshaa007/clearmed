/**
 * ClearMed Core Domain and Data Transfer Types
 * Strict typing across database entities, API payloads, and external integrations.
 */

export type DoseStatus = "pending" | "taken" | "missed" | "escalated";

export interface MedicationTiming {
  hour: number;
  minute: number;
  label: "Morning" | "Afternoon" | "Evening" | "Night" | string;
}

export interface Patient {
  id: string;
  phone_whatsapp: string;
  name: string;
  language_code: string;
  dialect_code: string | null;
  caregiver_phone: string | null;
  created_at: string;
}

export interface Prescription {
  id: string;
  patient_id: string;
  raw_text: string | null;
  parsed_json: ParsedPrescription | null;
  image_url: string | null;
  created_at: string;
}

export interface Medication {
  id: string;
  prescription_id: string;
  name: string;
  generic_name: string | null;
  dosage: string;
  frequency_per_day: number;
  duration_days: number;
  start_date: string;
  timings: MedicationTiming[];
}

export interface Dose {
  id: string;
  medication_id: string;
  scheduled_at: string;
  taken_at: string | null;
  photo_url: string | null;
  status: DoseStatus;
  reminder_sent_at: string | null;
  medication?: Medication;
}

export interface Escalation {
  id: string;
  dose_id: string;
  caregiver_notified_at: string;
  message_sent: string;
  dose?: Dose;
}

export interface VoiceInteraction {
  id: string;
  patient_id: string;
  audio_url: string | null;
  detected_language: string;
  transcript_original: string;
  transcript_english: string | null;
  created_at: string;
}

export interface ParsedPrescriptionMedication {
  name: string;
  genericName: string;
  dosage: string;
  frequencyPerDay: number;
  durationDays: number;
  instructions: string;
  timings: MedicationTiming[];
}

export interface ParsedPrescription {
  medications: ParsedPrescriptionMedication[];
  patientNotes?: string;
  rawOcrText?: string;
}

export interface TranscriptionResult {
  transcript: string;
  confidence: number;
  languageCode: string;
  dialectName?: string;
  englishTranslation?: string;
}

export interface TwilioWebhookBody {
  MessageSid: string;
  AccountSid: string;
  From: string;
  To: string;
  Body: string;
  NumMedia?: string;
  MediaUrl0?: string;
  MediaContentType0?: string;
  SmsStatus?: string;
  [key: string]: string | undefined;
}

export interface BhashiniASRResponse {
  pipelineInferenceAPIResponse: Array<{
    output: Array<{
      source: string;
      target?: string;
    }>;
  }>;
  pipelineResponseConfig?: Record<string, unknown>;
}

export interface BhashiniTranslationResponse {
  pipelineInferenceAPIResponse: Array<{
    output: Array<{
      source: string;
      target: string;
    }>;
  }>;
}

export interface BhashiniLangPrediction {
  langCode: string;
  score: number;
}

export interface BhashiniLanguageDetectionResponse {
  output: Array<{
    langPrediction: BhashiniLangPrediction[];
  }>;
}

export interface ReminderJob {
  doseId: string;
  patientId: string;
  patientName: string;
  patientPhone: string;
  languageCode: string;
  medicationName: string;
  dosage: string;
  scheduledAt: string;
}

export type NotificationDeliveryStatus =
  | "accepted"
  | "queued"
  | "sending"
  | "sent"
  | "delivered"
  | "undelivered"
  | "failed";

export interface WhatsAppNotificationLog {
  id: string;
  doseId?: string;
  patientPhone: string;
  medicationName: string;
  dosage: string;
  languageCode: string;
  messageSid?: string;
  status: NotificationDeliveryStatus;
  sentAt: string;
  deliveredAt?: string;
  errorMessage?: string;
  errorCode?: number | string;
  isDuplicate?: boolean;
}

export interface ScheduledDoseSlot {
  id: string;
  scheduledAt: string;
  label: string;
  status: "pending" | "taken" | "missed";
  reminderSentAt: string | null;
  messageSid: string | null;
}

export interface PatientMedicationSchedule {
  id: string;
  patientId: string;
  patientName: string;
  patientPhone: string;
  languageCode: string;
  consentGiven: boolean;
  medicationName: string;
  dosage: string;
  timings: MedicationTiming[];
  durationDays: number;
  startDate: string;
  doseSlots: ScheduledDoseSlot[];
  createdAt: string;
  updatedAt: string;
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: unknown;
  };
}

