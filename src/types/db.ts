// @context: Database schema types — 1:1 mirror of supabase/migrations/20261204134928_init.sql
// @purpose: Single source of truth for table row shapes, shared with the
//           Supabase client (createClient<Database>).
// @behavior: Pure type exports — no runtime code. Column names match the
//            schema exactly (snake_case); TS mappings are uuid/text/time →
//            string, numeric/int → number, boolean → boolean, text[] → string[].
// @dependencies: None (matches db/ERD.md and the three migration files)
//
// @typeflow: supabase.from('table').select() (Row types) → lib/api layer → components
// @typeflow: search_properties(...) RPC → SearchPropertiesParams → SearchPropertiesRow[] → listing grid
//
// @migration-history: v0.1.0 — added with db/ migrations (ERD + 0001/0002/0003)

// ------------------------------------------------------------
// Postgres enums (public schema, 20261204134928_init.sql §2)
// ------------------------------------------------------------
export type UserRole = "tenant" | "landlord" | "admin";
export type PropertyType =
  "boarding_house" | "apartment" | "dormitory" | "house" | "studio";
export type GenderPolicy = "any" | "male_only" | "female_only";
export type PropertyStatus =
  "draft" | "pending_review" | "published" | "archived";
export type RoomType = "bedspace" | "shared" | "private" | "studio";
export type RoomStatus = "available" | "full" | "maintenance";
export type AmenityCategory =
  | "connectivity"
  | "comfort"
  | "kitchen"
  | "bathroom"
  | "laundry"
  | "parking"
  | "security"
  | "other";
export type ViewingStatus =
  "pending" | "approved" | "declined" | "completed" | "cancelled";
export type BookingStatus =
  "pending" | "approved" | "rejected" | "active" | "completed" | "cancelled";
export type PaymentType = "deposit" | "advance" | "monthly_rent" | "refund";
export type PaymentMethod = "cash" | "gcash" | "maya" | "bank_transfer";
export type PaymentStatus = "pending" | "paid" | "failed" | "refunded";
export type ReviewTargetType =
  "profile" | "property" | "room" | "review" | "message";
export type ReportStatus = "pending" | "reviewed" | "resolved" | "dismissed";
export type VerificationDocType =
  "government_id" | "school_id" | "company_id" | "proof_of_address";
export type VerificationStatus = "pending" | "approved" | "rejected";
export type NotificationType =
  | "booking_request"
  | "booking_update"
  | "viewing_request"
  | "viewing_update"
  | "message"
  | "review"
  | "payment"
  | "verification"
  | "system";

// ------------------------------------------------------------
// Table rows (public schema, 20261204134928_init.sql §3)
// ------------------------------------------------------------
export type Profile = {
  id: string;
  full_name: string;
  avatar_url: string | null;
  phone: string | null;
  bio: string | null;
  location: string | null;
  details: string | null;
  occupation: string | null;
  tags: string[] | null;
  facebook_url: string | null;
  instagram_url: string | null;
  x_url: string | null;
  tiktok_url: string | null;
  role: UserRole;
  is_verified: boolean;
  created_at: string;
  updated_at: string;
};

export type Amenity = {
  id: string;
  slug: string;
  name: string;
  icon: string | null;
  category: AmenityCategory;
  sort_order: number;
  created_at: string;
  updated_at: string;
};

export type Property = {
  id: string;
  owner_id: string;
  title: string;
  description: string;
  property_type: PropertyType;
  address: string;
  barangay: string;
  city: string;
  province: string;
  lat: number | null;
  lng: number | null;
  nearby_landmarks: string | null;
  gender_policy: GenderPolicy;
  curfew_time: string | null;
  status: PropertyStatus;
  is_featured: boolean;
  /** Maintained by recalc_property_rating(); never write from the client. */
  rating_avg: number;
  review_count: number;
  /** Generated tsvector column — returned by PostgREST, absent on view rows without the column. */
  search_tsv?: string;
  deleted_at: string | null;
  created_at: string;
  updated_at: string;
};

export type Room = {
  id: string;
  property_id: string;
  name: string;
  room_type: RoomType;
  capacity: number;
  /** Maintained by sync_room_occupancy(); never write from the client. */
  occupied_count: number;
  monthly_price: number;
  deposit_amount: number;
  advance_months: number;
  size_sqm: number | null;
  utilities_included: string[];
  available_from: string | null;
  status: RoomStatus;
  created_at: string;
  updated_at: string;
};

export type PropertyImage = {
  id: string;
  property_id: string;
  storage_path: string;
  sort_order: number;
  is_cover: boolean;
  created_at: string;
  updated_at: string;
};

