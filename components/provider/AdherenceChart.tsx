"use client";

import React from "react";
import { TrendingUp, Users, AlertTriangle, CheckCircle, ShieldCheck } from "lucide-react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

interface DayAdherence {
  day: string;
  adherenceRate: number; // 0 to 100
  takenCount: number;
  missedCount: number;
}

const WEEKLY_DATA: DayAdherence[] = [
  { day: "Mon", adherenceRate: 94, takenCount: 47, missedCount: 3 },
  { day: "Tue", adherenceRate: 88, takenCount: 44, missedCount: 6 },
  { day: "Wed", adherenceRate: 92, takenCount: 46, missedCount: 4 },
  { day: "Thu", adherenceRate: 96, takenCount: 48, missedCount: 2 },
  { day: "Fri", adherenceRate: 85, takenCount: 42, missedCount: 7 },
  { day: "Sat", adherenceRate: 78, takenCount: 39, missedCount: 11 },
  { day: "Sun", adherenceRate: 89, takenCount: 45, missedCount: 5 },
];

export function AdherenceChart() {
  return (
    <div className="space-y-6">
      {/* Metric Cards Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-5 border-emerald-950/10 bg-white">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-emerald-800/70">
              Adherence Rate
            </span>
            <TrendingUp className="w-4 h-4 text-[#2d6a4f]" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-emerald-950 font-display">
              88.9%
            </span>
            <Badge variant="secondary" className="text-xs">
              +4.2% vs last wk
            </Badge>
          </div>
          <p className="mt-1 text-xs text-emerald-900/60">
            Across 142 enrolled patients
          </p>
        </Card>

        <Card className="p-5 border-emerald-950/10 bg-white">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-emerald-800/70">
              Active Monitored
            </span>
            <Users className="w-4 h-4 text-[#52b788]" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-emerald-950 font-display">
              142
            </span>
            <span className="text-xs text-emerald-700">patients</span>
          </div>
          <p className="mt-1 text-xs text-emerald-900/60">
            WhatsApp automated channel
          </p>
        </Card>

        <Card className="p-5 border-emerald-950/10 bg-white">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-emerald-800/70">
              Escalations Sent
            </span>
            <AlertTriangle className="w-4 h-4 text-[#e07a5f]" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-[#e07a5f] font-display">
              8
            </span>
            <Badge variant="warm" className="text-xs">
              Caregivers alerted
            </Badge>
          </div>
          <p className="mt-1 text-xs text-emerald-900/60">
            Doses overdue &gt; 90 minutes
          </p>
        </Card>

        <Card className="p-5 border-emerald-950/10 bg-white">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-emerald-800/70">
              Photo Verified
            </span>
            <ShieldCheck className="w-4 h-4 text-[#c9a84c]" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-emerald-950 font-display">
              74.1%
            </span>
            <Badge variant="gold" className="text-xs">
              High confidence
            </Badge>
          </div>
          <p className="mt-1 text-xs text-emerald-900/60">
            Visual pill verification
          </p>
        </Card>
      </div>

      {/* Weekly Cohort Adherence Bar Chart */}
      <Card className="p-6 border-emerald-950/10 bg-white">
        <CardHeader className="p-0 pb-6 flex flex-row items-center justify-between">
          <div>
            <CardTitle className="text-lg font-bold text-emerald-950">
              7-Day Cohort Compliance & Missed Doses
            </CardTitle>
            <p className="text-xs text-emerald-900/70 mt-0.5">
              Real-time synchronization via Twilio WhatsApp webhooks
            </p>
          </div>
          <div className="flex items-center gap-3 text-xs">
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-sm bg-[#2d6a4f]" />
              <span>Taken</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-sm bg-[#e07a5f]" />
              <span>Missed</span>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="h-64 flex items-end justify-between gap-2 pt-6">
            {WEEKLY_DATA.map((item, index) => (
              <div
                key={index}
                className="flex-1 flex flex-col items-center gap-2 h-full justify-end"
              >
                <span className="text-xs font-mono font-bold text-emerald-950">
                  {item.adherenceRate}%
                </span>
                <div className="w-full max-w-[48px] bg-emerald-100 rounded-t-xl overflow-hidden flex flex-col-reverse h-44">
                  <div
                    className="w-full bg-[#2d6a4f] transition-all duration-500 rounded-t-md"
                    style={{ height: `${item.adherenceRate}%` }}
                  />
                  <div
                    className="w-full bg-[#e07a5f] transition-all duration-500"
                    style={{ height: `${100 - item.adherenceRate}%` }}
                  />
                </div>
                <span className="text-xs font-medium text-emerald-900/80">
                  {item.day}
                </span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
