-- Create assignments table
CREATE TABLE public.assignments (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  class_id UUID NOT NULL,
  teacher_id UUID NOT NULL,
  student_id UUID, -- NULL means assigned to all students in class
  piece_title TEXT NOT NULL,
  piece_composer TEXT,
  piece_description TEXT,
  difficulty_level TEXT CHECK (difficulty_level IN ('Beginner', 'Intermediate', 'Advanced')),
  due_date DATE,
  assigned_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  completed_at TIMESTAMP WITH TIME ZONE,
  notes TEXT
);

-- Enable RLS on assignments
ALTER TABLE public.assignments ENABLE ROW LEVEL SECURITY;

-- Teachers can view assignments for their classes
CREATE POLICY "Teachers can view assignments for their classes"
ON public.assignments
FOR SELECT
USING (is_teacher_of_class(class_id));

-- Teachers can create assignments for their classes
CREATE POLICY "Teachers can create assignments for their classes"
ON public.assignments
FOR INSERT
WITH CHECK (is_teacher_of_class(class_id) AND auth.uid() = teacher_id);

-- Teachers can update assignments for their classes
CREATE POLICY "Teachers can update assignments for their classes"
ON public.assignments
FOR UPDATE
USING (is_teacher_of_class(class_id) AND auth.uid() = teacher_id);

-- Teachers can delete assignments for their classes
CREATE POLICY "Teachers can delete assignments for their classes"
ON public.assignments
FOR DELETE
USING (is_teacher_of_class(class_id) AND auth.uid() = teacher_id);

-- Students can view assignments for classes they're enrolled in
CREATE POLICY "Students can view their assignments"
ON public.assignments
FOR SELECT
USING (
  is_student_in_class(class_id) AND 
  (student_id IS NULL OR student_id = auth.uid())
);

-- Students can update completion status of their assignments
CREATE POLICY "Students can update their assignment completion"
ON public.assignments
FOR UPDATE
USING (
  is_student_in_class(class_id) AND 
  (student_id IS NULL OR student_id = auth.uid())
);

-- Create index for better performance
CREATE INDEX idx_assignments_class_id ON public.assignments(class_id);
CREATE INDEX idx_assignments_student_id ON public.assignments(student_id);
CREATE INDEX idx_assignments_due_date ON public.assignments(due_date);