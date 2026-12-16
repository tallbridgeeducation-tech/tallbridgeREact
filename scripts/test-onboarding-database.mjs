import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';
const db = new PGlite();
let checks = 0;
const check = (value, message) => { assert.ok(value, message); checks++; };
const owner = '00000000-0000-0000-0000-000000000001';
const other = '00000000-0000-0000-0000-000000000002';
const unverified = '00000000-0000-0000-0000-000000000003';
const linkOwner = '00000000-0000-0000-0000-000000000004';
async function actor(id, role = 'authenticated') {
  await db.exec('reset role');
  await db.query("select set_config('request.jwt.claim.sub',$1,false)", [id || '']);
  await db.exec(`set role ${role}`);
}
async function prepare(profile, documents = []) {
  const result = await db.query('select public.prepare_onboarding($1::jsonb,$2::jsonb) as result', [JSON.stringify(profile), JSON.stringify(documents)]);
  return result.rows[0].result;
}
async function denied(operation, expected) {
  await assert.rejects(operation, error => expected.test(error.message)); checks++;
}
const learner = { role:'learner', contact_name:'Test Parent', phone:'+2348000000000', country:'NG', learner_name:'Test Learner', learner_age:9, guardian:true, guardian_consent:true, privacy_accepted:true, privacy_version:'onboarding-2026-12-14' };
const tutor = { role:'tutor', contact_name:'Test Tutor', phone:'+2348000000000', country:'NG', adult_applicant:true, privacy_accepted:true, privacy_version:'onboarding-2026-12-14' };
const documents = [
  {slot:'cv',mime:'application/pdf',bytes:16,document_type:'CV'},
  {slot:'identity',mime:'image/png',bytes:16,document_type:'Passport'},
  {slot:'introduction',mime:'video/mp4',bytes:16,document_type:'Introduction video'},
  ...['TEFL','IELTS','Bachelor’s degree'].map((type,index)=>({slot:`certificate-${index+1}`,mime:'application/pdf',bytes:16,document_type:type})),
];
try {
  // A small local PostgreSQL fixture represents the Supabase-owned schemas.
  await db.exec(`create role anon; create role authenticated; create role service_role bypassrls;
    create schema auth; create schema storage;
    create table auth.users(id uuid primary key,email text,email_confirmed_at timestamptz);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
    create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
    create table storage.objects(id uuid primary key default gen_random_uuid(),bucket_id text,name text,metadata jsonb,unique(bucket_id,name));
    alter table storage.objects enable row level security;
    grant usage on schema auth,storage,public to anon,authenticated,service_role;
    grant select,insert,update,delete on storage.objects to anon,authenticated,service_role;
    grant execute on function auth.uid() to anon,authenticated,service_role;
    create policy legacy_permissive on storage.objects for all to public using(true) with check(true);
    alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;`);
  for (const name of (await readdir('supabase/migrations')).filter(name => name.endsWith('.sql')).sort()) {
    await db.exec(await readFile(`supabase/migrations/${name}`,'utf8'));
  }
  checks++;
  const functions = (await db.query(`select n.nspname,p.proname,p.prosecdef,
    has_function_privilege('anon',p.oid,'EXECUTE') as anonymous,
    has_function_privilege('authenticated',p.oid,'EXECUTE') as applicant,
    has_function_privilege('service_role',p.oid,'EXECUTE') as server
    from pg_proc p join pg_namespace n on n.oid=p.pronamespace
    where n.nspname in ('public','onboarding_internal')
      and p.proname in ('prepare_onboarding','submit_onboarding','onboarding_object_access','expired_onboarding','delete_expired_onboarding')`)).rows;
  for (const fn of functions.filter(fn => fn.nspname === 'public')) {
    const serverOnly = ['expired_onboarding','delete_expired_onboarding'].includes(fn.proname);
    check(!fn.prosecdef && !fn.anonymous && fn.applicant === !serverOnly && fn.server === serverOnly,
      `Public ${fn.proname} has only its intended callers despite broad default grants`);
  }
  for (const fn of functions.filter(fn => fn.nspname === 'onboarding_internal')) {
    check(fn.prosecdef && fn.applicant && !fn.server && fn.anonymous === (fn.proname === 'onboarding_object_access'),
      `Internal ${fn.proname} has explicit function privileges`);
  }
  check(functions.filter(fn => fn.nspname === 'public').length === 4 && functions.filter(fn => fn.nspname === 'onboarding_internal').length === 3,
    'Privileged implementations are outside the public API schema');
  await db.query("insert into auth.users values($1,'parent@example.test',now()),($2,'other@example.test',now()),($3,'unverified@example.test',null),($4,'link-applicant@example.test',now())",[owner,other,unverified,linkOwner]);
  const bucket = (await db.query("select * from storage.buckets where id='onboarding-private'")).rows[0];
  check(bucket.public === false && Number(bucket.file_size_limit) === 50*1024*1024, 'Private bucket and size limit');
  await actor(unverified);
  await denied(()=>prepare(learner), /Verified account required/);
  await actor(null,'anon');
  await denied(()=>prepare(learner), /permission denied/);
  await denied(()=>db.query('select public.expired_onboarding()'), /permission denied/);
  await denied(()=>db.query('select public.delete_expired_onboarding($1)',[owner]), /permission denied/);
  check((await db.query("select onboarding_internal.onboarding_object_access('not-an-object',false) as allowed")).rows[0].allowed === false,
    'The private Storage helper denies anonymous access');
  await actor(owner);
  await denied(()=>prepare({...learner,guardian:false}), /Guardian required/);
  await denied(()=>prepare({...learner,guardian_consent:false}), /Guardian permission required/);
  await denied(()=>prepare({...learner,learner_age:0}), /Invalid learner age/);
  await denied(()=>prepare({...learner,privacy_accepted:false}), /privacy acknowledgement/);
  await denied(()=>prepare({...learner,country:'XX'}), /Invalid contact details/);
  await denied(()=>prepare(learner,[documents[0]]), /Learner documents are not requested/);
  const enrolled = await prepare(learner);
  check(enrolled.status === 'draft' && enrolled.uploads.length === 0, 'Learner draft has no documents');
  const saved = (await db.query('select profile from public.onboarding_submissions where id=$1',[enrolled.id])).rows[0];
  check(saved.profile.learner_name === 'Test Learner' && saved.profile.contact_name === 'Test Parent', 'Learner and guardian names remain distinct');
  await denied(()=>db.query("update public.onboarding_submissions set status='accepted' where id=$1",[enrolled.id]), /permission denied/);
  const submittedLearner = (await db.query('select public.submit_onboarding($1) as result',[enrolled.id])).rows[0].result;
  check(submittedLearner.status === 'submitted', 'Learner registration submits');
  await denied(()=>prepare({...tutor,adult_applicant:false},documents), /Adult applicant/);
  await denied(()=>prepare(tutor,documents.slice(1)), /One CV/);
  await denied(()=>prepare(tutor,[...documents,{slot:'certificate-4',mime:'application/pdf',bytes:16,document_type:'TEFL'}]), /Invalid document list/);
  await denied(()=>prepare(tutor,[...documents.slice(0,3),{...documents[3],slot:'identity'}]), /One CV/);
  await denied(()=>prepare(tutor,[{...documents[0],bytes:6*1024*1024},...documents.slice(1)]), /File size limit/);
  await denied(()=>prepare(tutor,[{...documents[0],mime:'text/html'},...documents.slice(1)]), /CV must be PDF/);
  const application = await prepare(tutor,documents);
  check(application.uploads.length === 6 && application.uploads.every(p=>p.path.startsWith(`${owner}/${application.id}/`)), 'Six bounded private document slots');
  const repeated = await prepare(tutor,documents);
  check(repeated.id === application.id, 'Retry uses the same application');
  await denied(()=>db.query('select public.submit_onboarding($1)',[application.id]), /upload is missing/);
  await actor(other);
  check((await db.query('select * from public.onboarding_submissions')).rows.length === 0, 'Other users cannot read applicant records');
  check((await db.query('select * from public.onboarding_documents')).rows.length === 0, 'Other users cannot read document manifests');
  await denied(()=>db.query('select public.submit_onboarding($1)',[application.id]), /Application unavailable/);
  await denied(()=>db.query("insert into storage.objects(bucket_id,name,metadata) values('onboarding-private',$1,'{}')",[application.uploads[0].path]), /row-level security/);
  await actor(owner);
  for (const plan of application.uploads) {
    const doc=documents.find(d=>d.slot===plan.slot);
    await db.query("insert into storage.objects(bucket_id,name,metadata) values('onboarding-private',$1,$2::jsonb)",[plan.path,JSON.stringify({size:doc.bytes,mimetype:doc.mime})]);
  }
  check((await db.query("select * from storage.objects where bucket_id='onboarding-private'")).rows.length === 6, 'Owner can upload the planned files');
  await db.query("update storage.objects set metadata='{}' where name=$1",[application.uploads[0].path]);
  await denied(()=>db.query('select public.submit_onboarding($1)',[application.id]), /upload is missing/);
  await db.query("update storage.objects set metadata=$1::jsonb where name=$2",[JSON.stringify({size:16,mimetype:'application/pdf'}),application.uploads[0].path]);
  const submitted = (await db.query('select public.submit_onboarding($1) as result',[application.id])).rows[0].result;
  check(submitted.status === 'submitted', 'Completed uploads can be finalised');
  check((await prepare(tutor,documents)).status === 'submitted', 'Repeated submission is idempotent');
  const changed = await db.query("update storage.objects set metadata='{}' where name=$1 returning id",[application.uploads[0].path]);
  check(changed.rows.length === 0, 'Submitted documents cannot be replaced by the applicant');
  await actor(null,'anon');
  check((await db.query("select * from storage.objects where bucket_id='onboarding-private'")).rows.length === 0, 'Anonymous access remains denied despite a permissive legacy policy');
  await actor(other);
  check((await db.query("select * from storage.objects where bucket_id='onboarding-private'")).rows.length === 0, 'Cross-account document access remains denied');
  await denied(()=>db.query('select public.expired_onboarding()'), /permission denied/);
  await denied(()=>db.query('select public.delete_expired_onboarding($1)',[application.id]), /permission denied/);
  await actor(null,'service_role');
  await db.query("update public.onboarding_submissions set status='rejected',decision_at=now()-interval '2 months' where id=$1",[application.id]);
  check((await db.query('select * from public.expired_onboarding()')).rows.length === 0, 'Retention does not delete within three calendar months');
  check((await db.query('select public.delete_expired_onboarding($1) as deleted',[application.id])).rows[0].deleted === false, 'Early deletion is blocked');
  await db.query("update public.onboarding_submissions set decision_at=now()-interval '4 months' where id=$1",[application.id]);
  check((await db.query('select * from public.expired_onboarding()')).rows.some(r=>r.id===application.id), 'Unsuccessful applications expire after three months');
  // The scheduled job deletes blobs first; remove simulated blobs before metadata.
  await db.query("delete from storage.objects where name like $1",[`${owner}/${application.id}/%`]);
  check((await db.query('select public.delete_expired_onboarding($1) as deleted',[application.id])).rows[0].deleted, 'Expired application can be removed');
  check((await db.query('select * from public.onboarding_documents where submission_id=$1',[application.id])).rows.length === 0, 'Document metadata is removed with the application');
  // The new notice version uses a saved Public video link and five document
  // slots; the old flow above remains usable by already-open browser pages.
  await actor(linkOwner);
  const linkTutor = {...tutor,privacy_version:'onboarding-2026-12-16',introduction_video_url:'https://youtu.be/example-introduction',video_is_public:true};
  const linkDocuments = documents.filter(doc=>doc.slot!=='introduction');
  await denied(()=>prepare({...linkTutor,introduction_video_url:null},linkDocuments), /HTTPS introduction video link/);
  for(const url of ['http://youtu.be/example','https://user:password@example.com/video','https://localhost/video','https://127.0.0.1/video','https://example.com:444/video','https://example.com/a b','https://example.com/<video>','https://example.com/\\video','https://example.com/'+ 'a'.repeat(2048)]) {
    await denied(()=>prepare({...linkTutor,introduction_video_url:url},linkDocuments), /HTTPS introduction video link/);
  }
  await denied(()=>prepare({...linkTutor,video_is_public:false},linkDocuments), /Public video sharing declaration/);
  await denied(()=>prepare({...linkTutor,privacy_version:'unknown'},linkDocuments), /privacy acknowledgement/);
  await denied(()=>prepare(linkTutor,linkDocuments.slice(1)), /One CV and one identity/);
  await denied(()=>prepare(linkTutor,[...linkDocuments.slice(0,2),documents[2]]), /Invalid document slot/);
  await denied(()=>prepare(linkTutor,[...linkDocuments,{slot:'certificate-4',mime:'application/pdf',bytes:16,document_type:'TEFL'}]), /Invalid document list/);
  const linked = await prepare({...linkTutor,unrequested_data:'discard me'},linkDocuments);
  check(linked.uploads.length===5&&!linked.uploads.some(doc=>doc.slot==='introduction'), 'Link applications plan five private documents and no video upload');
  const linkRecord = (await db.query('select profile,privacy_version from public.onboarding_submissions where id=$1',[linked.id])).rows[0];
  check(linkRecord.privacy_version==='onboarding-2026-12-16'&&linkRecord.profile.introduction_video_url===linkTutor.introduction_video_url&&linkRecord.profile.video_is_public===true&&!linkRecord.profile.unrequested_data, 'Only the requested URL and public-sharing declaration are stored with the new privacy version');
  await denied(()=>db.query('select public.submit_onboarding($1)',[linked.id]), /upload is missing/);
  await actor(other);
  check((await db.query('select * from public.onboarding_submissions where id=$1',[linked.id])).rows.length===0, 'Another account cannot read the saved video link');
  await denied(()=>db.query('select public.submit_onboarding($1)',[linked.id]), /Application unavailable/);
  await actor(linkOwner);
  for(const plan of linked.uploads) {
    const doc=linkDocuments.find(doc=>doc.slot===plan.slot);
    await db.query("insert into storage.objects(bucket_id,name,metadata) values('onboarding-private',$1,$2::jsonb)",[plan.path,JSON.stringify({size:doc.bytes,mimetype:doc.mime})]);
  }
  check((await db.query('select public.submit_onboarding($1) as result',[linked.id])).rows[0].result.status==='submitted', 'The new link application finalises after all private documents exist');
  check((await prepare(linkTutor,linkDocuments)).id===linked.id, 'A repeated link application returns the submitted record');
  await denied(()=>db.query("update public.onboarding_submissions set profile='{}' where id=$1",[linked.id]), /permission denied/);
  const newLearner=await prepare({...learner,privacy_version:'onboarding-2026-12-16',introduction_video_url:'ignored',video_is_public:true});
  const newLearnerRecord=(await db.query('select profile,privacy_version from public.onboarding_submissions where id=$1',[newLearner.id])).rows[0];
  check(newLearner.uploads.length===0&&newLearnerRecord.privacy_version==='onboarding-2026-12-16'&&!newLearnerRecord.profile.introduction_video_url, 'Learners use the new notice without collecting video information or documents');
  await db.exec('reset role; alter table auth.users add column created_at timestamptz, add column updated_at timestamptz;');
  const smoke = await db.exec(await readFile('scripts/onboarding-hosted-smoke.sql','utf8'));
  check(smoke.at(-1).rows[0].result.synthetic_checks==='passed'&&smoke.at(-1).rows[0].result.fixtures_rolled_back===true, 'The administrator smoke script passes and rolls back all its synthetic rows');
  console.log(`Passed ${checks} local PostgreSQL migration, validation, RLS, upload and retention checks.`);
} catch(error) {
  console.error(error.message); process.exitCode=1;
} finally { await db.close(); }
