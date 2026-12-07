const MAX_BODY_BYTES = 32 * 1024;
const MIN_DESCRIPTION_LEN = 8;
const MAX_DESCRIPTION_LEN = 4000;
const MIN_SECRET_LEN = 16;
const UPSTREAM_TIMEOUT_MS = 8000;
const RATE_LIMIT_WINDOW_MS = 60 * 1000;
const RATE_LIMIT_MAX_REQUESTS = 5;
const DEFAULT_CANONICAL_ORIGIN = 'https://reactorlab.vercel.app';

const ALLOWED_CATEGORIES = new Set([
  'Ошибка в фактах или цифрах',
  'Сбой интерфейса или симулятора',
  'Опечатка или непонятный текст',
  'Идея или предложение'
]);

const rateLimitStore = new Map();

export function resetRateLimitForTests() {
  rateLimitStore.clear();
}

function stripControlChars(str, preserveNewlines = false) {
  if (preserveNewlines) {
    return str.replace(/\r\n?/g, '\n').replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '');
  }
  return str.replace(/[\x00-\x1F\x7F]/g, ' ');
}

function trimField(value, maxLen, { preserveNewlines = false } = {}) {
  if (typeof value !== 'string') return '';
  return stripControlChars(value, preserveNewlines).trim().slice(0, maxLen);
}

function buildAllowedOrigins(request, env) {
  const allowed = new Set([DEFAULT_CANONICAL_ORIGIN]);
  try {
    const reqUrl = new URL(request.url);
    if (reqUrl.origin && reqUrl.origin !== 'null') {
      allowed.add(reqUrl.origin);
    }
  } catch (_err) {}

  const extra = typeof env.ALLOWED_ORIGINS === 'string' ? env.ALLOWED_ORIGINS : '';
  if (extra) {
    for (const part of extra.split(',')) {
      const candidate = part.trim();
      if (!candidate) continue;
      try {
        const parsed = new URL(candidate);
        if ((parsed.protocol === 'https:' || parsed.protocol === 'http:') && parsed.origin !== 'null') {
          allowed.add(parsed.origin);
        }
      } catch (_err) {}
    }
  }
  return allowed;
}

function sanitizeSameOriginUrl(value, allowedOrigins, maxLen = 300) {
  const raw = trimField(value, 1000);
  if (!raw) return '';
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return '';
    if (parsed.username || parsed.password) return '';
    if (!allowedOrigins.has(parsed.origin)) return '';
    return parsed.toString().slice(0, maxLen);
  } catch (_err) {
    return '';
  }
}

function isValidAppsScriptWebhookUrl(rawUrl) {
  if (!rawUrl) return false;
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:') return false;
    if (parsed.hostname !== 'script.google.com') return false;
    if (parsed.username || parsed.password || parsed.port) return false;
    return /^\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(parsed.pathname);
  } catch (_err) {
    return false;
  }
}

function getClientIp(request) {
  const realIp = (request.headers.get('x-real-ip') || '').trim();
  if (realIp) return realIp;
  const xff = request.headers.get('x-forwarded-for') || '';
  const first = xff.split(',')[0].trim();
  return first || 'unknown';
}

function checkRateLimit(clientKey, now = Date.now()) {
  if (rateLimitStore.size > 500) {
    for (const [key, timestamps] of rateLimitStore.entries()) {
      const fresh = timestamps.filter(ts => now - ts < RATE_LIMIT_WINDOW_MS);
      if (fresh.length === 0) rateLimitStore.delete(key);
      else rateLimitStore.set(key, fresh);
    }
  }

  const prev = rateLimitStore.get(clientKey) || [];
  const recent = prev.filter(ts => now - ts < RATE_LIMIT_WINDOW_MS);
  if (recent.length >= RATE_LIMIT_MAX_REQUESTS) {
    rateLimitStore.set(clientKey, recent);
    return false;
  }
  recent.push(now);
  rateLimitStore.set(clientKey, recent);
  return true;
}

