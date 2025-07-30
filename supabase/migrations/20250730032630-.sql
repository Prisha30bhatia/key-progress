-- Allow teachers to view profiles of students in their classes
CREATE POLICY "Teachers can view student profiles in their classes" 
ON public.profiles 
FOR SELECT 
USING (
  EXISTS (
    SELECT 1 FROM public.student_classes sc
    JOIN public.classes c ON c.id = sc.class_id
    WHERE sc.student_id = profiles.user_id 
    AND c.teacher_id = auth.uid()
  )
);