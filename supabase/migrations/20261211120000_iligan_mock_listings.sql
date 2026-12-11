-- ============================================================
-- Move the seeded (mock) listings to Iligan City.
-- The original seed (20261204135438_seed.sql) was authored for
-- another city; databases already seeded from it still show
-- those old addresses. This update rewrites those 12 rows,
-- by their fixed seed ids, to their Iligan City equivalents
-- (same values now in the seed). Safe to run on a fresh
-- database too: it simply re-applies the same values.
-- ============================================================
set search_path = public, extensions;

update public.properties set
  title = 'Tibanga Transient House',
  description = 'A cozy 12-bed transient boarding house three blocks from the MSU-IIT gate. Ideal for students and young professionals. Rooms are cleaned twice a week and the common kitchen is open 24/7.',
  address = '12 Tomas L. Cabili Avenue', barangay = 'Tibanga',
  city = 'Iligan City', province = 'Lanao del Norte',
  lat = 8.2285, lng = 124.2452,
  nearby_landmarks = 'MSU-IIT Gate (800 m), Iligan Medical Center (1.2 km)'
where id = '10000000-0000-4000-8000-000000000001';

update public.properties set
  title = 'Palao Suites',
  description = 'Mid-rise apartment with elevator and generator backup. Walking distance to Palao Public Market and the restaurants along Roxas Avenue.',
  address = '45 Roxas Avenue', barangay = 'Palao',
  city = 'Iligan City', province = 'Lanao del Norte',
  lat = 8.2341, lng = 124.2567,
  nearby_landmarks = 'Palao Public Market (300 m), Gaisano Mall Iligan (1.5 km)'
where id = '10000000-0000-4000-8000-000000000002';

update public.properties set
  title = 'MSU-IIT Dormitory Annex',
  description = 'Student dormitory annex inside the MSU-IIT academic area. Quiet floors, study lounges, and a strict no-visitor policy on weekdays.',
  address = '3 Andres Bonifacio Avenue', barangay = 'Tibanga',
  city = 'Iligan City', province = 'Lanao del Norte',
  lat = 8.2298, lng = 124.2438,
  nearby_landmarks = 'MSU-IIT Main Gate (300 m), MSU-IIT Library (500 m)'
where id = '10000000-0000-4000-8000-000000000003';

update public.properties set
  title = 'Hinaplanon Bedspacer Haven',
  description = 'Budget bedspaces for MSU-IIT and Iligan City East students. Includes daily water and electricity, with a shared bunk area and two common CRs.',
  address = '88 Badelles Street', barangay = 'Hinaplanon',
  city = 'Iligan City', province = 'Lanao del Norte',
  lat = 8.2219, lng = 124.2388,
  nearby_landmarks = 'Hinaplanon Barangay Hall (700 m), Iligan City East Public Market (1 km)'
where id = '10000000-0000-4000-8000-000000000004';

update public.properties set
  title = 'Saray Studio Loft',
  description = 'Two newly renovated studio lofts with kitchenette and balcony, perfect for couples or solo renters who want privacy.',
  address = '21 National Highway', barangay = 'Saray',
  city = 'Iligan City', province = 'Lanao del Norte',
  lat = 8.2280, lng = 124.2280,
  nearby_landmarks = 'Saray Barangay Hall (400 m), MSU-IIT (2.1 km)'
where id = '10000000-0000-4000-8000-000000000005';

update public.properties set
  title = 'Tubod Family House',
  description = 'Whole-house rental near Tubod Public Market. Suitable for a small family or a group of boarders who want a home setup.',
  address = '7 Mabini Street', barangay = 'Tubod',
  city = 'Iligan City', province = 'Lanao del Norte',
  lat = 8.2080, lng = 124.2620,
  nearby_landmarks = 'Tubod Public Market (500 m), Buru-un City Hall Complex (2.3 km)'
where id = '10000000-0000-4000-8000-000000000006';

update public.properties set
  title = 'Kiwalan Women''s Boarding',
  description = 'Female-only boarding house with CCTV, lady guard on duty, and an 8 PM curfew. Walking distance to MSU-IIT.',
  address = '15 National Highway', barangay = 'Kiwalan',
  city = 'Iligan City', province = 'Lanao del Norte',
  lat = 8.2150, lng = 124.2500,
  nearby_landmarks = 'Kiwalan Barangay Hall (900 m), MSU-IIT (1.4 km)'
where id = '10000000-0000-4000-8000-000000000007';

update public.properties set
  title = 'Poblacion Shared Rooms',
  description = 'Affordable shared rooms and bedspaces for workers and students around Poblacion. Mess hall and laundry area on the ground floor.',
  address = '6 Aguinaldo Street', barangay = 'Poblacion',
  city = 'Iligan City', province = 'Lanao del Norte',
  lat = 8.2320, lng = 124.2590,
  nearby_landmarks = 'Iligan City Public Plaza (300 m), St. Michael''s Cathedral (600 m)'
where id = '10000000-0000-4000-8000-000000000008';

update public.properties set
  title = 'Poblacion Working Men''s Dorm',
  description = 'Male-only dorm steps from the Roxas Avenue jeepney routes. Commuter-friendly with a bike rack and guardhouse.',
  address = '99 Roxas Avenue', barangay = 'Poblacion',
  city = 'Iligan City', province = 'Lanao del Norte',
  lat = 8.2310, lng = 124.2580,
  nearby_landmarks = 'Gaisano Mall Iligan (400 m), Iligan City Public Plaza (350 m)'
where id = '10000000-0000-4000-8000-000000000009';

update public.properties set
  title = 'Maria Cristina Compact Studio',
  description = 'Compact studios near the Maria Cristina barangay center. Fully furnished with split-type aircon, induction cooker, and study desk.',
  address = '5 Maria Cristina Road', barangay = 'Maria Cristina',
  city = 'Iligan City', province = 'Lanao del Norte',
  lat = 8.2400, lng = 124.2750,
  nearby_landmarks = 'Maria Cristina Falls Viewpoint (1.2 km), MSU-IIT (3 km)'
where id = '10000000-0000-4000-8000-000000000010';

update public.properties set
  title = 'Suarez Boarding House',
  description = 'Newly built boarding house awaiting admin review. Two-minute walk to the National Highway crossing and jeepney route to Poblacion.',
  address = '32 National Highway', barangay = 'Suarez',
  city = 'Iligan City', province = 'Lanao del Norte',
  lat = 8.2350, lng = 124.2150,
  nearby_landmarks = 'Suarez Barangay Hall (300 m), jeepney route to Poblacion (1.1 km)'
where id = '10000000-0000-4000-8000-000000000011';

update public.properties set
  title = 'Bagong Silang Ancestral House',
  description = 'Restored ancestral house being prepared for listing. Spacious yard, wide frontage, and room for up to three groups of boarders.',
  address = '18 Sampaguita Street', barangay = 'Bagong Silang',
  city = 'Iligan City', province = 'Lanao del Norte',
  lat = 8.2480, lng = 124.2480,
  nearby_landmarks = 'Bagong Silang Barangay Hall (600 m)'
where id = '10000000-0000-4000-8000-000000000012';
