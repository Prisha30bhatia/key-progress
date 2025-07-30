-- Create storage bucket for sheet music
INSERT INTO storage.buckets (id, name, public) VALUES ('sheet-music', 'sheet-music', true);

-- Create policies for sheet music uploads
CREATE POLICY "Teachers can upload sheet music" 
ON storage.objects 
FOR INSERT 
WITH CHECK (bucket_id = 'sheet-music' AND auth.role() = 'authenticated');

CREATE POLICY "Everyone can view sheet music" 
ON storage.objects 
FOR SELECT 
USING (bucket_id = 'sheet-music');

CREATE POLICY "Teachers can update their sheet music" 
ON storage.objects 
FOR UPDATE 
USING (bucket_id = 'sheet-music' AND auth.role() = 'authenticated');

CREATE POLICY "Teachers can delete their sheet music" 
ON storage.objects 
FOR DELETE 
USING (bucket_id = 'sheet-music' AND auth.role() = 'authenticated');

-- Add sheet music file URL column to assignments table
ALTER TABLE public.assignments ADD COLUMN sheet_music_url TEXT;
ALTER TABLE public.assignments ADD COLUMN sheet_music_filename TEXT;