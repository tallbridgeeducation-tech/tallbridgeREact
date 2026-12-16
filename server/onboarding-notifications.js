// Server-only: recipients, credentials and document access never come from a browser payload.
export const APPLICATION_INBOX = 'tallbridgeeducation@gmail.com';
export const DOCUMENT_LINK_SECONDS = 24 * 60 * 60;
export const ATTACHMENT_BATCH_BYTES = 10 * 1024 * 1024;
const BUCKET = 'onboarding-private';
const BREVO_ENDPOINT = 'https://api.brevo.com/v3/smtp/email';
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const email = /^[^\s@<>\r\n]+@[^\s@<>\r\n]+\.[^\s@<>\r\n]+$/;
const mimeExtensions = { 'application/pdf': 'pdf', 'image/jpeg': 'jpg', 'image/png': 'png', 'video/mp4': 'mp4', 'video/webm': 'webm', 'video/quicktime': 'mov' };
const order = ['cv', 'certificate-1', 'certificate-2', 'certificate-3', 'identity', 'introduction'];
const escape = value => String(value ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
const cleanHeader = value => String(value ?? '').replace(/[\x00-\x1f\x7f]/g, '').slice(0, 120);

export function notificationConfig(env) {
  if (!env.BREVO_API_KEY || !env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) return null;
  try {
    const url = new URL(env.SUPABASE_URL);
    const sender = env.ONBOARDING_NOTIFICATION_FROM || 'support@tallbridgeinstitute.com';
    if (url.protocol !== 'https:' || url.username || url.password || url.port || !email.test(sender)) return null;
    return { apiKey: env.BREVO_API_KEY, supabaseUrl: url.origin, sender, recipient: APPLICATION_INBOX };
  } catch { return null; }
}

export function attachmentBatches(documents) {
  const batches = [[]]; let bytes = 0;
  for (const document of documents) {
    // Large videos from cached pre-link forms stay available by private link.
    if (document.bytes > ATTACHMENT_BATCH_BYTES) continue;
    if (bytes + document.bytes > ATTACHMENT_BATCH_BYTES && batches.at(-1).length) { batches.push([]); bytes = 0; }
    batches.at(-1).push(document); bytes += document.bytes;
  }
  return batches;
}

function validateJob(job) {
  const application = job.application;
  if (!uuid.test(job.application_id) || !uuid.test(job.lease_token) || !uuid.test(application?.user_id)
      || application.role !== 'tutor' || application.status !== 'submitted' || !email.test(application.email)
      || !Array.isArray(job.documents) || job.documents.length < 2 || job.documents.length > 6
      || !Number.isInteger(job.next_part) || job.next_part < 0 || job.next_part > 6) throw new Error('invalid_job');
  const seen = new Set();
  for (const document of job.documents) {
    if (!order.includes(document.slot) || seen.has(document.slot) || !mimeExtensions[document.mime]
        || document.path !== `${application.user_id}/${job.application_id}/${document.slot}`
        || !Number.isSafeInteger(document.bytes) || document.bytes < 1
        || document.bytes > (document.slot === 'introduction' ? 50 : 5) * 1024 * 1024) throw new Error('invalid_job');
    seen.add(document.slot);
  }
  if (!seen.has('cv') || !seen.has('identity')) throw new Error('invalid_job');
}
function videoLink(value) {
  try { const url = new URL(value); return url.protocol === 'https:' && !url.username && !url.password ? url.href : null; }
  catch { return null; }
}
function displayTime(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 'Not recorded' : new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Africa/Lagos' }).format(date) + ' WAT';
}

export function buildNotification(job, documents, batch, part, total, config) {
  const application = job.application; const profile = application.profile || {};
  const name = String(profile.contact_name || 'Tutor applicant');
  let country = profile.country || '';
  try { country = `${new Intl.DisplayNames(['en'], { type: 'region' }).of(country)} (${country})`; } catch { /* Preserve saved code. */ }
  const video = videoLink(profile.introduction_video_url);
  const fields = [
    ['Applicant', name], ['Verified email', application.email], ['Phone', profile.phone],
    ['Country of residence', country], ['Adult applicant declaration', profile.adult_applicant ? 'Confirmed' : 'Not recorded'],
    ['Identification type', documents.find(doc => doc.slot === 'identity')?.document_type],
    ['Qualifications', documents.filter(doc => doc.slot.startsWith('certificate-')).map(doc => doc.document_type).join(', ') || 'None supplied'],
    ['Video sharing declaration', profile.video_is_public ? 'Public, according to the applicant' : 'See uploaded video'],
    ['Received', displayTime(application.submitted_at)], ['Privacy notice', application.privacy_version],
    ['Application reference', job.application_id],
  ];
  const attachmentNote = total > 1 ? `Document email ${part + 1} of ${total}. Each email includes the complete application details and all download links.` : 'Application details, document attachments and download links.';
  const retention = 'Recruitment use only. Delete unsuccessful applications and their email attachments three months after the decision. Download links expire after 24 hours; downloaded files and email copies must be removed separately.';
  const textContent = ['New tutor application', attachmentNote, '', ...fields.map(([label, value]) => `${label}: ${String(value ?? '')}`),
    `Introduction video: ${video || 'See the introduction-video document link below.'}`, '', 'Private document downloads (valid for 24 hours):',
    ...documents.map(doc => `${doc.label}: ${doc.signedUrl}${doc.bytes > ATTACHMENT_BATCH_BYTES ? ' (link only: too large for an email attachment)' : ''}`), '', retention].join('\n');
  const htmlContent = `<!doctype html><html><body style="margin:0;background:#fcfaf6;font-family:Arial,sans-serif;color:#33224a"><main style="max-width:680px;margin:auto;padding:28px"><h1 style="font-family:Georgia,serif;font-weight:500">New tutor application</h1><p>${escape(attachmentNote)}</p><table style="width:100%;border-collapse:collapse">${fields.map(([label, value]) => `<tr><th style="text-align:left;vertical-align:top;padding:10px;border-bottom:1px solid #e4dce8">${escape(label)}</th><td style="padding:10px;border-bottom:1px solid #e4dce8;word-break:break-word">${escape(value)}</td></tr>`).join('')}</table><p><strong>Introduction video:</strong> ${video ? `<a href="${escape(video)}">Watch the applicant’s video</a>` : 'See the video document below.'}</p><h2>Private document downloads</h2><p>These links expire after 24 hours. Anyone with a link can access its document during that period; keep this email within the recruitment team.</p><ul>${documents.map(doc => `<li><a href="${escape(doc.signedUrl)}">${escape(doc.label)}</a>${doc.bytes > ATTACHMENT_BATCH_BYTES ? ' (link only: too large for an email attachment)' : ''}</li>`).join('')}</ul><p style="font-size:13px;color:#65566c">${escape(retention)}</p></main></body></html>`;
  return {
    sender: { email: config.sender, name: 'Tall Bridge Education' },
    to: [{ email: config.recipient }], replyTo: { email: application.email, name: cleanHeader(name) },
    subject: `New tutor application: ${cleanHeader(name)}${total > 1 ? ` (${part + 1}/${total})` : ''}`,
    textContent, htmlContent, attachment: batch.map(doc => ({ url: doc.signedUrl, name: doc.filename })),
    headers: { IdempotencyKey: `tutor-${job.application_id}-${part}` }, tags: ['tutor-application'],
  };
}

async function prepareDocuments(client, job, config) {
  const sorted = [...job.documents].sort((a, b) => order.indexOf(a.slot) - order.indexOf(b.slot));
  return Promise.all(sorted.map(async doc => {
    const filename = `${doc.slot === 'cv' ? 'resume' : doc.slot}.${mimeExtensions[doc.mime]}`;
    const result = await client.storage.from(BUCKET).createSignedUrl(doc.path, DOCUMENT_LINK_SECONDS, { download: filename });
    if (result.error || !result.data?.signedUrl) throw new Error('storage_error');
    const url = new URL(result.data.signedUrl);
    if (url.origin !== config.supabaseUrl || url.username || url.password || !url.pathname.startsWith(`/storage/v1/object/sign/${BUCKET}/`)) throw new Error('storage_error');
    return { ...doc, filename, signedUrl: url.href, label: doc.slot === 'cv' ? 'Resume' : `${doc.document_type} (${doc.slot})` };
  }));
}

export async function deliverTutorNotifications(client, config, { applicationId = null, limit = 2, fetchImpl = fetch } = {}) {
  if (!config) return { configured: false, sent: 0, failed: 0 };
  let sent = 0; let failed = 0; const deadline = Date.now() + 45000;
  for (let count = 0; count < Math.min(limit, 2) && Date.now() < deadline; count++) {
    const claimed = await client.rpc('claim_tutor_notification', { application_id: applicationId });
    if (claimed.error) throw new Error('queue_error');
    const job = claimed.data; if (!job) break;
    try {
      validateJob(job);
      const documents = await prepareDocuments(client, job, config);
      const batches = attachmentBatches(documents);
      if (job.next_part >= batches.length || (job.total_parts != null && job.total_parts !== batches.length)) throw new Error('invalid_job');
      for (let part = job.next_part; part < batches.length; part++) {
        if (Date.now() > deadline) throw new Error('delivery_error');
        const payload = buildNotification(job, documents, batches[part], part, batches.length, config);
        const response = await fetchImpl(BREVO_ENDPOINT, {
          method: 'POST', headers: { 'api-key': config.apiKey, 'Content-Type': 'application/json', accept: 'application/json' },
          body: JSON.stringify(payload), signal: AbortSignal.timeout(10000),
        });
        const result = await response.json().catch(() => ({}));
        const duplicate = result.code === 'duplicate_parameter' && /idempotenc|already.*process/i.test(result.message || '');
        if ((!response.ok || !result.messageId) && !duplicate) throw new Error('provider_error');
        const checkpoint = await client.rpc('checkpoint_tutor_notification', {
          application_id: job.application_id, claim_token: job.lease_token,
          part_index: part, part_count: batches.length, provider_id: duplicate ? 'idempotency-duplicate' : result.messageId,
        });
        if (checkpoint.error || checkpoint.data !== true) throw new Error('checkpoint_error');
      }
      sent++;
    } catch (error) {
      failed++;
      const code = ['invalid_job', 'storage_error', 'provider_error', 'checkpoint_error'].includes(error.message) ? error.message : 'delivery_error';
      const released = await client.rpc('release_tutor_notification', { application_id: job.application_id, claim_token: job.lease_token, failure_code: code });
      if (released.error) throw new Error('queue_error');
      // Never log provider responses, applicant fields, filenames or access tokens.
    }
    if (applicationId) break;
  }
  return { configured: true, sent, failed };
}
export const notificationClientOptions = () => ({
  auth: { persistSession: false, autoRefreshToken: false },
  global: { fetch: (input, init) => fetch(input, { ...init, signal: AbortSignal.timeout(4000) }) },
});
