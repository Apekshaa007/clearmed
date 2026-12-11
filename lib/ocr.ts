/**
 * ClearMed Free & Open-Source Prescription OCR & Clinical Entity Extraction
 * Powered by Tesseract.js for images & multi-page PDF rendering via Canvas + PDF.js.
 * Clinical entity extraction powered by Google Gemini API (@google/genai).
 * Zero paid OCR API dependency.
 */

import path from "path";
import { GoogleGenAI, Type } from "@google/genai";
import { createWorker } from "tesseract.js";
import {
  ParsedPrescription,
  ParsedPrescriptionMedication,
  MedicationTiming,
} from "./types";

// Polyfill canvas primitives for PDF.js Node environment
function setupPdfJsPolyfills() {
  try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const canvas = require("@napi-rs/canvas");
    if (!globalThis.DOMMatrix) {
      globalThis.DOMMatrix = canvas.DOMMatrix;
    }
    if (!globalThis.Path2D) {
      globalThis.Path2D = canvas.Path2D;
    }
  } catch (e) {
    console.warn("Could not load @napi-rs/canvas polyfills:", e);
  }
}

/**
 * Renders each page of a PDF document into an image buffer (PNG) for OCR processing
 */
async function renderPdfPagesToImages(pdfBuffer: Buffer): Promise<Buffer[]> {
  setupPdfJsPolyfills();

  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const pdfjs = require("pdfjs-dist/legacy/build/pdf.js");
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const { createCanvas } = require("@napi-rs/canvas");

  const fontDir = path.resolve("./node_modules/pdfjs-dist/standard_fonts/") + "/";

  const loadingTask = pdfjs.getDocument({
    data: new Uint8Array(pdfBuffer),
    standardFontDataUrl: fontDir,
    disableFontFace: true,
  });

  const doc = await loadingTask.promise;
  const numPages = Math.min(doc.numPages, 10); // Process up to 10 pages
  const pageImageBuffers: Buffer[] = [];

  for (let pageNum = 1; pageNum <= numPages; pageNum++) {
    const page = await doc.getPage(pageNum);
    // Render at 2.0x scale for sharp OCR contrast
    const viewport = page.getViewport({ scale: 2.0 });
    const width = Math.max(1, Math.floor(viewport.width));
    const height = Math.max(1, Math.floor(viewport.height));

    const canvas = createCanvas(width, height);
    const ctx = canvas.getContext("2d");

    // White background to avoid transparent PDF issues
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, width, height);

    await page.render({
      canvasContext: ctx,
      viewport: viewport,
    }).promise;

    const imgBuf = canvas.toBuffer("image/png");
    pageImageBuffers.push(imgBuf);
  }

  return pageImageBuffers;
}

export interface DocumentOcrResult {
  text: string;
  pageCount: number;
  confidence: number;
  engine: "Tesseract.js (Local)";
}

/**
 * Extracts raw textual content from uploaded prescription images or PDFs using Tesseract.js
 */
export async function extractTextFromDocument(
  fileBuffer: Buffer,
  mimeType: string
): Promise<DocumentOcrResult> {
  if (!fileBuffer || fileBuffer.length === 0) {
    throw new Error("EMPTY_FILE_BUFFER: The uploaded file contains no data.");
  }

  const isPdf =
    mimeType === "application/pdf" ||
    fileBuffer.slice(0, 5).toString("utf-8").startsWith("%PDF-");

  const worker = await createWorker("eng");
  const textSegments: string[] = [];
  let totalConfidence = 0;
  let pageCount = 1;

  try {
    if (isPdf) {
      const pageImages = await renderPdfPagesToImages(fileBuffer);
      pageCount = pageImages.length;

      if (pageImages.length === 0) {
        throw new Error("PDF_RENDER_FAILED: Could not render pages from PDF document.");
      }

      for (let i = 0; i < pageImages.length; i++) {
        const ret = await worker.recognize(pageImages[i]);
        const pageText = ret.data.text.trim();
        if (pageText) {
          textSegments.push(`[Page ${i + 1}]\n${pageText}`);
        }
        totalConfidence += ret.data.confidence;
      }
    } else {
      // Direct image OCR (JPG, PNG, WebP)
      const ret = await worker.recognize(fileBuffer);
      const text = ret.data.text.trim();
      if (text) {
        textSegments.push(text);
      }
      totalConfidence = ret.data.confidence;
    }
  } finally {
    await worker.terminate();
  }

  const fullText = textSegments.join("\n\n").trim();
  const avgConfidence = pageCount > 0 ? totalConfidence / pageCount : 0;

  // Check legibility threshold: at least 20 characters of alphanumeric text
  const cleanedAlpha = fullText.replace(/[^a-zA-Z0-9]/g, "");
  if (cleanedAlpha.length < 20) {
    throw new Error("UNREADABLE_PRESCRIPTION");
  }

  return {
    text: fullText,
    pageCount,
    confidence: Math.round(avgConfidence),
    engine: "Tesseract.js (Local)",
  };
}

