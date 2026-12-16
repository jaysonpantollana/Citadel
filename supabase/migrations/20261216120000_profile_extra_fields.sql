-- Profile extra fields: location, details, occupation, and tags edited on
-- the Profile page (Edit Profile modal + hero tag chips) previously lived
-- only in component state (src/pages/profile/useProfileData.ts) and were
-- lost on reload. Persist them on public.profiles, mirroring the state
-- fields 1:1:
--   location   text   <- profileLocation / tempLocation (free text, e.g.
--                        "Tibanga, Iligan City")
--   details    text   <- profileDetails / tempDetails. A single free-text
--                        detail line shown next to the role in the hero;
--                        the edit modal labels it "Gender" but mock data
--                        uses it for e.g. "BS Computer Science · Junior",
--                        so keep the generic name rather than implying an
--                        enum. There is no separate age or gender state on
--                        the profile page to columnize.
--   occupation text   <- profileOccupation / tempOccupation
--                        (student | professional | working-student, as
--                        offered by the edit-modal select; kept as plain
--                        text with no CHECK constraint, like the social
--                        columns, so legacy/blank values never break a save)
--   tags       text[] <- profileTags (string list rendered as chips)
-- Deliberately NOT columnized: isOnline / tempIsOnline — ephemeral
-- "currently active" presence UI state, not durable profile data.
-- Idempotent: safe to re-run. All columns nullable with no server
-- defaults, so existing rows and inserts that omit them are unaffected.

alter table public.profiles
  add column if not exists location   text,
  add column if not exists details    text,
  add column if not exists occupation text,
  add column if not exists tags       text[];
