// =============================================================================
// ReactorLab — вкладка [О РЕАКТОРЕ] (#reactor)
// Полный паспорт реального энергоблока ВВЭР-1200 (проект В-491, ЛАЭС-2 / БелАЭС).
// Все значения сверены с реестром проекта (PROJECT_MAP, раздел 3): [КН], [ПР], [АЭМ], [ТЦ], [ARIS], [Р2], [Р3], [Р9].
// =============================================================================
(function () {
  'use strict';

  const SOURCE_META = {
    'КН': {
      code: 'КН',
      short: 'НИЯУ МИФИ, 2025',
      title: 'Поваров В. П., Асмолов В. Г. и др. «Атомные электростанции с реакторами типа ВВЭР/PWR» (НИЯУ МИФИ, 2025), разд. 2.2 «Проект В-491. Ленинградская АЭС-2» — основной источник'
    },
    'ТЦ': {
      code: 'ТЦ',
      short: 'СевГУ, 2023',
      title: 'Пособие СевГУ (2023) «Турбинный цех АЭС-1200» (второй контур и турбоустановка)'
    },
    'ПР': {
      code: 'ПР',
      short: 'Пособие ВВЭР-1200',
      title: '«Пособие для обучаемого. Реактор ВВЭР-1200. Реакторный цех» (геометрия корпуса, ВКУ, ТВС, время падения ОР СУЗ)'
    },
    'АЭМ': {
      code: 'АЭМ',
      short: 'Вестник АЭМ, 2021',
      title: '«Вестник АЭМ 2.0», № 2, 2021, с. 12 «Как устроен ВВЭР» (высоты и массы ВКУ и реактора в сборе)'
    },
    'ARIS': {
      code: 'ARIS',
      short: 'МАГАТЭ ARIS',
      title: 'МАГАТЭ ARIS «VVER-1200 (V-491)» (свободный объём гермооболочки и 1-го контура)'
    },
    'Р2': {
      code: 'Р2',
      short: 'В-491 (Разд. 2)',
      title: 'Дополнительные материалы по В-491 Белорусской АЭС: «Основные характеристики АЭС» (используются там, где в [КН] данных нет)'
    },
    'Р3': {
      code: 'Р3',
      short: 'В-491 (Разд. 3)',
      title: 'Дополнительные материалы по В-491 Белорусской АЭС: «Концепция обеспечения безопасности»'
    },
    'Р9': {
      code: 'Р9',
      short: 'В-491 (Разд. 9)',
      title: 'Дополнительные материалы по В-491 Белорусской АЭС: «Первый контур»'
    }
  };

  const HERO_HIGHLIGHTS = [
    { val: '3200', unit: 'МВт(т)', lbl: 'Тепловая мощность' },
    { val: '1200', unit: 'МВт(э)', lbl: 'Электрическая мощность' },
    { val: '16,2', unit: 'МПа', lbl: 'Давление 1-го контура' },
    { val: '298,6 → 329,7', unit: '°C', lbl: 'Нагрев в активной зоне' },
    { val: '163', unit: 'ТВС-2М', lbl: 'Активная зона' }
  ];

  const CARD_ICONS = {
    primary: '<svg class="rp-card-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17 2l4 4-4 4"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><path d="M7 22l-4-4 4-4"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/></svg>',
    core: '<svg class="rp-card-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2l7 4v12l-7 4-7-4V6l7-4z"/><path d="M12 22V12"/><path d="M19 6l-7 6-7-6"/></svg>',
    secondary: '<svg class="rp-card-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83"/></svg>',
    safety: '<svg class="rp-card-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="M9 12l2 2 4-4"/></svg>'
  };

  const PASSPORT_CARDS = [
    {
      icon: CARD_ICONS.primary,
      sources: ['КН', 'Р2', 'Р9'],
      title: 'Первый контур и теплогидравлика',
      rows: [
        { k: 'Тип реакторной установки', v: 'ВВЭР (PWR)', prose: true, sub: 'водо-водяной реактор с водой под давлением' },
        { k: 'Давление 1-го контура', v: '16,2', u: 'МПа', sub: 'поддержание 16,1 ± 0,3 МПа · расчётное 17,64\u00A0МПа / 350\u00A0°C' },
        { k: 'Температура вход / выход', v: '298,6 / 329,7', u: '°C', sub: 'подогрев в активной зоне ΔT = 31,1\u00A0°C' },
        { k: 'Запас до кипения на выходе', v: '≈ 18,7', u: '°C', sub: 'Tнас = 348,4\u00A0°C при 16,2\u00A0МПа (IAPWS-IF97)' },
        { k: 'Расход через реактор', v: '88 000', u: 'м³/ч', sub: 'массовый ≈ 64 500\u00A0т/ч (◇ оценка при ρ ≈ 733\u00A0кг/м³)' },
        { k: 'Петли 1-го контура', v: '4 × Ду 850', sub: 'KKS JEC10, JEC30 · объём 1К без КД 290\u00A0м³' },
        { k: 'ГЦНА-1391 (4 шт.)', v: '22 600', u: 'м³/ч', sub: 'напор 0,624 ± 0,025\u00A0МПа' },
        { k: 'ПГВ-1000МКП (4 шт.)', v: '1602', u: 'т/ч', sub: 'уровень 2,70 ± 0,05\u00A0м · продувка 15\u00A0т/ч' },
        { k: 'Компенсатор давления (КД)', v: '79', u: 'м³', sub: 'вода 55\u00A0м³ · номинальный уровень 8,17 ± 0,15\u00A0м' },
        { k: 'ТЭН и ИПУ КД', v: '2520', u: 'кВт', sub: 'суммарная мощность ТЭН · 3 клапана ИПУ КД' }
      ]
    },
    {
      icon: CARD_ICONS.core,
      sources: ['ПР', 'АЭМ', 'КН'],
      title: 'Корпус реактора, ВКУ и активная зона',
      rows: [
        { k: 'Высота в сборе / корпуса', v: '19,41 / 11,185', u: 'м', sub: 'общая масса реактора в сборе 876\u00A0т' },
        { k: 'Ø корпуса внутр. / наруж.', v: '4,250 / 4,645', u: 'м', sub: 'фланец корпуса Ø 4,585\u00A0м' },
        { k: 'Стенка корпуса + наплавка', v: '197,5 + 9', u: 'мм', sub: 'корпусная сталь 15Х2НМФА' },
        { k: 'Главный разъём', v: '54 × М170×6', sub: 'шпильки разъёма · 2 прутковые прокладки' },
        { k: 'Верхний блок и крышка', v: '8,22', u: 'м', sub: 'масса 137\u00A0т · толщина крышки 320\u00A0мм' },
        { k: 'Шахта ВКУ / выгородка / БЗТ', v: '10,87 / 4,45 / 7,46', u: 'м', sub: 'массы: шахта 76\u00A0т · выгородка 38\u00A0т · БЗТ 70\u00A0т' },
        { k: 'Активная зона', v: '163', u: 'ТВС-2М', sub: 'шаг решётки 236\u00A0мм · 4-годичная загрузка (42+42+42+37)' },
        { k: 'Твэлы в каждой ТВС-2М', v: '312', u: 'шт.', sub: 'оболочка сплав Э110 · таблетки UO₂' },
        { k: 'Высота ТВС / топлива', v: '4,570 / 3,730', u: 'м', sub: '13 дистанционирующих решёток' },
        { k: 'Приводы СУЗ (ШЭМ-3)', v: '121', u: 'привод', sub: '12 групп (№12 — рабочая) · падение при АЗ 1,2–4,0\u00A0с' }
      ]
    },
    {
      icon: CARD_ICONS.secondary,
      sources: ['ТЦ', 'Р2'],
      title: 'Второй контур и турбоустановка',
      rows: [
        { k: 'Свежий пар на выходе ПГ', v: '7,0', u: 'МПа', sub: 'Tнас = 285,8\u00A0°C · KKS LBA' },
        { k: 'Паропроизводительность (4 ПГ)', v: '6408', u: 'т/ч', sub: '4 × 1602\u00A0т/ч от ПГВ-1000МКП' },
        { k: 'Питательная вода на входе ПГ', v: '225 ± 5', u: '°C', sub: 'KKS LAB' },
        { k: 'Паровая турбина', v: 'К-1200-6,8/50', sub: '2ЦНД + ЦВД + 2ЦНД' },
        { k: 'Турбогенератор', v: 'ТЗВ-1200-2', sub: '1200\u00A0МВт(э) · 50\u00A0Гц (3000\u00A0об/мин)' },
        { k: 'Сепараторы-пароперегреватели', v: '4 × СПП-1200', sub: 'вертикальные, двухступенчатые' },
        { k: 'Система регенерации', v: '4 ПНД + Д + 2 ПВД', sub: 'KKS LCC (ПНД), LAA (деаэратор), LAD (ПВД)' },
        { k: 'Деаэратор', v: '0,871', u: 'МПа', sub: 'производительность 6300\u00A0т/ч' },
        { k: 'БРУ-К (8 × 510 т/ч)', v: '7,3 / 6,8', u: 'МПа', sub: 'откр. / закр. · поддержание 6,9 ± 0,1\u00A0МПа (в\u00A0конденсатор)' },
        { k: 'БРУ-А (4 × 1000 т/ч)', v: '7,7 / 6,95', u: 'МПа', sub: 'откр. / закр. · поддержание 7,3 ± 0,1\u00A0МПа (в\u00A0атмосферу)' },
        { k: 'ИПУ ПГ (8 × 1050 т/ч)', v: '8,7 / 8,9', u: 'МПа', sub: '1-я и 2-я ступень · закрытие 7,85\u00A0МПа' }
      ]
    },
    {
      icon: CARD_ICONS.safety,
      sources: ['КН', 'Р2', 'Р3', 'ARIS'],
      title: 'Системы безопасности проекта В-491',
      rows: [
        { k: 'САОЗ ВД (JND)', v: '4 × 100', u: '%', sub: '150\u00A0м³/ч · напор 650\u00A0м · подача при P₁ < 7,9\u00A0МПа' },
        { k: 'САОЗ НД (JNG-1)', v: '4 × 100', u: '%', sub: '750\u00A0м³/ч · напор 150\u00A0м · подача при P₁ < 2,45\u00A0МПа' },
        { k: 'Расхолаживание (JNA)', v: '4 × 50', u: '%', sub: '84\u00A0МВт (2 канала при 33\u00A0°C) · со 130 до 60\u00A0°C с JNG-1' },
        { k: 'Аварийный ввод бора (JDH)', v: '4 × 50', u: '%', sub: '14,5\u00A0м³/ч · напор 2500\u00A0м · баки JNK 2 × 150\u00A0м³ (40\u00A0г/кг)' },
        { k: 'Гидроёмкости ГЕ-1 (JNG50…80)', v: '4 × 60', u: 'м³', sub: '4 × 33\u00A0% · азот 5,9\u00A0МПа · H₃BO₃ ≥ 16\u00A0г/кг' },
        { k: 'СПОТ ПГ (JNB)', v: '4 × 33,3', u: '%', sub: 'водоохлаждаемая · БАОТ 4 × 538\u00A0м³ · 16\u00A0ТОАР/кан. · ≥ 24\u00A0ч' },
        { k: 'СПОТ ЗО (JMP)', v: '4 × 33,3', u: '%', sub: '16 × 75\u00A0м² (4 канала × 4 конденсатора) · отм.\u00A0+49,30\u00A0м' },
        { k: 'Спринклер (JMN) и щёлочь', v: '4 × 50', u: '%', sub: 'химбаки 2 × 15\u00A0м³ · бак щёлочи KBD 15\u00A0м³ (42\u00A0%\u00A0NaOH)' },
        { k: 'Баки-приямки ГО (JNK)', v: '2 × 1000', u: 'м³', sub: 'борированная вода 16\u00A0г/кг (JNK10BB001, JNK40BB001)' },
        { k: 'Аварийная питательная вода', v: '4 × 150', u: 'м³/ч', sub: 'напор 900\u00A0м · баки обессоленной воды 4 × 700\u00A0м³' },
        { k: 'ГО и УЛР (ловушка расплава)', v: '64 166', u: 'м³', sub: 'свободный объём ГО · УЛР (Ø\u00A06,1\u00A0м, JNB90, 400\u00A0°C, 24\u00A0ч)' },
        { k: 'Отличие от В-392М', v: 'Без ГЕ-2 и возд. СПОТ', prose: true, sub: 'ступени ГЕ-2 и воздушная СПОТ в проекте В-491 отсутствуют' }
      ]
    }
  ];

  const FOOTER_SOURCES = [
    { code: '[КН]', text: 'Поваров В. П., Асмолов В. Г. и др. «АЭС с реакторами типа ВВЭР/PWR» (НИЯУ МИФИ, 2025), разд. 2.2 «Проект В-491. ЛАЭС-2» — основной источник.' },
    { code: '[ТЦ]', text: 'Пособие СевГУ (2023) «Турбинный цех АЭС-1200» — второй контур, турбоустановка, БРУ-К/А и ИПУ ПГ.' },
    { code: '[ПР]', text: '«Пособие для обучаемого. Реактор ВВЭР-1200. Реакторный цех» — геометрия корпуса, ВКУ, ТВС и время ввода ОР СУЗ.' },
    { code: '[АЭМ]', text: '«Вестник АЭМ 2.0», № 2, 2021, с. 12 — высоты и массы шахты, выгородки, БЗТ, верхнего блока и реактора в сборе.' },
    { code: '[ARIS]', text: 'МАГАТЭ ARIS «VVER-1200 (V-491)» — свободный объём гермооболочки и объём теплоносителя 1-го контура.' },
    { code: '[Р2]–[Р9]', text: 'Дополнительные материалы по В-491 БелАЭС (разделы 2, 3, 9) — используются там, где [КН] данных не приводит; ◇ — расчёт/оценка модели.' }
  ];

  function esc(s) {
    return String(s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function renderSourceChips(codes) {
    return codes.map(code => {
      const meta = SOURCE_META[code];
      const title = meta ? meta.title : code;
      return `<button type="button" class="rp-src-chip" data-rp-theory="sources" title="${esc(title)}">[${esc(code)}]</button>`;
    }).join('');
  }

  function renderSpecRow(row) {
    const valClass = row.prose ? 'rp-val is-prose' : 'rp-val';
    const unitHtml = row.u ? ` <span class="rp-unit">${esc(row.u)}</span>` : '';
    const subHtml = row.sub ? `<span class="rp-sub">${esc(row.sub)}</span>` : '';
    return `
      <div class="rp-spec-row">
        <dt>${esc(row.k)}</dt>
        <dd><span class="rp-main"><span class="${valClass}">${esc(row.v)}</span>${unitHtml}</span>${subHtml}</dd>
      </div>`;
  }

  function renderReactorPassport(root) {
    const highlightsHtml = HERO_HIGHLIGHTS.map(item => `
      <li class="rp-stat">
        <span class="rp-stat-num"><span class="rp-stat-val">${esc(item.val)}</span> <span class="rp-stat-unit">${esc(item.unit)}</span></span>
        <span class="rp-stat-lbl">${esc(item.lbl)}</span>
      </li>`).join('');

    const cardsHtml = PASSPORT_CARDS.map(card => `
      <article class="rp-card">
        <header class="rp-card-head">
          <div class="rp-card-title-wrap">
            ${card.icon}
            <h2 class="rp-card-title">${esc(card.title)}</h2>
          </div>
          <div class="rp-card-sources" aria-label="Источники раздела">${renderSourceChips(card.sources)}</div>
        </header>
        <dl class="rp-spec">${card.rows.map(renderSpecRow).join('')}</dl>
      </article>`).join('');

    const footerSrcHtml = FOOTER_SOURCES.map(item => `
      <li class="rp-src-item">
        <span class="rp-src-code">${esc(item.code)}</span>
        <span class="rp-src-desc">${esc(item.text)}</span>
      </li>`).join('');

    root.innerHTML = `
      <div class="rp-inner">
        <header class="rp-hero">
          <figure class="rp-hero-media">
            <img src="img/v491.jpg" alt="Энергоблок ВВЭР-1200 проект В-491" decoding="async">
            <span class="rp-hero-badge">ПРОЕКТ В-491 · ПОКОЛЕНИЕ III+</span>
            <figcaption class="rp-hero-caption">ЛАЭС-2 · энергоблоки ВВЭР-1200 (В-491)</figcaption>
          </figure>
          <div class="rp-hero-body">
            <div class="rp-kicker">Паспорт реакторной установки</div>
            <h1 class="rp-title">Энергоблок ВВЭР-1200 (проект В-491)</h1>
            <p class="rp-lead">Водо-водяной энергетический реактор с водой под давлением (СПбАЭП: ЛАЭС-2, Белорусская АЭС). Основные номинальные параметры приняты по учебнику НИЯУ МИФИ (2025); источники указаны в шапке каждого раздела.</p>
            <ul class="rp-stats" aria-label="Ключевые характеристики В-491">${highlightsHtml}</ul>
            <div class="rp-actions">
              <button type="button" class="rp-btn rp-btn-primary" data-rp-view="systems">Разрез систем →</button>
              <button type="button" class="rp-btn rp-btn-ghost" data-rp-view="controls">Пульт БЩУ</button>
              <button type="button" class="rp-btn rp-btn-ghost" data-rp-view="core">Картограмма зоны</button>
              <button type="button" class="rp-btn rp-btn-ghost" data-rp-view="3d">3D-модель корпуса</button>
              <button type="button" class="rp-btn rp-btn-ghost" data-rp-theory="sources">Теория и источники</button>
            </div>
          </div>
        </header>

        <div class="rp-grid">${cardsHtml}</div>

        <footer class="rp-sources-footer">
          <div class="rp-sources-head">
            <span class="rp-sources-title">Источники данных паспорта</span>
            <button type="button" class="rp-btn rp-btn-ghost" data-rp-theory="sources">Полная библиография в [ТЕОРИЯ] →</button>
          </div>
          <ul class="rp-src-list">${footerSrcHtml}</ul>
          <div class="rp-model-disclaimer">
            <svg class="rp-disclaimer-icon" width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <circle cx="8" cy="8" r="6.5"/>
              <path d="M8 7.2v3.6"/>
              <circle cx="8" cy="4.9" r="0.65" fill="currentColor" stroke="none"/>
            </svg>
            <p class="rp-disclaimer-text">
              <strong>Учебная модель (в развитии):</strong> справочные параметры паспорта сверены с указанными открытыми источниками, а динамический симулятор использует инженерные упрощения и модельные оценки (<code>◇</code>). Не является аттестованным расчётным кодом — для ответственных расчётов сверяйтесь с первоисточниками.
              <button type="button" class="rp-disclaimer-link" data-hub-feedback>Сообщить о неточности</button>
            </p>
          </div>
        </footer>
      </div>`;

    root.addEventListener('click', e => {
      const viewBtn = e.target.closest('[data-rp-view]');
      if (viewBtn && typeof window.activateViewMode === 'function') {
        window.activateViewMode(viewBtn.dataset.rpView, { updateHash: true, push: true });
        if (window.sound && typeof window.sound.click === 'function') window.sound.click(620);
        return;
      }
      const theoryBtn = e.target.closest('[data-rp-theory]');
      if (theoryBtn) {
        if (typeof window.openTheoryDrawer === 'function') {
          window.openTheoryDrawer(true, theoryBtn.dataset.rpTheory || undefined);
        }
      }
    });
  }

  const root = document.getElementById('reactorScreen');
  if (root) renderReactorPassport(root);
})();
