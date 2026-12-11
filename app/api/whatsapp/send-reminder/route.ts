import { NextRequest, NextResponse } from "next/server";
import { sendMedicationReminder } from "@/lib/whatsapp-reminders";
import { createAdminClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

interface SendReminderPayload {
  doseId?: string;
  phone?: string;
  medicationName?: string;
  dosage?: string;
  languageCode?: string;
  consent?: boolean;
  patientConsent?: boolean;
  forceSend?: boolean;
}

export async function POST(req: NextRequest) {
  try {
    const payload = (await req.json()) as SendReminderPayload;

    let targetPhone = payload.phone;
    let targetMed = payload.medicationName;
    let targetDosage = payload.dosage;
    let targetLang = payload.languageCode || "hi";
    let consent = payload.consent ?? payload.patientConsent ?? true;

    // If doseId is provided, attempt lookup from Supabase if configured
    if (payload.doseId && (!targetPhone || !targetMed || !targetDosage)) {
      try {
        const supabase = createAdminClient();
        const { data: dose, error } = await supabase
          .from("doses")
          .select(`
            id,
            medication:medications (
              name,
              dosage,
              prescription:prescriptions (
                patient:patients (
                  phone_whatsapp,
                  language_code
                )
              )
            )
          `)
          .eq("id", payload.doseId)
          .single();

        if (!error && dose && dose.medication) {
          interface DoseLookupRelation {
            name: string;
            dosage: string;
            prescription: {
              patient: {
                phone_whatsapp: string;
                language_code: string;
              };
            };
          }
          const med = dose.medication as unknown as DoseLookupRelation;
          targetPhone = targetPhone || med.prescription?.patient?.phone_whatsapp;
          targetMed = targetMed || med.name;
          targetDosage = targetDosage || med.dosage;
          targetLang = targetLang || med.prescription?.patient?.language_code || "hi";
        }
      } catch {
        // Fallback: Proceed with provided payload if Supabase is unconfigured
      }
    }

    // Required fields check
    if (!targetPhone || !targetMed || !targetDosage) {
      return NextResponse.json(
        {
          success: false,
          code: "MISSING_REQUIRED_PARAMETERS",
          error: "phone, medicationName, and dosage are required.",
        },
        { status: 400 }
      );
    }

    // Call the robust WhatsApp notification engine
    const result = await sendMedicationReminder({
      phone: targetPhone,
      medicationName: targetMed,
      dosage: targetDosage,
      languageCode: targetLang,
      patientConsent: consent,
      doseId: payload.doseId,
      forceSend: payload.forceSend,
    });

    if (!result.success) {
      const httpStatus =
        result.code === "CONSENT_REQUIRED"
          ? 403
          : result.code === "DUPLICATE_NOTIFICATION_PREVENTED"
          ? 409
          : result.code === "INVALID_PHONE_NUMBER" || result.code === "MISSING_REQUIRED_PARAMETERS"
          ? 400
          : result.code === "CREDENTIALS_MISSING"
          ? 401
          : result.twilioCode === 572002 || result.twilioCode === 63015
          ? 422
          : 502;

      return NextResponse.json(
        {
          success: false,
          code: result.code,
          status: result.status,
          error: result.error,
          twilioCode: result.twilioCode,
          moreInfo: result.moreInfo,
          sandboxNotice: result.sandboxNotice,
          sentTo: result.sentTo,
          messageSid: result.messageSid,
        },
        { status: httpStatus }
      );
    }

    return NextResponse.json({
      success: true,
      code: "REMINDER_DISPATCHED",
      messageSid: result.messageSid,
      status: result.status,
      sentTo: result.sentTo,
      messageBody: result.messageBody,
    });
  } catch (error: unknown) {
    console.error("Send reminder error:", error);
    const message = error instanceof Error ? error.message : "Internal Server Error";
    return NextResponse.json(
      { success: false, code: "INTERNAL_ERROR", error: message },
      { status: 500 }
    );
  }
}
