-- ============================================================
-- Citadel — 20261204135438_seed.sql (formerly 0003_seed.sql)
-- Realistic seed for Iligan City, Lanao del Norte.
-- 1 admin, 5 landlords, 10 tenants, 12 properties, 30 rooms,
-- bookings / payments / reviews / viewings / favorites /
-- conversations / messages / notifications / reports / verifications.
-- All demo accounts share the password: Password123!
-- ============================================================
set search_path = public, extensions;

-- ------------------------------------------------------------
-- 1. AUTH USERS → profiles (handle_new_user trigger fires per row)
-- ------------------------------------------------------------
insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at
)
select
  '00000000-0000-0000-0000-000000000000',
  v.id::uuid,
  'authenticated',
  'authenticated',
  v.email,
  crypt('Password123!', gen_salt('bf')),
  now(),
  '{"provider":"email","providers":["email"]}'::jsonb,
  jsonb_build_object('full_name', v.full_name),
  now(),
  now()
from (values
  ('11111111-1111-4111-8111-000000000001','maria.santos@citadel.test','Maria Santos'),
  ('11111111-1111-4111-8111-000000000002','bernard.cruz@citadel.test','Bernard Cruz'),
  ('11111111-1111-4111-8111-000000000003','lorna.reyes@citadel.test','Lorna Reyes'),
  ('11111111-1111-4111-8111-000000000004','antonio.dela.pena@citadel.test','Antonio dela Pena'),
  ('11111111-1111-4111-8111-000000000005','rosario.lim@citadel.test','Rosario Lim'),
  ('22222222-2222-4222-8222-000000000001','juan.delacruz@citadel.test','Juan dela Cruz'),
  ('22222222-2222-4222-8222-000000000002','angela.tolentino@citadel.test','Angela Tolentino'),
  ('22222222-2222-4222-8222-000000000003','miguel.ramos@citadel.test','Miguel Ramos'),
  ('22222222-2222-4222-8222-000000000004','princess.garcia@citadel.test','Princess Garcia'),
  ('22222222-2222-4222-8222-000000000005','karl.mabini@citadel.test','Karl Mabini'),
  ('22222222-2222-4222-8222-000000000006','rika.flores@citadel.test','Rika Flores'),
  ('22222222-2222-4222-8222-000000000007','noel.bautista@citadel.test','Noel Bautista'),
  ('22222222-2222-4222-8222-000000000008','sheila.navarro@citadel.test','Sheila Navarro'),
  ('22222222-2222-4222-8222-000000000009','paolo.villanueva@citadel.test','Paolo Villanueva'),
  ('22222222-2222-4222-8222-000000000010','diana.rosales@citadel.test','Diana Rosales'),
  ('33333333-3333-4333-8333-000000000001','admin@citadel.test','Citadel Admin')
) as v(id, email, full_name);

insert into auth.identities (id, user_id, provider, provider_id, identity_data, last_sign_in_at, created_at, updated_at)
select
  gen_random_uuid(), u.id, 'email', u.id::text,
  jsonb_build_object('sub', u.id::text, 'email', u.email,
                     'full_name', u.raw_user_meta_data ->> 'full_name'),
  now(), now(), now()
from auth.users u
where u.email like '%@citadel.test';

-- ------------------------------------------------------------
-- 2. PROFILE DETAILS + ROLES
-- ------------------------------------------------------------
update public.profiles p
set full_name = v.full_name,
    phone = v.phone,
    bio = v.bio,
    role = v.role::public.user_role,
    is_verified = v.is_verified,
    avatar_url = 'avatars/' || p.id::text || '/avatar.webp'
from (values
  ('11111111-1111-4111-8111-000000000001','Maria Santos','0917 555 0121','Boarding house owner in Tibanga for 12 years.','landlord',true),
  ('11111111-1111-4111-8111-000000000002','Bernard Cruz','0918 555 0188','Runs mid-rise apartments around Palao and Poblacion.','landlord',true),
  ('11111111-1111-4111-8111-000000000003','Lorna Reyes','0919 555 0144','Former MSU-IIT dormitory manager, now leasing dorm beds.','landlord',true),
  ('11111111-1111-4111-8111-000000000004','Antonio dela Pena','0920 555 0109','Landlord near MSU-IIT and Poblacion.','landlord',true),
  ('11111111-1111-4111-8111-000000000005','Rosario Lim','0921 555 0177','Owns studio lofts and compact units in Poblacion.','landlord',false),
  ('22222222-2222-4222-8222-000000000001','Juan dela Cruz','0917 111 2233','Working professional looking for a quiet place in Iligan City.','tenant',true),
  ('22222222-2222-4222-8222-000000000002','Angela Tolentino','0917 111 2244','Nurse at an Iligan City hospital, night shift.','tenant',true),
  ('22222222-2222-4222-8222-000000000003','Miguel Ramos','0917 111 2255','Third year student, needs a spot near MSU-IIT.','tenant',true),
  ('22222222-2222-4222-8222-000000000004','Princess Garcia','0917 111 2266','Fresh graduate interning in Poblacion.','tenant',true),
  ('22222222-2222-4222-8222-000000000005','Karl Mabini','0917 111 2277','Call center agent, looking for a private room.','tenant',false),
  ('22222222-2222-4222-8222-000000000006','Rika Flores','0917 111 2288','Transferee from Cebu, first time boarding in Iligan City.','tenant',true),
  ('22222222-2222-4222-8222-000000000007','Noel Bautista','0917 111 2299','Engineer working along Roxas Avenue.','tenant',true),
  ('22222222-2222-4222-8222-000000000008','Sheila Navarro','0917 111 2300','Teacher looking for a female-only boarding house.','tenant',true),
  ('22222222-2222-4222-8222-000000000009','Paolo Villanueva','0917 111 2311','Freelance designer, prefers a studio.','tenant',false),
  ('22222222-2222-4222-8222-000000000010','Diana Rosales','0917 111 2321','Med student renting near Palao.','tenant',true),
  ('33333333-3333-4333-8333-000000000001','Citadel Admin','0999 000 0000','Platform moderation team.','admin',true)
) as v(id, full_name, phone, bio, role, is_verified)
where p.id = v.id::uuid;

