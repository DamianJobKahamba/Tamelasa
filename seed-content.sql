-- ============================================================================
-- TAMELASA starter content (prototype). Run ONCE in Supabase > SQL Editor.
-- Safe to run again: an item whose title already exists is skipped.
-- You can edit or delete any of these later in the admin panel > Content.
-- Documents are LINK-ONLY (View at publisher): none of them is re-hosted.
-- ============================================================================

with v (type, title, summary, category, item_date, event_time, place, org, deadline, url, year) as (
  values

  -- ----------------------------------------------------------------- NEWS
  ('news','Deputy Minister visits the TAMELASA Mobile Laboratory Unit',
   'The Deputy Minister of Education, Science and Technology visited the TAMELASA Mobile Laboratory Unit during an exhibition session, where members showed how the unit supports hands-on learning.',
   'Update', date '2026-05-19', null, null, null, null::date, null, null),
  ('news','TAMELASA exhibits at PHARMATECH & Medical Lab East Africa 2026',
   'TAMELASA took part in the 5th edition of the international exhibition and conference at the Diamond Jubilee Hall in Dar es Salaam (19 to 21 August). Members met industry leaders and explored new laboratory technology.',
   'Update', date '2026-08-19', null, null, null, null, null, null),
  ('news','AMR Awareness Week: Chief Government Pharmacist named guest of honour',
   'TAMELASA MUHAS announced that the Chief Government Pharmacist would be guest of honour at the grand finale of AMR Awareness Week 2026, under the theme "One Health, One Action: Prevent AMR Now".',
   'Announcement', date '2026-11-14', null, null, null, null, null, null),
  ('news','AMR Awareness Week reaches a successful climax',
   'TAMELASA-MUHAS hosted the climax of World Antimicrobial Resistance Awareness Week, with speeches, student participation and a group photo with guests. The event was organised together with the KIUT branch.',
   'Branches', date '2026-11-29', null, null, null, null, null, null),
  ('news','KCMUCo members take HIV awareness to the radio',
   'Members of the KCMUCo branch visited a Kilimanjaro radio station for an HIV awareness session, reaching listeners beyond the campus.',
   'Branches', date '2026-12-01', null, null, null, null, null, null),
  ('news','World AIDS Day: candle lighting ceremony',
   'TAMELASA members at KCMUCo joined the World AIDS Day candle lighting ceremony, standing in solidarity with people affected by HIV/AIDS and honouring lives lost.',
   'Branches', date '2026-12-02', null, null, null, null, null, null),
  ('news','TAMELASA KIUT announces its Thanksgiving Charity',
   'The KIUT branch is preparing a Thanksgiving Charity event to share food and support with people in need. Members and well-wishers are invited to take part.',
   'Announcement', date '2026-12-13', null, null, null, null, null, null),

  -- ---------------------------------------------------------------- EVENTS
  ('event','TAMELASA KIUT Thanksgiving Charity',
   'A charity event organised by the KIUT branch. Contact the branch through its Instagram page for details of how to take part.',
   'Outreach', date '2026-12-20', null, 'Dar es Salaam', null, null, null, null),

  -- --------------------------------------------------------- OPPORTUNITIES
  ('opportunity','Europubhealth+ Erasmus Mundus scholarship (2027 intake)',
   'A two-year European Master in Public Health with Erasmus Mundus scholarships for selected students from any country. Check the language and degree requirements for your chosen pathway.',
   'Scholarship', null, null, null, 'Europubhealth+ consortium', date '2027-01-08',
   'https://www.europubhealth.org/applications/application-procedure', null),
  ('opportunity','Infectious Diseases and One Health (IDOH) Erasmus Mundus master',
   'A joint European master focused on infectious diseases and the One Health approach, with scholarships for selected students. Confirm the exact deadline on the official programme page before applying.',
   'Scholarship', null, null, null, 'IDOH consortium (Hannover, Tours, Barcelona)', date '2027-01-15',
   'https://mhh.de/studiengaenge/masterstudiengang-infectious-diseases-and-one-health', null),
  ('opportunity','LIVE Erasmus Mundus master in Vaccinology and Immunology',
   'A joint master covering immunology, infectious diseases and vaccinology, with scholarships awarded competitively. Applications go through the MyLIVE platform, so check it for the current deadline.',
   'Scholarship', null, null, null, 'LIVE consortium', null,
   'https://mylive.univ-lyon1.fr/', null),
  ('opportunity','ECSA Health Community internship and volunteer programme',
   'Internship and volunteer placements at the ECSA-HC Secretariat in Arusha, including tracks linked to antimicrobial resistance and research. Placements are unpaid and have experience requirements, so read the call carefully.',
   'Internship', null, null, null, 'ECSA Health Community', null,
   'https://ecsahc.org/?p=3964', null),
  ('opportunity','ESCMID Global 2027, Stockholm',
   'A major congress on clinical microbiology and infectious diseases (9 to 13 April 2027). The date shown is the end of standard-rate registration; check the registration page for student rates.',
   'Conference', null, null, null, 'ESCMID', date '2027-03-10',
   'https://www.escmid.org/congress-events/escmid-global/registration-travel', null),
  ('opportunity','EuroMedLab 2027, London',
   'The European congress of clinical chemistry and laboratory medicine, held 16 to 20 May 2027 at ExCeL London. See the official site for registration fees and abstract dates.',
   'Conference', null, null, null, 'IFCC-EFLM / Association for Laboratory Medicine', null,
   'https://www.euromedlab2027london.org/', null),
  ('opportunity','Volunteer with the Tanzania Red Cross Society',
   'Community health and humanitarian volunteering across Tanzania. Visit your nearest Red Cross sub-branch to register as a volunteer.',
   'Volunteering', null, null, null, 'Tanzania Red Cross Society', null,
   'https://trcs.or.tz/faqs/', null),
  ('opportunity','Online volunteering with United Nations Volunteers',
   'Remote, task-based volunteer assignments with UN entities and partners, each lasting up to 12 weeks. Create a profile on the UNV platform and apply to assignments that match your skills.',
   'Volunteering', null, null, null, 'United Nations Volunteers', null,
   'https://www.unv.org/become-online-volunteer', null),

  -- ------------------------------------------------------------- DOCUMENTS
  ('resource','Laboratory Quality Management System: Handbook',
   'A foundation reference on laboratory quality systems, documents, audits and improvement, built on ISO 15189 principles. Link only: the publisher reserves reproduction rights.',
   'Guide', null, null, null, 'WHO', null,
   'https://www.who.int/publications/i/item/9789241548274', '2011'),
  ('resource','Guidance for Establishing a National Laboratory Quality Framework (2nd edition)',
   'Explains how countries can build laboratory quality policy and strategy at every tier of the laboratory network. Developed by Africa CDC and ASLM. Link only.',
   'Guide', null, null, null, 'Africa CDC / ASLM', null,
   'https://aslm.org/resource/guidance-for-establishing-a-national-laboratory-quality-framework/', '2024'),
  ('resource','Guidance on National Certification Programs for ISO 15189 compliance in African laboratories',
   'Describes how national certification programmes can help medical laboratories work towards ISO 15189. Link only.',
   'Guide', null, null, null, 'ASLM', null,
   'https://aslm.org/wp-content/uploads/2026/03/Guidance-Document-on-Establishment-and-Implementation-of-National-Certification-Program.pdf', '2026'),
  ('resource','AMR Resource Pack 2025',
   'A curated list of tools and guidance for developing and carrying out national action plans on antimicrobial resistance. Link only.',
   'Guide', null, null, null, 'WHO', null,
   'https://www.who.int/publications/m/item/amr-resource-pack-2025', '2025'),
  ('resource','Guidelines for the Decentralization of Laboratory Capacity in Africa',
   'Explains why and how laboratory testing can be brought closer to communities for faster outbreak response. Hosted on Medbox; link only.',
   'Guide', null, null, null, 'Africa CDC', null,
   'https://www.medbox.org/document/epidemic-preparedness-and-response-in-africa-guidelines-for-the-decentralization-of-laboratory-capacity', '2025'),
  ('resource','Biosafety in Microbiological and Biomedical Laboratories (BMBL), 6th edition',
   'The main reference on biological risk assessment and laboratory containment. A US government document that CDC lists as public domain; credit CDC and NIH.',
   'Guide', null, null, null, 'CDC / NIH', null,
   'https://www.cdc.gov/labs/bmbl/index.html', '2020'),
  ('resource','CDC Infectious Diseases Laboratory Test Directory (2024)',
   'A directory of infectious-disease laboratory tests with specimen requirements. It describes CDC services, not Tanzania national testing algorithms. Public domain.',
   'Guide', null, null, null, 'CDC', null,
   'https://stacks.cdc.gov/view/cdc/148491', '2024'),
  ('resource','Core Curriculum on Tuberculosis: What the Clinician Should Know (7th edition)',
   'Introduces TB transmission, testing, diagnosis, treatment and infection control. Useful background for laboratory students; local national guidance takes priority.',
   'Learning material', null, null, null, 'CDC', null,
   'https://www.cdc.gov/tb/hcp/education/core-curriculum-on-tuberculosis.html', '2021'),
  ('resource','Tanzania Health Sector Strategic Plan V (2021 to 2026)',
   'Tanzania''s health sector priorities for 2021 to 2026. Read it as historical policy context, not as a current post-2026 strategy. Link only.',
   'Report', null, null, null, 'Ministry of Health, Tanzania', null,
   'https://extranet.who.int/countryplanningcycles/planning-cycle-files/health-sector-strategic-plan-hssp-v-2021-2026', '2021')
)
insert into public.site_content
  (type, title, summary, category, item_date, event_time, place, org, deadline, url, year, file_format, published)
select v.type, v.title, v.summary, v.category, v.item_date, v.event_time, v.place, v.org, v.deadline, v.url, v.year,
       case when v.type = 'resource' then 'LINK' end, true
from v
where not exists (
  select 1 from public.site_content c where c.type = v.type and c.title = v.title
);
