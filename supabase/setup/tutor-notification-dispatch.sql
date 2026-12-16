-- Administrator-only setup AFTER the migration, deployed API and server-only
-- settings are ready. The matching random ONBOARDING_WEBHOOK_SECRET must already
-- be stored in Vault as onboarding_notification_webhook. No real keys belong here.
begin;
do $setup$
declare secret_id uuid;
begin
  select id into secret_id from vault.secrets where name='onboarding_notification_webhook';
  if secret_id is null then raise exception 'Store the matching notification webhook secret in Vault first'; end if;
  insert into onboarding_internal.notification_dispatch_config(singleton,endpoint_url,webhook_secret_id,enabled)
    values(true,'https://www.tallbridgeinstitute.com/api/onboarding-notify',secret_id,true)
    on conflict(singleton) do update set endpoint_url=excluded.endpoint_url,webhook_secret_id=excluded.webhook_secret_id,enabled=true;
end;
$setup$;
select cron.schedule('tutor-application-email-retry','*/5 * * * *',
  'select onboarding_internal.dispatch_tutor_notification(null::uuid)');
commit;
