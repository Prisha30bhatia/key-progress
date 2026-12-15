DROP POLICY IF EXISTS "Authenticated users can view submissions" ON public.contact_submissions;
DROP POLICY IF EXISTS "Anyone can submit contact form" ON public.contact_submissions;
CREATE POLICY "Anyone can submit a valid contact form" ON public.contact_submissions
  FOR INSERT TO anon, authenticated
  WITH CHECK (
    length(trim(name)) BETWEEN 1 AND 100
    AND length(trim(email)) BETWEEN 3 AND 255
    AND email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'
    AND length(trim(message)) BETWEEN 1 AND 5000
  );

DROP POLICY IF EXISTS "Everyone can view sheet music" ON storage.objects;
DROP POLICY IF EXISTS "Teachers can upload sheet music" ON storage.objects;
DROP POLICY IF EXISTS "Teachers can update their sheet music" ON storage.objects;
DROP POLICY IF EXISTS "Teachers can delete their sheet music" ON storage.objects;

CREATE POLICY "Teachers upload sheet music to own folder" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'sheet-music' AND (storage.foldername(name))[1] = (select auth.uid()::text));
CREATE POLICY "Teachers update own sheet music" ON storage.objects
  FOR UPDATE TO authenticated
  USING (bucket_id = 'sheet-music' AND (storage.foldername(name))[1] = (select auth.uid()::text))
  WITH CHECK (bucket_id = 'sheet-music' AND (storage.foldername(name))[1] = (select auth.uid()::text));
CREATE POLICY "Teachers delete own sheet music" ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'sheet-music' AND (storage.foldername(name))[1] = (select auth.uid()::text));