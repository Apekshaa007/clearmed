// ClearMed Supabase Edge Function: Automated WhatsApp Dose Reminder Dispatcher
// Triggered by pg_cron or HTTP webhook every 5 minutes

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

interface DoseReminderRecord {
  id: string;
  scheduled_at: string;
  reminder_sent_at: string | null;
  status: string;
  medication: {
    name: string;
    dosage: string;
    prescription: {
      patient: {
        id: string;
        name: string;
        phone_whatsapp: string;
        language_code: string;
      };
    };
  };
}

serve(async (req: Request) => {
  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL") || "";
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
    const twilioAccountSid = Deno.env.get("TWILIO_ACCOUNT_SID") || "";
    const twilioAuthToken = Deno.env.get("TWILIO_AUTH_TOKEN") || "";
    const twilioFromNumber = Deno.env.get("TWILIO_WHATSAPP_NUMBER") || "";

    if (!supabaseUrl || !supabaseServiceKey) {
      return new Response(JSON.stringify({ error: "Missing Supabase configuration" }), {
        status: 500,
        headers: { "Content-Type": "application/json" },
      });
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const now = new Date();
    const tenMinutesAhead = new Date(now.getTime() + 10 * 60 * 1000);
    const thirtyMinutesAgo = new Date(now.getTime() - 30 * 60 * 1000);

    // Query pending doses within the upcoming 10-minute window that haven't been alerted recently
    const { data: doses, error } = await supabase
      .from("doses")
      .select(`
        id,
        scheduled_at,
        reminder_sent_at,
        status,
        medication:medications!inner (
          name,
          dosage,
          prescription:prescriptions!inner (
            patient:patients!inner (
              id,
              name,
              phone_whatsapp,
              language_code
            )
          )
        )
      `)
      .eq("status", "pending")
      .gte("scheduled_at", now.toISOString())
      .lte("scheduled_at", tenMinutesAhead.toISOString());

    if (error) {
      throw error;
    }

    const records = (doses || []) as unknown as DoseReminderRecord[];
    const dispatchResults: Array<{ doseId: string; status: string; recipient?: string }> = [];

    for (const dose of records) {
      // Skip if reminder was already sent in the last 30 minutes
      if (dose.reminder_sent_at) {
        const lastSent = new Date(dose.reminder_sent_at);
        if (lastSent > thirtyMinutesAgo) {
          continue;
        }
      }

      const patient = dose.medication.prescription.patient;
      const medicationName = dose.medication.name;
      const dosage = dose.medication.dosage;
      const hour = now.getHours();
      const timeEmoji = hour < 12 ? "☀️" : hour < 17 ? "🌤" : "🌙";

      // Multilingual reminder template
      const lang = patient.language_code || "hi";
      let bodyText = "";
      if (lang === "hi") {
        bodyText = `${timeEmoji} नमस्ते ${patient.name}! ClearMed का अनुस्मारक: कृपया अपनी दवा ${medicationName} (${dosage}) पानी के साथ लें और उत्तर में "लिया" या फोटो भेजें।`;
      } else if (lang === "bho") {
        bodyText = `${timeEmoji} प्रनाम ${patient.name}! ClearMed इयाद दिलावत बा: आपन दवाई ${medicationName} (${dosage}) खा लीं आउर "खा लीली" लिख के भेजीं।`;
      } else if (lang === "ta") {
        bodyText = `${timeEmoji} வணக்கம் ${patient.name}! ClearMed நினைவூட்டல்: தயவுசெய்து உங்கள் மருந்து ${medicationName} (${dosage}) உட்கொள்ளவும். எடுத்துக்கொண்ட பிறகு 'Taken' என பதிலளிக்கவும்.`;
      } else {
        bodyText = `${timeEmoji} Hello ${patient.name}! ClearMed Reminder: Please take your scheduled dose of ${medicationName} (${dosage}). Reply with "Taken" or send a verification photo once taken.`;
      }

      // Send via Twilio WhatsApp API
      let cleanPhone = patient.phone_whatsapp.replace(/[^\d+]/g, "");
      if (!cleanPhone.startsWith("+")) cleanPhone = `+${cleanPhone}`;
      const to = `whatsapp:${cleanPhone}`;

      let from = twilioFromNumber.startsWith("whatsapp:")
        ? twilioFromNumber
        : `whatsapp:${twilioFromNumber}`;

      if (twilioAccountSid && twilioAuthToken && twilioFromNumber) {
        const twilioUrl = `https://api.twilio.com/2010-04-01/Accounts/${twilioAccountSid}/Messages.json`;
        const twilioParams = new URLSearchParams();
        twilioParams.append("From", from);
        twilioParams.append("To", to);
        twilioParams.append("Body", bodyText);

        const twilioResp = await fetch(twilioUrl, {
          method: "POST",
          headers: {
            "Content-Type": "application/x-www-form-urlencoded",
            Authorization: `Basic ${btoa(`${twilioAccountSid}:${twilioAuthToken}`)}`,
          },
          body: twilioParams.toString(),
        });

        if (twilioResp.ok) {
          // Update reminder_sent_at
          await supabase
            .from("doses")
            .update({ reminder_sent_at: now.toISOString() })
            .eq("id", dose.id);

          dispatchResults.push({
            doseId: dose.id,
            status: "sent",
            recipient: patient.phone_whatsapp,
          });
        } else {
          dispatchResults.push({
            doseId: dose.id,
            status: `failed_twilio_${twilioResp.status}`,
          });
        }
      } else {
        // Mock execution for local testing
        await supabase
          .from("doses")
          .update({ reminder_sent_at: now.toISOString() })
          .eq("id", dose.id);

        dispatchResults.push({
          doseId: dose.id,
          status: "simulated_sent",
          recipient: patient.phone_whatsapp,
        });
      }
    }

    return new Response(
      JSON.stringify({
        success: true,
        processedCount: dispatchResults.length,
        dispatches: dispatchResults,
      }),
      {
        headers: { "Content-Type": "application/json" },
        status: 200,
      }
    );
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Unknown error in send-reminders";
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
});
