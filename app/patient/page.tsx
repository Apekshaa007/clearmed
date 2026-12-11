"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowLeft, FileText, Mic, Sparkles, LayoutDashboard } from "lucide-react";
import { PrescriptionUploader } from "@/components/patient/PrescriptionUploader";
import { VoiceRecorder } from "@/components/patient/VoiceRecorder";
import { FloatingMolecule } from "@/components/landing/FloatingMolecule";

export default function PatientOnboardingPage() {
  const [activeTab, setActiveTab] = useState<"prescription" | "voice">("prescription");

  return (
    <div className="min-h-screen bg-[#F7F7F1] text-[#283B33] flex flex-col selection:bg-[#DCE9DF] selection:text-[#283B33]">
      {/* Top Header */}
      <header className="border-b border-[#283B33]/10 bg-[#FDFDFB]/85 backdrop-blur-md sticky top-0 z-30">
        <div className="max-w-7xl mx-auto flex h-16 items-center justify-between px-6 lg:px-8">
          <div className="flex items-center gap-4">
            <Link
              href="/"
              className="flex items-center gap-1.5 text-xs font-semibold text-[#283B33]/70 hover:text-[#283B33] transition-colors"
            >
              <ArrowLeft className="w-4 h-4" /> Back to Home
            </Link>
            <div className="h-4 w-px bg-[#283B33]/15 hidden sm:block" />
            <span className="font-display font-bold text-lg text-[#283B33]">
              ClearMed Patient Portal
            </span>
          </div>

          <Link
            href="/patient/dashboard"
            className="btn-secondary text-xs px-3.5 py-1.5 flex items-center gap-1.5 rounded-lg"
          >
            <LayoutDashboard className="w-3.5 h-3.5 text-[#47765D]" />
            Patient Dashboard
          </Link>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 max-w-5xl mx-auto w-full px-6 py-8 space-y-8">
        <div className="flex flex-col md:flex-row items-center justify-between gap-6 bg-[#283B33] text-white p-8 rounded-3xl shadow-card relative overflow-hidden">
          <div className="relative z-10 max-w-2xl space-y-3">
            <div className="inline-flex items-center gap-2 bg-[#47765D]/40 text-[#DCE9DF] px-3 py-1 rounded-full text-xs font-semibold">
              <Sparkles className="w-3.5 h-3.5" />
              Prescription Intelligence &amp; Vernacular Assistant
            </div>
            <h1 className="text-2xl sm:text-4xl font-bold font-display text-white">
              Digitize Your Medication with Clarity
            </h1>
            <p className="text-xs sm:text-sm text-[#DCE9DF]/90 leading-relaxed font-sans">
              Upload your doctor&apos;s handwritten slip or tap the microphone to describe symptoms and prescriptions in Bhojpuri, Hindi, Tamil, or your regional mother tongue.
            </p>
          </div>

          <div className="relative z-10 w-40 h-40 flex-shrink-0 hidden md:block">
            <FloatingMolecule />
          </div>
        </div>

        {/* Tab Switcher */}
        <div className="flex justify-center">
          <div className="inline-flex p-1.5 bg-[#DCE9DF]/60 rounded-2xl border border-[#283B33]/10">
            <button
              type="button"
              onClick={() => setActiveTab("prescription")}
              className={`flex items-center gap-2 px-6 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all ${
                activeTab === "prescription"
                  ? "bg-[#FDFDFB] text-[#47765D] shadow-subtle"
                  : "text-[#283B33]/70 hover:text-[#283B33]"
              }`}
            >
              <FileText className="w-4 h-4" />
              1. Scan Prescription Slip
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("voice")}
              className={`flex items-center gap-2 px-6 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all ${
                activeTab === "voice"
                  ? "bg-[#FDFDFB] text-[#47765D] shadow-subtle"
                  : "text-[#283B33]/70 hover:text-[#283B33]"
              }`}
            >
              <Mic className="w-4 h-4" />
              2. Vernacular Voice Mode
            </button>
          </div>
        </div>

        {/* Tab Body */}
        <div className="pt-2">
          {activeTab === "prescription" ? (
            <PrescriptionUploader />
          ) : (
            <VoiceRecorder />
          )}
        </div>
      </main>
    </div>
  );
}
