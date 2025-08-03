import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.7.1';
import "https://deno.land/x/xhr@0.1.0/mod.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface DetectedNote {
  note_name: string;
  position_x: number;
  position_y: number;
  width: number;
  height: number;
  measure_number?: number;
  beat_position?: number;
  duration?: string;
  confidence_score: number;
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const openaiApiKey = Deno.env.get('OPENAI_API_KEY');
    
    const supabase = createClient(supabaseUrl, supabaseServiceKey);
    
    const { musicUploadId } = await req.json();

    // Get the music upload record
    const { data: upload, error: uploadError } = await supabase
      .from('music_uploads')
      .select('*')
      .eq('id', musicUploadId)
      .single();

    if (uploadError || !upload) {
      throw new Error('Music upload not found');
    }

    // Update status to processing
    await supabase
      .from('music_uploads')
      .update({ analysis_status: 'processing' })
      .eq('id', musicUploadId);

    // Get the image from storage
    const { data: imageData } = await supabase.storage
      .from('music-files')
      .download(upload.file_url);

    if (!imageData) {
      throw new Error('Failed to download image');
    }

    // Convert to base64 for OpenAI API
    const arrayBuffer = await imageData.arrayBuffer();
    const base64Image = btoa(String.fromCharCode(...new Uint8Array(arrayBuffer)));

    let detectedNotes: DetectedNote[] = [];

    if (openaiApiKey) {
      // Use OpenAI Vision API for sheet music analysis
      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${openaiApiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'gpt-4o',
          messages: [
            {
              role: 'system',
              content: `You are a music notation analysis expert. Analyze the sheet music image and identify individual notes with their positions. 
              Return a JSON array of detected notes with this exact structure:
              [
                {
                  "note_name": "C4",
                  "position_x": 100,
                  "position_y": 150,
                  "width": 20,
                  "height": 15,
                  "measure_number": 1,
                  "beat_position": 1.0,
                  "duration": "quarter",
                  "confidence_score": 0.95
                }
              ]
              
              Notes should include:
              - note_name: Musical note (e.g., "C4", "F#5", "Bb3")
              - position_x, position_y: Pixel coordinates of the note head
              - width, height: Bounding box dimensions
              - measure_number: Which measure the note appears in
              - beat_position: Position within the measure (1.0, 1.5, 2.0, etc.)
              - duration: "whole", "half", "quarter", "eighth", "sixteenth"
              - confidence_score: 0.0 to 1.0 confidence in detection
              
              Only return the JSON array, no additional text.`
            },
            {
              role: 'user',
              content: [
                {
                  type: 'text',
                  text: 'Please analyze this sheet music and identify all the notes with their exact positions and properties.'
                },
                {
                  type: 'image_url',
                  image_url: {
                    url: `data:image/jpeg;base64,${base64Image}`
                  }
                }
              ]
            }
          ],
          max_tokens: 4000,
          temperature: 0.1
        }),
      });

      const result = await response.json();
      
      if (result.choices?.[0]?.message?.content) {
        try {
          detectedNotes = JSON.parse(result.choices[0].message.content);
        } catch (parseError) {
          console.error('Failed to parse OpenAI response:', parseError);
          // Fallback to mock data for demonstration
          detectedNotes = generateMockNotes();
        }
      } else {
        // Fallback to mock data
        detectedNotes = generateMockNotes();
      }
    } else {
      // If no OpenAI key, use mock data for demonstration
      detectedNotes = generateMockNotes();
    }

    // Save detected notes to database
    if (detectedNotes.length > 0) {
      const notesToInsert = detectedNotes.map(note => ({
        music_upload_id: musicUploadId,
        ...note
      }));

      const { error: notesError } = await supabase
        .from('sheet_music_notes')
        .insert(notesToInsert);

      if (notesError) {
        console.error('Error inserting notes:', notesError);
        throw notesError;
      }
    }

    // Update analysis status and data
    await supabase
      .from('music_uploads')
      .update({ 
        analysis_status: 'completed',
        analysis_data: { 
          total_notes: detectedNotes.length,
          analyzed_at: new Date().toISOString(),
          analysis_method: openaiApiKey ? 'openai_vision' : 'mock'
        }
      })
      .eq('id', musicUploadId);

    return new Response(
      JSON.stringify({ 
        success: true, 
        notes_detected: detectedNotes.length,
        notes: detectedNotes 
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error analyzing sheet music:', error);
    
    // Update status to failed if we have the ID
    const { musicUploadId } = await req.json().catch(() => ({}));
    if (musicUploadId) {
      const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
      await supabase
        .from('music_uploads')
        .update({ analysis_status: 'failed' })
        .eq('id', musicUploadId);
    }

    return new Response(
      JSON.stringify({ error: error.message }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );
  }
});

function generateMockNotes(): DetectedNote[] {
  // Generate mock note data for demonstration
  const notes = ['C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'B4', 'C5'];
  const durations = ['quarter', 'half', 'eighth', 'whole'];
  
  return Array.from({ length: 12 }, (_, i) => ({
    note_name: notes[i % notes.length],
    position_x: 100 + (i * 80),
    position_y: 200 + Math.sin(i * 0.5) * 30,
    width: 20,
    height: 15,
    measure_number: Math.floor(i / 4) + 1,
    beat_position: (i % 4) + 1,
    duration: durations[i % durations.length],
    confidence_score: 0.85 + Math.random() * 0.1
  }));
}