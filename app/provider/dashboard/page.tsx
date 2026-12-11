"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Search,
  Filter,
  Send,
  UserCheck,
  AlertTriangle,
  FileText,
  Activity,
  PlusCircle,
  ExternalLink,
} from "lucide-react";
import { AdherenceChart } from "@/components/provider/AdherenceChart";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface MonitoredPatient {
  id: string;
  name: string;
  phone: string;
  language: string;
  dialectCode: string;
  regimen: string;
  adherenceRate: number;
  missedCount: number;
  lastActive: string;
  status: "adherent" | "warning" | "escalated";
}

const PATIENTS_DATA: MonitoredPatient[] = [
  {
    id: "p1",
    name: "Ramesh Kumar",
    phone: "+91 98765 43210",
    language: "Bhojpuri / Hindi",
    dialectCode: "bho",
    regimen: "Metformin 500mg, Pantoprazole 40mg",
    adherenceRate: 94,
    missedCount: 1,
    lastActive: "14 mins ago",
    status: "adherent",
  },
  {
    id: "p2",
    name: "Kavitha Sundaram",
    phone: "+91 94441 55678",
    language: "Tamil",
    dialectCode: "ta",
    regimen: "Amlodipine 5mg, Telmisartan 40mg",
    adherenceRate: 72,
    missedCount: 4,
    lastActive: "2 hours ago",
    status: "warning",
  },
  {
    id: "p3",
    name: "Anand Bihari",
    phone: "+91 91234 56789",
    language: "Maithili",
    dialectCode: "mai",
    regimen: "Atorvastatin 20mg, Aspirin 75mg",
    adherenceRate: 58,
    missedCount: 6,
    lastActive: "Yesterday",
    status: "escalated",
  },
  {
    id: "p4",
    name: "Meenakshi Devi",
    phone: "+91 98200 12345",
    language: "Hindi",
    dialectCode: "hi",
    regimen: "Levothyroxine 50mcg",
    adherenceRate: 98,
    missedCount: 0,
    lastActive: "35 mins ago",
    status: "adherent",
  },
  {
    id: "p5",
    name: "Subrata Roy",
    phone: "+91 93300 98765",
    language: "Bengali",
    dialectCode: "bn",
    regimen: "Losartan 50mg, Rosuvastatin 10mg",
    adherenceRate: 88,
    missedCount: 2,
    lastActive: "1 hour ago",
    status: "adherent",
  },
];

