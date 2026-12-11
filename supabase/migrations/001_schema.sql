-- ============================================================================
-- ClearMed Core Database Schema & Policies
-- Multi-dialect medical communication and WhatsApp adherence tracking
-- ============================================================================

-- Extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "pg_cron";

-- ----------------------------------------------------------------------------
-- 1. Patients Table
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.patients (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    phone_whatsapp TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    language_code TEXT NOT NULL DEFAULT 'hi',
    dialect_code TEXT,
    caregiver_phone TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_patients_phone ON public.patients (phone_whatsapp);
CREATE INDEX IF NOT EXISTS idx_patients_language ON public.patients (language_code);

-- ----------------------------------------------------------------------------
-- 2. Prescriptions Table
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.prescriptions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    patient_id UUID NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
    raw_text TEXT,
    parsed_json JSONB,
    image_url TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_prescriptions_patient_id ON public.prescriptions (patient_id);

-- ----------------------------------------------------------------------------
-- 3. Medications Table
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.medications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    prescription_id UUID NOT NULL REFERENCES public.prescriptions(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    generic_name TEXT,
    dosage TEXT NOT NULL,
    frequency_per_day INT NOT NULL DEFAULT 1,
    duration_days INT NOT NULL DEFAULT 7,
    start_date DATE NOT NULL DEFAULT CURRENT_DATE,
    timings JSONB NOT NULL DEFAULT '[]'::jsonb, -- Array of { hour: number, minute: number, label: string }
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_medications_prescription_id ON public.medications (prescription_id);

-- ----------------------------------------------------------------------------
-- 4. Doses Table
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.doses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    medication_id UUID NOT NULL REFERENCES public.medications(id) ON DELETE CASCADE,
    scheduled_at TIMESTAMPTZ NOT NULL,
    taken_at TIMESTAMPTZ,
    photo_url TEXT,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'taken', 'missed', 'escalated')),
    reminder_sent_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_doses_scheduled_status ON public.doses (scheduled_at, status);
CREATE INDEX IF NOT EXISTS idx_doses_medication_id ON public.doses (medication_id);
CREATE INDEX IF NOT EXISTS idx_doses_reminder_sent ON public.doses (reminder_sent_at);

-- ----------------------------------------------------------------------------
-- 5. Escalations Table
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.escalations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    dose_id UUID NOT NULL REFERENCES public.doses(id) ON DELETE CASCADE,
    caregiver_notified_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    message_sent TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_escalations_dose_id ON public.escalations (dose_id);

-- ----------------------------------------------------------------------------
-- 6. Voice Interactions Table
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.voice_interactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    patient_id UUID NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
    audio_url TEXT,
    detected_language TEXT NOT NULL,
    transcript_original TEXT NOT NULL,
    transcript_english TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_voice_interactions_patient ON public.voice_interactions (patient_id);

-- ----------------------------------------------------------------------------
-- Row Level Security (RLS) Policies
-- ----------------------------------------------------------------------------
ALTER TABLE public.patients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.prescriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.medications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.doses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.escalations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.voice_interactions ENABLE ROW LEVEL SECURITY;

-- Service Role Full Access (used by background workers & webhook APIs)
CREATE POLICY "Service role full access on patients" ON public.patients
    FOR ALL TO service_role USING (true) WITH CHECK (true);

CREATE POLICY "Service role full access on prescriptions" ON public.prescriptions
    FOR ALL TO service_role USING (true) WITH CHECK (true);

CREATE POLICY "Service role full access on medications" ON public.medications
    FOR ALL TO service_role USING (true) WITH CHECK (true);

CREATE POLICY "Service role full access on doses" ON public.doses
    FOR ALL TO service_role USING (true) WITH CHECK (true);

CREATE POLICY "Service role full access on escalations" ON public.escalations
    FOR ALL TO service_role USING (true) WITH CHECK (true);

