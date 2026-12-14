-- Review and apply with the Supabase migration tooling before enabling collection.
-- New onboarding records never grant a tutor/staff role or paid-course access.
begin;
create table public.onboarding_submissions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id),
  role text not null check (role in ('learner', 'tutor')),
  email text not null,
  profile jsonb not null,
  privacy_version text not null,
  consent_recorded_at timestamptz not null default now(),
  status text not null default 'draft' check (status in ('draft','submitted','accepted','rejected','withdrawn')),
  created_at timestamptz not null default now(),
  submitted_at timestamptz,
  decision_at timestamptz,
  withdrawn_at timestamptz,
  unique (user_id, role),
  check (status not in ('accepted','rejected') or decision_at is not null),
  check (status <> 'withdrawn' or withdrawn_at is not null)
);
create table public.onboarding_documents (
  submission_id uuid not null references public.onboarding_submissions(id) on delete cascade,
  slot text not null check (slot in ('cv','identity','introduction','certificate-1','certificate-2','certificate-3')),
  document_type text not null,
  path text not null unique,
  mime text not null,
  bytes bigint not null check (bytes > 0 and bytes <= 52428800),
  primary key (submission_id, slot)
);
alter table public.onboarding_submissions enable row level security;
alter table public.onboarding_documents enable row level security;
revoke all on public.onboarding_submissions, public.onboarding_documents from anon, authenticated;
grant select on public.onboarding_submissions, public.onboarding_documents to authenticated;
grant all on public.onboarding_submissions, public.onboarding_documents to service_role;
create policy onboarding_read_self on public.onboarding_submissions for select to authenticated using (user_id = (select auth.uid()));
create policy onboarding_documents_read_self on public.onboarding_documents for select to authenticated using (
  exists (select 1 from public.onboarding_submissions a where a.id = submission_id and a.user_id = (select auth.uid()))
);
create index onboarding_retention on public.onboarding_submissions(status, decision_at);

