-- Durable tutor-only email jobs. Applicant and anonymous roles have no access.
begin;
create table onboarding_internal.notification_jobs (
  application_id uuid primary key references public.onboarding_submissions(id) on delete cascade,
  created_at timestamptz not null default now(),
  attempts integer not null default 0 check(attempts >= 0),
  next_attempt_at timestamptz not null default now(),
  lease_token uuid,
  lease_expires_at timestamptz,
  next_part integer not null default 0 check(next_part between 0 and 6),
  total_parts integer check(total_parts between 1 and 6),
  provider_ids jsonb not null default '{}'::jsonb,
  sent_at timestamptz,
  last_failure_code text check(last_failure_code in ('invalid_job','storage_error','provider_error','checkpoint_error','delivery_error'))
);
create index notification_jobs_due on onboarding_internal.notification_jobs(next_attempt_at,created_at) where sent_at is null;
create table onboarding_internal.notification_dispatch_config (
  singleton boolean primary key default true check(singleton),
  endpoint_url text not null check(endpoint_url='https://www.tallbridgeinstitute.com/api/onboarding-notify'),
  webhook_secret_id uuid not null,
  enabled boolean not null default false
);
alter table onboarding_internal.notification_jobs enable row level security;
alter table onboarding_internal.notification_dispatch_config enable row level security;
revoke all on onboarding_internal.notification_jobs,onboarding_internal.notification_dispatch_config from public,anon,authenticated,service_role;
grant usage on schema onboarding_internal to service_role;
grant select,update on onboarding_internal.notification_jobs to service_role;

-- Only the trigger's owner and the postgres-owned Cron job call this helper.
-- Vault holds the secret; the webhook body contains only an application ID.
create function onboarding_internal.dispatch_tutor_notification(application_id uuid default null)
returns void language plpgsql security invoker set search_path='' as $$
declare settings onboarding_internal.notification_dispatch_config; webhook_secret text;
begin
  begin
    select * into settings from onboarding_internal.notification_dispatch_config where singleton and enabled;
    if not found then return; end if;
    select decrypted_secret into webhook_secret from vault.decrypted_secrets where id=settings.webhook_secret_id;
    if webhook_secret is null then return; end if;
    perform net.http_post(
      url:=settings.endpoint_url,
      headers:=jsonb_build_object('Content-Type','application/json','Authorization','Bearer '||webhook_secret),
      body:=case when application_id is null then jsonb_build_object('drain_queue',true) else jsonb_build_object('application_id',application_id) end,
      timeout_milliseconds:=10000
    );
  exception when others then
    raise warning 'Tutor notification dispatch deferred; the queued job is retained';
  end;
end; $$;
revoke all on function onboarding_internal.dispatch_tutor_notification(uuid) from public,anon,authenticated,service_role;

-- Writes are already restricted to the verified submission RPC or the server
-- role. This private trigger elevates only to enqueue the changed row; it has no
-- application-ID argument and cannot be invoked through the public Data API.
create function onboarding_internal.queue_tutor_notification()
returns trigger language plpgsql security definer set search_path='' as $$
begin
  if new.role <> 'tutor' or new.status <> 'submitted' then return new; end if;
  if tg_op='UPDATE' and old.status='submitted' then return new; end if;
  insert into onboarding_internal.notification_jobs(application_id) values(new.id) on conflict do nothing;
  if found then perform onboarding_internal.dispatch_tutor_notification(new.id); end if;
  return new;
end; $$;
revoke all on function onboarding_internal.queue_tutor_notification() from public,anon,authenticated,service_role;
create trigger queue_tutor_application_email after insert or update of status on public.onboarding_submissions
for each row execute function onboarding_internal.queue_tutor_notification();

