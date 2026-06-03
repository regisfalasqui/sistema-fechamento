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
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      analysis_configs: {
        Row: {
          chart_config: Json | null
          chart_type: string
          columns_selected: string[] | null
          created_at: string | null
          file_id: string
          filters: Json | null
          id: string
          title: string
          updated_at: string | null
          user_id: string
        }
        Insert: {
          chart_config?: Json | null
          chart_type: string
          columns_selected?: string[] | null
          created_at?: string | null
          file_id: string
          filters?: Json | null
          id?: string
          title: string
          updated_at?: string | null
          user_id: string
        }
        Update: {
          chart_config?: Json | null
          chart_type?: string
          columns_selected?: string[] | null
          created_at?: string | null
          file_id?: string
          filters?: Json | null
          id?: string
          title?: string
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "analysis_configs_file_id_fkey"
            columns: ["file_id"]
            isOneToOne: false
            referencedRelation: "excel_files"
            referencedColumns: ["id"]
          },
        ]
      }
      excel_files: {
        Row: {
          created_at: string | null
          file_path: string
          file_size: number
          id: string
          name: string
          sheet_count: number | null
          status: string
          upload_date: string | null
          user_id: string
        }
        Insert: {
          created_at?: string | null
          file_path: string
          file_size?: number
          id?: string
          name: string
          sheet_count?: number | null
          status?: string
          upload_date?: string | null
          user_id: string
        }
        Update: {
          created_at?: string | null
          file_path?: string
          file_size?: number
          id?: string
          name?: string
          sheet_count?: number | null
          status?: string
          upload_date?: string | null
          user_id?: string
        }
        Relationships: []
      }
      extracted_data: {
        Row: {
          column_headers: string[] | null
          extracted_at: string | null
          file_id: string
          id: string
          row_count: number | null
          row_data: Json
          sheet_name: string
        }
        Insert: {
          column_headers?: string[] | null
          extracted_at?: string | null
          file_id: string
          id?: string
          row_count?: number | null
          row_data: Json
          sheet_name: string
        }
        Update: {
          column_headers?: string[] | null
          extracted_at?: string | null
          file_id?: string
          id?: string
          row_count?: number | null
          row_data?: Json
          sheet_name?: string
        }
        Relationships: [
          {
            foreignKeyName: "extracted_data_file_id_fkey"
            columns: ["file_id"]
            isOneToOne: false
            referencedRelation: "excel_files"
            referencedColumns: ["id"]
          },
        ]
      }
      observacoes: {
        Row: {
          created_at: string | null
          id: string
          texto: string
          user_id: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          texto: string
          user_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          texto?: string
          user_id?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          created_at: string | null
          data_nascimento: string | null
          email: string
          full_name: string | null
          id: string
          is_admin: boolean | null
          is_authorized: boolean | null
          permissions: Json | null
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          data_nascimento?: string | null
          email: string
          full_name?: string | null
          id: string
          is_admin?: boolean | null
          is_authorized?: boolean | null
          permissions?: Json | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          data_nascimento?: string | null
          email?: string
          full_name?: string | null
          id?: string
          is_admin?: boolean | null
          is_authorized?: boolean | null
          permissions?: Json | null
          updated_at?: string | null
        }
        Relationships: []
      }
      purchase_closings: {
        Row: {
          ano: number | null
          cadastro: number | null
          cod: number | null
          comprador: string | null
          created_at: string | null
          desconto: number | null
          fornecedor: string | null
          id: string
          import_id: string | null
          mes: string | null
          outras_desp: number | null
          status: string | null
          total: number | null
          user_id: string
        }
        Insert: {
          ano?: number | null
          cadastro?: number | null
          cod?: number | null
          comprador?: string | null
          created_at?: string | null
          desconto?: number | null
          fornecedor?: string | null
          id?: string
          import_id?: string | null
          mes?: string | null
          outras_desp?: number | null
          status?: string | null
          total?: number | null
          user_id?: string
        }
        Update: {
          ano?: number | null
          cadastro?: number | null
          cod?: number | null
          comprador?: string | null
          created_at?: string | null
          desconto?: number | null
          fornecedor?: string | null
          id?: string
          import_id?: string | null
          mes?: string | null
          outras_desp?: number | null
          status?: string | null
          total?: number | null
          user_id?: string
        }
        Relationships: []
      }
      spreadsheet_rows: {
        Row: {
          alterado_por: string | null
          created_at: string | null
          criado_por: string | null
          data: string | null
          fornecedor: string | null
          id: string
          observacao: string | null
          operacao: string | null
          user_id: string
          valor_op: number | null
          vendedor: string | null
        }
        Insert: {
          alterado_por?: string | null
          created_at?: string | null
          criado_por?: string | null
          data?: string | null
          fornecedor?: string | null
          id?: string
          observacao?: string | null
          operacao?: string | null
          user_id: string
          valor_op?: number | null
          vendedor?: string | null
        }
        Update: {
          alterado_por?: string | null
          created_at?: string | null
          criado_por?: string | null
          data?: string | null
          fornecedor?: string | null
          id?: string
          observacao?: string | null
          operacao?: string | null
          user_id?: string
          valor_op?: number | null
          vendedor?: string | null
        }
        Relationships: []
      }
      vendedores: {
        Row: {
          created_at: string | null
          id: string
          nome: string
          user_id: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          nome: string
          user_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          nome?: string
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      admin_change_password: {
        Args: { new_password: string; target_user_id: string }
        Returns: boolean
      }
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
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
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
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
