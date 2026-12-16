-- Administrator-only functional smoke check. Run the whole file in one connection.
-- Requires all four onboarding migrations, including Public video links.
-- Uses only synthetic rows, rolls them back, and does not call email or file APIs.
begin;
do $test$
declare
  owner_id uuid := gen_random_uuid();
  other_id uuid := gen_random_uuid();
  unverified_id uuid := gen_random_uuid();
  original_role text := current_user;
  application jsonb;
  tutor_application jsonb;
  repeat_application jsonb;
  submitted jsonb;
  profile jsonb := '{"role":"learner","contact_name":"Synthetic Parent","phone":"+2348000000000","country":"NG","learner_name":"Synthetic Learner","learner_age":9,"guardian":true,"guardian_consent":true,"privacy_accepted":true,"privacy_version":"onboarding-2026-12-16"}';
  tutor_profile jsonb := '{"role":"tutor","contact_name":"Synthetic Tutor","phone":"+2348000000000","country":"NG","adult_applicant":true,"introduction_video_url":"https://youtu.be/synthetic-introduction","video_is_public":true,"privacy_accepted":true,"privacy_version":"onboarding-2026-12-16"}';
  manifest jsonb := '[{"slot":"cv","mime":"application/pdf","bytes":16,"document_type":"CV"},{"slot":"identity","mime":"image/png","bytes":16,"document_type":"Passport"},{"slot":"certificate-1","mime":"application/pdf","bytes":16,"document_type":"TEFL"},{"slot":"certificate-2","mime":"application/pdf","bytes":16,"document_type":"IELTS"},{"slot":"certificate-3","mime":"application/pdf","bytes":16,"document_type":"Bachelor’s degree"}]';
begin
  -- Synthetic Auth rows exist only within this transaction. No email or file API is called.
  insert into auth.users(id,email,email_confirmed_at,created_at,updated_at)
    values (owner_id,'onboarding-check-'||owner_id::text||'@example.invalid',now(),now(),now()),
           (other_id,'onboarding-check-'||other_id::text||'@example.invalid',now(),now(),now()),
           (unverified_id,'onboarding-check-'||unverified_id::text||'@example.invalid',null,now(),now());
  set local role anon;
  begin
    perform public.prepare_onboarding(profile,'[]');
    raise exception 'Anonymous registration should be blocked';
  exception when insufficient_privilege then null; end;
  begin
    perform public.expired_onboarding();
    raise exception 'Anonymous cleanup listing should be blocked';
  exception when insufficient_privilege then null; end;
  begin
    perform public.delete_expired_onboarding(owner_id);
    raise exception 'Anonymous cleanup should be blocked';
  exception when insufficient_privilege then null; end;
  set local role authenticated;
  perform set_config('request.jwt.claim.sub',unverified_id::text,true);
  perform set_config('request.jwt.claims',jsonb_build_object('sub',unverified_id,'role','authenticated')::text,true);
  begin
    perform public.prepare_onboarding(profile,'[]');
    raise exception 'An unverified account should be blocked';
  exception when insufficient_privilege then null; end;
  perform set_config('request.jwt.claim.sub',owner_id::text,true);
  perform set_config('request.jwt.claims',jsonb_build_object('sub',owner_id,'role','authenticated')::text,true);
  application := public.prepare_onboarding(profile,'[]');
  if application->>'status' <> 'draft' then raise exception 'Learner draft was not created'; end if;
  repeat_application := public.prepare_onboarding(profile,'[]');
  if repeat_application->>'id' <> application->>'id' then raise exception 'A retry created a duplicate'; end if;
  submitted := public.submit_onboarding((application->>'id')::uuid);
  if submitted->>'status' <> 'submitted' then raise exception 'Learner registration did not submit'; end if;
  perform set_config('request.jwt.claim.sub',other_id::text,true);
  perform set_config('request.jwt.claims',jsonb_build_object('sub',other_id,'role','authenticated')::text,true);
  if exists(select 1 from public.onboarding_submissions where id=(application->>'id')::uuid) then raise exception 'Another account can read a registration'; end if;
  begin
    perform public.submit_onboarding((application->>'id')::uuid);
    raise exception 'Another account can submit a registration';
  exception when insufficient_privilege then null; end;
  begin
    perform public.delete_expired_onboarding((application->>'id')::uuid);
    raise exception 'Applicant cleanup should be blocked';
  exception when insufficient_privilege then null; end;
  tutor_application := public.prepare_onboarding(tutor_profile,manifest);
  if jsonb_array_length(tutor_application->'uploads') <> 5 then raise exception 'Tutor upload plan does not contain the five bounded slots'; end if;
  if not exists(select 1 from public.onboarding_submissions a where a.id=(tutor_application->>'id')::uuid and a.profile->>'introduction_video_url'=tutor_profile->>'introduction_video_url' and a.profile->>'video_is_public'='true') then raise exception 'The video link or Public declaration was not saved'; end if;
  begin
    perform public.submit_onboarding((tutor_application->>'id')::uuid);
    raise exception 'Missing files were accepted';
  exception when raise_exception then
    if sqlerrm <> 'An upload is missing' then raise; end if;
  end;
  set local role service_role;
  update public.onboarding_submissions set status='rejected',decision_at=now()-interval '2 months' where id=(tutor_application->>'id')::uuid;
  if exists(select 1 from public.expired_onboarding() where id=(tutor_application->>'id')::uuid) then raise exception 'The three-month retention period was shortened'; end if;
  update public.onboarding_submissions set decision_at=now()-interval '4 months' where id=(tutor_application->>'id')::uuid;
  if not exists(select 1 from public.expired_onboarding() where id=(tutor_application->>'id')::uuid) then raise exception 'An expired application was not listed'; end if;
  if not public.delete_expired_onboarding((tutor_application->>'id')::uuid) then raise exception 'Server cleanup could not remove an expired application'; end if;
  execute 'set local role ' || quote_ident(original_role);
end;
$test$;
rollback;
select jsonb_build_object('synthetic_checks','passed','fixtures_rolled_back',not exists(select 1 from auth.users where email like 'onboarding-check-%@example.invalid')) as result;
