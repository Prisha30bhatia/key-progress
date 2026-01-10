-- Allow students to view profiles of teachers in their classes
CREATE POLICY "Students can view teacher profiles in their classes"
ON public.profiles
FOR SELECT
USING (
  EXISTS (
    SELECT 1
    FROM student_classes sc
    JOIN classes c ON c.id = sc.class_id
    WHERE sc.student_id = auth.uid()
    AND c.teacher_id = profiles.user_id
  )
);