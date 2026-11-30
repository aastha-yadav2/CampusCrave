import { createClient, SupabaseClient } from '@supabase/supabase-js';

/**
 * ==============================================================================
 * CAMPUS CRAVE — Supabase Client Foundation
 * Phase 4.1: Safe environment handling & database typings
 * ==============================================================================
 */

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export interface Database {
  public: {
    Tables: {
      campuses: {
        Row: {
          id: string;
          slug: string;
          name: string;
          university_name: string | null;
          city: string;
          state: string | null;
          country: string;
          zones: string[];
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          slug: string;
          name: string;
          university_name?: string | null;
          city: string;
          state?: string | null;
          country?: string;
          zones?: string[];
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          slug?: string;
          name?: string;
          university_name?: string | null;
          city?: string;
          state?: string | null;
          country?: string;
          zones?: string[];
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
      };
      profiles: {
        Row: {
          id: string;
          display_name: string;
          initials: string | null;
          avatar_bg: string;
          avatar_url: string | null;
          campus_id: string | null;
          primary_zone: string | null;
          role: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          display_name: string;
          initials?: string | null;
          avatar_bg?: string;
          avatar_url?: string | null;
          campus_id?: string | null;
          primary_zone?: string | null;
          role?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          display_name?: string;
          initials?: string | null;
          avatar_bg?: string;
          avatar_url?: string | null;
          campus_id?: string | null;
          primary_zone?: string | null;
          role?: string;
          created_at?: string;
          updated_at?: string;
        };
      };
      restaurants: {
        Row: {
          id: string;
          name: string;
          slug: string;
          category: string;
          description: string | null;
          image_url: string | null;
          campus_id: string | null;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          slug: string;
          category?: string;
          description?: string | null;
          image_url?: string | null;
          campus_id?: string | null;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          slug?: string;
          category?: string;
          description?: string | null;
          image_url?: string | null;
          campus_id?: string | null;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
      };
      menu_items: {
        Row: {
          id: string;
          restaurant_id: string;
          name: string;
          price: number;
          description: string | null;
          is_veg: boolean;
          is_popular: boolean;
          image_url: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          restaurant_id: string;
          name: string;
          price: number;
          description?: string | null;
          is_veg?: boolean;
          is_popular?: boolean;
          image_url?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          restaurant_id?: string;
          name?: string;
          price?: number;
          description?: string | null;
          is_veg?: boolean;
          is_popular?: boolean;
          image_url?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      craving_pools: {
        Row: {
          id: string;
          creator_id: string;
          restaurant_id: string | null;
          restaurant_name: string;
          normalized_restaurant: string;
          food_name: string;
          category: string;
          campus_id: string;
          zone: string;
          time_window: string;
          target_participants: number;
          budget_per_person: number;
          price_range: string;
          deal_description: string;
          image_url: string | null;
          status: string;
          deadline_minutes: number;
          expires_at: string;
          locked_at: string | null;
          unlocked_at: string | null;
          expired_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          creator_id: string;
          restaurant_id?: string | null;
          restaurant_name: string;
          normalized_restaurant: string;
          food_name: string;
          category: string;
          campus_id: string;
          zone: string;
          time_window: string;
          target_participants: number;
          budget_per_person: number;
          price_range?: string;
          deal_description?: string;
          image_url?: string | null;
          status?: string;
          deadline_minutes?: number;
          expires_at: string;
          locked_at?: string | null;
          unlocked_at?: string | null;
          expired_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          creator_id?: string;
          restaurant_id?: string | null;
          restaurant_name?: string;
          normalized_restaurant?: string;
          food_name?: string;
          category?: string;
          campus_id?: string;
          zone?: string;
          time_window?: string;
          target_participants?: number;
          budget_per_person?: number;
          price_range?: string;
          deal_description?: string;
          image_url?: string | null;
          status?: string;
          deadline_minutes?: number;
          expires_at?: string;
          locked_at?: string | null;
          unlocked_at?: string | null;
          expired_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      pool_participants: {
        Row: {
          id: string;
          pool_id: string;
          user_id: string;
          role: string;
          joined_at: string;
        };
        Insert: {
          id?: string;
          pool_id: string;
          user_id: string;
          role?: string;
          joined_at?: string;
        };
        Update: {
          id?: string;
          pool_id?: string;
          user_id?: string;
          role?: string;
          joined_at?: string;
        };
      };
      deal_tiers: {
        Row: {
          id: string;
          pool_id: string;
          tier_number: number;
          participants_required: number;
          reward_type: string;
          discount_type: string | null;
          reward_value: number;
          title: string;
          description: string;
          sort_order: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          pool_id: string;
          tier_number: number;
          participants_required: number;
          reward_type: string;
          discount_type?: string | null;
          reward_value?: number;
          title: string;
          description?: string;
          sort_order?: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          pool_id?: string;
          tier_number?: number;
          participants_required?: number;
          reward_type?: string;
          discount_type?: string | null;
          reward_value?: number;
          title?: string;
          description?: string;
          sort_order?: number;
          created_at?: string;
        };
      };
    };
    Views: {
      craving_pools_with_counts: {
        Row: {
          id: string;
          creator_id: string;
          restaurant_id: string | null;
          restaurant_name: string;
          normalized_restaurant: string;
          food_name: string;
          category: string;
          campus_id: string;
          zone: string;
          time_window: string;
          target_participants: number;
          budget_per_person: number;
          price_range: string;
          deal_description: string;
          image_url: string | null;
          status: string;
          deadline_minutes: number;
          expires_at: string;
          locked_at: string | null;
          unlocked_at: string | null;
          expired_at: string | null;
          created_at: string;
          updated_at: string;
          participant_count: number;
          is_target_met: boolean;
        };
      };
    };
  };
}

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

/**
 * Checks whether valid Supabase environment variables are provided
 */
export function isSupabaseConfigured(): boolean {
  if (!supabaseUrl || !supabaseAnonKey) return false;
  if (supabaseUrl.includes('placeholder') || supabaseUrl.includes('your-project')) return false;
  try {
    const parsed = new URL(supabaseUrl);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

/**
 * Singleton Supabase Client instance.
 * Returns null if Supabase is not yet configured, preventing prototype crashes.
 */
export const supabase: SupabaseClient<Database> | null = isSupabaseConfigured()
  ? createClient<Database>(supabaseUrl as string, supabaseAnonKey as string, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
      },
    })
  : null;
