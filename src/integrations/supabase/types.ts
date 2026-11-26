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
      battles: {
        Row: {
          challenger_id: string
          challenger_score: number
          completed_at: string | null
          created_at: string
          id: string
          opponent_id: string
          opponent_score: number
          questions: Json | null
          status: string
          subject_id: string | null
          winner_id: string | null
        }
        Insert: {
          challenger_id: string
          challenger_score?: number
          completed_at?: string | null
          created_at?: string
          id?: string
          opponent_id: string
          opponent_score?: number
          questions?: Json | null
          status?: string
          subject_id?: string | null
          winner_id?: string | null
        }
        Update: {
          challenger_id?: string
          challenger_score?: number
          completed_at?: string | null
          created_at?: string
          id?: string
          opponent_id?: string
          opponent_score?: number
          questions?: Json | null
          status?: string
          subject_id?: string | null
          winner_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "battles_subject_id_fkey"
            columns: ["subject_id"]
            isOneToOne: false
            referencedRelation: "subjects"
            referencedColumns: ["id"]
          },
        ]
      }
      chapters: {
        Row: {
          ai_generated: boolean
          created_at: string
          description: string | null
          icon: string | null
          id: string
          is_active: boolean
          name: string
          order_index: number
          subject_id: string
          updated_at: string
        }
        Insert: {
          ai_generated?: boolean
          created_at?: string
          description?: string | null
          icon?: string | null
          id?: string
          is_active?: boolean
          name: string
          order_index?: number
          subject_id: string
          updated_at?: string
        }
        Update: {
          ai_generated?: boolean
          created_at?: string
          description?: string | null
          icon?: string | null
          id?: string
          is_active?: boolean
          name?: string
          order_index?: number
          subject_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "chapters_subject_id_fkey"
            columns: ["subject_id"]
            isOneToOne: false
            referencedRelation: "subjects"
            referencedColumns: ["id"]
          },
        ]
      }
      coin_transactions: {
        Row: {
          amount: number
          balance_after: number
          created_at: string
          description: string | null
          id: string
          kind: string
          metadata: Json
          user_id: string
        }
        Insert: {
          amount: number
          balance_after: number
          created_at?: string
          description?: string | null
          id?: string
          kind: string
          metadata?: Json
          user_id: string
        }
        Update: {
          amount?: number
          balance_after?: number
          created_at?: string
          description?: string | null
          id?: string
          kind?: string
          metadata?: Json
          user_id?: string
        }
        Relationships: []
      }
      daily_quests: {
        Row: {
          created_at: string
          current_count: number
          id: string
          is_completed: boolean
          quest_date: string
          quest_type: string
          target_count: number
          user_id: string
          xp_reward: number
        }
        Insert: {
          created_at?: string
          current_count?: number
          id?: string
          is_completed?: boolean
          quest_date?: string
          quest_type: string
          target_count?: number
          user_id: string
          xp_reward?: number
        }
        Update: {
          created_at?: string
          current_count?: number
          id?: string
          is_completed?: boolean
          quest_date?: string
          quest_type?: string
          target_count?: number
          user_id?: string
          xp_reward?: number
        }
        Relationships: []
      }
      friendships: {
        Row: {
          created_at: string
          friend_id: string
          id: string
          status: string
          user_id: string
        }
        Insert: {
          created_at?: string
          friend_id: string
          id?: string
          status?: string
          user_id: string
        }
        Update: {
          created_at?: string
          friend_id?: string
          id?: string
          status?: string
          user_id?: string
        }
        Relationships: []
      }
      game_scores: {
        Row: {
          created_at: string
          game_type: string
          id: string
          level_reached: number
          score: number
          time_spent_seconds: number
          user_id: string
        }
        Insert: {
          created_at?: string
          game_type: string
          id?: string
          level_reached?: number
          score?: number
          time_spent_seconds?: number
          user_id: string
        }
        Update: {
          created_at?: string
          game_type?: string
          id?: string
          level_reached?: number
          score?: number
          time_spent_seconds?: number
          user_id?: string
        }
        Relationships: []
      }
      lesson_progress: {
        Row: {
          best_score: number
          completed_at: string | null
          created_at: string
          id: string
          stars: number
          status: string
          topic_id: string
          updated_at: string
          user_id: string
        }
        Insert: {
          best_score?: number
          completed_at?: string | null
          created_at?: string
          id?: string
          stars?: number
          status?: string
          topic_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          best_score?: number
          completed_at?: string | null
          created_at?: string
          id?: string
          stars?: number
          status?: string
          topic_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      notifications: {
        Row: {
          created_at: string
          data: Json | null
          id: string
          is_read: boolean
          message: string
          title: string
          type: string
          user_id: string
        }
        Insert: {
          created_at?: string
          data?: Json | null
          id?: string
          is_read?: boolean
          message: string
          title: string
          type?: string
          user_id: string
        }
        Update: {
          created_at?: string
          data?: Json | null
          id?: string
          is_read?: boolean
          message?: string
          title?: string
          type?: string
          user_id?: string
        }
        Relationships: []
      }
      pro_subscriptions: {
        Row: {
          created_at: string
          discount_percent: number
          expires_at: string
          id: string
          price_uzs: number
          referral_count_at_purchase: number
          starts_at: string
          status: string
          user_id: string
        }
        Insert: {
          created_at?: string
          discount_percent?: number
          expires_at: string
          id?: string
          price_uzs: number
          referral_count_at_purchase?: number
          starts_at?: string
          status?: string
          user_id: string
        }
        Update: {
          created_at?: string
          discount_percent?: number
          expires_at?: string
          id?: string
          price_uzs?: number
          referral_count_at_purchase?: number
          starts_at?: string
          status?: string
          user_id?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          bio: string | null
          coins_xp_milestones_claimed: number
          created_at: string
          daily_pro_bonus_claimed_on: string | null
          display_name: string | null
          gems: number
          hearts: number
          id: string
          is_pro: boolean
          last_heart_lost_at: string | null
          last_streak_date: string | null
          last_weekly_bonus_at: string | null
          league: string
          level: number
          pro_expires_at: string | null
          referral_code: string | null
          referrals_count: number
          referred_by: string | null
          streak_days: number
          total_xp: number
          updated_at: string
          user_id: string
          xp: number
        }
        Insert: {
          avatar_url?: string | null
          bio?: string | null
          coins_xp_milestones_claimed?: number
          created_at?: string
          daily_pro_bonus_claimed_on?: string | null
          display_name?: string | null
          gems?: number
          hearts?: number
          id?: string
          is_pro?: boolean
          last_heart_lost_at?: string | null
          last_streak_date?: string | null
          last_weekly_bonus_at?: string | null
          league?: string
          level?: number
          pro_expires_at?: string | null
          referral_code?: string | null
          referrals_count?: number
          referred_by?: string | null
          streak_days?: number
          total_xp?: number
          updated_at?: string
          user_id: string
          xp?: number
        }
        Update: {
          avatar_url?: string | null
          bio?: string | null
          coins_xp_milestones_claimed?: number
          created_at?: string
          daily_pro_bonus_claimed_on?: string | null
          display_name?: string | null
          gems?: number
          hearts?: number
          id?: string
          is_pro?: boolean
          last_heart_lost_at?: string | null
          last_streak_date?: string | null
          last_weekly_bonus_at?: string | null
          league?: string
          level?: number
          pro_expires_at?: string | null
          referral_code?: string | null
          referrals_count?: number
          referred_by?: string | null
          streak_days?: number
          total_xp?: number
          updated_at?: string
          user_id?: string
          xp?: number
        }
        Relationships: []
      }
      questions: {
        Row: {
          correct_answer: string
          created_at: string
          created_by: string | null
          difficulty: number
          explanation: string | null
          id: string
          is_ai_generated: boolean
          options: Json
          question_text: string
          topic_id: string
        }
        Insert: {
          correct_answer: string
          created_at?: string
          created_by?: string | null
          difficulty?: number
          explanation?: string | null
          id?: string
          is_ai_generated?: boolean
          options?: Json
          question_text: string
          topic_id: string
        }
        Update: {
          correct_answer?: string
          created_at?: string
          created_by?: string | null
          difficulty?: number
          explanation?: string | null
          id?: string
          is_ai_generated?: boolean
          options?: Json
          question_text?: string
          topic_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "questions_topic_id_fkey"
            columns: ["topic_id"]
            isOneToOne: false
            referencedRelation: "topics"
            referencedColumns: ["id"]
          },
        ]
      }
      subject_placements: {
        Row: {
          created_at: string
          id: string
          level: number
          score: number
          subject_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          level?: number
          score?: number
          subject_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          level?: number
          score?: number
          subject_id?: string
          user_id?: string
        }
        Relationships: []
      }
      subjects: {
        Row: {
          category: string
          created_at: string
          description: string | null
          icon: string | null
          id: string
          is_active: boolean
          name: string
        }
        Insert: {
          category?: string
          created_at?: string
          description?: string | null
          icon?: string | null
          id?: string
          is_active?: boolean
          name: string
        }
        Update: {
          category?: string
          created_at?: string
          description?: string | null
          icon?: string | null
          id?: string
          is_active?: boolean
          name?: string
        }
        Relationships: []
      }
      test_answers: {
        Row: {
          created_at: string
          id: string
          is_correct: boolean
          question_id: string
          session_id: string
          time_spent_seconds: number
          user_answer: string | null
        }
        Insert: {
          created_at?: string
          id?: string
          is_correct?: boolean
          question_id: string
          session_id: string
          time_spent_seconds?: number
          user_answer?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          is_correct?: boolean
          question_id?: string
          session_id?: string
          time_spent_seconds?: number
          user_answer?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "test_answers_question_id_fkey"
            columns: ["question_id"]
            isOneToOne: false
            referencedRelation: "questions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "test_answers_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "test_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      test_sessions: {
        Row: {
          completed_at: string | null
          correct_answers: number
          created_at: string
          difficulty_level: number
          id: string
          score: number
          session_type: string
          subject_id: string | null
          time_spent_seconds: number
          topic_id: string | null
          total_questions: number
          user_id: string
        }
        Insert: {
          completed_at?: string | null
          correct_answers?: number
          created_at?: string
          difficulty_level?: number
          id?: string
          score?: number
          session_type?: string
          subject_id?: string | null
          time_spent_seconds?: number
          topic_id?: string | null
          total_questions?: number
          user_id: string
        }
        Update: {
          completed_at?: string | null
          correct_answers?: number
          created_at?: string
          difficulty_level?: number
          id?: string
          score?: number
          session_type?: string
          subject_id?: string | null
          time_spent_seconds?: number
          topic_id?: string | null
          total_questions?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "test_sessions_subject_id_fkey"
            columns: ["subject_id"]
            isOneToOne: false
            referencedRelation: "subjects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "test_sessions_topic_id_fkey"
            columns: ["topic_id"]
            isOneToOne: false
            referencedRelation: "topics"
            referencedColumns: ["id"]
          },
        ]
      }
      topics: {
        Row: {
          ai_generated: boolean
          chapter_id: string | null
          created_at: string
          description: string | null
          difficulty_level: number
          icon: string | null
          id: string
          is_active: boolean
          name: string
          order_index: number
          subject_id: string
          xp_reward: number
        }
        Insert: {
          ai_generated?: boolean
          chapter_id?: string | null
          created_at?: string
          description?: string | null
          difficulty_level?: number
          icon?: string | null
          id?: string
          is_active?: boolean
          name: string
          order_index?: number
          subject_id: string
          xp_reward?: number
        }
        Update: {
          ai_generated?: boolean
          chapter_id?: string | null
          created_at?: string
          description?: string | null
          difficulty_level?: number
          icon?: string | null
          id?: string
          is_active?: boolean
          name?: string
          order_index?: number
          subject_id?: string
          xp_reward?: number
        }
        Relationships: [
          {
            foreignKeyName: "topics_chapter_id_fkey"
            columns: ["chapter_id"]
            isOneToOne: false
            referencedRelation: "chapters"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "topics_subject_id_fkey"
            columns: ["subject_id"]
            isOneToOne: false
            referencedRelation: "subjects"
            referencedColumns: ["id"]
          },
        ]
      }
      universities: {
        Row: {
          created_at: string
          created_by: string | null
          description: string | null
          id: string
          is_active: boolean
          is_approved: boolean
          location: string | null
          logo_url: string | null
          min_score: number
          name: string
          required_subjects: Json | null
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          is_active?: boolean
          is_approved?: boolean
          location?: string | null
          logo_url?: string | null
          min_score?: number
          name: string
          required_subjects?: Json | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          is_active?: boolean
          is_approved?: boolean
          location?: string | null
          logo_url?: string | null
          min_score?: number
          name?: string
          required_subjects?: Json | null
        }
        Relationships: []
      }
      university_predictions: {
        Row: {
          based_on_sessions: Json | null
          chance_percentage: number
          created_at: string
          id: string
          predicted_score: number
          university_id: string
          user_id: string
        }
        Insert: {
          based_on_sessions?: Json | null
          chance_percentage?: number
          created_at?: string
          id?: string
          predicted_score?: number
          university_id: string
          user_id: string
        }
        Update: {
          based_on_sessions?: Json | null
          chance_percentage?: number
          created_at?: string
          id?: string
          predicted_score?: number
          university_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "university_predictions_university_id_fkey"
            columns: ["university_id"]
            isOneToOne: false
            referencedRelation: "universities"
            referencedColumns: ["id"]
          },
        ]
      }
      user_entitlements: {
        Row: {
          created_at: string
          expires_at: string | null
          id: string
          kind: string
          metadata: Json
          user_id: string
          uses_left: number | null
        }
        Insert: {
          created_at?: string
          expires_at?: string | null
          id?: string
          kind: string
          metadata?: Json
          user_id: string
          uses_left?: number | null
        }
        Update: {
          created_at?: string
          expires_at?: string | null
          id?: string
          kind?: string
          metadata?: Json
          user_id?: string
          uses_left?: number | null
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
          role?: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      user_streaks: {
        Row: {
          activities_count: number
          id: string
          streak_date: string
          user_id: string
          xp_earned: number
        }
        Insert: {
          activities_count?: number
          id?: string
          streak_date: string
          user_id: string
          xp_earned?: number
        }
        Update: {
          activities_count?: number
          id?: string
          streak_date?: string
          user_id?: string
          xp_earned?: number
        }
        Relationships: []
      }
    }
    Views: {
      public_profiles: {
        Row: {
          avatar_url: string | null
          bio: string | null
          created_at: string | null
          display_name: string | null
          id: string | null
          is_pro: boolean | null
          league: string | null
          level: number | null
          streak_days: number | null
          total_xp: number | null
          user_id: string | null
          xp: number | null
        }
        Insert: {
          avatar_url?: string | null
          bio?: string | null
          created_at?: string | null
          display_name?: string | null
          id?: string | null
          is_pro?: boolean | null
          league?: string | null
          level?: number | null
          streak_days?: number | null
          total_xp?: number | null
          user_id?: string | null
          xp?: number | null
        }
        Update: {
          avatar_url?: string | null
          bio?: string | null
          created_at?: string | null
          display_name?: string | null
          id?: string | null
          is_pro?: boolean | null
          league?: string | null
          level?: number | null
          streak_days?: number | null
          total_xp?: number | null
          user_id?: string | null
          xp?: number | null
        }
        Relationships: []
      }
    }
    Functions: {
      apply_referral: { Args: { _code: string }; Returns: Json }
      award_xp: {
        Args: { _xp: number }
        Returns: {
          avatar_url: string | null
          bio: string | null
          coins_xp_milestones_claimed: number
          created_at: string
          daily_pro_bonus_claimed_on: string | null
          display_name: string | null
          gems: number
          hearts: number
          id: string
          is_pro: boolean
          last_heart_lost_at: string | null
          last_streak_date: string | null
          last_weekly_bonus_at: string | null
          league: string
          level: number
          pro_expires_at: string | null
          referral_code: string | null
          referrals_count: number
          referred_by: string | null
          streak_days: number
          total_xp: number
          updated_at: string
          user_id: string
          xp: number
        }
        SetofOptions: {
          from: "*"
          to: "profiles"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      charge_feature: { Args: { _feature: string }; Returns: Json }
      claim_weekly_bonus: { Args: never; Returns: Json }
      claim_xp_milestone_coins: {
        Args: never
        Returns: {
          avatar_url: string | null
          bio: string | null
          coins_xp_milestones_claimed: number
          created_at: string
          daily_pro_bonus_claimed_on: string | null
          display_name: string | null
          gems: number
          hearts: number
          id: string
          is_pro: boolean
          last_heart_lost_at: string | null
          last_streak_date: string | null
          last_weekly_bonus_at: string | null
          league: string
          level: number
          pro_expires_at: string | null
          referral_code: string | null
          referrals_count: number
          referred_by: string | null
          streak_days: number
          total_xp: number
          updated_at: string
          user_id: string
          xp: number
        }
        SetofOptions: {
          from: "*"
          to: "profiles"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      consume_entitlement: { Args: { _kind: string }; Returns: Json }
      get_active_entitlements: {
        Args: never
        Returns: {
          created_at: string
          expires_at: string | null
          id: string
          kind: string
          metadata: Json
          user_id: string
          uses_left: number | null
        }[]
        SetofOptions: {
          from: "*"
          to: "user_entitlements"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      get_daily_quests: { Args: never; Returns: Json }
      get_leaderboard: {
        Args: { _limit?: number }
        Returns: {
          avatar_url: string
          display_name: string
          is_pro: boolean
          league: string
          level: number
          streak_days: number
          total_xp: number
          user_id: string
        }[]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      log_coin_tx: {
        Args: {
          _amount: number
          _balance_after: number
          _description: string
          _kind: string
          _meta?: Json
          _user_id: string
        }
        Returns: undefined
      }
      lose_heart: {
        Args: never
        Returns: {
          avatar_url: string | null
          bio: string | null
          coins_xp_milestones_claimed: number
          created_at: string
          daily_pro_bonus_claimed_on: string | null
          display_name: string | null
          gems: number
          hearts: number
          id: string
          is_pro: boolean
          last_heart_lost_at: string | null
          last_streak_date: string | null
          last_weekly_bonus_at: string | null
          league: string
          level: number
          pro_expires_at: string | null
          referral_code: string | null
          referrals_count: number
          referred_by: string | null
          streak_days: number
          total_xp: number
          updated_at: string
          user_id: string
          xp: number
        }
        SetofOptions: {
          from: "*"
          to: "profiles"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      purchase_entitlement: {
        Args: {
          _cost: number
          _duration_hours?: number
          _kind: string
          _metadata?: Json
          _uses?: number
        }
        Returns: Json
      }
      purchase_pro: {
        Args: { _months?: number }
        Returns: {
          created_at: string
          discount_percent: number
          expires_at: string
          id: string
          price_uzs: number
          referral_count_at_purchase: number
          starts_at: string
          status: string
          user_id: string
        }
        SetofOptions: {
          from: "*"
          to: "pro_subscriptions"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      referral_discount: { Args: { _user_id: string }; Returns: number }
      refill_hearts_with_coin: {
        Args: never
        Returns: {
          avatar_url: string | null
          bio: string | null
          coins_xp_milestones_claimed: number
          created_at: string
          daily_pro_bonus_claimed_on: string | null
          display_name: string | null
          gems: number
          hearts: number
          id: string
          is_pro: boolean
          last_heart_lost_at: string | null
          last_streak_date: string | null
          last_weekly_bonus_at: string | null
          league: string
          level: number
          pro_expires_at: string | null
          referral_code: string | null
          referrals_count: number
          referred_by: string | null
          streak_days: number
          total_xp: number
          updated_at: string
          user_id: string
          xp: number
        }
        SetofOptions: {
          from: "*"
          to: "profiles"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      refill_hearts_with_gems: {
        Args: never
        Returns: {
          avatar_url: string | null
          bio: string | null
          coins_xp_milestones_claimed: number
          created_at: string
          daily_pro_bonus_claimed_on: string | null
          display_name: string | null
          gems: number
          hearts: number
          id: string
          is_pro: boolean
          last_heart_lost_at: string | null
          last_streak_date: string | null
          last_weekly_bonus_at: string | null
          league: string
          level: number
          pro_expires_at: string | null
          referral_code: string | null
          referrals_count: number
          referred_by: string | null
          streak_days: number
          total_xp: number
          updated_at: string
          user_id: string
          xp: number
        }
        SetofOptions: {
          from: "*"
          to: "profiles"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      regenerate_hearts: {
        Args: never
        Returns: {
          avatar_url: string | null
          bio: string | null
          coins_xp_milestones_claimed: number
          created_at: string
          daily_pro_bonus_claimed_on: string | null
          display_name: string | null
          gems: number
          hearts: number
          id: string
          is_pro: boolean
          last_heart_lost_at: string | null
          last_streak_date: string | null
          last_weekly_bonus_at: string | null
          league: string
          level: number
          pro_expires_at: string | null
          referral_code: string | null
          referrals_count: number
          referred_by: string | null
          streak_days: number
          total_xp: number
          updated_at: string
          user_id: string
          xp: number
        }
        SetofOptions: {
          from: "*"
          to: "profiles"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      send_battle_invite: {
        Args: { _battle_id: string; _friend_id: string; _topic_name: string }
        Returns: undefined
      }
      view_user_details: { Args: { _target: string }; Returns: Json }
    }
    Enums: {
      app_role: "admin" | "moderator" | "user"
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
    Enums: {
      app_role: ["admin", "moderator", "user"],
    },
  },
} as const
