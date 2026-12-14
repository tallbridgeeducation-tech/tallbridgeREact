-- Keep privileged implementations outside the exposed Data API schema.
begin;
create schema onboarding_internal;
revoke all on schema onboarding_internal from public, anon, authenticated, service_role;
grant usage on schema onboarding_internal to anon, authenticated;

-- Moving a function preserves its OID, including existing Storage policy references.
alter function public.prepare_onboarding(jsonb,jsonb) set schema onboarding_internal;
alter function public.submit_onboarding(uuid) set schema onboarding_internal;
alter function public.onboarding_object_access(text,boolean) set schema onboarding_internal;
revoke all on function onboarding_internal.prepare_onboarding(jsonb,jsonb),onboarding_internal.submit_onboarding(uuid),onboarding_internal.onboarding_object_access(text,boolean) from public, anon, authenticated, service_role;
grant execute on function onboarding_internal.prepare_onboarding(jsonb,jsonb),onboarding_internal.submit_onboarding(uuid) to authenticated;
-- The RLS helper reveals only whether the current auth.uid() owns a planned slot.
-- Anonymous Storage requests need to evaluate it; they always receive false.
grant execute on function onboarding_internal.onboarding_object_access(text,boolean) to anon, authenticated;

create function public.prepare_onboarding(profile jsonb, documents jsonb default '[]'::jsonb)
returns jsonb language sql security invoker set search_path = '' as $$
  select onboarding_internal.prepare_onboarding($1, $2);
$$;
create function public.submit_onboarding(application_id uuid)
returns jsonb language sql security invoker set search_path = '' as $$
  select onboarding_internal.submit_onboarding($1);
$$;
revoke all on function public.prepare_onboarding(jsonb,jsonb),public.submit_onboarding(uuid) from public, anon, authenticated, service_role;
grant execute on function public.prepare_onboarding(jsonb,jsonb),public.submit_onboarding(uuid) to authenticated;

-- The server role already has the required table privileges and bypasses RLS.
-- Cleanup does not need to elevate the caller's permissions.
alter function public.expired_onboarding() security invoker;
alter function public.delete_expired_onboarding(uuid) security invoker;
revoke all on function public.expired_onboarding(),public.delete_expired_onboarding(uuid) from public, anon, authenticated, service_role;
grant execute on function public.expired_onboarding(),public.delete_expired_onboarding(uuid) to service_role;
notify pgrst, 'reload schema';
commit;
