export const state = { user:null, calls:[], uploadError:false, verifyError:false, emailError:false, listeners:new Set(), submission:'draft', id:'00000000-0000-0000-0000-000000000099' };
export function reset() { state.user=null; state.calls=[]; state.uploadError=false; state.verifyError=false; state.emailError=false; state.submission='draft'; }
export function verifiedUser() { return {id:'00000000-0000-0000-0000-000000000001',email:'adult@example.test',email_confirmed_at:'2026-12-14T00:00:00Z'}; }
export function createClient() {
  return {
    auth: {
      getUser:async()=>({data:{user:state.user},error:null}),
      getSession:async()=>({data:{session:state.user?{user:state.user}:null},error:null}),
      onAuthStateChange(callback){state.listeners.add(callback);queueMicrotask(()=>{if(state.listeners.has(callback))callback('INITIAL_SESSION',state.user?{user:state.user}:null)});return {data:{subscription:{unsubscribe(){state.listeners.delete(callback)}}}}},
      signUp:async options=>{state.calls.push(['signup',options]);return {data:{user:{email:options.email},session:null},error:null}},
      verifyOtp:async()=>{state.calls.push(['verify']);if(state.verifyError)return {error:{message:'invalid'}};state.user=verifiedUser();for(const callback of state.listeners)callback('SIGNED_IN',{user:state.user});return {data:{session:{user:state.user}},error:null}},
      resend:async()=>({error:null}),
      signInWithOtp:async options=>{state.calls.push(['dashboard-email',options]);return {data:{},error:state.emailError?{message:'rate limited',status:429}:null}},
      signInWithPassword:async()=>({error:{message:'Invalid'}}),
    },
    rpc:async(name,args)=>{state.calls.push([name,args]);if(name==='prepare_onboarding')return {data:{id:state.id,status:state.submission,uploads:args.documents.map(item=>({slot:item.slot,path:`${state.user.id}/${state.id}/${item.slot}`}))},error:null};state.submission='submitted';return {data:{id:state.id,status:'submitted'},error:null}},
    storage:{from(bucket){return {upload:async(path,file,options)=>{state.calls.push(['upload',{bucket,path,mime:file.type,name:file.name,options}]);return {error:state.uploadError?{message:'offline'}:null}}}}},
  };
}
