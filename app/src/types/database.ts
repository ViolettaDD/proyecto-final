// GENERADO con `npm run db:types`. NO EDITAR A MANO.
// Si hay conflicto en este archivo, se regenera (AGENTS.md, regla anti-choque 3).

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
      assets: {
        Row: {
          ain: string | null
          cost_price: number | null
          created_at: string
          daily_rate: number | null
          id: number
          legacy_id: number | null
          model_number: string | null
          name: string
          notes: string | null
          product_id: number
          published_on_web: boolean
          purchased_on: string | null
          serial_number: string | null
          status: Database["public"]["Enums"]["unit_status"]
          vendor: string | null
        }
        ComputedFields: never
        Insert: {
          ain?: string | null
          cost_price?: number | null
          created_at?: string
          daily_rate?: number | null
          id?: number
          legacy_id?: number | null
          model_number?: string | null
          name: string
          notes?: string | null
          product_id: number
          published_on_web?: boolean
          purchased_on?: string | null
          serial_number?: string | null
          status?: Database["public"]["Enums"]["unit_status"]
          vendor?: string | null
        }
        Update: {
          ain?: string | null
          cost_price?: number | null
          created_at?: string
          daily_rate?: number | null
          id?: number
          legacy_id?: number | null
          model_number?: string | null
          name?: string
          notes?: string | null
          product_id?: number
          published_on_web?: boolean
          purchased_on?: string | null
          serial_number?: string | null
          status?: Database["public"]["Enums"]["unit_status"]
          vendor?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "assets_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "assets_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "v_catalogo"
            referencedColumns: ["id"]
          },
        ]
      }
      authorized_emails: {
        Row: {
          created_at: string
          created_by: string | null
          email: string
          role: Database["public"]["Enums"]["user_role"]
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          email: string
          role?: Database["public"]["Enums"]["user_role"]
        }
        Update: {
          created_at?: string
          created_by?: string | null
          email?: string
          role?: Database["public"]["Enums"]["user_role"]
        }
        Relationships: []
      }
      carts: {
        Row: {
          ends_at: string | null
          items: NonNullable<Json>
          profile_id: string
          starts_at: string | null
          student_note: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ends_at?: string | null
          items?: NonNullable<Json>
          profile_id: string
          starts_at?: string | null
          student_note?: string | null
          updated_at?: string
        }
        Update: {
          ends_at?: string | null
          items?: NonNullable<Json>
          profile_id?: string
          starts_at?: string | null
          student_note?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "carts_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      categories: {
        Row: {
          id: number
          name: string
          slug: string
        }
        ComputedFields: never
        Insert: {
          id?: number
          name: string
          slug: string
        }
        Update: {
          id?: number
          name?: string
          slug?: string
        }
        Relationships: []
      }
      holidays: {
        Row: {
          day: string
          name_en: string
          name_es: string
        }
        ComputedFields: never
        Insert: {
          day: string
          name_en: string
          name_es: string
        }
        Update: {
          day?: string
          name_en?: string
          name_es?: string
        }
        Relationships: []
      }
      kit_items: {
        Row: {
          asset_id: number | null
          id: number
          kit_id: number
          product_id: number
          quantity: number
          source: string | null
        }
        ComputedFields: never
        Insert: {
          asset_id?: number | null
          id?: number
          kit_id: number
          product_id: number
          quantity?: number
          source?: string | null
        }
        Update: {
          asset_id?: number | null
          id?: number
          kit_id?: number
          product_id?: number
          quantity?: number
          source?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "kit_items_asset_id_fkey"
            columns: ["asset_id"]
            isOneToOne: false
            referencedRelation: "assets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "kit_items_kit_id_fkey"
            columns: ["kit_id"]
            isOneToOne: false
            referencedRelation: "kits"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "kit_items_kit_id_fkey"
            columns: ["kit_id"]
            isOneToOne: false
            referencedRelation: "v_kits"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "kit_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "kit_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "v_catalogo"
            referencedColumns: ["id"]
          },
        ]
      }
      kits: {
        Row: {
          available_count: number | null
          capacity: number | null
          created_at: string
          description: string | null
          discount_pct: number | null
          id: number
          image_path: string | null
          image_url: string | null
          kind: string
          legacy_carts_count: number | null
          legacy_id: number | null
          legacy_web_id: number | null
          name: string
          published_on_web: boolean
          slug: string
          total_count: number | null
        }
        ComputedFields: never
        Insert: {
          available_count?: number | null
          capacity?: number | null
          created_at?: string
          description?: string | null
          discount_pct?: number | null
          id?: number
          image_path?: string | null
          image_url?: string | null
          kind?: string
          legacy_carts_count?: number | null
          legacy_id?: number | null
          legacy_web_id?: number | null
          name: string
          published_on_web?: boolean
          slug: string
          total_count?: number | null
        }
        Update: {
          available_count?: number | null
          capacity?: number | null
          created_at?: string
          description?: string | null
          discount_pct?: number | null
          id?: number
          image_path?: string | null
          image_url?: string | null
          kind?: string
          legacy_carts_count?: number | null
          legacy_id?: number | null
          legacy_web_id?: number | null
          name?: string
          published_on_web?: boolean
          slug?: string
          total_count?: number | null
        }
        Relationships: []
      }
      product_images: {
        Row: {
          id: number
          is_primary: boolean
          original_filename: string | null
          product_id: number
          sort_order: number
          storage_path: string
          url: string
        }
        ComputedFields: never
        Insert: {
          id?: number
          is_primary?: boolean
          original_filename?: string | null
          product_id: number
          sort_order?: number
          storage_path: string
          url: string
        }
        Update: {
          id?: number
          is_primary?: boolean
          original_filename?: string | null
          product_id?: number
          sort_order?: number
          storage_path?: string
          url?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_images_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "product_images_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "v_catalogo"
            referencedColumns: ["id"]
          },
        ]
      }
      products: {
        Row: {
          after_hours_allowed: boolean
          category_id: number | null
          created_at: string
          description: string | null
          id: number
          model_number: string | null
          name: string
          slug: string
          vendor: string | null
        }
        ComputedFields: never
        Insert: {
          after_hours_allowed?: boolean
          category_id?: number | null
          created_at?: string
          description?: string | null
          id?: number
          model_number?: string | null
          name: string
          slug: string
          vendor?: string | null
        }
        Update: {
          after_hours_allowed?: boolean
          category_id?: number | null
          created_at?: string
          description?: string | null
          id?: number
          model_number?: string | null
          name?: string
          slug?: string
          vendor?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "products_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          account_status: Database["public"]["Enums"]["account_status"]
          block_reason: string | null
          blocked_until: string | null
          career: string | null
          created_at: string
          email: string
          full_name: string
          id: string
          phone: string | null
          role: Database["public"]["Enums"]["user_role"]
          semester: number | null
          student_code: string | null
          updated_at: string
          effective_status: Database["public"]["Enums"]["account_status"] | null
        }
        ComputedFields: "effective_status"
        Insert: {
          account_status?: Database["public"]["Enums"]["account_status"]
          block_reason?: string | null
          blocked_until?: string | null
          career?: string | null
          created_at?: string
          email: string
          full_name: string
          id: string
          phone?: string | null
          role?: Database["public"]["Enums"]["user_role"]
          semester?: number | null
          student_code?: string | null
          updated_at?: string
        }
        Update: {
          account_status?: Database["public"]["Enums"]["account_status"]
          block_reason?: string | null
          blocked_until?: string | null
          career?: string | null
          created_at?: string
          email?: string
          full_name?: string
          id?: string
          phone?: string | null
          role?: Database["public"]["Enums"]["user_role"]
          semester?: number | null
          student_code?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      reservation_admin_notes: {
        Row: {
          note: string
          reservation_id: number
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          note: string
          reservation_id: number
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          note?: string
          reservation_id?: number
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "reservation_admin_notes_reservation_id_fkey"
            columns: ["reservation_id"]
            isOneToOne: true
            referencedRelation: "reservations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reservation_admin_notes_reservation_id_fkey"
            columns: ["reservation_id"]
            isOneToOne: true
            referencedRelation: "v_admin_requests"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reservation_admin_notes_reservation_id_fkey"
            columns: ["reservation_id"]
            isOneToOne: true
            referencedRelation: "v_today_reservations"
            referencedColumns: ["id"]
          },
        ]
      }
      reservation_events: {
        Row: {
          changed_at: string
          changed_by: string | null
          from_status: Database["public"]["Enums"]["reservation_status"] | null
          id: number
          reservation_id: number
          to_status: Database["public"]["Enums"]["reservation_status"]
        }
        ComputedFields: never
        Insert: {
          changed_at?: string
          changed_by?: string | null
          from_status?: Database["public"]["Enums"]["reservation_status"] | null
          id?: never
          reservation_id: number
          to_status: Database["public"]["Enums"]["reservation_status"]
        }
        Update: {
          changed_at?: string
          changed_by?: string | null
          from_status?: Database["public"]["Enums"]["reservation_status"] | null
          id?: never
          reservation_id?: number
          to_status?: Database["public"]["Enums"]["reservation_status"]
        }
        Relationships: [
          {
            foreignKeyName: "reservation_events_reservation_id_fkey"
            columns: ["reservation_id"]
            isOneToOne: false
            referencedRelation: "reservations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reservation_events_reservation_id_fkey"
            columns: ["reservation_id"]
            isOneToOne: false
            referencedRelation: "v_admin_requests"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reservation_events_reservation_id_fkey"
            columns: ["reservation_id"]
            isOneToOne: false
            referencedRelation: "v_today_reservations"
            referencedColumns: ["id"]
          },
        ]
      }
      reservation_items: {
        Row: {
          asset_id: number | null
          ends_at: string
          id: number
          item_name: string
          kit_id: number | null
          quantity: number
          reservation_id: number
          starts_at: string
          stock_item_id: number | null
          unit_label: string | null
        }
        ComputedFields: never
        Insert: {
          asset_id?: number | null
          ends_at: string
          id?: never
          item_name: string
          kit_id?: number | null
          quantity?: number
          reservation_id: number
          starts_at: string
          stock_item_id?: number | null
          unit_label?: string | null
        }
        Update: {
          asset_id?: number | null
          ends_at?: string
          id?: never
          item_name?: string
          kit_id?: number | null
          quantity?: number
          reservation_id?: number
          starts_at?: string
          stock_item_id?: number | null
          unit_label?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "reservation_items_asset_id_fkey"
            columns: ["asset_id"]
            isOneToOne: false
            referencedRelation: "assets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reservation_items_kit_id_fkey"
            columns: ["kit_id"]
            isOneToOne: false
            referencedRelation: "kits"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reservation_items_kit_id_fkey"
            columns: ["kit_id"]
            isOneToOne: false
            referencedRelation: "v_kits"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reservation_items_reservation_id_fkey"
            columns: ["reservation_id"]
            isOneToOne: false
            referencedRelation: "reservations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reservation_items_reservation_id_fkey"
            columns: ["reservation_id"]
            isOneToOne: false
            referencedRelation: "v_admin_requests"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reservation_items_reservation_id_fkey"
            columns: ["reservation_id"]
            isOneToOne: false
            referencedRelation: "v_today_reservations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reservation_items_stock_item_id_fkey"
            columns: ["stock_item_id"]
            isOneToOne: false
            referencedRelation: "stock_items"
            referencedColumns: ["id"]
          },
        ]
      }
      reservation_settings: {
        Row: {
          cancel_min_minutes: number
          id: boolean
          pickup_tolerance_minutes: number
          preparation_minutes: number
        }
        ComputedFields: never
        Insert: {
          cancel_min_minutes?: number
          id?: boolean
          pickup_tolerance_minutes?: number
          preparation_minutes?: number
        }
        Update: {
          cancel_min_minutes?: number
          id?: boolean
          pickup_tolerance_minutes?: number
          preparation_minutes?: number
        }
        Relationships: []
      }
      reservations: {
        Row: {
          approved_at: string | null
          approved_by: string | null
          cancel_reason: string | null
          cancelled_by: string | null
          code: number
          created_at: string
          ends_at: string
          id: number
          picked_up_at: string | null
          profile_id: string
          request_key: string | null
          returned_at: string | null
          starts_at: string
          status: Database["public"]["Enums"]["reservation_status"]
          status_changed_at: string
          student_note: string | null
        }
        ComputedFields: never
        Insert: {
          approved_at?: string | null
          approved_by?: string | null
          cancel_reason?: string | null
          cancelled_by?: string | null
          code?: number
          created_at?: string
          ends_at: string
          id?: never
          picked_up_at?: string | null
          profile_id: string
          request_key?: string | null
          returned_at?: string | null
          starts_at: string
          status?: Database["public"]["Enums"]["reservation_status"]
          status_changed_at?: string
          student_note?: string | null
        }
        Update: {
          approved_at?: string | null
          approved_by?: string | null
          cancel_reason?: string | null
          cancelled_by?: string | null
          code?: number
          created_at?: string
          ends_at?: string
          id?: never
          picked_up_at?: string | null
          profile_id?: string
          request_key?: string | null
          returned_at?: string | null
          starts_at?: string
          status?: Database["public"]["Enums"]["reservation_status"]
          status_changed_at?: string
          student_note?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "reservations_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      stock_items: {
        Row: {
          created_at: string
          id: number
          legacy_id: number | null
          name: string
          notes: string | null
          product_id: number
          published_on_web: boolean
          quantity: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: number
          legacy_id?: number | null
          name: string
          notes?: string | null
          product_id: number
          published_on_web?: boolean
          quantity?: number
        }
        Update: {
          created_at?: string
          id?: number
          legacy_id?: number | null
          name?: string
          notes?: string | null
          product_id?: number
          published_on_web?: boolean
          quantity?: number
        }
        Relationships: [
          {
            foreignKeyName: "stock_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stock_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "v_catalogo"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      v_admin_requests: {
        Row: {
          admin_note: string | null
          approved_at: string | null
          approved_by: string | null
          cancel_reason: string | null
          cancelled_by: string | null
          code: number | null
          conflicts_with: number | null
          conflicts_with_code: number | null
          created_at: string | null
          email: string | null
          ends_at: string | null
          full_name: string | null
          has_conflict: boolean | null
          id: number | null
          items: Json | null
          items_count: number | null
          picked_up_at: string | null
          profile_id: string | null
          request_key: string | null
          returned_at: string | null
          starts_at: string | null
          status: Database["public"]["Enums"]["reservation_status"] | null
          status_changed_at: string | null
          student_note: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "reservations_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      v_catalogo: {
        Row: {
          after_hours_allowed: boolean | null
          category: string | null
          category_id: number | null
          description: string | null
          id: number | null
          image_url: string | null
          images: Json | null
          maintenance_units: number | null
          model_number: string | null
          name: string | null
          serialized_units: number | null
          slug: string | null
          stock_units: number | null
          total_units: number | null
          vendor: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "products_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
        ]
      }
      v_kits: {
        Row: {
          available_count: number | null
          capacity: number | null
          description: string | null
          id: number | null
          image_url: string | null
          is_available: boolean | null
          items: Json | null
          kind: string | null
          name: string | null
          parts_count: number | null
          slug: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      v_reservation_items: {
        Row: {
          asset_id: number | null
          ends_at: string | null
          id: number | null
          image_url: string | null
          kind: string | null
          kit_id: number | null
          name: string | null
          quantity: number | null
          reservation_id: number | null
          starts_at: string | null
          stock_item_id: number | null
          unit_label: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "reservation_items_asset_id_fkey"
            columns: ["asset_id"]
            isOneToOne: false
            referencedRelation: "assets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reservation_items_kit_id_fkey"
            columns: ["kit_id"]
            isOneToOne: false
            referencedRelation: "kits"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reservation_items_kit_id_fkey"
            columns: ["kit_id"]
            isOneToOne: false
            referencedRelation: "v_kits"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reservation_items_reservation_id_fkey"
            columns: ["reservation_id"]
            isOneToOne: false
            referencedRelation: "reservations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reservation_items_reservation_id_fkey"
            columns: ["reservation_id"]
            isOneToOne: false
            referencedRelation: "v_admin_requests"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reservation_items_reservation_id_fkey"
            columns: ["reservation_id"]
            isOneToOne: false
            referencedRelation: "v_today_reservations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reservation_items_stock_item_id_fkey"
            columns: ["stock_item_id"]
            isOneToOne: false
            referencedRelation: "stock_items"
            referencedColumns: ["id"]
          },
        ]
      }
      v_today_reservations: {
        Row: {
          admin_note: string | null
          approved_at: string | null
          approved_by: string | null
          cancel_reason: string | null
          cancelled_by: string | null
          code: number | null
          conflicts_with: number | null
          conflicts_with_code: number | null
          created_at: string | null
          email: string | null
          ends_at: string | null
          full_name: string | null
          has_conflict: boolean | null
          id: number | null
          items: Json | null
          items_count: number | null
          picked_up_at: string | null
          picks_up_today: boolean | null
          profile_id: string | null
          request_key: string | null
          returned_at: string | null
          returns_today: boolean | null
          starts_at: string | null
          status: Database["public"]["Enums"]["reservation_status"] | null
          status_changed_at: string | null
          student_note: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "reservations_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      admin_update_reservation_items: {
        Args: { p_items: Json; p_reservation_id: number }
        Returns: undefined
      }
      block_student: {
        Args: { p_reason: string; p_reservation_id?: number; p_user_id: string }
        Returns: {
          account_status: Database["public"]["Enums"]["account_status"]
          block_reason: string | null
          blocked_until: string | null
          career: string | null
          created_at: string
          email: string
          full_name: string
          id: string
          phone: string | null
          role: Database["public"]["Enums"]["user_role"]
          semester: number | null
          student_code: string | null
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "profiles"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      bookable_units: {
        Args: { p_product_id: number }
        Returns: {
          ain: string | null
          cost_price: number | null
          created_at: string
          daily_rate: number | null
          id: number
          legacy_id: number | null
          model_number: string | null
          name: string
          notes: string | null
          product_id: number
          published_on_web: boolean
          purchased_on: string | null
          serial_number: string | null
          status: Database["public"]["Enums"]["unit_status"]
          vendor: string | null
        }[]
        SetofOptions: {
          from: "*"
          to: "assets"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      cancel_reservation: {
        Args: { p_reason: string; p_reservation_id: number }
        Returns: {
          approved_at: string | null
          approved_by: string | null
          cancel_reason: string | null
          cancelled_by: string | null
          code: number
          created_at: string
          ends_at: string
          id: number
          picked_up_at: string | null
          profile_id: string
          request_key: string | null
          returned_at: string | null
          starts_at: string
          status: Database["public"]["Enums"]["reservation_status"]
          status_changed_at: string
          student_note: string | null
        }
        SetofOptions: {
          from: "*"
          to: "reservations"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      change_request_status: {
        Args: {
          p_admin_note?: string
          p_reservation_id: number
          p_status: Database["public"]["Enums"]["reservation_status"]
        }
        Returns: {
          approved_at: string | null
          approved_by: string | null
          cancel_reason: string | null
          cancelled_by: string | null
          code: number
          created_at: string
          ends_at: string
          id: number
          picked_up_at: string | null
          profile_id: string
          request_key: string | null
          returned_at: string | null
          starts_at: string
          status: Database["public"]["Enums"]["reservation_status"]
          status_changed_at: string
          student_note: string | null
        }
        SetofOptions: {
          from: "*"
          to: "reservations"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      check_cart: {
        Args: { p_ends_at: string; p_items: Json; p_starts_at: string }
        Returns: {
          item_index: number
          reason: string
        }[]
      }
      create_request: {
        Args: {
          p_ends_at: string
          p_items: Json
          p_request_key?: string
          p_starts_at: string
          p_student_note?: string
        }
        Returns: {
          code: number
          reservation_id: number
        }[]
      }
      effective_status: {
        Args: {
          p: Omit<
            Database["public"]["Tables"]["profiles"]["Row"],
            Database["public"]["Tables"]["profiles"]["ComputedFields"]
          >
        }
        Returns: Database["public"]["Enums"]["account_status"]
      }
      is_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_blocked: { Args: { p_user_id: string }; Returns: boolean }
      is_schedule_allowed: {
        Args: { p_ends_at: string; p_product_id: number; p_starts_at: string }
        Returns: boolean
      }
      kit_parts: {
        Args: { p_kit_id: number }
        Returns: {
          asset_id: number
          product_id: number
          quantity: number
        }[]
      }
      mark_expired: { Args: Record<PropertyKey, never>; Returns: undefined }
      request_conflict: { Args: { p_reservation_id: number }; Returns: number }
      search_availability: {
        Args: {
          p_ends_at: string
          p_kind?: string
          p_query?: string
          p_starts_at: string
        }
        Returns: {
          free_units: number
          item_id: number
          kind: string
          name: string
          units: Json
        }[]
      }
      touches_holiday: {
        Args: { p_ends_at: string; p_starts_at: string }
        Returns: boolean
      }
      unblock_student: {
        Args: { p_user_id: string }
        Returns: {
          account_status: Database["public"]["Enums"]["account_status"]
          block_reason: string | null
          blocked_until: string | null
          career: string | null
          created_at: string
          email: string
          full_name: string
          id: string
          phone: string | null
          role: Database["public"]["Enums"]["user_role"]
          semester: number | null
          student_code: string | null
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "profiles"
          isOneToOne: true
          isSetofReturn: false
        }
      }
    }
    Enums: {
      account_status: "active" | "blocked" | "deactivated"
      reservation_status:
        | "pending"
        | "approved"
        | "declined"
        | "cancelled"
        | "not_picked_up"
        | "in_progress"
        | "overdue"
        | "completed"
      unit_status: "available" | "occupied" | "maintenance" | "damaged" | "lost"
      user_role: "student" | "admin"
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
      account_status: ["active", "blocked", "deactivated"],
      reservation_status: [
        "pending",
        "approved",
        "declined",
        "cancelled",
        "not_picked_up",
        "in_progress",
        "overdue",
        "completed",
      ],
      unit_status: ["available", "occupied", "maintenance", "damaged", "lost"],
      user_role: ["student", "admin"],
    },
  },
} as const