/**
 * Parses raw or reviewed prescription text into structured clinical medication entities using Google Gemini
 */
export async function parseClinicalEntitiesWithGemini(
  text: string
): Promise<ParsedPrescriptionMedication[]> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      "GEMINI_NOT_CONFIGURED: GEMINI_API_KEY is not configured in .env.local. " +
      "Please obtain a free API key at https://aistudio.google.com/app/apikey and configure GEMINI_API_KEY."
    );
  }

  const ai = new GoogleGenAI({ apiKey });
  const configuredModel = process.env.GEMINI_MODEL;
  const candidateModels = Array.from(
    new Set([configuredModel, "gemini-3.1-flash-lite", "gemini-3.5-flash-lite", "gemini-3.8-flash"].filter(Boolean) as string[])
  );

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 20000);

  try {
    const prompt =
      "You are an expert clinical pharmacist. Extract all medications from this prescription text.\n" +
      "Extract every medication with its exact name, generic name, dosage, daily frequency, duration in days, " +
      "instructions, and scheduled intake timings.\n\n" +
      `Prescription text:\n${text}`;

    let content: string | undefined;
    let lastError: unknown;

    for (const model of candidateModels) {
      try {
        const response = await ai.models.generateContent({
          model,
          contents: prompt,
          config: {
            abortSignal: controller.signal,
            temperature: 0.1,
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              description: "Structured extraction of clinical prescription medications",
              properties: {
                medications: {
                  type: Type.ARRAY,
                  description: "List of prescribed medications extracted from the prescription text.",
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      name: {
                        type: Type.STRING,
                        description: "Prescribed medicine name (e.g. Paracetamol, Metformin)",
                      },
                      genericName: {
                        type: Type.STRING,
                        description: "Generic chemical or pharmacological name",
                      },
                      dosage: {
                        type: Type.STRING,
                        description: "Dosage strength and form (e.g. 500mg, 1 tablet, 10ml)",
                      },
                      frequencyPerDay: {
                        type: Type.INTEGER,
                        description: "Number of doses per day (e.g. 1, 2, 3)",
                      },
                      durationDays: {
                        type: Type.INTEGER,
                        description: "Course duration in days (e.g. 5, 7, 30)",
                      },
                      instructions: {
                        type: Type.STRING,
                        description: "Patient administration instructions (e.g. Take after food with water)",
                      },
                      timings: {
                        type: Type.ARRAY,
                        description: "Suggested daily timing slots",
                        items: {
                          type: Type.OBJECT,
                          properties: {
                            hour: {
                              type: Type.INTEGER,
                              description: "Hour of day in 24h format (0-23)",
                            },
                            minute: {
                              type: Type.INTEGER,
                              description: "Minute of hour (0-59)",
                            },
                            label: {
                              type: Type.STRING,
                              description: "Label: Morning, Afternoon, Evening, or Night",
                            },
                          },
                          required: ["hour", "minute", "label"],
                        },
                      },
                    },
                    required: [
                      "name",
                      "genericName",
                      "dosage",
                      "frequencyPerDay",
                      "durationDays",
                      "instructions",
                      "timings",
                    ],
                  },
                },
              },
              required: ["medications"],
            },
          },
        });

        content = response.text;
        if (content) {
          break; // successfully generated
        }
      } catch (err: unknown) {
        lastError = err;
        const msg = err instanceof Error ? err.message : String(err);
        const status = (err as { status?: number })?.status;

        // Quota errors should fail immediately without retrying other models
        if (status === 429 || msg.includes("429") || msg.includes("RESOURCE_EXHAUSTED") || msg.toLowerCase().includes("quota")) {
          throw err;
        }

        // 503 (high demand) or 404 (not found) -> try next candidate model
        if (status === 503 || status === 404 || msg.includes("503") || msg.includes("404") || msg.includes("UNAVAILABLE")) {
          console.warn(`Gemini model ${model} temporarily unavailable (${msg.slice(0, 80)}...). Trying fallback model...`);
          continue;
        }

        throw err;
      }
    }

    if (!content) {
      if (lastError) throw lastError;
      throw new Error("Google Gemini returned an empty clinical parsing response.");
    }

    interface RawParsedOutput {
      medications?: Array<{
        name?: string;
        genericName?: string;
        dosage?: string;
        frequencyPerDay?: number;
        durationDays?: number;
        instructions?: string;
        timings?: Array<{
          hour?: number;
          minute?: number;
          label?: string;
        }>;
      }>;
    }

    const parsed = JSON.parse(content) as RawParsedOutput;
    const rawMedications = parsed.medications || [];

    const validatedMedications: ParsedPrescriptionMedication[] = rawMedications.map(
      (item) => {
        const timings: MedicationTiming[] = (item.timings || []).map((t) => ({
          hour: typeof t.hour === "number" ? t.hour : 8,
          minute: typeof t.minute === "number" ? t.minute : 0,
          label: t.label || "Morning",
        }));

        if (timings.length === 0) {
          timings.push({ hour: 9, minute: 0, label: "Morning" });
        }

        return {
          name: item.name || "Unknown Medication",
          genericName: item.genericName || item.name || "N/A",
          dosage: item.dosage || "As directed",
          frequencyPerDay:
            typeof item.frequencyPerDay === "number"
              ? item.frequencyPerDay
              : timings.length,
          durationDays:
            typeof item.durationDays === "number" ? item.durationDays : 7,
          instructions:
            item.instructions || "Take as prescribed with lukewarm water.",
          timings,
        };
      }
    );

    return validatedMedications;
  } catch (error: unknown) {
    if (error instanceof Error && error.name === "AbortError") {
      throw new Error("Google Gemini clinical parsing timed out after 15 seconds.");
    }

    const errMsg = error instanceof Error ? error.message : String(error);
    const errStatus = (error as { status?: number })?.status;

    if (
      errStatus === 429 ||
      errMsg.includes("429") ||
      errMsg.includes("RESOURCE_EXHAUSTED") ||
      errMsg.toLowerCase().includes("quota")
    ) {
      throw new Error(
        "GEMINI_QUOTA_EXCEEDED: Google Gemini API quota exceeded (HTTP 429). " +
        "Please check your quota limits at https://aistudio.google.com/ or try again shortly."
      );
    }

    throw error;
  } finally {
    clearTimeout(timeoutId);
  }
}

/**
 * Backward compatibility alias for existing callers
 */
export const parseClinicalEntitiesWithGPT4o = parseClinicalEntitiesWithGemini;

/**
 * End-to-end prescription processing:
 * If preReviewedText is provided (reviewed by user in UI), passes it directly to Gemini.
 * Otherwise, extracts text via Tesseract.js and passes to Gemini.
 */
export async function parsePrescription(
  fileBuffer: Buffer,
  mimeType: string,
  preReviewedText?: string
): Promise<ParsedPrescription> {
  let textToParse = preReviewedText?.trim();

  if (!textToParse) {
    const ocrResult = await extractTextFromDocument(fileBuffer, mimeType);
    textToParse = ocrResult.text;
  }

  const medications = await parseClinicalEntitiesWithGemini(textToParse);

  return {
    medications,
    rawOcrText: textToParse,
  };
}