-- ------------------------------------------------------------
-- 3. AMENITY CATALOG
-- ------------------------------------------------------------
insert into public.amenities (slug, name, icon, category, sort_order) values
  ('wifi',          'Free Wi-Fi',           'wifi',           'connectivity', 1),
  ('aircon',        'Air Conditioning',     'snowflake',      'comfort',      2),
  ('cr',            'Private CR',           'shower',         'bathroom',     3),
  ('shared-cr',     'Shared CR',            'bath',           'bathroom',     4),
  ('kitchen',       'Kitchen Access',       'cooking-pot',    'kitchen',      5),
  ('laundry',       'Laundry Area',         'washing-machine','laundry',      6),
  ('parking',       'Parking Space',        'car',            'parking',      7),
  ('cctv',          'CCTV Surveillance',    'cctv',           'security',     8),
  ('security-guard','24/7 Security Guard',  'shield',         'security',     9),
  ('water',         '24/7 Water Supply',   'droplet',        'comfort',     10),
  ('electricity',   'Electricity Included', 'zap',            'comfort',     11),
  ('fan',           'Electric Fan',         'fan',            'comfort',     12),
  ('study-desk',    'Study Desk',           'lamp',           'other',       13),
  ('water-heater',  'Water Heater',         'flame',          'bathroom',    14);

-- ------------------------------------------------------------
-- 4. PROPERTIES
-- ------------------------------------------------------------
insert into public.properties (
  id, owner_id, title, description, property_type, address, barangay, city, province,
  lat, lng, nearby_landmarks, gender_policy, curfew_time, status, is_featured
) values
('10000000-0000-4000-8000-000000000001','11111111-1111-4111-8111-000000000001',
 'Tibanga Transient House',
 'A cozy 12-bed transient boarding house three blocks from the MSU-IIT gate. Ideal for students and young professionals. Rooms are cleaned twice a week and the common kitchen is open 24/7.',
 'boarding_house','12 Tomas L. Cabili Avenue','Tibanga','Iligan City','Lanao del Norte',
 8.2285,124.2452,'MSU-IIT Gate (800 m), Iligan Medical Center (1.2 km)','any','22:00','published',true),
('10000000-0000-4000-8000-000000000002','11111111-1111-4111-8111-000000000002',
 'Palao Suites',
 'Mid-rise apartment with elevator and generator backup. Walking distance to Palao Public Market and the restaurants along Roxas Avenue.',
 'apartment','45 Roxas Avenue','Palao','Iligan City','Lanao del Norte',
 8.2341,124.2567,'Palao Public Market (300 m), Gaisano Mall Iligan (1.5 km)','any',null,'published',true),
('10000000-0000-4000-8000-000000000003','11111111-1111-4111-8111-000000000003',
 'MSU-IIT Dormitory Annex',
 'Student dormitory annex inside the MSU-IIT academic area. Quiet floors, study lounges, and a strict no-visitor policy on weekdays.',
 'dormitory','3 Andres Bonifacio Avenue','Tibanga','Iligan City','Lanao del Norte',
 8.2298,124.2438,'MSU-IIT Main Gate (300 m), MSU-IIT Library (500 m)','any','23:00','published',true),
('10000000-0000-4000-8000-000000000004','11111111-1111-4111-8111-000000000004',
 'Hinaplanon Bedspacer Haven',
 'Budget bedspaces for MSU-IIT and Iligan City East students. Includes daily water and electricity, with a shared bunk area and two common CRs.',
 'boarding_house','88 Badelles Street','Hinaplanon','Iligan City','Lanao del Norte',
 8.2219,124.2388,'Hinaplanon Barangay Hall (700 m), Iligan City East Public Market (1 km)','any','21:00','published',false),
('10000000-0000-4000-8000-000000000005','11111111-1111-4111-8111-000000000005',
 'Saray Studio Loft',
 'Two newly renovated studio lofts with kitchenette and balcony, perfect for couples or solo renters who want privacy.',
 'studio','21 National Highway','Saray','Iligan City','Lanao del Norte',
 8.2280,124.2280,'Saray Barangay Hall (400 m), MSU-IIT (2.1 km)','any',null,'published',false),
('10000000-0000-4000-8000-000000000006','11111111-1111-4111-8111-000000000001',
 'Tubod Family House',
 'Whole-house rental near Tubod Public Market. Suitable for a small family or a group of boarders who want a home setup.',
 'house','7 Mabini Street','Tubod','Iligan City','Lanao del Norte',
 8.2080,124.2620,'Tubod Public Market (500 m), Buru-un City Hall Complex (2.3 km)','any',null,'published',false),
('10000000-0000-4000-8000-000000000007','11111111-1111-4111-8111-000000000002',
 'Kiwalan Women''s Boarding',
 'Female-only boarding house with CCTV, lady guard on duty, and an 8 PM curfew. Walking distance to MSU-IIT.',
 'boarding_house','15 National Highway','Kiwalan','Iligan City','Lanao del Norte',
 8.2150,124.2500,'Kiwalan Barangay Hall (900 m), MSU-IIT (1.4 km)','female_only','20:00','published',false),
('10000000-0000-4000-8000-000000000008','11111111-1111-4111-8111-000000000003',
 'Poblacion Shared Rooms',
 'Affordable shared rooms and bedspaces for workers and students around Poblacion. Mess hall and laundry area on the ground floor.',
 'boarding_house','6 Aguinaldo Street','Poblacion','Iligan City','Lanao del Norte',
 8.2320,124.2590,'Iligan City Public Plaza (300 m), St. Michael''s Cathedral (600 m)','any','22:00','published',false),
