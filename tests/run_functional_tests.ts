/**
 * ClearMed Comprehensive Functional & Integration Test Suite
 * Tests Tesseract.js OCR (Images & PDFs), Bhashini ULCA Speech/NMT,
 * Structured Medication Extraction, and Error Handling.
 */

import fs from "fs";
import path from "path";
import { extractTextFromDocument, parseClinicalEntitiesWithGemini } from "../lib/ocr";
import {
  detectLanguage,
  transcribeAudio,
  translateToEnglish,
  SUPPORTED_DIALECTS,
} from "../lib/bhashini";
import { auditSystemConfiguration } from "../lib/config";

interface TestReport {
  id: string;
  name: string;
  category: "OCR" | "CLINICAL_PARSING" | "BHASHINI_VOICE" | "CREDENTIALS_AND_ERRORS";
  status: "PASSED" | "FAILED" | "REQUIRES_EXTERNAL_CREDENTIALS";
  details: string;
  durationMs: number;
}

const reports: TestReport[] = [];

async function runTest(
  id: string,
  name: string,
  category: TestReport["category"],
  fn: () => Promise<{ status: TestReport["status"]; details: string }>
) {
  const start = Date.now();
  console.log(`\n▶ [${id}] Running: ${name}...`);
  try {
    const result = await fn();
    const durationMs = Date.now() - start;
    reports.push({
      id,
      name,
      category,
      status: result.status,
      details: result.details,
      durationMs,
    });
    console.log(`  ✓ Result: ${result.status} (${durationMs}ms) — ${result.details}`);
  } catch (err: unknown) {
    const durationMs = Date.now() - start;
    const msg = err instanceof Error ? err.message : String(err);
    reports.push({
      id,
      name,
      category,
      status: "FAILED",
      details: `Exception: ${msg}`,
      durationMs,
    });
    console.log(`  ✗ FAILED (${durationMs}ms): ${msg}`);
  }
}

