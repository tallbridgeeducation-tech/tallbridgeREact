export const state = { user:null, cachedUser:null, calls:[], uploadError:false, verifyError:false, emailError:false, signupError:null, signOutError:null, sessionError:null, userError:null, duplicateSignup:false, listeners:new Set(), submission:'draft', id:'00000000-0000-0000-0000-000000000099' };
export function reset() { Object.assign(state,{user:null,cachedUser:null,calls:[],uploadError:false,verifyError:false,emailError:false,signupError:null,signOutError:null,sessionError:null,userError:null,duplicateSignup:false,submission:'draft'}); }
export function verifiedUser(email='adult@example.test') { return {id:'00000000-0000-0000-0000-000000000001',email,email_confirmed_at:'2026-12-14T00:00:00Z'}; }
function emit(event) { for(const callback of state.listeners)callback(event,state.user?{user:state.user}:null); }
export function createClient() {
  return {
    auth: {
      getUser:async()=>({data:{user:state.userError?null:state.user},error:state.userError}),
      getSession:async()=>({data:{session:(state.user||state.cachedUser)?{user:state.user||state.cachedUser}:null},error:state.sessionError}),
      onAuthStateChange(callback){state.listeners.add(callback);queueMicrotask(()=>{if(state.listeners.has(callback))callback('INITIAL_SESSION',(state.cachedUser||state.user)?{user:state.cachedUser||state.user}:null)});return {data:{subscription:{unsubscribe(){state.listeners.delete(callback)}}}}},
      signOut:async options=>{state.calls.push(['signout',options]);if(state.signOutError)return {error:state.signOutError};state.user=null;state.cachedUser=null;emit('SIGNED_OUT');return {error:null}},
      signUp:async options=>{state.calls.push(['signup',options]);return {data:{user:state.signupError?null:{email:options.email,identities:state.duplicateSignup?[]:[{id:'test-identity'}]},session:null},error:state.signupError}},
      verifyOtp:async options=>{state.calls.push(['verify',options]);if(state.verifyError)return {error:{code:'otp_expired',message:'invalid',status:403}};state.user=verifiedUser(options.email);emit('SIGNED_IN');return {data:{session:{user:state.user}},error:null}},
      resend:async options=>{state.calls.push(['resend',options]);return {error:state.signupError}},
      signInWithOtp:async options=>{state.calls.push(['dashboard-email',options]);return {data:{},error:state.emailError?{message:'rate limited',status:429}:null}},
      signInWithPassword:async()=>({error:{message:'Invalid'}}),
    },
    rpc:async(name,args)=>{state.calls.push([name,args]);if(name==='prepare_onboarding')return {data:{id:state.id,status:state.submission,uploads:args.documents.map(item=>({slot:item.slot,path:`${state.user.id}/${state.id}/${item.slot}`}))},error:null};state.submission='submitted';return {data:{id:state.id,status:'submitted'},error:null}},
    storage:{from(bucket){return {upload:async(path,file,options)=>{state.calls.push(['upload',{bucket,path,mime:file.type,name:file.name,options}]);return {error:state.uploadError?{message:'offline'}:null}}}}},
  };
}