('10000000-0000-4000-8000-000000000009','11111111-1111-4111-8111-000000000004',
 'Poblacion Working Men''s Dorm',
 'Male-only dorm steps from the Roxas Avenue jeepney routes. Commuter-friendly with a bike rack and guardhouse.',
 'dormitory','99 Roxas Avenue','Poblacion','Iligan City','Lanao del Norte',
 8.2310,124.2580,'Gaisano Mall Iligan (400 m), Iligan City Public Plaza (350 m)','male_only','23:00','published',true),
('10000000-0000-4000-8000-000000000010','11111111-1111-4111-8111-000000000005',
 'Maria Cristina Compact Studio',
 'Compact studios near the Maria Cristina barangay center. Fully furnished with split-type aircon, induction cooker, and study desk.',
 'studio','5 Maria Cristina Road','Maria Cristina','Iligan City','Lanao del Norte',
 8.2400,124.2750,'Maria Cristina Falls Viewpoint (1.2 km), MSU-IIT (3 km)','any',null,'published',false),
('10000000-0000-4000-8000-000000000011','11111111-1111-4111-8111-000000000002',
 'Suarez Boarding House',
 'Newly built boarding house awaiting admin review. Two-minute walk to the National Highway crossing and jeepney route to Poblacion.',
 'boarding_house','32 National Highway','Suarez','Iligan City','Lanao del Norte',
 8.2350,124.2150,'Suarez Barangay Hall (300 m), jeepney route to Poblacion (1.1 km)','any','22:00','pending_review',false),
('10000000-0000-4000-8000-000000000012','11111111-1111-4111-8111-000000000001',
 'Bagong Silang Ancestral House',
 'Restored ancestral house being prepared for listing. Spacious yard, wide frontage, and room for up to three groups of boarders.',
 'house','18 Sampaguita Street','Bagong Silang','Iligan City','Lanao del Norte',
 8.2480,124.2480,'Bagong Silang Barangay Hall (600 m)','any',null,'draft',false);

-- ------------------------------------------------------------
-- 5. ROOMS (30)
-- ------------------------------------------------------------
insert into public.rooms (
  id, property_id, name, room_type, capacity, monthly_price, deposit_amount,
  advance_months, size_sqm, utilities_included, available_from, status
) values
('20000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000001','Bed Space A','bedspace',4,3500,3500,1,4.5,array['water','electricity'],'2026-01-05','available'),
('20000000-0000-4000-8000-000000000002','10000000-0000-4000-8000-000000000001','Bed Space B','bedspace',4,3500,3500,1,4.5,array['water','electricity'],'2026-01-05','available'),
('20000000-0000-4000-8000-000000000003','10000000-0000-4000-8000-000000000001','Private Room 1','private',2,9500,9500,1,14,array['water','electricity','wifi'],'2026-01-05','available'),
('20000000-0000-4000-8000-000000000004','10000000-0000-4000-8000-000000000002','Private Room 201','private',2,12000,12000,1,18,array['water','electricity','wifi','aircon'],'2025-12-15','available'),
('20000000-0000-4000-8000-000000000005','10000000-0000-4000-8000-000000000002','Private Room 202','private',2,12500,12500,1,18,array['water','electricity','wifi','aircon'],'2025-12-15','available'),
('20000000-0000-4000-8000-000000000006','10000000-0000-4000-8000-000000000002','Shared Room 2A','shared',3,6500,6500,1,20,array['water','electricity','wifi'],'2025-12-15','available'),
('20000000-0000-4000-8000-000000000007','10000000-0000-4000-8000-000000000003','Dorm Bed 01','bedspace',6,4200,4200,1,3.5,array['water','electricity','wifi'],'2026-01-10','available'),
('20000000-0000-4000-8000-000000000008','10000000-0000-4000-8000-000000000003','Dorm Bed 02','bedspace',6,4200,4200,1,3.5,array['water','electricity','wifi'],'2026-01-10','available'),
('20000000-0000-4000-8000-000000000009','10000000-0000-4000-8000-000000000003','Shared Room C','shared',3,7000,7000,1,22,array['water','electricity','wifi'],'2026-02-01','maintenance'),
('20000000-0000-4000-8000-000000000010','10000000-0000-4000-8000-000000000004','Bedspace 1','bedspace',4,3000,3000,1,4,array['water','electricity'],'2025-12-01','available'),
('20000000-0000-4000-8000-000000000011','10000000-0000-4000-8000-000000000004','Bedspace 2','bedspace',4,3000,3000,1,4,array['water','electricity'],'2025-12-01','available'),
('20000000-0000-4000-8000-000000000012','10000000-0000-4000-8000-000000000004','Private Room A','private',1,8500,8500,1,13,array['water','electricity','wifi','aircon'],'2025-11-01','available'),
('20000000-0000-4000-8000-000000000013','10000000-0000-4000-8000-000000000005','Studio Loft A','studio',2,18000,18000,2,26,array['water','electricity','wifi','aircon'],'2026-01-01','available'),
('20000000-0000-4000-8000-000000000014','10000000-0000-4000-8000-000000000005','Studio Loft B','studio',1,16500,16500,1,22,array['water','electricity','wifi','aircon'],'2026-01-01','available'),
('20000000-0000-4000-8000-000000000015','10000000-0000-4000-8000-000000000006','Master Bedroom','private',1,11000,11000,1,16,array['water','electricity','wifi','aircon'],'2025-12-01','available'),
('20000000-0000-4000-8000-000000000016','10000000-0000-4000-8000-000000000006','Family Room','shared',3,7500,7500,1,24,array['water','electricity'],'2025-12-01','available'),
('20000000-0000-4000-8000-000000000017','10000000-0000-4000-8000-000000000007','Bedspace 1','bedspace',4,3800,3800,1,4,array['water','electricity','fan'],'2026-01-05','available'),
('20000000-0000-4000-8000-000000000018','10000000-0000-4000-8000-000000000007','Bedspace 2','bedspace',4,3800,3800,1,4,array['water','electricity','fan'],'2026-01-05','available'),
('20000000-0000-4000-8000-000000000019','10000000-0000-4000-8000-000000000007','Private Room 3','private',2,10000,10000,1,15,array['water','electricity','wifi','aircon'],'2026-01-05','available'),
('20000000-0000-4000-8000-000000000020','10000000-0000-4000-8000-000000000008','Shared Room A','shared',4,5500,5500,1,18,array['water','electricity','wifi'],'2026-01-15','available'),
('20000000-0000-4000-8000-000000000021','10000000-0000-4000-8000-000000000008','Shared Room B','shared',4,5500,5500,1,18,array['water','electricity','wifi'],'2026-01-15','available'),
('20000000-0000-4000-8000-000000000022','10000000-0000-4000-8000-000000000008','Bedspace 3','bedspace',6,2800,2800,1,3.5,array['water','electricity'],'2026-01-01','available'),
('20000000-0000-4000-8000-000000000023','10000000-0000-4000-8000-000000000009','Dorm Bed 1','bedspace',6,4000,4000,1,4,array['water','electricity','wifi'],'2026-01-01','available'),
('20000000-0000-4000-8000-000000000024','10000000-0000-4000-8000-000000000009','Dorm Bed 2','bedspace',6,4000,4000,1,4,array['water','electricity','wifi'],'2026-01-01','available'),
('20000000-0000-4000-8000-000000000025','10000000-0000-4000-8000-000000000009','Private Room M1','private',2,9800,9800,1,15,array['water','electricity','wifi','aircon'],'2025-12-20','available'),
('20000000-0000-4000-8000-000000000026','10000000-0000-4000-8000-000000000010','Studio Unit 1','studio',1,15000,15000,1,20,array['water','electricity','wifi','aircon'],'2026-01-01','available'),
('20000000-0000-4000-8000-000000000027','10000000-0000-4000-8000-000000000010','Studio Unit 2','studio',2,17000,17000,1,24,array['water','electricity','wifi','aircon'],'2026-01-01','available'),
('20000000-0000-4000-8000-000000000028','10000000-0000-4000-8000-000000000010','Shared Room D','shared',2,6800,6800,1,16,array['water','electricity','wifi'],'2026-01-01','available'),
('20000000-0000-4000-8000-000000000029','10000000-0000-4000-8000-000000000011','Private Room','private',2,8000,8000,1,12,array['water','electricity'],'2026-02-01','available'),
('20000000-0000-4000-8000-000000000030','10000000-0000-4000-8000-000000000012','Family Room','shared',3,6000,6000,1,25,array['water','electricity'],'2026-03-01','available');

