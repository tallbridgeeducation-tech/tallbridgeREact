import { timingSafeEqual } from 'node:crypto';
import { createClient } from '@supabase/supabase-js';
import { purgeExpiredOnboarding } from '../server/onboarding-retention.js';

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
    const client = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const deleted = await purgeExpiredOnboarding(client);
    return Response.json({ deleted }, { headers: { 'Cache-Control': 'no-store' } });
  } catch {
    // Do not log contact details, paths, identity documents or access tokens.
    console.error('Onboarding retention failed; records are retained for retry.');
    return Response.json({ error: 'Retention run failed' }, { status: 500 });
  }
}
