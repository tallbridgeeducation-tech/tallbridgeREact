import assert from 'node:assert/strict';
import { APPLICATION_INBOX, ATTACHMENT_BATCH_BYTES, DOCUMENT_LINK_SECONDS, notificationConfig, attachmentBatches, deliverTutorNotifications } from '../server/onboarding-notifications.js';
import { handleTutorNotification } from '../server/onboarding-notification-handler.js';
const id='00000000-0000-0000-0000-000000000099';
const owner='00000000-0000-0000-0000-000000000001';
const token='00000000-0000-0000-0000-000000000042';
const env={SUPABASE_URL:'https://project.supabase.co',SUPABASE_SERVICE_ROLE_KEY:'test-server-key',BREVO_API_KEY:'test-provider-key',ONBOARDING_WEBHOOK_SECRET:'test-webhook-secret'};
const config=notificationConfig(env);
let checks=0;
const check=(condition,message)=>{assert.ok(condition,message);checks++};
const job=()=>({application_id:id,lease_token:token,next_part:0,total_parts:null,
  application:{user_id:owner,role:'tutor',status:'submitted',email:'verified@example.test',privacy_version:'onboarding-2026-12-16-notifications',submitted_at:'2026-12-16T12:00:00Z',
    profile:{contact_name:'Example Tutor',phone:'+2348000000000',country:'NG',adult_applicant:true,introduction_video_url:'https://youtu.be/example',video_is_public:true,email:'untrusted@example.test'}},
  documents:[['cv','application/pdf','CV'],['certificate-1','application/pdf','TEFL'],['certificate-2','application/pdf','IELTS'],['certificate-3','application/pdf','Bachelor’s degree'],['identity','image/png','Passport']]
    .map(([slot,mime,document_type])=>({slot,mime,document_type,bytes:5*1024*1024,path:`${owner}/${id}/${slot}`}))});
