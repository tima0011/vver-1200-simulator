const MAX_BODY_BYTES = 32 * 1024;
const MIN_DESCRIPTION_LEN = 8;
const MAX_DESCRIPTION_LEN = 4000;
const UPSTREAM_TIMEOUT_MS = 8000;

function trimField(value, maxLen) {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function sanitizeHttpUrl(value, maxLen = 500) {
  const raw = trimField(value, maxLen);
  if (!raw) return '';
  try {
    const parsed = new URL(raw);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString().slice(0, maxLen);
    }
  } catch (_err) {
    return '';
  }
  return '';
}

function jsonResponse(payload, status = 200) {
  return Response.json(payload, {
    status,
    headers: { 'Cache-Control': 'no-store' }
  });
}

export async function handleFeedbackRequest(request, env = process.env, fetchImpl = fetch) {
  const contentLengthHeader = request.headers.get('content-length');
  if (contentLengthHeader) {
    const contentLength = Number(contentLengthHeader);
    if (Number.isFinite(contentLength) && contentLength > MAX_BODY_BYTES) {
      return jsonResponse(
        { ok: false, code: 'PAYLOAD_TOO_LARGE', error: 'Слишком большой размер запроса.' },
        413
      );
    }
  }

  let body;
  try {
    const rawText = await request.text();
    if (rawText.length > MAX_BODY_BYTES) {
      return jsonResponse(
        { ok: false, code: 'PAYLOAD_TOO_LARGE', error: 'Слишком большой размер запроса.' },
        413
      );
    }
    body = JSON.parse(rawText);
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

  const description = trimField(body.description, MAX_DESCRIPTION_LEN + 1);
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
  if (!webhookUrl || !webhookUrl.startsWith('https://')) {
    return jsonResponse(
      {
        ok: false,
        code: 'WEBHOOK_NOT_CONFIGURED',
        error: 'Приёмник обратной связи ещё не настроен на сервере.'
      },
      503
    );
  }

  const upstreamPayload = {
    timestamp: new Date().toISOString(),
    category: trimField(body.category, 120) || 'Ошибка в фактах или цифрах',
    location: trimField(body.location, 200) || 'Не указано',
    hash: trimField(body.hash, 200) || '#hub',
    description,
    contact: trimField(body.contact, 200),
    viewport: trimField(body.viewport, 40),
    pageUrl: sanitizeHttpUrl(body.pageUrl) || sanitizeHttpUrl(request.headers.get('referer'))
  };

  const sharedSecret = trimField(env.FEEDBACK_SECRET, 256);
  if (sharedSecret) {
    upstreamPayload.secret = sharedSecret;
  }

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
        error: 'Приёмник вернул неожиданный ответ (проверьте права доступа Apps Script).'
      },
      502
    );
  }

  if (!upstreamJson || upstreamJson.ok !== true) {
    console.error('Feedback upstream rejected payload:', upstreamJson && upstreamJson.error ? upstreamJson.error : 'unknown');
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
