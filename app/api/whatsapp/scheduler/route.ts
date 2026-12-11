import { NextRequest, NextResponse } from "next/server";
import {
  processDueMedicationReminders,
  registerMedicationSchedule,
  getNotificationLogs,
  getRegisteredSchedules,
} from "@/lib/whatsapp-reminders";

export const dynamic = "force-dynamic";

export async function GET() {
  const schedules = getRegisteredSchedules();
  const logs = getNotificationLogs();
  return NextResponse.json({
    success: true,
    activeSchedulesCount: schedules.length,
    logsCount: logs.length,
    schedules,
    recentLogs: logs.slice(0, 20),
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const action = body.action || "process"; // "process" | "register"

    if (action === "register") {
      const {
        patientName,
        patientPhone,
        medicationName,
        dosage,
        timings,
        durationDays,
        languageCode,
        consentGiven = true,
      } = body;

      if (!patientName || !patientPhone || !medicationName || !dosage) {
        return NextResponse.json(
          {
            success: false,
            code: "MISSING_REQUIRED_FIELDS",
            error: "patientName, patientPhone, medicationName, and dosage are required.",
          },
          { status: 400 }
        );
      }

      const schedule = registerMedicationSchedule({
        patientName,
        patientPhone,
        medicationName,
        dosage,
        timings: timings || [{ hour: 9, minute: 0, label: "Morning" }],
        durationDays: durationDays || 7,
        languageCode: languageCode || "hi",
        consentGiven: consentGiven ?? true,
      });

      return NextResponse.json({
        success: true,
        code: "SCHEDULE_REGISTERED",
        schedule,
      });
    }

    // Default action: Process all due reminders
    const result = await processDueMedicationReminders();
    return NextResponse.json({
      success: true,
      code: "REMINDERS_PROCESSED",
      ...result,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Scheduler processing error";
    return NextResponse.json(
      { success: false, code: "SCHEDULER_ERROR", error: message },
      { status: 500 }
    );
  }
}