async function readBodyWithinLimit(request) {
  const contentLengthHeader = request.headers.get('content-length');
  if (contentLengthHeader) {
    const contentLength = Number(contentLengthHeader);
    if (Number.isFinite(contentLength) && contentLength > MAX_BODY_BYTES) {
      return { tooLarge: true, text: null };
    }
  }

  if (request.body && typeof request.body.getReader === 'function') {
    const reader = request.body.getReader();
    const chunks = [];
    let totalBytes = 0;

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!value) continue;
      totalBytes += value.byteLength;
      if (totalBytes > MAX_BODY_BYTES) {
        try {
          await reader.cancel();
        } catch (_err) {}
        return { tooLarge: true, text: null };
      }
      chunks.push(value);
    }

    const merged = new Uint8Array(totalBytes);
    let offset = 0;
    for (const chunk of chunks) {
      merged.set(chunk, offset);
      offset += chunk.byteLength;
    }
    const text = new TextDecoder('utf-8', { fatal: true }).decode(merged);
    return { tooLarge: false, text };
  }

  const buf = await request.arrayBuffer();
  if (buf.byteLength > MAX_BODY_BYTES) {
    return { tooLarge: true, text: null };
  }
  const text = new TextDecoder('utf-8', { fatal: true }).decode(new Uint8Array(buf));
  return { tooLarge: false, text };
}

function jsonResponse(payload, status = 200, extraHeaders = {}) {
  return Response.json(payload, {
    status,
    headers: {
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      'Vary': 'Origin, Sec-Fetch-Site',
      ...extraHeaders
    }
  });
}

