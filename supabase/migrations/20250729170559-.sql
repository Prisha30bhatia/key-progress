-- Update the RLS policy to allow students to find classes by class code for joining
DROP POLICY IF EXISTS "Teachers and students can view classes" ON public.classes;

-- Create a new policy that allows:
-- 1. Teachers to view their own classes
-- 2. Students to view classes they're enrolled in
-- 3. Anyone to find classes by class code (for joining purposes)
CREATE POLICY "Allow class access for teachers, students, and joining"
ON public.classes
FOR SELECT
USING (
  (auth.uid() = teacher_id) OR 
  is_student_in_class(id) OR
  (class_code IS NOT NULL)
);