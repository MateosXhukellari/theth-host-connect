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
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      guesthouses: {
        Row: {
          backup_guesthouse_id: string | null
          created_at: string
          distance_km: number
          host_name: string
          id: string
          name: string
          sort_order: number
          walking_hint: string
          walking_minutes: number
        }
        ComputedFields: never
        Insert: {
          backup_guesthouse_id?: string | null
          created_at?: string
          distance_km: number
          host_name: string
          id?: string
          name: string
          sort_order?: number
          walking_hint: string
          walking_minutes: number
        }
        Update: {
          backup_guesthouse_id?: string | null
          created_at?: string
          distance_km?: number
          host_name?: string
          id?: string
          name?: string
          sort_order?: number
          walking_hint?: string
          walking_minutes?: number
        }
        Relationships: [
          {
            foreignKeyName: "guesthouses_backup_guesthouse_id_fkey"
            columns: ["backup_guesthouse_id"]
            isOneToOne: false
            referencedRelation: "guesthouses"
            referencedColumns: ["id"]
          },
        ]
      }
      licensed_drivers: {
        Row: {
          created_at: string
          id: string
          name: string
          price_lek: number
          sort_order: number
          vehicle: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
          price_lek: number
          sort_order?: number
          vehicle: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          price_lek?: number
          sort_order?: number
          vehicle?: string
        }
        Relationships: []
      }
      pickup_requests: {
        Row: {
          arrival_at: string
          arrival_point: string
          cancelled_at: string | null
          created_at: string
          guesthouse_id: string
          id: string
          luggage: string
          meeting_point: string | null
          note: string
          people: number
          pickup_time: string | null
          price_lek: number | null
          reminded_at: string | null
          replied_at: string | null
          reply_en: string | null
          reply_option: string | null
          reply_sq: string | null
          request_en: string
          request_sq: string
          status: string
          tier: number
          tier_history: NonNullable<Json>
          tourist_lang: string
          vehicle: string | null
        }
        ComputedFields: never
        Insert: {
          arrival_at: string
          arrival_point: string
          cancelled_at?: string | null
          created_at?: string
          guesthouse_id: string
          id?: string
          luggage: string
          meeting_point?: string | null
          note?: string
          people: number
          pickup_time?: string | null
          price_lek?: number | null
          reminded_at?: string | null
          replied_at?: string | null
          reply_en?: string | null
          reply_option?: string | null
          reply_sq?: string | null
          request_en: string
          request_sq: string
          status?: string
          tier?: number
          tier_history?: NonNullable<Json>
          tourist_lang?: string
          vehicle?: string | null
        }
        Update: {
          arrival_at?: string
          arrival_point?: string
          cancelled_at?: string | null
          created_at?: string
          guesthouse_id?: string
          id?: string
          luggage?: string
          meeting_point?: string | null
          note?: string
          people?: number
          pickup_time?: string | null
          price_lek?: number | null
          reminded_at?: string | null
          replied_at?: string | null
          reply_en?: string | null
          reply_option?: string | null
          reply_sq?: string | null
          request_en?: string
          request_sq?: string
          status?: string
          tier?: number
          tier_history?: NonNullable<Json>
          tourist_lang?: string
          vehicle?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "pickup_requests_guesthouse_id_fkey"
            columns: ["guesthouse_id"]
            isOneToOne: false
            referencedRelation: "guesthouses"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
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
