"use client";

import React from "react";
import { CheckCircle2, Clock, AlertTriangle, ShieldAlert, Camera, Pill } from "lucide-react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dose, DoseStatus } from "@/lib/types";

export interface DoseTimelineProps {
  doses: Dose[];
  onMarkTaken?: (doseId: string) => void;
}

export function DoseTimeline({ doses, onMarkTaken }: DoseTimelineProps) {
  const getStatusBadge = (status: DoseStatus) => {
    switch (status) {
      case "taken":
        return (
          <Badge className="bg-[#52b788]/20 text-[#1e583c] border-[#52b788]/40 flex items-center gap-1">
            <CheckCircle2 className="w-3 h-3 text-[#2d6a4f]" /> Taken
          </Badge>
        );
      case "pending":
        return (
          <Badge className="bg-amber-100 text-amber-800 border-amber-300 flex items-center gap-1">
            <Clock className="w-3 h-3" /> Upcoming
          </Badge>
        );
      case "missed":
        return (
          <Badge className="bg-red-100 text-red-800 border-red-300 flex items-center gap-1">
            <AlertTriangle className="w-3 h-3" /> Missed
          </Badge>
        );
      case "escalated":
        return (
          <Badge className="bg-rose-600 text-white border-rose-700 flex items-center gap-1">
            <ShieldAlert className="w-3 h-3" /> Escalated
          </Badge>
        );
    }
  };

  if (!doses || doses.length === 0) {
    return (
      <Card className="p-8 text-center border-dashed border-emerald-950/20">
        <Pill className="w-10 h-10 text-emerald-800/40 mx-auto mb-2" />
        <p className="text-sm font-medium text-emerald-950/70">
          No scheduled doses found for today. Upload a prescription to start adherence tracking.
        </p>
      </Card>
    );
  }

  return (
    <div className="relative pl-6 space-y-6 before:absolute before:left-2.5 before:top-3 before:bottom-3 before:w-0.5 before:bg-emerald-200">
      {doses.map((dose) => {
        const scheduledTime = new Date(dose.scheduled_at);
        const timeFormatted = scheduledTime.toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        });

        const isTaken = dose.status === "taken";
        const isMissed = dose.status === "missed";
        const isEscalated = dose.status === "escalated";

        const dotColor = isTaken
          ? "bg-[#52b788] ring-4 ring-emerald-100"
          : isMissed || isEscalated
          ? "bg-red-500 ring-4 ring-red-100"
          : "bg-amber-400 ring-4 ring-amber-100";

        return (
          <div key={dose.id} className="relative group">
            {/* Timeline Dot */}
            <div
              className={`absolute -left-6 top-4 h-3.5 w-3.5 rounded-full transition-transform group-hover:scale-125 ${dotColor}`}
            />

            <Card className="p-4 border-emerald-950/10 shadow-sm hover:shadow-md transition-all">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-xl bg-emerald-50 text-[#2d6a4f]">
                    <Clock className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-sm font-bold text-emerald-950">
                        {timeFormatted}
                      </span>
                      {getStatusBadge(dose.status)}
                    </div>
                    <p className="text-sm font-bold text-emerald-900 mt-0.5">
                      {dose.medication?.name || "Prescribed Medication"}{" "}
                      <span className="text-xs font-normal text-emerald-800/70">
                        ({dose.medication?.dosage || "Standard Dose"})
                      </span>
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 self-end sm:self-center">
                  {dose.photo_url && (
                    <a
                      href={dose.photo_url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-xs text-[#2d6a4f] hover:underline bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200"
                    >
                      <Camera className="w-3.5 h-3.5" /> Photo Verified
                    </a>
                  )}

                  {dose.status === "pending" && onMarkTaken && (
                    <button
                      onClick={() => onMarkTaken(dose.id)}
                      className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-[#2d6a4f] text-white hover:bg-[#52b788] transition-colors"
                    >
                      Mark as Taken
                    </button>
                  )}
                </div>
              </div>
            </Card>
          </div>
        );
      })}
    </div>
  );
}