-- ------------------------------------------------------------
-- 6. IMAGES (paths follow the storage bucket conventions)
-- ------------------------------------------------------------
insert into public.property_images (property_id, storage_path, sort_order, is_cover)
select p.id, p.id::text || '/' || f.file, f.sort_order, f.is_cover
from public.properties p
cross join (values
  ('cover-1.webp', 0, true),
  ('gallery-1.webp', 1, false),
  ('gallery-2.webp', 2, false)
) as f(file, sort_order, is_cover);

insert into public.room_images (room_id, storage_path, sort_order, is_cover)
select r.id,
       r.property_id::text || '/rooms/' || r.id::text || '-1.webp',
       0,
       true
from public.rooms r;

-- ------------------------------------------------------------
-- 7. AMENITIES PER PROPERTY / ROOM
-- ------------------------------------------------------------
with src(property_id, amenity_slugs) as (
  values
  ('10000000-0000-4000-8000-000000000001', array['wifi','water','electricity','kitchen','laundry','cctv']),
  ('10000000-0000-4000-8000-000000000002', array['wifi','aircon','water','electricity','laundry','parking','cctv','security-guard']),
  ('10000000-0000-4000-8000-000000000003', array['wifi','water','electricity','study-desk','laundry','security-guard']),
  ('10000000-0000-4000-8000-000000000004', array['wifi','water','electricity','kitchen','shared-cr']),
  ('10000000-0000-4000-8000-000000000005', array['wifi','aircon','water','electricity','kitchen','parking']),
  ('10000000-0000-4000-8000-000000000006', array['wifi','aircon','water','electricity','kitchen','laundry','parking']),
  ('10000000-0000-4000-8000-000000000007', array['wifi','water','electricity','cctv','security-guard','laundry']),
  ('10000000-0000-4000-8000-000000000008', array['water','electricity','kitchen','laundry']),
  ('10000000-0000-4000-8000-000000000009', array['wifi','water','electricity','parking','cctv','security-guard']),
  ('10000000-0000-4000-8000-000000000010', array['wifi','aircon','water','electricity','kitchen','study-desk']),
  ('10000000-0000-4000-8000-000000000011', array['wifi','water','electricity','shared-cr']),
  ('10000000-0000-4000-8000-000000000012', array['water','electricity','kitchen','parking'])
)
insert into public.property_amenities (property_id, amenity_id)
select s.property_id::uuid, a.id
from src s
join public.amenities a on a.slug = any (s.amenity_slugs);

insert into public.room_amenities (room_id, amenity_id)
select r.id, a.id
from public.rooms r
join public.amenities a
  on a.slug = any (
    case
      when r.room_type in ('private','studio')
        then array['wifi','aircon','water-heater','study-desk']
      else array['wifi','fan','shared-cr']
    end
  );

