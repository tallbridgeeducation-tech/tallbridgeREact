-- Supabase can grant EXECUTE directly to API roles through default privileges.
-- Revoking PUBLIC alone does not remove those explicit role grants.
revoke all on function public.prepare_onboarding(jsonb,jsonb),public.submit_onboarding(uuid),public.onboarding_object_access(text,boolean),public.expired_onboarding(),public.delete_expired_onboarding(uuid) from public, anon, authenticated, service_role;
grant execute on function public.prepare_onboarding(jsonb,jsonb),public.submit_onboarding(uuid),public.onboarding_object_access(text,boolean) to authenticated;
grant execute on function public.expired_onboarding(),public.delete_expired_onboarding(uuid) to service_role;
