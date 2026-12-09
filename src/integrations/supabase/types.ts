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
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      ai_classifications: {
        Row: {
          category: Database["public"]["Enums"]["speech_category"]
          confidence: number | null
          context_type: Database["public"]["Enums"]["context_type"]
          created_at: string
          id: string
          is_counter_speech_or_reporting: boolean
          label: string | null
          model: string | null
          post_id: string
          rationale: string | null
          severity: number | null
          target_group: string | null
        }
        ComputedFields: never
        Insert: {
          category: Database["public"]["Enums"]["speech_category"]
          confidence?: number | null
          context_type?: Database["public"]["Enums"]["context_type"]
          created_at?: string
          id?: string
          is_counter_speech_or_reporting?: boolean
          label?: string | null
          model?: string | null
          post_id: string
          rationale?: string | null
          severity?: number | null
          target_group?: string | null
        }
        Update: {
          category?: Database["public"]["Enums"]["speech_category"]
          confidence?: number | null
          context_type?: Database["public"]["Enums"]["context_type"]
          created_at?: string
          id?: string
          is_counter_speech_or_reporting?: boolean
          label?: string | null
          model?: string | null
          post_id?: string
          rationale?: string | null
          severity?: number | null
          target_group?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ai_classifications_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
        ]
      }
      analyses: {
        Row: {
          action: string
          action_reason: string
          category: string
          context_note: string
          created_at: string
          draft_reply: string | null
          final_reply: string | null
          id: string
          is_hate_speech: boolean
          language: string
          post_id: string
          reference_ids: string[] | null
          reply_strategy: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          reviewer_note: string | null
          severity: number
          status: string
          target_group: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          action_reason: string
          category: string
          context_note: string
          created_at?: string
          draft_reply?: string | null
          final_reply?: string | null
          id?: string
          is_hate_speech: boolean
          language: string
          post_id: string
          reference_ids?: string[] | null
          reply_strategy?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          reviewer_note?: string | null
          severity: number
          status?: string
          target_group?: string | null
        }
        Update: {
          action?: string
          action_reason?: string
          category?: string
          context_note?: string
          created_at?: string
          draft_reply?: string | null
          final_reply?: string | null
          id?: string
          is_hate_speech?: boolean
          language?: string
          post_id?: string
          reference_ids?: string[] | null
          reply_strategy?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          reviewer_note?: string | null
          severity?: number
          status?: string
          target_group?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "analyses_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: true
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
        ]
      }
      app_api_keys: {
        Row: {
          name: string
          updated_at: string
          updated_by: string | null
          value: string
        }
        ComputedFields: never
        Insert: {
          name: string
          updated_at?: string
          updated_by?: string | null
          value: string
        }
        Update: {
          name?: string
          updated_at?: string
          updated_by?: string | null
          value?: string
        }
        Relationships: []
      }
      collection_jobs: {
        Row: {
          cursor: number
          last_inserted: number
          last_run_at: string | null
          last_success_at: string | null
          lease_owner: string | null
          lease_until: string | null
          message: string | null
          name: string
          pause_kind: string | null
          paused: boolean
        }
        ComputedFields: never
        Insert: {
          cursor?: number
          last_inserted?: number
          last_run_at?: string | null
          last_success_at?: string | null
          lease_owner?: string | null
          lease_until?: string | null
          message?: string | null
          name: string
          pause_kind?: string | null
          paused?: boolean
        }
        Update: {
          cursor?: number
          last_inserted?: number
          last_run_at?: string | null
          last_success_at?: string | null
          lease_owner?: string | null
          lease_until?: string | null
          message?: string | null
          name?: string
          pause_kind?: string | null
          paused?: boolean
        }
        Relationships: []
      }
      collection_settings: {
        Row: {
          bluesky_enabled: boolean
          id: string
          reddit_enabled: boolean
          rejected_retention_days: number
          retention_enabled: boolean
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          bluesky_enabled?: boolean
          id?: string
          reddit_enabled?: boolean
          rejected_retention_days?: number
          retention_enabled?: boolean
          updated_at?: string
        }
        Update: {
          bluesky_enabled?: boolean
          id?: string
          reddit_enabled?: boolean
          rejected_retention_days?: number
          retention_enabled?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      corrections: {
        Row: {
          created_at: string
          id: string
          library_entry_id: string
          reason: string
          requested_by: string
          resolution_notes: string | null
          status: Database["public"]["Enums"]["correction_status"]
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          library_entry_id: string
          reason: string
          requested_by?: string
          resolution_notes?: string | null
          status?: Database["public"]["Enums"]["correction_status"]
        }
        Update: {
          created_at?: string
          id?: string
          library_entry_id?: string
          reason?: string
          requested_by?: string
          resolution_notes?: string | null
          status?: Database["public"]["Enums"]["correction_status"]
        }
        Relationships: [
          {
            foreignKeyName: "corrections_library_entry_id_fkey"
            columns: ["library_entry_id"]
            isOneToOne: false
            referencedRelation: "library_entries"
            referencedColumns: ["id"]
          },
        ]
      }
      library_entries: {
        Row: {
          created_at: string
          export_batch_id: string | null
          exported_at: string | null
          id: string
          post_id: string
          review_id: string
          status: Database["public"]["Enums"]["library_status"]
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          export_batch_id?: string | null
          exported_at?: string | null
          id?: string
          post_id: string
          review_id: string
          status?: Database["public"]["Enums"]["library_status"]
        }
        Update: {
          created_at?: string
          export_batch_id?: string | null
          exported_at?: string | null
          id?: string
          post_id?: string
          review_id?: string
          status?: Database["public"]["Enums"]["library_status"]
        }
        Relationships: [
          {
            foreignKeyName: "library_entries_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "library_entries_review_id_fkey"
            columns: ["review_id"]
            isOneToOne: true
            referencedRelation: "reviews"
            referencedColumns: ["id"]
          },
        ]
      }
      posts: {
        Row: {
          archive_url: string | null
          author_handle_hash: string | null
          classification_error: string | null
          collected_at: string
          external_id: string
          id: string
          language: string | null
          matched_phrases: string[]
          parent_text: string | null
          platform: string
          post_url: string
          posted_at: string | null
          rejected_at: string | null
          status: string
          text: string
        }
        ComputedFields: never
        Insert: {
          archive_url?: string | null
          author_handle_hash?: string | null
          classification_error?: string | null
          collected_at?: string
          external_id: string
          id?: string
          language?: string | null
          matched_phrases?: string[]
          parent_text?: string | null
          platform: string
          post_url: string
          posted_at?: string | null
          rejected_at?: string | null
          status?: string
          text: string
        }
        Update: {
          archive_url?: string | null
          author_handle_hash?: string | null
          classification_error?: string | null
          collected_at?: string
          external_id?: string
          id?: string
          language?: string | null
          matched_phrases?: string[]
          parent_text?: string | null
          platform?: string
          post_url?: string
          posted_at?: string | null
          rejected_at?: string | null
          status?: string
          text?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          created_at: string
          display_name: string | null
          id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          display_name?: string | null
          id: string
        }
        Update: {
          created_at?: string
          display_name?: string | null
          id?: string
        }
        Relationships: []
      }
      reference_posts: {
        Row: {
          id: string
          label_votes: NonNullable<Json>
          majority_label: string
          rationale_tokens: string[]
          source: string
          targets: string[]
          text: string
        }
        ComputedFields: never
        Insert: {
          id: string
          label_votes?: NonNullable<Json>
          majority_label: string
          rationale_tokens?: string[]
          source?: string
          targets?: string[]
          text: string
        }
        Update: {
          id?: string
          label_votes?: NonNullable<Json>
          majority_label?: string
          rationale_tokens?: string[]
          source?: string
          targets?: string[]
          text?: string
        }
        Relationships: []
      }
      reviews: {
        Row: {
          decision: Database["public"]["Enums"]["review_decision"]
          final_category: Database["public"]["Enums"]["speech_category"] | null
          final_label: string | null
          final_severity: number | null
          final_target_group: string | null
          id: string
          notes: string
          post_id: string
          reviewed_at: string
          reviewer_id: string
        }
        ComputedFields: never
        Insert: {
          decision: Database["public"]["Enums"]["review_decision"]
          final_category?: Database["public"]["Enums"]["speech_category"] | null
          final_label?: string | null
          final_severity?: number | null
          final_target_group?: string | null
          id?: string
          notes: string
          post_id: string
          reviewed_at?: string
          reviewer_id?: string
        }
        Update: {
          decision?: Database["public"]["Enums"]["review_decision"]
          final_category?: Database["public"]["Enums"]["speech_category"] | null
          final_label?: string | null
          final_severity?: number | null
          final_target_group?: string | null
          id?: string
          notes?: string
          post_id?: string
          reviewed_at?: string
          reviewer_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reviews_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      watchlist: {
        Row: {
          category: string
          created_at: string
          enabled: boolean
          id: string
          language: string
          phrase: string
          source: string | null
        }
        ComputedFields: never
        Insert: {
          category: string
          created_at?: string
          enabled?: boolean
          id?: string
          language?: string
          phrase: string
          source?: string | null
        }
        Update: {
          category?: string
          created_at?: string
          enabled?: boolean
          id?: string
          language?: string
          phrase?: string
          source?: string | null
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      acquire_collection_lease: {
        Args: { job_name: string; owner_id: string }
        Returns: boolean
      }
      collected_trend_counts: {
        Args: Record<PropertyKey, never>
        Returns: {
          language: string
          month_current: number
          month_previous: number
          total: number
          week_current: number
          week_previous: number
          year_current: number
          year_previous: number
        }[]
      }
      delete_expired_rejected_posts: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_staff: { Args: { _user_id: string }; Returns: boolean }
      renew_collection_lease: {
        Args: { job_name: string; owner_id: string }
        Returns: boolean
      }
      resume_collection_classifier: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      save_post_classification: {
        Args: { model_id: string; p_id: string; result: Json }
        Returns: boolean
      }
      similar_reference_posts: {
        Args: { k?: number; q: string }
        Returns: {
          id: string
          majority_label: string
          rationale_tokens: string[]
          similarity: number
          targets: string[]
          text: string
        }[]
      }
    }
    Enums: {
      app_role: "admin" | "reviewer"
      context_type:
        | "original"
        | "quote"
        | "news_reporting"
        | "counter_speech"
        | "satire"
        | "unclear"
      correction_status: "open" | "resolved"
      library_status: "active" | "corrected" | "withdrawn"
      review_decision: "confirm" | "reject" | "unsure"
      speech_category:
        | "none"
        | "hate_speech"
        | "genocide_incitement"
        | "genocide_support"
        | "genocide_denial_glorification"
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
    Enums: {
      app_role: ["admin", "reviewer"],
      context_type: [
        "original",
        "quote",
        "news_reporting",
        "counter_speech",
        "satire",
        "unclear",
      ],
      correction_status: ["open", "resolved"],
      library_status: ["active", "corrected", "withdrawn"],
      review_decision: ["confirm", "reject", "unsure"],
      speech_category: [
        "none",
        "hate_speech",
        "genocide_incitement",
        "genocide_support",
        "genocide_denial_glorification",
      ],
    },
  },
} as const
