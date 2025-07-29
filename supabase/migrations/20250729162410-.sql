-- Fix the search path security warnings for the functions
DROP FUNCTION IF EXISTS public.is_teacher_of_class(uuid);
DROP FUNCTION IF EXISTS public.is_student_in_class(uuid);

-- Recreate functions with proper search path
CREATE OR REPLACE FUNCTION public.is_teacher_of_class(class_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = 'public'
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.classes 
    WHERE id = class_id AND teacher_id = auth.uid()
  );
$$;

CREATE OR REPLACE FUNCTION public.is_student_in_class(class_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = 'public'
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.student_classes 
    WHERE class_id = class_id AND student_id = auth.uid()
  );
$$;