export async function handleFeedbackRequest(request, env = process.env, fetchImpl = fetch) {
  if (request.method && request.method.toUpperCase() !== 'POST') {
    return jsonResponse(
      { ok: false, code: 'METHOD_NOT_ALLOWED', error: 'Метод не поддерживается.' },
      405,
      { Allow: 'POST' }
    );
  }

  const contentType = (request.headers.get('content-type') || '').trim();
  if (!/^application\/json\b/i.test(contentType)) {
    return jsonResponse(
      { ok: false, code: 'INVALID_CONTENT_TYPE', error: 'Ожидался заголовок Content-Type: application/json.' },
      415
    );
  }

  const secFetchSite = (request.headers.get('sec-fetch-site') || '').trim().toLowerCase();
  if (secFetchSite && secFetchSite !== 'same-origin') {
    return jsonResponse(
      { ok: false, code: 'FORBIDDEN_ORIGIN', error: 'Запрос отклонён политикой источника.' },
      403
    );
  }

  const allowedOrigins = buildAllowedOrigins(request, env);
  const origin = (request.headers.get('origin') || '').trim();
  if (!origin || !allowedOrigins.has(origin)) {
    return jsonResponse(
      { ok: false, code: 'FORBIDDEN_ORIGIN', error: 'Запрос разрешён только со страниц сайта.' },
      403
    );
  }

  const clientIp = getClientIp(request);
  if (!checkRateLimit(clientIp)) {
    return jsonResponse(
      {
        ok: false,
        code: 'RATE_LIMITED',
        error: 'Слишком много сообщений подряд. Подождите минуту и попробуйте снова.'
      },
      429,
      { 'Retry-After': '60' }
    );
  }

  let body;
  try {
    const readRes = await readBodyWithinLimit(request);
    if (readRes.tooLarge) {
      return jsonResponse(
        { ok: false, code: 'PAYLOAD_TOO_LARGE', error: 'Слишком большой размер запроса.' },
        413
      );
    }
    body = JSON.parse(readRes.text);
  } catch (_err) {
    return jsonResponse(
      { ok: false, code: 'INVALID_JSON', error: 'Некорректный формат данных.' },
      400
    );
  }

  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return jsonResponse(
      { ok: false, code: 'INVALID_BODY', error: 'Ожидался JSON-объект.' },
      400
    );
  }

  // Honeypot-поле для отсечения простых ботов без показа CAPTCHA
  if (trimField(body.rl_hp_field, 200) || trimField(body.website, 200)) {
    return jsonResponse({ ok: true, ignored: true }, 200);
  }

  let category = 'Ошибка в фактах или цифрах';
  if (body.category !== undefined && body.category !== null && body.category !== '') {
    const trimmedCategory = trimField(body.category, 120);
    if (!trimmedCategory || !ALLOWED_CATEGORIES.has(trimmedCategory)) {
      return jsonResponse(
        { ok: false, code: 'VALIDATION_ERROR', error: 'Недопустимая категория обращения.' },
        400
      );
    }
    category = trimmedCategory;
  }

  const description = trimField(body.description, MAX_DESCRIPTION_LEN + 1, { preserveNewlines: true });
  if (description.length < MIN_DESCRIPTION_LEN || description.length > MAX_DESCRIPTION_LEN) {
    return jsonResponse(
      {
        ok: false,
        code: 'VALIDATION_ERROR',
        error: `Описание должно содержать от ${MIN_DESCRIPTION_LEN} до ${MAX_DESCRIPTION_LEN} символов.`
      },
      400
    );
  }

  const webhookUrl = trimField(env.FEEDBACK_WEBHOOK_URL, 1000);
  const sharedSecret = trimField(env.FEEDBACK_SECRET, 256);
  if (!isValidAppsScriptWebhookUrl(webhookUrl) || sharedSecret.length < MIN_SECRET_LEN) {
    return jsonResponse(
      {
        ok: false,
        code: 'WEBHOOK_NOT_CONFIGURED',
        error: 'Приёмник обратной связи ещё не настроен на сервере.'
      },
      503
    );
  }

  const rawHash = trimField(body.hash, 120);
  const safeHash = /^#[A-Za-z0-9/_-]{1,120}$/.test(rawHash) ? rawHash : '#hub';

  const rawViewport = trimField(body.viewport, 40);
  const safeViewport = /^\d{2,5}[×x]\d{2,5}$/.test(rawViewport) ? rawViewport : '';

  const upstreamPayload = {
    timestamp: new Date().toISOString(),
    category,
    location: trimField(body.location, 200) || 'Не указано',
    hash: safeHash,
    description,
    contact: trimField(body.contact, 200),
    viewport: safeViewport,
    pageUrl:
      sanitizeSameOriginUrl(body.pageUrl, allowedOrigins) ||
      sanitizeSameOriginUrl(request.headers.get('referer'), allowedOrigins),
    secret: sharedSecret
  };

  let upstreamRes;
  try {
    upstreamRes = await fetchImpl(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(upstreamPayload),
      signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS)
    });
  } catch (err) {
    console.error('Feedback upstream request failed:', err && err.name ? err.name : 'Error');
    return jsonResponse(
      { ok: false, code: 'UPSTREAM_UNREACHABLE', error: 'Не удалось связаться с приёмником сообщений.' },
      502
    );
  }

  if (!upstreamRes.ok) {
    console.error('Feedback upstream returned HTTP status:', upstreamRes.status);
    return jsonResponse(
      { ok: false, code: 'UPSTREAM_HTTP_ERROR', error: 'Приёмник сообщений вернул ошибку.' },
      502
    );
  }

  const upstreamText = await upstreamRes.text();
  let upstreamJson = null;
  try {
    upstreamJson = JSON.parse(upstreamText);
  } catch (_err) {
    console.error('Feedback upstream returned non-JSON response');
    return jsonResponse(
      {
        ok: false,
        code: 'UPSTREAM_INVALID_RESPONSE',
        error: 'Приёмник сообщений временно недоступен.'
      },
      502
    );
  }

  if (!upstreamJson || upstreamJson.ok !== true) {
    console.error(
      'Feedback upstream rejected payload:',
      upstreamJson && upstreamJson.error ? upstreamJson.error : 'unknown'
    );
    return jsonResponse(
      { ok: false, code: 'UPSTREAM_REJECTED', error: 'Приёмник отклонил запись.' },
      502
    );
  }

  return jsonResponse({ ok: true }, 200);
}

export async function POST(request) {
  return handleFeedbackRequest(request);
}