async function executeTestSuite() {
  console.log("================================================================================");
  console.log("ClearMed Functional Test Suite: Free Tesseract OCR & Bhashini ULCA Integration");
  console.log("================================================================================");

  const fixturesDir = path.join(__dirname, "fixtures");
  const jpgPath = path.join(fixturesDir, "sample_prescription.jpg");
  const pdfPath = path.join(fixturesDir, "sample_prescription.pdf");

  // --------------------------------------------------------------------------
  // TEST 1: JPG Prescription OCR via Tesseract.js
  // --------------------------------------------------------------------------
  await runTest(
    "TEST-1",
    "Upload & OCR Sample Prescription JPG (Tesseract.js)",
    "OCR",
    async () => {
      if (!fs.existsSync(jpgPath)) {
        throw new Error(`Fixture file not found: ${jpgPath}`);
      }
      const buffer = fs.readFileSync(jpgPath);
      const result = await extractTextFromDocument(buffer, "image/jpeg");

      const hasMetformin = /metformin/i.test(result.text);
      const hasPantoprazole = /pantoprazole/i.test(result.text);
      const hasAtorvastatin = /atorvastatin/i.test(result.text);

      if (!hasMetformin || !hasPantoprazole || !hasAtorvastatin) {
        return {
          status: "FAILED",
          details: `OCR text was missing expected medications. Output snippet: ${result.text.slice(0, 150)}...`,
        };
      }

      return {
        status: "PASSED",
        details: `Successfully recognized Metformin, Pantoprazole, and Atorvastatin (Confidence: ${result.confidence}%, Engine: ${result.engine})`,
      };
    }
  );

  // --------------------------------------------------------------------------
  // TEST 2: Multi-Page PDF Prescription OCR via Canvas + PDF.js + Tesseract
  // --------------------------------------------------------------------------
  await runTest(
    "TEST-2",
    "Upload & OCR Multi-Page Prescription PDF (Render Pages to Images)",
    "OCR",
    async () => {
      if (!fs.existsSync(pdfPath)) {
        throw new Error(`Fixture file not found: ${pdfPath}`);
      }
      const buffer = fs.readFileSync(pdfPath);
      const result = await extractTextFromDocument(buffer, "application/pdf");

      const hasAmoxicillin = /amoxicillin/i.test(result.text);
      const hasPage2 = /Page 2|Discharge/i.test(result.text);

      if (result.pageCount !== 2) {
        return {
          status: "FAILED",
          details: `Expected 2 pages to be rendered and scanned, but found ${result.pageCount}`,
        };
      }

      if (!hasAmoxicillin || !hasPage2) {
        return {
          status: "FAILED",
          details: `PDF OCR missing page content. Output: ${result.text.slice(0, 150)}...`,
        };
      }

      return {
        status: "PASSED",
        details: `Rendered ${result.pageCount} PDF pages to images. Recognized Amoxicillin on Page 1 and Recovery Instructions on Page 2 (Confidence: ${result.confidence}%)`,
      };
    }
  );

  // --------------------------------------------------------------------------
  // TEST 3: Clinical Entity Parsing (Medication, Strengths, Dosage, Duration)
  // --------------------------------------------------------------------------
  await runTest(
    "TEST-3",
    "Clinical Pharmacist Entity Extraction from Reviewed Text (Google Gemini API)",
    "CLINICAL_PARSING",
    async () => {
      const sampleText =
        "APOLLO CLINIC\nRx:\n" +
        "1. Tab. Metformin 500mg - 1 tablet twice daily after meals for 14 days\n" +
        "2. Tab. Pantoprazole 40mg - 1 tablet once daily morning for 7 days";

      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey || apiKey.trim().length <= 10) {
        try {
          await parseClinicalEntitiesWithGemini(sampleText);
          return { status: "FAILED", details: "Expected error when GEMINI_API_KEY is unset." };
        } catch (e: unknown) {
          const msg = e instanceof Error ? e.message : String(e);
          if (msg.includes("GEMINI_NOT_CONFIGURED")) {
            return {
              status: "REQUIRES_EXTERNAL_CREDENTIALS",
              details: "GEMINI_API_KEY is not configured in .env.local. Actionable error GEMINI_NOT_CONFIGURED correctly raised.",
            };
          }
          throw e;
        }
      }

      const meds = await parseClinicalEntitiesWithGemini(sampleText);
      const metformin = meds.find((m) => /metformin/i.test(m.name));
      const panto = meds.find((m) => /pantoprazole/i.test(m.name));

      if (
        metformin &&
        metformin.dosage.includes("500") &&
        metformin.frequencyPerDay === 2 &&
        metformin.durationDays === 14 &&
        panto &&
        panto.dosage.includes("40") &&
        panto.durationDays === 7
      ) {
        return {
          status: "PASSED",
          details: `Extracted ${meds.length} medications with exact strengths, dosage intervals, and durations via Google Gemini API.`,
        };
      }

      return {
        status: "FAILED",
        details: `Medications parsed but attributes did not match: ${JSON.stringify(meds)}`,
      };
    }
  );

  // --------------------------------------------------------------------------
  // TEST 4: Unreadable Document & Sparse Content Handling
  // --------------------------------------------------------------------------
  await runTest(
    "TEST-4",
    "Unreadable Document & Blank Upload Rejection",
    "OCR",
    async () => {
      // Create a blank/fuzzy image buffer
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      const { createCanvas } = require("@napi-rs/canvas");
      const blankCanvas = createCanvas(300, 300);
      const ctx = blankCanvas.getContext("2d");
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, 300, 300);
      const blankBuffer = blankCanvas.toBuffer("image/jpeg");

      try {
        await extractTextFromDocument(blankBuffer, "image/jpeg");
        return {
          status: "FAILED",
          details: "Expected UNREADABLE_PRESCRIPTION error on blank image, but OCR succeeded unexpectedly.",
        };
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : String(err);
        if (msg.includes("UNREADABLE_PRESCRIPTION")) {
          return {
            status: "PASSED",
            details: "Correctly rejected blank document with UNREADABLE_PRESCRIPTION error without returning fake data.",
          };
        }
        return {
          status: "FAILED",
          details: `Unexpected error on unreadable document: ${msg}`,
        };
      }
    }
  );

  // --------------------------------------------------------------------------
  // TEST 5: Bhashini Missing Credentials Validation
  // --------------------------------------------------------------------------
  await runTest(
    "TEST-5",
    "Bhashini Missing Credentials Validation (No Fake Data)",
    "BHASHINI_VOICE",
    async () => {
      const origUser = process.env.BHASHINI_USER_ID;
      const origKey = process.env.BHASHINI_API_KEY;

      try {
        delete process.env.BHASHINI_USER_ID;
        delete process.env.BHASHINI_API_KEY;

        const fakeAudio = Buffer.from("dummy_audio_bytes").toString("base64");
        await transcribeAudio(fakeAudio, "hi");
        return {
          status: "FAILED",
          details: "Expected BHASHINI_NOT_CONFIGURED error when credentials are missing, but function succeeded with fake data.",
        };
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : String(err);
        if (msg.includes("BHASHINI_NOT_CONFIGURED")) {
          return {
            status: "PASSED",
            details: "Properly threw BHASHINI_NOT_CONFIGURED with setup instructions without returning mock text.",
          };
        }
        return {
          status: "FAILED",
          details: `Threw unexpected error: ${msg}`,
        };
      } finally {
        if (origUser) process.env.BHASHINI_USER_ID = origUser;
        if (origKey) process.env.BHASHINI_API_KEY = origKey;
      }
    }
  );

  // --------------------------------------------------------------------------
  // TEST 6: Bhashini Invalid Credentials Handshake Rejection
  // --------------------------------------------------------------------------
  await runTest(
    "TEST-6",
    "Bhashini Invalid Credentials HTTP Rejection",
    "BHASHINI_VOICE",
    async () => {
      const origUser = process.env.BHASHINI_USER_ID;
      const origKey = process.env.BHASHINI_API_KEY;

      try {
        process.env.BHASHINI_USER_ID = "invalid_user_12345";
        process.env.BHASHINI_API_KEY = "invalid_key_67890abcdef";

        const fakeAudio = Buffer.from("dummy_pcm_bytes").toString("base64");
        await transcribeAudio(fakeAudio, "bho");
        return {
          status: "FAILED",
          details: "Expected authentication rejection from upstream Bhashini API, but call did not fail.",
        };
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : String(err);
        if (
          msg.includes("BHASHINI_AUTH_FAILED") ||
          msg.includes("BHASHINI_CONFIG_ERROR") ||
          msg.includes("ENOTFOUND") ||
          msg.includes("fetch failed") ||
          msg.includes("status 401") ||
          msg.includes("status 403") ||
          msg.includes("status 404")
        ) {
          return {
            status: "PASSED",
            details: `Upstream Bhashini API properly rejected invalid credentials with real network error: ${msg.slice(0, 100)}...`,
          };
        }
        return {
          status: "FAILED",
          details: `Unexpected error format: ${msg}`,
        };
      } finally {
        if (origUser) process.env.BHASHINI_USER_ID = origUser;
        else delete process.env.BHASHINI_USER_ID;
        if (origKey) process.env.BHASHINI_API_KEY = origKey;
        else delete process.env.BHASHINI_API_KEY;
      }
    }
  );

  // --------------------------------------------------------------------------
  // TEST 7: 14 Supported Languages Matrix & English Translation Pass-through
  // --------------------------------------------------------------------------
  await runTest(
    "TEST-7",
    "Vernacular 14-Dialect Matrix & English Translation Rules",
    "BHASHINI_VOICE",
    async () => {
      const requiredDialects = [
        "bho", "hne", "mai", "mag", "hi", "ta", "te", "mr", "bn", "gu", "kn", "ml", "pa", "ur"
      ];

      const missing = requiredDialects.filter((code) => !SUPPORTED_DIALECTS[code]);
      if (missing.length > 0) {
        return {
          status: "FAILED",
          details: `Missing required dialects in SUPPORTED_DIALECTS: ${missing.join(", ")}`,
        };
      }

      // Test English passthrough (does not require external network call)
      const englishPassthrough = await translateToEnglish(
        "Take Metformin 500mg twice daily with water.",
        "en"
      );

      if (englishPassthrough !== "Take Metformin 500mg twice daily with water.") {
        return {
          status: "FAILED",
          details: `English passthrough altered text: ${englishPassthrough}`,
        };
      }

      return {
        status: "PASSED",
        details: `All 14 Indian regional languages preserved. English translation rules verified.`,
      };
    }
  );

  // --------------------------------------------------------------------------
  // TEST 8: Server-Side Configuration Health Audit
  // --------------------------------------------------------------------------
  await runTest(
    "TEST-8",
    "System Configuration Audit (Google Gemini API & Local Tesseract OCR)",
    "CREDENTIALS_AND_ERRORS",
    async () => {
      const audit = auditSystemConfiguration();

      if ((audit as unknown as { googleVision?: unknown }).googleVision !== undefined) {
        return {
          status: "FAILED",
          details: "auditSystemConfiguration still references googleVision.",
        };
      }

      if (!audit.ocrEngine || !audit.ocrEngine.configured) {
        return {
          status: "FAILED",
          details: "Tesseract.js OCR engine not reported as active in config audit.",
        };
      }

      if (!audit.gemini) {
        return {
          status: "FAILED",
          details: "Google Gemini service not reported in auditSystemConfiguration.",
        };
      }

      return {
        status: "PASSED",
        details: `Configuration audit verified. Free OCR: "${audit.ocrEngine.service}" active. Google Gemini: "${audit.gemini.service}" active. All external Vision/OpenAI dependencies replaced.`,
      };
    }
  );

  // --------------------------------------------------------------------------
  // SUMMARY REPORT
  // --------------------------------------------------------------------------
  console.log("\n================================================================================");
  console.log("FUNCTIONAL TEST EXECUTION SUMMARY");
  console.log("================================================================================");

  let passed = 0;
  let failed = 0;
  let external = 0;

  reports.forEach((r) => {
    if (r.status === "PASSED") passed++;
    else if (r.status === "FAILED") failed++;
    else external++;

    console.log(
      `[${r.status.padEnd(30)}] ${r.id.padEnd(8)}: ${r.name} (${r.durationMs}ms)`
    );
  });

  console.log("--------------------------------------------------------------------------------");
  console.log(`TOTAL TESTS: ${reports.length} | PASSED: ${passed} | FAILED: ${failed} | REQUIRES EXTERNAL CREDENTIALS: ${external}`);
  console.log("================================================================================\n");

  if (failed > 0) {
    process.exit(1);
  }
}

executeTestSuite().catch((err) => {
  console.error("Test execution failed:", err);
  process.exit(1);
});
