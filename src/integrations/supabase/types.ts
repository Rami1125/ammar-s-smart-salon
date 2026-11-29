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
      activity_log: {
        Row: {
          appointment_id: string | null
          created_at: string
          description: string | null
          event_type: string
          id: string
          performed_by: string
        }
        Insert: {
          appointment_id?: string | null
          created_at?: string
          description?: string | null
          event_type: string
          id?: string
          performed_by?: string
        }
        Update: {
          appointment_id?: string | null
          created_at?: string
          description?: string | null
          event_type?: string
          id?: string
          performed_by?: string
        }
        Relationships: []
      }
      appointment_products: {
        Row: {
          appointment_id: string
          price: number
          product_id: string
        }
        Insert: {
          appointment_id: string
          price: number
          product_id: string
        }
        Update: {
          appointment_id?: string
          price?: number
          product_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "appointment_products_appointment_id_fkey"
            columns: ["appointment_id"]
            isOneToOne: false
            referencedRelation: "appointments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointment_products_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      appointments: {
        Row: {
          code: string
          created_at: string
          customer_id: string
          duration_min: number
          ends_at: string
          id: string
          language: string
          notes: string | null
          price: number
          service_id: string
          stamped: boolean
          starts_at: string
          status: Database["public"]["Enums"]["appt_status"]
          updated_at: string
        }
        Insert: {
          code?: string
          created_at?: string
          customer_id: string
          duration_min: number
          ends_at: string
          id?: string
          language?: string
          notes?: string | null
          price?: number
          service_id: string
          stamped?: boolean
          starts_at: string
          status?: Database["public"]["Enums"]["appt_status"]
          updated_at?: string
        }
        Update: {
          code?: string
          created_at?: string
          customer_id?: string
          duration_min?: number
          ends_at?: string
          id?: string
          language?: string
          notes?: string | null
          price?: number
          service_id?: string
          stamped?: boolean
          starts_at?: string
          status?: Database["public"]["Enums"]["appt_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "appointments_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointments_service_id_fkey"
            columns: ["service_id"]
            isOneToOne: false
            referencedRelation: "services"
            referencedColumns: ["id"]
          },
        ]
      }
      blocked_times: {
        Row: {
          created_at: string
          ends_at: string
          id: string
          reason: string | null
          starts_at: string
        }
        Insert: {
          created_at?: string
          ends_at: string
          id?: string
          reason?: string | null
          starts_at: string
        }
        Update: {
          created_at?: string
          ends_at?: string
          id?: string
          reason?: string | null
          starts_at?: string
        }
        Relationships: []
      }
      business_settings: {
        Row: {
          default_duration_min: number
          fixed_rest_day: string
          hours_mode: string
          id: boolean
          location: string
          timezone: string
          vip_reward_ar: string
          vip_reward_he: string
          vip_threshold: number
          whatsapp: string
        }
        Insert: {
          default_duration_min?: number
          fixed_rest_day?: string
          hours_mode?: string
          id?: boolean
          location?: string
          timezone?: string
          vip_reward_ar?: string
          vip_reward_he?: string
          vip_threshold?: number
          whatsapp?: string
        }
        Update: {
          default_duration_min?: number
          fixed_rest_day?: string
          hours_mode?: string
          id?: boolean
          location?: string
          timezone?: string
          vip_reward_ar?: string
          vip_reward_he?: string
          vip_threshold?: number
          whatsapp?: string
        }
        Relationships: []
      }
      customers: {
        Row: {
          completed_visits: number
          created_at: string
          full_name: string
          id: string
          language: string
          last_visit: string | null
          member_no: number
          phone: string
          rewards_redeemed: number
        }
        Insert: {
          completed_visits?: number
          created_at?: string
          full_name: string
          id?: string
          language?: string
          last_visit?: string | null
          member_no?: number
          phone: string
          rewards_redeemed?: number
        }
        Update: {
          completed_visits?: number
          created_at?: string
          full_name?: string
          id?: string
          language?: string
          last_visit?: string | null
          member_no?: number
          phone?: string
          rewards_redeemed?: number
        }
        Relationships: []
      }
      products: {
        Row: {
          active: boolean
          id: string
          image_key: string | null
          name_ar: string
          name_he: string
          price: number
          sort: number
        }
        Insert: {
          active?: boolean
          id?: string
          image_key?: string | null
          name_ar: string
          name_he: string
          price: number
          sort?: number
        }
        Update: {
          active?: boolean
          id?: string
          image_key?: string | null
          name_ar?: string
          name_he?: string
          price?: number
          sort?: number
        }
        Relationships: []
      }
      services: {
        Row: {
          active: boolean
          category: Database["public"]["Enums"]["service_category"]
          duration_min: number
          id: string
          image_key: string | null
          name_ar: string
          name_he: string
          price: number
          sort: number
        }
        Insert: {
          active?: boolean
          category: Database["public"]["Enums"]["service_category"]
          duration_min?: number
          id?: string
          image_key?: string | null
          name_ar: string
          name_he: string
          price: number
          sort?: number
        }
        Update: {
          active?: boolean
          category?: Database["public"]["Enums"]["service_category"]
          duration_min?: number
          id?: string
          image_key?: string | null
          name_ar?: string
          name_he?: string
          price?: number
          sort?: number
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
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
      working_days: {
        Row: {
          close_time: string
          day: string
          open_time: string
          updated_at: string
        }
        Insert: {
          close_time: string
          day: string
          open_time: string
          updated_at?: string
        }
        Update: {
          close_time?: string
          day?: string
          open_time?: string
          updated_at?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      admin_block_time: {
        Args: { _day: string; _from: string; _reason: string; _to: string }
        Returns: string
      }
      admin_redeem_reward: {
        Args: { _customer_id: string }
        Returns: undefined
      }
      admin_set_status: {
        Args: {
          _appointment_id: string
          _status: Database["public"]["Enums"]["appt_status"]
        }
        Returns: Json
      }
      book_appointment: {
        Args: {
          _day: string
          _full_name: string
          _language?: string
          _notes?: string
          _phone: string
          _product_ids?: string[]
          _service_id: string
          _time: string
        }
        Returns: Json
      }
      get_availability: {
        Args: { _day: string; _service_id: string }
        Returns: {
          slot_time: string
          starts_at: string
          state: string
        }[]
      }
      get_vip_card: {
        Args: { _member_no: number; _phone: string }
        Returns: Json
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_admin: { Args: never; Returns: boolean }
    }
    Enums: {
      app_role: "admin"
      appt_status:
        | "PENDING"
        | "CONFIRMED"
        | "ARRIVED"
        | "COMPLETED"
        | "CANCELLED"
        | "NO_SHOW"
      service_category: "haircut_adult" | "haircut_child" | "beard" | "facial"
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
      app_role: ["admin"],
      appt_status: [
        "PENDING",
        "CONFIRMED",
        "ARRIVED",
        "COMPLETED",
        "CANCELLED",
        "NO_SHOW",
      ],
      service_category: ["haircut_adult", "haircut_child", "beard", "facial"],
    },
  },
} as const
