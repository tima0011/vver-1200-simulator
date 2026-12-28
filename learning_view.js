/* ==========================================================================
   ReactorLab — Обучение:
     - двери на главной (#hub-plan): Мир 1 активен, Мир 2 «В разработке»
     - #hub/learn и #hub/learn/starter: чистая карта курса Мира 1 (whatisnuclear)
     - #hub/learn/starter/ch1: эталонная Глава 01 (starter_ch1.js, Ciechanowski)
     - #hub/learn/student: Мир 2 «В разработке»
     - #hub/trainer-kks: самопроверка по В-491 (кейсы и коды KKS)
   Подключается после starter_ch1.js и до hub_view.js.
   ========================================================================== */
(() => {
  'use strict';

  const STORAGE_KEY = 'reactorlab_learning_v1';

  // Карта программы Мира 1 (10 глав в 3 разделах — по логике whatisnuclear.com)
  const STARTER_SECTIONS = [
    {
      num: 'Раздел I',
      title: 'Основы ядерной энергии',
      chapters: [
        { num: '01', title: 'Что такое ядерная энергия?', subpage: 'learn/starter/ch1', ready: true },
        { num: '02', title: 'Как устроен ядерный реактор (ВВЭР-1200)', ready: false },
        { num: '03', title: 'Изотопы, деление ядра и цепная реакция', ready: false }
      ]
    },
    {
      num: 'Раздел II',
      title: 'Внутри реактора и безопасность',
      chapters: [
        { num: '04', title: 'Вода под давлением 160 атм и почему ВВЭР не взрывается', ready: false },
        { num: '05', title: 'Стержни СУЗ, бор и йодная яма', ready: false },
        { num: '06', title: 'Радиоактивность, распад и реальные дозы', ready: false },
        { num: '07', title: 'Ядерные отходы (ОЯТ) и переработка', ready: false }
      ]
    },
    {
      num: 'Раздел III',
      title: 'Будущее и карьера',
      chapters: [
        { num: '08', title: 'Быстрые реакторы и замкнутый цикл', ready: false },
        { num: '09', title: 'Термояд, космос, ледоколы и медицина', ready: false },
        { num: '10', title: 'Кто такой инженер-атомщик и где учиться', ready: false }
      ]
    }
  ];

  // ===========================================================================
  // САМОПРОВЕРКА В-491 (КЕЙСЫ И КОДЫ KKS) — #hub/trainer-kks
  // ===========================================================================
  const CASES_V491 = [
    {
      id: 'case-1',
      tag: 'Теплогидравлика · 1-й контур',
      question: 'Давление в 1-м контуре ВВЭР-1200 падает с 16,2 до 10,0 МПа при температуре на выходе 329,7 °C. Что происходит в активной зоне?',
      options: [
        'Вода закипает (при 10 МПа Tнас ≈ 311 °C), плотность замедлителя падает, мощность снижается за счёт отрицательной обратной связи',
        'Вода остаётся жидкой, так как температура кипения при 10 МПа превышает 348 °C',
        'Реактор резко разгоняется, потому что пузырьки пара ускоряют замедление нейтронов'
      ],
      correct: 0,
      explain: 'По IAPWS-IF97 при 16,2 МПа Tнас ≈ 348,4 °C (запас до кипения ~18,7 °C), а при 10,0 МПа она снижается до ~311,1 °C. Появление пара уменьшает плотность воды-замедлителя, и по требованию самозащищённости (НП-082-07) реактивность уходит в минус.',
      action: { label: 'Открыть течь 1К на БЩУ →', launch: 'systems', scenario: 'loca' },
      theory: { label: 'Обратные связи в «Теории»', tab: 'feedbacks' }
    },
    {
      id: 'case-2',
      tag: 'Ксеноновые колебания · Xe-135',
      question: 'Энергоблок резко разгрузили со 100 % до 30 % Nном. Почему через 7–8 часов оператору приходится выводить группу №12 и разбавлять бор?',
      options: [
        'Свежие ТВС-2М за это время успевают выгореть до конца кампании',
        'Накопленный на номинале йод-135 распадается в ксенон-135 быстрее, чем тот выгорает в сниженном потоке нейтронов',
        'При снижении мощности падает концентрация урана-238 и уменьшается эффект Доплера'
      ],
      correct: 1,
      explain: 'Йод-135 (T½ ≈ 6,57 ч) продолжает распадаться в мощный поглотитель Xe-135, тогда как выгорание Xe-135 пропорционально потоку нейтронов и резко падает на 30 % мощности. Максимум йодной ямы наступает примерно через 7–8 ч.',
      action: { label: 'Запустить сценарий «Йодная яма» →', launch: 'controls', scenario: 'xenon' },
      theory: { label: 'Уравнения I-135 / Xe-135', tab: 'poisoning' }
    },
    {
      id: 'case-3',
      tag: 'Проектная авария · Течь 1К Ду 200',
      question: 'В какой последовательности подключаются эшелоны САОЗ В-491 при падении давления в 1-м контуре после разрыва Ду 200?',
      options: [
        'Сначала ГЕ-1 (5,9 МПа) → затем САОЗ НД (2,45 МПа) → затем САОЗ ВД (7,9 МПа)',
        'Сначала САОЗ ВД JND (ниже 7,9 МПа) → затем пассивные ГЕ-1 JNG50…80 (ниже 5,9 МПа) → затем САОЗ НД JNG-1 (ниже 2,45 МПа)',
        'Все три системы включаются одновременно сразу при падении давления ниже 13,7 МПа'
      ],
      correct: 1,
      explain: 'По мере снижения давления над зоной первой подачу начинает активная САОЗ высокого давления JND (< 7,9 МПа), затем сжатый азот пассивных гидроёмкостей ГЕ-1 выдавливает раствор бора (< 5,9 МПа), и на глубоком расхолаживании подключается САОЗ низкого давления JNG-1 (< 2,45 МПа).',
      action: { label: 'Открыть течь Ду 200 на разрезе →', launch: 'systems', scenario: 'loca' },
      theory: { label: 'Системы безопасности в «Теории»', tab: 'safety' }
    },
    {
      id: 'case-4',
      tag: 'Полное обесточивание · Проект В-491',
      question: 'При потере всех источников переменного тока (включая дизель-генераторы) как отводится остаточное тепло от ВВЭР-1200 (В-491)?',
      options: [
        'Пассивной водоохлаждаемой системой СПОТ ПГ (JNB) через ТОАР в баки БАОТ (4 × 538 м³, автономность 24 ч)',
        'Воздушными теплообменниками на крыше машзала (СПОТ В) и второй ступенью гидроёмкостей ГЕ-2',
        'Насосами аварийного ввода бора JDH от аккумуляторных батарей'
      ],
      correct: 0,
      explain: 'В проекте В-491 (ЛАЭС-2) пассивный отвод тепла от парогенераторов (JNB) выполнен водоохлаждаемым: пар конденсируется в 16 секциях ТОАР на канал, погружённых в баки БАОТ (4 × 538 м³). ГЕ-2 и воздушная СПОТ — это решения другого проекта (В-392М).',
      action: { label: 'Запустить обесточивание →', launch: 'systems', scenario: 'blackout' },
      theory: { label: 'Пассивные системы В-491', tab: 'safety' }
    },
    {
      id: 'case-5',
      tag: 'Второй контур · Сброс нагрузки',
      question: 'Турбина резко сбросила нагрузку при работающем конденсаторе, и давление пара P₂ пошло вверх от 7,0 МПа. Какая арматура паросброса откроется первой?',
      options: [
        'БРУ-А (сброс в атмосферу, уставка открытия 7,7 МПа)',
        'БРУ-К (сброс в конденсатор, открытие 7,3 МПа, регулирование 6,9 МПа)',
        'ИПУ ПГ 1-й ступени (открытие 8,7 МПа)'
      ],
      correct: 1,
      explain: 'По пособию [ТЦ] при наличии вакуума в конденсаторе первой открывается БРУ-К при P₂ = 7,3 МПа (держит 6,9 МПа). БРУ-А вступает при 7,7 МПа, а импульсные предохранительные устройства ПГ защищают корпус ПГ лишь при 8,7 и 8,9 МПа.',
      theory: { label: 'Паросброс 2-го контура', tab: 'thermohydraulics' }
    },
    {
      id: 'case-6',
      tag: 'Физика зоны · Обратная связь',
      question: 'При внезапном вводе положительной реактивности температура керамики UO₂ подскакивает быстрее, чем успевает прогреться вода. Что первым тормозит мощность?',
      options: [
        'Доплер-эффект: тепловое движение ядер ²³⁸U уширяет резонансы захвата нейтронов',
        'Выброс ксенона-135 из таблеток UO₂',
        'Механическое расширение корпуса реактора'
      ],
      correct: 0,
      explain: 'Температурный коэффициент топлива (Доплер-эффект, α_D) действует практически мгновенно вместе с ростом температуры таблетки UO₂, ещё до передачи тепла через оболочку твэла воде теплоносителя.',
      theory: { label: 'Доплер-эффект в «Теории»', tab: 'feedbacks' }
    }
  ];

  const KKS_ITEMS = [
    {
      code: 'JND',
      name: 'САОЗ высокого давления',
      desc: '4 × 100 %, подача 150 м³/ч (напор 650 м вод. ст.), впрыск при давлении над зоной ниже 7,9 МПа.',
      distractors: ['JNG-1', 'JNB', 'JDH']
    },
    {
      code: 'JNG-1',
      name: 'САОЗ низкого давления (JNG10…40)',
      desc: '4 × 100 %, 750 м³/ч (напор 150 м), подключение при давлении в 1-м контуре ниже 2,45 МПа.',
      distractors: ['JND', 'JMN', 'LAB']
    },
    {
      code: 'JNG50…80',
      name: 'Гидроёмкости ГЕ-1',
      desc: '4 × 60 м³ борированной воды (≥16 г/кг H₃BO₃) под давлением азота 5,9 МПа; подача в напорную камеру.',
      distractors: ['JNB90', 'JND', 'JMP']
    },
    {
      code: 'JNB',
      name: 'СПОТ ПГ (JNB10…40)',
      desc: 'Пассивное расхолаживание через ПГ: 4 × 33,3 %, 16 секций ТОАР на канал в баках БАОТ (4 × 538 м³), 24 ч.',
      distractors: ['JMP', 'JNA', 'LBA']
    },
    {
      code: 'JDH',
      name: 'Система аварийного ввода бора',
      desc: '4 × 50 %, 14,5 м³/ч при напоре 2500 м (≈24,5 МПа) из баков борного концентрата 40 г/кг (JNK10/40BB002).',
      distractors: ['KBA', 'JND', 'JMN']
    },
    {
      code: 'JMN',
      name: 'Спринклерная система ГО',
      desc: '4 × 50 %, орошение объёма гермооболочки с баками химреагентов 2 × 15 м³ для снижения давления пара.',
      distractors: ['JMP', 'JNG-1', 'FAK']
    },
    {
      code: 'LBA',
      name: 'Система свежего пара',
      desc: 'Магистрали насыщенного пара (7,0 МПа, 285,8 °C) от парогенераторов ПГВ-1000МКП к турбине К-1200.',
      distractors: ['LAB', 'LCA', 'LAD']
    },
    {
      code: 'LAB',
      name: 'Система питательной воды',
      desc: 'Подача очищенной и подогретой до 225 °C воды 2-го контура обратно в парогенераторы.',
      distractors: ['LBA', 'LAA', 'LCC']
    }
  ];

  const KKS_CHEATSHEET = [
    ['JEC10, JEC30', 'Петли 1-го контура (16,2 МПа, 298,6 / 329,7 °C)', '[КН]'],
    ['KBA', 'Подпитка-продувка 1-го контура (борное регулирование)', '[КН]'],
    ['JND', 'САОЗ высокого давления (4 × 100 %, пуск при P₁ < 7,9 МПа)', '[КН], [Р2]'],
    ['JNG-1 (JNG10…40)', 'САОЗ низкого давления (4 × 100 %, P₁ < 2,45 МПа)', '[КН], [Р2]'],
    ['JNG50…80', 'Пассивные гидроёмкости ГЕ-1 (4 × 60 м³, азот 5,9 МПа)', '[КН], [ТЦ]'],
    ['JDH', 'Аварийный ввод бора (баки JNK10/40BB002, 40 г/кг)', '[КН], [Р2]'],
    ['JNA', 'Отвод остаточного тепла на расхолаживании (4 × 50 %)', '[КН]'],
    ['JNB (JNB10…40)', 'СПОТ ПГ: 16 секций ТОАР на канал, баки БАОТ 4 × 538 м³', '[КН], [Р2]'],
    ['JMP', 'СПОТ защитной оболочки (4 × 33,3 %, 16 × 75 м²)', '[КН], [Р2]'],
    ['JMN', 'Спринклерная система гермооболочки (4 × 50 %)', '[КН]'],
    ['JNB90 / KBD10BB001', 'Вода из шахты ревизии ВКУ (УЛР) / бак щёлочи 42 % NaOH', '[КН]'],
    ['FAK', 'Охлаждение бассейна выдержки отработанного топлива', '[КН]'],
    ['LBA / LAB', 'Свежий пар (7,0 МПа) / питательная вода ПГ (225 °C)', '[ТЦ], [Р2]'],
    ['LCA / LCC / LAA / LAD', 'Конденсат / ПНД / деаэратор (0,871 МПа) / ПВД', '[ТЦ], [Р2]']
  ];

  function esc(s) {
    return String(s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function loadState() {
    const def = { done: {}, kksSolved: {} };
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return def;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return def;
      return {
        done: parsed.done && typeof parsed.done === 'object' ? { ...parsed.done } : {},
        kksSolved: parsed.kksSolved && typeof parsed.kksSolved === 'object' ? { ...parsed.kksSolved } : {}
      };
    } catch (_err) {
      return def;
    }
  }

  function saveState(state) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (_err) {}
  }

  function getTrack() {
    return 'starter';
  }

  function buildLaunchAttrs(act) {
    const parts = [`data-hub-launch="${esc(act.launch)}"`];
    if (act.scenario) parts.push(`data-hub-scenario="${esc(act.scenario)}"`);
    if (act.coreSub) parts.push(`data-hub-core-sub="${esc(act.coreSub)}"`);
    if (act.subMode) parts.push(`data-hub-sub-mode="${esc(act.subMode)}"`);
    return parts.join(' ');
  }

  // ===========================================================================
  // 1. СЕКЦИЯ НА ГЛАВНОЙ (#hub-plan): МИР 1 ОТКРЫТ, МИР 2 «В РАЗРАБОТКЕ»
  // ===========================================================================

  function renderPlanSection() {
    return `
      <section class="hub-hall lp-plan-hall" id="hub-plan" aria-labelledby="hallPlanTitle">
        <div class="hub-hall-head">
          <span class="hub-hall-kicker">Обучение</span>
          <h2 class="hub-hall-title" id="hallPlanTitle">Выберите направление</h2>
        </div>

        <div class="lp-track-doors">
          <article class="lp-track-door lp-track-door--starter">
            <img
              class="hub-knowledge-bg"
              src="img/basics/cooling_towers.jpg"
              style="object-position: center 44%;"
              alt="Градирни атомной электростанции"
              decoding="async"
            >
            <div class="lp-track-door-scrim" aria-hidden="true"></div>
            <div class="lp-track-door-top">
              <span class="hub-badge hub-badge-active"><span class="hub-badge-dot" aria-hidden="true"></span>Доступен сейчас</span>
            </div>
            <div class="lp-track-door-body">
              <h3 class="lp-track-door-title">
                <button type="button" class="lp-track-door-trigger" data-hub-subpage="learn/starter">Атомная энергетика с нуля</button>
              </h3>
              <p class="lp-track-door-desc">Физика ядра, цепная реакция, устройство реактора ВВЭР, радиация и безопасность — с живыми моделями прямо в тексте.</p>
              <span class="lp-track-door-cta" aria-hidden="true">Открыть курс →</span>
            </div>
          </article>

          <article class="lp-track-door lp-track-door--soon">
            <img
              class="hub-knowledge-bg"
              src="img/basics/control_room_balakovo.jpg"
              style="object-position: center 42%;"
              alt="Блочный щит управления энергоблока ВВЭР"
              decoding="async"
            >
            <div class="lp-track-door-scrim" aria-hidden="true"></div>
            <div class="lp-track-door-top">
              <span class="hub-badge">В разработке</span>
            </div>
            <div class="lp-track-door-body">
              <h3 class="lp-track-door-title">Инженерный практикум ВВЭР-1200</h3>
              <p class="lp-track-door-desc">Учебные смены, реактивность, йодная яма Xe-135 и разбор аварий на живом пульте БЩУ В-491.</p>
            </div>
          </article>
        </div>
      </section>`;
  }

  function unmountPlanSection() {}
  function mountPlanSection() {}

  // ===========================================================================
  // 2. ОГЛАВЛЕНИЕ МИРА 1 (#hub/learn, #hub/learn/starter) — whatisnuclear стиль
  // ===========================================================================

  function renderStarterHubHtml() {
    const sectionsHtml = STARTER_SECTIONS.map(sec => {
      const itemsHtml = sec.chapters.map(ch => {
        if (ch.ready && ch.subpage) {
          return `
            <li class="lp-curr-item is-ready">
              <button type="button" class="lp-curr-link" data-hub-subpage="${esc(ch.subpage)}">
                <span class="lp-curr-num">${esc(ch.num)}</span>
                <span class="lp-curr-title">${esc(ch.title)}</span>
                <span class="lp-curr-arrow" aria-hidden="true">→</span>
              </button>
            </li>`;
        }
        return `
          <li class="lp-curr-item is-soon">
            <span class="lp-curr-static">
              <span class="lp-curr-num">${esc(ch.num)}</span>
              <span class="lp-curr-title">${esc(ch.title)}</span>
              <span class="lp-curr-soon">в разработке</span>
            </span>
          </li>`;
      }).join('');

      return `
        <section class="lp-curr-col" aria-label="${esc(sec.title)}">
          <div class="lp-curr-head">
            <span class="lp-curr-kicker">${esc(sec.num)}</span>
            <h3 class="lp-curr-col-title">${esc(sec.title)}</h3>
          </div>
          <ul class="lp-curr-list" role="list">
            ${itemsHtml}
          </ul>
        </section>`;
    }).join('');

    return `
      <div class="lp-starter-hub">
        <div class="lp-starter-topbar">
          <button type="button" class="hub-btn hub-btn-ghost" data-hub-back>← На главную</button>
        </div>

        <header class="lp-starter-head">
          <span class="lp-panel-kicker">Курс с нуля · Физика и устройство АЭС</span>
          <h1 class="lp-starter-title" tabindex="-1">Как устроена ядерная энергия</h1>
          <p class="lp-starter-lead">Последовательный разбор от самой природы ядерной энергии и плотности топлива до устройства ВВЭР-1200, радиации, отходов и реальных ограничений — без скучных пересказов и тестов ради галочки, с живыми моделями прямо в тексте.</p>
        </header>

        <article class="lp-featured-ch">
          <div class="lp-featured-media">
            <img src="img/why/uranium_pellet.jpg" alt="Таблетка ядерного топлива из диоксида урана" decoding="async">
          </div>
          <div class="lp-featured-body">
            <span class="lp-featured-kicker">Глава 01 · Доступна сейчас</span>
            <h2 class="lp-featured-title">
              <button type="button" class="lp-featured-trigger" data-hub-subpage="learn/starter/ch1">Что такое ядерная энергия?</button>
            </h2>
            <p class="lp-featured-desc">Откуда в атомном ядре в миллионы раз больше энергии на килограмм, чем в угле и нефти, как работает деление, как выглядит топливо ВВЭР-1200 в реальном размере рядом с батарейкой AA, что с выбросами CO₂ и отходами — и какие у АЭС честные минусы.</p>
            <ul class="lp-featured-tags" aria-label="Внутри главы">
              <li>Плотность энергии (1 кг)</li>
              <li>Деление ²³⁵U / ²³⁸U</li>
              <li>3D-твэл 1:1 с AA</li>
              <li>Выбросы, ОЯТ и минусы</li>
            </ul>
            <span class="lp-featured-cta" aria-hidden="true">Открыть главу 01 →</span>
          </div>
        </article>

        <section class="lp-curriculum" aria-labelledby="lpCurrHeading">
          <h2 class="lp-curriculum-heading" id="lpCurrHeading">Программа курса</h2>
          <div class="lp-curriculum-grid">
            ${sectionsHtml}
          </div>
        </section>
      </div>`;
  }

  // ===========================================================================
  // 3. МИР 2 «В РАЗРАБОТКЕ» (#hub/learn/student)
  // ===========================================================================

  function renderStudentSoonHtml() {
    return `
      <div class="lp-starter-hub">
        <div class="lp-starter-topbar">
          <button type="button" class="hub-btn hub-btn-ghost" data-hub-back>← На главную</button>
        </div>
        <section class="lp-soon-card">
          <span class="hub-badge">В разработке</span>
          <h1 class="lp-starter-title" tabindex="-1">Инженерный практикум ВВЭР-1200 (В-491)</h1>
          <p class="lp-starter-lead">Полноценный практикум с учебными сменами, реактивностью, йодной ямой Xe-135 и разбором проектных аварий откроется после проработки базового курса «С нуля». Пока доступны живой пульт БЩУ и самопроверка кодов KKS.</p>
          <div class="lp-soon-actions">
            <button type="button" class="hub-btn hub-btn-primary" data-hub-subpage="learn/starter">Перейти к курсу с нуля →</button>
            <button type="button" class="hub-btn hub-btn-secondary" data-hub-launch="systems">Открыть симулятор БЩУ</button>
            <button type="button" class="hub-btn hub-btn-ghost" data-hub-subpage="trainer-kks">Кейсы и коды KKS</button>
          </div>
        </section>
      </div>`;
  }

  // ===========================================================================
  // 4. САМОПРОВЕРКА В-491 (#hub/trainer-kks)
  // ===========================================================================

  function renderKksTrainerHtml() {
    const casesHtml = CASES_V491.map((c, idx) => {
      const optsHtml = c.options.map((opt, oi) => `
        <button type="button" class="lp-case-opt" data-lp-case-opt="${esc(c.id)}:${oi}">
          <span class="lp-case-letter">${String.fromCharCode(65 + oi)}</span>
          <span>${esc(opt)}</span>
        </button>`).join('');

      const actionBtn = c.action
        ? (c.action.subpage
          ? `<button type="button" class="hub-btn hub-btn-secondary" data-hub-subpage="${esc(c.action.subpage)}">${esc(c.action.label)}</button>`
          : `<button type="button" class="hub-btn hub-btn-secondary" ${buildLaunchAttrs(c.action)}>${esc(c.action.label)}</button>`)
        : '';

      const theoryBtn = c.theory
        ? `<button type="button" class="hub-btn hub-btn-ghost" data-hub-theory="${esc(c.theory.tab)}">${esc(c.theory.label)}</button>`
        : '';

      return `
        <article class="lp-panel lp-case-card" data-lp-case-card="${esc(c.id)}">
          <div class="lp-case-head">
            <span class="lp-case-tag">${esc(c.tag)}</span>
            <span class="lp-case-num">Кейс ${idx + 1} / ${CASES_V491.length}</span>
          </div>
          <h3 class="lp-case-q">${esc(c.question)}</h3>
          <div class="lp-case-opts" role="group" aria-label="Варианты ответа для кейса ${idx + 1}">
            ${optsHtml}
          </div>
          <div class="lp-case-explain" data-lp-case-explain="${esc(c.id)}" hidden>
            <div class="lp-case-verdict" data-lp-case-verdict="${esc(c.id)}"></div>
            <p class="lp-case-explain-text">${esc(c.explain)}</p>
            <div class="lp-case-links">
              ${actionBtn}
              ${theoryBtn}
            </div>
          </div>
        </article>`;
    }).join('');

    const cheatRowsHtml = KKS_CHEATSHEET.map(([code, desc, src]) => `
      <tr>
        <th scope="row" class="lp-kks-code-cell">${esc(code)}</th>
        <td>${esc(desc)}</td>
        <td class="lp-kks-src-cell">${esc(src)}</td>
      </tr>`).join('');

    return `
      <div class="hub-inner lp-sub-inner">
        <div class="hub-subpage-bar">
          <button type="button" class="hub-btn hub-btn-ghost" data-hub-back>← На главную</button>
          <div class="hub-subpage-actions">
            <button type="button" class="hub-btn hub-btn-secondary" data-hub-subpage="learn/starter">← К курсу с нуля</button>
            <button type="button" class="hub-btn hub-btn-primary" data-hub-theory="sources">Теория и источники</button>
          </div>
        </div>

        <header class="hub-sub-hero lp-sub-hero">
          <div class="hub-tag">Самопроверка по проекту В-491 (ВВЭР-1200) · Подтверждённые данные и KKS</div>
          <h1 class="hub-title" tabindex="-1">Кейсы и коды KKS В-491</h1>
          <p class="hub-subtitle">Инженерные задачи «Что будет, если…?» с переходом в симулятор и тренировка подтверждённых кодов систем АЭС по источникам [КН], [ТЦ] и [Р2].</p>
        </header>

        <div class="lp-prac-bar">
          <div class="lp-prac-tabs" role="tablist" aria-label="Режимы самопроверки В-491">
            <button type="button" class="lp-prac-tab is-active" role="tab" id="lpPracTabCases" aria-selected="true" aria-controls="lpPracPanelCases" data-lp-prac-tab="cases">
              Ситуации: что будет, если…? <span class="lp-prac-count" id="lpCasesScore">0 / ${CASES_V491.length}</span>
            </button>
            <button type="button" class="lp-prac-tab" role="tab" id="lpPracTabKks" aria-selected="false" aria-controls="lpPracPanelKks" tabindex="-1" data-lp-prac-tab="kks">
              Тренажёр кодов KKS В-491 <span class="lp-prac-count" id="lpKksScore">0 / ${KKS_ITEMS.length}</span>
            </button>
          </div>
          <div class="lp-prac-status" id="lpPracDoneBadge" hidden>Раздел самопроверки пройден ✓</div>
        </div>

        <section id="lpPracPanelCases" role="tabpanel" aria-labelledby="lpPracTabCases" class="lp-prac-panel">
          <div class="lp-prac-toolbar">
            <p class="lp-prac-hint">Выберите вариант ответа — сразу откроется инженерный разбор и кнопка для проверки режима в симуляторе.</p>
            <button type="button" class="lp-mini-reset" id="lpCasesReset">Пройти заново</button>
          </div>
          <div class="lp-cases-grid">
            ${casesHtml}
          </div>
        </section>

        <section id="lpPracPanelKks" role="tabpanel" aria-labelledby="lpPracTabKks" class="lp-prac-panel" hidden>
          <div class="lp-panel lp-kks-quiz-card" id="lpKksQuizBox"></div>

          <details class="lp-panel lp-kks-cheat">
            <summary class="lp-kks-cheat-summary">
              <span>Шпаргалка подтверждённых кодов KKS проекта В-491</span>
              <span class="lp-kks-cheat-tag">${KKS_CHEATSHEET.length} позиций · разд. 3.5</span>
            </summary>
            <div class="lp-kks-table-wrap">
              <table class="lp-kks-table">
                <thead>
                  <tr>
                    <th scope="col">Код KKS</th>
                    <th scope="col">Система / магистраль</th>
                    <th scope="col">Источник</th>
                  </tr>
                </thead>
                <tbody>
                  ${cheatRowsHtml}
                </tbody>
              </table>
            </div>
          </details>
        </section>
      </div>`;
  }

  function mountKksTrainer(container) {
    const tabBtns = Array.from(container.querySelectorAll('[data-lp-prac-tab]'));
    const panelCases = container.querySelector('#lpPracPanelCases');
    const panelKks = container.querySelector('#lpPracPanelKks');
    const casesScoreEl = container.querySelector('#lpCasesScore');
    const kksScoreEl = container.querySelector('#lpKksScore');
    const doneBadgeEl = container.querySelector('#lpPracDoneBadge');
    const kksBox = container.querySelector('#lpKksQuizBox');
    const casesResetBtn = container.querySelector('#lpCasesReset');

    let activeTab = 'cases';
    let kksIndex = 0;
    let kksAnswered = false;
    let kksLastCorrect = false;
    let kksLastChoice = '';
    const sessionCasePicked = {};

    const syncTotals = () => {
      const st = loadState();
      const solvedCases = CASES_V491.filter(c => Boolean(st.kksSolved[c.id])).length;
      const solvedKks = KKS_ITEMS.filter(k => Boolean(st.kksSolved[`kks-${k.code}`])).length;
      if (casesScoreEl) casesScoreEl.textContent = `${solvedCases} / ${CASES_V491.length}`;
      if (kksScoreEl) kksScoreEl.textContent = `${solvedKks} / ${KKS_ITEMS.length}`;

      const totalCorrect = solvedCases + solvedKks;
      const passed = solvedCases >= 5 || totalCorrect >= 10;
      if (passed && !st.done['student-3']) {
        st.done['student-3'] = true;
        saveState(st);
      }
      if (doneBadgeEl) doneBadgeEl.hidden = !Boolean(loadState().done['student-3']);
    };

    const switchTab = nextTab => {
      activeTab = nextTab === 'kks' ? 'kks' : 'cases';
      tabBtns.forEach(btn => {
        const isSel = btn.dataset.lpPracTab === activeTab;
        btn.classList.toggle('is-active', isSel);
        btn.setAttribute('aria-selected', isSel ? 'true' : 'false');
        btn.setAttribute('tabindex', isSel ? '0' : '-1');
      });
      if (panelCases) panelCases.hidden = activeTab !== 'cases';
      if (panelKks) panelKks.hidden = activeTab !== 'kks';
    };

    const renderCasesFromState = () => {
      const st = loadState();
      CASES_V491.forEach(c => {
        const card = container.querySelector(`[data-lp-case-card="${c.id}"]`);
        const explainEl = container.querySelector(`[data-lp-case-explain="${c.id}"]`);
        const verdictEl = container.querySelector(`[data-lp-case-verdict="${c.id}"]`);
        if (!card || !explainEl || !verdictEl) return;

        const solvedBefore = Boolean(st.kksSolved[c.id]);
        const pickedIdx = Object.prototype.hasOwnProperty.call(sessionCasePicked, c.id)
          ? sessionCasePicked[c.id]
          : (solvedBefore ? c.correct : null);

        card.querySelectorAll('[data-lp-case-opt]').forEach((btn, idx) => {
          btn.classList.remove('is-correct', 'is-wrong');
          if (pickedIdx !== null) {
            if (idx === c.correct) btn.classList.add('is-correct');
            else if (idx === pickedIdx) btn.classList.add('is-wrong');
          }
        });

        if (pickedIdx !== null) {
          const ok = pickedIdx === c.correct;
          explainEl.hidden = false;
          verdictEl.textContent = ok ? 'Верно' : 'Не совсем так — разбор:';
          verdictEl.className = `lp-case-verdict ${ok ? 'is-ok' : 'is-err'}`;
        } else {
          explainEl.hidden = true;
          verdictEl.textContent = '';
        }
      });
      syncTotals();
    };

    const buildKksOptions = item => {
      const pool = [item.code, ...item.distractors];
      const shift = kksIndex % pool.length;
      return pool.slice(shift).concat(pool.slice(0, shift));
    };

    const renderKksQuestion = () => {
      if (!kksBox) return;
      const item = KKS_ITEMS[kksIndex];
      const opts = buildKksOptions(item);
      const st = loadState();
      const solvedCount = KKS_ITEMS.filter(k => Boolean(st.kksSolved[`kks-${k.code}`])).length;

      const btnsHtml = opts.map(code => {
        let cls = 'lp-kks-choice';
        if (kksAnswered) {
          if (code === item.code) cls += ' is-correct';
          else if (code === kksLastChoice) cls += ' is-wrong';
        }
        return `<button type="button" class="${cls}" data-lp-kks-pick="${esc(code)}">${esc(code)}</button>`;
      }).join('');

      const feedbackHtml = kksAnswered ? `
        <div class="lp-kks-feedback ${kksLastCorrect ? 'is-ok' : 'is-err'}">
          <strong>${kksLastCorrect ? 'Верно!' : `Правильный код: ${esc(item.code)}`}</strong>
          <span>${esc(item.name)} — ${esc(item.desc)}</span>
        </div>` : '';

      kksBox.innerHTML = `
        <div class="lp-kks-quiz-head">
          <div>
            <span class="lp-panel-kicker">Вопрос ${kksIndex + 1} из ${KKS_ITEMS.length} · Освоено кодов: ${solvedCount}/${KKS_ITEMS.length}</span>
            <h2 class="lp-kks-quiz-title">Какой код KKS соответствует системе?</h2>
          </div>
          <div class="lp-kks-nav-btns">
            <button type="button" class="lp-mini-reset" data-lp-kks-prev${kksIndex === 0 ? ' disabled' : ''}>← Назад</button>
            <button type="button" class="lp-mini-reset" data-lp-kks-next>${kksIndex === KKS_ITEMS.length - 1 ? 'Сначала ↻' : 'Следующий →'}</button>
          </div>
        </div>
        <div class="lp-kks-prompt-box">
          <div class="lp-kks-prompt-name">${esc(item.name)}</div>
          <p class="lp-kks-prompt-desc">${esc(item.desc)}</p>
        </div>
        <div class="lp-kks-choices" role="group" aria-label="Выбор кода KKS">
          ${btnsHtml}
        </div>
        ${feedbackHtml}`;
    };

    const onClick = e => {
      const tabBtn = e.target.closest('[data-lp-prac-tab]');
      if (tabBtn && container.contains(tabBtn)) {
        switchTab(tabBtn.dataset.lpPracTab);
        if (window.sound && typeof window.sound.click === 'function') window.sound.click(640);
        return;
      }

      const caseOpt = e.target.closest('[data-lp-case-opt]');
      if (caseOpt && container.contains(caseOpt)) {
        const [caseId, idxStr] = (caseOpt.dataset.lpCaseOpt || '').split(':');
        const idx = parseInt(idxStr, 10);
        const found = CASES_V491.find(c => c.id === caseId);
        if (!found || Number.isNaN(idx)) return;
        sessionCasePicked[caseId] = idx;
        if (idx === found.correct) {
          const st = loadState();
          st.kksSolved[caseId] = true;
          saveState(st);
          if (window.sound && typeof window.sound.click === 'function') window.sound.click(720);
        } else if (window.sound && typeof window.sound.click === 'function') {
          window.sound.click(480);
        }
        renderCasesFromState();
        return;
      }

      const kksPick = e.target.closest('[data-lp-kks-pick]');
      if (kksPick && container.contains(kksPick)) {
        const item = KKS_ITEMS[kksIndex];
        const chosen = kksPick.dataset.lpKksPick;
        kksAnswered = true;
        kksLastChoice = chosen;
        kksLastCorrect = chosen === item.code;
        if (kksLastCorrect) {
          const st = loadState();
          st.kksSolved[`kks-${item.code}`] = true;
          saveState(st);
          if (window.sound && typeof window.sound.click === 'function') window.sound.click(740);
        } else if (window.sound && typeof window.sound.click === 'function') {
          window.sound.click(480);
        }
        renderKksQuestion();
        syncTotals();
        return;
      }

      if (e.target.closest('[data-lp-kks-prev]')) {
        if (kksIndex > 0) {
          kksIndex -= 1;
          kksAnswered = false;
          kksLastChoice = '';
          renderKksQuestion();
        }
        return;
      }

      if (e.target.closest('[data-lp-kks-next]')) {
        kksIndex = (kksIndex + 1) % KKS_ITEMS.length;
        kksAnswered = false;
        kksLastChoice = '';
        renderKksQuestion();
      }
    };

    const onCasesReset = () => {
      const st = loadState();
      CASES_V491.forEach(c => {
        delete st.kksSolved[c.id];
        delete sessionCasePicked[c.id];
      });
      saveState(st);
      renderCasesFromState();
      if (window.sound && typeof window.sound.click === 'function') window.sound.click(580);
    };

    container.addEventListener('click', onClick);
    if (casesResetBtn) casesResetBtn.addEventListener('click', onCasesReset);

    renderCasesFromState();
    renderKksQuestion();
    switchTab('cases');

    return () => {
      container.removeEventListener('click', onClick);
      if (casesResetBtn) casesResetBtn.removeEventListener('click', onCasesReset);
    };
  }

  // ===========================================================================
  // 5. ПУБЛИЧНЫЙ API МОДУЛЯ
  // ===========================================================================

  let activeViewCleanup = null;

  function has(key) {
    return (
      key === 'learn' ||
      key === 'learn/starter' ||
      key === 'learn/starter/ch1' ||
      key === 'learn/student' ||
      key === 'trainer-kks'
    );
  }

  function render(key) {
    if (key === 'learn' || key === 'learn/starter') return renderStarterHubHtml();
    if (key === 'learn/starter/ch1') {
      return window.REACTOR_STARTER_CH1 ? window.REACTOR_STARTER_CH1.renderHtml() : renderStarterHubHtml();
    }
    if (key === 'learn/student') return renderStudentSoonHtml();
    if (key === 'trainer-kks') return renderKksTrainerHtml();
    return '';
  }

  function unmount() {
    if (typeof activeViewCleanup === 'function') {
      activeViewCleanup();
      activeViewCleanup = null;
    }
  }

  function mount(container, pageKey) {
    unmount();
    if (!container) return;
    if (pageKey === 'learn/starter/ch1' && window.REACTOR_STARTER_CH1) {
      activeViewCleanup = window.REACTOR_STARTER_CH1.mount(container);
    } else if (pageKey === 'trainer-kks' || container.querySelector('#lpPracPanelCases')) {
      activeViewCleanup = mountKksTrainer(container);
    }
  }

  window.REACTOR_LEARNING = {
    has,
    getTrack,
    renderPlanSection,
    mountPlanSection,
    unmountPlanSection,
    render,
    mount,
    unmount
  };
})();
