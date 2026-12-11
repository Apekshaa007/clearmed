"use client";

import React, { useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  UploadCloud,
  FileText,
  CheckCircle2,
  AlertCircle,
  Clock,
  Pill,
  Send,
  Loader2,
  X,
  Phone,
  Edit3,
  RefreshCw,
  Sparkles,
  BookOpen,
  Calendar,
  Sun,
  Sunset,
  Moon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { ParsedPrescriptionMedication } from "@/lib/types";
import { MedicalExplanationCard } from "@/components/patient/MedicalExplanationCard";

type UploadStep = "upload" | "review" | "results";
type ResultsViewMode = "schedule" | "explanation" | "ocr";

export function PrescriptionUploader() {
  const [step, setStep] = useState<UploadStep>("upload");
  const [resultsView, setResultsView] = useState<ResultsViewMode>("schedule");
  const [dragActive, setDragActive] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isOcrProcessing, setIsOcrProcessing] = useState(false);
  const [isExtractingMedications, setIsExtractingMedications] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errorCode, setErrorCode] = useState<string | null>(null);

  // Raw extracted OCR text for patient/doctor review & correction
  const [extractedOcrText, setExtractedOcrText] = useState<string>("");
  const [ocrConfidence, setOcrConfidence] = useState<number | null>(null);
  const [ocrPageCount, setOcrPageCount] = useState<number>(1);

  // Extracted clinical medication entities
  const [parsedMedications, setParsedMedications] = useState<ParsedPrescriptionMedication[]>([]);
  const [dosesCreatedCount, setDosesCreatedCount] = useState<number>(0);

  // WhatsApp Enrollment Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [whatsappPhone, setWhatsappPhone] = useState("+91");
  const [selectedLanguage, setSelectedLanguage] = useState("hi");
  const [isSendingFirstReminder, setIsSendingFirstReminder] = useState(false);
  const [enrollmentSuccess, setEnrollmentSuccess] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileSelected(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      handleFileSelected(e.target.files[0]);
    }
  };

  const handleFileSelected = (file: File) => {
    setError(null);
    setErrorCode(null);
    setParsedMedications([]);
    setExtractedOcrText("");

    if (file.size > 10 * 1024 * 1024) {
      setError("File size exceeds 10MB limit. Please upload a smaller image or PDF.");
      setErrorCode("FILE_TOO_LARGE");
      return;
    }

    if (!file.type.startsWith("image/") && file.type !== "application/pdf") {
      setError("Unsupported format. Please upload JPG, PNG, JPEG, WebP, or PDF.");
      setErrorCode("UNSUPPORTED_FORMAT");
      return;
    }

    setSelectedFile(file);

    if (file.type.startsWith("image/")) {
      setPreviewUrl(URL.createObjectURL(file));
    } else {
      setPreviewUrl(null);
    }

    // Run Tesseract OCR on document
    runOcrOnDocument(file);
  };

  const runOcrOnDocument = async (file: File) => {
    setIsOcrProcessing(true);
    setError(null);
    setErrorCode(null);

    const formData = new FormData();
    formData.append("file", file);
    formData.append("mode", "ocr");

    try {
      const response = await fetch("/api/prescription/parse", {
        method: "POST",
        body: formData,
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        if (
          data.code === "UNREADABLE_PRESCRIPTION" ||
          data.error?.includes("UNREADABLE_PRESCRIPTION")
        ) {
          setErrorCode("UNREADABLE_PRESCRIPTION");
          throw new Error(
            "The prescription could not be legibly recognized. The document may be blurry, have faint handwriting, or lack clear text. Please retake the photo with better lighting or type the text manually."
          );
        }
        setErrorCode(data.code || "OCR_FAILED");
        throw new Error(data.error || "OCR scanning failed.");
      }

      setExtractedOcrText(data.rawText || "");
      setOcrConfidence(data.confidence ?? null);
      setOcrPageCount(data.pageCount || 1);
      setStep("review");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Prescription OCR failed.";
      setError(msg);
    } finally {
      setIsOcrProcessing(false);
    }
  };

  const confirmAndExtractMedications = async () => {
    if (!extractedOcrText.trim()) {
      setError("Prescription text is empty. Please enter or review the prescription text.");
      return;
    }

    setIsExtractingMedications(true);
    setError(null);
    setErrorCode(null);

    const formData = new FormData();
    formData.append("mode", "extract");
    formData.append("reviewedText", extractedOcrText);
    formData.append("patientPhone", whatsappPhone);
    formData.append("languageCode", selectedLanguage);
    if (selectedFile) {
      formData.append("file", selectedFile);
    }

    try {
      const response = await fetch("/api/prescription/parse", {
        method: "POST",
        body: formData,
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        if (
          data.code === "GEMINI_NOT_CONFIGURED" ||
          data.error?.includes("GEMINI_NOT_CONFIGURED") ||
          data.code === "OPENAI_NOT_CONFIGURED"
        ) {
          setErrorCode("GEMINI_NOT_CONFIGURED");
          throw new Error(
            "Google Gemini API key is missing. Set GEMINI_API_KEY in .env.local to enable Gemini clinical entity extraction."
          );
        }
        if (
          data.code === "GEMINI_QUOTA_EXCEEDED" ||
          data.error?.includes("GEMINI_QUOTA_EXCEEDED") ||
          data.code === "QUOTA_EXCEEDED"
        ) {
          setErrorCode("GEMINI_QUOTA_EXCEEDED");
          throw new Error(
            "Google Gemini API quota exceeded (HTTP 429). Please check your quota at https://aistudio.google.com/ or try again shortly."
          );
        }
        setErrorCode(data.code || "EXTRACTION_FAILED");
        throw new Error(data.error || "Medication extraction failed.");
      }

      setParsedMedications(data.medications || []);
      setDosesCreatedCount(data.dosesCreated || 0);
      setStep("results");
      setResultsView("schedule");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to extract medications.";
      setError(msg);
    } finally {
      setIsExtractingMedications(false);
    }
  };

  const enrollWhatsAppReminders = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSendingFirstReminder(true);

    try {
      if (parsedMedications.length > 0) {
        const firstMed = parsedMedications[0];
        const res = await fetch("/api/whatsapp/send-reminder", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            phone: whatsappPhone,
            medicationName: firstMed.name,
            dosage: firstMed.dosage,
            languageCode: selectedLanguage,
          }),
        });

        const data = await res.json();
        if (!res.ok || !data.success) {
          throw new Error(data.error || "Failed to send initial WhatsApp reminder.");
        }
      }

      setEnrollmentSuccess(true);
      setTimeout(() => {
        setIsModalOpen(false);
        setEnrollmentSuccess(false);
      }, 2500);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to enroll in reminders";
      setError(msg);
    } finally {
      setIsSendingFirstReminder(false);
    }
  };

  const handleReset = () => {
    setStep("upload");
    setSelectedFile(null);
    setPreviewUrl(null);
    setExtractedOcrText("");
    setParsedMedications([]);
    setError(null);
    setErrorCode(null);
  };

  return (
    <div className="w-full max-w-4xl mx-auto space-y-6">
      {/* Upload Header & Steps Navigation */}
      <div className="flex items-center justify-between border-b border-[#283B33]/10 pb-4">
        <div className="flex items-center gap-3">
          <div
            className={`flex items-center justify-center w-7 h-7 rounded-full text-xs font-bold transition-colors ${
              step === "upload"
                ? "bg-[#47765D] text-white"
                : "bg-[#DCE9DF] text-[#283B33]"
            }`}
          >
            1
          </div>
          <span className="text-xs sm:text-sm font-semibold text-[#283B33]">
            Upload Document
          </span>
          <span className="text-[#283B33]/30">→</span>
          <div
            className={`flex items-center justify-center w-7 h-7 rounded-full text-xs font-bold transition-colors ${
              step === "review"
                ? "bg-[#47765D] text-white"
                : "bg-[#DCE9DF] text-[#283B33]"
            }`}
          >
            2
          </div>
          <span className="text-xs sm:text-sm font-semibold text-[#283B33]">
            Review OCR Text
          </span>
          <span className="text-[#283B33]/30">→</span>
          <div
            className={`flex items-center justify-center w-7 h-7 rounded-full text-xs font-bold transition-colors ${
              step === "results"
                ? "bg-[#47765D] text-white"
                : "bg-[#DCE9DF] text-[#283B33]"
            }`}
          >
            3
          </div>
          <span className="text-xs sm:text-sm font-semibold text-[#283B33]">
            Prescription Intelligence
          </span>
        </div>

        {step !== "upload" && (
          <Button
            variant="ghost"
            size="sm"
            onClick={handleReset}
            className="text-xs text-[#283B33] flex items-center gap-1.5"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Upload New File
          </Button>
        )}
      </div>

      {/* Error Banner */}
      {error && (
        <Card className="border-red-200 bg-red-50 p-4 rounded-xl text-red-900 shadow-sm">
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="text-xs font-bold uppercase tracking-wider text-red-700">
                {errorCode || "Notice"}
              </p>
              <p className="text-sm font-medium">{error}</p>
              {errorCode === "GEMINI_NOT_CONFIGURED" && (
                <p className="text-xs text-red-700 mt-2">
                  Configure <code>GEMINI_API_KEY=...</code> in your <code>.env.local</code> file (get a free key at{" "}
                  <a
                    href="https://aistudio.google.com/app/apikey"
                    target="_blank"
                    rel="noreferrer"
                    className="underline font-semibold"
                  >
                    Google AI Studio
                  </a>
                  ) to enable clinical entity extraction.
                </p>
              )}
              {errorCode === "GEMINI_QUOTA_EXCEEDED" && (
                <p className="text-xs text-red-700 mt-2">
                  Gemini API rate limit reached. View your active quota in{" "}
                  <a
                    href="https://aistudio.google.com/"
                    target="_blank"
                    rel="noreferrer"
                    className="underline font-semibold"
                  >
                    Google AI Studio
                  </a>
                  .
                </p>
              )}
            </div>
          </div>
        </Card>
      )}

      {/* STEP 1: UPLOAD ZONE */}
      {step === "upload" && (
        <div
          onDragEnter={handleDrag}
          onDragLeave={handleDrag}
          onDragOver={handleDrag}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          className={`relative cursor-pointer rounded-2xl border-2 border-dashed p-8 sm:p-12 text-center transition-all duration-200 ${
            dragActive
              ? "border-[#47765D] bg-[#DCE9DF]/50 scale-[1.01]"
              : "border-[#283B33]/15 bg-[#FDFDFB] hover:border-[#47765D] hover:bg-[#DCE9DF]/20 shadow-card"
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*,application/pdf"
            className="hidden"
            onChange={handleFileChange}
          />

          <div className="flex flex-col items-center justify-center space-y-4">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#DCE9DF] text-[#47765D] shadow-inner">
              <UploadCloud className="h-8 w-8" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-[#283B33] font-display">
                Upload Doctor&apos;s Prescription or Discharge Summary
              </h3>
              <p className="mt-1 text-sm text-[#283B33]/70 font-sans">
                Drag &amp; drop JPG, PNG, JPEG, WebP, or PDF (up to 10MB)
              </p>
            </div>
            <div className="flex flex-wrap gap-2 justify-center pt-2">
              <Badge variant="outline" className="text-xs">
                ⚡ Tesseract.js (Free Local OCR)
              </Badge>
              <Badge variant="outline" className="text-xs">
                📄 Multi-Page PDF Rendering
              </Badge>
              <Badge variant="outline" className="text-xs">
                🧠 Google Gemini Clinical Extraction
              </Badge>
            </div>
          </div>
        </div>
      )}

      {/* LOADING SHIMMER: OCR PROCESSING */}
      {isOcrProcessing && (
        <Card className="border-[#47765D]/20 bg-[#FDFDFB] p-6 space-y-4 overflow-hidden relative shadow-card">
          <div className="flex items-center gap-3">
            <Loader2 className="w-5 h-5 animate-spin text-[#47765D]" />
            <span className="font-semibold text-sm text-[#283B33]">
              Running Tesseract.js OCR &amp; rendering document pages...
            </span>
          </div>
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-14 w-full rounded-xl bg-gradient-to-r from-[#DCE9DF]/40 via-[#F7F7F1] to-[#DCE9DF]/40 animate-pulse"
              />
            ))}
          </div>
        </Card>
      )}

      {/* STEP 2: REVIEW & EDIT OCR TEXT */}
      {step === "review" && (
        <div className="space-y-6">
          <Card className="border border-[#283B33]/10 bg-[#FDFDFB] p-6 shadow-card space-y-4">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Edit3 className="w-5 h-5 text-[#47765D]" />
                <CardTitle className="text-lg font-bold text-[#283B33]">
                  Review &amp; Correct Recognized Text
                </CardTitle>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant="secondary" className="text-xs font-semibold">
                  Pages: {ocrPageCount}
                </Badge>
                {ocrConfidence !== null && (
                  <Badge variant="gold" className="text-xs font-semibold">
                    OCR Confidence: {ocrConfidence}%
                  </Badge>
                )}
              </div>
            </div>

            <p className="text-xs text-[#283B33]/70 leading-relaxed">
              Review the text recognized from your prescription below. If doctor&apos;s handwriting was misread or medicine names are unclear, you can edit the text directly before generating your clinical schedule:
            </p>

            <textarea
              value={extractedOcrText}
              onChange={(e) => setExtractedOcrText(e.target.value)}
              rows={8}
              className="w-full p-4 rounded-xl border border-[#283B33]/15 bg-white text-sm font-mono text-[#283B33] focus:outline-none focus:ring-2 focus:ring-[#47765D] leading-relaxed shadow-inner"
              placeholder="Prescription text..."
            />

            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
              <span className="text-xs text-[#283B33]/60">
                Tip: Ensure medication name, strength (e.g. 500mg), and frequency (e.g. 2 times daily) are legible.
              </span>
              <Button
                onClick={confirmAndExtractMedications}
                disabled={isExtractingMedications || !extractedOcrText.trim()}
                className="btn-primary flex items-center gap-2 w-full sm:w-auto"
              >
                {isExtractingMedications ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Extracting Medications (Google Gemini)...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    Confirm &amp; Generate Dosing Schedule
                  </>
                )}
              </Button>
            </div>
          </Card>

          {previewUrl && (
            <div className="rounded-2xl overflow-hidden border border-[#283B33]/10 bg-[#FDFDFB] p-4 shadow-card">
              <p className="text-xs font-medium text-[#283B33]/70 mb-2 flex items-center gap-2">
                <FileText className="w-4 h-4 text-[#47765D]" />
                Uploaded Source Image Reference
              </p>
              <div className="relative max-h-64 overflow-auto rounded-xl border border-[#283B33]/10 bg-[#F7F7F1]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={previewUrl}
                  alt="Prescription preview"
                  className="w-full object-contain"
                />
              </div>
            </div>
          )}
        </div>
      )}

      {/* STEP 3: EXTRACTED MEDICATIONS & SCHEDULE RESULTS */}
      {step === "results" && parsedMedications.length > 0 && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-5 rounded-2xl bg-[#FDFDFB] border border-[#283B33]/10 shadow-card">
            <div>
              <h3 className="text-xl font-bold font-display text-[#283B33] flex items-center gap-2">
                <CheckCircle2 className="w-6 h-6 text-[#47765D]" />
                Prescription Intelligence ({parsedMedications.length} Medications)
              </h3>
              <p className="text-xs text-[#283B33]/70 mt-0.5">
                {dosesCreatedCount} automated dose alerts generated across scheduled therapy durations.
              </p>
            </div>
            <div className="flex items-center gap-2 w-full sm:w-auto">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setStep("review")}
                className="text-xs"
              >
                <Edit3 className="w-3.5 h-3.5 mr-1" />
                Edit Text
              </Button>
              <Button
                onClick={() => setIsModalOpen(true)}
                className="btn-primary text-xs flex items-center gap-1.5"
              >
                <Send className="w-3.5 h-3.5" />
                WhatsApp Alerts
              </Button>
            </div>
          </div>

          {/* View Switcher Tabs: Schedule vs Explanation vs OCR Source */}
          <div className="flex items-center gap-2 border-b border-[#283B33]/10 pb-2">
            <button
              type="button"
              onClick={() => setResultsView("schedule")}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors ${
                resultsView === "schedule"
                  ? "bg-[#47765D] text-white shadow-subtle"
                  : "text-[#283B33]/70 hover:bg-[#DCE9DF]/50"
              }`}
            >
              <Calendar className="w-3.5 h-3.5" />
              Dosing Schedule &amp; Timing
            </button>
            <button
              type="button"
              onClick={() => setResultsView("explanation")}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors ${
                resultsView === "explanation"
                  ? "bg-[#47765D] text-white shadow-subtle"
                  : "text-[#283B33]/70 hover:bg-[#DCE9DF]/50"
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              Medical Explanation Cards
            </button>
            <button
              type="button"
              onClick={() => setResultsView("ocr")}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors ${
                resultsView === "ocr"
                  ? "bg-[#47765D] text-white shadow-subtle"
                  : "text-[#283B33]/70 hover:bg-[#DCE9DF]/50"
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              Source Reference
            </button>
          </div>

          {/* VIEW 1: STRUCTURED SCHEDULE & TIMING */}
          {resultsView === "schedule" && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {parsedMedications.map((med, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.08 }}
                >
                  <Card className="p-5 border border-[#283B33]/10 bg-[#FDFDFB] shadow-card hover:border-[#47765D]/30 transition-all space-y-3">
                    <div className="flex items-start justify-between">
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-2">
                          <Pill className="w-4 h-4 text-[#47765D]" />
                          <h4 className="font-bold text-[#283B33] text-base font-display">
                            {med.name}
                          </h4>
                        </div>
                        {med.genericName && (
                          <p className="text-xs text-[#283B33]/70 font-sans">
                            Generic: <span className="font-medium text-[#283B33]">{med.genericName}</span>
                          </p>
                        )}
                      </div>
                      <Badge variant="gold" className="text-xs font-semibold">
                        {med.dosage}
                      </Badge>
                    </div>

                    {/* Timing visualization */}
                    <div className="pt-2 border-t border-[#283B33]/08 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-1.5 text-[#283B33]/80 font-medium">
                        <Clock className="w-3.5 h-3.5 text-[#47765D]" />
                        <span>{med.frequencyPerDay}× Daily • {med.durationDays} Days</span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        {med.timings && med.timings.length > 0 ? (
                          med.timings.map((timing, tIdx) => {
                            const isMorning = timing.label.toLowerCase().includes("morn");
                            const isNoon = timing.label.toLowerCase().includes("afternoon") || timing.label.toLowerCase().includes("noon");
                            return (
                              <span
                                key={tIdx}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#DCE9DF]/50 text-[11px] font-medium text-[#283B33] border border-[#283B33]/08"
                              >
                                {isMorning ? (
                                  <Sun className="w-3 h-3 text-amber-600" />
                                ) : isNoon ? (
                                  <Sunset className="w-3 h-3 text-orange-600" />
                                ) : (
                                  <Moon className="w-3 h-3 text-[#47765D]" />
                                )}
                                {timing.label}
                              </span>
                            );
                          })
                        ) : (
                          <span className="text-[11px] text-[#283B33]/60 italic">
                            Timings as directed
                          </span>
                        )}
                      </div>
                    </div>

                    {med.instructions && (
                      <p className="text-xs italic text-[#283B33]/80 bg-[#F7F7F1] p-2.5 rounded-xl border border-[#283B33]/06">
                        &ldquo;{med.instructions}&rdquo;
                      </p>
                    )}
                  </Card>
                </motion.div>
              ))}
            </div>
          )}

          {/* VIEW 2: MEDICAL EXPLANATION CARDS */}
          {resultsView === "explanation" && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {parsedMedications.map((med, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.08 }}
                >
                  <MedicalExplanationCard medication={med} />
                </motion.div>
              ))}
            </div>
          )}

          {/* VIEW 3: SOURCE OCR REFERENCE */}
          {resultsView === "ocr" && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Card className="p-5 border border-[#283B33]/10 bg-[#FDFDFB] shadow-card space-y-2">
                <CardTitle className="text-sm font-bold text-[#283B33] flex items-center gap-1.5">
                  <FileText className="w-4 h-4 text-[#47765D]" />
                  Recognized Prescription Text
                </CardTitle>
                <div className="p-3 bg-[#F7F7F1] rounded-xl font-mono text-xs text-[#283B33] whitespace-pre-wrap max-h-80 overflow-y-auto border border-[#283B33]/08">
                  {extractedOcrText}
                </div>
              </Card>

              {previewUrl ? (
                <Card className="p-5 border border-[#283B33]/10 bg-[#FDFDFB] shadow-card space-y-2">
                  <CardTitle className="text-sm font-bold text-[#283B33] flex items-center gap-1.5">
                    <FileText className="w-4 h-4 text-[#47765D]" />
                    Uploaded Document Image
                  </CardTitle>
                  <div className="rounded-xl overflow-hidden border border-[#283B33]/10 max-h-80 flex items-center justify-center bg-[#F7F7F1]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={previewUrl}
                      alt="Prescription source"
                      className="max-h-80 object-contain w-full"
                    />
                  </div>
                </Card>
              ) : (
                <Card className="p-5 border border-[#283B33]/10 bg-[#FDFDFB] shadow-card flex items-center justify-center text-xs text-[#283B33]/60">
                  Uploaded file is a PDF or image reference is not directly previewable in-browser.
                </Card>
              )}
            </div>
          )}
        </div>
      )}

      {/* WHATSAPP REMINDER MODAL */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="w-full max-w-md bg-[#FDFDFB] rounded-2xl shadow-2xl border border-[#283B33]/15 overflow-hidden"
            >
              <div className="p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-[#47765D]">
                    <Phone className="w-5 h-5" />
                    <h3 className="font-display font-bold text-lg text-[#283B33]">
                      Activate WhatsApp Alerts
                    </h3>
                  </div>
                  <button
                    onClick={() => setIsModalOpen(false)}
                    className="text-[#283B33]/40 hover:text-[#283B33] rounded-lg p-1"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <p className="text-xs text-[#283B33]/70 leading-relaxed font-sans">
                  Receive personalized reminders on WhatsApp at exact dose timings. You can simply reply &ldquo;Taken&rdquo; or send a photo proof to log adherence.
                </p>

                <form onSubmit={enrollWhatsAppReminders} className="space-y-4 pt-2">
                  <div>
                    <label className="block text-xs font-semibold text-[#283B33] mb-1">
                      Patient WhatsApp Number
                    </label>
                    <Input
                      type="tel"
                      required
                      value={whatsappPhone}
                      onChange={(e) => setWhatsappPhone(e.target.value)}
                      placeholder="+91 98765 43210"
                      className="font-mono text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#283B33] mb-1">
                      Preferred Reminder Language / Dialect
                    </label>
                    <select
                      value={selectedLanguage}
                      onChange={(e) => setSelectedLanguage(e.target.value)}
                      className="w-full h-11 px-3 rounded-xl border border-[#283B33]/15 text-sm bg-white text-[#283B33] focus:outline-none focus:ring-2 focus:ring-[#47765D]"
                    >
                      <option value="hi">Hindi (हिन्दी)</option>
                      <option value="bho">Bhojpuri (भोजपुरी)</option>
                      <option value="ta">Tamil (தமிழ்)</option>
                      <option value="te">Telugu (తెలుగు)</option>
                      <option value="bn">Bengali (বাংলা)</option>
                      <option value="mr">Marathi (मराठी)</option>
                      <option value="gu">Gujarati (ગુજરાતી)</option>
                      <option value="en">English (Clinical)</option>
                    </select>
                  </div>

                  {enrollmentSuccess ? (
                    <div className="p-3 bg-[#DCE9DF] text-[#283B33] rounded-xl text-center font-medium text-xs flex items-center justify-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-[#47765D]" />
                      Enrolled! Initial reminder dispatched to your WhatsApp.
                    </div>
                  ) : (
                    <Button
                      type="submit"
                      disabled={isSendingFirstReminder}
                      className="btn-primary w-full flex items-center justify-center gap-2"
                    >
                      {isSendingFirstReminder ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Send className="w-4 h-4" />
                      )}
                      Confirm &amp; Start Reminders
                    </Button>
                  )}
                </form>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