-- Explicit server-only RPC privileges, leases and per-part delivery checkpoints.
create function public.claim_tutor_notification(application_id uuid default null)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare job onboarding_internal.notification_jobs; result jsonb;
begin
  select j.* into job from onboarding_internal.notification_jobs j
    join public.onboarding_submissions a on a.id=j.application_id
    where a.role='tutor' and a.status='submitted' and j.sent_at is null
      and (claim_tutor_notification.application_id is null or j.application_id=claim_tutor_notification.application_id)
      and j.next_attempt_at<=now() and (j.lease_expires_at is null or j.lease_expires_at<now())
    order by j.created_at,j.application_id limit 1 for update of j skip locked;
  if not found then return null; end if;
  update onboarding_internal.notification_jobs j set lease_token=gen_random_uuid(),lease_expires_at=now()+interval '5 minutes',
    attempts=least(j.attempts,2147483646)+1 where j.application_id=job.application_id returning j.* into job;
  select jsonb_build_object(
    'application_id',job.application_id,'lease_token',job.lease_token,'next_part',job.next_part,'total_parts',job.total_parts,
    'application',jsonb_build_object('user_id',a.user_id,'role',a.role,'status',a.status,'email',a.email,'profile',a.profile,'submitted_at',a.submitted_at,'privacy_version',a.privacy_version),
    'documents',coalesce((select jsonb_agg(jsonb_build_object('slot',d.slot,'document_type',d.document_type,'path',d.path,'mime',d.mime,'bytes',d.bytes) order by d.slot)
      from public.onboarding_documents d where d.submission_id=a.id),'[]'::jsonb)
  ) into result from public.onboarding_submissions a where a.id=job.application_id;
  return result;
end; $$;

create function public.checkpoint_tutor_notification(application_id uuid,claim_token uuid,part_index integer,part_count integer,provider_id text)
returns boolean language plpgsql security invoker set search_path='' as $$
begin
  if part_count is null or part_index is null or part_count not between 1 and 6 or part_index not between 0 and part_count-1
     or length(coalesce(provider_id,'')) not between 1 and 300 then raise exception 'Invalid delivery checkpoint'; end if;
  update onboarding_internal.notification_jobs j set next_part=part_index+1,total_parts=part_count,
    provider_ids=j.provider_ids||jsonb_build_object(part_index::text,provider_id),last_failure_code=null,
    sent_at=case when part_index+1=part_count then now() else null end,
    lease_token=case when part_index+1=part_count then null else j.lease_token end,
    lease_expires_at=case when part_index+1=part_count then null else now()+interval '5 minutes' end
    where j.application_id=checkpoint_tutor_notification.application_id and j.lease_token=claim_token and j.sent_at is null
      and j.lease_expires_at>=now() and j.next_part=part_index and (j.total_parts is null or j.total_parts=part_count);
  return found;
end; $$;

create function public.release_tutor_notification(application_id uuid,claim_token uuid,failure_code text)
returns boolean language plpgsql security invoker set search_path='' as $$
begin
  if failure_code not in ('invalid_job','storage_error','provider_error','checkpoint_error','delivery_error') or failure_code is null then raise exception 'Invalid delivery failure code'; end if;
  update onboarding_internal.notification_jobs j set lease_token=null,lease_expires_at=null,last_failure_code=failure_code,
    next_attempt_at=now()+make_interval(mins=>least(60,power(2,least(j.attempts,6))::integer))
    where j.application_id=release_tutor_notification.application_id and j.lease_token=claim_token and j.sent_at is null;
  return found;
end; $$;
revoke all on function public.claim_tutor_notification(uuid),public.checkpoint_tutor_notification(uuid,uuid,integer,integer,text),public.release_tutor_notification(uuid,uuid,text) from public,anon,authenticated,service_role;
grant execute on function public.claim_tutor_notification(uuid),public.checkpoint_tutor_notification(uuid,uuid,integer,integer,text),public.release_tutor_notification(uuid,uuid,text) to service_role;

