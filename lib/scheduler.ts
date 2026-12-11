/**
 * ClearMed Medication & Dose Scheduling Utilities
 */

import { MedicationTiming } from "./types";

export interface GeneratedDoseSlot {
  scheduledAt: Date;
  label: string;
}

/**
 * Calculates dose dates and times across the prescribed duration
 */
export function generateDoseSlots(
  startDate: Date,
  durationDays: number,
  timings: MedicationTiming[]
): GeneratedDoseSlot[] {
  const slots: GeneratedDoseSlot[] = [];

  for (let day = 0; day < durationDays; day++) {
    for (const timing of timings) {
      const doseTime = new Date(startDate);
      doseTime.setDate(doseTime.getDate() + day);
      doseTime.setHours(timing.hour, timing.minute, 0, 0);

      slots.push({
        scheduledAt: doseTime,
        label: timing.label,
      });
    }
  }

  // Sort chronologically
  return slots.sort((a, b) => a.scheduledAt.getTime() - b.scheduledAt.getTime());
}
