-- Add event_type column to lessons table
ALTER TABLE public.lessons 
ADD COLUMN event_type text NOT NULL DEFAULT 'lesson';

-- Add a check constraint for valid event types
ALTER TABLE public.lessons 
ADD CONSTRAINT valid_event_type CHECK (event_type IN ('lesson', 'recital', 'performance', 'masterclass', 'workshop', 'other'));