-- ------------------------------------------------------------
-- 8. HOUSE RULES
-- ------------------------------------------------------------
insert into public.house_rules (property_id, rule_text, sort_order)
select p.id, r.rule_text, r.sort_order
from (values
  ('10000000-0000-4000-8000-000000000001','No smoking inside the premises. Use the designated area at the back.',0),
  ('10000000-0000-4000-8000-000000000001','Visitors are allowed until 9 PM only; register at the guard desk.',1),
  ('10000000-0000-4000-8000-000000000001','Quiet hours from 10 PM to 6 AM.',2),
  ('10000000-0000-4000-8000-000000000002','Monthly dues are due on the 5th of each month.',0),
  ('10000000-0000-4000-8000-000000000002','Pets are not allowed in the building.',1),
  ('10000000-0000-4000-8000-000000000003','No visitors on dormitory floors during exam week.',0),
  ('10000000-0000-4000-8000-000000000003','Keep the common study lounge clean and free of personal belongings after use.',1),
  ('10000000-0000-4000-8000-000000000004','Beds must be tidy during inspection every Saturday.',0),
  ('10000000-0000-4000-8000-000000000004','Cooking is limited to the shared kitchen; no hot plates in bed areas.',1),
  ('10000000-0000-4000-8000-000000000005','Unit keys are non-transferable; replacement fee applies.',0),
  ('10000000-0000-4000-8000-000000000006','Family members must be registered with management.',0),
  ('10000000-0000-4000-8000-000000000007','Curfew for all residents is 8 PM; late entry requires prior notice.',0),
  ('10000000-0000-4000-8000-000000000007','Male visitors are not allowed inside the premises.',1),
  ('10000000-0000-4000-8000-000000000009','Bicycle racks are for residents only; helmets must be stored inside the room.',0),
  ('10000000-0000-4000-8000-000000000010','Do not leave dishes in the sink overnight.',0)
) as r(property_id, rule_text, sort_order)
join public.properties p on p.id = r.property_id::uuid;

-- ------------------------------------------------------------
-- 9. FAVORITES
-- ------------------------------------------------------------
insert into public.favorites (user_id, property_id) values
  ('22222222-2222-4222-8222-000000000001','10000000-0000-4000-8000-000000000001'),
  ('22222222-2222-4222-8222-000000000001','10000000-0000-4000-8000-000000000002'),
  ('22222222-2222-4222-8222-000000000002','10000000-0000-4000-8000-000000000007'),
  ('22222222-2222-4222-8222-000000000003','10000000-0000-4000-8000-000000000003'),
  ('22222222-2222-4222-8222-000000000004','10000000-0000-4000-8000-000000000009'),
  ('22222222-2222-4222-8222-000000000005','10000000-0000-4000-8000-000000000004'),
  ('22222222-2222-4222-8222-000000000006','10000000-0000-4000-8000-000000000003'),
  ('22222222-2222-4222-8222-000000000008','10000000-0000-4000-8000-000000000007'),
  ('22222222-2222-4222-8222-000000000010','10000000-0000-4000-8000-000000000010'),
  ('22222222-2222-4222-8222-000000000009','10000000-0000-4000-8000-000000000005');

-- ------------------------------------------------------------
-- 10. VIEWING REQUESTS
-- ------------------------------------------------------------
insert into public.viewing_requests (id, tenant_id, property_id, requested_datetime, status, note) values
  ('50000000-0000-4000-8000-000000000001','22222222-2222-4222-8222-000000000001','10000000-0000-4000-8000-000000000001','2025-12-06 14:00:00+08','approved','Weekend viewing after work'),
  ('50000000-0000-4000-8000-000000000002','22222222-2222-4222-8222-000000000002','10000000-0000-4000-8000-000000000007','2025-12-07 10:00:00+08','pending','Interested in the private room'),
  ('50000000-0000-4000-8000-000000000003','22222222-2222-4222-8222-000000000003','10000000-0000-4000-8000-000000000003','2025-12-05 09:00:00+08','completed','Tour of the dorm annex'),
  ('50000000-0000-4000-8000-000000000004','22222222-2222-4222-8222-000000000005','10000000-0000-4000-8000-000000000004','2025-12-08 16:00:00+08','pending','Asked if the room fits a single bed frame plus desk'),
  ('50000000-0000-4000-8000-000000000005','22222222-2222-4222-8222-000000000010','10000000-0000-4000-8000-000000000010','2025-12-09 11:00:00+08','approved','Studio near Maria Cristina');

