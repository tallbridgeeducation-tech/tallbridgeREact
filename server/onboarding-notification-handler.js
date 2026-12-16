import { timingSafeEqual } from 'node:crypto';
import { notificationConfig, deliverTutorNotifications, notificationClientOptions } from './onboarding-notifications.js';

export async function handleTutorNotification(request, { env, createClient, fetchImpl = fetch }) {
  const respond = (body, status) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
  if (request.method !== 'POST') return respond({ error: 'Method not allowed' }, 405);
  if (!env.ONBOARDING_WEBHOOK_SECRET || !notificationConfig(env)) return respond({ error: 'Notification service is not configured' }, 503);
  const received = Buffer.from(request.headers.get('authorization') || '');
  const expected = Buffer.from(`Bearer ${env.ONBOARDING_WEBHOOK_SECRET}`);
  if (received.length !== expected.length || !timingSafeEqual(received, expected)) return respond({ error: 'Unauthorized' }, 401);
  if (!request.headers.get('content-type')?.toLowerCase().startsWith('application/json')) return respond({ error: 'JSON required' }, 415);
  try {
    const text = await request.text();
    if (text.length > 1024) return respond({ error: 'Request too large' }, 413);
    const body = JSON.parse(text);
    const drain = body?.drain_queue === true && !body.application_id;
    if (!drain && !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(body?.application_id || '')) return respond({ error: 'Invalid application reference' }, 400);
    const client = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, notificationClientOptions());
    const result = await deliverTutorNotifications(client, notificationConfig(env), { applicationId: drain ? null : body.application_id, limit: drain ? 2 : 1, fetchImpl });
    return respond({ sent: result.sent, failed: result.failed }, result.failed ? 502 : 200);
  } catch (error) {
    return respond({ error: error instanceof SyntaxError ? 'Invalid JSON' : 'Notification delivery will be retried' }, error instanceof SyntaxError ? 400 : 502);
  }
}
