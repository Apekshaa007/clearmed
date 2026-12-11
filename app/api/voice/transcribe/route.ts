import { NextRequest, NextResponse } from "next/server";
import {
  detectLanguage,
  transcribeAudio,
  translateToEnglish,
  SUPPORTED_DIALECTS,
} from "@/lib/bhashini";
import { createAdminClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

interface VoiceTranscribeRequest {
  audioBase64: string;
  hintLanguage?: string;
  patientId?: string;
}

export async function POST(req: NextRequest) {
  const controller = new AbortController();

  try {
    const body = (await req.json()) as VoiceTranscribeRequest;

    if (!body.audioBase64) {
      return NextResponse.json(
        {
          success: false,
          code: "MISSING_AUDIO",
          error: "Missing audioBase64 payload in request body.",
        },
        { status: 400 }
      );
    }

    // Size limit check (~14MB base64 string threshold for ~10MB audio)
    if (body.audioBase64.length > 14 * 1024 * 1024) {
      return NextResponse.json(
        {
          success: false,
          code: "FILE_TOO_LARGE",
          error: "Audio payload exceeds the 10MB size limit.",
        },
        { status: 400 }
      );
    }

    // Execute transcription pipeline with 15-second timeout race
    const executionPromise = (async () => {
      let langCode = body.hintLanguage;
      let dialect = langCode ? SUPPORTED_DIALECTS[langCode] || langCode : "";

      // Step 1: Detect or map language
      if (!langCode) {
        const detected = await detectLanguage(body.audioBase64);
        langCode = detected.languageCode;
        dialect = detected.dialectName;
      }

      // Step 2: Vernacular ASR transcription via Bhashini ULCA
      const asrResult = await transcribeAudio(body.audioBase64, langCode);

      // Step 3: Clinical NMT to English
      const englishTranslation = await translateToEnglish(
        asrResult.transcript,
        langCode
      );

      // Step 4: Persist in Supabase voice_interactions table
      try {
        const supabase = createAdminClient();
        let targetPatientId = body.patientId;

        if (!targetPatientId) {
          const { data: defaultPatient } = await supabase
            .from("patients")
            .select("id")
            .limit(1)
            .single();

          if (defaultPatient) {
            targetPatientId = defaultPatient.id;
          }
        }

        if (targetPatientId) {
          await supabase.from("voice_interactions").insert({
            patient_id: targetPatientId,
            detected_language: langCode,
            transcript_original: asrResult.transcript,
            transcript_english: englishTranslation,
          });
        }
      } catch (dbError) {
        console.warn("Could not persist voice interaction to database:", dbError);
      }

      return {
        transcript: asrResult.transcript,
        languageCode: langCode,
        dialectName: dialect || SUPPORTED_DIALECTS[langCode] || langCode,
        englishTranslation,
      };
    })();

    const timeoutPromise = new Promise<never>((_, reject) => {
      setTimeout(() => {
        controller.abort();
        reject(new Error("VOICE_TIMEOUT: Voice processing pipeline timed out after 15 seconds."));
      }, 15000);
    });

    const result = await Promise.race([executionPromise, timeoutPromise]);

    return NextResponse.json({
      success: true,
      ...result,
    });
  } catch (error: unknown) {
    console.error("Voice transcription route error:", error);
    const message = error instanceof Error ? error.message : "Voice transcription failed";

    let code = "VOICE_PROCESSING_FAILED";
    let status = 500;

    if (message.includes("BHASHINI_NOT_CONFIGURED")) {
      code = "BHASHINI_NOT_CONFIGURED";
      status = 401;
    } else if (message.includes("BHASHINI_AUTH_FAILED")) {
      code = "BHASHINI_AUTH_FAILED";
      status = 403;
    } else if (message.includes("VOICE_TIMEOUT") || message.includes("timed out")) {
      code = "TIMEOUT";
      status = 504;
    } else if (message.includes("BHASHINI_EMPTY_TRANSCRIPT")) {
      code = "EMPTY_TRANSCRIPT";
      status = 422;
    }

    return NextResponse.json({ success: false, code, error: message }, { status });
  }
}
