/**
 * Cloudflare Pages Function — POST /api/send-result
 * Sends the starter-ladder email through Resend (sender: support@winki.win).
 * Transactional only — no subscriber list, so nothing counts against a list cap.
 * Rate limit: ≤5 sends per hour per IP (CF KV, optional).
 *
 * Required binding/env (set in Cloudflare Pages dashboard):
 *   - env.RESEND_API_KEY (secret)
 *   - env.RATE_LIMIT (KV namespace, optional — limiting is skipped if absent)
 */

/** Minimal KV namespace shape — avoids depending on @cloudflare/workers-types. */
interface RateLimitKV {
  get(key: string): Promise<string | null>;
  put(key: string, value: string, options?: { expirationTtl?: number }): Promise<void>;
}

interface Env {
  RESEND_API_KEY?: string;
  RATE_LIMIT?: RateLimitKV;
}

const MAX_PER_HOUR = 5;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_ACTIONS = 5;
const MAX_LEN = 200;

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json' } });

const getClientIp = (request: Request): string =>
  request.headers.get('cf-connecting-ip') || request.headers.get('x-forwarded-for')?.split(',')[0] || 'unknown';

async function checkRate(env: Env, ip: string): Promise<boolean> {
  if (!env.RATE_LIMIT) return true; // binding not configured yet — fail open
  const key = `ts:${ip}:${Math.floor(Date.now() / 3600_000)}`;
  const count = Number((await env.RATE_LIMIT.get(key)) || 0);
  if (count >= MAX_PER_HOUR) return false;
  await env.RATE_LIMIT.put(key, String(count + 1), { expirationTtl: 7200 });
  return true;
}

function buildBody(task: string, actions: string[]): string {
  const lines: string[] = [];
  lines.push('Your starter ladder — finish Rung 1 and today is a win.');
  lines.push('');
  lines.push(`Task: ${task}`);
  lines.push('');
  actions.slice(0, MAX_ACTIONS).forEach((a, i) => lines.push(`${i + 1}. ${a}`));
  lines.push('');
  lines.push(
    "This gather → 2 minutes → permission-to-be-bad → stop pattern comes from hundreds of real procrastinators' experiences."
  );
  lines.push('');
  lines.push(
    "Log today's win in Chronicle — iOS: https://apps.apple.com/us/app/chronicle-journal-calendar/id6756258484?utm_source=free_tool&utm_medium=email&utm_campaign=task_starter"
  );
  lines.push(
    '  Android: https://play.google.com/store/apps/details?id=wiki.winki.chronicle.chronicle&referrer=utm_source%3Dfree_tool%26utm_medium%3Demail%26utm_campaign%3Dtask_starter'
  );
  lines.push('');
  lines.push(
    'Time Rung ① with Focus One — iOS: https://apps.apple.com/us/app/focus-one-adhd-focus-timer/id6748545171?utm_source=free_tool&utm_medium=email&utm_campaign=task_starter'
  );
  lines.push(
    '  Android: https://play.google.com/store/apps/details?id=wiki.winki.focus_one&referrer=utm_source%3Dfree_tool%26utm_medium%3Demail%26utm_campaign%3Dtask_starter'
  );
  lines.push('');
  lines.push(
    'You requested this ladder at the Winki Task Starter (winki.win/tools/task-starter/). It is a one-off email — no list, no follow-ups.'
  );
  return lines.join('\n');
}

export const onRequestPost = async ({ request, env }: { request: Request; env: Env }): Promise<Response> => {
  if (!env.RESEND_API_KEY) return json({ ok: false, reason: 'not_configured' }, 503);

  let body: { email?: string; task?: string; actions?: string[]; lang?: string };
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, reason: 'bad_request' }, 400);
  }

  const email = (body.email || '').trim().toLowerCase();
  if (!EMAIL_RE.test(email)) return json({ ok: false, reason: 'invalid_email' }, 400);

  const task = (body.task || '').slice(0, MAX_LEN);
  const actions = (Array.isArray(body.actions) ? body.actions : [])
    .filter((a) => typeof a === 'string')
    .map((a) => a.replace(/\s+/g, ' ').trim().slice(0, MAX_LEN));
  if (!task || actions.length === 0) return json({ ok: false, reason: 'empty_result' }, 400);

  const ip = getClientIp(request);
  if (!(await checkRate(env, ip))) return json({ ok: false, reason: 'rate_limited' }, 429);

  // Single transactional send. Reply-To points at the real inbox so replies reach us,
  // but Resend keeps no copy in a mailbox — see the Emails log (30 days).
  let sendOk = false;
  try {
    const send = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: 'Winki Task Starter <support@winki.win>',
        to: [email],
        reply_to: 'support@winki.win',
        subject: `Your starter ladder: ${task} (Rung ① takes 2 minutes)`,
        text: buildBody(task, actions),
      }),
    });
    sendOk = send.ok;
  } catch {
    sendOk = false;
  }

  if (!sendOk) return json({ ok: false, reason: 'provider_error' }, 502);
  return json({ ok: true });
};
