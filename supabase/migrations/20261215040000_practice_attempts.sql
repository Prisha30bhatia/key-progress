-- Each time a student plays an assignment through the practice screen, the result is stored
-- here so the student can track progress and the teacher can see what went wrong.
CREATE TABLE public.practice_attempts (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  assignment_id UUID NOT NULL REFERENCES public.assignments(id) ON DELETE CASCADE,
  student_id UUID NOT NULL,
  file_url TEXT,
  input_method TEXT NOT NULL CHECK (input_method IN ('midi', 'microphone')),
  measure_start INTEGER,
  measure_end INTEGER,
  total_notes INTEGER NOT NULL DEFAULT 0,
  correct_notes INTEGER NOT NULL DEFAULT 0,
  wrong_notes INTEGER NOT NULL DEFAULT 0,
  missed_notes INTEGER NOT NULL DEFAULT 0,
  extra_notes INTEGER NOT NULL DEFAULT 0,
  accuracy NUMERIC NOT NULL DEFAULT 0,
  timing_score NUMERIC,
  tempo_bpm NUMERIC,
  feedback JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

CREATE INDEX practice_attempts_assignment_idx ON public.practice_attempts (assignment_id, created_at DESC);

ALTER TABLE public.practice_attempts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Students can record attempts on their assignments"
ON public.practice_attempts
FOR INSERT
WITH CHECK (
  auth.uid() = student_id
  AND EXISTS (
    SELECT 1 FROM public.assignments a
    WHERE a.id = practice_attempts.assignment_id
    AND is_student_in_class(a.class_id)
    AND (a.student_id IS NULL OR a.student_id = auth.uid())
  )
);

CREATE POLICY "Students can view their own attempts"
ON public.practice_attempts
FOR SELECT
USING (auth.uid() = student_id);

CREATE POLICY "Teachers can view attempts in their classes"
ON public.practice_attempts
FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM public.assignments a
    WHERE a.id = practice_attempts.assignment_id
    AND is_teacher_of_class(a.class_id)
  )
);
