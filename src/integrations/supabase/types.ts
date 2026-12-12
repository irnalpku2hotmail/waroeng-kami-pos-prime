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
    PostgrestVersion: "12.2.3"
  }
  public: {
    Tables: {
      bundle_items: {
        Row: {
          bundle_id: string
          created_at: string
          id: string
          product_id: string
          quantity: number
        }
        ComputedFields: never
        Insert: {
          bundle_id: string
          created_at?: string
          id?: string
          product_id: string
          quantity?: number
        }
        Update: {
          bundle_id?: string
          created_at?: string
          id?: string
          product_id?: string
          quantity?: number
        }
        Relationships: [
          {
            foreignKeyName: "bundle_items_bundle_id_fkey"
            columns: ["bundle_id"]
            isOneToOne: false
            referencedRelation: "bundles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bundle_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      bundles: {
        Row: {
          bundle_type: string
          created_at: string
          description: string | null
          discount_price: number
          id: string
          image_url: string | null
          name: string
          original_price: number
          savings_amount: number | null
          savings_percentage: number | null
          slug: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          bundle_type?: string
          created_at?: string
          description?: string | null
          discount_price?: number
          id?: string
          image_url?: string | null
          name: string
          original_price?: number
          savings_amount?: never
          savings_percentage?: never
          slug: string
          status?: string
          updated_at?: string
        }
        Update: {
          bundle_type?: string
          created_at?: string
          description?: string | null
          discount_price?: number
          id?: string
          image_url?: string | null
          name?: string
          original_price?: number
          savings_amount?: never
          savings_percentage?: never
          slug?: string
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      categories: {
        Row: {
          created_at: string
          description: string | null
          icon_url: string | null
          id: string
          is_active: boolean
          name: string
          slug: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          icon_url?: string | null
          id?: string
          is_active?: boolean
          name: string
          slug?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          icon_url?: string | null
          id?: string
          is_active?: boolean
          name?: string
          slug?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      credit_payments: {
        Row: {
          created_at: string
          id: string
          notes: string | null
          payment_amount: number
          payment_date: string
          transaction_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          notes?: string | null
          payment_amount?: number
          payment_date?: string
          transaction_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          notes?: string | null
          payment_amount?: number
          payment_date?: string
          transaction_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "credit_payments_transaction_id_fkey"
            columns: ["transaction_id"]
            isOneToOne: false
            referencedRelation: "transactions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "credit_payments_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      customer_return_items: {
        Row: {
          created_at: string
          customer_return_id: string
          id: string
          product_id: string
          quantity: number
          total_price: number
          unit_price: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          customer_return_id: string
          id?: string
          product_id: string
          quantity?: number
          total_price?: number
          unit_price?: number
        }
        Update: {
          created_at?: string
          customer_return_id?: string
          id?: string
          product_id?: string
          quantity?: number
          total_price?: number
          unit_price?: number
        }
        Relationships: [
          {
            foreignKeyName: "customer_return_items_customer_return_id_fkey"
            columns: ["customer_return_id"]
            isOneToOne: false
            referencedRelation: "customer_returns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "customer_return_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      customer_returns: {
        Row: {
          created_at: string
          customer_id: string | null
          id: string
          order_id: string | null
          processed_by: string | null
          reason: string | null
          return_date: string
          return_number: string
          status: string
          total_amount: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          customer_id?: string | null
          id?: string
          order_id?: string | null
          processed_by?: string | null
          reason?: string | null
          return_date?: string
          return_number: string
          status?: string
          total_amount?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          customer_id?: string | null
          id?: string
          order_id?: string | null
          processed_by?: string | null
          reason?: string | null
          return_date?: string
          return_number?: string
          status?: string
          total_amount?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "customer_returns_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "customer_returns_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      customers: {
        Row: {
          address: string | null
          created_at: string
          date_of_birth: string | null
          email: string | null
          id: string
          name: string
          phone: string | null
          profile_id: string | null
          total_points: number
          total_spent: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          created_at?: string
          date_of_birth?: string | null
          email?: string | null
          id?: string
          name: string
          phone?: string | null
          profile_id?: string | null
          total_points?: number
          total_spent?: number
          updated_at?: string
        }
        Update: {
          address?: string | null
          created_at?: string
          date_of_birth?: string | null
          email?: string | null
          id?: string
          name?: string
          phone?: string | null
          profile_id?: string | null
          total_points?: number
          total_spent?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "customers_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      expenses: {
        Row: {
          amount: number
          category: Database["public"]["Enums"]["expense_category"]
          created_at: string
          description: string | null
          expense_date: string
          id: string
          receipt_url: string | null
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount?: number
          category?: Database["public"]["Enums"]["expense_category"]
          created_at?: string
          description?: string | null
          expense_date?: string
          id?: string
          receipt_url?: string | null
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          amount?: number
          category?: Database["public"]["Enums"]["expense_category"]
          created_at?: string
          description?: string | null
          expense_date?: string
          id?: string
          receipt_url?: string | null
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "expenses_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      flash_sale_items: {
        Row: {
          created_at: string
          discount_percentage: number
          flash_sale_id: string
          id: string
          max_quantity_per_customer: number | null
          original_price: number
          product_id: string
          sale_price: number
          sold_quantity: number
          stock_quantity: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          discount_percentage?: number
          flash_sale_id: string
          id?: string
          max_quantity_per_customer?: number | null
          original_price?: number
          product_id: string
          sale_price?: number
          sold_quantity?: number
          stock_quantity?: number
        }
        Update: {
          created_at?: string
          discount_percentage?: number
          flash_sale_id?: string
          id?: string
          max_quantity_per_customer?: number | null
          original_price?: number
          product_id?: string
          sale_price?: number
          sold_quantity?: number
          stock_quantity?: number
        }
        Relationships: [
          {
            foreignKeyName: "flash_sale_items_flash_sale_id_fkey"
            columns: ["flash_sale_id"]
            isOneToOne: false
            referencedRelation: "flash_sales"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "flash_sale_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      flash_sales: {
        Row: {
          created_at: string
          description: string | null
          end_date: string
          id: string
          is_active: boolean
          name: string
          start_date: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          end_date: string
          id?: string
          is_active?: boolean
          name: string
          start_date: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          end_date?: string
          id?: string
          is_active?: boolean
          name?: string
          start_date?: string
          updated_at?: string
        }
        Relationships: []
      }
      order_items: {
        Row: {
          created_at: string
          id: string
          order_id: string
          product_id: string
          quantity: number
          total_price: number
          unit_price: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          order_id: string
          product_id: string
          quantity?: number
          total_price?: number
          unit_price?: number
        }
        Update: {
          created_at?: string
          id?: string
          order_id?: string
          product_id?: string
          quantity?: number
          total_price?: number
          unit_price?: number
        }
        Relationships: [
          {
            foreignKeyName: "order_items_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      orders: {
        Row: {
          created_at: string
          customer_address: string | null
          customer_id: string | null
          customer_name: string
          customer_phone: string | null
          delivery_date: string | null
          delivery_fee: number
          delivery_method: string
          id: string
          notes: string | null
          order_date: string
          order_number: string
          payment_method: string
          status: string
          total_amount: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          customer_address?: string | null
          customer_id?: string | null
          customer_name: string
          customer_phone?: string | null
          delivery_date?: string | null
          delivery_fee?: number
          delivery_method?: string
          id?: string
          notes?: string | null
          order_date?: string
          order_number: string
          payment_method?: string
          status?: string
          total_amount?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          customer_address?: string | null
          customer_id?: string | null
          customer_name?: string
          customer_phone?: string | null
          delivery_date?: string | null
          delivery_fee?: number
          delivery_method?: string
          id?: string
          notes?: string | null
          order_date?: string
          order_number?: string
          payment_method?: string
          status?: string
          total_amount?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "orders_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
        ]
      }
      point_exchange_action_requests: {
        Row: {
          created_at: string
          customer_id: string
          exchange_id: string | null
          id: string
          quantity: number
          requested_by: string
          reward_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          customer_id: string
          exchange_id?: string | null
          id?: string
          quantity: number
          requested_by: string
          reward_id: string
        }
        Update: {
          created_at?: string
          customer_id?: string
          exchange_id?: string | null
          id?: string
          quantity?: number
          requested_by?: string
          reward_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "point_exchange_action_requests_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "point_exchange_action_requests_exchange_id_fkey"
            columns: ["exchange_id"]
            isOneToOne: false
            referencedRelation: "point_exchanges"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "point_exchange_action_requests_reward_id_fkey"
            columns: ["reward_id"]
            isOneToOne: false
            referencedRelation: "rewards"
            referencedColumns: ["id"]
          },
        ]
      }
      point_exchanges: {
        Row: {
          created_at: string
          customer_id: string
          exchange_date: string
          id: string
          notes: string | null
          points_used: number
          processed_by: string
          quantity: number
          reward_id: string
          status: string
          total_points_cost: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          customer_id: string
          exchange_date?: string
          id?: string
          notes?: string | null
          points_used?: number
          processed_by: string
          quantity?: number
          reward_id: string
          status?: string
          total_points_cost?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          customer_id?: string
          exchange_date?: string
          id?: string
          notes?: string | null
          points_used?: number
          processed_by?: string
          quantity?: number
          reward_id?: string
          status?: string
          total_points_cost?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "fk_point_exchanges_customer_id"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_point_exchanges_processed_by"
            columns: ["processed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_point_exchanges_reward_id"
            columns: ["reward_id"]
            isOneToOne: false
            referencedRelation: "rewards"
            referencedColumns: ["id"]
          },
        ]
      }
      point_transactions: {
        Row: {
          created_at: string
          customer_id: string
          description: string
          id: string
          points_change: number
          reward_id: string | null
          transaction_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          customer_id: string
          description: string
          id?: string
          points_change?: number
          reward_id?: string | null
          transaction_id?: string | null
        }
        Update: {
          created_at?: string
          customer_id?: string
          description?: string
          id?: string
          points_change?: number
          reward_id?: string | null
          transaction_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "point_transactions_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "point_transactions_reward_id_fkey"
            columns: ["reward_id"]
            isOneToOne: false
            referencedRelation: "rewards"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "point_transactions_transaction_id_fkey"
            columns: ["transaction_id"]
            isOneToOne: false
            referencedRelation: "transactions"
            referencedColumns: ["id"]
          },
        ]
      }
      pos_loyalty_award_requests: {
        Row: {
          created_at: string
          id: string
          points_awarded: number
          requested_by: string
          transaction_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          points_awarded?: number
          requested_by: string
          transaction_id: string
        }
        Update: {
          created_at?: string
          id?: string
          points_awarded?: number
          requested_by?: string
          transaction_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "pos_loyalty_award_requests_transaction_id_fkey"
            columns: ["transaction_id"]
            isOneToOne: true
            referencedRelation: "transactions"
            referencedColumns: ["id"]
          },
        ]
      }
      price_history: {
        Row: {
          changed_at: string
          id: string
          new_price: number
          old_price: number
          product_id: string
        }
        ComputedFields: never
        Insert: {
          changed_at?: string
          id?: string
          new_price: number
          old_price: number
          product_id: string
        }
        Update: {
          changed_at?: string
          id?: string
          new_price?: number
          old_price?: number
          product_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "price_history_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      price_variants: {
        Row: {
          created_at: string
          id: string
          is_active: boolean | null
          minimum_quantity: number
          name: string
          price: number
          product_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_active?: boolean | null
          minimum_quantity?: number
          name: string
          price?: number
          product_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          is_active?: boolean | null
          minimum_quantity?: number
          name?: string
          price?: number
          product_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "price_variants_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      product_brands: {
        Row: {
          created_at: string
          id: string
          is_active: boolean
          logo_url: string | null
          name: string
          slug: string | null
          updated_at: string
          website_url: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_active?: boolean
          logo_url?: string | null
          name: string
          slug?: string | null
          updated_at?: string
          website_url?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          is_active?: boolean
          logo_url?: string | null
          name?: string
          slug?: string | null
          updated_at?: string
          website_url?: string | null
        }
        Relationships: []
      }
      product_reviews: {
        Row: {
          created_at: string
          full_name: string | null
          id: string
          product_id: string
          rating: number
          review_text: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          full_name?: string | null
          id?: string
          product_id: string
          rating: number
          review_text?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          full_name?: string | null
          id?: string
          product_id?: string
          rating?: number
          review_text?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_reviews_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      products: {
        Row: {
          barcode: string | null
          base_price: number
          brand_id: string | null
          category_id: string | null
          created_at: string
          current_stock: number
          description: string | null
          has_service_fee: boolean
          id: string
          image_url: string | null
          is_active: boolean
          loyalty_points: number
          min_quantity: number
          min_stock: number
          name: string
          selling_price: number
          tags: string[] | null
          unit_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          barcode?: string | null
          base_price?: number
          brand_id?: string | null
          category_id?: string | null
          created_at?: string
          current_stock?: number
          description?: string | null
          has_service_fee?: boolean
          id?: string
          image_url?: string | null
          is_active?: boolean
          loyalty_points?: number
          min_quantity?: number
          min_stock?: number
          name: string
          selling_price?: number
          tags?: string[] | null
          unit_id?: string | null
          updated_at?: string
        }
        Update: {
          barcode?: string | null
          base_price?: number
          brand_id?: string | null
          category_id?: string | null
          created_at?: string
          current_stock?: number
          description?: string | null
          has_service_fee?: boolean
          id?: string
          image_url?: string | null
          is_active?: boolean
          loyalty_points?: number
          min_quantity?: number
          min_stock?: number
          name?: string
          selling_price?: number
          tags?: string[] | null
          unit_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "products_brand_id_fkey"
            columns: ["brand_id"]
            isOneToOne: false
            referencedRelation: "product_brands"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "products_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "products_unit_id_fkey"
            columns: ["unit_id"]
            isOneToOne: false
            referencedRelation: "units"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          address: string | null
          address_text: string | null
          avatar_url: string | null
          created_at: string
          date_of_birth: string | null
          email: string
          full_name: string
          id: string
          latitude: number | null
          location_updated_at: string | null
          longitude: number | null
          phone: string | null
          referral_code: string | null
          role: Database["public"]["Enums"]["user_role"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          address_text?: string | null
          avatar_url?: string | null
          created_at?: string
          date_of_birth?: string | null
          email: string
          full_name: string
          id: string
          latitude?: number | null
          location_updated_at?: string | null
          longitude?: number | null
          phone?: string | null
          referral_code?: string | null
          role?: Database["public"]["Enums"]["user_role"]
          updated_at?: string
        }
        Update: {
          address?: string | null
          address_text?: string | null
          avatar_url?: string | null
          created_at?: string
          date_of_birth?: string | null
          email?: string
          full_name?: string
          id?: string
          latitude?: number | null
          location_updated_at?: string | null
          longitude?: number | null
          phone?: string | null
          referral_code?: string | null
          role?: Database["public"]["Enums"]["user_role"]
          updated_at?: string
        }
        Relationships: []
      }
      purchase_items: {
        Row: {
          conversion_factor: number | null
          created_at: string
          expiration_date: string | null
          id: string
          product_id: string
          products: string | null
          purchase_id: string
          purchase_unit_id: string | null
          quantity: number
          total_cost: number
          unit_cost: number
        }
        ComputedFields: never
        Insert: {
          conversion_factor?: number | null
          created_at?: string
          expiration_date?: string | null
          id?: string
          product_id: string
          products?: string | null
          purchase_id: string
          purchase_unit_id?: string | null
          quantity?: number
          total_cost?: number
          unit_cost?: number
        }
        Update: {
          conversion_factor?: number | null
          created_at?: string
          expiration_date?: string | null
          id?: string
          product_id?: string
          products?: string | null
          purchase_id?: string
          purchase_unit_id?: string | null
          quantity?: number
          total_cost?: number
          unit_cost?: number
        }
        Relationships: [
          {
            foreignKeyName: "purchase_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "purchase_items_purchase_id_fkey"
            columns: ["purchase_id"]
            isOneToOne: false
            referencedRelation: "purchases"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "purchase_items_purchase_unit_id_fkey"
            columns: ["purchase_unit_id"]
            isOneToOne: false
            referencedRelation: "units"
            referencedColumns: ["id"]
          },
        ]
      }
      purchase_payments: {
        Row: {
          created_at: string
          id: string
          notes: string | null
          payment_amount: number
          payment_date: string
          purchase_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          notes?: string | null
          payment_amount?: number
          payment_date?: string
          purchase_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          notes?: string | null
          payment_amount?: number
          payment_date?: string
          purchase_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "purchase_payments_purchase_id_fkey"
            columns: ["purchase_id"]
            isOneToOne: false
            referencedRelation: "purchases"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "purchase_payments_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      purchases: {
        Row: {
          created_at: string
          due_date: string | null
          id: string
          invoice_number: string | null
          notes: string | null
          payment_method: string | null
          payment_status: string | null
          purchase_date: string
          purchase_number: string
          supplier_id: string
          total_amount: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          due_date?: string | null
          id?: string
          invoice_number?: string | null
          notes?: string | null
          payment_method?: string | null
          payment_status?: string | null
          purchase_date?: string
          purchase_number: string
          supplier_id: string
          total_amount?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          due_date?: string | null
          id?: string
          invoice_number?: string | null
          notes?: string | null
          payment_method?: string | null
          payment_status?: string | null
          purchase_date?: string
          purchase_number?: string
          supplier_id?: string
          total_amount?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "purchases_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "purchases_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      referral_codes: {
        Row: {
          code: string
          created_at: string
          id: string
          is_active: boolean
          points_earned: number
          total_referrals: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          id?: string
          is_active?: boolean
          points_earned?: number
          total_referrals?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          code?: string
          created_at?: string
          id?: string
          is_active?: boolean
          points_earned?: number
          total_referrals?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      referral_history: {
        Row: {
          created_at: string
          id: string
          points_awarded: number
          referral_code: string
          referred_user_id: string
          referrer_id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          points_awarded?: number
          referral_code: string
          referred_user_id: string
          referrer_id: string
          status?: string
        }
        Update: {
          created_at?: string
          id?: string
          points_awarded?: number
          referral_code?: string
          referred_user_id?: string
          referrer_id?: string
          status?: string
        }
        Relationships: []
      }
      return_items: {
        Row: {
          created_at: string
          id: string
          product_id: string
          quantity: number
          return_id: string
          total_cost: number
          unit_cost: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          product_id: string
          quantity?: number
          return_id: string
          total_cost?: number
          unit_cost?: number
        }
        Update: {
          created_at?: string
          id?: string
          product_id?: string
          quantity?: number
          return_id?: string
          total_cost?: number
          unit_cost?: number
        }
        Relationships: [
          {
            foreignKeyName: "return_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "return_items_return_id_fkey"
            columns: ["return_id"]
            isOneToOne: false
            referencedRelation: "returns"
            referencedColumns: ["id"]
          },
        ]
      }
      returns: {
        Row: {
          created_at: string
          id: string
          invoice_number: string | null
          reason: string | null
          return_date: string
          return_number: string
          status: string | null
          supplier_id: string
          total_amount: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          invoice_number?: string | null
          reason?: string | null
          return_date?: string
          return_number: string
          status?: string | null
          supplier_id: string
          total_amount?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          invoice_number?: string | null
          reason?: string | null
          return_date?: string
          return_number?: string
          status?: string | null
          supplier_id?: string
          total_amount?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "returns_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "returns_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      reward_items: {
        Row: {
          created_at: string
          id: string
          points_required: number
          product_id: string
          quantity: number
          reward_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          points_required?: number
          product_id: string
          quantity?: number
          reward_id: string
        }
        Update: {
          created_at?: string
          id?: string
          points_required?: number
          product_id?: string
          quantity?: number
          reward_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reward_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reward_items_reward_id_fkey"
            columns: ["reward_id"]
            isOneToOne: false
            referencedRelation: "rewards"
            referencedColumns: ["id"]
          },
        ]
      }
      reward_redemption_requests: {
        Row: {
          created_at: string
          customer_id: string
          id: string
          notes: string | null
          points_used: number
          quantity: number
          requested_at: string
          review_notes: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          reward_id: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          customer_id: string
          id?: string
          notes?: string | null
          points_used: number
          quantity?: number
          requested_at?: string
          review_notes?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          reward_id: string
          status?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          customer_id?: string
          id?: string
          notes?: string | null
          points_used?: number
          quantity?: number
          requested_at?: string
          review_notes?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          reward_id?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "reward_redemption_requests_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reward_redemption_requests_reward_id_fkey"
            columns: ["reward_id"]
            isOneToOne: false
            referencedRelation: "rewards"
            referencedColumns: ["id"]
          },
        ]
      }
      rewards: {
        Row: {
          created_at: string
          description: string | null
          id: string
          is_active: boolean
          name: string
          stock_quantity: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          name: string
          stock_quantity?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          name?: string
          stock_quantity?: number
          updated_at?: string
        }
        Relationships: []
      }
      role_permissions: {
        Row: {
          can_create: boolean
          can_delete: boolean
          can_read: boolean
          can_update: boolean
          created_at: string
          id: string
          resource: string
          role: Database["public"]["Enums"]["user_role"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          can_create?: boolean
          can_delete?: boolean
          can_read?: boolean
          can_update?: boolean
          created_at?: string
          id?: string
          resource: string
          role: Database["public"]["Enums"]["user_role"]
          updated_at?: string
        }
        Update: {
          can_create?: boolean
          can_delete?: boolean
          can_read?: boolean
          can_update?: boolean
          created_at?: string
          id?: string
          resource?: string
          role?: Database["public"]["Enums"]["user_role"]
          updated_at?: string
        }
        Relationships: []
      }
      search_analytics: {
        Row: {
          category_filter: string | null
          created_at: string
          id: string
          results_count: number
          search_query: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          category_filter?: string | null
          created_at?: string
          id?: string
          results_count?: number
          search_query: string
          user_id?: string | null
        }
        Update: {
          category_filter?: string | null
          created_at?: string
          id?: string
          results_count?: number
          search_query?: string
          user_id?: string | null
        }
        Relationships: []
      }
      search_history: {
        Row: {
          created_at: string
          id: string
          search_term: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          search_term: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          search_term?: string
          user_id?: string
        }
        Relationships: []
      }
      settings: {
        Row: {
          created_at: string
          id: string
          key: string
          updated_at: string
          value: Json | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          key: string
          updated_at?: string
          value?: Json | null
        }
        Update: {
          created_at?: string
          id?: string
          key?: string
          updated_at?: string
          value?: Json | null
        }
        Relationships: []
      }
      stock_adjustments: {
        Row: {
          adjustment_type: Database["public"]["Enums"]["adjustment_type"]
          created_at: string
          id: string
          new_stock: number
          previous_stock: number
          product_id: string
          quantity_change: number
          reason: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          adjustment_type: Database["public"]["Enums"]["adjustment_type"]
          created_at?: string
          id?: string
          new_stock?: number
          previous_stock?: number
          product_id: string
          quantity_change?: number
          reason?: string | null
          user_id: string
        }
        Update: {
          adjustment_type?: Database["public"]["Enums"]["adjustment_type"]
          created_at?: string
          id?: string
          new_stock?: number
          previous_stock?: number
          product_id?: string
          quantity_change?: number
          reason?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "stock_adjustments_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stock_adjustments_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      stock_movements: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          movement_type: string
          notes: string | null
          product_id: string
          quantity: number
          reference_id: string | null
          reference_table: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          movement_type: string
          notes?: string | null
          product_id: string
          quantity: number
          reference_id?: string | null
          reference_table?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          movement_type?: string
          notes?: string | null
          product_id?: string
          quantity?: number
          reference_id?: string | null
          reference_table?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "stock_movements_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      stock_opname_items: {
        Row: {
          barcode: string | null
          checked_at: string | null
          checked_by: string | null
          created_at: string
          id: string
          notes: string | null
          physical_qty: number | null
          product_id: string
          session_id: string
          status: string
          system_qty: number
          updated_at: string
          variance: number | null
        }
        ComputedFields: never
        Insert: {
          barcode?: string | null
          checked_at?: string | null
          checked_by?: string | null
          created_at?: string
          id?: string
          notes?: string | null
          physical_qty?: number | null
          product_id: string
          session_id: string
          status?: string
          system_qty?: number
          updated_at?: string
          variance?: never
        }
        Update: {
          barcode?: string | null
          checked_at?: string | null
          checked_by?: string | null
          created_at?: string
          id?: string
          notes?: string | null
          physical_qty?: number | null
          product_id?: string
          session_id?: string
          status?: string
          system_qty?: number
          updated_at?: string
          variance?: never
        }
        Relationships: [
          {
            foreignKeyName: "stock_opname_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stock_opname_items_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "stock_opname_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      stock_opname_sessions: {
        Row: {
          approved_at: string | null
          approved_by: string | null
          category_id: string | null
          created_at: string
          created_by: string | null
          id: string
          is_locked: boolean
          locked_at: string | null
          locked_by: string | null
          notes: string | null
          session_name: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          approved_at?: string | null
          approved_by?: string | null
          category_id?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          is_locked?: boolean
          locked_at?: string | null
          locked_by?: string | null
          notes?: string | null
          session_name: string
          status?: string
          updated_at?: string
        }
        Update: {
          approved_at?: string | null
          approved_by?: string | null
          category_id?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          is_locked?: boolean
          locked_at?: string | null
          locked_by?: string | null
          notes?: string | null
          session_name?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "stock_opname_sessions_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
        ]
      }
      suppliers: {
        Row: {
          address: string | null
          contact_person: string | null
          created_at: string
          email: string | null
          id: string
          name: string
          notes: string | null
          phone: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          contact_person?: string | null
          created_at?: string
          email?: string | null
          id?: string
          name: string
          notes?: string | null
          phone?: string | null
          updated_at?: string
        }
        Update: {
          address?: string | null
          contact_person?: string | null
          created_at?: string
          email?: string | null
          id?: string
          name?: string
          notes?: string | null
          phone?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      transaction_items: {
        Row: {
          conversion_factor: number
          created_at: string
          id: string
          product_id: string
          quantity: number
          sale_unit_abbreviation: string | null
          sale_unit_id: string | null
          sale_unit_name: string | null
          sale_unit_price: number
          sold_quantity: number
          total_price: number
          transaction_id: string
          unit_price: number
        }
        ComputedFields: never
        Insert: {
          conversion_factor: number
          created_at?: string
          id?: string
          product_id: string
          quantity?: number
          sale_unit_abbreviation?: string | null
          sale_unit_id?: string | null
          sale_unit_name?: string | null
          sale_unit_price: number
          sold_quantity: number
          total_price?: number
          transaction_id: string
          unit_price?: number
        }
        Update: {
          conversion_factor?: number
          created_at?: string
          id?: string
          product_id?: string
          quantity?: number
          sale_unit_abbreviation?: string | null
          sale_unit_id?: string | null
          sale_unit_name?: string | null
          sale_unit_price?: number
          sold_quantity?: number
          total_price?: number
          transaction_id?: string
          unit_price?: number
        }
        Relationships: [
          {
            foreignKeyName: "transaction_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transaction_items_transaction_id_fkey"
            columns: ["transaction_id"]
            isOneToOne: false
            referencedRelation: "transactions"
            referencedColumns: ["id"]
          },
        ]
      }
      transactions: {
        Row: {
          cashier_id: string | null
          change_amount: number
          created_at: string
          customer_id: string | null
          discount_amount: number
          due_date: string | null
          id: string
          is_credit: boolean
          notes: string | null
          order_id: string | null
          paid_amount: number
          payment_amount: number
          payment_type: Database["public"]["Enums"]["transaction_type"]
          points_earned: number
          points_used: number
          receipt_url: string | null
          source: string
          total_amount: number
          transaction_number: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cashier_id?: string | null
          change_amount?: number
          created_at?: string
          customer_id?: string | null
          discount_amount?: number
          due_date?: string | null
          id?: string
          is_credit?: boolean
          notes?: string | null
          order_id?: string | null
          paid_amount?: number
          payment_amount?: number
          payment_type?: Database["public"]["Enums"]["transaction_type"]
          points_earned?: number
          points_used?: number
          receipt_url?: string | null
          source?: string
          total_amount?: number
          transaction_number: string
          updated_at?: string
        }
        Update: {
          cashier_id?: string | null
          change_amount?: number
          created_at?: string
          customer_id?: string | null
          discount_amount?: number
          due_date?: string | null
          id?: string
          is_credit?: boolean
          notes?: string | null
          order_id?: string | null
          paid_amount?: number
          payment_amount?: number
          payment_type?: Database["public"]["Enums"]["transaction_type"]
          points_earned?: number
          points_used?: number
          receipt_url?: string | null
          source?: string
          total_amount?: number
          transaction_number?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "transactions_cashier_id_fkey"
            columns: ["cashier_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transactions_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transactions_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      unit_conversions: {
        Row: {
          conversion_factor: number
          created_at: string
          from_unit_id: string | null
          id: string
          product_id: string
          to_unit_id: string | null
        }
        ComputedFields: never
        Insert: {
          conversion_factor?: number
          created_at?: string
          from_unit_id?: string | null
          id?: string
          product_id: string
          to_unit_id?: string | null
        }
        Update: {
          conversion_factor?: number
          created_at?: string
          from_unit_id?: string | null
          id?: string
          product_id?: string
          to_unit_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "fk_unit_conversions_from_unit"
            columns: ["from_unit_id"]
            isOneToOne: false
            referencedRelation: "units"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_unit_conversions_product"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_unit_conversions_to_unit"
            columns: ["to_unit_id"]
            isOneToOne: false
            referencedRelation: "units"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "unit_conversions_from_unit_id_fkey"
            columns: ["from_unit_id"]
            isOneToOne: false
            referencedRelation: "units"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "unit_conversions_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "unit_conversions_to_unit_id_fkey"
            columns: ["to_unit_id"]
            isOneToOne: false
            referencedRelation: "units"
            referencedColumns: ["id"]
          },
        ]
      }
      units: {
        Row: {
          abbreviation: string
          created_at: string
          id: string
          name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          abbreviation: string
          created_at?: string
          id?: string
          name: string
          updated_at?: string
        }
        Update: {
          abbreviation?: string
          created_at?: string
          id?: string
          name?: string
          updated_at?: string
        }
        Relationships: []
      }
      user_notifications: {
        Row: {
          created_at: string
          id: string
          is_read: boolean
          message: string
          product_id: string | null
          title: string
          type: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_read?: boolean
          message: string
          product_id?: string | null
          title: string
          type?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          is_read?: boolean
          message?: string
          product_id?: string | null
          title?: string
          type?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_notifications_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      user_product_likes: {
        Row: {
          created_at: string
          id: string
          product_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          product_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          product_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_product_likes_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      apply_pos_transaction_loyalty: {
        Args: { p_transaction_id: string }
        Returns: number
      }
      approve_reward_redemption: {
        Args: { p_request_id: string; p_review_notes?: string }
        Returns: {
          created_at: string
          customer_id: string
          id: string
          notes: string | null
          points_used: number
          quantity: number
          requested_at: string
          review_notes: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          reward_id: string
          status: string
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "reward_redemption_requests"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      can_manage_opname_lock: { Args: { _user: string }; Returns: boolean }
      check_user_permission: {
        Args: {
          permission_type: string
          resource_name: string
          user_id: string
        }
        Returns: boolean
      }
      customer_owns_transaction: {
        Args: { transaction_customer_id: string }
        Returns: boolean
      }
      generate_customer_return_number: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      generate_order_number: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      generate_referral_code: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      get_admin_notifications: {
        Args: {
          p_limit?: number
          p_offset?: number
          p_priority?: string
          p_type?: string
        }
        Returns: {
          event_time: string
          id: string
          message: string
          priority: string
          title: string
          total_count: number
          type: string
        }[]
      }
      get_audit_summary: {
        Args: { p_from: string; p_to: string }
        Returns: Json
      }
      get_customer_points_statistics: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      get_customer_purchase_history: {
        Args: { customer_uuid: string }
        Returns: {
          created_at: string
          items: Json
          points_earned: number
          points_used: number
          total_amount: number
          transaction_id: string
          transaction_number: string
        }[]
      }
      get_customer_statistics: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      get_customer_summaries: {
        Args: { p_customer_ids: string[] }
        Returns: {
          customer_id: string
          total_orders: number
          total_points: number
          total_spent: number
          total_transactions: number
        }[]
      }
      get_customer_transaction_years: {
        Args: { p_customer_id: string }
        Returns: {
          year: number
        }[]
      }
      get_customer_transactions: {
        Args: {
          p_customer_id: string
          p_page?: number
          p_page_size?: number
          p_year?: number
        }
        Returns: {
          created_at: string
          id: string
          item_count: number
          order_id: string
          points_earned: number
          points_used: number
          source: string
          total_amount: number
          total_count: number
          transaction_number: string
        }[]
      }
      get_dashboard_summary: { Args: Record<PropertyKey, never>; Returns: Json }
      get_duplicate_order_transactions: {
        Args: Record<PropertyKey, never>
        Returns: {
          customer_id: string
          order_id: string
          total_amounts: number[]
          transaction_count: number
          transaction_ids: string[]
        }[]
      }
      get_expense_statistics: {
        Args: { p_end_date?: string; p_start_date?: string }
        Returns: Json
      }
      get_flash_sale_statistics: {
        Args: { p_flash_sale_id?: string }
        Returns: Json
      }
      get_inventory_statistics: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      get_low_stock_products: {
        Args: { p_limit?: number; p_offset?: number }
        Returns: {
          barcode: string
          category_name: string
          current_stock: number
          id: string
          image_url: string
          min_stock: number
          name: string
          selling_price: number
          total_count: number
          unit_name: string
        }[]
      }
      get_or_create_customer_for_current_user: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      get_search_analytics_summary: { Args: { p_days?: number }; Returns: Json }
      get_similar_products: {
        Args: {
          category_filter?: string
          max_results?: number
          search_term: string
          similarity_threshold?: number
        }
        Returns: {
          category_id: string
          current_stock: number
          description: string
          id: string
          image_url: string
          name: string
          selling_price: number
          similarity_score: number
        }[]
      }
      get_supplier_purchase_history: {
        Args: { supplier_uuid: string }
        Returns: {
          created_at: string
          items: Json
          payment_method: string
          purchase_date: string
          purchase_id: string
          purchase_number: string
          status: string
          total_amount: number
        }[]
      }
      get_supplier_return_history: {
        Args: { supplier_uuid: string }
        Returns: {
          created_at: string
          items: Json
          reason: string
          return_date: string
          return_id: string
          return_number: string
          status: string
          total_amount: number
        }[]
      }
      get_top_customers: {
        Args: { p_limit?: number }
        Returns: {
          customer_id: string
          name: string
          total_orders: number
          total_points: number
          total_spent: number
          total_transactions: number
        }[]
      }
      get_unit_conversion_factor: {
        Args: {
          p_from_unit_id: string
          p_product_id: string
          p_to_unit_id: string
        }
        Returns: number
      }
      get_user_role: {
        Args: { user_id: string }
        Returns: Database["public"]["Enums"]["user_role"]
      }
      is_staff_user: { Args: Record<PropertyKey, never>; Returns: boolean }
      log_stock_movement: {
        Args: {
          p_notes?: string
          p_product_id: string
          p_qty: number
          p_ref_id: string
          p_ref_table: string
          p_type: string
        }
        Returns: undefined
      }
      process_point_exchange: {
        Args: { p_customer_id: string; p_quantity: number; p_reward_id: string }
        Returns: {
          created_at: string
          customer_id: string
          exchange_date: string
          id: string
          notes: string | null
          points_used: number
          processed_by: string
          quantity: number
          reward_id: string
          status: string
          total_points_cost: number
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "point_exchanges"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      reject_reward_redemption: {
        Args: { p_request_id: string; p_review_notes?: string }
        Returns: {
          created_at: string
          customer_id: string
          id: string
          notes: string | null
          points_used: number
          quantity: number
          requested_at: string
          review_notes: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          reward_id: string
          status: string
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "reward_redemption_requests"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      search_products_ranked: {
        Args: {
          brand_filter?: string
          category_filter?: string
          max_price?: number
          max_results?: number
          min_price?: number
          search_term: string
        }
        Returns: {
          barcode: string
          base_price: number
          brand_id: string
          category_id: string
          current_stock: number
          description: string
          has_service_fee: boolean
          id: string
          image_url: string
          is_active: boolean
          loyalty_points: number
          min_quantity: number
          name: string
          relevance_score: number
          selling_price: number
          tags: string[]
        }[]
      }
      show_limit: { Args: Record<PropertyKey, never>; Returns: number }
      show_trgm: { Args: { "": string }; Returns: string[] }
      slugify: { Args: { _t: string }; Returns: string }
    }
    Enums: {
      adjustment_type: "increase" | "decrease" | "correction"
      expense_category:
        | "operational"
        | "maintenance"
        | "utilities"
        | "supplies"
        | "other"
      transaction_type: "cash" | "transfer" | "credit"
      user_role: "admin" | "cashier" | "manager" | "staff" | "buyer"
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
      adjustment_type: ["increase", "decrease", "correction"],
      expense_category: [
        "operational",
        "maintenance",
        "utilities",
        "supplies",
        "other",
      ],
      transaction_type: ["cash", "transfer", "credit"],
      user_role: ["admin", "cashier", "manager", "staff", "buyer"],
    },
  },
} as const
