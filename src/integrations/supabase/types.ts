export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "13.0.4"
  }
  public: {
    Tables: {
      assignment_files: {
        Row: {
          assignment_id: string
          file_url: string
          filename: string
          id: string
          uploaded_at: string
          uploaded_by: string
        }
        ComputedFields: never
        Insert: {
          assignment_id: string
          file_url: string
          filename: string
          id?: string
          uploaded_at?: string
          uploaded_by: string
        }
        Update: {
          assignment_id?: string
          file_url?: string
          filename?: string
          id?: string
          uploaded_at?: string
          uploaded_by?: string
        }
        Relationships: []
      }
      assignments: {
        Row: {
          assigned_at: string
          class_id: string
          completed_at: string | null
          difficulty_level: string | null
          due_date: string | null
          id: string
          notes: string | null
          piece_composer: string | null
          piece_description: string | null
          piece_title: string
          sheet_music_filename: string | null
          sheet_music_url: string | null
          student_id: string | null
          teacher_id: string
        }
        ComputedFields: never
        Insert: {
          assigned_at?: string
          class_id: string
          completed_at?: string | null
          difficulty_level?: string | null
          due_date?: string | null
          id?: string
          notes?: string | null
          piece_composer?: string | null
          piece_description?: string | null
          piece_title: string
          sheet_music_filename?: string | null
          sheet_music_url?: string | null
          student_id?: string | null
          teacher_id: string
        }
        Update: {
          assigned_at?: string
          class_id?: string
          completed_at?: string | null
          difficulty_level?: string | null
          due_date?: string | null
          id?: string
          notes?: string | null
          piece_composer?: string | null
          piece_description?: string | null
          piece_title?: string
          sheet_music_filename?: string | null
          sheet_music_url?: string | null
          student_id?: string | null
          teacher_id?: string
        }
        Relationships: []
      }
      classes: {
        Row: {
          class_code: string
          class_name: string
          created_at: string
          id: string
          teacher_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          class_code: string
          class_name: string
          created_at?: string
          id?: string
          teacher_id: string
          updated_at?: string
        }
        Update: {
          class_code?: string
          class_name?: string
          created_at?: string
          id?: string
          teacher_id?: string
          updated_at?: string
        }
        Relationships: []
      }
      contact_submissions: {
        Row: {
          created_at: string
          email: string
          id: string
          message: string
          name: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          message: string
          name: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          message?: string
          name?: string
        }
        Relationships: []
      }
      lessons: {
        Row: {
          class_id: string
          created_at: string
          description: string | null
          duration_minutes: number | null
          event_type: string
          id: string
          scheduled_at: string
          student_id: string | null
          teacher_id: string
          title: string
        }
        ComputedFields: never
        Insert: {
          class_id: string
          created_at?: string
          description?: string | null
          duration_minutes?: number | null
          event_type?: string
          id?: string
          scheduled_at: string
          student_id?: string | null
          teacher_id: string
          title: string
        }
        Update: {
          class_id?: string
          created_at?: string
          description?: string | null
          duration_minutes?: number | null
          event_type?: string
          id?: string
          scheduled_at?: string
          student_id?: string | null
          teacher_id?: string
          title?: string
        }
        Relationships: []
      }
      messages: {
        Row: {
          class_id: string
          content: string
          created_at: string
          id: string
          read_at: string | null
          recipient_id: string
          sender_id: string
          sent_at: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          class_id: string
          content: string
          created_at?: string
          id?: string
          read_at?: string | null
          recipient_id: string
          sender_id: string
          sent_at?: string
          updated_at?: string
        }
        Update: {
          class_id?: string
          content?: string
          created_at?: string
          id?: string
          read_at?: string | null
          recipient_id?: string
          sender_id?: string
          sent_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      practice_attempts: {
        Row: {
          accuracy: number
          assignment_id: string
          correct_notes: number
          created_at: string
          extra_notes: number
          feedback: Json
          file_url: string | null
          id: string
          input_method: string
          measure_end: number | null
          measure_start: number | null
          missed_notes: number
          student_id: string
          tempo_bpm: number | null
          timing_score: number | null
          total_notes: number
          wrong_notes: number
        }
        Insert: {
          accuracy?: number
          assignment_id: string
          correct_notes?: number
          created_at?: string
          extra_notes?: number
          feedback?: Json
          file_url?: string | null
          id?: string
          input_method: string
          measure_end?: number | null
          measure_start?: number | null
          missed_notes?: number
          student_id: string
          tempo_bpm?: number | null
          timing_score?: number | null
          total_notes?: number
          wrong_notes?: number
        }
        Update: {
          accuracy?: number
          assignment_id?: string
          correct_notes?: number
          created_at?: string
          extra_notes?: number
          feedback?: Json
          file_url?: string | null
          id?: string
          input_method?: string
          measure_end?: number | null
          measure_start?: number | null
          missed_notes?: number
          student_id?: string
          tempo_bpm?: number | null
          timing_score?: number | null
          total_notes?: number
          wrong_notes?: number
        }
        Relationships: [
          {
            foreignKeyName: "practice_attempts_assignment_id_fkey"
            columns: ["assignment_id"]
            isOneToOne: false
            referencedRelation: "assignments"
            referencedColumns: ["id"]
          },
        ]
      }
      practice_sessions: {
        Row: {
          class_id: string
          description: string | null
          duration: number | null
          feedback: string | null
          file_name: string | null
          file_size: number | null
          file_url: string | null
          id: string
          student_id: string
          teacher_feedback_at: string | null
          title: string
          uploaded_at: string
        }
        ComputedFields: never
        Insert: {
          class_id: string
          description?: string | null
          duration?: number | null
          feedback?: string | null
          file_name?: string | null
          file_size?: number | null
          file_url?: string | null
          id?: string
          student_id: string
          teacher_feedback_at?: string | null
          title: string
          uploaded_at?: string
        }
        Update: {
          class_id?: string
          description?: string | null
          duration?: number | null
          feedback?: string | null
          file_name?: string | null
          file_size?: number | null
          file_url?: string | null
          id?: string
          student_id?: string
          teacher_feedback_at?: string | null
          title?: string
          uploaded_at?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          created_at: string
          email: string
          full_name: string | null
          id: string
          role: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          full_name?: string | null
          id?: string
          role: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          email?: string
          full_name?: string | null
          id?: string
          role?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      student_classes: {
        Row: {
          class_id: string
          id: string
          joined_at: string
          student_id: string
        }
        ComputedFields: never
        Insert: {
          class_id: string
          id?: string
          joined_at?: string
          student_id: string
        }
        Update: {
          class_id?: string
          id?: string
          joined_at?: string
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "fk_student_classes_class_id"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "classes"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      generate_class_code: { Args: Record<PropertyKey, never>; Returns: string }
      is_student_in_class: { Args: { class_id: string }; Returns: boolean }
      is_teacher_of_class: { Args: { class_id: string }; Returns: boolean }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