create or replace function onboarding_internal.prepare_onboarding(profile jsonb, documents jsonb default '[]'::jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  payload jsonb := profile;
  caller uuid := auth.uid(); verified_email text; application public.onboarding_submissions;
  applicant_role text := payload->>'role'; guardian boolean; learner_age integer;
  item jsonb; doc_slot text; mime text; byte_count bigint; doc_type text; planned jsonb := '[]'::jsonb;
  notice_version text := payload->>'privacy_version';
  link_application boolean := notice_version in ('onboarding-2026-12-16','onboarding-2026-12-16-notifications');
  video_url text;
begin
  select email into verified_email from auth.users where id = caller and email_confirmed_at is not null;
  if caller is null or verified_email is null then raise exception 'Verified account required' using errcode='42501'; end if;
  if jsonb_typeof(payload) <> 'object' or applicant_role not in ('learner','tutor') or applicant_role is null then raise exception 'Invalid application'; end if;
  if length(trim(coalesce(payload->>'contact_name',''))) not between 1 and 120
     or coalesce(payload->>'phone','') !~ '^\+[1-9][0-9]{6,14}$'
     or not (coalesce(payload->>'country','') = any (ARRAY['AD','AE','AF','AG','AI','AL','AM','AO','AQ','AR','AS','AT','AU','AW','AX','AZ','BA','BB','BD','BE','BF','BG','BH','BI','BJ','BL','BM','BN','BO','BQ','BR','BS','BT','BV','BW','BY','BZ','CA','CC','CD','CF','CG','CH','CI','CK','CL','CM','CN','CO','CR','CU','CV','CW','CX','CY','CZ','DE','DJ','DK','DM','DO','DZ','EC','EE','EG','EH','ER','ES','ET','FI','FJ','FK','FM','FO','FR','GA','GB','GD','GE','GF','GG','GH','GI','GL','GM','GN','GP','GQ','GR','GS','GT','GU','GW','GY','HK','HM','HN','HR','HT','HU','ID','IE','IL','IM','IN','IO','IQ','IR','IS','IT','JE','JM','JO','JP','KE','KG','KH','KI','KM','KN','KP','KR','KW','KY','KZ','LA','LB','LC','LI','LK','LR','LS','LT','LU','LV','LY','MA','MC','MD','ME','MF','MG','MH','MK','ML','MM','MN','MO','MP','MQ','MR','MS','MT','MU','MV','MW','MX','MY','MZ','NA','NC','NE','NF','NG','NI','NL','NO','NP','NR','NU','NZ','OM','PA','PE','PF','PG','PH','PK','PL','PM','PN','PR','PS','PT','PW','PY','QA','RE','RO','RS','RU','RW','SA','SB','SC','SD','SE','SG','SH','SI','SJ','SK','SL','SM','SN','SO','SR','SS','ST','SV','SX','SY','SZ','TC','TD','TF','TG','TH','TJ','TK','TL','TM','TN','TO','TR','TT','TV','TW','TZ','UA','UG','UM','US','UY','UZ','VA','VC','VE','VG','VI','VN','VU','WF','WS','YE','YT','ZA','ZM','ZW']))
     or payload->>'privacy_accepted' is distinct from 'true'
     or coalesce(notice_version,'') not in ('onboarding-2026-12-14','onboarding-2026-12-16','onboarding-2026-12-16-notifications')
  then raise exception 'Invalid contact details or privacy acknowledgement'; end if;
  guardian := coalesce(payload->>'guardian' = 'true',false);
  if applicant_role = 'learner' then
    if length(trim(coalesce(payload->>'learner_name',''))) not between 1 and 120
       or coalesce(payload->>'learner_age','') !~ '^[0-9]{1,3}$' then raise exception 'Invalid learner details'; end if;
    learner_age := (payload->>'learner_age')::integer;
    if learner_age not between 1 and 120 then raise exception 'Invalid learner age'; end if;
    if learner_age < 18 and guardian is distinct from true then raise exception 'Guardian required'; end if;
    if guardian and payload->>'guardian_consent' is distinct from 'true' then raise exception 'Guardian permission required'; end if;
    if not guardian and trim(payload->>'contact_name') <> trim(payload->>'learner_name') then raise exception 'Self registration names must match'; end if;
  elsif payload->>'adult_applicant' is distinct from 'true' then raise exception 'Adult applicant declaration required'; end if;
  if applicant_role = 'tutor' and link_application then
    video_url := trim(coalesce(payload->>'introduction_video_url',''));
    -- Validate the saved link only. The server never fetches applicants' URLs.
    -- Public sharing is the applicant's declaration, not an access guarantee.
    if length(video_url) not between 1 and 2048
       or video_url !~* '^https://([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?[.])+[a-z]{2,63}([/?#][^[:space:]<>\\]*)?$'
       or video_url ~ '[[:space:]<>\\]'
    then raise exception 'A valid public HTTPS introduction video link is required'; end if;
    if payload->>'video_is_public' is distinct from 'true' then raise exception 'Public video sharing declaration required'; end if;
  end if;
  if jsonb_typeof(documents) is distinct from 'array' then raise exception 'Invalid document list'; end if;
  if jsonb_array_length(documents) > (case when link_application then 5 else 6 end) then raise exception 'Invalid document list'; end if;
  if applicant_role = 'learner' and jsonb_array_length(documents) <> 0 then raise exception 'Learner documents are not requested'; end if;
  if applicant_role = 'tutor' and (
    (select count(*) from jsonb_array_elements(documents) d where d->>'slot' in ('cv','identity') or (not link_application and d->>'slot'='introduction')) <> (case when link_application then 2 else 3 end)
    or (select count(distinct d->>'slot') from jsonb_array_elements(documents) d) <> jsonb_array_length(documents)
  ) then
    if link_application then raise exception 'One CV and one identity document are required';
    else raise exception 'One CV, one identity document and one introduction video are required'; end if;
  end if;
  -- Serialise attempts from the same user and role; duplicate submissions are idempotent.
  perform pg_advisory_xact_lock(hashtextextended(caller::text || ':' || applicant_role, 0));
  select * into application from public.onboarding_submissions a where a.user_id = caller and a.role = applicant_role for update;
  if found and application.status <> 'draft' then
    if application.status = 'submitted' then return jsonb_build_object('id',application.id,'status','submitted','role',applicant_role); end if;
    raise exception 'This application has already been reviewed or withdrawn';
  end if;
  if application.id is null then
    insert into public.onboarding_submissions(user_id,role,email,profile,privacy_version)
    values(caller,applicant_role,verified_email,'{}',notice_version) returning * into application;
  end if;
  update public.onboarding_submissions set
    email = verified_email, privacy_version = notice_version, consent_recorded_at = now(),
    profile = jsonb_build_object('contact_name',trim(payload->>'contact_name'),'phone',payload->>'phone','country',payload->>'country',
      'learner_name',case when applicant_role='learner' then trim(payload->>'learner_name') else null end,
      'learner_age',case when applicant_role='learner' then learner_age else null end,
      'guardian',case when applicant_role='learner' then guardian else false end,
      'guardian_consent',case when applicant_role='learner' and guardian then true else false end,
      'adult_applicant',applicant_role='tutor') ||
      case when applicant_role='tutor' and link_application then jsonb_build_object('introduction_video_url',video_url,'video_is_public',true) else '{}'::jsonb end
  where id=application.id;
  delete from public.onboarding_documents where submission_id=application.id;
  for item in select * from jsonb_array_elements(documents) loop
    doc_slot := item->>'slot'; mime := item->>'mime'; doc_type := item->>'document_type';
    if coalesce(item->>'bytes','') !~ '^[0-9]{1,9}$' then raise exception 'Invalid document size'; end if;
    byte_count := (item->>'bytes')::bigint;
    if doc_slot is null or doc_slot not in ('cv','identity','introduction','certificate-1','certificate-2','certificate-3')
       or (link_application and doc_slot='introduction') then raise exception 'Invalid document slot'; end if;
    if byte_count < 1 or byte_count > (case when doc_slot='introduction' then 52428800 else 5242880 end) then raise exception 'File size limit exceeded'; end if;
    if doc_slot='cv' and (mime is distinct from 'application/pdf' or doc_type is distinct from 'CV') then raise exception 'CV must be PDF'; end if;
    if doc_slot='introduction' and (mime not in ('video/mp4','video/webm','video/quicktime') or mime is null or doc_type is distinct from 'Introduction video') then raise exception 'Invalid introduction video'; end if;
    if doc_slot in ('identity','certificate-1','certificate-2','certificate-3') and (mime is null or mime not in ('application/pdf','image/jpeg','image/png')) then raise exception 'Invalid document format'; end if;
    if doc_slot='identity' and (doc_type is null or doc_type not in ('Passport','National identity card','Driver’s licence','Residence permit','Other government-issued ID')) then raise exception 'Invalid identity type'; end if;
    if doc_slot like 'certificate-%' and (doc_type is null or doc_type not in ('TEFL','TESOL','CELTA','DELTA','TOEFL','IELTS','Bachelor’s degree','Master’s degree','Doctoral degree','Teaching licence','Other qualification')) then raise exception 'Invalid qualification type'; end if;
    insert into public.onboarding_documents(submission_id,slot,document_type,path,mime,bytes)
    values(application.id,doc_slot,doc_type,caller::text||'/'||application.id::text||'/'||doc_slot,mime,byte_count);
    planned := planned || jsonb_build_array(jsonb_build_object('slot',doc_slot,'path',caller::text||'/'||application.id::text||'/'||doc_slot));
  end loop;
  return jsonb_build_object('id',application.id,'status','draft','role',applicant_role,'uploads',planned);
end; $$;

revoke all on function onboarding_internal.prepare_onboarding(jsonb,jsonb) from public,anon,authenticated,service_role;
grant execute on function onboarding_internal.prepare_onboarding(jsonb,jsonb) to authenticated;
notify pgrst,'reload schema';
commit;
