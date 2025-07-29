-- Fix the infinite recursion issue in classes RLS policy
-- First drop the existing problematic policy
DROP POLICY IF EXISTS "Teachers can view their own classes" ON public.classes;

-- Create a security definer function to check if user is teacher of a class
CREATE OR REPLACE FUNCTION public.is_teacher_of_class(class_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.classes 
    WHERE id = class_id AND teacher_id = auth.uid()
  );
$$;

-- Create a security definer function to check if user is student in a class
CREATE OR REPLACE FUNCTION public.is_student_in_class(class_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.student_classes 
    WHERE class_id = class_id AND student_id = auth.uid()
  );
$$;

-- Recreate the classes policy without recursion
CREATE POLICY "Teachers and students can view classes"
ON public.classes
FOR SELECT
USING (
  auth.uid() = teacher_id OR 
  EXISTS (
    SELECT 1 FROM public.student_classes sc 
    WHERE sc.class_id = classes.id AND sc.student_id = auth.uid()
  )
);