export type RoomImage = {
  id: string;
  room_id: string;
  storage_path: string;
  sort_order: number;
  is_cover: boolean;
  created_at: string;
  updated_at: string;
};

/** Composite PK (property_id, amenity_id) — no surrogate id. */
export type PropertyAmenity = {
  property_id: string;
  amenity_id: string;
  created_at: string;
  updated_at: string;
};

/** Composite PK (room_id, amenity_id) — no surrogate id. */
export type RoomAmenity = {
  room_id: string;
  amenity_id: string;
  created_at: string;
  updated_at: string;
};

export type HouseRule = {
  id: string;
  property_id: string;
  rule_text: string;
  sort_order: number;
  created_at: string;
  updated_at: string;
};

/** Composite PK (user_id, property_id) — no surrogate id. */
export type Favorite = {
  user_id: string;
  property_id: string;
  created_at: string;
  updated_at: string;
};

export type ViewingRequest = {
  id: string;
  tenant_id: string;
  property_id: string;
  requested_datetime: string;
  status: ViewingStatus;
  note: string | null;
  created_at: string;
  updated_at: string;
};

export type Booking = {
  id: string;
  room_id: string;
  tenant_id: string;
  move_in_date: string;
  duration_months: number;
  monthly_price_snapshot: number;
  deposit_snapshot: number;
  status: BookingStatus;
  note: string | null;
  decided_at: string | null;
  created_at: string;
  updated_at: string;
};

export type Payment = {
  id: string;
  booking_id: string;
  amount: number;
  type: PaymentType;
  method: PaymentMethod;
  status: PaymentStatus;
  reference_no: string | null;
  proof_path: string | null;
  due_date: string | null;
  paid_at: string | null;
  created_at: string;
  updated_at: string;
};

export type Review = {
  id: string;
  booking_id: string;
  reviewer_id: string;
  property_id: string;
  rating_overall: number;
  rating_cleanliness: number;
  rating_location: number;
  rating_value: number;
  comment: string;
  landlord_reply: string | null;
  created_at: string;
  updated_at: string;
};

export type Conversation = {
  id: string;
  property_id: string | null;
  created_by: string;
  last_message_at: string | null;
  created_at: string;
  updated_at: string;
};

/** Composite PK (conversation_id, user_id) — no surrogate id. */
export type ConversationParticipant = {
  conversation_id: string;
  user_id: string;
  last_read_at: string | null;
  joined_at: string;
  created_at: string;
  updated_at: string;
};

export type Message = {
  id: string;
  conversation_id: string;
  sender_id: string;
  body: string;
  read_at: string | null;
  created_at: string;
  updated_at: string;
};

export type Notification = {
  id: string;
  user_id: string;
  type: NotificationType;
  title: string;
  body: string | null;
  link: string | null;
  is_read: boolean;
  created_at: string;
  updated_at: string;
};

export type Report = {
  id: string;
  reporter_id: string;
  /** Polymorphic target (profile/property/room/review/message). */
  target_type: ReviewTargetType;
  target_id: string;
  reason: string;
  status: ReportStatus;
  created_at: string;
  updated_at: string;
};

export type VerificationDocument = {
  id: string;
  user_id: string;
  doc_type: VerificationDocType;
  storage_path: string;
  status: VerificationStatus;
  reviewed_by: string | null;
  review_note: string | null;
  created_at: string;
  updated_at: string;
};

// ------------------------------------------------------------
// Views (20261204134928_init.sql §8)
// ------------------------------------------------------------
export type PropertyCard = {
  id: string;
  title: string;
  property_type: PropertyType;
  address: string;
  barangay: string;
  city: string;
  province: string;
  lat: number | null;
  lng: number | null;
  gender_policy: GenderPolicy;
  curfew_time: string | null;
  is_featured: boolean;
  rating_avg: number;
  review_count: number;
  created_at: string;
  cover_image_path: string | null;
  min_monthly_price: number | null;
  available_room_count: number;
};

export type PublicProfile = {
  id: string;
  full_name: string;
  avatar_url: string | null;
  is_verified: boolean;
  role: UserRole;
  created_at: string;
  // Landlord-only contact columns (20261210190000); null for tenants.
  phone: string | null;
  facebook_url: string | null;
  instagram_url: string | null;
  x_url: string | null;
  tiktok_url: string | null;
};

// ------------------------------------------------------------
// RPC contracts (20261204134928_init.sql §7 / §9)
// ------------------------------------------------------------
export type CreateBookingArgs = {
  p_room_id: string;
  p_tenant_id: string;
  p_move_in_date: string;
  p_duration_months?: number;
  p_note?: string | null;
};

