-- Enable real-time updates for classes table
ALTER TABLE public.classes REPLICA IDENTITY FULL;
ALTER PUBLICATION supabase_realtime ADD TABLE public.classes;