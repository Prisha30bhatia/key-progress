import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

interface Note {
  note_name: string;
  duration: string;
  measure_number: number;
  beat_position: number;
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const { notes, tempo = 120 } = await req.json()

    if (!notes || !Array.isArray(notes)) {
      throw new Error('Notes array is required')
    }

    // Generate audio sequence for the notes
    const audioSequence = await generateAudioSequence(notes, tempo)

    return new Response(
      JSON.stringify({ 
        audioSequence,
        duration: calculateTotalDuration(notes, tempo),
        success: true 
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      },
    )
  } catch (error) {
    console.error('Error generating audio:', error)
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      },
    )
  }
})

async function generateAudioSequence(notes: Note[], tempo: number) {
  // Calculate timing for each note based on tempo
  const beatDuration = 60 / tempo // seconds per beat
  
  const audioSequence = notes.map((note, index) => {
    const startTime = calculateNoteStartTime(note, notes.slice(0, index), beatDuration)
    const duration = getNoteDuration(note.duration, beatDuration)
    const frequency = getNoteFrequency(note.note_name)
    
    return {
      frequency,
      startTime,
      duration,
      note_name: note.note_name,
      volume: 0.4, // Slightly louder for better piano sound
      waveform: 'piano' // Indicate this should use piano-like synthesis
    }
  })
  
  return audioSequence
}

function calculateNoteStartTime(currentNote: Note, previousNotes: Note[], beatDuration: number): number {
  // Calculate start time based on measure and beat position
  const measureTime = (currentNote.measure_number - 1) * 4 * beatDuration // 4 beats per measure
  const beatTime = (currentNote.beat_position - 1) * beatDuration
  return measureTime + beatTime
}

function getNoteDuration(duration: string, beatDuration: number): number {
  const durationMap: Record<string, number> = {
    'whole': 4,
    'half': 2,
    'quarter': 1,
    'eighth': 0.5,
    'sixteenth': 0.25
  }
  
  return (durationMap[duration] || 1) * beatDuration
}

function getNoteFrequency(noteName: string): number {
  // Note frequencies in Hz
  const noteMap: Record<string, number> = {
    'C4': 261.63, 'C#4': 277.18, 'D4': 293.66, 'D#4': 311.13,
    'E4': 329.63, 'F4': 349.23, 'F#4': 369.99, 'G4': 392.00,
    'G#4': 415.30, 'A4': 440.00, 'A#4': 466.16, 'B4': 493.88,
    'C5': 523.25, 'C#5': 554.37, 'D5': 587.33, 'D#5': 622.25,
    'E5': 659.25, 'F5': 698.46, 'F#5': 739.99, 'G5': 783.99,
    'G#5': 830.61, 'A5': 880.00, 'A#5': 932.33, 'B5': 987.77,
    'C3': 130.81, 'D3': 146.83, 'E3': 164.81, 'F3': 174.61,
    'G3': 196.00, 'A3': 220.00, 'B3': 246.94
  }
  
  return noteMap[noteName] || 440.00 // Default to A4
}

function calculateTotalDuration(notes: Note[], tempo: number): number {
  const beatDuration = 60 / tempo
  
  if (notes.length === 0) return 0
  
  // Find the last note's end time
  const lastNote = notes[notes.length - 1]
  const lastNoteStartTime = calculateNoteStartTime(lastNote, notes.slice(0, -1), beatDuration)
  const lastNoteDuration = getNoteDuration(lastNote.duration, beatDuration)
  
  return lastNoteStartTime + lastNoteDuration
}