-- ------------------------------------------------------------
-- 11. BOOKINGS
-- ------------------------------------------------------------
insert into public.bookings (
  id, room_id, tenant_id, move_in_date, duration_months,
  monthly_price_snapshot, deposit_snapshot, status, note, decided_at
) values
  -- active stay (tenant 1, Tibanga bedspace)
  ('60000000-0000-4000-8000-000000000001','20000000-0000-4000-8000-000000000001','22222222-2222-4222-8222-000000000001','2025-10-01',6,3500,3500,'active','Company transfer to Iligan City', '2025-09-25 10:00:00+08'),
  -- completed stay (tenant 3, MSU-IIT dorm bed) → will be reviewed
  ('60000000-0000-4000-8000-000000000002','20000000-0000-4000-8000-000000000007','22222222-2222-4222-8222-000000000003','2025-04-01',6,4200,4200,'completed','', '2025-03-26 09:00:00+08'),
  -- completed stay (tenant 8, Kiwalan bedspace)
  ('60000000-0000-4000-8000-000000000003','20000000-0000-4000-8000-000000000017','22222222-2222-4222-8222-000000000008','2025-05-15',4,3800,3800,'completed','', '2025-05-10 13:00:00+08'),
  -- approved upcoming (tenant 2, San Antonio private)
  ('60000000-0000-4000-8000-000000000004','20000000-0000-4000-8000-000000000004','22222222-2222-4222-8222-000000000002','2025-12-15',6,12000,12000,'approved','Night shift nurse, needs quiet room', '2025-11-28 15:30:00+08'),
  -- pending request (tenant 4, Poblacion dorm)
  ('60000000-0000-4000-8000-000000000005','20000000-0000-4000-8000-000000000023','22222222-2222-4222-8222-000000000004','2026-01-01',3,4000,4000,'pending','Start of internship', null),
  -- pending request (tenant 7, Poblacion shared)
  ('60000000-0000-4000-8000-000000000006','20000000-0000-4000-8000-000000000020','22222222-2222-4222-8222-000000000007','2026-01-15',6,5500,5500,'pending','Along Roxas Avenue work site', null),
  -- rejected (tenant 5, Hinaplanon private)
  ('60000000-0000-4000-8000-000000000007','20000000-0000-4000-8000-000000000012','22222222-2222-4222-8222-000000000005','2025-12-01',3,8500,8500,'rejected','Room already reserved by an incoming tenant', '2025-11-20 08:45:00+08'),
  -- cancelled by tenant (tenant 6, Maria Cristina studio)
  ('60000000-0000-4000-8000-000000000008','20000000-0000-4000-8000-000000000014','22222222-2222-4222-8222-000000000006','2025-12-01',12,16500,16500,'cancelled','Plans changed, staying in Cebu', '2025-11-22 17:00:00+08'),
  -- active stay (tenant 10, Saray studio loft)
  ('60000000-0000-4000-8000-000000000009','20000000-0000-4000-8000-000000000013','22222222-2222-4222-8222-000000000010','2025-09-01',12,18000,18000,'active','Medical studies near MSU-IIT', '2025-08-24 11:00:00+08'),
  -- completed stay (tenant 9, Maria Cristina compact shared)
  ('60000000-0000-4000-8000-000000000010','20000000-0000-4000-8000-000000000028','22222222-2222-4222-8222-000000000009','2025-03-01',5,6800,6800,'completed','', '2025-02-25 10:30:00+08'),
  -- active (tenant 2 second bed? no — tenant 5, Tibanga Bed Space B)
  ('60000000-0000-4000-8000-000000000011','20000000-0000-4000-8000-000000000002','22222222-2222-4222-8222-000000000005','2025-08-01',6,3500,3500,'active','Call center night shift', '2025-07-26 19:00:00+08');

-- ------------------------------------------------------------
-- 12. PAYMENTS
-- ------------------------------------------------------------
insert into public.payments (
  id, booking_id, amount, type, method, status, reference_no, proof_path, due_date, paid_at
) values
  -- booking 1 (active): deposit + advance already settled
  ('70000000-0000-4000-8000-000000000001','60000000-0000-4000-8000-000000000001',3500,'deposit','gcash','paid','GCASH-20250928-113344','60000000-0000-4000-8000-000000000001/deposit-proof.png','2025-09-30','2025-09-28 09:15:00+08'),
  ('70000000-0000-4000-8000-000000000002','60000000-0000-4000-8000-000000000001',7000,'advance','gcash','paid','GCASH-20250928-113401','60000000-0000-4000-8000-000000000001/advance-proof.png','2025-09-30','2025-09-28 09:17:00+08'),
  ('70000000-0000-4000-8000-000000000003','60000000-0000-4000-8000-000000000001',3500,'monthly_rent','cash','paid',null,null,'2025-12-05','2025-12-02 08:00:00+08'),
  -- booking 2 (completed): fully paid, proof present
  ('70000000-0000-4000-8000-000000000004','60000000-0000-4000-8000-000000000002',4200,'deposit','gcash','paid','GCASH-20250328-090012','60000000-0000-4000-8000-000000000002/deposit-proof.png','2025-03-31','2025-03-28 14:40:00+08'),
  ('70000000-0000-4000-8000-000000000005','60000000-0000-4000-8000-000000000002',8400,'advance','maya','paid','MAYA-20250328-55201','60000000-0000-4000-8000-000000000002/advance-proof.png','2025-03-31','2025-03-28 14:45:00+08'),
  -- booking 3 (completed)
  ('70000000-0000-4000-8000-000000000006','60000000-0000-4000-8000-000000000003',3800,'deposit','gcash','paid','GCASH-20250512-771120','60000000-0000-4000-8000-000000000003/deposit-proof.png','2025-05-14','2025-05-12 10:05:00+08'),
  ('70000000-0000-4000-8000-000000000007','60000000-0000-4000-8000-000000000003',3800,'refund','gcash','refunded','GCASH-20250916-331199',null,'2025-09-16','2025-09-16 16:20:00+08'),
  -- booking 4 (approved): deposit paid, first rent due on move-in
  ('70000000-0000-4000-8000-000000000008','60000000-0000-4000-8000-000000000004',12000,'deposit','gcash','paid','GCASH-20251129-400871','60000000-0000-4000-8000-000000000004/deposit-proof.png','2025-12-05','2025-11-29 18:02:00+08'),
  ('70000000-0000-4000-8000-000000000009','60000000-0000-4000-8000-000000000004',12000,'monthly_rent','gcash','pending',null,null,'2025-12-15',null),
  -- booking 5 (pending): awaiting approval before billing
  ('70000000-0000-4000-8000-000000000010','60000000-0000-4000-8000-000000000005',4000,'deposit','gcash','pending',null,null,'2025-12-28',null),
  -- booking 9 (active): current month rent pending
  ('70000000-0000-4000-8000-000000000011','60000000-0000-4000-8000-000000000009',18000,'monthly_rent','bank_transfer','pending',null,null,'2025-12-05',null),
  -- booking 11 (active): failed attempt then re-booked below
  ('70000000-0000-4000-8000-000000000012','60000000-0000-4000-8000-000000000011',3500,'monthly_rent','gcash','failed','GCASH-20251130-000912',null,'2025-12-05',null),
  ('70000000-0000-4000-8000-000000000013','60000000-0000-4000-8000-000000000011',3500,'monthly_rent','gcash','paid','GCASH-20251201-664210','60000000-0000-4000-8000-000000000011/nov-rent-proof.png','2025-12-05','2025-12-01 07:44:00+08');

