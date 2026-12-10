# ERD — Citadel Boarding House Rentals (Supabase / PostgreSQL)

```mermaid
erDiagram
    auth_users ||--o| profiles : "id (FK, cascade)"

    profiles ||--o{ properties : "owner_id"
    profiles ||--o{ favorites : "user_id"
    profiles ||--o{ viewing_requests : "tenant_id"
    profiles ||--o{ bookings : "tenant_id"
    profiles ||--o{ reviews : "reviewer_id"
    profiles ||--o{ conversations : "created_by"
    profiles ||--o{ conversation_participants : "user_id"
    profiles ||--o{ messages : "sender_id"
    profiles ||--o{ notifications : "user_id"
    profiles ||--o{ reports : "reporter_id"
    profiles ||--o{ verification_documents : "user_id"
    profiles ||--o{ verification_documents : "reviewed_by (set null)"

    properties ||--o{ rooms : "property_id (cascade)"
    properties ||--o{ property_images : "property_id (cascade)"
    properties ||--o{ house_rules : "property_id (cascade)"
    properties ||--o{ property_amenities : "property_id (cascade)"
    properties ||--o{ favorites : "property_id (cascade)"
    properties ||--o{ viewing_requests : "property_id (cascade)"
    properties ||--o{ reviews : "property_id (cascade)"
    properties ||--o{ conversations : "property_id (set null)"

    amenities ||--o{ property_amenities : "amenity_id (cascade)"
    amenities ||--o{ room_amenities : "amenity_id (cascade)"

    rooms ||--o{ room_images : "room_id (cascade)"
    rooms ||--o{ room_amenities : "amenity_id join"
    rooms ||--o{ bookings : "room_id (restrict)"

    bookings ||--o{ payments : "booking_id (cascade)"
    bookings ||--|| reviews : "booking_id (unique, cascade)"

    conversations ||--o{ conversation_participants : "conversation_id (cascade)"
    conversations ||--o{ messages : "conversation_id (cascade)"

    profiles {
        uuid id PK "FK auth.users ON DELETE CASCADE"
        text full_name
        text avatar_url
        text phone
        text bio
        user_role role "tenant | landlord | admin"
        boolean is_verified
        timestamptz created_at
        timestamptz updated_at
    }

    properties {
        uuid id PK
        uuid owner_id FK "profiles, cascade"
        text title
        text description
        property_type property_type
        text address
        text barangay
        text city
        text province
        double lat
        double lng
        text nearby_landmarks
        gender_policy gender_policy
        time curfew_time
        property_status status
        boolean is_featured
        numeric rating_avg "0-5, maintained by trigger"
        int review_count "maintained by trigger"
        tsvector search_tsv "generated + GIN"
        timestamptz deleted_at
        timestamptz created_at
        timestamptz updated_at
    }

    rooms {
        uuid id PK
        uuid property_id FK
        text name
        room_type room_type
        int capacity ">= 1"
        int occupied_count "<= capacity, trigger-synced"
        numeric monthly_price "PHP, >= 0"
        numeric deposit_amount
        int advance_months
        numeric size_sqm
        text[] utilities_included
        date available_from
        room_status status "available | full | maintenance"
        timestamptz created_at
        timestamptz updated_at
    }

    amenities {
        uuid id PK
        text slug "unique"
        text name
        text icon
        amenity_category category
        int sort_order
    }

    property_images {
        uuid id PK
        uuid property_id FK
        text storage_path
        int sort_order
        boolean is_cover "partial unique per property"
    }

    room_images {
        uuid id PK
        uuid room_id FK
        text storage_path
        int sort_order
        boolean is_cover
    }

    property_amenities {
        uuid property_id PK,FK
        uuid amenity_id PK,FK
    }

    room_amenities {
        uuid room_id PK,FK
        uuid amenity_id PK,FK
    }

    house_rules {
        uuid id PK
        uuid property_id FK
        text rule_text
        int sort_order
    }

    favorites {
        uuid user_id PK,FK
        uuid property_id PK,FK
    }

    viewing_requests {
        uuid id PK
        uuid tenant_id FK
        uuid property_id FK
        timestamptz requested_datetime
        viewing_status status
        text note
    }

    bookings {
        uuid id PK
        uuid room_id FK "restrict: keeps history"
        uuid tenant_id FK "cascade"
        date move_in_date
        int duration_months
        numeric monthly_price_snapshot
        numeric deposit_snapshot
        booking_status status
        text note
        timestamptz decided_at
        timestamptz created_at
        timestamptz updated_at
    }

    payments {
        uuid id PK
        uuid booking_id FK "cascade"
        numeric amount
        payment_type type
        payment_method method
        payment_status status
        text reference_no
        text proof_path "storage: payment-proofs"
        date due_date
        timestamptz paid_at
    }

    reviews {
        uuid id PK
        uuid booking_id FK "unique"
        uuid reviewer_id FK
        uuid property_id FK
        int rating_overall "1-5"
        int rating_cleanliness "1-5"
        int rating_location "1-5"
        int rating_value "1-5"
        text comment
        text landlord_reply
    }

    conversations {
        uuid id PK
        uuid property_id FK "set null"
        uuid created_by FK
        timestamptz last_message_at
    }

    conversation_participants {
        uuid conversation_id PK,FK
        uuid user_id PK,FK
        timestamptz last_read_at
    }

    messages {
        uuid id PK
        uuid conversation_id FK
        uuid sender_id FK
        text body
        timestamptz read_at
    }

    notifications {
        uuid id PK
        uuid user_id FK
        notification_type type
        text title
        text body
        text link
        boolean is_read
    }

    reports {
        uuid id PK
        uuid reporter_id FK
        report_target_type target_type
        uuid target_id "polymorphic, no FK"
        text reason
        report_status status
    }

    verification_documents {
        uuid id PK
        uuid user_id FK
        verification_doc_type doc_type
        text storage_path "storage: verification-docs"
        verification_status status
        uuid reviewed_by FK "set null"
        text review_note
    }
```

## Notes

- **Soft delete** on `properties.deleted_at`; hard delete is admin-only and blocked by `bookings.room_id ON DELETE RESTRICT` so payment/review history cannot be wiped by deleting a room.
- **`create_booking()`** locks the room row (`FOR UPDATE`), counts `pending + approved + active` bookings against `capacity`, then inserts with price snapshots — atomic overbooking protection.
- **`sync_room_occupancy()`** (SECURITY DEFINER) keeps `rooms.occupied_count` = `approved + active` bookings and flips `status` between `available` / `full` while preserving `maintenance`.
- **`recalc_property_rating()`** keeps `properties.rating_avg` / `review_count` in sync on every review change; `enforce_review_allowed()` requires a `completed` booking by the booking's own tenant.