export type SearchPropertiesArgs = {
  p_city?: string | null;
  p_min_price?: number | null;
  p_max_price?: number | null;
  p_room_type?: RoomType | null;
  p_gender_policy?: GenderPolicy | null;
  p_amenities?: string[] | null;
  p_near_lat?: number | null;
  p_near_lng?: number | null;
  p_radius_km?: number | null;
  p_sort?: "newest" | "price_asc" | "price_desc" | "rating" | "distance";
  p_limit?: number;
  p_offset?: number;
  p_query?: string | null;
};

export type SearchPropertiesRow = {
  id: string;
  title: string;
  description: string;
  property_type: PropertyType;
  address: string;
  barangay: string;
  city: string;
  lat: number | null;
  lng: number | null;
  gender_policy: GenderPolicy;
  curfew_time: string | null;
  is_featured: boolean;
  rating_avg: number;
  review_count: number;
  cover_image_path: string | null;
  min_monthly_price: number | null;
  available_room_count: number;
  distance_km: number | null;
  created_at: string;
};

// ------------------------------------------------------------
// Supabase client contract — createClient<Database>() works as-is.
// Insert/Update are Partial<Row>: columns with defaults (id, created_at,
// updated_at, generated search_tsv) become optional, which matches PostgREST.
// ------------------------------------------------------------
// Rows/Args above are type aliases (not interfaces): supabase-js 2.120's
// GenericSchema check requires Record<string, unknown>, which plain
// interfaces fail (no implicit index signature) — collapsing to never.
// Relationships mirror the FKs in 20261204134928_init.sql (default
// Postgres names <table>_<column>_fkey); profiles.id -> auth.users is
// cross-schema and omitted, reports.target_id is polymorphic (no FK).
export type Relationship = {
  foreignKeyName: string;
  columns: string[];
  isOneToOne: boolean;
  referencedRelation: string;
  referencedColumns: string[];
};

export type TableDefinition<Row, Rels extends Relationship[] = []> = {
  Row: Row;
  Insert: Partial<Row>;
  Update: Partial<Row>;
  Relationships: Rels;
};

