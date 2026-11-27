-- Fake sample listings for the dev Supabase project only. Never run on prod.
-- Names start with "Sample"; phones are 99999000xx (rules.md §4).
-- Spread across subjects, classes, areas and modes so Phase 2 search filters have something to return.
-- Area values match lib/config.ts AREAS (Dhuri town + nearby villages, P0.9).
-- CR1: classes use the new lib/config.ts LEVEL_GROUPS keys. Coverage across the 6 rows:
-- school (D1, D2, D5), college (D3), Punjab govt jobs (D4), Agniveer/defence and IELTS/abroad
-- (D6). Railway (and several other groups) intentionally has zero listings, so the public
-- filter's "hide groups with no listings" rule has something to test.

insert into listings
  (slug, ref_code, kind, name, contact_person, phone, whatsapp,
   subjects, classes, boards, modes, area, address, fee_min, fee_max, fee_note,
   timings, about, published, consent_at, last_verified_at)
values
  ('sample-maths-academy', 'D1', 'academy', 'Sample Maths Academy', 'Sample Contact One', '9999900001', null,
   array['maths'], array['c9','c10','c11','c12'], array['PSEB','CBSE'], array['academy'],
   'dhuri-town', 'Near Sample Market', 800, 1500, 'per subject',
   'Mon-Sat 4-6 pm', 'Sample academy for school maths, classes 9 to 12.',
   true, now(), now()),

  ('sample-english-home-tutor', 'D2', 'teacher', 'Sample English Home Tutor', null, '9999900002', null,
   array['english','spoken-english'], array['c6','c7','c8'], array['PSEB'], array['home'],
   'bamal', null, 500, 800, null,
   'Evenings 5-7 pm', 'Sample home tutor for English, classes 6 to 8.',
   true, now(), now() - interval '10 days'),

  ('sample-college-commerce-classes', 'D3', 'academy', 'Sample College Commerce Classes', 'Sample Contact Three', '9999900003', '9999900013',
   array['accountancy','business-studies','economics'], array['bcom','ba'], array[]::text[], array['academy','home'],
   'dhuri-town', null, 2000, 4000, 'per month',
   'Mon-Fri 6-8 pm', 'Sample coaching for B.Com and BA commerce subjects.',
   true, now(), null),

  ('sample-punjab-police-exam-coaching', 'D4', 'teacher', 'Sample Punjab Police Exam Coaching', null, '9999900004', null,
   array['reasoning','quant','gk'], array['psssb','pb_police'], array[]::text[], array['online'],
   'kaheru', null, null, null, null,
   'Weekends 10 am-12 pm', 'Sample coaching for Punjab government job exams (PSSSB, Punjab Police).',
   true, now(), now() - interval '70 days'),

  ('sample-nursery-primary-classes', 'D5', 'teacher', 'Sample Nursery Primary Classes', 'Sample Contact Five', '9999900005', null,
   array['all'], array['nursery_kg','c1','c2','c3'], array[]::text[], array['home','online'],
   'dhuri-town', null, 400, 600, 'per subject',
   'Mon-Sat 3-5 pm', 'Sample classes for nursery to class 3.',
   true, now(), now()),

  ('sample-competitive-exam-coaching', 'D6', 'teacher', 'Sample Competitive Exam Coaching', null, '9999900006', null,
   array['reasoning','gk','spoken-english'], array['agniveer','ielts'], array[]::text[], array['academy'],
   'sekha', null, 1000, 2000, null,
   null, 'Sample listing for Agniveer and IELTS coaching, kept unpublished: no consent on file yet.',
   false, null, null);
