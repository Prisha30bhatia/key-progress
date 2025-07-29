-- First, drop the existing policies that cause recursion
DROP POLICY IF EXISTS "Teachers and students can view classes" ON public.classes;
DROP POLICY IF EXISTS "Students can view their own class enrollments" ON public.student_classes;

-- Create security definer functions to break recursion
CREATE OR REPLACE FUNCTION public.is_teacher_of_class(class_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.classes 
    WHERE id = class_id AND teacher_id = auth.uid()
  );
$$;

CREATE OR REPLACE FUNCTION public.is_student_in_class(class_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.student_classes 
    WHERE class_id = class_id AND student_id = auth.uid()
  );
$$;

-- Recreate policies using the security definer functions
CREATE POLICY "Teachers and students can view classes" 
ON public.classes 
FOR SELECT 
USING (
  auth.uid() = teacher_id OR 
  public.is_student_in_class(id)
);

CREATE POLICY "Students can view their own class enrollments" 
ON public.student_classes 
FOR SELECT 
USING (
  auth.uid() = student_id OR 
  public.is_teacher_of_class(class_id)
);