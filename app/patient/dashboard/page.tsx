"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Flame,
  CheckCircle2,
  Clock,
  Phone,
  Shield,
  UploadCloud,
  HeartHandshake,
  Calendar,
  BookOpen,
  Mic,
  FileText,
  LayoutDashboard,
  Settings,
  ChevronRight,
  Sparkles,
  Info,
  Menu,
  X,
  ExternalLink,
} from "lucide-react";
import { DoseTimeline } from "@/components/patient/DoseTimeline";
import { MedicalExplanationCard } from "@/components/patient/MedicalExplanationCard";
import { Card, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dose, ParsedPrescriptionMedication } from "@/lib/types";

// Demonstration medications for verified patient view
const DEMO_ACTIVE_MEDICATIONS: ParsedPrescriptionMedication[] = [
  {
    name: "Metformin Hydrochloride",
    genericName: "Metformin",
    dosage: "500 mg",
    frequencyPerDay: 2,
    durationDays: 14,
    instructions: "Take with water immediately following morning and evening meals.",
    timings: [
      { hour: 8, minute: 0, label: "Morning" },
      { hour: 20, minute: 0, label: "Night" },
    ],
  },
  {
    name: "Pantoprazole Gastro-Resistant",
    genericName: "Pantoprazole",
    dosage: "40 mg",
    frequencyPerDay: 1,
    durationDays: 14,
    instructions: "Take 30 minutes before breakfast on an empty stomach.",
    timings: [{ hour: 7, minute: 30, label: "Morning" }],
  },
];

