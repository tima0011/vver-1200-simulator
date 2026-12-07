/**
 * ReactorLab — приёмник сообщений об ошибках для Google Таблиц (Google Apps Script).
 *
 * Как подключить:
 * 1. Создай новую Google Таблицу (например, «ReactorLab — Обратная связь»).
 * 2. Открой: Расширения → Apps Script.
 * 3. Удали шаблонный код и вставь содержимое этого файла, сохрани (Ctrl+S).
 * 4. (Необязательно, для защиты от прямого спама) В «Настройках проекта → Свойства скрипта»
 *    добавь свойство FEEDBACK_SECRET со случайной строкой и продублируй его в Vercel Env.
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

// Защита от spreadsheet formula injection (=, +, -, @, табуляция, перенос строки)
function safeCell(value) {
  var str = String(value == null ? '' : value).trim();
  if (!str) return '';
  if (/^[=+\-@\t\r]/.test(str)) {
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
  return jsonReply({ ok: true, service: 'ReactorLab feedback receiver' });
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(5000)) {
    return jsonReply({ ok: false, error: 'busy' });
  }

  try {
    var raw = e && e.postData && e.postData.contents ? e.postData.contents : '{}';
    var data = JSON.parse(raw);

    var expectedSecret = PropertiesService.getScriptProperties().getProperty('FEEDBACK_SECRET');
    if (expectedSecret && String(data.secret || '') !== expectedSecret) {
      return jsonReply({ ok: false, error: 'unauthorized' });
    }

    var description = safeCell(data.description);
    if (!description || description.length < 8) {
      return jsonReply({ ok: false, error: 'invalid_description' });
    }

    var sheet = getOrCreateSheet();
    sheet.appendRow([
      safeCell(data.timestamp || new Date().toISOString()),
      safeCell(data.category),
      safeCell(data.location),
      safeCell(data.hash),
      description.slice(0, 4000),
      safeCell(data.contact).slice(0, 200),
      safeCell(data.viewport).slice(0, 40),
      safeCell(data.pageUrl).slice(0, 500),
      'Новый'
    ]);

    return jsonReply({ ok: true });
  } catch (err) {
    return jsonReply({ ok: false, error: String(err && err.message ? err.message : err) });
  } finally {
    lock.releaseLock();
  }
}
