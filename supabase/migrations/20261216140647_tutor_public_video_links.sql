-- New applications save a Public video link; cached clients may finish the
-- previous upload flow. Existing records, video objects and bucket limits remain.
begin;
create or replace function onboarding_internal.prepare_onboarding(profile jsonb, documents jsonb default '[]'::jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  payload jsonb := profile;
  caller uuid := auth.uid(); verified_email text; application public.onboarding_submissions;
  applicant_role text := payload->>'role'; guardian boolean; learner_age integer;
  item jsonb; doc_slot text; mime text; byte_count bigint; doc_type text; planned jsonb := '[]'::jsonb;
  notice_version text := payload->>'privacy_version';
  link_application boolean := notice_version = 'onboarding-2026-12-16';
  video_url text;
begin
  select email into verified_email from auth.users where id = caller and email_confirmed_at is not null;
  if caller is null or verified_email is null then raise exception 'Verified account required' using errcode='42501'; end if;
  if jsonb_typeof(payload) <> 'object' or applicant_role not in ('learner','tutor') or applicant_role is null then raise exception 'Invalid application'; end if;
  if length(trim(coalesce(payload->>'contact_name',''))) not between 1 and 120
     or coalesce(payload->>'phone','') !~ '^\+[1-9][0-9]{6,14}$'
     or not (coalesce(payload->>'country','') = any (ARRAY['AD','AE','AF','AG','AI','AL','AM','AO','AQ','AR','AS','AT','AU','AW','AX','AZ','BA','BB','BD','BE','BF','BG','BH','BI','BJ','BL','BM','BN','BO','BQ','BR','BS','BT','BV','BW','BY','BZ','CA','CC','CD','CF','CG','CH','CI','CK','CL','CM','CN','CO','CR','CU','CV','CW','CX','CY','CZ','DE','DJ','DK','DM','DO','DZ','EC','EE','EG','EH','ER','ES','ET','FI','FJ','FK','FM','FO','FR','GA','GB','GD','GE','GF','GG','GH','GI','GL','GM','GN','GP','GQ','GR','GS','GT','GU','GW','GY','HK','HM','HN','HR','HT','HU','ID','IE','IL','IM','IN','IO','IQ','IR','IS','IT','JE','JM','JO','JP','KE','KG','KH','KI','KM','KN','KP','KR','KW','KY','KZ','LA','LB','LC','LI','LK','LR','LS','LT','LU','LV','LY','MA','MC','MD','ME','MF','MG','MH','MK','ML','MM','MN','MO','MP','MQ','MR','MS','MT','MU','MV','MW','MX','MY','MZ','NA','NC','NE','NF','NG','NI','NL','NO','NP','NR','NU','NZ','OM','PA','PE','PF','PG','PH','PK','PL','PM','PN','PR','PS','PT','PW','PY','QA','RE','RO','RS','RU','RW','SA','SB','SC','SD','SE','SG','SH','SI','SJ','SK','SL','SM','SN','SO','SR','SS','ST','SV','SX','SY','SZ','TC','TD','TF','TG','TH','TJ','TK','TL','TM','TN','TO','TR','TT','TV','TW','TZ','UA','UG','UM','US','UY','UZ','VA','VC','VE','VG','VI','VN','VU','WF','WS','YE','YT','ZA','ZM','ZW']))
     or payload->>'privacy_accepted' is distinct from 'true'
     or coalesce(notice_version,'') not in ('onboarding-2026-12-14','onboarding-2026-12-16')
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

-- CREATE OR REPLACE retains ownership and ACLs; restate intended access so the
-- private implementation remains unavailable to anonymous and service clients.
revoke all on function onboarding_internal.prepare_onboarding(jsonb,jsonb) from public,anon,authenticated,service_role;
grant execute on function onboarding_internal.prepare_onboarding(jsonb,jsonb) to authenticated;
commit;