function fixture(value=job()){
  const state={job:value,leased:false,completed:false,calls:[],emails:[],signings:[],storageError:false,checkpointError:false,failPart:null};
  const client={rpc:async(name,args)=>{
    state.calls.push([name,args]);
    if(name==='claim_tutor_notification'){
      if(state.completed||state.leased)return {data:null,error:null};
      state.leased=true;return {data:structuredClone(state.job),error:null};
    }
    if(name==='checkpoint_tutor_notification'){
      if(state.checkpointError)return {data:null,error:{message:'offline'}};
      assert.equal(args.part_index,state.job.next_part);assert.equal(args.claim_token,token);
      state.job.next_part++;state.job.total_parts=args.part_count;
      if(state.job.next_part===args.part_count){state.completed=true;state.leased=false}
      return {data:true,error:null};
    }
    if(name==='release_tutor_notification'){state.leased=false;return {data:true,error:null}}
    throw Error('Unexpected RPC');
  },storage:{from(bucket){assert.equal(bucket,'onboarding-private');return {createSignedUrl:async(path,seconds,options)=>{
    state.signings.push({path,seconds,options});
    return state.storageError?{error:{message:'offline'}}:{data:{signedUrl:`${config.supabaseUrl}/storage/v1/object/sign/onboarding-private/${path}?token=synthetic&download=${options.download}`},error:null};
  }}}}};
  const fetchImpl=async(url,options)=>{
    assert.equal(url,'https://api.brevo.com/v3/smtp/email');assert.equal(options.headers['api-key'],env.BREVO_API_KEY);
    const payload=JSON.parse(options.body);state.emails.push(payload);
    if(state.failPart===state.job.next_part)return Response.json({code:'service_unavailable'},{status:503});
    return Response.json({messageId:`message-${state.job.next_part}`},{status:201});
  };
  return {state,client,fetchImpl};
}
check(notificationConfig({})===null,'Missing email setup fails closed');
check(config.recipient===APPLICATION_INBOX&&config.recipient==='tallbridgeeducation@gmail.com','The recipient is the owner-authorised recruitment inbox');
check(notificationConfig({...env,SUPABASE_URL:'http://project.supabase.co'})===null,'Server storage URLs require HTTPS');
check(attachmentBatches(job().documents).length===3,'Five maximum-sized files are split into three bounded emails');
check(attachmentBatches(job().documents).every(batch=>batch.reduce((sum,doc)=>sum+doc.bytes,0)<=ATTACHMENT_BATCH_BYTES),'Each attachment batch leaves room for encoding and message content');
let f=fixture();
let result=await deliverTutorNotifications(f.client,config,{applicationId:id,fetchImpl:f.fetchImpl});
check(result.sent===1&&result.failed===0&&f.state.emails.length===3&&f.state.completed,'All numbered parts complete one notification');
check(f.state.emails.flatMap(mail=>mail.attachment).length===5,'All five documents are attached across the email parts');
check(f.state.emails.every(mail=>mail.to[0].email===APPLICATION_INBOX&&mail.replyTo.email==='verified@example.test'&&mail.textContent.includes('Verified email: verified@example.test')),'Recipient, Reply-To and displayed email use fixed staff configuration and the stored verified address');
check(f.state.emails.every(mail=>mail.textContent.includes('WAT')&&mail.textContent.includes('24 hours')&&mail.htmlContent.includes('three months')),'Emails show the time zone, link expiry and email-copy retention');
check(f.state.emails.every(mail=>mail.textContent.includes('https://youtu.be/example')&&mail.textContent.includes('Passport')&&mail.textContent.includes('TEFL')),'Video, identity type and qualifications appear in every part');
check(f.state.signings.length===5&&f.state.signings.every(item=>item.seconds===DOCUMENT_LINK_SECONDS&&item.options.download.includes('.')),'Every private document receives a 24-hour link with a useful filename');
check(new Set(f.state.emails.map(mail=>mail.headers.IdempotencyKey)).size===3,'Each numbered part has a stable separate idempotency key');
const sent=f.state.emails.length;await deliverTutorNotifications(f.client,config,{applicationId:id,fetchImpl:f.fetchImpl});
check(f.state.emails.length===sent,'A completed notification is not resent');
f=fixture();f.state.failPart=1;
result=await deliverTutorNotifications(f.client,config,{applicationId:id,fetchImpl:f.fetchImpl});
check(result.failed===1&&f.state.job.next_part===1&&!f.state.completed,'A later provider failure preserves the acknowledged first part');
f.state.failPart=null;f.state.emails=[];
await deliverTutorNotifications(f.client,config,{applicationId:id,fetchImpl:f.fetchImpl});
check(f.state.emails.length===2&&f.state.emails[0].subject.includes('(2/3)')&&f.state.completed,'Retry resumes at the unsent part');
f=fixture();f.state.storageError=true;
await deliverTutorNotifications(f.client,config,{applicationId:id,fetchImpl:f.fetchImpl});
check(!f.state.emails.length&&f.state.calls.at(-1)[1].failure_code==='storage_error','A failed private link prevents incomplete email delivery and releases the job for retry');
f=fixture();f.state.job.documents[0].path=`${owner}/another-application/cv`;
await deliverTutorNotifications(f.client,config,{applicationId:id,fetchImpl:f.fetchImpl});
check(!f.state.emails.length&&!f.state.signings.length&&f.state.calls.at(-1)[1].failure_code==='invalid_job','A manifest cannot point to another application’s documents');
f=fixture();f.state.job.application.role='learner';
await deliverTutorNotifications(f.client,config,{applicationId:id,fetchImpl:f.fetchImpl});
check(!f.state.emails.length,'Learner registrations are not forwarded to the tutor inbox');
f=fixture();f.state.job.application.profile.contact_name='<img src=x onerror=alert(1)>\r\nInjected';
f.state.job.application.profile.introduction_video_url='javascript:alert(1)';
await deliverTutorNotifications(f.client,config,{applicationId:id,fetchImpl:f.fetchImpl});
check(!f.state.emails[0].htmlContent.includes('<img')&&!f.state.emails[0].htmlContent.includes('javascript:')&&!/[\r\n]/.test(f.state.emails[0].subject),'Applicant text cannot inject HTML, executable links or header lines');
f=fixture();f.state.checkpointError=true;
await deliverTutorNotifications(f.client,config,{applicationId:id,fetchImpl:f.fetchImpl});
check(!f.state.completed&&f.state.calls.at(-1)[1].failure_code==='checkpoint_error','Provider acceptance is not recorded as complete if its database checkpoint fails');
f=fixture();
await deliverTutorNotifications(f.client,config,{applicationId:id,fetchImpl:async()=>Response.json({code:'duplicate_parameter',message:'Idempotency key has already been processed'},{status:400})});
check(f.state.completed,'A provider-confirmed idempotency duplicate can finish its existing checkpoint');
f=fixture();f.state.job.documents.push({slot:'introduction',mime:'video/mp4',document_type:'Introduction video',bytes:50*1024*1024,path:`${owner}/${id}/introduction`});
await deliverTutorNotifications(f.client,config,{applicationId:id,fetchImpl:f.fetchImpl});
check(f.state.completed&&f.state.emails.flatMap(mail=>mail.attachment).length===5&&f.state.emails.every(mail=>mail.textContent.includes('link only: too large')),'A cached large-video application still sends every document attachment and an explicit video download link');
let clients=0;f=fixture();
const dependencies={env,createClient:()=>{clients++;return f.client},fetchImpl:f.fetchImpl};
const request=(body,authorization=`Bearer ${env.ONBOARDING_WEBHOOK_SECRET}`)=>new Request('https://example.test/api/onboarding-notify',{method:'POST',headers:{'Content-Type':'application/json',authorization},body:JSON.stringify(body)});
let response=await handleTutorNotification(request({application_id:id},'Bearer incorrect'),dependencies);
check(response.status===401&&clients===0,'Unauthorised webhooks never access the database');
response=await handleTutorNotification(request({application_id:'bad'}),dependencies);
check(response.status===400&&clients===0,'Invalid application references are rejected before database access');
response=await handleTutorNotification(request({application_id:id}),{...dependencies,env:{}});
check(response.status===503&&clients===0,'An unconfigured endpoint sends no email');
response=await handleTutorNotification(request({application_id:id,to:'someone-else@example.test',email:'spoof@example.test'}),dependencies);
check(response.status===200&&f.state.emails.every(mail=>mail.to[0].email===APPLICATION_INBOX&&mail.replyTo.email==='verified@example.test'),'Webhook callers cannot replace the recipient or applicant email');
check(response.headers.get('cache-control')==='no-store','Notification responses are not cached');
console.log(`Passed ${checks} notification email, attachment, privacy, webhook and retry checks.`);