-- ------------------------------------------------------------
-- 13. REVIEWS (only completed bookings — guard_review enforces it)
-- ------------------------------------------------------------
insert into public.reviews (
  id, booking_id, reviewer_id, property_id,
  rating_overall, rating_cleanliness, rating_location, rating_value,
  comment, landlord_reply, created_at
) values
  ('80000000-0000-4000-8000-000000000001','60000000-0000-4000-8000-000000000002','22222222-2222-4222-8222-000000000003','10000000-0000-4000-8000-000000000003',
   5,5,5,4,'Clean floors, strong Wi-Fi, and the study lounge saved me during finals week. The 11 PM curfew is strictly enforced, which I actually appreciated.',
   'Thank you Miguel! You are welcome back any time.', '2025-09-20 10:15:00+08'),
  ('80000000-0000-4000-8000-000000000002','60000000-0000-4000-8000-000000000003','22222222-2222-4222-8222-000000000008','10000000-0000-4000-8000-000000000007',
   4,4,5,4,'Very safe for women, the lady guard remembers everyone. Water pressure drops in the morning though.',
   'Thanks Sheila! We are upgrading the pressure tank this month.', '2025-09-18 19:40:00+08'),
  ('80000000-0000-4000-8000-000000000003','60000000-0000-4000-8000-000000000010','22222222-2222-4222-8222-000000000009','10000000-0000-4000-8000-000000000010',
   4,4,5,5,'Best value around Palao. Walking distance to every food spot, and the landlord responds fast on Viber.',
   null, '2025-08-05 12:00:00+08');

-- ------------------------------------------------------------
-- 14. CONVERSATIONS + PARTICIPANTS + MESSAGES
-- ------------------------------------------------------------
insert into public.conversations (id, property_id, created_by, last_message_at) values
  ('90000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000001','22222222-2222-4222-8222-000000000001','2025-12-01 08:30:00+08'),
  ('90000000-0000-4000-8000-000000000002','10000000-0000-4000-8000-000000000007','22222222-2222-4222-8222-000000000002','2025-11-30 21:10:00+08'),
  ('90000000-0000-4000-8000-000000000003','10000000-0000-4000-8000-000000000003','22222222-2222-4222-8222-000000000003','2025-11-15 14:05:00+08'),
  ('90000000-0000-4000-8000-000000000004',null,'22222222-2222-4222-8222-000000000004','2025-12-02 10:22:00+08');

insert into public.conversation_participants (conversation_id, user_id, last_read_at) values
  ('90000000-0000-4000-8000-000000000001','22222222-2222-4222-8222-000000000001','2025-12-01 08:30:00+08'),
  ('90000000-0000-4000-8000-000000000001','11111111-1111-4111-8111-000000000001',null),
  ('90000000-0000-4000-8000-000000000002','22222222-2222-4222-8222-000000000002',null),
  ('90000000-0000-4000-8000-000000000002','11111111-1111-4111-8111-000000000002','2025-11-30 21:10:00+08'),
  ('90000000-0000-4000-8000-000000000003','22222222-2222-4222-8222-000000000003','2025-11-15 14:05:00+08'),
  ('90000000-0000-4000-8000-000000000003','11111111-1111-4111-8111-000000000003',null),
  ('90000000-0000-4000-8000-000000000004','22222222-2222-4222-8222-000000000004',null),
  ('90000000-0000-4000-8000-000000000004','33333333-3333-4333-8333-000000000001','2025-12-02 10:22:00+08');

insert into public.messages (conversation_id, sender_id, body, read_at, created_at) values
  ('90000000-0000-4000-8000-000000000001','22222222-2222-4222-8222-000000000001','Hi! Is Bed Space A still available for a December move-in?','2025-11-30 18:00:00+08','2025-11-30 17:55:00+08'),
  ('90000000-0000-4000-8000-000000000001','11111111-1111-4111-8111-000000000001','Hello Juan! Yes, one bed is open. Rent is 3,500 plus one month deposit.','2025-11-30 18:30:00+08','2025-11-30 18:20:00+08'),
  ('90000000-0000-4000-8000-000000000001','22222222-2222-4222-8222-000000000001','Great — sending my booking request now. Is there a laundry area?','2025-12-01 08:30:00+08','2025-11-30 18:41:00+08'),
  ('90000000-0000-4000-8000-000000000001','11111111-1111-4111-8111-000000000001','Yes, ground floor with a dryer you can use for 20 pesos per load.',null,'2025-12-01 08:30:00+08'),
  ('90000000-0000-4000-8000-000000000002','22222222-2222-4222-8222-000000000002','Good evening! I work night shifts — is the 8 PM curfew flexible for nurses?','2025-11-30 20:40:00+08','2025-11-30 20:32:00+08'),
  ('90000000-0000-4000-8000-000000000002','11111111-1111-4111-8111-000000000002','Hi Angela. We allow late entry for hospital workers with a signed waiver.',null,'2025-11-30 21:10:00+08'),
  ('90000000-0000-4000-8000-000000000003','22222222-2222-4222-8222-000000000003','Maam Lorna, may I still view Dorm Bed 02 this Saturday?','2025-11-15 13:50:00+08','2025-11-15 13:44:00+08'),
  ('90000000-0000-4000-8000-000000000003','11111111-1111-4111-8111-000000000003','Sure, come at 9 AM. Bring your student ID.',null,'2025-11-15 14:05:00+08'),
  ('90000000-0000-4000-8000-000000000004','22222222-2222-4222-8222-000000000004','Reporting a suspicious listing that asks for deposit before a viewing.','2025-12-02 10:22:00+08','2025-12-02 10:15:00+08'),
  ('90000000-0000-4000-8000-000000000004','33333333-3333-4333-8333-000000000001','Thanks for flagging. Our moderation team is reviewing it now.',null,'2025-12-02 10:22:00+08');

