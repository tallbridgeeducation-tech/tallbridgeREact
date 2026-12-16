-- Administrator-only queue check; run this entire file in one connection.
-- Synthetic rows are rolled back. No email or physical Storage API is called.
-- The server-role status update below tests only the notification trigger; full
-- file-finalisation checks remain covered by the separate onboarding tests.
begin;
do $check$
declare owner_id uuid:=gen_random_uuid(); other_id uuid:=gen_random_uuid();
  original_role text:=current_user; draft jsonb; claimed jsonb; resumed jsonb;
  profile jsonb:='{"role":"tutor","contact_name":"Synthetic Tutor","phone":"+2348000000000","country":"NG","adult_applicant":true,"introduction_video_url":"https://youtu.be/synthetic-reference","video_is_public":true,"privacy_accepted":true,"privacy_version":"onboarding-2026-12-16-notifications"}';
  manifest jsonb:='[{"slot":"cv","mime":"application/pdf","bytes":16,"document_type":"CV"},{"slot":"identity","mime":"image/png","bytes":16,"document_type":"Passport"}]';
begin
  if exists(select 1 from onboarding_internal.notification_dispatch_config where enabled) then
    raise exception 'Run this synthetic check before enabling notification dispatch';
  end if;
  insert into auth.users(id,email,email_confirmed_at,created_at,updated_at) values
    (owner_id,'notification-smoke-'||owner_id::text||'@example.invalid',now(),now(),now()),
    (other_id,'notification-smoke-'||other_id::text||'@example.invalid',now(),now(),now());
  set local role anon;
  begin perform public.claim_tutor_notification(null); raise exception 'Anonymous claim was allowed';
    exception when insufficient_privilege then null; end;
  set local role authenticated;
  perform set_config('request.jwt.claim.sub',owner_id::text,true);
  perform set_config('request.jwt.claims',jsonb_build_object('sub',owner_id,'role','authenticated')::text,true);
  draft:=public.prepare_onboarding(profile,manifest);
  begin perform public.claim_tutor_notification((draft->>'id')::uuid); raise exception 'Applicant claim was allowed';
    exception when insufficient_privilege then null; end;
  perform set_config('request.jwt.claim.sub',other_id::text,true);
  perform set_config('request.jwt.claims',jsonb_build_object('sub',other_id,'role','authenticated')::text,true);
  if exists(select 1 from public.onboarding_submissions where id=(draft->>'id')::uuid) then raise exception 'Cross-account read was allowed'; end if;
  set local role service_role;
  if exists(select 1 from onboarding_internal.notification_jobs where application_id=(draft->>'id')::uuid) then raise exception 'A draft queued an email'; end if;
  update public.onboarding_submissions set status='submitted',submitted_at=now() where id=(draft->>'id')::uuid;
  update public.onboarding_submissions set status='submitted' where id=(draft->>'id')::uuid;
  if (select count(*) from onboarding_internal.notification_jobs where application_id=(draft->>'id')::uuid)<>1 then raise exception 'Queue did not deduplicate submission'; end if;
  claimed:=public.claim_tutor_notification((draft->>'id')::uuid);
  if claimed->'application'->>'email' is distinct from 'notification-smoke-'||owner_id::text||'@example.invalid'
    or jsonb_array_length(claimed->'documents')<>2 then raise exception 'Claim lost the email or document manifest'; end if;
  if public.claim_tutor_notification((draft->>'id')::uuid) is not null then raise exception 'A lease allowed two workers'; end if;
  if not public.checkpoint_tutor_notification((draft->>'id')::uuid,(claimed->>'lease_token')::uuid,0,2,'synthetic-part-1') then raise exception 'First checkpoint failed'; end if;
  if not public.release_tutor_notification((draft->>'id')::uuid,(claimed->>'lease_token')::uuid,'provider_error') then raise exception 'Retry release failed'; end if;
  if public.claim_tutor_notification((draft->>'id')::uuid) is not null then raise exception 'Backoff was ignored'; end if;
  update onboarding_internal.notification_jobs set next_attempt_at=now()-interval '1 second' where application_id=(draft->>'id')::uuid;
  resumed:=public.claim_tutor_notification((draft->>'id')::uuid);
  if (resumed->>'next_part')::integer<>1 then raise exception 'Retry lost part progress'; end if;
  if not public.checkpoint_tutor_notification((draft->>'id')::uuid,(resumed->>'lease_token')::uuid,1,2,'synthetic-part-2') then raise exception 'Final checkpoint failed'; end if;
  if public.claim_tutor_notification((draft->>'id')::uuid) is not null then raise exception 'A completed email was claimed again'; end if;
  update public.onboarding_submissions set status='rejected',decision_at=now()-interval '4 months' where id=(draft->>'id')::uuid;
  if not public.delete_expired_onboarding((draft->>'id')::uuid) then raise exception 'Retention failed'; end if;
  if exists(select 1 from onboarding_internal.notification_jobs where application_id=(draft->>'id')::uuid) then raise exception 'Retention left the notification job'; end if;
  execute 'set local role '||quote_ident(original_role);
end;
$check$;
rollback;
select jsonb_build_object('notification_queue_checks','passed','fixtures_rolled_back',
  not exists(select 1 from auth.users where email like 'notification-smoke-%@example.invalid')) as result;
