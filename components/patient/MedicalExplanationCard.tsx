"use client";

import React, { useState } from "react";
import { ParsedPrescriptionMedication } from "@/lib/types";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Pill, Clock, Info, AlertTriangle } from "lucide-react";

interface MedicalExplanationCardProps {
  medication: ParsedPrescriptionMedication;
  isDemo?: boolean;
}

export function MedicalExplanationCard({
  medication,
  isDemo = false,
}: MedicalExplanationCardProps) {
  const [lang, setLang] = useState<"en" | "hi">("en");

  // Format timings into readable text
  const timingLabels =
    medication.timings && medication.timings.length > 0
      ? medication.timings.map((t) => t.label).join(", ")
      : "As directed by physician";

  // Translate timing labels to Hindi if selected
  const timingLabelsHi =
    medication.timings && medication.timings.length > 0
      ? medication.timings
          .map((t) => {
            if (t.label === "Morning") return "सुबह";
            if (t.label === "Afternoon") return "दोपहर";
            if (t.label === "Evening") return "शाम";
            if (t.label === "Night") return "रात";
            return t.label;
          })
          .join(", ")
      : "डॉक्टर के निर्देशानुसार";

  return (
    <Card className="border border-[#283B33]/10 bg-[#FDFDFB] text-[#283B33] shadow-card overflow-hidden transition-all hover:border-[#47765D]/30">
      {/* Header bar */}
      <div className="bg-[#DCE9DF]/40 border-b border-[#283B33]/08 px-5 py-3.5 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-[#47765D] text-white flex items-center justify-center shadow-subtle">
            <Pill className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h4 className="font-display font-bold text-base text-[#283B33] leading-tight">
                {medication.name}
              </h4>
              {isDemo && (
                <Badge variant="outline" className="text-[10px] py-0 px-1.5 text-[#283B33]/60">
                  Demo
                </Badge>
              )}
            </div>
            {medication.genericName && (
              <p className="text-xs text-[#283B33]/70 font-sans">
                Generic: <span className="font-medium text-[#283B33]">{medication.genericName}</span>
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Language Selector */}
          <div className="inline-flex rounded-lg border border-[#283B33]/15 bg-white p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setLang("en")}
              className={`px-2 py-0.5 rounded-md font-medium transition-colors ${
                lang === "en"
                  ? "bg-[#47765D] text-white"
                  : "text-[#283B33]/70 hover:text-[#283B33]"
              }`}
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => setLang("hi")}
              className={`px-2 py-0.5 rounded-md font-medium transition-colors ${
                lang === "hi"
                  ? "bg-[#47765D] text-white"
                  : "text-[#283B33]/70 hover:text-[#283B33]"
              }`}
            >
              हिन्दी
            </button>
          </div>

          <Badge variant="gold" className="text-xs font-semibold">
            {medication.dosage}
          </Badge>
        </div>
      </div>

      <CardContent className="p-5 space-y-4 font-sans text-sm">
        {/* Prescribed Schedule Summary */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 p-3.5 rounded-xl bg-[#F7F7F1] border border-[#283B33]/08">
          <div>
            <span className="text-[10px] uppercase font-bold tracking-wider text-[#283B33]/60 block">
              {lang === "en" ? "Frequency" : "आवृत्ति"}
            </span>
            <span className="text-xs font-semibold text-[#283B33] flex items-center gap-1 mt-0.5">
              <Clock className="w-3.5 h-3.5 text-[#47765D]" />
              {medication.frequencyPerDay}× {lang === "en" ? "Daily" : "प्रतिदिन"}
            </span>
          </div>

          <div>
            <span className="text-[10px] uppercase font-bold tracking-wider text-[#283B33]/60 block">
              {lang === "en" ? "Duration" : "अवधि"}
            </span>
            <span className="text-xs font-semibold text-[#283B33] mt-0.5 block">
              {medication.durationDays} {lang === "en" ? "Days" : "दिन"}
            </span>
          </div>

          <div className="col-span-2 sm:col-span-1">
            <span className="text-[10px] uppercase font-bold tracking-wider text-[#283B33]/60 block">
              {lang === "en" ? "Timing" : "समय"}
            </span>
            <span className="text-xs font-semibold text-[#47765D] mt-0.5 block truncate">
              {lang === "en" ? timingLabels : timingLabelsHi}
            </span>
          </div>
        </div>

        {/* Doctor's Documented Instructions */}
        {medication.instructions && (
          <div className="space-y-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#283B33]/70">
              {lang === "en" ? "Prescribed Doctor Instruction" : "डॉक्टर का मूल निर्देश"}
            </span>
            <div className="p-3 rounded-xl bg-[#DCE9DF]/30 border border-[#283B33]/08 text-xs italic text-[#283B33]">
              &ldquo;{medication.instructions}&rdquo;
            </div>
          </div>
        )}

        {/* Plain Language Explanation of the Documented Instruction */}
        <div className="space-y-1.5 p-3.5 rounded-xl bg-white border border-[#283B33]/10">
          <div className="flex items-center gap-1.5 text-xs font-bold text-[#47765D]">
            <Info className="w-3.5 h-3.5" />
            <span>
              {lang === "en"
                ? "Plain-Language Instruction Breakdown"
                : "सरल भाषा में निर्देश का अर्थ"}
            </span>
          </div>
          <p className="text-xs leading-relaxed text-[#283B33]/85">
            {lang === "en" ? (
              <>
                Take <strong>{medication.dosage}</strong> of <strong>{medication.name}</strong>{" "}
                <strong>{medication.frequencyPerDay} time{medication.frequencyPerDay > 1 ? "s" : ""} a day</strong>{" "}
                ({timingLabels.toLowerCase()}) for a total duration of <strong>{medication.durationDays} days</strong>.{" "}
                {medication.instructions ? `Follow the doctor's note to "${medication.instructions}".` : "Take with water as directed."}
              </>
            ) : (
              <>
                <strong>{medication.name}</strong> की <strong>{medication.dosage}</strong> खुराक{" "}
                दिन में <strong>{medication.frequencyPerDay} बार</strong> ({timingLabelsHi}) लें। यह दवा कुल{" "}
                <strong>{medication.durationDays} दिनों</strong> तक लेनी है।{" "}
                {medication.instructions ? `डॉक्टर के निर्देश: "${medication.instructions}"।` : "पानी के साथ निर्देशानुसार लें।"}
              </>
            )}
          </p>
        </div>

        {/* Honest Guardrail on Unverified Clinical Details */}
        <div className="flex items-start gap-2 p-2.5 rounded-lg bg-[#EFEFE8]/50 border border-[#283B33]/08 text-[11px] text-[#283B33]/65">
          <AlertTriangle className="w-3.5 h-3.5 text-[#B8973E] flex-shrink-0 mt-0.5" />
          <p>
            <strong>Clinical Boundary:</strong> Indications, contraindications, and drug interactions are not fabricated and require verified physician review.
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
