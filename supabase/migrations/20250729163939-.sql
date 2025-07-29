-- Allow teachers to delete their own classes
CREATE POLICY "Teachers can delete their own classes" 
ON public.classes 
FOR DELETE 
USING (auth.uid() = teacher_id);