create function public.prepare_onboarding(profile jsonb, documents jsonb default '[]'::jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  payload jsonb := profile;
  caller uuid := auth.uid(); verified_email text; application public.onboarding_submissions;
  applicant_role text := payload->>'role'; guardian boolean; learner_age integer;
  item jsonb; doc_slot text; mime text; byte_count bigint; doc_type text; planned jsonb := '[]'::jsonb;
begin
  select email into verified_email from auth.users where id = caller and email_confirmed_at is not null;
  if caller is null or verified_email is null then raise exception 'Verified account required' using errcode='42501'; end if;
  if jsonb_typeof(payload) <> 'object' or applicant_role not in ('learner','tutor') or applicant_role is null then raise exception 'Invalid application'; end if;
  if length(trim(coalesce(payload->>'contact_name',''))) not between 1 and 120
     or coalesce(payload->>'phone','') !~ '^\+[1-9][0-9]{6,14}$'
     or not (coalesce(payload->>'country','') = any (ARRAY['AD','AE','AF','AG','AI','AL','AM','AO','AQ','AR','AS','AT','AU','AW','AX','AZ','BA','BB','BD','BE','BF','BG','BH','BI','BJ','BL','BM','BN','BO','BQ','BR','BS','BT','BV','BW','BY','BZ','CA','CC','CD','CF','CG','CH','CI','CK','CL','CM','CN','CO','CR','CU','CV','CW','CX','CY','CZ','DE','DJ','DK','DM','DO','DZ','EC','EE','EG','EH','ER','ES','ET','FI','FJ','FK','FM','FO','FR','GA','GB','GD','GE','GF','GG','GH','GI','GL','GM','GN','GP','GQ','GR','GS','GT','GU','GW','GY','HK','HM','HN','HR','HT','HU','ID','IE','IL','IM','IN','IO','IQ','IR','IS','IT','JE','JM','JO','JP','KE','KG','KH','KI','KM','KN','KP','KR','KW','KY','KZ','LA','LB','LC','LI','LK','LR','LS','LT','LU','LV','LY','MA','MC','MD','ME','MF','MG','MH','MK','ML','MM','MN','MO','MP','MQ','MR','MS','MT','MU','MV','MW','MX','MY','MZ','NA','NC','NE','NF','NG','NI','NL','NO','NP','NR','NU','NZ','OM','PA','PE','PF','PG','PH','PK','PL','PM','PN','PR','PS','PT','PW','PY','QA','RE','RO','RS','RU','RW','SA','SB','SC','SD','SE','SG','SH','SI','SJ','SK','SL','SM','SN','SO','SR','SS','ST','SV','SX','SY','SZ','TC','TD','TF','TG','TH','TJ','TK','TL','TM','TN','TO','TR','TT','TV','TW','TZ','UA','UG','UM','US','UY','UZ','VA','VC','VE','VG','VI','VN','VU','WF','WS','YE','YT','ZA','ZM','ZW']))
     or payload->>'privacy_accepted' is distinct from 'true'
     or payload->>'privacy_version' is distinct from 'onboarding-2026-12-14'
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
  if jsonb_typeof(documents) is distinct from 'array' or jsonb_array_length(documents) > 6 then raise exception 'Invalid document list'; end if;
  if applicant_role = 'learner' and jsonb_array_length(documents) <> 0 then raise exception 'Learner documents are not requested'; end if;
  if applicant_role = 'tutor' and (
    (select count(*) from jsonb_array_elements(documents) d where d->>'slot' in ('cv','identity','introduction')) <> 3
    or (select count(distinct d->>'slot') from jsonb_array_elements(documents) d) <> jsonb_array_length(documents)
  ) then raise exception 'One CV, one identity document and one introduction video are required'; end if;
  -- Serialise attempts from the same user and role; duplicate submissions are idempotent.
  perform pg_advisory_xact_lock(hashtextextended(caller::text || ':' || applicant_role, 0));
  select * into application from public.onboarding_submissions a where a.user_id = caller and a.role = applicant_role for update;
  if found and application.status <> 'draft' then
    if application.status = 'submitted' then return jsonb_build_object('id',application.id,'status','submitted','role',applicant_role); end if;
    raise exception 'This application has already been reviewed or withdrawn';
  end if;
  if application.id is null then
    insert into public.onboarding_submissions(user_id,role,email,profile,privacy_version)
    values(caller,applicant_role,verified_email,'{}','onboarding-2026-12-14') returning * into application;
  end if;
  update public.onboarding_submissions set
    email = verified_email, privacy_version = 'onboarding-2026-12-14', consent_recorded_at = now(),
    profile = jsonb_build_object('contact_name',trim(payload->>'contact_name'),'phone',payload->>'phone','country',payload->>'country',
      'learner_name',case when applicant_role='learner' then trim(payload->>'learner_name') else null end,
      'learner_age',case when applicant_role='learner' then learner_age else null end,
      'guardian',case when applicant_role='learner' then guardian else false end,
      'guardian_consent',case when applicant_role='learner' and guardian then true else false end,
      'adult_applicant',applicant_role='tutor')
  where id=application.id;
  delete from public.onboarding_documents where submission_id=application.id;
  for item in select * from jsonb_array_elements(documents) loop
    doc_slot := item->>'slot'; mime := item->>'mime'; doc_type := item->>'document_type';
    if coalesce(item->>'bytes','') !~ '^[0-9]{1,9}$' then raise exception 'Invalid document size'; end if;
    byte_count := (item->>'bytes')::bigint;
    if doc_slot is null or doc_slot not in ('cv','identity','introduction','certificate-1','certificate-2','certificate-3') then raise exception 'Invalid document slot'; end if;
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

create function public.submit_onboarding(application_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare application public.onboarding_submissions; doc public.onboarding_documents; object_metadata jsonb;
begin
  select * into application from public.onboarding_submissions where id=application_id and user_id=auth.uid() for update;
  if application.id is null then raise exception 'Application unavailable' using errcode='42501'; end if;
  if not exists(select 1 from auth.users where id=auth.uid() and email_confirmed_at is not null) then raise exception 'Verified account required' using errcode='42501'; end if;
  if application.status='submitted' then return jsonb_build_object('id',application.id,'role',application.role,'status','submitted'); end if;
  if application.status<>'draft' then raise exception 'Application is closed'; end if;
  for doc in select * from public.onboarding_documents where submission_id=application.id loop
    select metadata into object_metadata from storage.objects where bucket_id='onboarding-private' and name=doc.path;
    if object_metadata is null or coalesce(object_metadata->>'size','') !~ '^[0-9]{1,9}$' then raise exception 'An upload is missing'; end if;
    if (object_metadata->>'size')::bigint <> doc.bytes or object_metadata->>'mimetype' is distinct from doc.mime then raise exception 'An upload does not match its declared file'; end if;
  end loop;
  update public.onboarding_submissions set status='submitted',submitted_at=now() where id=application.id;
  return jsonb_build_object('id',application.id,'role',application.role,'status','submitted');
end; $$;

-- Evaluated for storage policies; it cannot read anyone else's profile.
create function public.onboarding_object_access(object_name text, draft_only boolean) returns boolean
language sql stable security definer set search_path = '' as $$
 select exists (
   select 1 from public.onboarding_documents d join public.onboarding_submissions a on a.id=d.submission_id
   where d.path=object_name and a.user_id=auth.uid() and (not draft_only or a.status='draft')
 );
$$;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('onboarding-private','onboarding-private',false,52428800,array['application/pdf','image/jpeg','image/png','video/mp4','video/webm','video/quicktime']);
-- Restrictive policies protect this bucket even if another bucket has permissive policies.
create policy onboarding_storage_boundary_read on storage.objects as restrictive for select to public
  using(bucket_id<>'onboarding-private' or public.onboarding_object_access(name,false));
create policy onboarding_storage_boundary_insert on storage.objects as restrictive for insert to public
  with check(bucket_id<>'onboarding-private' or public.onboarding_object_access(name,true));
create policy onboarding_storage_boundary_update on storage.objects as restrictive for update to public
  using(bucket_id<>'onboarding-private' or public.onboarding_object_access(name,true))
  with check(bucket_id<>'onboarding-private' or public.onboarding_object_access(name,true));
create policy onboarding_storage_boundary_delete on storage.objects as restrictive for delete to public
  using(bucket_id<>'onboarding-private' or public.onboarding_object_access(name,true));
create policy onboarding_storage_read on storage.objects for select to authenticated using(bucket_id='onboarding-private' and public.onboarding_object_access(name,false));
create policy onboarding_storage_insert on storage.objects for insert to authenticated with check(bucket_id='onboarding-private' and public.onboarding_object_access(name,true));
create policy onboarding_storage_update on storage.objects for update to authenticated using(bucket_id='onboarding-private' and public.onboarding_object_access(name,true)) with check(bucket_id='onboarding-private' and public.onboarding_object_access(name,true));
create policy onboarding_storage_delete on storage.objects for delete to authenticated using(bucket_id='onboarding-private' and public.onboarding_object_access(name,true));

create function public.expired_onboarding() returns table(id uuid,user_id uuid)
language sql stable security definer set search_path = '' as $$
 select a.id,a.user_id from public.onboarding_submissions a
 where (a.status='draft' and a.created_at<now()-interval '7 days')
    or (a.status='rejected' and a.decision_at<now()-interval '3 months')
    or (a.status='withdrawn' and a.withdrawn_at<now())
 order by a.created_at limit 50;
$$;
create function public.delete_expired_onboarding(application_id uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
 delete from public.onboarding_submissions a where a.id=application_id and (
    (a.status='draft' and a.created_at<now()-interval '7 days')
    or (a.status='rejected' and a.decision_at<now()-interval '3 months')
    or (a.status='withdrawn' and a.withdrawn_at<now())
 );
 return found;
end; $$;
revoke all on function public.prepare_onboarding(jsonb,jsonb),public.submit_onboarding(uuid),public.onboarding_object_access(text,boolean),public.expired_onboarding(),public.delete_expired_onboarding(uuid) from public;
grant execute on function public.prepare_onboarding(jsonb,jsonb),public.submit_onboarding(uuid),public.onboarding_object_access(text,boolean) to authenticated;
grant execute on function public.onboarding_object_access(text,boolean) to anon;
grant execute on function public.expired_onboarding(),public.delete_expired_onboarding(uuid) to service_role;
commit;
