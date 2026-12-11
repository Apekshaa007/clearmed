"use client";

import React, { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Mic, Square, Loader2, Volume2, AlertCircle, Sparkles, Check, Globe } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export interface VoiceRecorderProps {
  onTranscript?: (text: string, lang: string) => void;
}

type RecorderState = "idle" | "recording" | "processing" | "success" | "error";

interface TranscriptionData {
  transcript: string;
  languageCode: string;
  dialectName: string;
  englishTranslation: string;
}

const SUPPORTED_DIALECT_OPTIONS = [
  { code: "hi", name: "Hindi (हिन्दी)" },
  { code: "bho", name: "Bhojpuri (भोजपुरी)" },
  { code: "ta", name: "Tamil (தமிழ்)" },
  { code: "te", name: "Telugu (తెలుగు)" },
  { code: "bn", name: "Bengali (বাংলা)" },
  { code: "mr", name: "Marathi (मराठी)" },
  { code: "mai", name: "Maithili (मैथिली)" },
  { code: "mag", name: "Magahi (मगही)" },
  { code: "gu", name: "Gujarati (ગુજરાતી)" },
  { code: "kn", name: "Kannada (ಕನ್ನಡ)" },
  { code: "ml", name: "Malayalam (മലയാളം)" },
  { code: "pa", name: "Punjabi (ਪੰਜਾਬੀ)" },
  { code: "hne", name: "Chhattisgarhi (छत्तीसगढ़ी)" },
  { code: "ur", name: "Urdu (اردو)" },
];

