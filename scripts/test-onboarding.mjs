import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {createRequire} from 'node:module';
import {JSDOM} from 'jsdom';
import {purgeExpiredOnboarding} from '../server/onboarding-retention.js';
const {build}=createRequire(import.meta.resolve('vite'))('esbuild');
const scratch=await mkdtemp(path.join(tmpdir(),'onboarding-'));
const fixture=path.resolve('tests/onboarding/supabase.mjs');
await build({stdin:{contents:`export {default as App} from './src/app/App';export * from './src/app/i18n/LanguageProvider';export * from './src/app/onboarding/model';export * from './src/app/onboarding/service';export * as React from 'react';export {createRoot} from 'react-dom/client';export {BrowserRouter} from 'react-router';export {state,reset,verifiedUser} from './tests/onboarding/supabase.mjs';`,resolveDir:process.cwd(),loader:'tsx'},bundle:true,jsx:'automatic',format:'esm',platform:'browser',outfile:path.join(scratch,'app.mjs'),loader:{'.css':'empty','.png':'dataurl'},alias:{'@supabase/supabase-js':fixture,'@vercel/speed-insights':path.resolve('tests/fixtures/speed-insights.mjs')},define:{'import.meta.env':JSON.stringify({VITE_ONBOARDING_ENABLED:'true'}),'process.env.NODE_ENV':'"development"'}});
const dom=new JSDOM('<html><head><title>Test</title></head><body><div id="root"></div></body></html>',{url:'https://example.test/',pretendToBeVisual:true});
for(const key of ['window','document','navigator','HTMLElement','HTMLDialogElement','Node','localStorage','MutationObserver','File'])Object.defineProperty(globalThis,key,{value:dom.window[key],configurable:true});
globalThis.IS_REACT_ACT_ENVIRONMENT=true;
globalThis.MessageChannel=class{port1={onmessage:null};port2={postMessage:()=>setTimeout(()=>this.port1.onmessage?.(),0)}};
globalThis.requestAnimationFrame=window.requestAnimationFrame.bind(window);globalThis.cancelAnimationFrame=window.cancelAnimationFrame.bind(window);
window.matchMedia=()=>({matches:false,addEventListener(){},removeEventListener(){}});window.scrollTo=()=>{};HTMLElement.prototype.scrollIntoView=()=>{};window.HTMLMediaElement.prototype.play=()=>Promise.resolve();window.HTMLMediaElement.prototype.pause=()=>{};
HTMLDialogElement.prototype.showModal=function(){this.open=true};HTMLDialogElement.prototype.close=function(){this.open=false};
const app=await import(pathToFileURL(path.join(scratch,'app.mjs')));
const {React,createRoot,BrowserRouter,LanguageProvider,App,state,reset,verifiedUser,emptyDetails,emptyFiles,validateDetails,validateFiles,fileError,submitOnboarding}=app;
const {act}=React;let root;let checks=0;
const check=(value,message)=>{assert.ok(value,message);checks++};
const pdf=()=>new File(['%PDF-test-data'],'test.pdf',{type:'application/pdf'});
const picture=()=>new File(['image'],'identity.png',{type:'image/png'});
const video=()=>new File(['video'],'introduction.mp4',{type:'video/mp4'});
async function mount(url,{authenticated=false}={}){if(root)await act(async()=>root.unmount());reset();if(authenticated)state.user=verifiedUser();localStorage.clear();window.history.replaceState(null,'',url);root=createRoot(document.getElementById('root'));await act(async()=>root.render(React.createElement(React.StrictMode,null,React.createElement(BrowserRouter,null,React.createElement(LanguageProvider,null,React.createElement(App))))));}
async function click(node){assert.ok(node);await act(async()=>node.click())}
async function input(id,value){const node=document.getElementById(id);assert.ok(node,`Field ${id}`);const setter=Object.getOwnPropertyDescriptor(node instanceof window.HTMLSelectElement?window.HTMLSelectElement.prototype:window.HTMLInputElement.prototype,'value').set;await act(async()=>{setter.call(node,value);node.dispatchEvent(new window.Event(node.tagName==='SELECT'?'change':'input',{bubbles:true}))})}
async function upload(id,file){const node=document.getElementById(id);assert.ok(node);Object.defineProperty(node,'files',{value:[file],configurable:true});await act(async()=>node.dispatchEvent(new window.Event('change',{bubbles:true})))}
async function submit(){await act(async()=>document.querySelector('.onboarding-form').dispatchEvent(new window.Event('submit',{bubbles:true,cancelable:true})))}
async function contacts(){await input('contactName','Test Adult');await input('email','adult@example.test');await input('phone','+2348000000000');await input('country','NG')}
try{
  const invalid=validateDetails(emptyDetails('learner'));check(!!invalid.learnerName&&!!invalid.learnerAge&&!!invalid.email,'Empty learner fields are rejected');
  const learner={...emptyDetails('learner'),contactName:'Test Adult',email:'adult@example.test',phone:'+2348000000000',country:'NG',learnerName:'Test Child',learnerAge:'9',registeringFor:'child',guardianConsent:true,privacyAccepted:true};
  check(!Object.keys(validateDetails(learner)).length,'Valid guardian registration');
  check(!!validateDetails({...learner,registeringFor:'self'}).registeringFor,'Under-18 self registration rejected');
  check(!!validateDetails({...learner,guardianConsent:false}).guardianConsent,'Guardian permission required');
  check(!!validateDetails({...learner,learnerAge:'9.5'}).learnerAge,'Fractional ages rejected');
  check(!!validateDetails({...learner,country:'XX'}).country,'Unsupported countries rejected');
  check(fileError(new File(['html'],'file.html',{type:'text/html'}),'document')!==null,'Unsupported file format rejected');
  check(fileError(new File(['pdf'],'file.html',{type:'application/pdf'}),'document')!==null,'Mismatched file extension rejected');
  check(fileError(new File([],'empty.pdf',{type:'application/pdf'}),'cv')!==null,'Empty document rejected');
  const oversize=new File(['x'],'large.pdf',{type:'application/pdf'});Object.defineProperty(oversize,'size',{value:6*1024*1024});check(fileError(oversize,'cv')!==null,'Oversized document rejected');
  const files={cv:pdf(),identity:picture(),introduction:video(),certificates:[{id:'a',type:'TEFL',file:pdf()},{id:'b',type:'IELTS',file:pdf()},{id:'c',type:'Bachelor’s degree',file:pdf()}]};
  check(!Object.keys(validateFiles(files)).length,'Three valid certificate rows');
  check(!!validateFiles({...files,certificates:[...files.certificates,{id:'d',type:'TOEFL',file:pdf()}]}).certificates,'Fourth certificate rejected by validation');
  check(!!validateFiles({...files,identity:null}).identity,'Identity document required');
  await mount('/auth?mode=signup');
  check(document.querySelectorAll('.onboarding-role').length===2,'Signup displays learner and tutor icons');
  await click(document.querySelectorAll('.onboarding-role')[0]);
  check(document.getElementById('learnerName')&&document.getElementById('learnerAge'),'Learner fields displayed');
  check(document.querySelectorAll('input[type=file]').length===0,'Learner flow requests no documents');
  await input('learnerName','Test Child');await input('learnerAge','9');
  check(document.querySelector('input[value=child]').checked,'A child’s age activates the guardian path');
  check(document.getElementById('contactName').value==='','Child name is not reused as guardian name');
  await contacts();await click(document.getElementById('guardianConsent'));await click(document.getElementById('privacyAccepted'));
  await input('password','Valid-Password-123');await input('confirm','Valid-Password-123');await submit();
  check(state.calls.some(call=>call[0]==='signup'),'Account creation attempted after validation');
  check(!state.calls.some(call=>call[0]==='prepare_onboarding'||call[0]==='upload'),'No profile or document sent before verification');
  check(!JSON.stringify(state.calls.find(call=>call[0]==='signup')).includes('Test Child'),'Child details are not stored in auth metadata');
  check(document.getElementById('verification-code'),'Email verification view');
  await input('verification-code','123456');await submit();
  check(document.querySelector('.onboarding-received'),'Success shown only after database finalisation');
  check(state.calls.some(call=>call[0]==='submit_onboarding'),'Learner profile finalised');
  check(!state.calls.some(call=>call[0]==='upload'),'No learner document uploads');
  await mount('/signup?role=tutor',{authenticated:true});
  await input('contactName','Test Adult');await input('phone','+2348000000000');await input('country','NG');
  check(document.getElementById('email').readOnly,'Signed-in email cannot be substituted');
  check(document.querySelector('video source').getAttribute('src')==='/media/tutor-video-reference.mp4','Placeholder reference video is playable');
  for(let index=0;index<3;index++)await click(document.querySelector('.onboarding-add'));
  check(document.querySelectorAll('.onboarding-certificate').length===3&&document.querySelector('.onboarding-add').disabled,'Certificate add button stops at three');
  check(document.querySelectorAll('[id^=certificate-file-]').length===0,'Certificate upload appears only after choosing a type');
  const selects=[...document.querySelectorAll('.onboarding-certificate select')];
  for(let index=0;index<selects.length;index++){await input(selects[index].id,['TEFL','IELTS','Bachelor’s degree'][index]);const id=selects[index].id.replace('certificate-','certificate-file-');await upload(id,pdf())}
  await upload('cv',pdf());await input('identityType','Passport');await upload('identity',picture());await upload('introduction',video());
  check(!document.getElementById('identity').multiple,'Identity accepts a single file');
  check(document.querySelectorAll('.onboarding-certificates input[type=file]').length===3,'Three certificate documents can be attached');
  await click(document.getElementById('privacyAccepted'));await click(document.getElementById('adultApplicant'));
  state.uploadError=true;await submit();
  check(!document.querySelector('.onboarding-received'),'Failed upload is not reported as submitted');
  check(document.querySelector('[role=alert]').textContent.includes('upload did not finish'),'Upload failure message');
  check(document.querySelector('.onboarding-selected-file'),'Selected files remain available after a failed upload');
  state.uploadError=false;await submit();
  check(document.querySelector('.onboarding-received'),'Upload retry can complete');
  check(state.calls.filter(call=>call[0]==='upload'&&!state.uploadError).length>=6,'Required files and three certificates uploaded');
  const prepared=state.calls.find(call=>call[0]==='prepare_onboarding')[1];check(prepared.documents.length===6,'Server receives six explicit slots');
  check(prepared.profile.privacy_version==='onboarding-2026-12-14','Privacy version recorded');
  check(!Object.keys(localStorage).some(key=>/onboard|application|document|learner/i.test(key)),'No application details or files in persistent browser storage');
  await mount('/signup?role=tutor');
  const language=document.querySelector('.site-language select');await act(async()=>{language.value='ar';language.dispatchEvent(new window.Event('change',{bubbles:true}))});
  check(document.documentElement.dir==='rtl'&&document.querySelector('.onboarding-card h1').textContent==='طلب التدريس','Arabic form and direction');
  await mount('/signup?role=tutor',{authenticated:true});
  await click(document.querySelector('.onboarding-add'));await click(document.querySelector('.onboarding-certificate button'));
  check(document.querySelectorAll('.onboarding-certificate').length===0,'Certificate entry removal');
  await mount('/auth?mode=signup&course=esl');check(document.querySelector('.auth-page'),'Existing professional-course account signup is preserved');
  // Retention only deletes a record after private storage deletion succeeds.
  const events=[];const client={rpc:async name=>{events.push(name);return name==='expired_onboarding'?{data:[{id:'id',user_id:'user'}]}:{data:true}},storage:{from:()=>({list:async()=>({data:[{name:'identity'}]}),remove:async()=>{events.push('remove-files');return {error:null}}})}};
  check(await purgeExpiredOnboarding(client)===1,'Expired application deleted');
  check(events.indexOf('remove-files')<events.indexOf('delete_expired_onboarding'),'Files deleted before metadata');
  client.storage.from=()=>({list:async()=>({data:[{name:'identity'}]}),remove:async()=>({error:{message:'temporary'}})});events.length=0;
  await assert.rejects(()=>purgeExpiredOnboarding(client));checks++;
  check(!events.includes('delete_expired_onboarding'),'Metadata is retained if storage deletion fails');
  console.log(`Passed ${checks} onboarding form, authentication, file-limit, retry, privacy and retention checks.`);
}finally{if(root)await act(async()=>root.unmount());dom.window.close();await rm(scratch,{recursive:true,force:true})}