-- ------------------------------------------------------------
-- 15. NOTIFICATIONS
-- ------------------------------------------------------------
insert into public.notifications (user_id, type, title, body, link, is_read, created_at) values
  ('11111111-1111-4111-8111-000000000001','booking_request','New booking request','Juan dela Cruz requested Bed Space A starting Dec 5.','/landlord/bookings/60000000-0000-4000-8000-000000000001',false,'2025-11-30 18:45:00+08'),
  ('22222222-2222-4222-8222-000000000001','booking_update','Booking approved','Your booking at Tibanga Transient House was approved.','/tenant/bookings/60000000-0000-4000-8000-000000000001',true,'2025-09-25 10:01:00+08'),
  ('11111111-1111-4111-8111-000000000002','viewing_request','New viewing request','Angela Tolentino wants to view Kiwalan Women''s Boarding on Dec 7.','/landlord/viewings/50000000-0000-4000-8000-000000000002',false,'2025-11-29 09:12:00+08'),
  ('22222222-2222-4222-8222-000000000004','payment','Payment due','Your deposit of PHP 4,000 is due on Dec 28.','/tenant/payments/70000000-0000-4000-8000-000000000010',false,'2025-12-01 08:00:00+08'),
  ('22222222-2222-4222-8222-000000000003','review','How was your stay?','Leave a review for your stay at MSU-IIT Dormitory Annex.','/tenant/reviews/new?booking=60000000-0000-4000-8000-000000000002',true,'2025-09-05 09:00:00+08'),
  ('22222222-2222-4222-8222-000000000008','review','Landlord replied','Bernard Cruz replied to your review.','/properties/10000000-0000-4000-8000-000000000007',true,'2025-09-19 08:30:00+08'),
  ('11111111-1111-4111-8111-000000000003','system','Listing needs photos','Add at least one photo to MSU-IIT Dormitory Annex before publishing.','/landlord/properties/10000000-0000-4000-8000-000000000003',true,'2025-11-10 10:00:00+08'),
  ('22222222-2222-4222-8222-000000000010','payment','Rent due Dec 5','December rent of PHP 18,000 is due on Dec 5.','/tenant/payments/70000000-0000-4000-8000-000000000011',false,'2025-12-01 07:00:00+08'),
  ('22222222-2222-4222-8222-000000000009','message','New message','Paolo Villanueva sent you a message.','/messages/90000000-0000-4000-8000-000000000004',false,'2025-12-02 10:15:00+08'),
  ('11111111-1111-4111-8111-000000000001','verification','Verification approved','Your landlord ID was approved. Your profile now shows a verified badge.','/profile',true,'2025-10-12 14:20:00+08');

-- ------------------------------------------------------------
-- 16. REPORTS
-- ------------------------------------------------------------
insert into public.reports (id, reporter_id, target_type, target_id, reason, status) values
  ('a0000000-0000-4000-8000-000000000001','22222222-2222-4222-8222-000000000004','property','10000000-0000-4000-8000-000000000011','Asks for deposit before the viewing, which violates platform policy.','pending'),
  ('a0000000-0000-4000-8000-000000000002','22222222-2222-4222-8222-000000000006','review','80000000-0000-4000-8000-000000000003','Review contains personal contact details for off-platform deals.','reviewed'),
  ('a0000000-0000-4000-8000-000000000003','22222222-2222-4222-8222-000000000002','profile','22222222-2222-4222-8222-000000000005','Repeated spam messages across listing chats.','resolved');

-- ------------------------------------------------------------
-- 17. VERIFICATION DOCUMENTS
-- ------------------------------------------------------------
insert into public.verification_documents (id, user_id, doc_type, storage_path, status, reviewed_by, review_note) values
  ('b0000000-0000-4000-8000-000000000001','11111111-1111-4111-8111-000000000001','government_id','11111111-1111-4111-8111-000000000001/ph-driver-license.jpg','approved','33333333-3333-4333-8333-000000000001','Valid government ID.'),
  ('b0000000-0000-4000-8000-000000000002','11111111-1111-4111-8111-000000000003','government_id','11111111-1111-4111-8111-000000000003/um-id.jpg','approved','33333333-3333-4333-8333-000000000001','Faculty ID accepted.'),
  ('b0000000-0000-4000-8000-000000000003','22222222-2222-4222-8222-000000000005','company_id','22222222-2222-4222-8222-000000000005/employment-id.png','pending',null,null),
  ('b0000000-0000-4000-8000-000000000004','22222222-2222-4222-8222-000000000010','school_id','22222222-2222-4222-8222-000000000010/msu-iit-student-id.jpg','approved','33333333-3333-4333-8333-000000000001','Student ID valid for this school year.'),
  ('b0000000-0000-4000-8000-000000000005','22222222-2222-4222-8222-000000000009','government_id','22222222-2222-4222-8222-000000000009/phil-id-blurry.jpg','rejected','33333333-3333-4333-8333-000000000001','Photo is unreadable, please resubmit.'),
  ('b0000000-0000-4000-8000-000000000006','11111111-1111-4111-8111-000000000005','proof_of_address','11111111-1111-4111-8111-000000000005/meralco-bill.pdf','pending',null,null);

-- ------------------------------------------------------------
-- 18. FINAL RATING RECOMPUTE (defensive — reviews already fired the trigger)
-- ------------------------------------------------------------
update public.properties p
set rating_avg = coalesce(r.avg_rating, 0),
    review_count = r.cnt
from (
  select property_id,
         round(avg(rating_overall), 2) as avg_rating,
         count(*) as cnt
  from public.reviews
  group by property_id
) r
where r.property_id = p.id;
