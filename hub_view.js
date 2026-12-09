// =============================================================================
// ReactorLab — стартовая страница платформы (#hub)
// Архитектурный формат «коридора картин и дверей»:
//   - полноэкранный Hero с плавным переливом в фон;
//   - Зал 1: О чём платформа + двери «Простыми словами» и «Почему атом»;
//   - Зал 2: Установки и цифровые двойники (В-491 флагман + БН / КТМ);
//   - Зал 3: Направления ядерных технологий (4 портретные двери с фото);
//   - Зал 4: Дверь Истории (атома / сайта / автора) + Вузы и Базис.
// Навигация вынесена в выпадающие popover-меню верхней шапки (#hubTopNav).
// =============================================================================
(function () {
  'use strict';

  const FISSION_SCHEME_SRC = 'img/fission_scheme.svg';

  const FISSION_NOTES = [
    {
      step: '01',
      title: 'Что попадает в ядро',
      text: 'Тепловой нейтрон свободно проникает в ядро урана-235 (²³⁵U) и переводит его в возбуждённое состояние.'
    },
    {
      step: '02',
      title: 'Почему оно делится',
      text: 'Избыток энергии деформирует ядро (капельная модель): оно вытягивается, и кулоновское отталкивание разрывает перешеек на два осколка.'
    },
    {
      step: '03',
      title: 'Откуда берётся тепло и ток',
      text: 'Основная часть энергии (~200 МэВ на акт) уносится осколками, нагревает воду 1-го контура (298,6 → 329,7 °C), рождает пар 7,0 МПа в ПГ и вращает турбину К-1200.'
    }
  ];

  const REACTOR_CLASSES = [
    {
      badge: 'Активен: В-491',
      active: true,
      icon: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="2.2" fill="currentColor"/><ellipse cx="12" cy="12" rx="9" ry="3.8" transform="rotate(30 12 12)"/><ellipse cx="12" cy="12" rx="9" ry="3.8" transform="rotate(-30 12 12)"/></svg>',
      title: 'Тепловые реакторы',
      families: 'ВВЭР, PWR, BWR, РБМК, CANDU',
      coolant: 'Замедлитель и теплоноситель: вода (или графит / D₂O)',
      diff: 'Нейтроны замедляются до тепловых энергий, где вероятность деления урана-235 максимальна. Основной класс установок мировой энергетики.'
    },
    {
      badge: 'В разработке: БН',
      active: false,
      icon: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M13 3L6 13h5l-1 8 7-10h-5l1-8z"/></svg>',
      title: 'Быстрые реакторы',
      families: 'БН-600, БН-800, БН-1200',
      coolant: 'Без замедлителя; теплоноситель: жидкий натрий (Na)',
      diff: 'Цепная реакция идёт на быстрых нейтронах при низком давлении в первом контуре. Позволяют вовлекать уран-238 и замыкать топливный цикл.'
    },
    {
      badge: 'В разработке: КТМ',
      active: false,
      icon: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><ellipse cx="12" cy="12" rx="9.5" ry="6"/><ellipse cx="12" cy="12" rx="4.2" ry="2.2"/><path d="M12 6v2M12 16v2M2.5 12h3M18.5 12h3"/></svg>',
      title: 'Термоядерные установки',
      families: 'Токамаки и стеллараторы',
      coolant: 'Реакция синтеза D–T в магнитной ловушке',
      diff: 'Энергия выделяется при слиянии лёгких ядер в горячей плазме, а не при делении тяжёлых. Магнитное поле удерживает плазму от контакта со стенками.'
    }
  ];

  const DIRECTIONS = [
    {
      id: 'fission',
      num: '01',
      title: 'Ядерная энергетика',
      lead: 'Типы реакторов, физика активной зоны, управление АЭС и барьеры безопасности',
      img: 'img/pillar_fission.jpg',
      alt: 'Ядерная энергетика — свечение Черенкова в активной зоне реактора'
    },
    {
      id: 'fusion',
      num: '02',
      title: 'Термоядерный синтез',
      lead: 'Удержание D–T плазмы, токамаки, стеллараторы, первая стенка и дивертор',
      img: 'img/pillar_fusion.jpg',
      alt: 'Термоядерный синтез — высокотемпературная плазма в токамаке'
    },
    {
      id: 'accelerator',
      num: '03',
      title: 'Ускорительная физика и мегасайенс',
      lead: 'Динамика пучков частиц, синхротроны, коллайдеры и радиационное материаловедение',
      img: 'img/pillar_accelerator.jpg',
      alt: 'Ускорительная физика и мегасайенс — детектор на коллайдере частиц'
    },
    {
      id: 'medicine',
      num: '04',
      title: 'Ядерная медицина и изотопы',
      lead: 'Наработка радионуклидов, ПЭТ-диагностика, протонная терапия и стерилизация',
      img: 'img/pillar_medicine.jpg',
      alt: 'Ядерная медицина — комплекс протонной терапии'
    }
  ];

  const SUBPAGES = {
    basics: {
      kicker: 'Для всех читателей // Просто о сложном',
      title: 'Современная атомная энергетика простыми словами',
      lead: 'Как работает современная АЭС без формул и узкого жаргона: от деления ядра урана-235 и работы двух водных контуров до многоуровневой защиты энергоблока ВВЭР-1200.',
      withFissionScheme: true,
      cards: [
        {
          title: 'АЭС — это большая паровая станция',
          text: 'Внутри реактора не сжигают газ или уголь — тепло выделяется при делении ядер урана-235. Вода первого контура (под давлением 16,2 МПа, чтобы не закипеть) переносит тепло в парогенератор, где рождается чистый пар для турбины.'
        },
        {
          title: 'Почему реактор не может взорваться как бомба',
          text: 'В энергетическом реакторе используется слабообогащённое топливо (до ~5% урана-235 вместо >90% оружейного). При перегреве включаются природные отрицательные обратные связи (Доплер-эффект и падение плотности замедлителя), замедляющие реакцию, а стержни СУЗ падают в зону за 1,2–4 с.'
        },
        {
          title: 'Четыре барьера и пассивная защита В-491',
          text: 'Продукты деления удерживают топливная матрица, герметичная циркониевая оболочка твэлов, прочный стальной корпус реактора и двойная железобетонная гермооболочка. Даже при полном обесточивании пассивные системы (ГЕ-1, СПОТ, УЛР) отводят тепло без участия человека и электричества.'
        }
      ],
      simAction: { label: 'Открыть разрез систем В-491 →', view: 'systems' }
    },
    fission: {
      kicker: 'Направление 01 // Ядерная энергетика',
      title: 'Ядерная энергетика и типы реакторов',
      lead: 'Раздел о физике деления в реакторах, классификации энергетических и исследовательских установок, управлении энергоблоком и барьерах безопасности АЭС.',
      withReactorClasses: true,
      cards: [
        { title: 'Нейтронный расчёт активной зоны', text: '6-групповая кинетика нейтронов, выгорание топлива и картограмма 163 кассет ТВС-2М в ВВЭР-1200.' },
        { title: 'Управление энергоблоком', text: 'Посты ВИУР и ВИУТ БЩУ: рабочая группа №12 ОР СУЗ, борное регулирование, турбина К-1200 и защиты АЗ-1.' },
        { title: 'Теплогидравлика и барьеры безопасности', text: '4 петли циркуляции, парогенераторы ПГВ-1000МКП, двойная гермооболочка, САОЗ, СПОТ и ловушка расплава.' }
      ],
      simAction: { label: 'Перейти в симулятор В-491 →', view: 'systems' },
      secondaryAction: { label: 'Паспорт реактора В-491', view: 'reactor' }
    },
    fusion: {
      kicker: 'Направление 02 // Черновик экрана',
      title: 'Термоядерный синтез',
      lead: 'Управляемый термоядерный синтез лёгких ядер, магнитное удержание плазмы и будущий модуль материаловедческого токамака КТМ.',
      cards: [
        { title: 'Удержание D–T плазмы', text: 'Нагрев дейтерий-тритиевой плазмы, баланс мощности и критерий удержания.' },
        { title: 'Токамаки и стеллараторы', text: 'Тороидальные магнитные ловушки и сверхпроводящие катушки магнитного поля.' },
        { title: 'Первая стенка и дивертор', text: 'Тепловые нагрузки на элементы камеры и испытания материалов на установке КТМ.' }
      ]
    },
    accelerator: {
      kicker: 'Направление 03 // Черновик экрана',
      title: 'Ускорительная физика и мегасайенс',
      lead: 'Установки класса мегасайенс для ускорения заряженных частиц, источников синхротронного излучения и радиационного материаловедения.',
      cards: [
        { title: 'Динамика пучков частиц', text: 'Ускорение в высокочастотных резонаторах и фокусировка магнитными полями.' },
        { title: 'Синхротроны и коллайдеры', text: 'Получение синхротронного излучения и эксперименты на встречных пучках.' },
        { title: 'Радиационное материаловедение', text: 'Испытания конструкционных сталей и сплавов под действием интенсивного облучения.' }
      ]
    },
    medicine: {
      kicker: 'Направление 04 // Черновик экрана',
      title: 'Ядерная медицина и изотопы',
      lead: 'Наработка медицинских радионуклидов, лучевая диагностика, протонная терапия и радиационная стерилизация.',
      cards: [
        { title: 'Наработка радионуклидов', text: 'Цепочки активации и распада изотопов в потоке нейтронов реакторов и на циклотронах.' },
        { title: 'Протонная терапия и ПЭТ', text: 'Точечная доставка дозы в области пика Брэгга и позитронно-эмиссионная диагностика.' },
        { title: 'Радиационная стерилизация', text: 'Использование источников ионизирующего излучения для обработки медицинских изделий.' }
      ]
    },
    universities: {
      kicker: 'Образование // Шаг 2',
      title: 'Профильные вузы мира по 4 направлениям',
      lead: 'Структура каталога ведущих университетов и исследовательских школ по направлениям атомной инженерии. Полный список с официальными программами готовится на Шаге 2.',
      cards: [
        {
          title: '01. Ядерная энергетика и реакторостроение',
          text: 'Программы по физике ядерных реакторов, теплогидравлике, безопасности АЭС и эксплуатации энергоблоков.'
        },
        {
          title: '02. Термоядерный синтез и физика плазмы',
          text: 'Университеты и научные центры, готовящие специалистов по магнитному удержанию плазмы, сверхпроводящим магнитам и диверторам.'
        },
        {
          title: '03. Ускорительная физика и мегасайенс',
          text: 'Вузы, работающие в связке с крупными ускорительными комплексами, источниками синхротронного излучения и лабораториями материаловедения.'
        },
        {
          title: '04. Ядерная медицина и изотопы',
          text: 'Образовательные программы на стыке ядерной физики, радиохимии, медицинской физики и протонной терапии.'
        }
      ]
    }
  };

  function esc(s) {
    return String(s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function renderFissionBlock(includeBasicsBtn) {
    const notesHtml = FISSION_NOTES.map(n => `
      <div class="hub-fission-note">
        <span class="hub-fission-step">${esc(n.step)}</span>
        <div class="hub-fission-note-body">
          <h3 class="hub-card-title">${esc(n.title)}</h3>
          <p class="hub-text">${esc(n.text)}</p>
        </div>
      </div>`).join('');

    const hasScheme = Boolean(FISSION_SCHEME_SRC && FISSION_SCHEME_SRC.trim());
    const altScheme = FISSION_SCHEME_SRC.endsWith('.svg')
      ? FISSION_SCHEME_SRC.replace(/\.svg$/i, '.png')
      : 'img/fission_scheme.png';
    const imgHtml = hasScheme
      ? `<img class="hub-scheme-img" src="${esc(FISSION_SCHEME_SRC.trim())}" data-alt-src="${esc(altScheme)}" width="760" height="400" alt="Схема деления ядра урана-235 и преобразования тепла в электроэнергию на энергоблоке ВВЭР-1200" decoding="async">`
      : '';

    const actionsHtml = includeBasicsBtn
      ? `<div class="hub-fission-actions"><button type="button" class="hub-btn hub-btn-secondary" data-hub-subpage="basics">Атомная энергетика простыми словами →</button></div>`
      : '';

    return `
      <article class="hub-card hub-fission-card">
        <div class="hub-fission-grid">
          <figure class="hub-scheme-figure">
            <div class="hub-scheme-box${hasScheme ? '' : ' is-fallback'}" data-scheme-box>
              ${imgHtml}
              <div class="hub-scheme-fallback"${hasScheme ? ' aria-hidden="true"' : ''}>
                <div class="hub-scheme-fallback-badge">Слот под схему</div>
                <div class="hub-scheme-fallback-title">Схема деления ядра ²³⁵U</div>
                <p class="hub-scheme-fallback-note">Файл <code>img/fission_scheme.svg</code> (или <code>.png</code>) временно недоступен.</p>
              </div>
            </div>
            <figcaption class="hub-scheme-caption">Пример одного из каналов деления ядра ²³⁵U и преобразование тепла в электроэнергию на ВВЭР-1200 (В-491).</figcaption>
          </figure>
          <div class="hub-fission-side">
            <div class="hub-fission-notes">${notesHtml}</div>
            ${actionsHtml}
          </div>
        </div>
      </article>`;
  }

  function renderReactorClasses() {
    return REACTOR_CLASSES.map(c => `
      <article class="hub-card hub-class-card${c.active ? ' is-active' : ''}">
        <div class="hub-card-head">
          <div class="hub-card-title-row">
            <span class="hub-card-icon" aria-hidden="true">${c.icon}</span>
            <h3 class="hub-card-title">${esc(c.title)}</h3>
          </div>
          <span class="hub-class-badge${c.active ? ' is-active' : ''}">${esc(c.badge)}</span>
        </div>
        <div class="hub-class-families"><b>Семейства:</b> ${esc(c.families)}</div>
        <div class="hub-class-coolant">${esc(c.coolant)}</div>
        <p class="hub-text">${esc(c.diff)}</p>
      </article>`).join('');
  }

  function renderWhyNuclearVisualSvg() {
    return `
      <svg class="hub-why-svg" viewBox="0 0 360 156" fill="none" aria-hidden="true">
        <rect x="8" y="10" width="108" height="136" rx="8" fill="#FFFFFF" stroke="#C6D5DF"/>
        <rect x="126" y="10" width="108" height="136" rx="8" fill="#FFFFFF" stroke="#C6D5DF"/>
        <rect x="244" y="10" width="108" height="136" rx="8" fill="#FFFFFF" stroke="#C6D5DF"/>

        <!-- Опора 1: энергоёмкость топлива -->
        <text x="20" y="30" fill="#1D547E" font-size="9.5" font-weight="700" letter-spacing="0.4">ТОПЛИВО</text>
        <rect x="24" y="48" width="22" height="58" rx="3" fill="#E8EFF3" stroke="#A9BDC9"/>
        <rect x="28" y="84" width="14" height="18" rx="2" fill="#8FA4B7"/>
        <rect x="54" y="42" width="44" height="64" rx="4" fill="#EFF5FA" stroke="#C6D5DF"/>
        <rect x="68" y="60" width="16" height="22" rx="3" fill="#16314A"/>
        <ellipse cx="76" cy="60" rx="8" ry="3" fill="#2E5F8A"/>
        <circle cx="76" cy="71" r="2.5" fill="#E8EFF3"/>
        <text x="62" y="128" text-anchor="middle" fill="#08131F" font-size="10.5" font-weight="700">Энергоёмкость</text>

        <!-- Опора 2: генерация 24/7 -->
        <text x="138" y="30" fill="#1D547E" font-size="9.5" font-weight="700" letter-spacing="0.4">РЕЖИМ 24/7</text>
        <line x1="138" y1="62" x2="222" y2="62" stroke="#E2EBF2" stroke-width="1"/>
        <line x1="138" y1="84" x2="222" y2="84" stroke="#E2EBF2" stroke-width="1"/>
        <line x1="138" y1="104" x2="222" y2="104" stroke="#C6D5DF" stroke-width="1"/>
        <path d="M138 92 Q152 68 166 94 T194 74 T222 96" stroke="#9BB0C1" stroke-width="1.8" stroke-dasharray="3 3" fill="none"/>
        <line x1="138" y1="54" x2="222" y2="54" stroke="#1D547E" stroke-width="2.6" stroke-linecap="round"/>
        <circle cx="204" cy="54" r="4" fill="#FFFFFF" stroke="#1D547E" stroke-width="2.2"/>
        <text x="180" y="128" text-anchor="middle" fill="#08131F" font-size="10.5" font-weight="700">Стабильный ток</text>

        <!-- Опора 3: 4 барьера защиты -->
        <text x="256" y="30" fill="#1D547E" font-size="9.5" font-weight="700" letter-spacing="0.4">БЕЗОПАСНОСТЬ</text>
        <path d="M266 104 V72 C266 52 280 42 298 42 C316 42 330 52 330 72 V104 Z" fill="#EDF3F7" stroke="#A9BDC9" stroke-width="1.6"/>
        <rect x="275" y="54" width="46" height="46" rx="18" fill="#DCE7F0" stroke="#597992" stroke-width="1.5"/>
        <rect x="284" y="64" width="28" height="30" rx="10" fill="#1D547E"/>
        <rect x="293" y="72" width="10" height="14" rx="3" fill="#FFFFFF"/>
        <text x="298" y="128" text-anchor="middle" fill="#08131F" font-size="10.5" font-weight="700">4 барьера</text>
      </svg>`;
  }

  function renderUniversitiesArtSvg() {
    return `
      <svg class="hub-knowledge-svg" viewBox="0 0 96 108" fill="none" aria-hidden="true">
        <path d="M14 40 L48 20 L82 40 Z" fill="#DCE7F0" stroke="#16314A" stroke-width="1.8" stroke-linejoin="round"/>
        <circle cx="48" cy="31" r="3" fill="#1D547E"/>
        <rect x="16" y="40" width="64" height="5" rx="1" fill="#16314A"/>
        <rect x="21" y="45" width="7" height="32" rx="1" fill="#FFFFFF" stroke="#1D547E" stroke-width="1.4"/>
        <rect x="36" y="45" width="7" height="32" rx="1" fill="#FFFFFF" stroke="#1D547E" stroke-width="1.4"/>
        <rect x="53" y="45" width="7" height="32" rx="1" fill="#FFFFFF" stroke="#1D547E" stroke-width="1.4"/>
        <rect x="68" y="45" width="7" height="32" rx="1" fill="#FFFFFF" stroke="#1D547E" stroke-width="1.4"/>
        <rect x="14" y="77" width="68" height="5" rx="1.5" fill="#1D547E"/>
        <rect x="10" y="82" width="76" height="6" rx="1.5" fill="#16314A"/>
      </svg>`;
  }

  function renderSourcesArtSvg() {
    return `
      <svg class="hub-knowledge-svg" viewBox="0 0 96 108" fill="none" aria-hidden="true">
        <rect x="24" y="16" width="54" height="68" rx="5" fill="#DCE7F0" stroke="#7E97AB" stroke-width="1.4"/>
        <rect x="18" y="22" width="54" height="68" rx="5" fill="#FFFFFF" stroke="#16314A" stroke-width="1.8"/>
        <rect x="18" y="22" width="10" height="68" rx="3" fill="#16314A"/>
        <text x="48" y="46" text-anchor="middle" fill="#1D547E" font-size="14" font-weight="700" font-family="serif" font-style="italic">k<tspan dy="3" font-size="9">eff</tspan></text>
        <line x1="35" y1="58" x2="64" y2="58" stroke="#A9BDC9" stroke-width="2" stroke-linecap="round"/>
        <line x1="35" y1="67" x2="60" y2="67" stroke="#A9BDC9" stroke-width="2" stroke-linecap="round"/>
        <line x1="35" y1="76" x2="54" y2="76" stroke="#1D547E" stroke-width="2" stroke-linecap="round"/>
      </svg>`;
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
        <div class="hub-door-top">
          <span class="hub-door-num">${esc(d.num)}</span>
          <span class="hub-door-arrow" aria-hidden="true">→</span>
        </div>
        <div class="hub-door-content">
          <h3 class="hub-door-title">
            <button type="button" class="hub-door-trigger" data-hub-subpage="${esc(d.id)}">${esc(d.title)}</button>
          </h3>
          <p class="hub-door-lead">${esc(d.lead)}</p>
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
                От понятных основ мирного атома до живых цифровых двойников ядерных установок.
              </p>
            </div>
            <div class="hub-hero-emblem">
              ${renderHeroAtomSvg()}
            </div>
          </div>
          <div class="hub-hero-axis" aria-hidden="true"></div>
        </section>

        <!-- КОРИДОР РАЗДЕЛОВ -->
        <div class="hub-corridor" id="hub-corridor">

          <!-- 01 · С ЧЕГО НАЧАТЬ -->
          <section class="hub-hall" id="hub-intro" aria-labelledby="hallIntroTitle">
            <div class="hub-hall-head">
              <span class="hub-hall-kicker">01 · С чего начать</span>
              <h2 class="hub-hall-title" id="hallIntroTitle">Атомная энергетика — понятно и наглядно</h2>
              <p class="hub-hall-sub">Платформа объединяет два уровня: понятные объяснения без формул — для первого знакомства, и живые цифровые двойники — для инженерной практики.</p>
            </div>
            <div class="hub-hall-start">
              <article class="hub-card hub-visual-door hub-nav-card">
                <div class="hub-visual-stage hub-visual-stage-scheme">
                  <span class="hub-visual-badge">Для всех · без формул</span>
                  <img class="hub-visual-img" src="${esc(FISSION_SCHEME_SRC)}" alt="Схема деления ядра урана-235 и преобразования тепла в электроэнергию" decoding="async">
                </div>
                <div class="hub-visual-body">
                  <h3 class="hub-card-title">
                    <button type="button" class="hub-nav-card-btn" data-hub-subpage="basics">Атомная энергетика простыми словами</button>
                  </h3>
                  <p class="hub-text">Как деление ядра урана-235 даёт электричество и как работают 4 барьера защиты.</p>
                  <div class="hub-visual-cta" aria-hidden="true">Открыть →</div>
                </div>
              </article>

              <article class="hub-card hub-visual-door hub-nav-card">
                <div class="hub-visual-stage hub-visual-stage-svg">
                  <span class="hub-visual-badge">Факты и аргументы</span>
                  ${renderWhyNuclearVisualSvg()}
                </div>
                <div class="hub-visual-body">
                  <h3 class="hub-card-title">
                    <button type="button" class="hub-nav-card-btn" data-hub-subpage="why-nuclear">Почему атомная энергетика развивается сейчас</button>
                  </h3>
                  <p class="hub-text">Высокая энергоёмкость урана, стабильная генерация 24/7 и пассивная безопасность.</p>
                  <div class="hub-visual-cta" aria-hidden="true">Открыть →</div>
                </div>
              </article>
            </div>
          </section>

          <!-- 02 · ЖИВЫЕ ЦИФРОВЫЕ ДВОЙНИКИ -->
          <section class="hub-hall" id="hub-modules" aria-labelledby="hallModulesTitle">
            <div class="hub-hall-head">
              <span class="hub-hall-kicker">02 · Практика и моделирование</span>
              <h2 class="hub-hall-title" id="hallModulesTitle">Живые цифровые двойники</h2>
              <p class="hub-hall-sub">Интерактивные модели ядерных установок с расчётной физикой, схемами систем, пультом управления и 3D-моделью.</p>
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
                  <p class="hub-flagship-desc">Живой цифровой двойник: разрез систем, пульт управления, активная зона, 3D-модель и паспорт установки.</p>
                  <div class="hub-flagship-actions">
                    <button type="button" class="hub-btn hub-btn-hero-primary" data-hub-launch="systems">Открыть симулятор →</button>
                    <button type="button" class="hub-btn hub-btn-hero-ghost" data-hub-launch="reactor">О реакторе</button>
                  </div>
                </div>
              </article>

              <div class="hub-modules-side">
                <article class="hub-door-side">
                  <img class="hub-door-bg" src="img/bn800.jpg" alt="Реактор на быстрых нейтронах БН-800" decoding="async">
                  <div class="hub-door-scrim" aria-hidden="true"></div>
                  <div class="hub-door-top">
                    <span class="hub-badge">В разработке</span>
                  </div>
                  <div class="hub-side-body">
                    <h3 class="hub-side-title">Быстрый реактор БН-800 / БН-1200</h3>
                    <p class="hub-side-desc">Натриевый реактор на быстрых нейтронах для замыкания топливного цикла.</p>
                  </div>
                </article>

                <article class="hub-door-side">
                  <img class="hub-door-bg" src="img/ktm.jpg" alt="Токамак КТМ" decoding="async">
                  <div class="hub-door-scrim" aria-hidden="true"></div>
                  <div class="hub-door-top">
                    <span class="hub-badge">В разработке</span>
                  </div>
                  <div class="hub-side-body">
                    <h3 class="hub-side-title">Токамак КТМ</h3>
                    <p class="hub-side-desc">Материаловедческий токамак для испытания первой стенки термоядерных установок.</p>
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
              <p class="hub-hall-sub">От энергетики и управляемого синтеза до ускорителей частиц и ядерной медицины.</p>
            </div>
            <div class="hub-hall-directions">${directionsHtml}</div>
          </section>

          <!-- 04 · ИСТОРИИ: НАУКА И МИРНЫЙ АТОМ -->
          <section class="hub-hall" id="hub-stories" aria-labelledby="hallStoriesTitle">
            <div class="hub-hall-head">
              <span class="hub-hall-kicker">04 · Истории</span>
              <h2 class="hub-hall-title" id="hallStoriesTitle">История атома и мирного атома</h2>
              <p class="hub-hall-sub">Две отдельные хроники: фундаментальные открытия строения материи и путь гражданских ядерных технологий.</p>
            </div>
            <div class="hub-stories-band">
              <article class="hub-story-panel">
                <div class="hub-story-top">
                  <span class="hub-story-icon" aria-hidden="true">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="12" cy="12" r="2.2" fill="currentColor"/><ellipse cx="12" cy="12" rx="9" ry="3.8" transform="rotate(30 12 12)"/><ellipse cx="12" cy="12" rx="9" ry="3.8" transform="rotate(-30 12 12)"/></svg>
                  </span>
                  <span class="hub-story-tag">V в. до н. э. — XXI в.</span>
                </div>
                <h3 class="hub-story-title">
                  <button type="button" class="hub-story-trigger" data-hub-subpage="history">История атома</button>
                </h3>
                <p class="hub-story-lead">Как открыли электрон, ядро, кванты, деление урана и кварки.</p>
                <span class="hub-story-cta" aria-hidden="true">Читать хронику →</span>
              </article>

              <article class="hub-story-panel">
                <div class="hub-story-top">
                  <span class="hub-story-icon" aria-hidden="true">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M13 3L6 13h5l-1 8 7-10h-5l1-8z"/></svg>
                  </span>
                  <span class="hub-story-tag">1954 — наши дни</span>
                </div>
                <h3 class="hub-story-title">
                  <button type="button" class="hub-story-trigger" data-hub-subpage="peaceful-atom">История мирного атома</button>
                </h3>
                <p class="hub-story-lead">Первые АЭС, школа ВВЭР, ледоколы, медицина и уроки безопасности.</p>
                <span class="hub-story-cta" aria-hidden="true">Открыть историю →</span>
              </article>
            </div>
          </section>

          <!-- 05 · ВУЗЫ И ИНЖЕНЕРНЫЙ БАЗИС -->
          <section class="hub-hall" id="hub-knowledge" aria-labelledby="hallKnowledgeTitle">
            <div class="hub-hall-head">
              <span class="hub-hall-kicker">05 · Учёба и база данных</span>
              <h2 class="hub-hall-title" id="hallKnowledgeTitle">Вузы и инженерный базис</h2>
              <p class="hub-hall-sub">Куда поступать по ядерным специальностям и на каких учебниках строятся расчёты.</p>
            </div>
            <div class="hub-hall-knowledge">
              <article class="hub-card hub-knowledge-door hub-nav-card">
                <div class="hub-knowledge-art">${renderUniversitiesArtSvg()}</div>
                <div class="hub-knowledge-body">
                  <h3 class="hub-card-title">
                    <button type="button" class="hub-nav-card-btn" data-hub-subpage="universities">Профильные вузы мира</button>
                  </h3>
                  <p class="hub-text">Ведущие университеты и научные школы по четырём направлениям атомной инженерии.</p>
                  <div class="hub-visual-cta" aria-hidden="true">Смотреть каталог →</div>
                </div>
              </article>

              <article class="hub-card hub-knowledge-door hub-nav-card">
                <div class="hub-knowledge-art">${renderSourcesArtSvg()}</div>
                <div class="hub-knowledge-body">
                  <h3 class="hub-card-title">
                    <button type="button" class="hub-nav-card-btn" data-hub-theory="sources">Инженерный базис и источники</button>
                  </h3>
                  <p class="hub-text">Формулы, математическая модель цифровых двойников и проверенные учебники без выдуманных чисел.</p>
                  <div class="hub-visual-cta" aria-hidden="true">Открыть источники →</div>
                </div>
              </article>
            </div>
          </section>

          <footer class="hub-footer">
            <div class="hub-footer-brand">
              <strong>ReactorLab</strong>
              <span>Образовательная платформа по атомной инженерии и живые цифровые двойники</span>
              <span class="hub-footer-dot" aria-hidden="true">·</span>
              <button type="button" class="hub-footer-quiet" data-hub-subpage="about">О проекте</button>
            </div>
            <nav class="hub-footer-links" aria-label="Быстрые переходы">
              <button type="button" class="hub-footer-link" data-hub-subpage="basics">Простыми словами</button>
              <button type="button" class="hub-footer-link" data-hub-launch="systems">Живые двойники</button>
              <button type="button" class="hub-footer-link" data-hub-theory="sources">Источники</button>
              <button type="button" class="hub-footer-link" data-hub-feedback>Нашли ошибку?</button>
            </nav>
          </footer>
        </div>
      </div>`;
  }

  function renderSubpageHtml(pageKey) {
    if (window.REACTOR_STORIES && window.REACTOR_STORIES.has(pageKey)) {
      return window.REACTOR_STORIES.render(pageKey);
    }
    const page = SUBPAGES[pageKey];
    if (!page) return renderOverviewHtml();
    const cards = Array.isArray(page.cards) ? page.cards : [];
    const gridClass = cards.length === 4 ? 'hub-grid-2' : 'hub-grid-3';
    const cardsHtml = cards.map(c => `
      <article class="hub-card hub-subpage-card">
        <h2 class="hub-card-title">${esc(c.title)}</h2>
        <p class="hub-text">${esc(c.text)}</p>
      </article>`).join('');
    const cardsBlockHtml = cards.length ? `<div class="hub-grid ${gridClass}">${cardsHtml}</div>` : '';

    const fissionHtml = page.withFissionScheme
      ? `<section class="hub-section" id="hub-fission-page"><h2 class="hub-section-title">Как работает деление ядра и рождается энергия</h2>${renderFissionBlock(false)}</section>`
      : '';

    const reactorClassesHtml = page.withReactorClasses
      ? `<section class="hub-section" id="hub-reactor-classes"><h2 class="hub-section-title">Какие бывают реакторы</h2><div class="hub-grid hub-grid-3">${renderReactorClasses()}</div></section>`
      : '';

    const simBtn = page.simAction
      ? `<button type="button" class="hub-btn hub-btn-primary" data-hub-launch="${esc(page.simAction.view)}">${esc(page.simAction.label)}</button>`
      : '';

    let secBtn = '';
    if (page.secondaryAction) {
      if (page.secondaryAction.view) {
        secBtn = `<button type="button" class="hub-btn hub-btn-secondary" data-hub-launch="${esc(page.secondaryAction.view)}">${esc(page.secondaryAction.label)}</button>`;
      } else if (page.secondaryAction.subpage) {
        secBtn = `<button type="button" class="hub-btn hub-btn-secondary" data-hub-subpage="${esc(page.secondaryAction.subpage)}">${esc(page.secondaryAction.label)}</button>`;
      }
    }

    return `
      <div class="hub-inner">
        <div class="hub-subpage-bar">
          <button type="button" class="hub-btn hub-btn-ghost" data-hub-back>← На главную</button>
          <div class="hub-subpage-actions">${secBtn}${simBtn}</div>
        </div>
        <header class="hub-sub-hero">
          <div class="hub-tag">${esc(page.kicker)}</div>
          <h1 class="hub-title" tabindex="-1">${esc(page.title)}</h1>
          <p class="hub-subtitle">${esc(page.lead)}</p>
        </header>
        ${fissionHtml}
        ${cardsBlockHtml}
        ${reactorClassesHtml}
      </div>`;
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
    '#hub/basics': 'Атомная энергетика простыми словами',
    '#hub/why-nuclear': 'Почему атом развивается сейчас',
    '#hub/fission': 'Ядерная энергетика',
    '#hub/fusion': 'Термоядерный синтез',
    '#hub/accelerator': 'Ускорительная физика',
    '#hub/medicine': 'Ядерная медицина',
    '#hub/history': 'История атома',
    '#hub/peaceful-atom': 'История мирного атома',
    '#hub/site-history': 'Об авторе — ReactorLab',
    '#hub/about': 'Об авторе — ReactorLab',
    '#hub/universities': 'Профильные вузы мира',
    '#systems': 'Симулятор — Системы',
    '#controls': 'Симулятор — Управление',
    '#core': 'Симулятор — Активная зона',
    '#3d': 'Симулятор — 3D модель',
    '#model3d': 'Симулятор — 3D модель',
    '#reactor': 'Симулятор — О реакторе',
    '#theory': 'Инженерный базис и источники'
  };

  function getFeedbackContext() {
    const theoryModal = document.getElementById('modalTheory') || document.getElementById('theoryDrawer');
    if (theoryModal && theoryModal.classList.contains('open')) {
      const activeTab = theoryModal.querySelector('.theory-tab.active');
      const tabTitle = activeTab ? activeTab.textContent.replace(/\s+/g, ' ').trim() : '';
      return {
        hash: '#theory',
        label: tabTitle ? `Инженерный базис — ${tabTitle}` : FEEDBACK_LOCATION_MAP['#theory']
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
        document.querySelectorAll('.hub-top-dropdown').forEach(p => {
          if (typeof p.hidePopover === 'function' && p.matches && p.matches(':popover-open')) p.hidePopover();
        });
      } catch (_err) {}
      openFeedbackDialog(feedbackBtn);
      if (window.sound && typeof window.sound.click === 'function') window.sound.click(620);
    });
  }

  function bindFallbacks(root) {
    const markBroken = img => {
      if (img.classList.contains('hub-scheme-img')) {
        const altSrc = img.dataset.altSrc;
        if (altSrc && !img.dataset.triedAlt) {
          img.dataset.triedAlt = '1';
          img.src = altSrc;
          return;
        }
        const schemeBox = img.closest('[data-scheme-box]');
        if (schemeBox) schemeBox.classList.add('is-fallback');
        return;
      }
      img.style.display = 'none';
    };

    root.querySelectorAll('.hub-scheme-img, .hub-door-bg, .hub-visual-img').forEach(img => {
      if (img.complete && img.naturalWidth === 0 && img.getAttribute('src')) markBroken(img);
    });
    return markBroken;
  }

  function hasHubSubpage(key) {
    if (window.REACTOR_STORIES && window.REACTOR_STORIES.has(key)) return true;
    return Boolean(key && Object.prototype.hasOwnProperty.call(SUBPAGES, key));
  }

  function syncHubTopNav() {
    const curHash = (window.location.hash || '#hub').trim().toLowerCase();

    const nav = document.getElementById('hubTopNav');
    if (nav) {
      nav.querySelectorAll('.hub-top-item').forEach(item => {
        const trigger = item.querySelector('.hub-top-trigger');
        let hasCurrent = false;
        item.querySelectorAll('.hub-drop-link[href]').forEach(link => {
          const href = (link.getAttribute('href') || '').trim().toLowerCase();
          const isCurrent = href && href === curHash;
          if (isCurrent) {
            link.setAttribute('aria-current', 'page');
            hasCurrent = true;
          } else {
            link.removeAttribute('aria-current');
          }
        });
        if (trigger) trigger.classList.toggle('is-current-group', hasCurrent);
      });
    }

    const mobileDrawer = document.getElementById('mobileNavDrawer');
    if (mobileDrawer) {
      mobileDrawer.querySelectorAll('.mobile-nav-link[href]').forEach(link => {
        const href = (link.getAttribute('href') || '').trim().toLowerCase();
        const isCurrent = href && href === curHash;
        if (isCurrent) link.setAttribute('aria-current', 'page');
        else link.removeAttribute('aria-current');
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
        if (typeof window.openTheoryDrawer === 'function') window.openTheoryDrawer(true);
        if (typeof window.switchTheoryTab === 'function' && theoryBtn.dataset.hubTheory) {
          window.switchTheoryTab(theoryBtn.dataset.hubTheory);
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
      const supportsAnchor = Boolean(window.CSS && CSS.supports && CSS.supports('position-area', 'block-end'));

      nav.querySelectorAll('.hub-top-dropdown[popover]').forEach(dropdown => {
        const trigger = nav.querySelector(`.hub-top-trigger[aria-controls="${dropdown.id}"]`);
        dropdown.addEventListener('toggle', event => {
          const isOpen = event.newState === 'open';
          if (trigger) trigger.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
          if (isOpen && !supportsAnchor && trigger) {
            const tr = trigger.getBoundingClientRect();
            const dr = dropdown.getBoundingClientRect();
            const top = Math.min(window.innerHeight - dr.height - 12, tr.bottom + 6);
            const left = Math.max(12, Math.min(tr.left, window.innerWidth - dr.width - 12));
            dropdown.style.top = `${Math.max(8, top)}px`;
            dropdown.style.left = `${left}px`;
          }
        });
      });

      nav.addEventListener('click', e => {
        const linkEl = e.target.closest('.hub-drop-link');
        if (!linkEl) return;
        const parentPopover = linkEl.closest('.hub-top-dropdown[popover]');
        if (parentPopover && typeof parentPopover.hidePopover === 'function') {
          try {
            if (parentPopover.matches(':popover-open')) parentPopover.hidePopover();
          } catch (_err) {}
        }
        const theoryBtn = e.target.closest('[data-hub-theory]');
        if (theoryBtn) {
          if (typeof window.openTheoryDrawer === 'function') window.openTheoryDrawer(true);
          if (typeof window.switchTheoryTab === 'function' && theoryBtn.dataset.hubTheory) {
            window.switchTheoryTab(theoryBtn.dataset.hubTheory);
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

    function showOverview(options = {}) {
      const restoreFocus = Boolean(options.restoreFocus);
      const shouldUpdateHash = Boolean(options.updateHash);
      if (viewState.mode !== 'overview') {
        if (window.REACTOR_STORIES && typeof window.REACTOR_STORIES.unmount === 'function') {
          window.REACTOR_STORIES.unmount();
        }
        viewState.mode = 'overview';
        viewState.key = null;
        viewState.badHash = '';
        root.innerHTML = renderOverviewHtml();
        root.scrollTop = 0;
        bindFallbacks(root);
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
        if (window.REACTOR_STORIES && typeof window.REACTOR_STORIES.unmount === 'function') {
          window.REACTOR_STORIES.unmount();
        }
        viewState.mode = 'subpage';
        viewState.key = pageKey;
        viewState.badHash = '';
        lastTriggerSelector = `[data-hub-subpage="${pageKey}"]`;
        root.innerHTML = renderSubpageHtml(pageKey);
        root.scrollTop = 0;
        bindFallbacks(root);
        if (window.REACTOR_STORIES && window.REACTOR_STORIES.has(pageKey)) {
          window.REACTOR_STORIES.mount(root, root);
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
      if (window.REACTOR_STORIES && typeof window.REACTOR_STORIES.unmount === 'function') {
        window.REACTOR_STORIES.unmount();
      }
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
        e.target.classList.contains('hub-scheme-img') ||
        e.target.classList.contains('hub-door-bg') ||
        e.target.classList.contains('hub-visual-img')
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
        if (typeof window.openTheoryDrawer === 'function') window.openTheoryDrawer(true);
        if (typeof window.switchTheoryTab === 'function' && theoryBtn.dataset.hubTheory) {
          window.switchTheoryTab(theoryBtn.dataset.hubTheory);
        }
        return;
      }

      const launchBtn = e.target.closest('[data-hub-launch]');
      if (launchBtn) {
        const target = launchBtn.dataset.hubLaunch;
        if (typeof window.activateViewMode === 'function') {
          window.activateViewMode(target, { updateHash: true, push: true });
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
      !['#systems', '#controls', '#core', '#model3d', '#3d', '#reactor', '#theory'].includes(initLower)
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
