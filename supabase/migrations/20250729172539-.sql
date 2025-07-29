-- Create storage bucket for practice recordings
INSERT INTO storage.buckets (id, name, public) VALUES ('practice-recordings', 'practice-recordings', false);

-- Create practice_sessions table
CREATE TABLE public.practice_sessions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  student_id UUID NOT NULL,
  class_id UUID NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  file_url TEXT,
  file_name TEXT,
  file_size INTEGER,
  duration INTEGER, -- in seconds
  uploaded_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  feedback TEXT,
  teacher_feedback_at TIMESTAMP WITH TIME ZONE
);

-- Enable RLS on practice_sessions
ALTER TABLE public.practice_sessions ENABLE ROW LEVEL SECURITY;

-- Students can view their own practice sessions
CREATE POLICY "Students can view their own practice sessions"
ON public.practice_sessions
FOR SELECT
USING (auth.uid() = student_id);

-- Students can insert their own practice sessions
CREATE POLICY "Students can insert their own practice sessions"
ON public.practice_sessions
FOR INSERT
WITH CHECK (auth.uid() = student_id);

-- Students can update their own practice sessions (for editing title/description)
CREATE POLICY "Students can update their own practice sessions"
ON public.practice_sessions
FOR UPDATE
USING (auth.uid() = student_id);

-- Teachers can view practice sessions from their classes
CREATE POLICY "Teachers can view practice sessions from their classes"
ON public.practice_sessions
FOR SELECT
USING (is_teacher_of_class(class_id));

-- Teachers can update practice sessions (for adding feedback)
CREATE POLICY "Teachers can update practice sessions for feedback"
ON public.practice_sessions
FOR UPDATE
USING (is_teacher_of_class(class_id));

-- Storage policies for practice recordings
CREATE POLICY "Students can upload their own recordings"
ON storage.objects
FOR INSERT
WITH CHECK (
  bucket_id = 'practice-recordings' AND 
  auth.uid()::text = (storage.foldername(name))[1]
);

CREATE POLICY "Students can view their own recordings"
ON storage.objects
FOR SELECT
USING (
  bucket_id = 'practice-recordings' AND 
  auth.uid()::text = (storage.foldername(name))[1]
);

CREATE POLICY "Teachers can view recordings from their students"
ON storage.objects
FOR SELECT
USING (
  bucket_id = 'practice-recordings' AND 
  EXISTS (
    SELECT 1 FROM public.practice_sessions ps
    JOIN public.student_classes sc ON ps.class_id = sc.class_id
    WHERE ps.file_url = name AND is_teacher_of_class(ps.class_id)
  )
);