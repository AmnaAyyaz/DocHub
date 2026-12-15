export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  public: {
    Tables: {
      documents: {
        Row: { id: string; owner_id: string; title: string; content: Json; plain_text: string; created_at: string; updated_at: string }
        Insert: { id?: string; owner_id?: string; title?: string; content?: Json; plain_text?: string; created_at?: string; updated_at?: string }
        Update: { id?: string; owner_id?: string; title?: string; content?: Json; plain_text?: string; created_at?: string; updated_at?: string }
        Relationships: []
      }
      profiles: {
        Row: { id: string; email: string; display_name: string | null; avatar_url: string | null; created_at: string }
        Insert: { id: string; email: string; display_name?: string | null; avatar_url?: string | null; created_at?: string }
        Update: { email?: string; display_name?: string | null; avatar_url?: string | null }
        Relationships: []
      }
      document_collaborators: {
        Row: { document_id: string; user_id: string; role: 'viewer' | 'editor'; created_at: string }
        Insert: { document_id: string; user_id: string; role: 'viewer' | 'editor'; created_at?: string }
        Update: { role?: 'viewer' | 'editor' }
        Relationships: []
      }
    }
    Views: Record<string, never>
    Functions: {
      create_document: { Args: { p_title: string; p_content: Json; p_plain_text: string }; Returns: { id: string; owner_id: string; title: string; content: Json; plain_text: string; created_at: string; updated_at: string } }
      list_document_collaborators: { Args: { p_document_id: string }; Returns: Array<{ user_id: string; email: string; display_name: string | null; role: 'owner' | 'viewer' | 'editor' }> }
      share_document: { Args: { p_document_id: string; p_email: string; p_role: 'viewer' | 'editor' }; Returns: Array<{ user_id: string; email: string; display_name: string | null; role: 'viewer' | 'editor' }> }
    }
    Enums: Record<string, never>
    CompositeTypes: Record<string, never>
  }
}
