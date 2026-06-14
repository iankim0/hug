export type Json = string | number | boolean | null | { [key: string]: Json } | Json[]

export type Database = {
  public: {
    Tables: {
      spaces: {
        Row: { id: string; name: string; invite_code: string; created_by: string | null; created_at: string }
        Insert: { id?: string; name: string; invite_code: string; created_by?: string | null; created_at?: string }
        Update: { id?: string; name?: string; invite_code?: string; created_by?: string | null; created_at?: string }
        Relationships: []
      }
      members: {
        Row: { id: string; space_id: string; auth_user_id: string; name: string; emoji: string; color: string; avatar_url: string | null; created_at: string }
        Insert: { id?: string; space_id: string; auth_user_id: string; name: string; emoji?: string; color?: string; avatar_url?: string | null; created_at?: string }
        Update: { id?: string; space_id?: string; auth_user_id?: string; name?: string; emoji?: string; color?: string; avatar_url?: string | null; created_at?: string }
        Relationships: []
      }
      room: {
        Row: { id: string; space_id: string; preset_key: string; created_at: string; updated_at: string }
        Insert: { id?: string; space_id: string; preset_key?: string; created_at?: string; updated_at?: string }
        Update: { id?: string; space_id?: string; preset_key?: string; created_at?: string; updated_at?: string }
        Relationships: []
      }
      furniture: {
        Row: { id: string; space_id: string; slot_key: string; catalog_key: string; variant: string; enabled: boolean; created_at: string; updated_at: string }
        Insert: { id?: string; space_id: string; slot_key: string; catalog_key: string; variant?: string; enabled?: boolean; created_at?: string; updated_at?: string }
        Update: { id?: string; space_id?: string; slot_key?: string; catalog_key?: string; variant?: string; enabled?: boolean; created_at?: string; updated_at?: string }
        Relationships: []
      }
      checklist_items: {
        Row: { id: string; space_id: string; parent_id: string | null; label: string; is_done: boolean; done_by: string | null; note: string | null; link: string | null; sort_order: number; created_at: string; updated_at: string; created_by: string | null }
        Insert: { id?: string; space_id: string; parent_id?: string | null; label: string; is_done?: boolean; done_by?: string | null; note?: string | null; link?: string | null; sort_order?: number; created_at?: string; updated_at?: string; created_by?: string | null }
        Update: { id?: string; space_id?: string; parent_id?: string | null; label?: string; is_done?: boolean; done_by?: string | null; note?: string | null; link?: string | null; sort_order?: number; created_at?: string; updated_at?: string; created_by?: string | null }
        Relationships: []
      }
      letterbox_items: {
        Row: { id: string; space_id: string; author: string | null; title: string | null; body: string | null; image_urls: Json | null; link: string | null; opened_by: Json | null; created_at: string }
        Insert: { id?: string; space_id: string; author?: string | null; title?: string | null; body?: string | null; image_urls?: Json | null; link?: string | null; opened_by?: Json | null; created_at?: string }
        Update: { id?: string; space_id?: string; author?: string | null; title?: string | null; body?: string | null; image_urls?: Json | null; link?: string | null; opened_by?: Json | null; created_at?: string }
        Relationships: []
      }
      books: {
        Row: { id: string; space_id: string; title: string; author: string; status: string; reader: string | null; both_reading: boolean; cover_url: string | null; sort_order: number; created_at: string; updated_at: string; created_by: string | null }
        Insert: { id?: string; space_id: string; title: string; author: string; status?: string; reader?: string | null; both_reading?: boolean; cover_url?: string | null; sort_order?: number; created_at?: string; updated_at?: string; created_by?: string | null }
        Update: { id?: string; space_id?: string; title?: string; author?: string; status?: string; reader?: string | null; both_reading?: boolean; cover_url?: string | null; sort_order?: number; created_at?: string; updated_at?: string; created_by?: string | null }
        Relationships: []
      }
      scoreboards: {
        Row: { id: string; space_id: string; key: string; title: string; kind: string; created_at: string }
        Insert: { id?: string; space_id: string; key: string; title: string; kind: string; created_at?: string }
        Update: { id?: string; space_id?: string; key?: string; title?: string; kind?: string; created_at?: string }
        Relationships: []
      }
      scoreboard_entries: {
        Row: { id: string; scoreboard_id: string; label: string; value: string; member_id: string | null; sort_order: number; created_at: string; updated_at: string }
        Insert: { id?: string; scoreboard_id: string; label: string; value?: string; member_id?: string | null; sort_order?: number; created_at?: string; updated_at?: string }
        Update: { id?: string; scoreboard_id?: string; label?: string; value?: string; member_id?: string | null; sort_order?: number; created_at?: string; updated_at?: string }
        Relationships: []
      }
      photos: {
        Row: { id: string; space_id: string; storage_path: string; caption: string | null; created_at: string; created_by: string | null }
        Insert: { id?: string; space_id: string; storage_path: string; caption?: string | null; created_at?: string; created_by?: string | null }
        Update: { id?: string; space_id?: string; storage_path?: string; caption?: string | null; created_at?: string; created_by?: string | null }
        Relationships: []
      }
      rituals: {
        Row: { id: string; space_id: string; key: string; title: string; cadence: string }
        Insert: { id?: string; space_id: string; key: string; title: string; cadence?: string }
        Update: { id?: string; space_id?: string; key?: string; title?: string; cadence?: string }
        Relationships: []
      }
      ritual_entries: {
        Row: { id: string; ritual_id: string; content: string; week_of: string; author: string | null; created_at: string }
        Insert: { id?: string; ritual_id: string; content: string; week_of: string; author?: string | null; created_at?: string }
        Update: { id?: string; ritual_id?: string; content?: string; week_of?: string; author?: string | null; created_at?: string }
        Relationships: []
      }
    }
    Views: { [_ in never]: never }
    Functions: {
      find_space_by_invite_code: {
        Args: { p_code: string }
        Returns: { id: string; name: string; invite_code: string }[]
      }
      create_my_space: {
        Args: { p_space_name: string; p_display_name: string; p_color?: string }
        Returns: Json
      }
      join_my_space: {
        Args: { p_invite_code: string; p_display_name: string; p_color?: string }
        Returns: Json
      }
      leave_my_space: {
        Args: Record<string, never>
        Returns: void
      }
      delete_my_space: {
        Args: Record<string, never>
        Returns: Json
      }
    }
    Enums: { [_ in never]: never }
    CompositeTypes: { [_ in never]: never }
  }
}

// Convenience row type helpers
export type Tables<T extends keyof Database['public']['Tables']> = Database['public']['Tables'][T]['Row']
export type TablesInsert<T extends keyof Database['public']['Tables']> = Database['public']['Tables'][T]['Insert']
export type TablesUpdate<T extends keyof Database['public']['Tables']> = Database['public']['Tables'][T]['Update']
