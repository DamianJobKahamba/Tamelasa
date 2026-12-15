-- TEST ACCOUNTS (prototype only). Run once in Supabase > SQL Editor.
--   test@test.com   password 123456789   normal user, membership confirmed
--   admin@admin.com password 123456789   admin (not super admin), membership confirmed
-- Both are created already email-confirmed, so no verification email is needed.
-- WARNING: these passwords are guessable and the site is public. Delete both
-- accounts (script at the bottom) or change the passwords before launch.

do $$
declare
  rec record;
  uid uuid;
begin
  for rec in
    select * from (values
      ('test@test.com',  'Test Member', 'user',  'Muhimbili University of Health and Allied Sciences (MUHAS)', 'Dar es Salaam', 'Year 3', '0700000001'),
      ('admin@admin.com','Test Admin',  'admin', 'Kilimanjaro Christian Medical University College (KCMUCo)',  'Kilimanjaro',  'Year 4', '0700000002')
    ) as t(email, full_name, role, university, region, year_of_study, phone)
  loop
    select id into uid from auth.users where email = rec.email;
    if uid is null then
      uid := gen_random_uuid();
      insert into auth.users (
        instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
        raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
        confirmation_token, recovery_token, email_change, email_change_token_new)
      values (
        '00000000-0000-0000-0000-000000000000', uid, 'authenticated', 'authenticated',
        rec.email, crypt('123456789', gen_salt('bf')), now(),
        '{"provider":"email","providers":["email"]}',
        jsonb_build_object('full_name', rec.full_name, 'consented', 'true'),
        now(), now(), '', '', '', '');
      insert into auth.identities (id, provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
      values (gen_random_uuid(), uid::text, uid,
              jsonb_build_object('sub', uid::text, 'email', rec.email, 'email_verified', true),
              'email', now(), now(), now());
    end if;

    -- the sign-up trigger has created the profile; complete it and confirm membership
    update public.profiles
       set full_name = rec.full_name, phone = rec.phone, university = rec.university,
           region = rec.region, year_of_study = rec.year_of_study, role = rec.role,
           payment_status = 'paid', paid_at = coalesce(paid_at, now()),
           reg_no = coalesce(reg_no, 'TAM-' || to_char(now(),'YYYY') || '-' || lpad(nextval('public.reg_no_seq')::text, 5, '0')),
           consented_at = coalesce(consented_at, now())
     where id = uid;
  end loop;
end $$;

select email, full_name, role, status, reg_no, university from public.profiles
where email in ('test@test.com','admin@admin.com');

-- ---- To REMOVE the test accounts later, run this instead (profiles go with them):
-- delete from auth.users where email in ('test@test.com','admin@admin.com');
