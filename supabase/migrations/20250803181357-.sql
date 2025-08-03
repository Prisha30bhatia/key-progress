-- Create table for uploaded music files
CREATE TABLE public.music_uploads (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  assignment_id UUID REFERENCES public.assignments(id) ON DELETE CASCADE,
  uploader_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  file_type VARCHAR(50) NOT NULL, -- 'sheet_music', 'audio', 'midi'
  file_url TEXT NOT NULL,
  filename TEXT NOT NULL,
  file_size BIGINT,
  upload_type VARCHAR(20) NOT NULL, -- 'teacher', 'student'
  analysis_status VARCHAR(20) DEFAULT 'pending', -- 'pending', 'processing', 'completed', 'failed'
  analysis_data JSONB, -- Store analyzed note data
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create table for individual detected notes
CREATE TABLE public.sheet_music_notes (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  music_upload_id UUID REFERENCES public.music_uploads(id) ON DELETE CASCADE,
  note_name VARCHAR(10) NOT NULL, -- 'C4', 'F#5', etc.
  position_x INTEGER NOT NULL, -- X coordinate on sheet music
  position_y INTEGER NOT NULL, -- Y coordinate on sheet music
  width INTEGER NOT NULL,
  height INTEGER NOT NULL,
  measure_number INTEGER,
  beat_position DECIMAL,
  duration VARCHAR(20), -- 'quarter', 'half', 'whole', etc.
  confidence_score DECIMAL(3,2), -- AI confidence 0-1
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create table for student note interactions
CREATE TABLE public.note_interactions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  student_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  note_id UUID REFERENCES public.sheet_music_notes(id) ON DELETE CASCADE,
  assignment_id UUID REFERENCES public.assignments(id) ON DELETE CASCADE,
  interaction_type VARCHAR(20) NOT NULL, -- 'click', 'play', 'highlight'
  interaction_data JSONB,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.music_uploads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sheet_music_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.note_interactions ENABLE ROW LEVEL SECURITY;

-- RLS Policies for music_uploads
CREATE POLICY "Users can view music uploads for their assignments" 
ON public.music_uploads 
FOR SELECT 
USING (
  EXISTS (
    SELECT 1 FROM assignments a
    JOIN class_students cs ON a.class_id = cs.class_id
    WHERE a.id = assignment_id 
    AND (cs.student_id = auth.uid() OR a.teacher_id = auth.uid())
  )
  OR uploader_id = auth.uid()
);

CREATE POLICY "Teachers can upload music for their assignments" 
ON public.music_uploads 
FOR INSERT 
WITH CHECK (
  EXISTS (
    SELECT 1 FROM assignments a
    WHERE a.id = assignment_id AND a.teacher_id = auth.uid()
  )
  AND upload_type = 'teacher'
);

CREATE POLICY "Students can upload music for their assignments" 
ON public.music_uploads 
FOR INSERT 
WITH CHECK (
  EXISTS (
    SELECT 1 FROM assignments a
    JOIN class_students cs ON a.class_id = cs.class_id
    WHERE a.id = assignment_id AND cs.student_id = auth.uid()
  )
  AND upload_type = 'student'
);

-- RLS Policies for sheet_music_notes
CREATE POLICY "Users can view notes for accessible music uploads" 
ON public.sheet_music_notes 
FOR SELECT 
USING (
  EXISTS (
    SELECT 1 FROM music_uploads mu
    JOIN assignments a ON mu.assignment_id = a.id
    JOIN class_students cs ON a.class_id = cs.class_id
    WHERE mu.id = music_upload_id 
    AND (cs.student_id = auth.uid() OR a.teacher_id = auth.uid())
  )
);

-- RLS Policies for note_interactions
CREATE POLICY "Students can manage their own note interactions" 
ON public.note_interactions 
FOR ALL 
USING (student_id = auth.uid())
WITH CHECK (student_id = auth.uid());

CREATE POLICY "Teachers can view note interactions for their assignments" 
ON public.note_interactions 
FOR SELECT 
USING (
  EXISTS (
    SELECT 1 FROM assignments a
    WHERE a.id = assignment_id AND a.teacher_id = auth.uid()
  )
);

-- Create storage bucket for music files
INSERT INTO storage.buckets (id, name, public) VALUES ('music-files', 'music-files', false);

-- Storage policies for music files
CREATE POLICY "Authenticated users can upload music files" 
ON storage.objects 
FOR INSERT 
WITH CHECK (
  bucket_id = 'music-files' 
  AND auth.uid() IS NOT NULL 
  AND auth.uid()::text = (storage.foldername(name))[1]
);

CREATE POLICY "Users can view music files they have access to" 
ON storage.objects 
FOR SELECT 
USING (
  bucket_id = 'music-files' 
  AND (
    auth.uid()::text = (storage.foldername(name))[1]
    OR EXISTS (
      SELECT 1 FROM music_uploads mu
      WHERE mu.file_url = name
      AND EXISTS (
        SELECT 1 FROM assignments a
        JOIN class_students cs ON a.class_id = cs.class_id
        WHERE a.id = mu.assignment_id 
        AND (cs.student_id = auth.uid() OR a.teacher_id = auth.uid())
      )
    )
  )
);

-- Add trigger for updating timestamps
CREATE TRIGGER update_music_uploads_updated_at
BEFORE UPDATE ON public.music_uploads
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();