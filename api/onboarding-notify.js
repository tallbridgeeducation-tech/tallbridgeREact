import { createClient } from '@supabase/supabase-js';
import { handleTutorNotification } from '../server/onboarding-notification-handler.js';
export function POST(request) {
  return handleTutorNotification(request, { env: process.env, createClient });
}