export default function ProviderDashboardPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedDialect, setSelectedDialect] = useState("all");
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const filteredPatients = PATIENTS_DATA.filter((patient) => {
    const matchesSearch =
      patient.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      patient.phone.includes(searchQuery) ||
      patient.regimen.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesDialect =
      selectedDialect === "all" || patient.dialectCode === selectedDialect;

    return matchesSearch && matchesDialect;
  });

  const triggerNudge = (patientName: string) => {
    setToastMessage(`Adherence check dispatched via WhatsApp to ${patientName}`);
    setTimeout(() => setToastMessage(null), 3000);
  };

  return (
    <div className="min-h-screen bg-[#fcfdfa] flex flex-col">
      {/* Toast Alert */}
      {toastMessage && (
        <div className="fixed top-5 right-5 z-50 bg-[#2d6a4f] text-white text-xs px-4 py-3 rounded-xl shadow-xl flex items-center gap-2 animate-bounce">
          <Send className="w-4 h-4 text-[#52b788]" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Provider Header */}
      <header className="border-b border-emerald-950/10 bg-white/80 backdrop-blur-md sticky top-0 z-30">
        <div className="max-w-7xl mx-auto flex h-16 items-center justify-between px-6 lg:px-8">
          <div className="flex items-center gap-4">
            <Link
              href="/"
              className="flex items-center gap-1.5 text-xs font-semibold text-emerald-900/70 hover:text-emerald-950 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" /> Home
            </Link>
            <div className="h-4 w-px bg-emerald-200" />
            <span className="font-display font-bold text-lg text-emerald-950 flex items-center gap-2">
              <Activity className="w-5 h-5 text-[#2d6a4f]" />
              ClearMed Clinician Adherence Cockpit
            </span>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/patient"
              className="btn-primary text-xs px-3.5 py-1.5 flex items-center gap-1.5 rounded-lg"
            >
              <PlusCircle className="w-3.5 h-3.5" />
              Onboard Patient Rx
            </Link>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 max-w-7xl mx-auto w-full px-6 py-8 space-y-8">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold font-display text-emerald-950">
            Outpatient Population Adherence & Escalations
          </h1>
          <p className="text-xs sm:text-sm text-emerald-900/70 mt-1">
            Real-time telemetry synchronized via Twilio WhatsApp webhooks and Supabase edge jobs.
          </p>
        </div>

        {/* Analytics Charts */}
        <AdherenceChart />

        {/* Patient Directory */}
        <Card className="border-emerald-950/10 bg-white shadow-sm overflow-hidden">
          <CardHeader className="p-6 border-b border-emerald-50 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <CardTitle className="text-lg font-bold text-emerald-950">
                Patient Cohort Monitoring ({filteredPatients.length})
              </CardTitle>
              <p className="text-xs text-emerald-900/60 mt-0.5">
                Automated vernacular messaging logs and caregiver alerts
              </p>
            </div>

            {/* Filters */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <div className="relative">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-emerald-900/40" />
                <Input
                  placeholder="Search patient, drug, phone..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9 h-9 text-xs w-full sm:w-64"
                />
              </div>

              <select
                value={selectedDialect}
                onChange={(e) => setSelectedDialect(e.target.value)}
                className="h-9 px-3 rounded-xl border border-emerald-950/20 text-xs bg-white text-emerald-950 focus:outline-none focus:ring-2 focus:ring-[#2d6a4f]"
              >
                <option value="all">All Dialects</option>
                <option value="bho">Bhojpuri (bho)</option>
                <option value="hi">Hindi (hi)</option>
                <option value="ta">Tamil (ta)</option>
                <option value="mai">Maithili (mai)</option>
                <option value="bn">Bengali (bn)</option>
              </select>
            </div>
          </CardHeader>

          <CardContent className="p-0 overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-emerald-50/50 border-b border-emerald-100 text-emerald-900/70 font-semibold uppercase tracking-wider">
                  <th className="py-3.5 px-6">Patient Name</th>
                  <th className="py-3.5 px-4">WhatsApp Phone</th>
                  <th className="py-3.5 px-4">Language / Dialect</th>
                  <th className="py-3.5 px-4">Active Regimen</th>
                  <th className="py-3.5 px-4 text-center">Adherence</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-emerald-50">
                {filteredPatients.map((patient) => (
                  <tr
                    key={patient.id}
                    className="hover:bg-emerald-50/40 transition-colors"
                  >
                    <td className="py-4 px-6 font-semibold text-emerald-950 flex items-center gap-2">
                      <span className="w-7 h-7 rounded-full bg-emerald-100 text-[#2d6a4f] flex items-center justify-center font-bold text-xs">
                        {patient.name.charAt(0)}
                      </span>
                      {patient.name}
                    </td>
                    <td className="py-4 px-4 font-mono text-emerald-900/80">
                      {patient.phone}
                    </td>
                    <td className="py-4 px-4">
                      <Badge variant="outline" className="text-[11px]">
                        🗣 {patient.language}
                      </Badge>
                    </td>
                    <td className="py-4 px-4 text-emerald-950 font-medium max-w-xs truncate">
                      {patient.regimen}
                    </td>
                    <td className="py-4 px-4 text-center">
                      <div className="inline-flex flex-col items-center">
                        <span className="font-bold font-mono text-emerald-950">
                          {patient.adherenceRate}%
                        </span>
                        <div className="w-16 h-1.5 bg-emerald-100 rounded-full mt-1 overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              patient.adherenceRate >= 85
                                ? "bg-[#52b788]"
                                : patient.adherenceRate >= 70
                                ? "bg-amber-400"
                                : "bg-red-500"
                            }`}
                            style={{ width: `${patient.adherenceRate}%` }}
                          />
                        </div>
                      </div>
                    </td>
                    <td className="py-4 px-4">
                      {patient.status === "adherent" && (
                        <Badge className="bg-[#52b788]/20 text-[#1e583c] border-[#52b788]/30">
                          Adherent
                        </Badge>
                      )}
                      {patient.status === "warning" && (
                        <Badge variant="gold">
                          Dose Due
                        </Badge>
                      )}
                      {patient.status === "escalated" && (
                        <Badge variant="warm" className="flex items-center gap-1">
                          <AlertTriangle className="w-3 h-3" /> Escalated
                        </Badge>
                      )}
                    </td>
                    <td className="py-4 px-6 text-right space-x-2 whitespace-nowrap">
                      <button
                        onClick={() => triggerNudge(patient.name)}
                        className="p-1.5 text-xs text-[#2d6a4f] hover:bg-emerald-50 rounded-lg transition-colors border border-emerald-200 inline-flex items-center gap-1"
                        title="Send manual WhatsApp check-in"
                      >
                        <Send className="w-3 h-3" /> Nudge
                      </button>
                      <Link
                        href="/patient/dashboard"
                        className="p-1.5 text-xs text-emerald-800 hover:bg-emerald-50 rounded-lg transition-colors border border-emerald-200 inline-flex items-center gap-1"
                        title="Inspect Patient Timeline"
                      >
                        <ExternalLink className="w-3 h-3" /> View
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
