-- Create table for storing multiple sheet music files per assignment
CREATE TABLE public.assignment_files (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  assignment_id UUID NOT NULL,
  filename TEXT NOT NULL,
  file_url TEXT NOT NULL,
  uploaded_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  uploaded_by UUID NOT NULL
);

-- Enable Row Level Security
ALTER TABLE public.assignment_files ENABLE ROW LEVEL SECURITY;

-- Create policies for assignment files
CREATE POLICY "Teachers can view files for their class assignments" 
ON public.assignment_files 
FOR SELECT 
USING (
  EXISTS (
    SELECT 1 FROM public.assignments a
    WHERE a.id = assignment_files.assignment_id 
    AND is_teacher_of_class(a.class_id)
  )
);

CREATE POLICY "Students can view files for their assignments" 
ON public.assignment_files 
FOR SELECT 
USING (
  EXISTS (
    SELECT 1 FROM public.assignments a
    WHERE a.id = assignment_files.assignment_id 
    AND (is_student_in_class(a.class_id) AND (a.student_id IS NULL OR a.student_id = auth.uid()))
  )
);

CREATE POLICY "Teachers can upload files for their class assignments" 
ON public.assignment_files 
FOR INSERT 
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.assignments a
    WHERE a.id = assignment_files.assignment_id 
    AND is_teacher_of_class(a.class_id)
  ) AND auth.uid() = uploaded_by
);

CREATE POLICY "Teachers can delete files for their class assignments" 
ON public.assignment_files 
FOR DELETE 
USING (
  EXISTS (
    SELECT 1 FROM public.assignments a
    WHERE a.id = assignment_files.assignment_id 
    AND is_teacher_of_class(a.class_id)
  )
);