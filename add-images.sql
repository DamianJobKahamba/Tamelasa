-- Run once in Supabase > SQL Editor. Adds a picture field to content and
-- attaches the uploaded photos to the news items and the event.
alter table public.site_content add column if not exists image text;

-- allow gallery photos as a content type
alter table public.site_content drop constraint if exists site_content_type_check;
alter table public.site_content add constraint site_content_type_check
  check (type in ('news','event','opportunity','resource','photo'));

update public.site_content set image = 'mobile-lab-minister-visit-01.jpg' where type='news' and title like 'Deputy Minister visits%';
update public.site_content set image = 'pharmatech-expo-01.jpg'           where type='news' and title like 'TAMELASA exhibits at PHARMATECH%';
update public.site_content set image = 'amr-announcement-01.jpg'          where type='news' and title like 'AMR Awareness Week: Chief%';
update public.site_content set image = 'amr-climax-01.jpg'                where type='news' and title like 'AMR Awareness Week reaches%';
update public.site_content set image = 'radio-hiv-awareness-01.jpg'       where type='news' and title like 'KCMUCo members take HIV%';
update public.site_content set image = 'world-aids-day-01.jpg'            where type='news' and title like 'World AIDS Day%';
update public.site_content set image = 'kiut-thanksgiving-charity-01.jpg' where type='news' and title like 'TAMELASA KIUT announces%';

update public.site_content set image = 'kiut-thanksgiving-charity-01.jpg' where type='event' and title like 'TAMELASA KIUT Thanksgiving%';

-- Activity log: super admins only
drop policy if exists audit_select on public.audit_log;
create policy audit_select on public.audit_log for select using (public.is_super_admin());

select title, image from public.site_content where type in ('news','event') order by item_date;
