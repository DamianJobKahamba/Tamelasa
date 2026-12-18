-- Run once in Supabase > SQL Editor (after add-images.sql).
-- Lets the admin panel manage Leadership and Branches, and loads the starting data.
-- Safe to run again: existing rows are not duplicated.

alter table public.site_content add column if not exists image text;
alter table public.site_content add column if not exists sort_order integer;

alter table public.site_content drop constraint if exists site_content_type_check;
alter table public.site_content add constraint site_content_type_check
  check (type in ('news','event','opportunity','resource','photo','leader','branch'));

with v (type, title, category, org, url, image, sort_order, summary) as (
  values
  -- Leadership 2026-2027 (names and roles as printed on the association's announcements)
  ('leader','Ndamie Maulidi Mtalima','President',         '2026-2027', null, 'leader-president.jpg',          1, null),
  ('leader','Lucy Stanley Mariki',   'Vice-President',    '2026-2027', null, 'leader-vice-president.jpg',     2, null),
  ('leader','Nancy Amani Peter',     'General Secretary', '2026-2027', null, 'leader-general-secretary.jpg',  3, null),
  ('leader','Ally Abrahman Said',    'Deputy Secretary',  '2026-2027', null, 'leader-deputy-secretary.jpg',   4, null),
  ('leader','Rachel Alex Natai',     'Treasurer',         '2026-2027', null, 'leader-treasurer.jpg',          5, null),
  -- Branches
  ('branch','TAMELASA National (Taifa)','National','', 'https://www.instagram.com/tamelasataifa/', null, 1, 'The national office of the association.'),
  ('branch','TAMELASA MUHAS',  'MUHAS',  'Muhimbili University of Health and Allied Sciences', 'https://www.instagram.com/tamelasamuhas/', null, 2, null),
  ('branch','TAMELASA KCMUCo', 'KCMUCo', 'Kilimanjaro Christian Medical University College',    'https://www.instagram.com/tamelasa_kcmc/', null, 3, null),
  ('branch','TAMELASA SUZA',   'SUZA',   'State University of Zanzibar', null, null, 4, null),
  ('branch','TAMELASA RUCU',   'RUCU',   'Ruaha Catholic University',    'https://www.instagram.com/tamelasa_rucu/', null, 5, null),
  ('branch','TAMELASA KIUT',   'KIUT',   'Kampala International University in Tanzania', null, null, 6, null)
)
insert into public.site_content (type, title, category, org, url, image, sort_order, summary, published)
select v.type, v.title, v.category, nullif(v.org,''), v.url, v.image, v.sort_order, v.summary, true
from v
where not exists (select 1 from public.site_content c where c.type = v.type and c.title = v.title);

select type, title, category, sort_order from public.site_content
where type in ('leader','branch') order by type, sort_order;
