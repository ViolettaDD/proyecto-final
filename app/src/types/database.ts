// ⚠ PROVISIONAL — NO EDITAR A MANO.
// El 30 nov 2026 no había acceso de CLI al proyecto alojado, así que este archivo se
// transcribió de docs/esquema-inicial/tablas_columnas.csv con el formato de
// `supabase gen types typescript`. Las relaciones (FK) son INFERIDAS.
// La dueña del proyecto lo REEMPLAZA con `npm run db:types` en cuanto tenga `npx supabase login`.
// Si hay conflicto en este archivo, se regenera (AGENTS.md, regla anti-choque 3).

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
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
          status: string
          vendor: string | null
        }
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
          status?: string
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
          status?: string
          vendor?: string | null
        }
        Relationships: [
          {
            foreignKeyName: 'assets_product_id_fkey'
            columns: ['product_id']
            isOneToOne: false
            referencedRelation: 'products'
            referencedColumns: ['id']
          },
        ]
      }
      categories: {
        Row: { id: number; name: string; slug: string }
        Insert: { id?: number; name: string; slug: string }
        Update: { id?: number; name?: string; slug?: string }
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
            foreignKeyName: 'kit_items_asset_id_fkey'
            columns: ['asset_id']
            isOneToOne: false
            referencedRelation: 'assets'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'kit_items_kit_id_fkey'
            columns: ['kit_id']
            isOneToOne: false
            referencedRelation: 'kits'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'kit_items_product_id_fkey'
            columns: ['product_id']
            isOneToOne: false
            referencedRelation: 'products'
            referencedColumns: ['id']
          },
        ]
      }
      kits: {
        Row: {
          available_count: number | null
          created_at: string
          description: string | null
          discount_pct: number | null
          id: number
          image_path: string | null
          image_url: string | null
          legacy_carts_count: number | null
          legacy_id: number | null
          legacy_web_id: number | null
          name: string
          published_on_web: boolean
          slug: string
          total_count: number | null
        }
        Insert: {
          available_count?: number | null
          created_at?: string
          description?: string | null
          discount_pct?: number | null
          id?: number
          image_path?: string | null
          image_url?: string | null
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
          created_at?: string
          description?: string | null
          discount_pct?: number | null
          id?: number
          image_path?: string | null
          image_url?: string | null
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
            foreignKeyName: 'product_images_product_id_fkey'
            columns: ['product_id']
            isOneToOne: false
            referencedRelation: 'products'
            referencedColumns: ['id']
          },
        ]
      }
      products: {
        Row: {
          category_id: number | null
          created_at: string
          description: string | null
          id: number
          model_number: string | null
          name: string
          slug: string
          vendor: string | null
        }
        Insert: {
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
            foreignKeyName: 'products_category_id_fkey'
            columns: ['category_id']
            isOneToOne: false
            referencedRelation: 'categories'
            referencedColumns: ['id']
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
            foreignKeyName: 'stock_items_product_id_fkey'
            columns: ['product_id']
            isOneToOne: false
            referencedRelation: 'products'
            referencedColumns: ['id']
          },
        ]
      }
    }
    Views: {
      v_catalogo: {
        Row: {
          category: string | null
          description: string | null
          id: number | null
          image_url: string | null
          model_number: string | null
          name: string | null
          serialized_units: number | null
          slug: string | null
          stock_units: number | null
          vendor: string | null
        }
        Relationships: []
      }
      v_kits: {
        Row: {
          available_count: number | null
          description: string | null
          id: number | null
          image_url: string | null
          items: Json | null
          name: string | null
          slug: string | null
        }
        Relationships: []
      }
    }
    Functions: { [_ in never]: never }
    Enums: { [_ in never]: never }
    CompositeTypes: { [_ in never]: never }
  }
}

type EsquemaPublico = Database['public']

export type Tables<T extends keyof (EsquemaPublico['Tables'] & EsquemaPublico['Views'])> =
  (EsquemaPublico['Tables'] & EsquemaPublico['Views'])[T] extends { Row: infer R } ? R : never
export type TablesInsert<T extends keyof EsquemaPublico['Tables']> = EsquemaPublico['Tables'][T]['Insert']
export type TablesUpdate<T extends keyof EsquemaPublico['Tables']> = EsquemaPublico['Tables'][T]['Update']