export default function PatientDashboardPage() {
  const [activeNav, setActiveNav] = useState<
    "overview" | "prescriptions" | "explanations" | "voice" | "whatsapp"
  >("overview");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [doses, setDoses] = useState<Dose[]>([
    {
      id: "dose-1",
      medication_id: "med-1",
      scheduled_at: new Date(new Date().setHours(8, 0, 0, 0)).toISOString(),
      taken_at: new Date(new Date().setHours(8, 14, 0, 0)).toISOString(),
      photo_url: "https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?w=400&q=80",
      status: "taken",
      reminder_sent_at: new Date(new Date().setHours(8, 0, 0, 0)).toISOString(),
      medication: {
        id: "med-1",
        prescription_id: "rx-1",
        name: "Metformin Hydrochloride",
        generic_name: "Metformin",
        dosage: "500 mg",
        frequency_per_day: 2,
        duration_days: 14,
        start_date: "2026-11-10",
        timings: [
          { hour: 8, minute: 0, label: "Morning" },
          { hour: 20, minute: 0, label: "Night" },
        ],
      },
    },
    {
      id: "dose-2",
      medication_id: "med-2",
      scheduled_at: new Date(new Date().setHours(13, 0, 0, 0)).toISOString(),
      taken_at: null,
      photo_url: null,
      status: "pending",
      reminder_sent_at: null,
      medication: {
        id: "med-2",
        prescription_id: "rx-1",
        name: "Pantoprazole Gastro-Resistant",
        generic_name: "Pantoprazole",
        dosage: "40 mg",
        frequency_per_day: 1,
        duration_days: 14,
        start_date: "2026-11-10",
        timings: [{ hour: 13, minute: 0, label: "Afternoon" }],
      },
    },
    {
      id: "dose-3",
      medication_id: "med-1",
      scheduled_at: new Date(new Date().setHours(20, 30, 0, 0)).toISOString(),
      taken_at: null,
      photo_url: null,
      status: "pending",
      reminder_sent_at: null,
      medication: {
        id: "med-1",
        prescription_id: "rx-1",
        name: "Metformin Hydrochloride",
        generic_name: "Metformin",
        dosage: "500 mg",
        frequency_per_day: 2,
        duration_days: 14,
        start_date: "2026-11-10",
        timings: [
          { hour: 8, minute: 0, label: "Morning" },
          { hour: 20, minute: 30, label: "Night" },
        ],
      },
    },
  ]);

  const handleMarkTaken = (doseId: string) => {
    setDoses((prev) =>
      prev.map((d) =>
        d.id === doseId
          ? { ...d, status: "taken", taken_at: new Date().toISOString() }
          : d
      )
    );
  };

  const takenCount = doses.filter((d) => d.status === "taken").length;
  const totalCount = doses.length;

  return (
    <div className="min-h-screen bg-[#F7F7F1] text-[#283B33] flex flex-col md:flex-row">
      {/* 1. SIDEBAR NAVIGATION */}
      <aside className="hidden md:flex flex-col w-64 border-r border-[#283B33]/10 bg-[#FDFDFB] p-5 justify-between min-h-screen sticky top-0">
        <div className="space-y-6">
          {/* Logo & Platform Tag */}
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#47765D] text-white font-display font-bold text-lg shadow-subtle">
              C<span className="text-[#DCE9DF] text-xs font-black">+</span>
            </div>
            <div>
              <span className="font-display font-bold text-lg text-[#283B33]">
                ClearMed
              </span>
              <span className="text-[10px] block text-[#47765D] font-semibold -mt-1">
                Patient Portal
              </span>
            </div>
          </Link>

          {/* Navigation Items */}
          <nav className="space-y-1">
            <button
              onClick={() => setActiveNav("overview")}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-colors ${
                activeNav === "overview"
                  ? "bg-[#47765D] text-white shadow-subtle"
                  : "text-[#283B33]/80 hover:bg-[#DCE9DF]/40"
              }`}
            >
              <LayoutDashboard className="w-4 h-4" />
              Schedule &amp; Overview
            </button>

            <button
              onClick={() => setActiveNav("prescriptions")}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-colors ${
                activeNav === "prescriptions"
                  ? "bg-[#47765D] text-white shadow-subtle"
                  : "text-[#283B33]/80 hover:bg-[#DCE9DF]/40"
              }`}
            >
              <FileText className="w-4 h-4" />
              Recent Prescriptions
            </button>

            <button
              onClick={() => setActiveNav("explanations")}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-colors ${
                activeNav === "explanations"
                  ? "bg-[#47765D] text-white shadow-subtle"
                  : "text-[#283B33]/80 hover:bg-[#DCE9DF]/40"
              }`}
            >
              <BookOpen className="w-4 h-4" />
              Medical Explanations
            </button>

            <Link
              href="/patient"
              className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold text-[#283B33]/80 hover:bg-[#DCE9DF]/40 transition-colors"
            >
              <span className="flex items-center gap-3">
                <Mic className="w-4 h-4 text-[#47765D]" />
                Vernacular Voice AI
              </span>
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#DCE9DF] text-[#283B33] font-bold">
                Bhashini
              </span>
            </Link>

            <Link
              href="/provider/dashboard"
              className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold text-[#283B33]/80 hover:bg-[#DCE9DF]/40 transition-colors"
            >
              <span className="flex items-center gap-3">
                <Shield className="w-4 h-4 text-[#47765D]" />
                Provider Cockpit
              </span>
              <ExternalLink className="w-3 h-3 text-[#283B33]/40" />
            </Link>
          </nav>

          {/* Quick Action Box */}
          <div className="p-4 rounded-2xl bg-[#DCE9DF]/40 border border-[#283B33]/08 space-y-3">
            <div className="flex items-center gap-2">
              <UploadCloud className="w-4 h-4 text-[#47765D]" />
              <span className="text-xs font-bold text-[#283B33]">New Prescription?</span>
            </div>
            <p className="text-[11px] text-[#283B33]/70 leading-relaxed">
              Upload a handwritten slip or doctor note to generate schedules instantly.
            </p>
            <Link
              href="/patient"
              className="btn-primary text-xs py-2 w-full flex items-center justify-center gap-1.5 shadow-subtle"
            >
              Scan Prescription
            </Link>
          </div>
        </div>

        {/* Bottom Profile Info */}
        <div className="pt-4 border-t border-[#283B33]/10 flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-[#47765D] text-white flex items-center justify-center font-display font-bold text-sm shadow-subtle">
            RK
          </div>
          <div className="overflow-hidden">
            <p className="text-xs font-bold text-[#283B33] truncate">Ramesh Kumar</p>
            <p className="text-[11px] text-[#283B33]/60 truncate">+91 98765 43210</p>
          </div>
        </div>
      </aside>

      {/* MOBILE NAVBAR */}
      <div className="md:hidden flex items-center justify-between p-4 border-b border-[#283B33]/10 bg-[#FDFDFB] sticky top-0 z-30">
        <Link href="/" className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#47765D] text-white font-bold text-sm">
            C+
          </div>
          <span className="font-display font-bold text-base text-[#283B33]">ClearMed</span>
        </Link>
        <div className="flex items-center gap-2">
          <Link href="/patient" className="btn-primary text-xs px-3 py-1.5">
            + Scan
          </Link>
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-1.5 rounded-lg border border-[#283B33]/10 text-[#283B33]"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* MOBILE MENU DROPDOWN */}
      {mobileMenuOpen && (
        <div className="md:hidden border-b border-[#283B33]/10 bg-[#FDFDFB] p-4 space-y-2">
          <button
            onClick={() => {
              setActiveNav("overview");
              setMobileMenuOpen(false);
            }}
            className="w-full text-left px-3 py-2 text-xs font-semibold rounded-lg hover:bg-[#DCE9DF]/50"
          >
            Schedule &amp; Overview
          </button>
          <button
            onClick={() => {
              setActiveNav("prescriptions");
              setMobileMenuOpen(false);
            }}
            className="w-full text-left px-3 py-2 text-xs font-semibold rounded-lg hover:bg-[#DCE9DF]/50"
          >
            Recent Prescriptions
          </button>
          <button
            onClick={() => {
              setActiveNav("explanations");
              setMobileMenuOpen(false);
            }}
            className="w-full text-left px-3 py-2 text-xs font-semibold rounded-lg hover:bg-[#DCE9DF]/50"
          >
            Medical Explanations
          </button>
          <Link
            href="/patient"
            className="block px-3 py-2 text-xs font-semibold text-[#47765D]"
          >
            Open Prescription Scanner &amp; Voice AI →
          </Link>
        </div>
      )}

      {/* 2. MAIN CONTENT AREA */}
      <main className="flex-1 p-5 sm:p-8 max-w-5xl mx-auto w-full space-y-8">
        {/* Welcome Section */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-6 rounded-2xl bg-[#FDFDFB] border border-[#283B33]/10 shadow-card">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-[#47765D] text-white flex items-center justify-center font-display font-bold text-2xl shadow-subtle">
              RK
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-bold font-display text-[#283B33]">
                  Ramesh Kumar
                </h1>
                <Badge variant="secondary" className="text-xs">
                  Active WhatsApp Sync
                </Badge>
                <Badge variant="outline" className="text-[10px] text-[#283B33]/60">
                  Demo Patient Record
                </Badge>
              </div>
              <p className="text-xs text-[#283B33]/70 mt-1 flex flex-wrap items-center gap-3">
                <span className="flex items-center gap-1">
                  <Phone className="w-3 h-3 text-[#47765D]" /> +91 98765 43210
                </span>
                <span>•</span>
                <span>Language: <strong>Bhojpuri / Hindi</strong></span>
                <span>•</span>
                <span>Caregiver: <strong>Sunita Kumar (Daughter)</strong></span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 w-full sm:w-auto justify-end">
            <Link
              href="/patient"
              className="btn-primary text-xs px-4 py-2.5 flex items-center gap-1.5 shadow-subtle w-full sm:w-auto justify-center"
            >
              <UploadCloud className="w-4 h-4" />
              Upload Prescription
            </Link>
          </div>
        </div>

        {/* Adherence & Streak Metrics Banner */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="p-4 rounded-xl bg-[#FDFDFB] border border-[#283B33]/10 shadow-subtle space-y-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#283B33]/60">
              Adherence Rate
            </span>
            <div className="text-2xl font-display font-black text-[#47765D]">94%</div>
            <p className="text-[11px] text-[#283B33]/70">Verified past 30 days</p>
          </div>

          <div className="p-4 rounded-xl bg-[#FDFDFB] border border-[#283B33]/10 shadow-subtle space-y-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#283B33]/60">
              Active Streak
            </span>
            <div className="text-2xl font-display font-black text-[#C86D51] flex items-center gap-1">
              <Flame className="w-5 h-5 fill-[#C86D51]" /> 14 Days
            </div>
            <p className="text-[11px] text-[#283B33]/70">No missed doses</p>
          </div>

          <div className="p-4 rounded-xl bg-[#FDFDFB] border border-[#283B33]/10 shadow-subtle space-y-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#283B33]/60">
              Today&apos;s Progress
            </span>
            <div className="text-2xl font-display font-black text-[#283B33]">
              {takenCount} / {totalCount}
            </div>
            <p className="text-[11px] text-[#283B33]/70">Pills logged today</p>
          </div>

          <div className="p-4 rounded-xl bg-[#FDFDFB] border border-[#283B33]/10 shadow-subtle space-y-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#283B33]/60">
              Caregiver Escrow
            </span>
            <div className="text-2xl font-display font-black text-[#47765D] flex items-center gap-1">
              <CheckCircle2 className="w-5 h-5" /> Active
            </div>
            <p className="text-[11px] text-[#283B33]/70">90-min auto fallback</p>
          </div>
        </div>

        {/* VIEW: OVERVIEW / SCHEDULE (Default) */}
        {(activeNav === "overview" || activeNav === "prescriptions") && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold font-display text-[#283B33] flex items-center gap-2">
                  <Clock className="w-5 h-5 text-[#47765D]" />
                  Today&apos;s Medication Schedule
                </h2>
                <p className="text-xs text-[#283B33]/70 mt-0.5">
                  Confirm doses below or reply &ldquo;Taken&rdquo; on WhatsApp to log automatically.
                </p>
              </div>
              <span className="text-xs font-semibold text-[#47765D] bg-[#DCE9DF]/50 px-2.5 py-1 rounded-lg">
                {new Date().toLocaleDateString(undefined, {
                  weekday: "short",
                  month: "short",
                  day: "numeric",
                })}
              </span>
            </div>

            <DoseTimeline doses={doses} onMarkTaken={handleMarkTaken} />
          </div>
        )}

        {/* VIEW: RECENT PRESCRIPTIONS SECTION */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold font-display text-[#283B33] flex items-center gap-2">
              <FileText className="w-5 h-5 text-[#47765D]" />
              Recent Prescription Intelligence
            </h2>
            <Link
              href="/patient"
              className="text-xs text-[#47765D] font-semibold hover:underline flex items-center gap-1"
            >
              Scan New Document <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Card className="p-5 border border-[#283B33]/10 bg-[#FDFDFB] shadow-card space-y-3">
              <div className="flex items-start justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <Badge variant="secondary" className="text-xs font-semibold">
                      Parsed &amp; Scheduled
                    </Badge>
                    <span className="text-[11px] text-[#283B33]/60">Nov 10, 2026</span>
                  </div>
                  <h3 className="font-display font-bold text-base text-[#283B33] mt-2">
                    Outpatient Prescription #RX-4912
                  </h3>
                  <p className="text-xs text-[#283B33]/70 font-sans">
                    Dr. S. Mehta • Apex Multi-Specialty Clinic
                  </p>
                </div>
                <Badge variant="outline" className="text-xs font-semibold">
                  2 Medicines
                </Badge>
              </div>

              <div className="p-2.5 rounded-xl bg-[#F7F7F1] text-xs space-y-1 text-[#283B33]">
                <p>• Metformin 500mg (2× daily, 14 days)</p>
                <p>• Pantoprazole 40mg (1× daily, 14 days)</p>
              </div>

              <div className="flex items-center justify-between pt-1 text-xs">
                <span className="text-[#47765D] font-semibold flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" /> WhatsApp Alerts Active
                </span>
                <button
                  onClick={() => setActiveNav("explanations")}
                  className="text-xs text-[#47765D] font-semibold hover:underline"
                >
                  View Explanations →
                </button>
              </div>
            </Card>

            {/* Quick Access to Vernacular Voice Assistant */}
            <Card className="p-5 border border-[#283B33]/10 bg-[#DCE9DF]/30 shadow-card flex flex-col justify-between space-y-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-[#47765D]">
                    <Mic className="w-5 h-5" />
                    <CardTitle className="text-base font-bold text-[#283B33]">
                      Vernacular Voice Assistant
                    </CardTitle>
                  </div>
                  <Badge variant="secondary" className="text-xs">
                    Bhashini ULCA
                  </Badge>
                </div>
                <p className="text-xs text-[#283B33]/80 leading-relaxed font-sans">
                  Have questions about dose timings, food restrictions, or symptoms? Speak naturally in Bhojpuri, Hindi, Tamil, or your dialect.
                </p>
              </div>

              <div className="pt-2">
                <Link
                  href="/patient"
                  className="btn-secondary text-xs py-2 w-full flex items-center justify-center gap-1.5"
                >
                  <Mic className="w-3.5 h-3.5 text-[#47765D]" />
                  Launch Voice Recorder
                </Link>
              </div>
            </Card>
          </div>
        </div>

        {/* MEDICAL EXPLANATION SECTION (Dedicated cards for verified prescriptions) */}
        <div className="space-y-4 pt-4 border-t border-[#283B33]/10">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-bold font-display text-[#283B33] flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-[#47765D]" />
                Medical Explanations (Document Grounded)
              </h2>
              <p className="text-xs text-[#283B33]/70 mt-0.5">
                Plain-language breakdown of doctor instructions with English and Hindi toggles.
              </p>
            </div>
            <Badge variant="outline" className="text-xs font-semibold">
              Grounded from Prescription
            </Badge>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {DEMO_ACTIVE_MEDICATIONS.map((med, idx) => (
              <MedicalExplanationCard key={idx} medication={med} isDemo={true} />
            ))}
          </div>
        </div>

        {/* Caregiver & Safety Escrow Info */}
        <div className="p-5 rounded-2xl bg-[#FDFDFB] border border-[#283B33]/10 shadow-card flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <HeartHandshake className="w-8 h-8 text-[#47765D] flex-shrink-0" />
            <div>
              <h3 className="font-display font-bold text-sm text-[#283B33]">
                Caregiver Escalation Escrow Active
              </h3>
              <p className="text-xs text-[#283B33]/70 mt-0.5">
                If a dose is overdue by more than 90 minutes, Sunita Kumar (+91 98111 22334) will receive an automated WhatsApp check-in.
              </p>
            </div>
          </div>
          <Link
            href="/provider/dashboard"
            className="text-xs font-semibold text-[#47765D] hover:underline whitespace-nowrap"
          >
            Clinician Dashboard →
          </Link>
        </div>
      </main>
    </div>
  );
}
