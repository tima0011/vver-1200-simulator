/**
 * ReactorLab — приёмник сообщений об ошибках для Google Таблиц (Google Apps Script).
 *
 * Как подключить:
 * 1. Создай новую Google Таблицу (например, «ReactorLab — Обратная связь»).
 * 2. Открой: Расширения → Apps Script.
 * 3. Удали шаблонный код и вставь содержимое этого файла, сохрани (Ctrl+S).
 * 4. ОБЯЗАТЕЛЬНО для работы: в «Настройках проекта → Свойства скрипта» добавь свойство
 *    FEEDBACK_SECRET (минимум 16 символов, желательно 64 hex) и продублируй его в Vercel Env.
 *    Без установленного FEEDBACK_SECRET вебхук отклоняет все POST-запросы (fail-closed).
 * 5. Нажми: Развёртывание → Новое развёртывание → Тип: Веб-приложение.
 *    - Выполнять от имени: Меня
 *    - У кого есть доступ: Все (Anyone)
 * 6. Скопируй выданный URL вида https://script.google.com/macros/s/.../exec
 *    и добавь его в Vercel Environment Variables как FEEDBACK_WEBHOOK_URL.
 */

var SHEET_NAME = 'Обратная связь';
var HEADER_ROW = [
  'Дата (UTC)',
  'Категория',
  'Раздел',
  'Hash',
  'Описание',
  'Контакт',
  'Экран',
  'URL',
  'Статус'
];

function jsonReply(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function timingSafeEqualStr(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  var maxLen = Math.max(a.length, b.length);
  var diff = a.length ^ b.length;
  for (var i = 0; i < maxLen; i++) {
    var ca = i < a.length ? a.charCodeAt(i) : 0;
    var cb = i < b.length ? b.charCodeAt(i) : 0;
    diff |= (ca ^ cb);
  }
  return diff === 0;
}

// Защита от spreadsheet formula injection (=, +, -, @, |, табуляция, перенос строки) и управляющих символов
function safeCell(value, maxLen) {
  if (value == null) return '';
  if (typeof value === 'object') return '';
  var str = String(value)
    .replace(/\r\n?/g, '\n')
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '')
    .trim();
  if (typeof maxLen === 'number' && maxLen > 0) {
    str = str.slice(0, maxLen);
  }
  if (!str) return '';
  if (/^[=+\-@|\t\r\n]/.test(str)) {
    return "'" + str;
  }
  return str;
}

function getOrCreateSheet() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
  }
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(HEADER_ROW);
    sheet.getRange(1, 1, 1, HEADER_ROW.length).setFontWeight('bold');
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function doGet() {
  return jsonReply({ ok: false, error: 'method_not_allowed' });
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(5000)) {
    return jsonReply({ ok: false, error: 'busy' });
  }

  try {
    var raw = e && e.postData && e.postData.contents ? e.postData.contents : '{}';
    var data = JSON.parse(raw);
    if (!data || typeof data !== 'object' || Object.prototype.toString.call(data) === '[object Array]') {
      return jsonReply({ ok: false, error: 'invalid_body' });
    }

    // Fail-closed: без настроенного секрета в PropertiesService запросы отклоняются
    var expectedSecret = PropertiesService.getScriptProperties().getProperty('FEEDBACK_SECRET');
    if (
      !expectedSecret ||
      expectedSecret.length < 16 ||
      typeof data.secret !== 'string' ||
      !timingSafeEqualStr(data.secret, expectedSecret)
    ) {
      return jsonReply({ ok: false, error: 'unauthorized' });
    }

    if (typeof data.description !== 'string') {
      return jsonReply({ ok: false, error: 'invalid_description' });
    }
    var rawDesc = data.description.trim();
    if (rawDesc.length < 8 || rawDesc.length > 4000) {
      return jsonReply({ ok: false, error: 'invalid_description' });
    }

    var sheet = getOrCreateSheet();
    var rowValues = [
      safeCell(new Date().toISOString(), 40),
      safeCell(data.category, 120),
      safeCell(data.location, 200),
      safeCell(data.hash, 120),
      safeCell(rawDesc, 4000),
      safeCell(data.contact, 200),
      safeCell(data.viewport, 40),
      safeCell(data.pageUrl, 300),
      'Новый'
    ];
    sheet.appendRow(rowValues);
    var lastRow = sheet.getLastRow();
    sheet.getRange(lastRow, 1, 1, rowValues.length).setNumberFormat('@');

    return jsonReply({ ok: true });
  } catch (_err) {
    return jsonReply({ ok: false, error: 'internal_error' });
  } finally {
    lock.releaseLock();
  }
}
