import { timingSafeEqual } from 'node:crypto';
import { createClient } from '@supabase/supabase-js';
import { purgeExpiredOnboarding } from '../server/onboarding-retention.js';
import { deliverTutorNotifications, notificationConfig, notificationClientOptions } from '../server/onboarding-notifications.js';

export async function GET(request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || !process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return Response.json({ error: 'Retention service is not configured' }, { status: 503 });
  }
  const received = Buffer.from(request.headers.get('authorization') || '');
  const expected = Buffer.from(`Bearer ${secret}`);
  if (received.length !== expected.length || !timingSafeEqual(received, expected)) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 });
  }
  try {
    const client = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, notificationClientOptions());
    const deleted = await purgeExpiredOnboarding(client);
    const notifications = await deliverTutorNotifications(client, notificationConfig(process.env));
    return Response.json({ deleted, notifications }, { headers: { 'Cache-Control': 'no-store' } });
  } catch {
    // Do not log contact details, paths, identity documents or access tokens.
    console.error('Onboarding maintenance failed; incomplete tasks will be retried.');
    return Response.json({ error: 'Onboarding maintenance failed' }, { status: 500 });
  }
}
