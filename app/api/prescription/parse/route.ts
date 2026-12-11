import { NextRequest, NextResponse } from "next/server";
import { extractTextFromDocument, parseClinicalEntitiesWithGemini } from "@/lib/ocr";
import { createAdminClient } from "@/lib/supabase/server";
import { generateDoseSlots } from "@/lib/scheduler";

export const dynamic = "force-dynamic";

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const mode = (formData.get("mode") as string) || "full"; // "ocr" | "extract" | "full"
    const file = formData.get("file") as File | null;
    const reviewedText = formData.get("reviewedText") as string | null;
    const patientPhone = (formData.get("patientPhone") as string) || "+919876543210";
    const patientName = (formData.get("patientName") as string) || "ClearMed Patient";
    const languageCode = (formData.get("languageCode") as string) || "hi";

    let fileBuffer: Buffer | null = null;
    let mimeType = "image/jpeg";

    if (file) {
      if (file.size > MAX_FILE_SIZE) {
        return NextResponse.json(
          {
            success: false,
            code: "FILE_TOO_LARGE",
            error: "File exceeds 10MB limit. Please upload a smaller file.",
          },
          { status: 400 }
        );
      }
      const arrayBuffer = await file.arrayBuffer();
      fileBuffer = Buffer.from(arrayBuffer);
      mimeType = file.type || "image/jpeg";
    }

    // MODE 1: OCR ONLY (Step 1 for User Review)
    if (mode === "ocr") {
      if (!fileBuffer) {
        return NextResponse.json(
          {
            success: false,
            code: "MISSING_FILE",
            error: "No prescription file provided for OCR scanning.",
          },
          { status: 400 }
        );
      }

      const ocrResult = await extractTextFromDocument(fileBuffer, mimeType);

      return NextResponse.json({
        success: true,
        mode: "ocr",
        rawText: ocrResult.text,
        pageCount: ocrResult.pageCount,
        confidence: ocrResult.confidence,
        engine: ocrResult.engine,
      });
    }

    // MODE 2: CLINICAL EXTRACTION & SCHEDULE GENERATION (Step 2 after user review or full flow)
    let textToParse = reviewedText?.trim();

    if (!textToParse) {
      if (!fileBuffer) {
        return NextResponse.json(
          {
            success: false,
            code: "MISSING_INPUT",
            error: "Please provide either reviewed prescription text or an upload file.",
          },
          { status: 400 }
        );
      }
      const ocrResult = await extractTextFromDocument(fileBuffer, mimeType);
      textToParse = ocrResult.text;
    }

    // Extract medications with Google Gemini
    const medications = await parseClinicalEntitiesWithGemini(textToParse);

    // Persist to Supabase if configured
    let prescriptionId: string = "demo-rx-" + Date.now();
    let totalDosesCreated = 0;

    try {
      const supabase = createAdminClient();

      // 1. Find or create patient
      let patientId: string;
      const { data: existingPatient } = await supabase
        .from("patients")
        .select("id")
        .eq("phone_whatsapp", patientPhone)
        .single();

      if (existingPatient) {
        patientId = existingPatient.id;
      } else {
        const { data: newPatient, error: patientErr } = await supabase
          .from("patients")
          .insert({
            phone_whatsapp: patientPhone,
            name: patientName,
            language_code: languageCode,
          })
          .select("id")
          .single();

        if (patientErr || !newPatient) {
          throw new Error(`Failed to create patient: ${patientErr?.message}`);
        }
        patientId = newPatient.id;
      }

      // 2. Upload file to Supabase storage if file is present
      let storageUrl: string | null = null;
      if (file && fileBuffer) {
        try {
          const filename = `rx_${patientId}_${Date.now()}.${file.name.split(".").pop() || "jpg"}`;
          const { data: uploadData, error: uploadErr } = await supabase.storage
            .from("prescriptions")
            .upload(filename, fileBuffer, {
              contentType: file.type,
              upsert: true,
            });

          if (!uploadErr && uploadData) {
            const { data: pubData } = supabase.storage
              .from("prescriptions")
              .getPublicUrl(filename);
            storageUrl = pubData.publicUrl;
          }
        } catch {
          // Non-fatal
        }
      }

      // 3. Insert prescription record
      const { data: rxData, error: rxErr } = await supabase
        .from("prescriptions")
        .insert({
          patient_id: patientId,
          raw_text: textToParse,
          parsed_json: { medications, rawOcrText: textToParse },
          image_url: storageUrl,
        })
        .select("id")
        .single();

      if (!rxErr && rxData) {
        prescriptionId = rxData.id;

        // 4. Create medication & dose schedule rows
        const today = new Date();
        for (const med of medications) {
          const { data: medData, error: medErr } = await supabase
            .from("medications")
            .insert({
              prescription_id: prescriptionId,
              name: med.name,
              generic_name: med.genericName,
              dosage: med.dosage,
              frequency_per_day: med.frequencyPerDay,
              duration_days: med.durationDays,
              start_date: today.toISOString().split("T")[0],
              timings: med.timings,
            })
            .select("id")
            .single();

          if (medErr || !medData) continue;

          const doseSlots = generateDoseSlots(today, med.durationDays, med.timings);
          if (doseSlots.length > 0) {
            const doseInserts = doseSlots.map((slot) => ({
              medication_id: medData.id,
              scheduled_at: slot.scheduledAt.toISOString(),
              status: "pending",
            }));

            const { error: dosesErr } = await supabase
              .from("doses")
              .insert(doseInserts);
            if (!dosesErr) {
              totalDosesCreated += doseInserts.length;
            }
          }
        }
      }
    } catch (dbErr) {
      console.warn("Database persistence skipped or failed:", dbErr);
    }

    return NextResponse.json({
      success: true,
      mode: "extract",
      prescriptionId,
      medications,
      dosesCreated: totalDosesCreated,
      rawOcrText: textToParse,
    });
  } catch (error: unknown) {
    console.error("Prescription API Error:", error);
    const message =
      error instanceof Error ? error.message : "Prescription parsing failed";

    let code = "UNKNOWN_ERROR";
    let status = 500;

    if (message.includes("UNREADABLE_PRESCRIPTION")) {
      code = "UNREADABLE_PRESCRIPTION";
      status = 422;
    } else if (message.includes("GEMINI_NOT_CONFIGURED")) {
      code = "GEMINI_NOT_CONFIGURED";
      status = 401;
    } else if (message.includes("GEMINI_QUOTA_EXCEEDED") || message.includes("429")) {
      code = "GEMINI_QUOTA_EXCEEDED";
      status = 429;
    } else if (message.includes("OPENAI_NOT_CONFIGURED")) {
      code = "GEMINI_NOT_CONFIGURED";
      status = 401;
    } else if (message.includes("timed out")) {
      code = "TIMEOUT";
      status = 504;
    }

    return NextResponse.json(
      {
        success: false,
        code,
        error: message,
      },
      { status }
    );
  }
}
