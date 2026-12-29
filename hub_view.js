// =============================================================================
// ReactorLab — стартовая страница платформы (#hub)
// Архитектурный формат «коридора картин и дверей»:
//   - полноэкранный Hero с плавным переливом в фон;
//   - Зал 1: О чём платформа + двери «Простыми словами» и «Почему атом»;
//   - Зал 2: Установки и учебные симуляторы (В-491 флагман + ВВР-К / Критстенд ИЯФ РК);
//   - Зал 3: Направления ядерных технологий (4 портретные двери с фото);
//   - Зал 4: Дверь Истории (атома / сайта / автора) + Вузы и Базис.
// Навигация вынесена в выпадающие popover-меню верхней шапки (#hubTopNav).
// =============================================================================
(function () {
  'use strict';

  const DIRECTIONS = [
    {
      id: 'fission',
      title: 'Ядерная энергетика',
      img: 'img/pillar_fission.jpg',
      alt: 'Ядерная энергетика — свечение Черенкова в активной зоне реактора'
    },
    {
      id: 'fusion',
      title: 'Термоядерный синтез',
      img: 'img/pillar_fusion.jpg',
      alt: 'Термоядерный синтез — высокотемпературная плазма в токамаке'
    },
    {
      id: 'accelerator',
      title: 'Ускорители частиц',
      img: 'img/pillar_accelerator.jpg',
      alt: 'Ускорители частиц — детектор на коллайдере'
    },
    {
      id: 'medicine',
      title: 'Ядерная медицина',
      img: 'img/pillar_medicine.jpg',
      alt: 'Ядерная медицина — комплекс протонной терапии'
    }
  ];

  function esc(s) {
    return String(s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function renderHeroAtomSvg() {
    const cx = 210;
    const cy = 210;
    const step = 20;
    const meshLines = [];

    const warpOffset = (vx, vy) => {
      const r = Math.hypot(vx, vy);
      const bulge = 18 * Math.exp(-(r * r) / (115 * 115));
      return { r, bulge };
    };

    for (let i = -1; i <= 21; i += 1) {
      const x0 = i * step;
      const pts = [];
      for (let y = 20; y <= 404; y += 12) {
        const vx = x0 - cx;
        const { r, bulge } = warpOffset(vx, y - cy);
        const dx = (vx / Math.max(r, 1)) * bulge + 4 * Math.sin(y * 0.024 + i * 0.5);
        pts.push(`${(x0 + dx).toFixed(1)},${y.toFixed(1)}`);
      }
      meshLines.push(`<polyline points="${pts.join(' ')}" fill="none" stroke="#89C5EB" stroke-width="0.7" opacity="0.24"/>`);
    }

    for (let j = -1; j <= 21; j += 1) {
      const y0 = j * step;
      const pts = [];
      for (let x = 20; x <= 404; x += 12) {
        const vy = y0 - cy;
        const { r, bulge } = warpOffset(x - cx, vy);
        const dy = (vy / Math.max(r, 1)) * bulge + 4 * Math.cos(x * 0.024 + j * 0.5);
        pts.push(`${x.toFixed(1)},${(y0 + dy).toFixed(1)}`);
      }
      meshLines.push(`<polyline points="${pts.join(' ')}" fill="none" stroke="#89C5EB" stroke-width="0.7" opacity="0.24"/>`);
    }

    const taperedEllipse = (rxOut, ryOut, rxIn, ryIn, dx, dy) =>
      `M ${-rxOut},0 A ${rxOut},${ryOut} 0 1,0 ${rxOut},0 A ${rxOut},${ryOut} 0 1,0 ${-rxOut},0 Z ` +
      `M ${dx - rxIn},${dy} A ${rxIn},${ryIn} 0 1,1 ${dx + rxIn},${dy} A ${rxIn},${ryIn} 0 1,1 ${dx - rxIn},${dy} Z`;

    const orbit1 = taperedEllipse(166, 52, 161.5, 48, 3, -1.8);
    const orbit2 = taperedEllipse(152, 46, 148.5, 43, -2.4, 1.5);
    const orbit3 = taperedEllipse(118, 37, 115.2, 34.5, 1.8, 1.2);
    const starPath = 'M 210,192 Q 213,207 228,210 Q 213,213 210,228 Q 207,213 192,210 Q 207,207 210,192 Z';

    return `
      <svg class="hub-hero-orbit" viewBox="0 0 420 420" fill="none" aria-hidden="true" focusable="false">
        <defs>
          <radialGradient id="heroAtomAura" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stop-color="#7CC2EC" stop-opacity="0.34"/>
            <stop offset="52%" stop-color="#2E5F8A" stop-opacity="0.14"/>
            <stop offset="100%" stop-color="#2E5F8A" stop-opacity="0"/>
          </radialGradient>
          <radialGradient id="heroMeshFade" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.9"/>
            <stop offset="58%" stop-color="#FFFFFF" stop-opacity="0.45"/>
            <stop offset="92%" stop-color="#FFFFFF" stop-opacity="0"/>
          </radialGradient>
          <mask id="heroMeshMask">
            <circle cx="210" cy="210" r="188" fill="url(#heroMeshFade)"/>
          </mask>
          <linearGradient id="heroOrbitGradA" x1="10%" y1="10%" x2="90%" y2="90%">
            <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.96"/>
            <stop offset="55%" stop-color="#9ED5F5" stop-opacity="0.70"/>
            <stop offset="100%" stop-color="#E2ECF3" stop-opacity="0.88"/>
          </linearGradient>
          <linearGradient id="heroOrbitGradB" x1="90%" y1="15%" x2="10%" y2="85%">
            <stop offset="0%" stop-color="#B8E3FB" stop-opacity="0.85"/>
            <stop offset="55%" stop-color="#58A8D8" stop-opacity="0.35"/>
            <stop offset="100%" stop-color="#E2ECF3" stop-opacity="0.85"/>
          </linearGradient>
          <filter id="heroCoreGlow" x="-60%" y="-60%" width="220%" height="220%">
            <feGaussianBlur stdDeviation="4.5" result="blur"/>
            <feMerge>
              <feMergeNode in="blur"/>
              <feMergeNode in="SourceGraphic"/>
            </feMerge>
          </filter>
        </defs>
        <circle cx="210" cy="210" r="185" fill="url(#heroAtomAura)"/>
        <g mask="url(#heroMeshMask)">${meshLines.join('')}</g>
        <circle cx="210" cy="210" r="184" stroke="#A5D0F0" stroke-opacity="0.16" stroke-width="0.9"/>
        <g transform="translate(210, 210)">
          <path d="${orbit3}" transform="rotate(84)" fill="#B6DFF8" fill-rule="evenodd" opacity="0.72"/>
          <path d="${orbit2}" transform="rotate(21)" fill="url(#heroOrbitGradB)" fill-rule="evenodd"/>
          <path d="${orbit1}" transform="rotate(-58)" fill="url(#heroOrbitGradA)" fill-rule="evenodd"/>
        </g>
        <circle cx="210" cy="210" r="34" fill="#7CC2EC" fill-opacity="0.18"/>
        <circle cx="210" cy="210" r="24" stroke="#CFE9FA" stroke-opacity="0.38" stroke-width="0.9"/>
        <path d="${starPath}" fill="#FFFFFF" filter="url(#heroCoreGlow)"/>
      </svg>`;
  }

  function renderOverviewHtml() {
    const directionsHtml = DIRECTIONS.map(d => `
      <article class="hub-door-portrait hub-nav-card">
        <img class="hub-door-bg" src="${esc(d.img)}" alt="${esc(d.alt)}" decoding="async">
        <div class="hub-door-scrim" aria-hidden="true"></div>
        <div class="hub-door-content">
          <h3 class="hub-door-title">
            <button type="button" class="hub-door-trigger" data-hub-subpage="${esc(d.id)}">${esc(d.title)}</button>
          </h3>
          <span class="hub-door-cta" aria-hidden="true">Перейти в раздел →</span>
        </div>
      </article>`).join('');

    return `
      <div class="hub-stage">
        <!-- ПОЛНОЭКРАННЫЙ HERO С ПЛАВНЫМ ПЕРЕЛИВОМ В ГЛАВНЫЙ КОРИДОР -->
        <section class="hub-hero-full" aria-labelledby="hubHeroTitle">
          <div class="hub-hero-inner">
            <div class="hub-hero-copy">
              <span class="hub-hero-eyebrow">Инженерная образовательная платформа</span>
              <h1 class="hub-hero-title" id="hubHeroTitle" tabindex="-1">ReactorLab</h1>
              <p class="hub-hero-lead">
                От понятных основ мирного атома до учебных симуляторов ядерных установок.
              </p>
              <div class="hub-hero-actions">
                <button type="button" class="hub-btn hub-btn-hero-primary" data-hub-subpage="learn/starter">Открыть обучение →</button>
                <button type="button" class="hub-btn hub-btn-hero-ghost" data-hub-scroll="hub-free-zone">Свободный обзор ↓</button>
              </div>
            </div>
            <div class="hub-hero-emblem">
              ${renderHeroAtomSvg()}
            </div>
          </div>
        </section>

        <!-- ЗОНА А · ДВЕ ДВЕРИ УЧЕБНЫХ ТРЕКОВ -->
        <div class="hub-corridor hub-corridor--tracks">
          ${window.REACTOR_LEARNING ? window.REACTOR_LEARNING.renderPlanSection() : ''}
        </div>

        <!-- ТОНКИЙ ПОЛНОШИРИННЫЙ РАЗДЕЛИТЕЛЬ -->
        <div class="hub-free-divider" id="hub-free-zone" role="separator" aria-label="Свободный обзор">
          <span class="hub-free-divider-line hub-free-divider-line--left" aria-hidden="true"></span>
          <span class="hub-free-divider-label">Свободный обзор</span>
          <span class="hub-free-divider-line hub-free-divider-line--right" aria-hidden="true"></span>
        </div>

        <!-- ЗОНА Б · КОРИДОР РАЗДЕЛОВ -->
        <div class="hub-corridor" id="hub-corridor">

          <!-- ЗОНА Б · 01 · С ЧЕГО НАЧАТЬ -->
          <section class="hub-hall" id="hub-intro" aria-labelledby="hallIntroTitle">
            <div class="hub-hall-head">
              <span class="hub-hall-kicker">01 · Основы</span>
              <h2 class="hub-hall-title" id="hallIntroTitle">С чего начать</h2>
            </div>
            <div class="hub-hall-knowledge">
              <article class="hub-knowledge-door">
                <img class="hub-knowledge-bg" src="img/npp_turbine_hall.jpg" style="object-position: center 45%;" alt="Машинный зал энергоблока ВВЭР с паровой турбиной" decoding="async">
                <div class="hub-knowledge-scrim" aria-hidden="true"></div>
                <div class="hub-knowledge-body">
                  <h3 class="hub-knowledge-title">
                    <button type="button" class="hub-knowledge-trigger" data-hub-subpage="basics">Как работает АЭС</button>
                  </h3>
                  <p class="hub-knowledge-lead">Два водных контура, парогенератор, турбина и барьеры защиты энергоблока.</p>
                  <span class="hub-knowledge-cta" aria-hidden="true">Открыть →</span>
                </div>
              </article>

              <article class="hub-knowledge-door">
                <img class="hub-knowledge-bg" src="img/why/akkuyu_build.jpg" style="object-position: center 50%;" alt="Строительство новых энергоблоков АЭС Аккую" decoding="async">
                <div class="hub-knowledge-scrim" aria-hidden="true"></div>
                <div class="hub-knowledge-body">
                  <h3 class="hub-knowledge-title">
                    <button type="button" class="hub-knowledge-trigger" data-hub-subpage="why-nuclear">Почему атомная энергетика развивается сейчас</button>
                  </h3>
                  <p class="hub-knowledge-lead">Плотность энергии топлива, стабильная генерация 24/7 и новые блоки в мире.</p>
                  <span class="hub-knowledge-cta" aria-hidden="true">Открыть →</span>
                </div>
              </article>
            </div>
          </section>

          <!-- 02 · УЧЕБНЫЕ СИМУЛЯТОРЫ УСТАНОВОК -->
          <section class="hub-hall" id="hub-modules" aria-labelledby="hallModulesTitle">
            <div class="hub-hall-head">
              <span class="hub-hall-kicker">02 · Практика и моделирование</span>
              <h2 class="hub-hall-title" id="hallModulesTitle">Учебные симуляторы установок</h2>
            </div>
            <div class="hub-hall-modules">
              <article class="hub-door-flagship">
                <img class="hub-door-bg" src="img/v491.jpg" alt="Энергоблок ВВЭР-1200" decoding="async">
                <div class="hub-door-scrim hub-door-scrim-strong" aria-hidden="true"></div>
                <div class="hub-door-top">
                  <span class="hub-badge hub-badge-active"><span class="hub-badge-dot" aria-hidden="true"></span>Доступен сейчас</span>
                </div>
                <div class="hub-flagship-body">
                  <span class="hub-flagship-sub">Водо-водяной энергоблок · Поколение III+</span>
                  <h3 class="hub-flagship-title">Энергоблок ВВЭР-1200</h3>
                  <p class="hub-flagship-desc">Разрез систем, пульт БЩУ, картограмма 163 ТВС, 3D-модель и паспорт установки.</p>
                  <div class="hub-flagship-actions">
                    <button type="button" class="hub-btn hub-btn-hero-primary" data-hub-launch="systems">Открыть симулятор →</button>
                    <button type="button" class="hub-btn hub-btn-hero-ghost" data-hub-launch="reactor">О реакторе</button>
                  </div>
                </div>
              </article>

              <div class="hub-modules-side">
                <article class="hub-door-side">
                  <img class="hub-door-bg" src="img/vvr_k.jpg" style="object-position: center 32%;" alt="Исследовательский реактор ВВР-К в Институте ядерной физики РК" decoding="async">
                  <div class="hub-door-scrim" aria-hidden="true"></div>
                  <div class="hub-door-top">
                    <span class="hub-badge">В разработке</span>
                  </div>
                  <div class="hub-side-body">
                    <h3 class="hub-side-title">Исследовательский реактор ВВР-К</h3>
                    <p class="hub-side-desc">Бассейновый реактор ИЯФ РК (6 МВт, Алматы) для нейтронных исследований и наработки изотопов.</p>
                  </div>
                </article>

                <article class="hub-door-side">
                  <img class="hub-door-bg" src="img/inp_critical_stand.jpg" style="object-position: center 58%;" alt="Критический стенд в Институте ядерной физики РК" decoding="async">
                  <div class="hub-door-scrim" aria-hidden="true"></div>
                  <div class="hub-door-top">
                    <span class="hub-badge">В разработке</span>
                  </div>
                  <div class="hub-side-body">
                    <h3 class="hub-side-title">Критический стенд ИЯФ РК</h3>
                    <p class="hub-side-desc">Физический реактор нулевой мощности в ИЯФ РК — база для проверки нейтронной физики и верификации моделей.</p>
                  </div>
                </article>
              </div>
            </div>
          </section>

          <!-- 03 · ЧЕТЫРЕ НАПРАВЛЕНИЯ ЯДЕРНЫХ ТЕХНОЛОГИЙ -->
          <section class="hub-hall" id="hub-directions" aria-labelledby="hallDirectionsTitle">
            <div class="hub-hall-head">
              <span class="hub-hall-kicker">03 · Обзор отрасли</span>
              <h2 class="hub-hall-title" id="hallDirectionsTitle">Четыре направления ядерных технологий</h2>
            </div>
            <div class="hub-hall-directions">${directionsHtml}</div>
          </section>

          <!-- 04 · ИСТОРИИ: НАУКА И МИРНЫЙ АТОМ -->
          <section class="hub-hall" id="hub-stories" aria-labelledby="hallStoriesTitle">
            <div class="hub-hall-head">
              <span class="hub-hall-kicker">04 · Истории</span>
              <h2 class="hub-hall-title" id="hallStoriesTitle">История атома и мирного атома</h2>
            </div>
            <div class="hub-hall-knowledge">
              <article class="hub-knowledge-door">
                <img class="hub-knowledge-bg hub-knowledge-bg--archive" src="img/history/solvay_1927.jpg" style="object-position: center 68%;" alt="Участники Пятого Сольвеевского конгресса в Брюсселе, 1927 год" decoding="async">
                <div class="hub-knowledge-scrim" aria-hidden="true"></div>
                <div class="hub-knowledge-body">
                  <h3 class="hub-knowledge-title">
                    <button type="button" class="hub-knowledge-trigger" data-hub-subpage="history">История атома</button>
                  </h3>
                  <p class="hub-knowledge-lead">От античной догадки до открытия электрона, ядра, квантов и кварков.</p>
                  <span class="hub-knowledge-cta" aria-hidden="true">Читать хронику →</span>
                </div>
              </article>

              <article class="hub-knowledge-door">
                <img class="hub-knowledge-bg hub-knowledge-bg--archive" src="img/peaceful/icebreaker_lenin.jpg" style="object-position: center 48%;" alt="Атомный ледокол «Ленин» у причала, 1959 год" decoding="async">
                <div class="hub-knowledge-scrim" aria-hidden="true"></div>
                <div class="hub-knowledge-body">
                  <h3 class="hub-knowledge-title">
                    <button type="button" class="hub-knowledge-trigger" data-hub-subpage="peaceful-atom">История мирного атома</button>
                  </h3>
                  <p class="hub-knowledge-lead">Первая АЭС в Обнинске, серия ВВЭР, атомный флот, медицина и уроки безопасности.</p>
                  <span class="hub-knowledge-cta" aria-hidden="true">Читать хронику →</span>
                </div>
              </article>
            </div>
          </section>

          <!-- 05 · ВУЗЫ И БАЗА ЗНАНИЙ -->
          <section class="hub-hall" id="hub-knowledge" aria-labelledby="hallKnowledgeTitle">
            <div class="hub-hall-head">
              <span class="hub-hall-kicker">05 · Учёба и база данных</span>
              <h2 class="hub-hall-title" id="hallKnowledgeTitle">Вузы и база знаний</h2>
            </div>
            <div class="hub-hall-knowledge">
              <article class="hub-knowledge-door">
                <img class="hub-knowledge-bg" src="img/universities_eth.jpg" style="object-position: center 32%;" alt="Главное здание Швейцарской высшей технической школы Цюриха (ETH Zürich)" decoding="async">
                <div class="hub-knowledge-scrim" aria-hidden="true"></div>
                <div class="hub-knowledge-body">
                  <h3 class="hub-knowledge-title">
                    <button type="button" class="hub-knowledge-trigger" data-hub-subpage="universities">Профильные вузы</button>
                  </h3>
                  <p class="hub-knowledge-lead">Университеты Казахстана и мира, профильные кафедры и установки для практики.</p>
                  <span class="hub-knowledge-cta" aria-hidden="true">Смотреть каталог →</span>
                </div>
              </article>

              <article class="hub-knowledge-door">
                <img class="hub-knowledge-bg" src="img/sources_delft_library.jpg" style="object-position: center 52%;" alt="Научная библиотека Делфтского технического университета (TU Delft)" decoding="async">
                <div class="hub-knowledge-scrim" aria-hidden="true"></div>
                <div class="hub-knowledge-body">
                  <h3 class="hub-knowledge-title">
                    <button type="button" class="hub-knowledge-trigger" data-hub-theory="sources">Теория и источники</button>
                  </h3>
                  <p class="hub-knowledge-lead">Уравнения модели ВВЭР-1200, допущения и проверенные учебники без выдуманных чисел.</p>
                  <span class="hub-knowledge-cta" aria-hidden="true">Открыть теорию и источники →</span>
                </div>
              </article>
            </div>
          </section>

          <footer class="hub-footer">
            <div class="hub-footer-row">
              <div class="hub-footer-brand">
                <strong>ReactorLab</strong>
                <span>Учебная модель, не для расчётов безопасности</span>
              </div>
              <button type="button" class="hub-footer-quiet" data-hub-subpage="about">О проекте</button>
            </div>
          </footer>
        </div>
      </div>`;
  }

  function renderSubpageHtml(pageKey) {
    if (window.REACTOR_LEARNING && window.REACTOR_LEARNING.has(pageKey)) {
      return window.REACTOR_LEARNING.render(pageKey);
    }
    if (window.REACTOR_STORIES && window.REACTOR_STORIES.has(pageKey)) {
      return window.REACTOR_STORIES.render(pageKey);
    }
    if (window.REACTOR_UNIVERSITIES && window.REACTOR_UNIVERSITIES.has(pageKey)) {
      return window.REACTOR_UNIVERSITIES.render(pageKey);
    }
    return renderOverviewHtml();
  }

  function renderNotFoundHtml(badHash) {
    const hashLine = badHash
      ? `<div class="hub-notfound-path">Запрошенный адрес: <code class="hub-notfound-code">${esc(badHash)}</code></div>`
      : '';
    return `
      <div class="hub-inner">
        <div class="hub-subpage-bar">
          <button type="button" class="hub-btn hub-btn-ghost" data-hub-back>← На главную</button>
          <button type="button" class="hub-btn hub-btn-primary" data-hub-launch="systems">Открыть симулятор В-491 →</button>
        </div>
        <article class="hub-card hub-notfound-card">
          <span class="hub-notfound-badge">Ошибка 404</span>
          <h1 class="hub-title" tabindex="-1">Страница не найдена</h1>
          <p class="hub-text">Такого раздела в ReactorLab нет — возможно, ссылка устарела или в адресе допущена опечатка.</p>
          ${hashLine}
          <div class="hub-notfound-actions">
            <button type="button" class="hub-btn hub-btn-primary" data-hub-back>Вернуться на главную</button>
            <button type="button" class="hub-btn hub-btn-secondary" data-hub-launch="systems">Перейти в симулятор В-491 →</button>
          </div>
        </article>
      </div>`;
  }

  const FEEDBACK_LOCATION_MAP = {
    '#hub': 'Главная страница',
    '#hub/basics': 'Как работает АЭС',
    '#hub/why-nuclear': 'Почему атом развивается сейчас',
    '#hub/fission': 'Ядерная энергетика',
    '#hub/fusion': 'Термоядерный синтез',
    '#hub/accelerator': 'Ускорители частиц',
    '#hub/medicine': 'Ядерная медицина',
    '#hub/history': 'История атома',
    '#hub/peaceful-atom': 'История мирного атома',
    '#hub/site-history': 'Об авторе — ReactorLab',
    '#hub/about': 'Об авторе — ReactorLab',
    '#hub/universities': 'Профильные вузы',
    '#hub/learn': 'Курс с нуля: атом и АЭС',
    '#hub/learn/starter': 'Курс с нуля: атом и АЭС',
    '#hub/learn/starter/ch1': 'Курс с нуля — Глава 01: Что такое ядерная энергия?',
    '#hub/learn/student': 'Практикум ВВЭР-1200 (в разработке)',
    '#hub/trainer-kks': 'Практикум В-491: кейсы и коды KKS',
    '#systems': 'Симулятор — Системы',
    '#controls': 'Симулятор — Управление',
    '#core': 'Симулятор — Активная зона',
    '#3d': 'Симулятор — 3D модель',
    '#model3d': 'Симулятор — 3D модель',
    '#reactor': 'Симулятор — О реакторе',
    '#theory': 'Теория и источники',
    '#theory/kinetics': 'Теория и источники — Кинетика',
    '#theory/feedbacks': 'Теория и источники — Обратные связи',
    '#theory/poisoning': 'Теория и источники — Отравление Xe',
    '#theory/thermohydraulics': 'Теория и источники — Теплогидравлика',
    '#theory/safety': 'Теория и источники — Аварии и защиты',
    '#theory/verification': 'Теория и источники — Верификация',
    '#theory/sources': 'Теория и источники — Источники'
  };

  function getFeedbackContext() {
    const theoryModal = document.getElementById('modalTheory') || document.getElementById('theoryDrawer');
    if (theoryModal && theoryModal.classList.contains('open')) {
      const activeTab = theoryModal.querySelector('.theory-tab.active');
      const tabKey = activeTab ? activeTab.getAttribute('data-theory-tab') : '';
      const tabTitle = activeTab ? activeTab.textContent.replace(/\s+/g, ' ').trim() : '';
      return {
        hash: tabKey ? `#theory/${tabKey}` : '#theory',
        label: tabTitle ? `Теория и источники — ${tabTitle}` : FEEDBACK_LOCATION_MAP['#theory']
      };
    }
    const simModeHash = window.sim && window.sim.viewMode ? `#${window.sim.viewMode}` : '#hub';
    const rawHash = (window.location.hash || '').trim() || simModeHash;
    const clean = rawHash.toLowerCase().replace(/\/+$/, '') || '#hub';
    if (Object.prototype.hasOwnProperty.call(FEEDBACK_LOCATION_MAP, clean)) {
      return { hash: rawHash, label: FEEDBACK_LOCATION_MAP[clean] };
    }
    return { hash: rawHash, label: `Страница не найдена (${rawHash || clean})` };
  }

  function getFeedbackLocationLabel(rawHash) {
    const clean = (rawHash || '#hub').trim().toLowerCase().replace(/\/+$/, '') || '#hub';
    if (Object.prototype.hasOwnProperty.call(FEEDBACK_LOCATION_MAP, clean)) {
      return FEEDBACK_LOCATION_MAP[clean];
    }
    return `Страница не найдена (${rawHash || clean})`;
  }

  function ensureFeedbackDialog() {
    let dialog = document.getElementById('hubFeedbackDialog');
    if (dialog) return dialog;

    dialog = document.createElement('dialog');
    dialog.id = 'hubFeedbackDialog';
    dialog.className = 'hub-dialog';
    dialog.setAttribute('closedby', 'any');
    dialog.setAttribute('aria-labelledby', 'hubFeedbackTitle');
    dialog.innerHTML = `
      <div class="hub-dialog-inner">
        <div class="hub-dialog-head">
          <div>
            <span class="hub-dialog-kicker">Обратная связь</span>
            <h1 id="hubFeedbackTitle" class="hub-dialog-title">Сообщить об ошибке или неточности</h1>
          </div>
          <form method="dialog">
            <button type="submit" class="hub-dialog-close" aria-label="Закрыть окно">✕</button>
          </form>
        </div>
        <p class="hub-text">
          Нашли неточность в цифрах, опечатку, непонятный текст или сбой симулятора? Опишите проблему — сообщение уйдёт напрямую автору.
        </p>
        <form id="hubFeedbackForm" class="hub-fb-form" novalidate>
          <input class="hub-fb-hp" type="text" name="rl_hp_field" tabindex="-1" autocomplete="off" aria-hidden="true">

          <fieldset class="hub-fb-fieldset">
            <legend class="hub-fb-legend">О чём ошибка?</legend>
            <div class="hub-fb-radios">
              <div class="hub-fb-radio-item">
                <input type="radio" id="hubFbCatFacts" name="category" value="Ошибка в фактах или цифрах" checked>
                <label for="hubFbCatFacts">Ошибка в фактах или цифрах</label>
              </div>
              <div class="hub-fb-radio-item">
                <input type="radio" id="hubFbCatBug" name="category" value="Сбой интерфейса или симулятора">
                <label for="hubFbCatBug">Сбой интерфейса или симулятора</label>
              </div>
              <div class="hub-fb-radio-item">
                <input type="radio" id="hubFbCatCopy" name="category" value="Опечатка или непонятный текст">
                <label for="hubFbCatCopy">Опечатка или непонятный текст</label>
              </div>
              <div class="hub-fb-radio-item">
                <input type="radio" id="hubFbCatIdea" name="category" value="Идея или предложение">
                <label for="hubFbCatIdea">Идея или предложение</label>
              </div>
            </div>
          </fieldset>

          <div class="hub-fb-field">
            <label class="hub-fb-label" for="hubFbLocation">Раздел сайта</label>
            <input class="hub-fb-input" type="text" id="hubFbLocation" name="location" maxlength="200">
          </div>

          <div class="hub-fb-field">
            <label class="hub-fb-label" for="hubFbDesc">Что именно не так? <span aria-hidden="true">*</span></label>
            <span id="hubFbDescHint" class="hub-fb-hint">Напишите, что вы заметили и как должно быть — минимум 8 символов.</span>
            <textarea
              class="hub-fb-textarea"
              id="hubFbDesc"
              name="description"
              rows="4"
              required
              minlength="8"
              maxlength="4000"
              autofocus
              aria-describedby="hubFbDescHint"
              data-error="hubFbDescError"
              aria-invalid="false"
              placeholder="Например: в описании раздела непонятная формулировка, или при переключении вкладки не обновляется схема..."
            ></textarea>
            <div id="hubFbDescError" class="hub-field-error">
              <span role="img" aria-label="Ошибка">⚠</span>
              <span>Опишите проблему подробнее (минимум 8 символов), чтобы мы поняли, что исправить.</span>
            </div>
          </div>

          <div class="hub-fb-field">
            <label class="hub-fb-label" for="hubFbContact">Контакт для ответа <span class="hub-fb-optional">(необязательно)</span></label>
            <input
              class="hub-fb-input"
              type="text"
              id="hubFbContact"
              name="contact"
              maxlength="200"
              autocomplete="email"
              autocorrect="off"
              autocapitalize="none"
              spellcheck="false"
              placeholder="Telegram @ник или email — если нужен ответ"
            >
          </div>

          <div class="hub-dialog-status" id="hubFeedbackCopyStatus" role="status" aria-live="polite" hidden></div>

          <div class="hub-fb-preview" id="hubFbPreviewWrap" hidden>
            <textarea id="hubFbOutput" class="hub-fb-output" rows="4" readonly aria-label="Сформированный текст обращения"></textarea>
          </div>

          <div class="hub-dialog-actions">
            <button type="button" class="hub-btn hub-btn-ghost" id="hubFbCancel">Закрыть</button>
            <button type="submit" class="hub-btn hub-btn-primary" id="hubFbSubmit">Отправить сообщение</button>
          </div>
        </form>
      </div>`;

    document.body.appendChild(dialog);

    if (!('closedBy' in HTMLDialogElement.prototype)) {
      const outside = event => {
        const rect = dialog.getBoundingClientRect();
        return (
          event.clientX < rect.left ||
          event.clientX > rect.right ||
          event.clientY < rect.top ||
          event.clientY > rect.bottom
        );
      };
      let pressedOutside = false;
      dialog.addEventListener('pointerdown', event => {
        pressedOutside = event.target === dialog && outside(event);
      });
      dialog.addEventListener('pointerup', event => {
        if (pressedOutside && event.target === dialog && outside(event)) {
          dialog.close();
        }
        pressedOutside = false;
      });
    }

    dialog.addEventListener('close', () => {
      dialog.returnValue = '';
    });

    const form = dialog.querySelector('#hubFeedbackForm');
    const descEl = dialog.querySelector('#hubFbDesc');
    const locEl = dialog.querySelector('#hubFbLocation');
    const contactEl = dialog.querySelector('#hubFbContact');
    const hpEl = dialog.querySelector('input[name="rl_hp_field"]');
    const submitBtn = dialog.querySelector('#hubFbSubmit');
    const cancelBtn = dialog.querySelector('#hubFbCancel');
    const previewWrap = dialog.querySelector('#hubFbPreviewWrap');
    const outputEl = dialog.querySelector('#hubFbOutput');
    const statusEl = dialog.querySelector('#hubFeedbackCopyStatus');
    let isSubmitting = false;

    const announcer = document.createElement('div');
    announcer.setAttribute('aria-live', 'polite');
    announcer.className = 'visually-hidden';
    dialog.appendChild(announcer);
    let announceTimer = null;

    const linkError = (el, shown) => {
      const errorId = el && el.dataset ? el.dataset.error : '';
      if (!errorId) return;
      const ids = (el.getAttribute('aria-describedby') || '').split(/\s+/).filter(id => id && id !== errorId);
      if (shown) ids.push(errorId);
      if (ids.length) el.setAttribute('aria-describedby', ids.join(' '));
      else el.removeAttribute('aria-describedby');
    };

    let descDirty = false;
    let descActivated = false;

    const checkDescValidity = () => {
      if (!descEl) return true;
      const trimmedLen = descEl.value.trim().length;
      if (descEl.value.length > 0 && trimmedLen < 8) {
        descEl.setCustomValidity('Опишите проблему подробнее (минимум 8 символов).');
      } else {
        descEl.setCustomValidity('');
      }
      return descEl.validity.valid;
    };

    const announceDescError = () => {
      const errEl = dialog.querySelector('#hubFbDescError');
      if (!errEl) return;
      clearTimeout(announceTimer);
      announcer.textContent = '';
      const msg = errEl.textContent.replace(/\s+/g, ' ').trim();
      announceTimer = setTimeout(() => {
        announcer.textContent = msg;
      }, 350);
    };

    const syncDescValidation = (showErrorNow, announceOnBlur = false) => {
      if (!descEl) return true;
      const isValid = checkDescValidity();
      const shouldFlagInvalid = !isValid && (showErrorNow || descActivated);
      descEl.classList.toggle('user-invalid-fallback', shouldFlagInvalid);
      descEl.setAttribute('aria-invalid', shouldFlagInvalid ? 'true' : 'false');
      linkError(descEl, shouldFlagInvalid);
      if (shouldFlagInvalid) {
        if (announceOnBlur) announceDescError();
      } else {
        clearTimeout(announceTimer);
        announcer.textContent = '';
      }
      return isValid;
    };

    dialog._resetFeedbackState = locationLabel => {
      if (form) form.reset();
      isSubmitting = false;
      descDirty = false;
      descActivated = false;
      clearTimeout(announceTimer);
      announcer.textContent = '';
      if (descEl) {
        descEl.setCustomValidity('');
        descEl.classList.remove('user-invalid-fallback');
        descEl.setAttribute('aria-invalid', 'false');
        linkError(descEl, false);
      }
      if (locEl) locEl.value = locationLabel || 'Главная страница';
      if (previewWrap) previewWrap.hidden = true;
      if (outputEl) outputEl.value = '';
      if (statusEl) {
        statusEl.textContent = '';
        statusEl.hidden = true;
        delete statusEl.dataset.state;
      }
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.removeAttribute('aria-busy');
        submitBtn.textContent = 'Отправить сообщение';
      }
    };

    if (descEl) {
      descEl.addEventListener('input', () => {
        descDirty = true;
        if (descActivated || descEl.getAttribute('aria-invalid') === 'true') {
          syncDescValidation(true, false);
        }
      });
      descEl.addEventListener('blur', () => {
        if (descDirty) {
          descActivated = true;
          syncDescValidation(true, true);
        }
      });
    }

    if (cancelBtn) {
      cancelBtn.addEventListener('click', () => {
        dialog.close('cancel');
      });
    }

    if (form) {
      form.addEventListener('submit', async event => {
        event.preventDefault();
        if (isSubmitting) return;

        descActivated = true;
        const ok = syncDescValidation(true, false);
        if (!ok) {
          if (descEl) descEl.focus();
          if (window.sound && typeof window.sound.click === 'function') window.sound.click(420);
          return;
        }

        const category = (form.querySelector('input[name="category"]:checked') || {}).value || 'Ошибка в фактах или цифрах';
        const ctx = getFeedbackContext();
        const curHash = ctx.hash;
        const locationVal = (locEl ? locEl.value.trim() : '') || ctx.label || getFeedbackLocationLabel(curHash);
        const descVal = descEl ? descEl.value.trim() : '';
        const contactVal = contactEl ? contactEl.value.trim() : '';
        const viewport = `${window.innerWidth}×${window.innerHeight}`;

        const lines = [
          'ReactorLab · Сообщение об ошибке',
          `Категория: ${category}`,
          `Раздел: ${locationVal} (${curHash})`,
          `Описание: ${descVal}`
        ];
        if (contactVal) lines.push(`Контакт: ${contactVal}`);
        lines.push(`Экран: ${viewport}`);
        const reportText = lines.join('\n');

        isSubmitting = true;
        if (submitBtn) {
          submitBtn.disabled = true;
          submitBtn.setAttribute('aria-busy', 'true');
          submitBtn.textContent = 'Отправка…';
        }
        if (statusEl) {
          statusEl.hidden = true;
          statusEl.textContent = '';
          delete statusEl.dataset.state;
        }

        let delivered = false;
        let failureKind = 'network';
        let serverErrorMsg = '';
        const isHttp = window.location.protocol === 'http:' || window.location.protocol === 'https:';

        try {
          if (!isHttp) {
            failureKind = 'file_protocol';
          } else {
            try {
              const res = await fetch('/api/feedback', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  category,
                  location: locationVal,
                  hash: curHash,
                  description: descVal,
                  contact: contactVal,
                  viewport,
                  pageUrl: window.location.href,
                  rl_hp_field: hpEl ? hpEl.value : ''
                })
              });
              let resJson = null;
              try {
                resJson = await res.json();
              } catch (_jsonErr) {}

              if (res.ok && resJson && resJson.ok === true) {
                delivered = true;
              } else if (res.status === 404 || res.status === 501) {
                failureKind = 'local_static';
              } else if (res.status === 503 || (resJson && resJson.code === 'WEBHOOK_NOT_CONFIGURED')) {
                failureKind = 'not_configured';
              } else if (
                (res.status === 400 || res.status === 429 || res.status === 403 || res.status === 413 || res.status === 415) &&
                resJson &&
                resJson.error
              ) {
                failureKind = 'validation';
                serverErrorMsg = resJson.error;
              } else {
                failureKind = 'server';
              }
            } catch (_netErr) {
              failureKind = 'network';
            }
          }

          if (delivered) {
            form.reset();
            if (locEl) locEl.value = locationVal;
            if (contactEl && contactVal) contactEl.value = contactVal;
            descDirty = false;
            descActivated = false;
            if (descEl) {
              descEl.setCustomValidity('');
              descEl.classList.remove('user-invalid-fallback');
              descEl.setAttribute('aria-invalid', 'false');
              linkError(descEl, false);
            }
            if (outputEl) outputEl.value = '';
            if (previewWrap) previewWrap.hidden = true;
            if (statusEl) {
              statusEl.dataset.state = 'success';
              statusEl.textContent = '✓ Сообщение отправлено — спасибо! Запись передана автору на проверку.';
              statusEl.hidden = false;
            }
            if (window.sound && typeof window.sound.click === 'function') window.sound.click(720);
          } else if (failureKind === 'validation') {
            if (previewWrap) previewWrap.hidden = true;
            if (statusEl) {
              statusEl.dataset.state = 'error';
              statusEl.textContent = `⚠ ${serverErrorMsg || 'Проверьте заполнение формы.'}`;
              statusEl.hidden = false;
            }
            if (descEl) descEl.focus();
            if (window.sound && typeof window.sound.click === 'function') window.sound.click(420);
          } else {
            let copied = false;
            try {
              if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
                await navigator.clipboard.writeText(reportText);
                copied = true;
              }
            } catch (_err) {}

            if (outputEl) outputEl.value = reportText;
            if (previewWrap) previewWrap.hidden = false;
            if (statusEl) {
              statusEl.dataset.state = 'fallback';
              if (failureKind === 'file_protocol' || failureKind === 'local_static') {
                statusEl.textContent = copied
                  ? '⚠ Локальный просмотр не обрабатывает серверную отправку — текст скопирован в буфер обмена (на хостинге Vercel сообщение уйдёт автоматически).'
                  : '⚠ Локальный просмотр не обрабатывает серверную отправку — скопируйте текст из поля ниже.';
              } else if (failureKind === 'not_configured') {
                statusEl.textContent = copied
                  ? '⚠ Приёмник сообщений на сервере ещё не подключён — текст обращения скопирован в буфер обмена.'
                  : '⚠ Приёмник сообщений на сервере ещё не подключён — скопируйте готовый текст из поля ниже.';
              } else {
                statusEl.textContent = copied
                  ? '⚠ Не удалось отправить на сервер — текст обращения скопирован в буфер обмена.'
                  : '⚠ Не удалось отправить на сервер — скопируйте готовый текст из поля ниже.';
              }
              statusEl.hidden = false;
            }
            const actionsEl = dialog.querySelector('.hub-dialog-actions');
            if (actionsEl && typeof actionsEl.scrollIntoView === 'function') {
              actionsEl.scrollIntoView({ block: 'nearest' });
            }
            if (window.sound && typeof window.sound.click === 'function') window.sound.click(560);
          }
        } finally {
          isSubmitting = false;
          if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.removeAttribute('aria-busy');
            submitBtn.textContent = 'Отправить сообщение';
          }
        }
      });
    }

    return dialog;
  }

  function openFeedbackDialog() {
    const dialog = ensureFeedbackDialog();
    const ctx = getFeedbackContext();
    if (typeof dialog._resetFeedbackState === 'function') {
      dialog._resetFeedbackState(ctx.label);
    }
    if (typeof dialog.showModal === 'function' && !dialog.open) {
      dialog.showModal();
    }
  }

  function bindGlobalFeedbackTriggers() {
    try {
      localStorage.removeItem('reactorlab_feedback_log');
    } catch (_err) {}
    if (document.documentElement.dataset.rlFeedbackBound === '1') return;
    document.documentElement.dataset.rlFeedbackBound = '1';
    document.addEventListener('click', e => {
      const feedbackBtn = e.target.closest('[data-hub-feedback]');
      if (!feedbackBtn) return;
      try {
        document.querySelectorAll('.hub-top-dropdown, .theory-status-popover').forEach(p => {
          p.classList.remove('is-open-fallback');
          if (typeof p.hidePopover === 'function' && p.matches && p.matches(':popover-open')) p.hidePopover();
        });
      } catch (_err) {}
      openFeedbackDialog(feedbackBtn);
      if (window.sound && typeof window.sound.click === 'function') window.sound.click(620);
    });
  }

  function bindFallbacks(root) {
    const markBroken = img => {
      img.style.display = 'none';
    };

    root.querySelectorAll('.hub-door-bg, .hub-knowledge-bg').forEach(img => {
      if (img.complete && img.naturalWidth === 0 && img.getAttribute('src')) markBroken(img);
    });
    return markBroken;
  }

  function hasHubSubpage(key) {
    if (window.REACTOR_LEARNING && window.REACTOR_LEARNING.has(key)) return true;
    if (window.REACTOR_STORIES && window.REACTOR_STORIES.has(key)) return true;
    if (window.REACTOR_UNIVERSITIES && window.REACTOR_UNIVERSITIES.has(key)) return true;
    return false;
  }

  function syncHubTopNav() {
    const curHash = (window.location.hash || '#hub').trim().toLowerCase();
    const navHash = (curHash === '#hub/learn' || curHash.startsWith('#hub/learn/starter/'))
      ? '#hub/learn/starter'
      : curHash;
    const isTheoryHash = curHash === '#theory' || curHash.startsWith('#theory/');

    const nav = document.getElementById('hubTopNav');
    if (nav) {
      nav.querySelectorAll('.hub-top-dropdown.is-open-fallback').forEach(dd => {
        dd.classList.remove('is-open-fallback');
        const tr = nav.querySelector(`.hub-top-trigger[aria-controls="${dd.id}"]`);
        if (tr) tr.setAttribute('aria-expanded', 'false');
      });
      nav.querySelectorAll('.hub-top-item').forEach(item => {
        const trigger = item.querySelector('.hub-top-trigger');
        let hasCurrent = false;
        item.querySelectorAll('.hub-drop-link[href]').forEach(link => {
          const href = (link.getAttribute('href') || '').trim().toLowerCase();
          const isCurrent = href && href === navHash;
          if (isCurrent) {
            link.setAttribute('aria-current', 'page');
            hasCurrent = true;
          } else {
            link.removeAttribute('aria-current');
          }
        });
        item.querySelectorAll('.hub-drop-link[data-hub-theory], .hub-top-trigger[data-hub-theory]').forEach(btn => {
          if (isTheoryHash) {
            btn.setAttribute('aria-current', 'page');
            hasCurrent = true;
          } else {
            btn.removeAttribute('aria-current');
          }
        });
        if (trigger) trigger.classList.toggle('is-current-group', hasCurrent);
      });
    }

    const mobileDrawer = document.getElementById('mobileNavDrawer');
    if (mobileDrawer) {
      mobileDrawer.querySelectorAll('.mobile-nav-link[href]').forEach(link => {
        const href = (link.getAttribute('href') || '').trim().toLowerCase();
        const isCurrent = href && href === navHash;
        if (isCurrent) link.setAttribute('aria-current', 'page');
        else link.removeAttribute('aria-current');
      });
      mobileDrawer.querySelectorAll('.mobile-nav-link[data-hub-theory]').forEach(btn => {
        if (isTheoryHash) btn.setAttribute('aria-current', 'page');
        else btn.removeAttribute('aria-current');
      });
    }
  }

  function initMobileNavDrawer() {
    const btn = document.getElementById('btnMobileMenu');
    const drawer = document.getElementById('mobileNavDrawer');
    const backdrop = document.getElementById('mobileNavBackdrop');
    const closeBtn = document.getElementById('btnMobileNavClose');
    if (!btn || !drawer || drawer.dataset.bound === '1') return;
    drawer.dataset.bound = '1';

    const closeDrawer = (restoreFocus = false) => {
      drawer.hidden = true;
      if (backdrop) backdrop.hidden = true;
      btn.setAttribute('aria-expanded', 'false');
      if (restoreFocus) btn.focus();
    };

    const openDrawer = () => {
      syncHubTopNav();
      drawer.hidden = false;
      if (backdrop) backdrop.hidden = false;
      btn.setAttribute('aria-expanded', 'true');
      if (closeBtn) closeBtn.focus();
    };

    window.closeMobileNavDrawer = closeDrawer;

    btn.addEventListener('click', () => {
      const isOpen = !drawer.hidden;
      if (isOpen) closeDrawer(false);
      else openDrawer();
      if (window.sound && typeof window.sound.click === 'function') window.sound.click(620);
    });

    if (closeBtn) {
      closeBtn.addEventListener('click', () => {
        closeDrawer(true);
        if (window.sound && typeof window.sound.click === 'function') window.sound.click(580);
      });
    }

    if (backdrop) {
      backdrop.addEventListener('click', () => closeDrawer(true));
    }

    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && !drawer.hidden) {
        closeDrawer(true);
      }
    });

    drawer.addEventListener('click', e => {
      const subBtn = e.target.closest('[data-hub-subpage]');
      if (subBtn) {
        closeDrawer(false);
        if (typeof window.setHubSubpage === 'function') {
          window.setHubSubpage(subBtn.dataset.hubSubpage, { updateHash: true, push: true, focusHeading: true });
        }
        if (window.sound && typeof window.sound.click === 'function') window.sound.click(640);
        return;
      }

      const theoryBtn = e.target.closest('[data-hub-theory]');
      if (theoryBtn) {
        closeDrawer(false);
        if (typeof window.openTheoryDrawer === 'function') {
          window.openTheoryDrawer(true, theoryBtn.dataset.hubTheory || undefined);
        }
        return;
      }

      const link = e.target.closest('.mobile-nav-link');
      if (link) {
        closeDrawer(false);
        if (window.sound && typeof window.sound.click === 'function') window.sound.click(640);
      }
    });
  }

  function initHubTopNav() {
    const nav = document.getElementById('hubTopNav');

    if (nav && !nav.dataset.bound) {
      nav.dataset.bound = '1';
      const firstDrop = nav.querySelector('.hub-top-dropdown[popover]');
      const supportsPopover = Boolean(
        firstDrop
        && typeof firstDrop.showPopover === 'function'
        && (!window.CSS || !CSS.supports || CSS.supports('selector(:popover-open)'))
      );
      const supportsAnchor = Boolean(window.CSS && CSS.supports && CSS.supports('position-area', 'block-end'));

      function positionHubDropdown(trigger, dropdown) {
        if (!trigger || !dropdown) return;
        const tr = trigger.getBoundingClientRect();
        const dr = dropdown.getBoundingClientRect();
        const vw = window.innerWidth || document.documentElement.clientWidth || 1366;
        const vh = window.innerHeight || document.documentElement.clientHeight || 768;
        const dropW = dr.width || 248;
        const dropH = dr.height || 180;
        let top = tr.bottom + 6;
        if (top + dropH > vh - 12 && tr.top - dropH - 6 >= 8) {
          top = tr.top - dropH - 6;
        }
        top = Math.max(8, Math.min(top, vh - dropH - 12));
        const left = Math.max(12, Math.min(tr.left, vw - dropW - 12));
        dropdown.style.top = `${Math.round(top)}px`;
        dropdown.style.left = `${Math.round(left)}px`;
      }

      function closeAllFallbackDropdowns(exceptEl = null, restoreFocusToTrigger = false) {
        let focusTarget = null;
        nav.querySelectorAll('.hub-top-dropdown.is-open-fallback').forEach(dd => {
          if (dd === exceptEl) return;
          dd.classList.remove('is-open-fallback');
          const tr = nav.querySelector(`.hub-top-trigger[aria-controls="${dd.id}"]`);
          if (tr) {
            tr.setAttribute('aria-expanded', 'false');
            if (restoreFocusToTrigger && !focusTarget) focusTarget = tr;
          }
        });
        if (focusTarget) focusTarget.focus();
      }

      if (supportsPopover) {
        nav.querySelectorAll('.hub-top-dropdown[popover]').forEach(dropdown => {
          const trigger = nav.querySelector(`.hub-top-trigger[aria-controls="${dropdown.id}"]`);
          dropdown.addEventListener('toggle', event => {
            const isOpen = event.newState === 'open';
            if (trigger) trigger.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
            if (isOpen && !supportsAnchor && trigger) {
              positionHubDropdown(trigger, dropdown);
            }
          });
        });
      } else {
        nav.querySelectorAll('.hub-top-trigger[aria-controls]').forEach(trigger => {
          const dropdown = document.getElementById(trigger.getAttribute('aria-controls'));
          if (!dropdown) return;
          trigger.addEventListener('click', e => {
            e.preventDefault();
            e.stopPropagation();
            const willOpen = !dropdown.classList.contains('is-open-fallback');
            closeAllFallbackDropdowns(willOpen ? dropdown : null, false);
            dropdown.classList.toggle('is-open-fallback', willOpen);
            trigger.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
            if (willOpen) {
              positionHubDropdown(trigger, dropdown);
              if (window.sound && typeof window.sound.click === 'function') window.sound.click(620);
            }
          });
        });
        document.addEventListener('click', e => {
          if (!nav.contains(e.target)) closeAllFallbackDropdowns(null, false);
        });
        document.addEventListener('keydown', e => {
          if (e.key === 'Escape') closeAllFallbackDropdowns(null, true);
        });
        window.addEventListener('resize', () => {
          const openDd = nav.querySelector('.hub-top-dropdown.is-open-fallback');
          if (!openDd) return;
          const tr = nav.querySelector(`.hub-top-trigger[aria-controls="${openDd.id}"]`);
          if (tr) positionHubDropdown(tr, openDd);
        });
      }

      nav.addEventListener('click', e => {
        const directTheoryBtn = e.target.closest('.hub-top-trigger[data-hub-theory]');
        if (directTheoryBtn) {
          closeAllFallbackDropdowns(null, false);
          if (typeof window.openTheoryDrawer === 'function') {
            window.openTheoryDrawer(true, directTheoryBtn.dataset.hubTheory || undefined);
          }
          if (window.sound && typeof window.sound.click === 'function') window.sound.click(640);
          return;
        }
        const linkEl = e.target.closest('.hub-drop-link');
        if (!linkEl) return;
        const parentPopover = linkEl.closest('.hub-top-dropdown[popover]');
        if (parentPopover) {
          parentPopover.classList.remove('is-open-fallback');
          const tr = nav.querySelector(`.hub-top-trigger[aria-controls="${parentPopover.id}"]`);
          if (tr) tr.setAttribute('aria-expanded', 'false');
          if (typeof parentPopover.hidePopover === 'function') {
            try {
              if (parentPopover.matches(':popover-open')) parentPopover.hidePopover();
            } catch (_err) {}
          }
        }
        const theoryBtn = e.target.closest('[data-hub-theory]');
        if (theoryBtn) {
          if (typeof window.openTheoryDrawer === 'function') {
            window.openTheoryDrawer(true, theoryBtn.dataset.hubTheory || undefined);
          }
          return;
        }
        if (window.sound && typeof window.sound.click === 'function') window.sound.click(640);
      });
    }

    syncHubTopNav();
  }

  function render(root) {
    const viewState = { mode: null, key: null, badHash: '' };
    let lastTriggerSelector = null;

    function unmountExternalViews() {
      if (window.REACTOR_LEARNING) {
        if (typeof window.REACTOR_LEARNING.unmountPlanSection === 'function') {
          window.REACTOR_LEARNING.unmountPlanSection();
        }
        if (typeof window.REACTOR_LEARNING.unmount === 'function') {
          window.REACTOR_LEARNING.unmount();
        }
      }
      if (window.REACTOR_STORIES && typeof window.REACTOR_STORIES.unmount === 'function') {
        window.REACTOR_STORIES.unmount();
      }
      if (window.REACTOR_UNIVERSITIES && typeof window.REACTOR_UNIVERSITIES.unmount === 'function') {
        window.REACTOR_UNIVERSITIES.unmount();
      }
    }

    function showOverview(options = {}) {
      const restoreFocus = Boolean(options.restoreFocus);
      const shouldUpdateHash = Boolean(options.updateHash);
      if (viewState.mode !== 'overview') {
        unmountExternalViews();
        viewState.mode = 'overview';
        viewState.key = null;
        viewState.badHash = '';
        root.innerHTML = renderOverviewHtml();
        root.scrollTop = 0;
        bindFallbacks(root);
        if (window.REACTOR_LEARNING && typeof window.REACTOR_LEARNING.mountPlanSection === 'function') {
          window.REACTOR_LEARNING.mountPlanSection(root);
        }
      }
      if (shouldUpdateHash && typeof window.updateUrlHash === 'function') {
        window.updateUrlHash('#hub', { push: options.push !== false });
      }
      syncHubTopNav();
      if (restoreFocus && lastTriggerSelector) {
        const trigger = root.querySelector(lastTriggerSelector);
        if (trigger) trigger.focus();
      }
    }

    function showSubpage(pageKey, options = {}) {
      if (!hasHubSubpage(pageKey)) {
        showNotFound(options.rawHash || `#hub/${pageKey}`);
        return;
      }
      const shouldUpdateHash = Boolean(options.updateHash);
      const shouldFocus = options.focusHeading !== false;
      if (viewState.mode !== 'subpage' || viewState.key !== pageKey) {
        unmountExternalViews();
        viewState.mode = 'subpage';
        viewState.key = pageKey;
        viewState.badHash = '';
        lastTriggerSelector = `[data-hub-subpage="${pageKey}"]`;
        root.innerHTML = renderSubpageHtml(pageKey);
        root.scrollTop = 0;
        bindFallbacks(root);
        if (window.REACTOR_LEARNING && window.REACTOR_LEARNING.has(pageKey)) {
          window.REACTOR_LEARNING.mount(root, pageKey);
        }
        if (window.REACTOR_STORIES && window.REACTOR_STORIES.has(pageKey)) {
          window.REACTOR_STORIES.mount(root, root);
        }
        if (window.REACTOR_UNIVERSITIES && window.REACTOR_UNIVERSITIES.has(pageKey)) {
          window.REACTOR_UNIVERSITIES.mount(root, root);
        }
        if (shouldFocus) {
          const heading = root.querySelector('h1');
          if (heading) heading.focus();
        }
      }
      if (shouldUpdateHash && typeof window.updateUrlHash === 'function') {
        window.updateUrlHash(`#hub/${pageKey}`, { push: options.push !== false });
      }
      syncHubTopNav();
    }

    function showNotFound(badHash) {
      const normalizedBad = String(badHash || '').trim();
      if (viewState.mode === 'notfound' && viewState.badHash === normalizedBad) return;
      unmountExternalViews();
      viewState.mode = 'notfound';
      viewState.key = null;
      viewState.badHash = normalizedBad;
      root.innerHTML = renderNotFoundHtml(normalizedBad);
      root.scrollTop = 0;
      syncHubTopNav();
      const heading = root.querySelector('h1');
      if (heading) heading.focus();
    }

    window.hasHubSubpage = hasHubSubpage;
    window.syncHubTopNav = syncHubTopNav;
    window.setHubSubpage = (key, opts = {}) => {
      if (!key) {
        showOverview(opts);
      } else {
        showSubpage(key, opts);
      }
    };
    window.showHubNotFound = (badHash) => showNotFound(badHash);
    window.resetHubView = () => showOverview({ updateHash: false, restoreFocus: false });

    initHubTopNav();
    initMobileNavDrawer();

    const markBroken = bindFallbacks(root);
    root.addEventListener('error', e => {
      if (e.target && e.target.classList && (
        e.target.classList.contains('hub-door-bg') ||
        e.target.classList.contains('hub-knowledge-bg')
      )) {
        markBroken(e.target);
      }
    }, true);

    root.addEventListener('click', e => {
      const backBtn = e.target.closest('[data-hub-back]');
      if (backBtn) {
        const wasNotFound = viewState.mode === 'notfound';
        showOverview({ updateHash: true, push: true, restoreFocus: !wasNotFound });
        if (window.sound && typeof window.sound.click === 'function') window.sound.click(600);
        return;
      }

      const subBtn = e.target.closest('[data-hub-subpage]');
      if (subBtn) {
        showSubpage(subBtn.dataset.hubSubpage, { updateHash: true, push: true, focusHeading: true });
        if (window.sound && typeof window.sound.click === 'function') window.sound.click(640);
        return;
      }

      const scrollBtn = e.target.closest('[data-hub-scroll]');
      if (scrollBtn) {
        const targetEl = document.getElementById(scrollBtn.dataset.hubScroll);
        if (targetEl) {
          const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
          targetEl.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
        }
        if (window.sound && typeof window.sound.click === 'function') window.sound.click(620);
        return;
      }

      const theoryBtn = e.target.closest('[data-hub-theory]');
      if (theoryBtn) {
        if (typeof window.openTheoryDrawer === 'function') {
          window.openTheoryDrawer(true, theoryBtn.dataset.hubTheory || undefined);
        }
        return;
      }

      const launchBtn = e.target.closest('[data-hub-launch]');
      if (launchBtn) {
        const target = launchBtn.dataset.hubLaunch;
        const scenarioKey = launchBtn.dataset.hubScenario;
        const coreSub = launchBtn.dataset.hubCoreSub;
        const systemsSub = launchBtn.dataset.hubSubMode;
        if (typeof window.activateViewMode === 'function') {
          let extra = {};
          if (target === 'systems') {
            if (systemsSub) {
              extra = { subMode: systemsSub };
            } else if (scenarioKey === 'loca' || scenarioKey === 'blackout') {
              extra = { subMode: 'cross' };
            }
          }
          window.activateViewMode(target, { updateHash: true, push: true, ...extra });
          if (target === 'core' && coreSub && typeof window.setCoreSubMode === 'function') {
            window.setCoreSubMode(coreSub);
          }
          if (scenarioKey) {
            const scenarioSelect = document.getElementById('scenarioSelect');
            if (scenarioSelect) scenarioSelect.value = scenarioKey;
            if (typeof window.applyScenario === 'function') window.applyScenario(scenarioKey);
            if (typeof window.showScenarioBrief === 'function') window.showScenarioBrief(scenarioKey);
          }
          if (window.sound && typeof window.sound.click === 'function') window.sound.click(620);
        }
      }
    });

    const initRawHash = (window.location.hash || '').trim();
    const initLower = initRawHash.toLowerCase();
    if (initLower.startsWith('#hub/')) {
      const slug = initLower.slice(5).replace(/\/+$/, '');
      if (hasHubSubpage(slug)) {
        showSubpage(slug, { updateHash: false, focusHeading: false });
      } else {
        showNotFound(initRawHash);
      }
    } else if (
      initLower &&
      initLower !== '#' &&
      initLower !== '#hub' &&
      initLower !== '#hub/' &&
      ![
        '#systems', '#controls', '#core', '#model3d', '#3d', '#reactor',
        '#theory', '#theory/kinetics', '#theory/feedbacks', '#theory/poisoning',
        '#theory/thermohydraulics', '#theory/safety', '#theory/verification', '#theory/sources'
      ].includes(initLower)
    ) {
      showNotFound(initRawHash);
    } else {
      showOverview({ updateHash: false, restoreFocus: false });
    }
  }

  bindGlobalFeedbackTriggers();
  const root = document.getElementById('tab-hub');
  if (root) render(root);
})();
