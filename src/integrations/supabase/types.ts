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
      card_packs: {
        Row: {
          card_count: number
          created_at: string
          id: string
          opened: boolean
          result: Json | null
          session_id: string | null
          source: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          card_count?: number
          created_at?: string
          id?: string
          opened?: boolean
          result?: Json | null
          session_id?: string | null
          source?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          card_count?: number
          created_at?: string
          id?: string
          opened?: boolean
          result?: Json | null
          session_id?: string | null
          source?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "card_packs_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "prediction_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      cards: {
        Row: {
          attack: number | null
          boost: number | null
          card_type: string
          created_at: string
          defense: number | null
          driver_number: number | null
          driver_slug: string | null
          id: string
          image_url: string
          is_booster: boolean
          race_flag: string | null
          race_name: string | null
          race_position: string | null
          season_slug: string | null
          serial_number: string
          team_slug: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          attack?: number | null
          boost?: number | null
          card_type?: string
          created_at?: string
          defense?: number | null
          driver_number?: number | null
          driver_slug?: string | null
          id?: string
          image_url: string
          is_booster?: boolean
          race_flag?: string | null
          race_name?: string | null
          race_position?: string | null
          season_slug?: string | null
          serial_number: string
          team_slug?: string | null
          updated_at?: string
        }
        Update: {
          attack?: number | null
          boost?: number | null
          card_type?: string
          created_at?: string
          defense?: number | null
          driver_number?: number | null
          driver_slug?: string | null
          id?: string
          image_url?: string
          is_booster?: boolean
          race_flag?: string | null
          race_name?: string | null
          race_position?: string | null
          season_slug?: string | null
          serial_number?: string
          team_slug?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      circuit_contracts: {
        Row: {
          contract_start_year: number | null
          contract_status: string
          contract_year: number | null
          id: string
          name: string
          slug: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          contract_start_year?: number | null
          contract_status?: string
          contract_year?: number | null
          id?: string
          name: string
          slug: string
          updated_at?: string
        }
        Update: {
          contract_start_year?: number | null
          contract_status?: string
          contract_year?: number | null
          id?: string
          name?: string
          slug?: string
          updated_at?: string
        }
        Relationships: []
      }
      club_join_requests: {
        Row: {
          club_id: string
          created_at: string
          id: string
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          club_id: string
          created_at?: string
          id?: string
          status?: string
          user_id: string
        }
        Update: {
          club_id?: string
          created_at?: string
          id?: string
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "club_join_requests_club_id_fkey"
            columns: ["club_id"]
            isOneToOne: false
            referencedRelation: "clubs"
            referencedColumns: ["id"]
          },
        ]
      }
      club_members: {
        Row: {
          club_id: string
          created_at: string
          id: string
          role: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          club_id: string
          created_at?: string
          id?: string
          role?: string
          user_id: string
        }
        Update: {
          club_id?: string
          created_at?: string
          id?: string
          role?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "club_members_club_id_fkey"
            columns: ["club_id"]
            isOneToOne: false
            referencedRelation: "clubs"
            referencedColumns: ["id"]
          },
        ]
      }
      club_message_reactions: {
        Row: {
          created_at: string
          emoji: string
          id: string
          message_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          emoji: string
          id?: string
          message_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          emoji?: string
          id?: string
          message_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "club_message_reactions_message_id_fkey"
            columns: ["message_id"]
            isOneToOne: false
            referencedRelation: "club_messages"
            referencedColumns: ["id"]
          },
        ]
      }
      club_messages: {
        Row: {
          body: string
          club_id: string
          created_at: string
          id: string
          is_ai: boolean
          media_duration: number | null
          media_type: string | null
          media_url: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          body?: string
          club_id: string
          created_at?: string
          id?: string
          is_ai?: boolean
          media_duration?: number | null
          media_type?: string | null
          media_url?: string | null
          user_id?: string | null
        }
        Update: {
          body?: string
          club_id?: string
          created_at?: string
          id?: string
          is_ai?: boolean
          media_duration?: number | null
          media_type?: string | null
          media_url?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "club_messages_club_id_fkey"
            columns: ["club_id"]
            isOneToOne: false
            referencedRelation: "clubs"
            referencedColumns: ["id"]
          },
        ]
      }
      clubs: {
        Row: {
          ai_enabled: boolean
          code: string
          created_at: string
          description: string
          id: string
          name: string
          owner_id: string
          require_approval: boolean
          tag: string | null
          tag_emoji: string | null
          tag_enabled: boolean
          updated_at: string
          visibility: string
        }
        ComputedFields: never
        Insert: {
          ai_enabled?: boolean
          code: string
          created_at?: string
          description?: string
          id?: string
          name: string
          owner_id: string
          require_approval?: boolean
          tag?: string | null
          tag_emoji?: string | null
          tag_enabled?: boolean
          updated_at?: string
          visibility?: string
        }
        Update: {
          ai_enabled?: boolean
          code?: string
          created_at?: string
          description?: string
          id?: string
          name?: string
          owner_id?: string
          require_approval?: boolean
          tag?: string | null
          tag_emoji?: string | null
          tag_enabled?: boolean
          updated_at?: string
          visibility?: string
        }
        Relationships: []
      }
      comments: {
        Row: {
          body: string
          created_at: string
          entity_id: string
          entity_type: string
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          entity_id: string
          entity_type: string
          id?: string
          user_id: string
        }
        Update: {
          body?: string
          created_at?: string
          entity_id?: string
          entity_type?: string
          id?: string
          user_id?: string
        }
        Relationships: []
      }
      driver_rating_history: {
        Row: {
          created_at: string
          driver_id: string
          id: string
          race_flag: string | null
          race_id: string | null
          rating: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          driver_id: string
          id?: string
          race_flag?: string | null
          race_id?: string | null
          rating: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          driver_id?: string
          id?: string
          race_flag?: string | null
          race_id?: string | null
          rating?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "driver_rating_history_driver_id_fkey"
            columns: ["driver_id"]
            isOneToOne: false
            referencedRelation: "drivers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "driver_rating_history_race_id_fkey"
            columns: ["race_id"]
            isOneToOne: false
            referencedRelation: "races"
            referencedColumns: ["id"]
          },
        ]
      }
      driver_team_stints: {
        Row: {
          created_at: string
          driver_id: string
          end_race_id: string | null
          end_year: number | null
          id: string
          role: string
          start_race_id: string | null
          start_year: number
          team_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          driver_id: string
          end_race_id?: string | null
          end_year?: number | null
          id?: string
          role?: string
          start_race_id?: string | null
          start_year: number
          team_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          driver_id?: string
          end_race_id?: string | null
          end_year?: number | null
          id?: string
          role?: string
          start_race_id?: string | null
          start_year?: number
          team_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "driver_team_stints_driver_id_fkey"
            columns: ["driver_id"]
            isOneToOne: false
            referencedRelation: "drivers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "driver_team_stints_end_race_id_fkey"
            columns: ["end_race_id"]
            isOneToOne: false
            referencedRelation: "races"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "driver_team_stints_start_race_id_fkey"
            columns: ["start_race_id"]
            isOneToOne: false
            referencedRelation: "races"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "driver_team_stints_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
        ]
      }
      drivers: {
        Row: {
          boxboxtools_driver_id: string | null
          color_key: string
          content: string | null
          contract_start_year: number | null
          created_at: string
          current_contract_until: string | null
          current_team_is_reserve: boolean
          current_team_since: number | null
          current_team_slug: string | null
          flag: string
          former_teams: NonNullable<Json>
          hero_media_url: string | null
          id: string
          info_card: string | null
          name: string
          number: number | null
          rating: number
          slug: string
          team_slug: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          boxboxtools_driver_id?: string | null
          color_key: string
          content?: string | null
          contract_start_year?: number | null
          created_at?: string
          current_contract_until?: string | null
          current_team_is_reserve?: boolean
          current_team_since?: number | null
          current_team_slug?: string | null
          flag?: string
          former_teams?: NonNullable<Json>
          hero_media_url?: string | null
          id?: string
          info_card?: string | null
          name: string
          number?: number | null
          rating?: number
          slug: string
          team_slug?: string | null
          updated_at?: string
        }
        Update: {
          boxboxtools_driver_id?: string | null
          color_key?: string
          content?: string | null
          contract_start_year?: number | null
          created_at?: string
          current_contract_until?: string | null
          current_team_is_reserve?: boolean
          current_team_since?: number | null
          current_team_slug?: string | null
          flag?: string
          former_teams?: NonNullable<Json>
          hero_media_url?: string | null
          id?: string
          info_card?: string | null
          name?: string
          number?: number | null
          rating?: number
          slug?: string
          team_slug?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "drivers_team_slug_fkey"
            columns: ["team_slug"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["slug"]
          },
        ]
      }
      duel_drafts: {
        Row: {
          booster_pool: string[]
          created_at: string
          duel_pool: string[]
          id: string
          mode: string
          used: boolean
          user_id: string
        }
        ComputedFields: never
        Insert: {
          booster_pool?: string[]
          created_at?: string
          duel_pool: string[]
          id?: string
          mode: string
          used?: boolean
          user_id: string
        }
        Update: {
          booster_pool?: string[]
          created_at?: string
          duel_pool?: string[]
          id?: string
          mode?: string
          used?: boolean
          user_id?: string
        }
        Relationships: []
      }
      duel_matches: {
        Row: {
          booster: Json | null
          created_at: string
          draft_id: string | null
          id: string
          mode: string
          my_cards: NonNullable<Json>
          opponent_cards: NonNullable<Json>
          result: string
          rounds: NonNullable<Json>
          season_points: number
          user_id: string
          vault_awarded: number
        }
        ComputedFields: never
        Insert: {
          booster?: Json | null
          created_at?: string
          draft_id?: string | null
          id?: string
          mode: string
          my_cards?: NonNullable<Json>
          opponent_cards?: NonNullable<Json>
          result: string
          rounds?: NonNullable<Json>
          season_points?: number
          user_id: string
          vault_awarded?: number
        }
        Update: {
          booster?: Json | null
          created_at?: string
          draft_id?: string | null
          id?: string
          mode?: string
          my_cards?: NonNullable<Json>
          opponent_cards?: NonNullable<Json>
          result?: string
          rounds?: NonNullable<Json>
          season_points?: number
          user_id?: string
          vault_awarded?: number
        }
        Relationships: [
          {
            foreignKeyName: "duel_matches_draft_id_fkey"
            columns: ["draft_id"]
            isOneToOne: false
            referencedRelation: "duel_drafts"
            referencedColumns: ["id"]
          },
        ]
      }
      fan_point_events: {
        Row: {
          created_at: string
          entity_slug: string
          entity_type: string
          event_key: string | null
          id: string
          points: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          entity_slug: string
          entity_type: string
          event_key?: string | null
          id?: string
          points: number
        }
        Update: {
          created_at?: string
          entity_slug?: string
          entity_type?: string
          event_key?: string | null
          id?: string
          points?: number
        }
        Relationships: []
      }
      follows: {
        Row: {
          created_at: string
          entity_slug: string
          entity_type: string
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          entity_slug: string
          entity_type: string
          id?: string
          user_id: string
        }
        Update: {
          created_at?: string
          entity_slug?: string
          entity_type?: string
          id?: string
          user_id?: string
        }
        Relationships: []
      }
      graph_folders: {
        Row: {
          created_at: string
          id: string
          name: string
          owner_id: string
          parent_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
          owner_id: string
          parent_id?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          owner_id?: string
          parent_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "graph_folders_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "graph_folders_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "graph_folders"
            referencedColumns: ["id"]
          },
        ]
      }
      graphs: {
        Row: {
          config: NonNullable<Json>
          created_at: string
          custom_title: string | null
          data: NonNullable<Json>
          folder_id: string | null
          id: string
          owner_id: string | null
          signature: string
          subtitle: string
          title: string
        }
        ComputedFields: never
        Insert: {
          config: NonNullable<Json>
          created_at?: string
          custom_title?: string | null
          data: NonNullable<Json>
          folder_id?: string | null
          id?: string
          owner_id?: string | null
          signature: string
          subtitle?: string
          title: string
        }
        Update: {
          config?: NonNullable<Json>
          created_at?: string
          custom_title?: string | null
          data?: NonNullable<Json>
          folder_id?: string | null
          id?: string
          owner_id?: string | null
          signature?: string
          subtitle?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "graphs_folder_id_fkey"
            columns: ["folder_id"]
            isOneToOne: false
            referencedRelation: "graph_folders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "graphs_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      highlight_likes: {
        Row: {
          created_at: string
          highlight_id: string
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          highlight_id: string
          id?: string
          user_id: string
        }
        Update: {
          created_at?: string
          highlight_id?: string
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "highlight_likes_highlight_id_fkey"
            columns: ["highlight_id"]
            isOneToOne: false
            referencedRelation: "highlights"
            referencedColumns: ["id"]
          },
        ]
      }
      highlight_views: {
        Row: {
          created_at: string
          highlight_id: string
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          highlight_id: string
          id?: string
          user_id: string
        }
        Update: {
          created_at?: string
          highlight_id?: string
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "highlight_views_highlight_id_fkey"
            columns: ["highlight_id"]
            isOneToOne: false
            referencedRelation: "highlights"
            referencedColumns: ["id"]
          },
        ]
      }
      highlights: {
        Row: {
          caption: string
          created_at: string
          id: string
          media_type: string
          media_url: string
          race_slug: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          caption?: string
          created_at?: string
          id?: string
          media_type?: string
          media_url: string
          race_slug: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          caption?: string
          created_at?: string
          id?: string
          media_type?: string
          media_url?: string
          race_slug?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      media_items: {
        Row: {
          caption: string
          created_at: string
          id: string
          scope: string
          sort_order: number
          updated_at: string
          url: string
        }
        ComputedFields: never
        Insert: {
          caption?: string
          created_at?: string
          id?: string
          scope: string
          sort_order?: number
          updated_at?: string
          url: string
        }
        Update: {
          caption?: string
          created_at?: string
          id?: string
          scope?: string
          sort_order?: number
          updated_at?: string
          url?: string
        }
        Relationships: []
      }
      news: {
        Row: {
          content: string | null
          created_at: string
          excerpt: string | null
          hero_media_url: string | null
          id: string
          published_at: string
          slug: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          content?: string | null
          created_at?: string
          excerpt?: string | null
          hero_media_url?: string | null
          id?: string
          published_at?: string
          slug: string
          title: string
          updated_at?: string
        }
        Update: {
          content?: string | null
          created_at?: string
          excerpt?: string | null
          hero_media_url?: string | null
          id?: string
          published_at?: string
          slug?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      notifications: {
        Row: {
          body: string
          club_id: string | null
          created_at: string
          id: string
          link: string | null
          read: boolean
          title: string
          type: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body?: string
          club_id?: string | null
          created_at?: string
          id?: string
          link?: string | null
          read?: boolean
          title: string
          type: string
          user_id: string
        }
        Update: {
          body?: string
          club_id?: string | null
          created_at?: string
          id?: string
          link?: string | null
          read?: boolean
          title?: string
          type?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_club_id_fkey"
            columns: ["club_id"]
            isOneToOne: false
            referencedRelation: "clubs"
            referencedColumns: ["id"]
          },
        ]
      }
      official_entity_post_likes: {
        Row: {
          created_at: string
          post_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          post_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          post_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "official_entity_post_likes_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "official_entity_posts"
            referencedColumns: ["id"]
          },
        ]
      }
      official_entity_posts: {
        Row: {
          author_id: string | null
          body: string
          created_at: string
          entity_slug: string
          entity_type: string
          id: string
          media_url: string | null
          published: boolean
          verified_official: boolean
        }
        ComputedFields: never
        Insert: {
          author_id?: string | null
          body?: string
          created_at?: string
          entity_slug: string
          entity_type: string
          id?: string
          media_url?: string | null
          published?: boolean
          verified_official?: boolean
        }
        Update: {
          author_id?: string | null
          body?: string
          created_at?: string
          entity_slug?: string
          entity_type?: string
          id?: string
          media_url?: string | null
          published?: boolean
          verified_official?: boolean
        }
        Relationships: []
      }
      poll_options: {
        Row: {
          created_at: string
          id: string
          label: string
          poll_id: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          label: string
          poll_id: string
          sort_order?: number
        }
        Update: {
          created_at?: string
          id?: string
          label?: string
          poll_id?: string
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "poll_options_poll_id_fkey"
            columns: ["poll_id"]
            isOneToOne: false
            referencedRelation: "polls"
            referencedColumns: ["id"]
          },
        ]
      }
      poll_reward_claims: {
        Row: {
          created_at: string
          poll_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          poll_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          poll_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "poll_reward_claims_poll_id_fkey"
            columns: ["poll_id"]
            isOneToOne: false
            referencedRelation: "polls"
            referencedColumns: ["id"]
          },
        ]
      }
      poll_votes: {
        Row: {
          created_at: string
          id: string
          option_id: string
          poll_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          option_id: string
          poll_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          option_id?: string
          poll_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "poll_votes_option_id_fkey"
            columns: ["option_id"]
            isOneToOne: false
            referencedRelation: "poll_options"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "poll_votes_poll_id_fkey"
            columns: ["poll_id"]
            isOneToOne: false
            referencedRelation: "polls"
            referencedColumns: ["id"]
          },
        ]
      }
      polls: {
        Row: {
          closes_at: string | null
          created_at: string
          created_by: string | null
          id: string
          is_admin: boolean
          question: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          closes_at?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          is_admin?: boolean
          question: string
          updated_at?: string
        }
        Update: {
          closes_at?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          is_admin?: boolean
          question?: string
          updated_at?: string
        }
        Relationships: []
      }
      prediction_sessions: {
        Row: {
          closes_at: string | null
          created_at: string
          id: string
          name: string
          result_top3: Json | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          closes_at?: string | null
          created_at?: string
          id?: string
          name: string
          result_top3?: Json | null
          status?: string
          updated_at?: string
        }
        Update: {
          closes_at?: string | null
          created_at?: string
          id?: string
          name?: string
          result_top3?: Json | null
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      predictions: {
        Row: {
          created_at: string
          id: string
          points: number
          session_id: string
          top3: NonNullable<Json>
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          points?: number
          session_id: string
          top3: NonNullable<Json>
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          points?: number
          session_id?: string
          top3?: NonNullable<Json>
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "predictions_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "prediction_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          club_tag_club_id: string | null
          created_at: string
          display_name: string | null
          id: string
          sv_linked_at: string | null
          sv_reward_claimed: boolean
          sv_user_id: string | null
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          club_tag_club_id?: string | null
          created_at?: string
          display_name?: string | null
          id: string
          sv_linked_at?: string | null
          sv_reward_claimed?: boolean
          sv_user_id?: string | null
        }
        Update: {
          avatar_url?: string | null
          club_tag_club_id?: string | null
          created_at?: string
          display_name?: string | null
          id?: string
          sv_linked_at?: string | null
          sv_reward_claimed?: boolean
          sv_user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "profiles_club_tag_club_id_fkey"
            columns: ["club_tag_club_id"]
            isOneToOne: false
            referencedRelation: "clubs"
            referencedColumns: ["id"]
          },
        ]
      }
      race_extra_sessions: {
        Row: {
          content: string
          created_at: string
          day_number: number
          id: string
          kind: string
          race_id: string
          updated_at: string
          youtube_url: string | null
        }
        ComputedFields: never
        Insert: {
          content?: string
          created_at?: string
          day_number?: number
          id?: string
          kind: string
          race_id: string
          updated_at?: string
          youtube_url?: string | null
        }
        Update: {
          content?: string
          created_at?: string
          day_number?: number
          id?: string
          kind?: string
          race_id?: string
          updated_at?: string
          youtube_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "race_extra_sessions_race_id_fkey"
            columns: ["race_id"]
            isOneToOne: false
            referencedRelation: "races"
            referencedColumns: ["id"]
          },
        ]
      }
      race_sessions: {
        Row: {
          created_at: string
          id: string
          race_id: string
          session_date: string
          session_type: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          race_id: string
          session_date: string
          session_type: string
        }
        Update: {
          created_at?: string
          id?: string
          race_id?: string
          session_date?: string
          session_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "race_sessions_race_id_fkey"
            columns: ["race_id"]
            isOneToOne: false
            referencedRelation: "races"
            referencedColumns: ["id"]
          },
        ]
      }
      races: {
        Row: {
          created_at: string
          driver_of_the_day_slug: string | null
          fastest_lap_driver_slug: string | null
          flag: string
          id: string
          is_live: boolean
          is_sprint_weekend: boolean
          name: string
          qualifying_content: string | null
          qualifying_media_url: string | null
          qualifying_updated_at: string | null
          qualifying_youtube_url: string | null
          race_content: string | null
          race_date: string | null
          race_media_url: string | null
          race_updated_at: string | null
          race_youtube_url: string | null
          round_number: number | null
          slug: string
          sprint_content: string | null
          sprint_fastest_lap_driver_slug: string | null
          sprint_media_url: string | null
          sprint_qualifying_content: string | null
          sprint_qualifying_media_url: string | null
          sprint_qualifying_youtube_url: string | null
          sprint_youtube_url: string | null
          updated_at: string
          youtube_url: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          driver_of_the_day_slug?: string | null
          fastest_lap_driver_slug?: string | null
          flag?: string
          id?: string
          is_live?: boolean
          is_sprint_weekend?: boolean
          name: string
          qualifying_content?: string | null
          qualifying_media_url?: string | null
          qualifying_updated_at?: string | null
          qualifying_youtube_url?: string | null
          race_content?: string | null
          race_date?: string | null
          race_media_url?: string | null
          race_updated_at?: string | null
          race_youtube_url?: string | null
          round_number?: number | null
          slug: string
          sprint_content?: string | null
          sprint_fastest_lap_driver_slug?: string | null
          sprint_media_url?: string | null
          sprint_qualifying_content?: string | null
          sprint_qualifying_media_url?: string | null
          sprint_qualifying_youtube_url?: string | null
          sprint_youtube_url?: string | null
          updated_at?: string
          youtube_url?: string | null
        }
        Update: {
          created_at?: string
          driver_of_the_day_slug?: string | null
          fastest_lap_driver_slug?: string | null
          flag?: string
          id?: string
          is_live?: boolean
          is_sprint_weekend?: boolean
          name?: string
          qualifying_content?: string | null
          qualifying_media_url?: string | null
          qualifying_updated_at?: string | null
          qualifying_youtube_url?: string | null
          race_content?: string | null
          race_date?: string | null
          race_media_url?: string | null
          race_updated_at?: string | null
          race_youtube_url?: string | null
          round_number?: number | null
          slug?: string
          sprint_content?: string | null
          sprint_fastest_lap_driver_slug?: string | null
          sprint_media_url?: string | null
          sprint_qualifying_content?: string | null
          sprint_qualifying_media_url?: string | null
          sprint_qualifying_youtube_url?: string | null
          sprint_youtube_url?: string | null
          updated_at?: string
          youtube_url?: string | null
        }
        Relationships: []
      }
      seasons: {
        Row: {
          created_at: string
          id: string
          is_active: boolean
          name: string
          slug: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_active?: boolean
          name: string
          slug: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          is_active?: boolean
          name?: string
          slug?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      series: {
        Row: {
          created_at: string
          description: string
          id: string
          name: string
          owner_id: string
          slug: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string
          id?: string
          name: string
          owner_id: string
          slug: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string
          id?: string
          name?: string
          owner_id?: string
          slug?: string
          updated_at?: string
        }
        Relationships: []
      }
      series_admin_credentials: {
        Row: {
          created_at: string
          password_hash: string
          series_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          password_hash: string
          series_id: string
        }
        Update: {
          created_at?: string
          password_hash?: string
          series_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "series_admin_credentials_series_id_fkey"
            columns: ["series_id"]
            isOneToOne: true
            referencedRelation: "series"
            referencedColumns: ["id"]
          },
        ]
      }
      series_drivers: {
        Row: {
          color_key: string
          content: string
          created_at: string
          flag: string
          id: string
          name: string
          number: number | null
          series_id: string
          slug: string
          team_id: string | null
        }
        ComputedFields: never
        Insert: {
          color_key?: string
          content?: string
          created_at?: string
          flag?: string
          id?: string
          name: string
          number?: number | null
          series_id: string
          slug: string
          team_id?: string | null
        }
        Update: {
          color_key?: string
          content?: string
          created_at?: string
          flag?: string
          id?: string
          name?: string
          number?: number | null
          series_id?: string
          slug?: string
          team_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "series_drivers_series_id_fkey"
            columns: ["series_id"]
            isOneToOne: false
            referencedRelation: "series"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "series_drivers_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "series_teams"
            referencedColumns: ["id"]
          },
        ]
      }
      series_news: {
        Row: {
          content: string
          created_at: string
          excerpt: string
          id: string
          published_at: string
          series_id: string
          slug: string
          title: string
        }
        ComputedFields: never
        Insert: {
          content?: string
          created_at?: string
          excerpt?: string
          id?: string
          published_at?: string
          series_id: string
          slug: string
          title: string
        }
        Update: {
          content?: string
          created_at?: string
          excerpt?: string
          id?: string
          published_at?: string
          series_id?: string
          slug?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "series_news_series_id_fkey"
            columns: ["series_id"]
            isOneToOne: false
            referencedRelation: "series"
            referencedColumns: ["id"]
          },
        ]
      }
      series_races: {
        Row: {
          created_at: string
          flag: string
          id: string
          name: string
          qualifying_content: string
          race_content: string
          race_date: string | null
          series_id: string
          slug: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          flag?: string
          id?: string
          name: string
          qualifying_content?: string
          race_content?: string
          race_date?: string | null
          series_id: string
          slug: string
        }
        Update: {
          created_at?: string
          flag?: string
          id?: string
          name?: string
          qualifying_content?: string
          race_content?: string
          race_date?: string | null
          series_id?: string
          slug?: string
        }
        Relationships: [
          {
            foreignKeyName: "series_races_series_id_fkey"
            columns: ["series_id"]
            isOneToOne: false
            referencedRelation: "series"
            referencedColumns: ["id"]
          },
        ]
      }
      series_teams: {
        Row: {
          color_key: string
          content: string
          created_at: string
          id: string
          name: string
          series_id: string
          slug: string
        }
        ComputedFields: never
        Insert: {
          color_key?: string
          content?: string
          created_at?: string
          id?: string
          name: string
          series_id: string
          slug: string
        }
        Update: {
          color_key?: string
          content?: string
          created_at?: string
          id?: string
          name?: string
          series_id?: string
          slug?: string
        }
        Relationships: [
          {
            foreignKeyName: "series_teams_series_id_fkey"
            columns: ["series_id"]
            isOneToOne: false
            referencedRelation: "series"
            referencedColumns: ["id"]
          },
        ]
      }
      stats_pages: {
        Row: {
          content: string | null
          hero_media_url: string | null
          id: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          content?: string | null
          hero_media_url?: string | null
          id: string
          title: string
          updated_at?: string
        }
        Update: {
          content?: string | null
          hero_media_url?: string | null
          id?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      teams: {
        Row: {
          color_key: string
          content: string | null
          created_at: string
          current_driver_slugs: NonNullable<Json>
          engine_contract_start_year: number | null
          engine_contract_year: number | null
          engine_supplier: string | null
          flag: string
          former_lineups: NonNullable<Json>
          hero_media_url: string | null
          id: string
          info_card: string | null
          logo_url: string | null
          name: string
          slug: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          color_key: string
          content?: string | null
          created_at?: string
          current_driver_slugs?: NonNullable<Json>
          engine_contract_start_year?: number | null
          engine_contract_year?: number | null
          engine_supplier?: string | null
          flag?: string
          former_lineups?: NonNullable<Json>
          hero_media_url?: string | null
          id?: string
          info_card?: string | null
          logo_url?: string | null
          name: string
          slug: string
          updated_at?: string
        }
        Update: {
          color_key?: string
          content?: string | null
          created_at?: string
          current_driver_slugs?: NonNullable<Json>
          engine_contract_start_year?: number | null
          engine_contract_year?: number | null
          engine_supplier?: string | null
          flag?: string
          former_lineups?: NonNullable<Json>
          hero_media_url?: string | null
          id?: string
          info_card?: string | null
          logo_url?: string | null
          name?: string
          slug?: string
          updated_at?: string
        }
        Relationships: []
      }
      user_cards: {
        Row: {
          card_id: string
          copies: number
          created_at: string
          id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          card_id: string
          copies?: number
          created_at?: string
          id?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          card_id?: string
          copies?: number
          created_at?: string
          id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_cards_card_id_fkey"
            columns: ["card_id"]
            isOneToOne: false
            referencedRelation: "cards"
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
      user_vault: {
        Row: {
          created_at: string
          points: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          points?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          points?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      my_prediction_rank: {
        Args: { since_date?: string }
        Returns: {
          points: number
          rank: number
        }[]
      }
      read_poll_result_counts: {
        Args: { target_poll_id: string }
        Returns: {
          option_id: string
          vote_count: number
        }[]
      }
      read_public_profile: {
        Args: { profile_id: string }
        Returns: {
          avatar_url: string
          club_tag_club_id: string
          display_name: string
          id: string
        }[]
      }
    }
    Enums: {
      app_role: "admin"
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
    },
  },
} as const
