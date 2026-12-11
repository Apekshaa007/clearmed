"use client";

import React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Shield,
  HeartPulse,
  Sparkles,
  CheckCircle2,
  Phone,
  Mic,
  Clock,
  Pill,
  FileText,
  BookOpen,
  Languages,
  ChevronRight,
  Sun,
  Moon,
  AlertCircle,
} from "lucide-react";
import { HeroScene } from "@/components/landing/HeroScene";
import { LanguageGlobe } from "@/components/landing/LanguageGlobe";
import { Badge } from "@/components/ui/badge";

export default function LandingPage() {
  const workflowSteps = [
    {
      step: "01",
      title: "Upload Prescription",
      desc: "Upload a JPG, PNG, or multi-page PDF of your handwritten prescription or hospital discharge summary.",
    },
    {
      step: "02",
      title: "Review Recognized Text",
      desc: "Tesseract.js extracts the document text locally. Review and make corrections before clinical parsing.",
    },
    {
      step: "03",
      title: "Structured Intelligence",
      desc: "Google Gemini extracts exact drug names, dosages, durations, and converts cryptic notes into plain language.",
    },
    {
      step: "04",
      title: "WhatsApp Adherence",
      desc: "Receive timely reminders on WhatsApp in your mother tongue. Reply 'Taken' or send photo proof to log doses.",
    },
  ];

  return (
    <div className="relative min-h-screen flex flex-col bg-[#F7F7F1] text-[#283B33] overflow-x-hidden selection:bg-[#DCE9DF] selection:text-[#283B33]">
      {/* 1. NAVIGATION */}
      <header className="sticky top-0 z-40 w-full border-b border-[#283B33]/10 bg-[#F7F7F1]/85 backdrop-blur-md">
        <div className="max-w-7xl mx-auto flex h-20 items-center justify-between px-6 lg:px-8">
          <Link href="/" className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#47765D] text-white shadow-subtle font-display font-bold text-xl">
              C<span className="text-[#DCE9DF] text-xs font-black">+</span>
            </div>
            <div>
              <span className="font-display text-2xl font-black text-[#283B33] tracking-tight">
                ClearMed
              </span>
              <span className="hidden sm:inline-block ml-2 text-[10px] uppercase tracking-wider text-[#47765D] font-bold bg-[#DCE9DF]/60 px-2 py-0.5 rounded-full">
                Clinical Intelligence
              </span>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#283B33]/80">
            <a href="#features" className="hover:text-[#47765D] transition-colors">
              Features
            </a>
            <a href="#preview" className="hover:text-[#47765D] transition-colors">
              Interface Preview
            </a>
            <a href="#workflow" className="hover:text-[#47765D] transition-colors">
              Workflow
            </a>
            <a href="#vernacular" className="hover:text-[#47765D] transition-colors">
              Vernacular Voice
            </a>
            <Link href="/provider/dashboard" className="hover:text-[#47765D] transition-colors">
              Provider Portal
            </Link>
          </nav>

          <div className="flex items-center gap-3">
            <Link
              href="/patient"
              className="btn-primary text-xs sm:text-sm px-5 py-2.5 flex items-center gap-2"
            >
              Get Started
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </header>

      {/* 2. HERO SECTION */}
      <section className="relative min-h-[85vh] flex items-center justify-center pt-8 pb-16 px-6 lg:px-8 overflow-hidden">
        {/* Three.js Hero Scene with soft ambient illumination */}
        <HeroScene />

        <div className="relative z-10 max-w-5xl mx-auto text-center space-y-8">
          <div className="inline-flex items-center gap-2">
            <span className="eyebrow-label">
              <Sparkles className="w-3.5 h-3.5 text-[#47765D]" />
              Medical Document Intelligence &amp; Patient Adherence
            </span>
          </div>

          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="text-4xl sm:text-6xl lg:text-7xl font-bold font-display leading-[1.1] text-[#283B33] max-w-4xl mx-auto tracking-tight"
          >
            Understand your health. <span className="gradient-text italic">With clarity.</span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="text-lg sm:text-xl text-[#283B33]/80 max-w-2xl mx-auto leading-relaxed font-sans"
          >
            ClearMed decodes complex handwritten prescriptions and discharge summaries into structured dosing schedules, plain-language patient explanations, and automated WhatsApp reminders in regional Indian dialects.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.35 }}
            className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-2"
          >
            <Link
              href="/patient"
              className="btn-primary w-full sm:w-auto text-base px-8 py-3.5 flex items-center justify-center gap-2 shadow-card"
            >
              Get Started
              <ArrowRight className="w-4 h-4" />
            </Link>
            <a
              href="#features"
              className="btn-secondary w-full sm:w-auto text-base px-8 py-3.5 flex items-center justify-center gap-2"
            >
              Explore Features
              <ChevronRight className="w-4 h-4 text-[#47765D]" />
            </a>
          </motion.div>

          {/* Trust badges */}
          <div className="pt-4 flex flex-wrap items-center justify-center gap-6 text-xs text-[#283B33]/70 font-medium">
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-[#47765D]" />
              Free Tesseract.js OCR
            </span>
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-[#47765D]" />
              Google Gemini Clinical Extraction
            </span>
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-[#47765D]" />
              Zero-App WhatsApp Adherence
            </span>
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-[#47765D]" />
              50+ Indian Dialects
            </span>
          </div>
        </div>
      </section>

      {/* 3. PRODUCT INTERFACE PREVIEW MOCKUP */}
      <section id="preview" className="py-16 px-6 lg:px-8 max-w-7xl mx-auto w-full">
        <div className="text-center space-y-3 mb-10">
          <span className="eyebrow-label">Interactive Architecture Preview</span>
          <h2 className="text-3xl sm:text-4xl font-bold font-display text-[#283B33]">
            From Scanned Document to Patient Clarity
          </h2>
          <p className="text-sm text-[#283B33]/70 max-w-xl mx-auto">
            Experience the two-step verification workflow: raw OCR text review followed by structured clinical entity extraction.
          </p>
        </div>

        <div className="rounded-3xl border border-[#283B33]/15 bg-[#FDFDFB] p-6 sm:p-8 shadow-card overflow-hidden">
          {/* Top Interface Bar */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between pb-6 mb-6 border-b border-[#283B33]/10 gap-3">
            <div className="flex items-center gap-3">
              <div className="w-3 h-3 rounded-full bg-[#C86D51]/70" />
              <div className="w-3 h-3 rounded-full bg-[#B8973E]/70" />
              <div className="w-3 h-3 rounded-full bg-[#47765D]/70" />
              <span className="text-xs font-mono font-bold text-[#283B33]/60 ml-2">
                ClearMed Document Engine • Active Analysis
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Badge variant="secondary" className="text-xs">
                Tesseract.js OCR (98.2%)
              </Badge>
              <Badge variant="gold" className="text-xs">
                Gemini 2.5 Flash
              </Badge>
            </div>
          </div>

          {/* Two-Column Document Flow Preview */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left: Raw Document & OCR Review */}
            <div className="lg:col-span-5 space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-[#283B33]/70 flex items-center gap-1.5">
                  <FileText className="w-4 h-4 text-[#47765D]" />
                  1. Document OCR &amp; Patient Review
                </span>
                <span className="text-[11px] text-[#47765D] font-semibold">Editable</span>
              </div>

              <div className="p-4 rounded-2xl bg-[#F7F7F1] border border-[#283B33]/10 space-y-3 font-mono text-xs text-[#283B33]">
                <div className="text-[10px] text-[#283B33]/50 uppercase font-bold tracking-wider">
                  Raw Recognized Lines
                </div>
                <div className="space-y-1.5 leading-relaxed bg-white p-3 rounded-xl border border-[#283B33]/08">
                  <p>Rx: Tab. Metformin Hydrochloride 500mg PO TID PC #30</p>
                  <p>Tab. Pantoprazole 40mg PO OD AC (Morning) #14</p>
                  <p className="text-[#283B33]/50">Advice: Low glycemic diet, brisk walk 30 mins</p>
                </div>
                <div className="flex items-center justify-between text-[11px] text-[#47765D]">
                  <span>✓ 2 Medicines Identified</span>
                  <span>Review Step Confirmed</span>
                </div>
              </div>
            </div>

            {/* Right: Extracted Structured Schedule & Explanation Cards */}
            <div className="lg:col-span-7 space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-[#283B33]/70 flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-[#47765D]" />
                  2. Structured Medicine Intelligence
                </span>
                <span className="text-[11px] text-[#283B33]/60">Plain-Language Translated</span>
              </div>

              <div className="space-y-3">
                {/* Medicine 1 Card */}
                <div className="p-4 rounded-2xl bg-white border border-[#283B33]/10 shadow-subtle space-y-2.5">
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <Pill className="w-4 h-4 text-[#47765D]" />
                        <h4 className="font-display font-bold text-sm text-[#283B33]">
                          Metformin Hydrochloride
                        </h4>
                      </div>
                      <p className="text-[11px] text-[#283B33]/70 mt-0.5">
                        Generic: Metformin • 3× Daily after meals (14 Days)
                      </p>
                    </div>
                    <Badge variant="gold" className="text-xs font-semibold">
                      500 mg
                    </Badge>
                  </div>

                  {/* Timing visualizer */}
                  <div className="flex items-center gap-2 pt-1 text-[11px]">
                    <span className="px-2 py-0.5 rounded-md bg-[#DCE9DF]/50 text-[#283B33] flex items-center gap-1">
                      <Sun className="w-3 h-3 text-amber-600" /> Morning
                    </span>
                    <span className="px-2 py-0.5 rounded-md bg-[#DCE9DF]/50 text-[#283B33] flex items-center gap-1">
                      <Sun className="w-3 h-3 text-orange-600" /> Afternoon
                    </span>
                    <span className="px-2 py-0.5 rounded-md bg-[#DCE9DF]/50 text-[#283B33] flex items-center gap-1">
                      <Moon className="w-3 h-3 text-[#47765D]" /> Night
                    </span>
                  </div>

                  <p className="text-xs bg-[#F7F7F1] p-2.5 rounded-xl border border-[#283B33]/06 text-[#283B33]/85 leading-relaxed">
                    <strong>Plain Explanation:</strong> Take 500mg with water 3 times a day immediately after meals. Do not skip doses.
                  </p>
                </div>

                {/* Medicine 2 Card */}
                <div className="p-4 rounded-2xl bg-white border border-[#283B33]/10 shadow-subtle space-y-2.5">
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <Pill className="w-4 h-4 text-[#47765D]" />
                        <h4 className="font-display font-bold text-sm text-[#283B33]">
                          Pantoprazole Gastro-Resistant
                        </h4>
                      </div>
                      <p className="text-[11px] text-[#283B33]/70 mt-0.5">
                        Generic: Pantoprazole • 1× Daily before breakfast (14 Days)
                      </p>
                    </div>
                    <Badge variant="gold" className="text-xs font-semibold">
                      40 mg
                    </Badge>
                  </div>

                  <div className="flex items-center gap-2 pt-1 text-[11px]">
                    <span className="px-2 py-0.5 rounded-md bg-[#DCE9DF]/50 text-[#283B33] flex items-center gap-1">
                      <Sun className="w-3 h-3 text-amber-600" /> Morning (Empty Stomach)
                    </span>
                  </div>

                  <p className="text-xs bg-[#F7F7F1] p-2.5 rounded-xl border border-[#283B33]/06 text-[#283B33]/85 leading-relaxed">
                    <strong>Plain Explanation:</strong> Take 40mg 30 minutes before your morning meal to prevent gastric acid irritation.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. THREE CORE FEATURE SECTIONS */}
      <section id="features" className="py-20 px-6 lg:px-8 max-w-7xl mx-auto w-full space-y-16">
        <div className="text-center space-y-3">
          <span className="eyebrow-label">Core Capabilities</span>
          <h2 className="text-3xl sm:text-5xl font-bold font-display text-[#283B33]">
            Purpose-Built for Clinical Clarity
          </h2>
          <p className="text-base text-[#283B33]/70 max-w-2xl mx-auto">
            Addressing the root causes of medication non-adherence: unintelligible documents, complex medical jargon, and language alienation.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {/* Feature 1: Prescription Intelligence */}
          <div className="rounded-3xl border border-[#283B33]/10 bg-[#FDFDFB] p-8 shadow-card flex flex-col justify-between space-y-6 hover:border-[#47765D]/30 transition-all">
            <div className="space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-[#DCE9DF] text-[#47765D] flex items-center justify-center font-bold text-xl shadow-subtle">
                <FileText className="w-6 h-6" />
              </div>
              <Badge variant="secondary" className="text-xs">
                Two-Step Verification
              </Badge>
              <h3 className="text-2xl font-bold font-display text-[#283B33]">
                Prescription Intelligence
              </h3>
              <p className="text-sm text-[#283B33]/75 leading-relaxed">
                Scan doctor slips and discharge notes with free local Tesseract OCR and Canvas PDF rendering. Review the exact recognized text before Google Gemini extracts molecules, dosages, and dosing intervals with zero paid OCR dependencies.
              </p>
            </div>
            <div className="pt-4 border-t border-[#283B33]/08 flex items-center justify-between text-xs font-semibold text-[#47765D]">
              <span>Tesseract.js + Gemini</span>
              <ArrowRight className="w-4 h-4" />
            </div>
          </div>

          {/* Feature 2: Medical Explanations */}
          <div className="rounded-3xl border border-[#283B33]/10 bg-[#FDFDFB] p-8 shadow-card flex flex-col justify-between space-y-6 hover:border-[#47765D]/30 transition-all">
            <div className="space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-[#DCE9DF] text-[#47765D] flex items-center justify-center font-bold text-xl shadow-subtle">
                <BookOpen className="w-6 h-6" />
              </div>
              <Badge variant="gold" className="text-xs">
                Plain-Language Guidance
              </Badge>
              <h3 className="text-2xl font-bold font-display text-[#283B33]">
                Medical Explanations
              </h3>
              <p className="text-sm text-[#283B33]/75 leading-relaxed">
                Demystify Latin prescribing abbreviations and doctor instructions. ClearMed breaks down exactly how and when each tablet must be taken, providing bilingual English and Hindi guidance while honestly flagging unverified clinical contraindications.
              </p>
            </div>
            <div className="pt-4 border-t border-[#283B33]/08 flex items-center justify-between text-xs font-semibold text-[#47765D]">
              <span>Grounded &amp; Honest</span>
              <ArrowRight className="w-4 h-4" />
            </div>
          </div>

          {/* Feature 3: Multilingual Communication */}
          <div className="rounded-3xl border border-[#283B33]/10 bg-[#FDFDFB] p-8 shadow-card flex flex-col justify-between space-y-6 hover:border-[#47765D]/30 transition-all">
            <div className="space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-[#DCE9DF] text-[#47765D] flex items-center justify-center font-bold text-xl shadow-subtle">
                <Languages className="w-6 h-6" />
              </div>
              <Badge variant="warm" className="text-xs">
                50+ Indian Dialects
              </Badge>
              <h3 className="text-2xl font-bold font-display text-[#283B33]">
                Multilingual Voice &amp; WhatsApp
              </h3>
              <p className="text-sm text-[#283B33]/75 leading-relaxed">
                Empowering Bharat with Bhashini ULCA phonetic speech recognition for Bhojpuri, Maithili, Tamil, Telugu, and more. Scheduled WhatsApp reminders require zero new app installs, allowing patients to reply &ldquo;Taken&rdquo; or send pill photos.
              </p>
            </div>
            <div className="pt-4 border-t border-[#283B33]/08 flex items-center justify-between text-xs font-semibold text-[#47765D]">
              <span>Bhashini + WhatsApp API</span>
              <ArrowRight className="w-4 h-4" />
            </div>
          </div>
        </div>
      </section>

      {/* 5. WORKFLOW SECTION */}
      <section id="workflow" className="py-20 bg-[#DCE9DF]/30 border-y border-[#283B33]/10 px-6 lg:px-8">
        <div className="max-w-7xl mx-auto space-y-12">
          <div className="text-center space-y-3">
            <span className="eyebrow-label">Step-by-Step Patient Journey</span>
            <h2 className="text-3xl sm:text-4xl font-bold font-display text-[#283B33]">
              How ClearMed Protects Patient Adherence
            </h2>
            <p className="text-sm text-[#283B33]/70 max-w-xl mx-auto">
              A transparent, doctor-aligned workflow engineered to prevent treatment dropouts.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            {workflowSteps.map((step, idx) => (
              <div
                key={idx}
                className="bg-[#FDFDFB] p-6 rounded-2xl border border-[#283B33]/10 shadow-subtle flex flex-col justify-between space-y-4"
              >
                <div>
                  <div className="text-3xl font-black font-display text-[#47765D] mb-2">
                    {step.step}
                  </div>
                  <h3 className="text-lg font-bold font-display text-[#283B33] mb-2">
                    {step.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-[#283B33]/75 leading-relaxed">
                    {step.desc}
                  </p>
                </div>
                <div className="pt-3 border-t border-[#283B33]/08 text-xs font-semibold text-[#47765D]">
                  Step {idx + 1} of 4
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 6. VERNACULAR VOICE & 3D GLOBE */}
      <section id="vernacular" className="py-20 px-6 lg:px-8 max-w-7xl mx-auto w-full">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          <div className="space-y-6">
            <span className="eyebrow-label">
              <Mic className="w-3.5 h-3.5 text-[#47765D]" />
              Government of India Bhashini ULCA
            </span>
            <h2 className="text-3xl sm:text-5xl font-bold font-display text-[#283B33] leading-tight">
              Speaking the Mother Tongue of Every Patient
            </h2>
            <p className="text-base text-[#283B33]/80 leading-relaxed font-sans">
              Mainstream speech models fail dramatically on regional Indian dialects like Bhojpuri, Chhattisgarhi, and Magahi. ClearMed integrates with the Bhashini ULCA engine to transcribe and translate medical voice queries with authentic regional phonetic precision.
            </p>

            <div className="flex flex-wrap gap-2 pt-2">
              {[
                "Bhojpuri (भोजपुरी)",
                "Hindi (हिन्दी)",
                "Tamil (தமிழ்)",
                "Telugu (తెలుగు)",
                "Bengali (বাংলা)",
                "Marathi (मराठी)",
                "Maithili (मैथिली)",
                "Gujarati (ગુજરાતી)",
                "Punjabi (ਪੰਜਾਬੀ)",
              ].map((lang, i) => (
                <span
                  key={i}
                  className="px-3 py-1 rounded-full text-xs font-medium bg-[#DCE9DF]/50 text-[#283B33] border border-[#283B33]/10"
                >
                  {lang}
                </span>
              ))}
            </div>

            <div className="pt-2">
              <Link
                href="/patient"
                className="btn-primary text-xs sm:text-sm px-6 py-3 rounded-xl inline-flex items-center gap-2"
              >
                Try Vernacular Voice Recorder
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>

          <div className="flex justify-center">
            <LanguageGlobe />
          </div>
        </div>
      </section>

      {/* 7. CTA SECTION */}
      <section className="py-20 px-6 lg:px-8 max-w-5xl mx-auto w-full text-center space-y-6">
        <h2 className="text-3xl sm:text-5xl font-bold font-display text-[#283B33]">
          Start Understanding Your Prescriptions Today
        </h2>
        <p className="text-base text-[#283B33]/80 max-w-xl mx-auto">
          Scan your medical slip, verify the recognized text, and activate automated WhatsApp medication alerts in seconds.
        </p>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-2">
          <Link href="/patient" className="btn-primary text-base px-8 py-3.5 shadow-card">
            Launch ClearMed Patient Portal
          </Link>
          <Link href="/provider/dashboard" className="btn-secondary text-base px-8 py-3.5">
            View Clinician Cockpit
          </Link>
        </div>
      </section>

      {/* 8. FOOTER */}
      <footer className="mt-auto border-t border-[#283B33]/10 bg-[#FDFDFB] py-12 px-6 lg:px-8">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#47765D] text-white font-bold text-sm">
              C+
            </div>
            <div>
              <span className="font-display font-bold text-[#283B33]">
                ClearMed
              </span>
              <span className="text-xs text-[#283B33]/60 ml-2">
                © {new Date().getFullYear()} ClearMed Health Systems. MIT Licensed.
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-5 text-xs text-[#283B33]/70 font-medium">
            <span>Next.js 14 App Router</span>
            <span>Tesseract.js OCR</span>
            <span>Google Gemini</span>
            <span>Bhashini ULCA</span>
            <span>Twilio WhatsApp</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