export function VoiceRecorder({ onTranscript }: VoiceRecorderProps) {
  const [state, setState] = useState<RecorderState>("idle");
  const [selectedDialect, setSelectedDialect] = useState<string>("bho");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [errorCode, setErrorCode] = useState<string | null>(null);
  const [result, setResult] = useState<TranscriptionData | null>(null);
  const [aiAnswer, setAiAnswer] = useState<string | null>(null);
  const [isAskingAi, setIsAskingAi] = useState(false);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);

  // Clean up media tracks on unmount
  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  const startRecording = async () => {
    setErrorMessage(null);
    setErrorCode(null);
    setResult(null);
    setAiAnswer(null);

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          sampleRate: 16000,
        },
      });

      streamRef.current = stream;
      audioChunksRef.current = [];

      const mimeType = MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
        ? "audio/webm;codecs=opus"
        : "audio/webm";

      const mediaRecorder = new MediaRecorder(stream, { mimeType });
      mediaRecorderRef.current = mediaRecorder;

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = async () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: mimeType });
        await handleAudioProcess(audioBlob);
      };

      mediaRecorder.start(250);
      setState("recording");
    } catch (err: unknown) {
      console.error("Microphone access error:", err);
      setState("error");
      if (
        err instanceof DOMException &&
        (err.name === "NotAllowedError" || err.name === "PermissionDeniedError")
      ) {
        setErrorCode("MIC_DENIED");
        setErrorMessage(
          "Microphone permission was denied. Please allow microphone access in your browser settings to record your voice."
        );
      } else {
        setErrorCode("MIC_ERROR");
        setErrorMessage("Could not connect to microphone. Please verify your audio hardware.");
      }
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && state === "recording") {
      mediaRecorderRef.current.stop();
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
      setState("processing");
    }
  };

  const handleAudioProcess = async (blob: Blob) => {
    try {
      const reader = new FileReader();
      reader.readAsDataURL(blob);

      reader.onloadend = async () => {
        const base64Audio = reader.result as string;

        try {
          const response = await fetch("/api/voice/transcribe", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              audioBase64: base64Audio,
              hintLanguage: selectedDialect,
            }),
          });

          const data = await response.json();

          if (!response.ok || !data.success) {
            setErrorCode(data.code || "TRANSCRIPTION_FAILED");
            throw new Error(data.error || "Failed to transcribe audio.");
          }

          setResult({
            transcript: data.transcript,
            languageCode: data.languageCode,
            dialectName: data.dialectName,
            englishTranslation: data.englishTranslation,
          });

          setState("success");
          if (onTranscript) {
            onTranscript(data.transcript, data.languageCode);
          }
        } catch (postError: unknown) {
          setState("error");
          const msg = postError instanceof Error ? postError.message : "Processing failed";
          setErrorMessage(msg);
        }
      };
    } catch {
      setState("error");
      setErrorCode("ENCODING_ERROR");
      setErrorMessage("Failed to encode recorded audio.");
    }
  };

  const askClearMedLLM = async () => {
    if (!result) return;
    setIsAskingAi(true);

    try {
      await new Promise((resolve) => setTimeout(resolve, 1000));
      setAiAnswer(
        `ClearMed Clinical Assistant: We understood your vernacular message: "${result.transcript}". ` +
        `Translated intention: "${result.englishTranslation}". ` +
        `Clinical Guidance: Take your prescribed medication with a glass of water after food. If you experience adverse symptoms, consult your doctor immediately.`
      );
    } catch {
      setAiAnswer("Could not generate clinical guidance at this time.");
    } finally {
      setIsAskingAi(false);
    }
  };

  return (
    <div className="w-full max-w-2xl mx-auto flex flex-col items-center space-y-6">
      {/* Dialect Selection Selector */}
      <div className="w-full max-w-sm flex items-center gap-2 bg-white px-3 py-2 rounded-2xl border border-emerald-950/15 shadow-sm">
        <Globe className="w-4 h-4 text-[#2d6a4f] flex-shrink-0" />
        <span className="text-xs font-semibold text-emerald-950 whitespace-nowrap">
          Target Dialect:
        </span>
        <select
          value={selectedDialect}
          onChange={(e) => setSelectedDialect(e.target.value)}
          disabled={state === "recording" || state === "processing"}
          className="w-full text-xs font-medium text-emerald-900 bg-transparent focus:outline-none cursor-pointer"
        >
          {SUPPORTED_DIALECT_OPTIONS.map((dialect) => (
            <option key={dialect.code} value={dialect.code}>
              {dialect.name}
            </option>
          ))}
        </select>
      </div>

      {/* Mic Button with Concentric Animated Rings */}
      <div className="relative flex items-center justify-center my-2">
        {state === "recording" && (
          <>
            <motion.div
              className="absolute w-28 h-28 rounded-full border-2 border-[#52b788]/60"
              initial={{ scale: 1, opacity: 0.8 }}
              animate={{ scale: 1.5, opacity: 0 }}
              transition={{ repeat: Infinity, duration: 1.8, ease: "easeOut" }}
            />
            <motion.div
              className="absolute w-28 h-28 rounded-full border-2 border-[#52b788]/50"
              initial={{ scale: 1, opacity: 0.8 }}
              animate={{ scale: 1.8, opacity: 0 }}
              transition={{ repeat: Infinity, duration: 1.8, delay: 0.4, ease: "easeOut" }}
            />
            <motion.div
              className="absolute w-28 h-28 rounded-full border-2 border-[#52b788]/30"
              initial={{ scale: 1, opacity: 0.8 }}
              animate={{ scale: 2.1, opacity: 0 }}
              transition={{ repeat: Infinity, duration: 1.8, delay: 0.8, ease: "easeOut" }}
            />
          </>
        )}

        <button
          onClick={state === "recording" ? stopRecording : startRecording}
          disabled={state === "processing"}
          aria-label={
            state === "recording"
              ? "Stop recording vernacular voice"
              : "Start recording in Indian vernacular dialect"
          }
          className={`relative z-10 flex h-24 w-24 items-center justify-center rounded-full text-white shadow-xl transition-transform active:scale-95 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#52b788] ${
            state === "recording"
              ? "bg-[#e07a5f] hover:bg-[#c96950]"
              : state === "processing"
              ? "bg-[#2d6a4f]/70 cursor-wait"
              : "bg-[#2d6a4f] hover:bg-[#52b788]"
          }`}
        >
          {state === "recording" ? (
            <Square className="h-9 w-9 fill-current animate-pulse" />
          ) : state === "processing" ? (
            <Loader2 className="h-10 w-10 animate-spin" />
          ) : (
            <Mic className="h-10 w-10" />
          )}
        </button>
      </div>

      {/* State Indicators */}
      <div className="text-center">
        {state === "idle" && (
          <p className="text-sm font-medium text-emerald-950/70">
            Tap the microphone and speak naturally in your dialect. Tap again when done.
          </p>
        )}
        {state === "recording" && (
          <p className="text-sm font-semibold text-[#e07a5f] flex items-center justify-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-[#e07a5f] animate-ping" />
            Listening in {SUPPORTED_DIALECT_OPTIONS.find((d) => d.code === selectedDialect)?.name}... Tap to stop.
          </p>
        )}
        {state === "processing" && (
          <p className="text-sm font-medium text-emerald-800 flex items-center justify-center gap-2">
            <Loader2 className="w-4 h-4 animate-spin text-[#52b788]" />
            Running Bhashini ULCA ASR & translation pipeline...
          </p>
        )}
      </div>

      {/* Error States with Actionable Setup Instructions */}
      {state === "error" && (
        <Card className="w-full border-red-200 bg-red-50 p-5 text-red-900 rounded-2xl shadow-sm">
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-red-600 mt-0.5 flex-shrink-0" />
            <div className="space-y-2 flex-1">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-red-700">
                  {errorCode || "Error"}
                </span>
              </div>
              <p className="font-semibold text-sm">{errorMessage}</p>

              {errorCode === "BHASHINI_NOT_CONFIGURED" && (
                <div className="text-xs text-red-700 bg-white/80 p-3 rounded-xl border border-red-200 space-y-1.5">
                  <p className="font-semibold">How to configure Bhashini ULCA:</p>
                  <ol className="list-decimal list-inside space-y-1">
                    <li>Register for an API account at <strong>https://bhashini.gov.in/ulca</strong>.</li>
                    <li>Generate your User ID and ULCA API Key.</li>
                    <li>Add <code>BHASHINI_USER_ID=...</code> and <code>BHASHINI_API_KEY=...</code> to your <code>.env.local</code> file.</li>
                    <li>Restart the development server.</li>
                  </ol>
                </div>
              )}

              {errorCode === "MIC_DENIED" && (
                <div className="text-xs text-red-700 bg-white/80 p-3 rounded-xl border border-red-200">
                  <p className="font-medium mb-1">How to enable microphone:</p>
                  <ol className="list-decimal list-inside space-y-1">
                    <li>Click the permissions/lock icon in your browser address bar.</li>
                    <li>Set Microphone to <strong>Allow</strong>.</li>
                    <li>Refresh this page and tap the microphone again.</li>
                  </ol>
                </div>
              )}

              <Button
                variant="outline"
                size="sm"
                onClick={() => setState("idle")}
                className="mt-2 border-red-300 text-red-800 hover:bg-red-100"
              >
                Try Again
              </Button>
            </div>
          </div>
        </Card>
      )}

      {/* Results View */}
      <AnimatePresence>
        {state === "success" && result && (
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="w-full space-y-4"
          >
            {/* Native Dialect Card */}
            <Card className="border-[#52b788]/40 shadow-md bg-white">
              <CardHeader className="pb-3 flex flex-row items-center justify-between">
                <CardTitle className="text-base text-emerald-950 font-sans flex items-center gap-2">
                  <Volume2 className="w-4 h-4 text-[#2d6a4f]" />
                  Original Vernacular Speech
                </CardTitle>
                <Badge variant="secondary" className="font-semibold">
                  🗣 {result.dialectName} • {result.languageCode}
                </Badge>
              </CardHeader>
              <CardContent>
                <blockquote className="text-xl sm:text-2xl font-serif text-emerald-950 leading-relaxed tracking-wide bg-emerald-50/40 p-4 rounded-xl border border-emerald-100">
                  &ldquo;{result.transcript}&rdquo;
                </blockquote>
              </CardContent>
            </Card>

            {/* Translation Card */}
            <Card className="border-emerald-950/10 shadow-sm bg-gradient-to-br from-white to-emerald-50/20">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-sans text-emerald-900/80">
                  Clinical English Translation (Bhashini NMT)
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-base font-sans text-emerald-950/90 leading-normal">
                  {result.englishTranslation || result.transcript}
                </p>
                <div className="mt-4 pt-3 border-t border-emerald-100 flex flex-wrap gap-2 justify-between items-center">
                  <Button
                    onClick={askClearMedLLM}
                    disabled={isAskingAi}
                    className="bg-[#2d6a4f] hover:bg-[#52b788] text-white flex items-center gap-2 text-xs"
                    size="sm"
                  >
                    {isAskingAi ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Sparkles className="w-3.5 h-3.5" />
                    )}
                    Ask ClearMed AI Assistant
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setState("idle")}
                    className="text-xs text-emerald-800"
                  >
                    Record Another Note
                  </Button>
                </div>
              </CardContent>
            </Card>

            {aiAnswer && (
              <motion.div
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                className="p-4 rounded-xl bg-[#2d6a4f] text-white text-sm leading-relaxed shadow-lg flex items-start gap-3"
              >
                <Check className="w-5 h-5 text-[#52b788] flex-shrink-0 mt-0.5" />
                <p>{aiAnswer}</p>
              </motion.div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
