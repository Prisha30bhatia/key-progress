-- Create lessons table for scheduled lessons
CREATE TABLE public.lessons (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  class_id UUID NOT NULL,
  teacher_id UUID NOT NULL,
  student_id UUID,
  title TEXT NOT NULL,
  description TEXT,
  scheduled_at TIMESTAMP WITH TIME ZONE NOT NULL,
  duration_minutes INTEGER DEFAULT 30,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE public.lessons ENABLE ROW LEVEL SECURITY;

-- Teachers can create lessons for their classes
CREATE POLICY "Teachers can create lessons for their classes"
ON public.lessons
FOR INSERT
WITH CHECK (is_teacher_of_class(class_id) AND auth.uid() = teacher_id);

-- Teachers can view lessons for their classes
CREATE POLICY "Teachers can view lessons for their classes"
ON public.lessons
FOR SELECT
USING (is_teacher_of_class(class_id));

-- Teachers can update lessons for their classes
CREATE POLICY "Teachers can update lessons for their classes"
ON public.lessons
FOR UPDATE
USING (is_teacher_of_class(class_id) AND auth.uid() = teacher_id);

-- Teachers can delete lessons for their classes
CREATE POLICY "Teachers can delete lessons for their classes"
ON public.lessons
FOR DELETE
USING (is_teacher_of_class(class_id) AND auth.uid() = teacher_id);

-- Students can view lessons assigned to them or their class
CREATE POLICY "Students can view their lessons"
ON public.lessons
FOR SELECT
USING (is_student_in_class(class_id) AND (student_id IS NULL OR student_id = auth.uid()));