export type Database = {
  public: {
    Tables: {
      profiles: TableDefinition<Profile, []>;
      amenities: TableDefinition<Amenity, []>;
      properties: TableDefinition<
        Property,
        [
          {
            foreignKeyName: "properties_owner_id_fkey";
            columns: ["owner_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ]
      >;
      rooms: TableDefinition<
        Room,
        [
          {
            foreignKeyName: "rooms_property_id_fkey";
            columns: ["property_id"];
            isOneToOne: false;
            referencedRelation: "properties";
            referencedColumns: ["id"];
          },
        ]
      >;
      property_images: TableDefinition<
        PropertyImage,
        [
          {
            foreignKeyName: "property_images_property_id_fkey";
            columns: ["property_id"];
            isOneToOne: false;
            referencedRelation: "properties";
            referencedColumns: ["id"];
          },
        ]
      >;
      room_images: TableDefinition<
        RoomImage,
        [
          {
            foreignKeyName: "room_images_room_id_fkey";
            columns: ["room_id"];
            isOneToOne: false;
            referencedRelation: "rooms";
            referencedColumns: ["id"];
          },
        ]
      >;
      property_amenities: TableDefinition<
        PropertyAmenity,
        [
          {
            foreignKeyName: "property_amenities_property_id_fkey";
            columns: ["property_id"];
            isOneToOne: false;
            referencedRelation: "properties";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "property_amenities_amenity_id_fkey";
            columns: ["amenity_id"];
            isOneToOne: false;
            referencedRelation: "amenities";
            referencedColumns: ["id"];
          },
        ]
      >;
      room_amenities: TableDefinition<
        RoomAmenity,
        [
          {
            foreignKeyName: "room_amenities_room_id_fkey";
            columns: ["room_id"];
            isOneToOne: false;
            referencedRelation: "rooms";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "room_amenities_amenity_id_fkey";
            columns: ["amenity_id"];
            isOneToOne: false;
            referencedRelation: "amenities";
            referencedColumns: ["id"];
          },
        ]
      >;
      house_rules: TableDefinition<
        HouseRule,
        [
          {
            foreignKeyName: "house_rules_property_id_fkey";
            columns: ["property_id"];
            isOneToOne: false;
            referencedRelation: "properties";
            referencedColumns: ["id"];
          },
        ]
      >;
      favorites: TableDefinition<
        Favorite,
        [
          {
            foreignKeyName: "favorites_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "favorites_property_id_fkey";
            columns: ["property_id"];
            isOneToOne: false;
            referencedRelation: "properties";
            referencedColumns: ["id"];
          },
        ]
      >;
      viewing_requests: TableDefinition<
        ViewingRequest,
        [
          {
            foreignKeyName: "viewing_requests_tenant_id_fkey";
            columns: ["tenant_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "viewing_requests_property_id_fkey";
            columns: ["property_id"];
            isOneToOne: false;
            referencedRelation: "properties";
            referencedColumns: ["id"];
          },
        ]
      >;
      bookings: TableDefinition<
        Booking,
        [
          {
            foreignKeyName: "bookings_room_id_fkey";
            columns: ["room_id"];
            isOneToOne: false;
            referencedRelation: "rooms";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "bookings_tenant_id_fkey";
            columns: ["tenant_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ]
      >;
      payments: TableDefinition<
        Payment,
        [
          {
            foreignKeyName: "payments_booking_id_fkey";
            columns: ["booking_id"];
            isOneToOne: false;
            referencedRelation: "bookings";
            referencedColumns: ["id"];
          },
        ]
      >;
      reviews: TableDefinition<
        Review,
        [
          {
            foreignKeyName: "reviews_booking_id_fkey";
            columns: ["booking_id"];
            isOneToOne: true;
            referencedRelation: "bookings";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "reviews_reviewer_id_fkey";
            columns: ["reviewer_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "reviews_property_id_fkey";
            columns: ["property_id"];
            isOneToOne: false;
            referencedRelation: "properties";
            referencedColumns: ["id"];
          },
        ]
      >;
      conversations: TableDefinition<
        Conversation,
        [
          {
            foreignKeyName: "conversations_property_id_fkey";
            columns: ["property_id"];
            isOneToOne: false;
            referencedRelation: "properties";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "conversations_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ]
      >;
      conversation_participants: TableDefinition<
        ConversationParticipant,
        [
          {
            foreignKeyName: "conversation_participants_conversation_id_fkey";
            columns: ["conversation_id"];
            isOneToOne: false;
            referencedRelation: "conversations";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "conversation_participants_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ]
      >;
      messages: TableDefinition<
        Message,
        [
          {
            foreignKeyName: "messages_conversation_id_fkey";
            columns: ["conversation_id"];
            isOneToOne: false;
            referencedRelation: "conversations";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "messages_sender_id_fkey";
            columns: ["sender_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ]
      >;
      notifications: TableDefinition<
        Notification,
        [
          {
            foreignKeyName: "notifications_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ]
      >;
      reports: TableDefinition<
        Report,
        [
          {
            foreignKeyName: "reports_reporter_id_fkey";
            columns: ["reporter_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ]
      >;
      verification_documents: TableDefinition<
        VerificationDocument,
        [
          {
            foreignKeyName: "verification_documents_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "verification_documents_reviewed_by_fkey";
            columns: ["reviewed_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ]
      >;
    };
    Views: {
      property_cards: { Row: PropertyCard; Relationships: [] };
      public_profiles: { Row: PublicProfile; Relationships: [] };
    };
    Functions: {
      create_booking: { Args: CreateBookingArgs; Returns: Booking };
      set_booking_status: {
        Args: { p_booking_id: string; p_status: BookingStatus };
        Returns: Booking;
      };
      landlord_find_tenant: {
        Args: { p_email: string };
        Returns: { id: string; full_name: string; phone: string | null }[];
      };
      landlord_add_tenant: {
        Args: {
          p_room_id: string;
          p_tenant_id: string;
          p_move_in_date: string;
          p_duration_months?: number;
        };
        Returns: Booking;
      };
      search_properties: {
        Args: SearchPropertiesArgs;
        Returns: SearchPropertiesRow[];
      };
      is_admin: { Args: Record<string, never>; Returns: boolean };
      is_landlord: { Args: Record<string, never>; Returns: boolean };
      can_read_property: { Args: { p_property_id: string }; Returns: boolean };
      owns_property: { Args: { p_property_id: string }; Returns: boolean };
      can_read_room: { Args: { p_room_id: string }; Returns: boolean };
      owns_room: { Args: { p_room_id: string }; Returns: boolean };
      owns_booking: { Args: { p_booking_id: string }; Returns: boolean };
      is_conversation_member: {
        Args: { p_conversation_id: string };
        Returns: boolean;
      };
    };
    Enums: {
      user_role: UserRole;
      property_type: PropertyType;
      gender_policy: GenderPolicy;
      property_status: PropertyStatus;
      room_type: RoomType;
      room_status: RoomStatus;
      amenity_category: AmenityCategory;
      viewing_status: ViewingStatus;
      booking_status: BookingStatus;
      payment_type: PaymentType;
      payment_method: PaymentMethod;
      payment_status: PaymentStatus;
      review_target_type: ReviewTargetType;
      report_status: ReportStatus;
      verification_doc_type: VerificationDocType;
      verification_status: VerificationStatus;
      notification_type: NotificationType;
    };
    CompositeTypes: Record<string, never>;
  };
};
