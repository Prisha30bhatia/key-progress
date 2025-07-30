-- Drop the existing constraint
ALTER TABLE public.assignments DROP CONSTRAINT assignments_difficulty_level_check;

-- Create new constraint with all four difficulty levels
ALTER TABLE public.assignments ADD CONSTRAINT assignments_difficulty_level_check 
  CHECK (difficulty_level = ANY (ARRAY['Beginner'::text, 'Intermediate'::text, 'Advanced'::text, 'Expert'::text]));