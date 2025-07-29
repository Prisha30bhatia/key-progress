-- Add foreign key constraint between student_classes and classes
ALTER TABLE public.student_classes 
ADD CONSTRAINT fk_student_classes_class_id 
FOREIGN KEY (class_id) REFERENCES public.classes(id) ON DELETE CASCADE;