CREATE POLICY "Service role full access on voice_interactions" ON public.voice_interactions
    FOR ALL TO service_role USING (true) WITH CHECK (true);

-- Authenticated Provider Access (Clinical dashboard viewing & managing)
CREATE POLICY "Authenticated users view patients" ON public.patients
    FOR SELECT TO authenticated USING (true);

CREATE POLICY "Authenticated users manage patients" ON public.patients
    FOR ALL TO authenticated USING (true) WITH CHECK (true);

CREATE POLICY "Authenticated users view prescriptions" ON public.prescriptions
    FOR SELECT TO authenticated USING (true);

CREATE POLICY "Authenticated users manage prescriptions" ON public.prescriptions
    FOR ALL TO authenticated USING (true) WITH CHECK (true);

CREATE POLICY "Authenticated users view medications" ON public.medications
    FOR SELECT TO authenticated USING (true);

CREATE POLICY "Authenticated users manage medications" ON public.medications
    FOR ALL TO authenticated USING (true) WITH CHECK (true);

CREATE POLICY "Authenticated users view doses" ON public.doses
    FOR SELECT TO authenticated USING (true);

CREATE POLICY "Authenticated users manage doses" ON public.doses
    FOR ALL TO authenticated USING (true) WITH CHECK (true);

CREATE POLICY "Authenticated users view escalations" ON public.escalations
    FOR SELECT TO authenticated USING (true);

CREATE POLICY "Authenticated users view voice_interactions" ON public.voice_interactions
    FOR SELECT TO authenticated USING (true);

-- Anonymous / Public Access for Patient Self-Service (via Phone verification / demo sessions)
CREATE POLICY "Public read/insert patients" ON public.patients
    FOR ALL TO anon USING (true) WITH CHECK (true);

CREATE POLICY "Public read/insert prescriptions" ON public.prescriptions
    FOR ALL TO anon USING (true) WITH CHECK (true);

CREATE POLICY "Public read/insert medications" ON public.medications
    FOR ALL TO anon USING (true) WITH CHECK (true);

CREATE POLICY "Public read/insert doses" ON public.doses
    FOR ALL TO anon USING (true) WITH CHECK (true);

CREATE POLICY "Public read/insert voice_interactions" ON public.voice_interactions
    FOR ALL TO anon USING (true) WITH CHECK (true);

-- ----------------------------------------------------------------------------
-- Escalation Routine & pg_cron Job
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.process_overdue_doses()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    overdue_record RECORD;
BEGIN
    FOR overdue_record IN
        SELECT 
            d.id AS dose_id,
            m.name AS medication_name,
            p.name AS patient_name,
            p.caregiver_phone,
            p.language_code
        FROM public.doses d
        JOIN public.medications m ON d.medication_id = m.id
        JOIN public.prescriptions pr ON m.prescription_id = pr.id
        JOIN public.patients p ON pr.patient_id = p.id
        WHERE d.scheduled_at < (NOW() - INTERVAL '90 minutes')
          AND d.status = 'pending'
    LOOP
        -- Mark dose as missed
        UPDATE public.doses
        SET status = 'missed'
        WHERE id = overdue_record.dose_id;

        -- Insert escalation record if caregiver phone is configured
        IF overdue_record.caregiver_phone IS NOT NULL THEN
            INSERT INTO public.escalations (dose_id, caregiver_notified_at, message_sent)
            VALUES (
                overdue_record.dose_id,
                NOW(),
                format('Alert: %s missed their dose of %s scheduled over 90 minutes ago.', 
                    overdue_record.patient_name, overdue_record.medication_name)
            );
        END IF;
    END LOOP;
END;
$$;

-- Schedule pg_cron every 5 minutes
-- Note: Requires pg_cron extension active in Supabase project
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'pg_cron') THEN
        PERFORM cron.schedule(
            'escalate-overdue-doses',
            '*/5 * * * *',
            'SELECT public.process_overdue_doses();'
        );
    END IF;
END $$;
