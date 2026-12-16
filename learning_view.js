/* ==========================================================================
   ReactorLab — Двери треков на главной (#hub-plan), страница обучения
   (#hub/learn, #hub/learn/starter, #hub/learn/student) и тренажёры:
     - #hub/trainer-chain  (Свободный стенд: цепная реакция и два контура)
     - #hub/trainer-kks    (Практикум В-491: ситуации и коды KKS)
   Подключается после universities_view.js и до hub_view.js.
   ========================================================================== */
(() => {
  'use strict';

  const STORAGE_KEY = 'reactorlab_learning_v1';

  // Равновесные пресеты стенда: rods = 57.4 + (powerPct - 25.0) * 0.2
  const CHAIN_PRESETS = {
    default: { powerPct: 25.0, rods: 57.4, boron: 6.2, pressureMPa: 16.2, tOutRaw: 296.8 },
    q1: { powerPct: 25.0, rods: 57.4, boron: 6.2, pressureMPa: 16.2, tOutRaw: 296.8 },
    q2: { powerPct: 85.0, rods: 69.4, boron: 6.2, pressureMPa: 16.2, tOutRaw: 323.1 },
    q3: { powerPct: 80.0, rods: 68.4, boron: 6.2, pressureMPa: 16.2, tOutRaw: 320.9 }
  };

  const MISSION_TEXTS = {
    m1: {
      badge: 'Задание 1',
      title: 'Выведи и стабилизируй 100 %',
      desc: 'Подними мощность в диапазон 90–108 % и верни kэфф в 0,995–1,005 на 2 секунды.',
      wait: 'Ожидание: выведите мощность и удержите kэфф ≈ 1,000.',
      done: 'Вывод: стержни задают скорость изменения мощности, а не её уровень — на нужном уровне их возвращают в равновесие (~72 %).'
    },
    m2: {
      badge: 'Задание 2',
      title: 'Зачем в реакторе 16,2 МПа?',
      desc: 'На мощности ≥ 55 % опусти давление P₁ ≤ 11,0 МПа, чтобы вода закипела и пузырьки пара сами погасили реакцию (kэфф < 0,992).',
      wait: 'Совет: поднимите мощность выше 55 %, затем снижайте P₁.',
      done: 'Вывод: без 16,2 МПа вода закипает ~300 °C; пар хуже замедляет нейтроны, и мощность падает сама (отрицательный плотностный эффект).'
    },
    m3: {
      badge: 'Задание 3',
      title: 'Останов реактора (< 5 %)',
      desc: 'Заглуши цепную реакцию до мощности ниже 5 % — кнопкой «АЗ-1» или вводом бора.',
      wait: 'Ожидание: снизьте мощность ниже 5 %.',
      done: 'Вывод: АЗ-1 сбрасывает стержни за секунды (в В-491 — 1,2–4,0 с), тогда как борное регулирование действует плавно.'
    }
  };

  const STARTER_QUESTS = [
    {
      id: 'q1',
      num: '1.1',
      shortTitle: 'Равновесие kэфф = 1',
      title: 'Как удерживается мощность: kэфф = 1 и стержни СУЗ',
      summary: 'Почему нельзя просто «поставить стержни на 100 %» и забыть о них — проверяем управление скоростью реакции.',
      predictPrompt: 'Сейчас реактор стабильно держит 25 % мощности (kэфф = 1,000). Вы приподнимаете стержни СУЗ вверх, и мощность начинает расти. Когда она достигнет 100 %, что нужно сделать со стержнями, чтобы остановить рост на уровне 100 %?',
      options: [
        'Оставить стержни максимально высоко — ведь мощность стала в 4 раза больше',
        'Вернуть стержни ближе к равновесию (около 72 %), чтобы kэфф снова стал равен 1,000',
        'Сбросить все стержни до 0 %, иначе мощность продолжит расти бесконечно'
      ],
      correct: 1,
      labKind: 'chain',
      missionKey: 'm1',
      presetKey: 'q1',
      goalText: 'Выведи мощность в 90–108 % (2880–3456 МВт) и удержи равновесие kэфф ∈ [0,995; 1,005] в течение 2,0 с.',
      takeawayTitle: 'Стержни задают скорость изменения мощности, а не её уровень',
      takeawayText: 'Когда kэфф > 1, каждое новое поколение нейтронов больше предыдущего — мощность растёт, даже если вы перестали двигать стержни. Чтобы зафиксировать 100 % (3200 МВт в ВВЭР-1200), оператор или автоматика возвращает реактивность к нулю (kэфф = 1,000). На номинале В-491 рабочая группа №12 стоит около 72,4 %.',
      theoryTab: 'kinetics',
      theoryLabel: 'Точечная кинетика в «Теории»'
    },
    {
      id: 'q2',
      num: '1.2',
      shortTitle: 'Зачем 16,2 МПа в 1К',
      title: 'Давление 16,2 МПа и самогашение при закипании',
      summary: 'Проверяем, зачем реактору огромное давление в первом контуре и что делает вода, если давление падает.',
      predictPrompt: 'Вода в первом контуре ВВЭР-1200 нагрета выше 320 °C, но не кипит, потому что находится под давлением 16,2 МПа. Что случится с цепной реакцией на горячем реакторе, если давление упадёт до 10 МПа и вода начнёт кипеть?',
      options: [
        'Мощность резко вырастет: пузырьки пара ускорят деление ядер урана',
        'Вода закипит, плотность замедлителя снизится, и цепная реакция сама начнёт гаснуть',
        'Давление воды на цепную реакцию не влияет — мощность останется прежней'
      ],
      correct: 1,
      labKind: 'chain',
      missionKey: 'm2',
      presetKey: 'q2',
      goalText: 'На стенде уже 85 % мощности: опусти ползунок давления P₁ до 11,0 МПа или ниже и посмотри на пузырьки пара и kэфф (< 0,992).',
      takeawayTitle: 'Вода ВВЭР — одновременно теплоноситель и замедлитель',
      takeawayText: 'При 16,2 МПа температура кипения по IAPWS-IF97 равна 348,4 °C (на номинале В-491 запас до кипения около 18,7 °C). При сбросе давления до 10,0 МПа вода закипает уже при ~311 °C. Пар в разы менее плотный: нейтроны хуже замедляются до тепловых энергий, и реактивность уходит в минус. Это свойство самозащищённости водо-водяных реакторов.',
      theoryTab: 'feedbacks',
      theoryLabel: 'Обратные связи в «Теории»'
    },
    {
      id: 'q3',
      num: '1.3',
      shortTitle: 'АЗ-1 против бора',
      title: 'Быстрая защита АЗ-1 и плавный бор H₃BO₃',
      summary: 'Сравниваем два независимых способа заглушить реактор: падение стержней СУЗ и ввод борной кислоты.',
      predictPrompt: 'В реакторе ВВЭР-1200 цепную реакцию гасят твёрдыми стержнями СУЗ и раствором борной кислоты H₃BO₃ в воде. Если нужно экстренно остановить реактор за считанные секунды, какой канал сработает быстрее?',
      options: [
        'Борная кислота — жидкость мгновенно меняет концентрацию по всему объёму зоны',
        'Сброс стержней АЗ-1 — стержни падают в зону за секунды, а бор меняется плавно с запаздыванием',
        'Скорость останова одинакова для стержней и борной кислоты'
      ],
      correct: 1,
      labKind: 'chain',
      missionKey: 'm3',
      presetKey: 'q3',
      goalText: 'Сдвинь ползунок H₃BO₃ вверх и заметь запаздывание в воде, затем нажми «АЗ-1» (или доведи останов бором) до мощности < 5 %.',
      takeawayTitle: 'Разделение ролей: секунды для защиты, часы для кампании',
      takeawayText: 'По проектным данным ВВЭР-1200 ([ПР]) время падения органов СУЗ при АЗ-1 составляет 1,2–4,0 с. Борная кислота вводится и выводится через систему подпитки-продувки KBA медленно и равномерно — ей компенсируют выгорание топлива на протяжении всей кампании и медленные ксеноновые процессы.',
      theoryTab: 'safety',
      theoryLabel: 'Защиты и АЗ-1 в «Теории»'
    },
    {
      id: 'q4',
      num: '1.4',
      shortTitle: 'Внутри корпуса в 3D',
      title: 'Устройство корпуса реактора ВВЭР-1200 в 3D',
      summary: 'Переносим знания о стержнях и топливе в реальную 3D-сборку корпуса В-491: рентген и послойная разборка.',
      predictPrompt: 'Снаружи корпус ВВЭР-1200 выглядит как стальной цилиндр высотой более 11 м. Как устроены топливо и механизмы управления внутри него?',
      options: [
        'Внутри один монолитный урановый цилиндр, а над ним пустая паровая камера',
        'Внутри выгородки стоят 163 шестигранные кассеты ТВС-2М, а выше — блок защитных труб (БЗТ) и 121 привод СУЗ',
        'Внутри корпуса реактора размещены все четыре парогенератора и турбина'
      ],
      correct: 1,
      labKind: '3d',
      goalText: 'Открой 3D-модель корпуса, включи «Рентген» и «Разобрать», затем проверь порядок слоёв конструкции ниже.',
      takeawayTitle: 'Пять основных слоёв реактора ВВЭР-1200 (В-491)',
      takeawayText: 'По чертежам [ПР] и [АЭМ] высота корпуса — 11,18 м, а с верхним блоком и приводами ШЭМ-3 — 19,41 м. Внутри корпуса размещаются: шахта ВКУ (10,87 м), выгородка (4,45 м) со 163 ТВС-2М, блок защитных труб БЗТ (7,46 м) и крышка на 54 шпильках М170.',
      theoryTab: 'sources',
      theoryLabel: 'Источники [ПР] и [АЭМ]'
    }
  ];

  const Q4_CHECK_OPTIONS = [
    'Корпус → Шахта ВКУ → Выгородка и 163 ТВС-2М → БЗТ → Верхний блок (ШЭМ-3)',
    'Парогенератор → Турбина К-1200 → Корпус → Конденсатор',
    'Верхний блок → Корпус → Бассейн выдержки → Градирня'
  ];

  const STARTER_FUTURE_MODULES = [
    {
      num: 'Модуль 2',
      title: 'Парогенератор, турбина и электросеть',
      note: 'Запланирован: как 1-й контур передаёт тепло без смешивания сред, зачем конденсатор и градирня.'
    },
    {
      num: 'Модуль 3',
      title: 'Барьеры защиты и пассивная безопасность',
      note: 'Запланирован: 4 барьера, гермооболочка и отвод тепла без электричества через СПОТ ПГ.'
    }
  ];

  const STUDENT_STAGES = [
    {
      id: 's1',
      num: '01',
      badge: 'Доступно сейчас',
      ready: true,
      title: 'Физика и теплогидравлика РУ В-491',
      kicker: 'Ступень 1 из 6 · Программа IAEA CLP4NET',
      lead: 'Базовые параметры и обратные связи водо-водяного реактора под давлением: почему активная зона работает с запасом до кипения и как Доплер-эффект сдерживает скачок мощности.',
      facts: [
        ['Тепловая мощность', '3200 МВт ([Р2])'],
        ['Давление 1К / 2К', '16,2 МПа / 7,0 МПа ([Р2], [Р9])'],
        ['T на входе / выходе', '298,6 / 329,7 °C ([КН])'],
        ['Запас до кипения', '≈ 18,7 °C при Tнас 348,4 °C (IAPWS-IF97)'],
        ['Расход через зону', '88 000 м³/ч · 4 ГЦНА-1391 ([Р9])']
      ],
      task: 'Сверь проектные величины в паспорте реактора и проверь отрицательные обратные связи на тренажёре kэфф.',
      actions: [
        { label: 'Открыть паспорт В-491 →', launch: 'reactor', primary: true },
        { label: 'Тренажёр обратных связей', subpage: 'trainer-chain' },
        { label: 'Теория: теплогидравлика', theory: 'thermohydraulics' }
      ]
    },
    {
      id: 's2',
      num: '02',
      badge: 'Этап 2 · Квесты готовятся',
      ready: false,
      title: 'Пульт БЩУ, органы управления и уставки',
      kicker: 'Ступень 2 из 6 · Программа IAEA CLP4NET',
      lead: 'Знакомство с постами ВИУР и ВИУТ, автоматическим регулятором мощности (АРМ), уставками БЗОК по [ТЦ] и логикой блокировок 1-го и 2-го контуров.',
      facts: [
        ['Рабочая группа СУЗ', 'Группа №12 (номинал ~72,4 % ≈ 270 см)'],
        ['Время ввода ОР СУЗ (АЗ)', '1,2–4,0 с ([ПР], модель ≈ 3,6 с)'],
        ['БЗОК по уровню ПГ', '+300 / −900 мм от номинала 2,70 м ([ТЦ])'],
        ['Уставки АЗ-1 модели', '> 107 % Nном или P₁ > 17,8 МПа (◇ оценка модели)']
      ],
      task: 'Открой пульт БЩУ, найди посты ВИУР/ВИУТ, отключи один ГЦНА или измени уставку АРМ и проследи реакцию в журнале событий.',
      actions: [
        { label: 'Открыть пульт БЩУ →', launch: 'controls', scenario: 'nominal', primary: true },
        { label: 'Теория: обратные связи', theory: 'feedbacks' }
      ]
    },
    {
      id: 's3',
      num: '03',
      badge: 'Сценарий готов',
      ready: true,
      title: 'Нормальная эксплуатация: пуск 3 → 50 %',
      kicker: 'Ступень 3 из 6 · Программа IAEA CLP4NET',
      lead: 'Вывод энергоблока в энергетическом диапазоне мощности: согласованное действие АРМ, разбавления борной кислоты, набора нагрузки турбиной и паросброса БРУ-К.',
      facts: [
        ['Старт сценария', '3 % Nном (96 МВт), бор 9,29 г/кг, группа №12 на 48 %'],
        ['Блокировка разбавления', 'Автоматически при группе №12 ≤ 20 % (◇)'],
        ['Сброс пара в конденсатор', 'БРУ-К: откр. 7,3 МПа, регул. 6,9 МПа ([ТЦ])'],
        ['Набор мощности турбиной', 'Следование за АРМ со скоростью 3 %/мин']
      ],
      task: 'Запусти сценарий «Подъём мощности 3 → 50 %», доведи блок до 1600 МВт, вовремя останови ввод дистиллята и проконтролируй давление P₂.',
      actions: [
        { label: 'Запустить «Пуск 3 → 50 %» →', launch: 'controls', scenario: 'startup', primary: true },
        { label: 'Теория: кинетика', theory: 'kinetics' }
      ]
    },
    {
      id: 's4',
      num: '04',
      badge: 'Сценарий готов',
      ready: true,
      title: 'Переходные режимы и йодная яма (Xe-135)',
      kicker: 'Ступень 4 из 6 · Программа IAEA CLP4NET',
      lead: 'Разгрузка энергоблока со 100 % до 30 % Nном, накопление ксенона-135 из распада йода-135 (T½ ≈ 6,57 ч), риск потери запаса реактивности и работа с таймскипом.',
      facts: [
        ['Сценарий на БЩУ', 'Разгрузка 100 % → 30 % Nном (960 МВт т.)'],
        ['Максимум отравления', 'Через ~7–8 часов (проверка кнопкой [ТАЙМСКИП +8 ч])'],
        ['Компенсация ямы', 'Вывод группы №12 и разбавление H₃BO₃'],
        ['Критическая проверка', 'Не допустить выхода группы №12 на верхний концевик']
      ],
      task: 'Запусти сценарий «Ксеноновое отравление», выполни таймскип +8 ч и удержи критичность на 30 % Nном.',
      actions: [
        { label: 'Запустить «Йодная яма» →', launch: 'controls', scenario: 'xenon', primary: true },
        { label: 'Уравнения I-135 / Xe-135', theory: 'poisoning' }
      ]
    },
    {
      id: 's5',
      num: '05',
      badge: 'Сценарии готовы',
      ready: true,
      title: 'Проектные аварии: течь Ду 200 и обесточивание',
      kicker: 'Ступень 5 из 6 · Программа IAEA CLP4NET',
      lead: 'Глубокоэшелонированная защита В-491: поочерёдное включение САОЗ ВД, ГЕ-1 и САОЗ НД при потере теплоносителя, а также пассивный отвод тепла через СПОТ ПГ при потере переменного тока.',
      facts: [
        ['САОЗ ВД (JND)', '4 × 100 %, 150 м³/ч, подача при P₁ < 7,9 МПа ([КН], [Р2])'],
        ['Гидроёмкости ГЕ-1 (JNG50…80)', '4 × 60 м³, азот 5,9 МПа, ≥ 16 г/кг бора ([КН])'],
        ['САОЗ НД (JNG-1)', '4 × 100 %, 750 м³/ч, подача при P₁ < 2,45 МПа ([КН])'],
        ['СПОТ ПГ (JNB)', '4 × 33,3 %, 16 секций ТОАР, БАОТ 4 × 538 м³, 24 ч ([КН], [Р2])']
      ],
      task: 'Открой разрез гермооболочки в одном из аварийных сценариев и проследи порядок включения систем безопасности и давление в ГО.',
      actions: [
        { label: 'Запустить течь Ду 200 →', launch: 'systems', scenario: 'loca', primary: true },
        { label: 'Запустить обесточивание →', launch: 'systems', scenario: 'blackout' },
        { label: 'Аварии и защиты в «Теории»', theory: 'safety' }
      ]
    },
    {
      id: 's6',
      num: '06',
      badge: 'Практикум готов',
      ready: true,
      title: 'Анализ пределов и коды систем KKS В-491',
      kicker: 'Ступень 6 из 6 · Программа IAEA CLP4NET',
      lead: 'Закрепление знаний на 6 инженерных кейсах «Что будет, если…?» и тренажёре подтверждённых кодов KKS проекта В-491 по источникам [КН], [ТЦ] и [Р2].',
      facts: [
        ['6 инженерных кейсов', 'Кипение 1К, Xe-135, эшелоны САОЗ, СПОТ ПГ, БРУ-К/А, Доплер'],
        ['8 проверяемых кодов KKS', 'JND, JNG-1, JNG50…80, JNB, JDH, JMN, LBA, LAB'],
        ['Шпаргалка В-491', '14 подтверждённых позиций без неподтверждённых кодов']
      ],
      task: 'Пройди 6 ситуационных кейсов и тренажёр KKS в отдельном интерактивном практикуме В-491.',
      actions: [
        { label: 'Открыть практикум В-491 →', subpage: 'trainer-kks', primary: true },
        { label: 'Источники В-491', theory: 'sources' }
      ]
    }
  ];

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
      action: { label: 'Проверить на тренажёре kэфф →', subpage: 'trainer-chain' },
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

  function fmtNum(v, dec = 1) {
    if (typeof v !== 'number' || !Number.isFinite(v)) return '—';
    return v.toFixed(dec).replace('.', ',');
  }

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  function loadState() {
    const def = {
      track: 'starter',
      activeStarterQuest: 'q1',
      activeStudentStage: 's1',
      predictions: {},
      questDone: {},
      q4CheckSolved: false,
      visited3d: false,
      done: {},
      chainMissions: {},
      kksSolved: {}
    };
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return def;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return def;

      const validQuestIds = STARTER_QUESTS.map(q => q.id);
      const validStageIds = STUDENT_STAGES.map(s => s.id);
      const activeQ = validQuestIds.includes(parsed.activeStarterQuest) ? parsed.activeStarterQuest : 'q1';
      const activeS = validStageIds.includes(parsed.activeStudentStage) ? parsed.activeStudentStage : 's1';

      return {
        track: parsed.track === 'student' ? 'student' : 'starter',
        activeStarterQuest: activeQ,
        activeStudentStage: activeS,
        predictions: parsed.predictions && typeof parsed.predictions === 'object' ? { ...parsed.predictions } : {},
        questDone: parsed.questDone && typeof parsed.questDone === 'object' ? { ...parsed.questDone } : {},
        q4CheckSolved: Boolean(parsed.q4CheckSolved),
        visited3d: Boolean(parsed.visited3d),
        done: parsed.done && typeof parsed.done === 'object' ? { ...parsed.done } : {},
        chainMissions: parsed.chainMissions && typeof parsed.chainMissions === 'object' ? { ...parsed.chainMissions } : {},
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

  function getStarterDoneCount(st) {
    return STARTER_QUESTS.filter(q => Boolean(st.questDone[q.id])).length;
  }

  function getTrack() {
    return loadState().track;
  }

  // ===========================================================================
  // 1. СЕКЦИЯ НА ГЛАВНОЙ (#hub-plan): ДВЕ КРУПНЫЕ ФОТО-ДВЕРИ ТРЕКОВ
  // ===========================================================================

  function renderPlanSection() {
    const st = loadState();
    const starterDone = getStarterDoneCount(st);
    const starterTotal = STARTER_QUESTS.length;
    const starterPct = Math.round((starterDone / starterTotal) * 100);
    const starterPill = starterDone > 0 ? `${starterDone} / ${starterTotal} квеста` : '4 квеста · живой стенд';
    const starterCta = starterDone === 0
      ? 'Начать трек →'
      : starterDone < starterTotal
        ? 'Продолжить обучение →'
        : 'Повторить модуль →';

    const kksCasesDone = CASES_V491.filter(c => Boolean(st.kksSolved[c.id])).length;
    const kksCodesDone = KKS_ITEMS.filter(k => Boolean(st.kksSolved[`kks-${k.code}`])).length;
    const studentPill = (kksCasesDone > 0 || kksCodesDone > 0)
      ? `Кейсы ${kksCasesDone}/${CASES_V491.length} · KKS ${kksCodesDone}/${KKS_ITEMS.length}`
      : 'Практикум KKS + БЩУ';

    return `
      <section class="hub-hall lp-plan-hall" id="hub-plan" aria-labelledby="hallPlanTitle">
        <div class="hub-hall-head">
          <span class="hub-hall-kicker">Обучение по шагам</span>
          <h2 class="hub-hall-title" id="hallPlanTitle">Выберите программу</h2>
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
              <span class="hub-badge hub-badge-active"><span class="hub-badge-dot" aria-hidden="true"></span>Пилотный модуль открыт</span>
              <span class="lp-track-door-stat">${esc(starterPill)}</span>
            </div>
            <div class="lp-track-door-body">
              <span class="lp-track-door-kicker">Трек 01 · Для начинающих и школьников</span>
              <h3 class="lp-track-door-title">
                <button type="button" class="lp-track-door-trigger" data-hub-subpage="learn/starter">С нуля: как работает реактор</button>
              </h3>
              <p class="lp-track-door-desc">Интерактивные квесты «Предскажи → Проверь руками → Вывод»: цепная реакция на живом стенде, давление 16,2 МПа и 3D-разборка корпуса.</p>
              ${starterDone > 0 ? `
                <div class="lp-door-progress" aria-label="Прогресс трека: ${starterDone} из ${starterTotal}">
                  <div class="lp-door-progress-track" aria-hidden="true">
                    <span class="lp-door-progress-fill" style="width: ${starterPct}%;"></span>
                  </div>
                  <span class="lp-door-progress-text">Пройдено ${starterDone} из ${starterTotal}</span>
                </div>` : ''}
              <span class="lp-track-door-cta" aria-hidden="true">${esc(starterCta)}</span>
            </div>
          </article>

          <article class="lp-track-door lp-track-door--student">
            <img
              class="hub-knowledge-bg"
              src="img/basics/control_room_balakovo.jpg"
              style="object-position: center 42%;"
              alt="Блочный щит управления энергоблока ВВЭР"
              decoding="async"
            >
            <div class="lp-track-door-scrim" aria-hidden="true"></div>
            <div class="lp-track-door-top">
              <span class="hub-badge">Инженерный трек · 6 ступеней</span>
              <span class="lp-track-door-stat">${esc(studentPill)}</span>
            </div>
            <div class="lp-track-door-body">
              <span class="lp-track-door-kicker">Трек 02 · Для студентов атомной инженерии</span>
              <h3 class="lp-track-door-title">
                <button type="button" class="lp-track-door-trigger" data-hub-subpage="learn/student">Студент: ВВЭР-1200 (В-491)</button>
              </h3>
              <p class="lp-track-door-desc">Программа по структуре МАГАТЭ (CLP4NET): теплогидравлика, пульт БЩУ, ксенон-135, течь Ду 200 и практикум кодов KKS.</p>
              <span class="lp-track-door-cta" aria-hidden="true">Открыть программу →</span>
            </div>
          </article>
        </div>
      </section>`;
  }

  function unmountPlanSection() {}

  function mountPlanSection() {}

  // ===========================================================================
  // 2. ОБЩЕЕ ЯДРО ЖИВОГО СТЕНДА ЦЕПНОЙ РЕАКЦИИ (ГОСТ 14202-69 + IAPWS-IF97)
  // ===========================================================================

  function calcSatTempC(pMPa) {
    if (typeof window.calcSaturationTempC === 'function') {
      return window.calcSaturationTempC(pMPa);
    }
    const p = clamp(pMPa, 0.2, 22.0);
    return 100.0 + 248.36 * Math.pow((p - 0.1) / 16.1, 0.26);
  }

  function renderChainSchemeMarkup(idPrefix, preset) {
    const tIn0 = 285.8 + 12.8 * (preset.powerPct / 100);
    const elec0 = Math.round(preset.powerPct * 12.0);
    const therm0 = Math.round(preset.powerPct * 32.0);
    const tSat0 = calcSatTempC(preset.pressureMPa);
    const margin0 = Math.max(0, tSat0 - preset.tOutRaw);

    return `
      <div class="lp-scheme-head">
        <span class="lp-panel-kicker">Мнемосхема · ГОСТ 14202-69</span>
        <span class="lp-regime-pill" id="${idPrefix}Regime">Критический · стабильно</span>
      </div>

      <div class="lp-svg-wrap">
        <svg class="lp-chain-svg" viewBox="0 0 680 306" role="img" aria-label="Схема двух контуров реактора ВВЭР с движущимися стержнями СУЗ, нейтронами, парогенератором и турбиной">
          <defs>
            <linearGradient id="${idPrefix}CoreGlowGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#38BDF8" stop-opacity="0.18"/>
              <stop offset="50%" stop-color="#0284C7" stop-opacity="0.52"/>
              <stop offset="100%" stop-color="#1D547E" stop-opacity="0.24"/>
            </linearGradient>
            <linearGradient id="${idPrefix}VesselWater" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#DCFCE7"/>
              <stop offset="100%" stop-color="#BBF7D0"/>
            </linearGradient>
          </defs>

          <!-- ФОН КОНТУРОВ -->
          <rect x="6" y="6" width="668" height="294" rx="10" fill="#F8FAFC" stroke="#C6D5DF" stroke-width="1"/>

          <!-- 1-й КОНТУР (ВОДА + ЖЁЛТЫЕ КОЛЬЦА РАДИОАКТИВНОСТИ, ГОСТ 14202-69) -->
          <path d="M 148 134 H 264 V 162 H 294" fill="none" stroke="#15803D" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>
          <line x1="176" y1="129.5" x2="176" y2="138.5" stroke="#EAB308" stroke-width="3.5"/>
          <line x1="212" y1="129.5" x2="212" y2="138.5" stroke="#EAB308" stroke-width="3.5"/>
          <line x1="248" y1="129.5" x2="248" y2="138.5" stroke="#EAB308" stroke-width="3.5"/>

          <path d="M 294 212 H 236 V 230 H 148" fill="none" stroke="#15803D" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>
          <line x1="174" y1="225.5" x2="174" y2="234.5" stroke="#EAB308" stroke-width="3.5"/>
          <line x1="264" y1="207.5" x2="264" y2="216.5" stroke="#EAB308" stroke-width="3.5"/>

          <path d="M 196 134 V 84" fill="none" stroke="#15803D" stroke-width="4.5"/>
          <line x1="191.5" y1="108" x2="200.5" y2="108" stroke="#EAB308" stroke-width="3"/>

          <!-- КД (Компенсатор давления) -->
          <rect x="174" y="30" width="44" height="56" rx="12" fill="#FFFFFF" stroke="#1E293B" stroke-width="2"/>
          <rect x="176" y="54" width="40" height="30" rx="8" fill="#BBF7D0"/>
          <path d="M 176 54 H 216" stroke="#15803D" stroke-width="1.5" stroke-dasharray="3 2"/>
          <text x="196" y="46" text-anchor="middle" font-size="9.5" font-weight="700" fill="#08131F">КД</text>
          <text x="196" y="73" text-anchor="middle" font-size="9.5" font-family="JetBrains Mono, monospace" font-weight="700" fill="#08131F" id="${idPrefix}SvgP1">${fmtNum(preset.pressureMPa, 1)}</text>
          <text x="196" y="22" text-anchor="middle" font-size="9" font-weight="600" fill="#425466">P₁, МПа</text>

          <!-- ГЦНА на холодной нитке (красный — работает по стандарту ВВЭР) -->
          <circle cx="212" cy="230" r="14" fill="#DC2626" stroke="#1E293B" stroke-width="2"/>
          <path d="M 205 224 L 222 230 L 205 236 Z" fill="#FFFFFF"/>
          <text x="212" y="256" text-anchor="middle" font-size="9.5" font-weight="700" fill="#08131F">ГЦНА</text>

          <text x="206" y="121" text-anchor="start" font-size="9.5" font-weight="600" fill="#08131F">Гор. <tspan id="${idPrefix}SvgThot" font-family="JetBrains Mono, monospace">${fmtNum(preset.tOutRaw, 1)}°C</tspan></text>
          <text x="212" y="270" text-anchor="middle" font-size="9.5" font-weight="600" fill="#425466">Хол. <tspan id="${idPrefix}SvgTcold" font-family="JetBrains Mono, monospace">${fmtNum(tIn0, 1)}°C</tspan></text>

          <!-- 2-й КОНТУР -->
          <path d="M 332 108 V 68 H 458 V 96" fill="none" stroke="#DC2626" stroke-width="6.5" stroke-linecap="round" stroke-linejoin="round"/>
          <text x="395" y="59" text-anchor="middle" font-size="9.5" font-weight="700" fill="#991B1B">Свежий пар · 7,0 МПа</text>

          <path d="M 480 142 V 188" fill="none" stroke="#DC2626" stroke-width="6" stroke-dasharray="5 3"/>

          <path d="M 434 218 H 370" fill="none" stroke="#15803D" stroke-width="6" stroke-linecap="round"/>
          <polygon points="384,213 372,218 384,223" fill="#15803D"/>
          <text x="404" y="236" text-anchor="middle" font-size="9.5" font-weight="600" fill="#14532D">Пит. вода</text>

          <!-- РЕАКТОР ВВЭР -->
          <rect x="44" y="64" width="106" height="196" rx="34" fill="url(#${idPrefix}VesselWater)" stroke="#1E293B" stroke-width="2.5"/>
          <rect x="60" y="138" width="74" height="86" rx="5" fill="#E2ECF3" stroke="#1E293B" stroke-width="1.5"/>
          <rect id="${idPrefix}SvgCoreGlow" x="61" y="139" width="72" height="84" rx="4" fill="url(#${idPrefix}CoreGlowGrad)" opacity="0.35"/>
          <g stroke="#5F7F98" stroke-width="1" opacity="0.7">
            <line x1="72" y1="142" x2="72" y2="220"/>
            <line x1="84" y1="142" x2="84" y2="220"/>
            <line x1="97" y1="142" x2="97" y2="220"/>
            <line x1="110" y1="142" x2="110" y2="220"/>
            <line x1="122" y1="142" x2="122" y2="220"/>
          </g>

          <g id="${idPrefix}SvgRods" transform="translate(0, -34)">
            <rect x="65" y="138" width="4" height="74" rx="1.5" fill="#1E293B"/>
            <rect x="78" y="138" width="4" height="74" rx="1.5" fill="#1E293B"/>
            <rect x="95" y="138" width="4" height="74" rx="1.5" fill="#1E293B"/>
            <rect x="112" y="138" width="4" height="74" rx="1.5" fill="#1E293B"/>
            <rect x="125" y="138" width="4" height="74" rx="1.5" fill="#1E293B"/>
            <rect x="62" y="132" width="70" height="7" rx="2" fill="#0D2134"/>
            <line x1="97" y1="74" x2="97" y2="132" stroke="#1E293B" stroke-width="2.5"/>
          </g>
          <path d="M 46 92 Q 97 56 148 92" fill="#E8EFF3" stroke="#1E293B" stroke-width="2"/>
          <rect x="86" y="42" width="22" height="24" rx="3" fill="#16314A" stroke="#08131F" stroke-width="1.5"/>
          <text x="97" y="34" text-anchor="middle" font-size="10" font-weight="700" fill="#08131F">Реактор + СУЗ</text>

          <g id="${idPrefix}SvgNeutrons"></g>
          <g id="${idPrefix}SvgBubbles"></g>

          <!-- ПАРОГЕНЕРАТОР -->
          <rect x="288" y="108" width="84" height="134" rx="16" fill="#FFFFFF" stroke="#1E293B" stroke-width="2.4"/>
          <rect x="291" y="146" width="78" height="93" rx="12" fill="#DCFCE7"/>
          <path d="M 294 162 H 352 A 14 14 0 0 1 352 212 H 294" fill="none" stroke="#15803D" stroke-width="5.5"/>
          <path d="M 294 174 H 346 A 10 10 0 0 1 346 200 H 294" fill="none" stroke="#15803D" stroke-width="4" opacity="0.85"/>
          <text x="330" y="131" text-anchor="middle" font-size="10" font-weight="700" fill="#08131F">ПГВ</text>
          <text x="330" y="258" text-anchor="middle" font-size="9.5" font-weight="600" fill="#425466">1К ↔ 2К барьер</text>

          <!-- ТУРБИНА -->
          <polygon points="444,104 514,88 514,148 444,132" fill="#FFFFFF" stroke="#1E293B" stroke-width="2.2"/>
          <g id="${idPrefix}SvgTurbineRotor" transform="translate(480, 118)">
            <circle cx="0" cy="0" r="14" fill="#E8EFF3" stroke="#1D547E" stroke-width="1.5"/>
            <line x1="-11" y1="0" x2="11" y2="0" stroke="#16314A" stroke-width="2.2"/>
            <line x1="0" y1="-11" x2="0" y2="11" stroke="#16314A" stroke-width="2.2"/>
          </g>
          <text x="479" y="79" text-anchor="middle" font-size="10" font-weight="700" fill="#08131F">Турбина</text>

          <!-- ВАЛ И ГЕНЕРАТОР -->
          <line x1="514" y1="118" x2="546" y2="118" stroke="#1E293B" stroke-width="4"/>
          <rect x="546" y="96" width="54" height="44" rx="7" fill="#FFFFFF" stroke="#1E293B" stroke-width="2.2"/>
          <text x="573" y="116" text-anchor="middle" font-size="10" font-weight="700" fill="#08131F">Ген.</text>
          <text x="573" y="131" text-anchor="middle" font-size="9.5" font-family="JetBrains Mono, monospace" font-weight="700" fill="#1D547E" id="${idPrefix}SvgElec">${elec0} МВт</text>

          <!-- ЭЛЕКТРОСЕТЬ -->
          <path d="M 600 118 H 636 V 162" fill="none" stroke="#334155" stroke-width="3.2" stroke-linecap="round"/>
          <rect x="614" y="162" width="44" height="36" rx="6" fill="#E8EFF3" stroke="#334155" stroke-width="1.8"/>
          <text x="636" y="180" text-anchor="middle" font-size="9" font-weight="700" fill="#08131F">Сеть</text>
          <text x="636" y="191" text-anchor="middle" font-size="8.5" fill="#425466">50 Гц</text>

          <!-- КОНДЕНСАТОР -->
          <rect x="434" y="188" width="94" height="46" rx="8" fill="#FFFFFF" stroke="#1E293B" stroke-width="2"/>
          <rect x="437" y="212" width="88" height="19" rx="5" fill="#DCFCE7"/>
          <text x="481" y="205" text-anchor="middle" font-size="9.5" font-weight="700" fill="#08131F">Конденсатор</text>
          <path d="M 528 214 H 566" fill="none" stroke="#0284C7" stroke-width="3" stroke-dasharray="4 2"/>
          <text x="598" y="217" text-anchor="middle" font-size="8.5" font-weight="600" fill="#0369A1">Градирня (3К)</text>

          <!-- ЛЕГЕНДА ГОСТ 14202-69 -->
          <g transform="translate(20, 283)">
            <rect x="0" y="-7" width="14" height="5" rx="2" fill="#15803D"/>
            <text x="19" y="-2" font-size="9" font-weight="600" fill="#425466">Вода</text>
            <rect x="56" y="-7" width="14" height="5" rx="2" fill="#15803D"/>
            <line x1="63" y1="-8.5" x2="63" y2="-0.5" stroke="#EAB308" stroke-width="3"/>
            <text x="75" y="-2" font-size="9" font-weight="600" fill="#425466">Радиоактивность 1К</text>
            <rect x="184" y="-7" width="14" height="5" rx="2" fill="#DC2626"/>
            <text x="203" y="-2" font-size="9" font-weight="600" fill="#425466">Пар</text>
            <rect x="235" y="-7" width="14" height="4" rx="2" fill="#334155"/>
            <text x="254" y="-2" font-size="9" font-weight="600" fill="#425466">Электросеть</text>
          </g>
        </svg>
      </div>

      <div class="lp-kpi-grid">
        <div class="lp-kpi-card">
          <span class="lp-kpi-label">Коэфф. размножения k<sub>эфф</sub></span>
          <strong class="lp-kpi-val" id="${idPrefix}ValKeff">1,000</strong>
          <span class="lp-kpi-sub" id="${idPrefix}ValKeffSub">Критический режим</span>
        </div>
        <div class="lp-kpi-card">
          <span class="lp-kpi-label">Тепловая / эл. мощность</span>
          <strong class="lp-kpi-val" id="${idPrefix}ValPower">${therm0} МВт т.</strong>
          <span class="lp-kpi-sub" id="${idPrefix}ValPowerSub">${fmtNum(preset.powerPct, 1)} % N<sub>ном</sub> · ${elec0} МВт э.</span>
        </div>
        <div class="lp-kpi-card">
          <span class="lp-kpi-label">T выхода / T кипения</span>
          <strong class="lp-kpi-val" id="${idPrefix}ValTemp">${fmtNum(preset.tOutRaw, 1)} / ${fmtNum(tSat0, 1)} °C</strong>
          <span class="lp-kpi-sub" id="${idPrefix}ValTempSub">Однофазная вода 1К</span>
        </div>
        <div class="lp-kpi-card" id="${idPrefix}CardMargin">
          <span class="lp-kpi-label">Запас до кипения ΔT</span>
          <strong class="lp-kpi-val" id="${idPrefix}ValMargin">+${fmtNum(margin0, 1)} °C</strong>
          <span class="lp-kpi-sub" id="${idPrefix}ValMarginSub">Вода не кипит</span>
        </div>
      </div>`;
  }

  function renderChainControlsMarkup(idPrefix, preset, locked) {
    const disAttr = locked ? ' disabled tabindex="-1"' : '';
    return `
      <div class="lp-panel-head">
        <h3 class="lp-panel-title">Пульт управления</h3>
        <button type="button" class="lp-mini-reset" id="${idPrefix}ChainReset"${disAttr}>Сбросить стенд</button>
      </div>

      <div class="lp-slider-field">
        <div class="lp-slider-row">
          <label class="lp-slider-label" for="${idPrefix}RangeRods">Стержни СУЗ (извлечение)</label>
          <output class="lp-slider-val" id="${idPrefix}OutRods" for="${idPrefix}RangeRods">${fmtNum(preset.rods, 1)} %</output>
        </div>
        <input type="range" class="lp-range" id="${idPrefix}RangeRods" min="0" max="100" step="0.5" value="${preset.rods}"${disAttr}>
        <div class="lp-slider-hint">0 % — полностью в зоне (глушат реактор) · 100 % — выведены вверх</div>
      </div>

      <div class="lp-slider-field">
        <div class="lp-slider-row">
          <label class="lp-slider-label" for="${idPrefix}RangeBoron">Борная кислота H₃BO₃</label>
          <output class="lp-slider-val" id="${idPrefix}OutBoron" for="${idPrefix}RangeBoron">${fmtNum(preset.boron, 1)} г/кг (в воде: ${fmtNum(preset.boron, 1)})</output>
        </div>
        <input type="range" class="lp-range" id="${idPrefix}RangeBoron" min="0" max="12" step="0.1" value="${preset.boron}"${disAttr}>
        <div class="lp-slider-hint">Меняется медленнее стержней — для плавной компенсации запаса реактивности</div>
      </div>

      <div class="lp-slider-field">
        <div class="lp-slider-row">
          <label class="lp-slider-label" for="${idPrefix}RangePressure">Давление 1-го контура P₁</label>
          <output class="lp-slider-val" id="${idPrefix}OutPressure" for="${idPrefix}RangePressure">${fmtNum(preset.pressureMPa, 1)} МПа</output>
        </div>
        <input type="range" class="lp-range" id="${idPrefix}RangePressure" min="5.0" max="18.0" step="0.1" value="${preset.pressureMPa}"${disAttr}>
        <div class="lp-slider-hint">Проект В-491: 16,2 МПа (T<sub>нас</sub> = 348,4 °C)</div>
      </div>

      <div class="lp-scram-row">
        <button type="button" class="lp-scram-btn" id="${idPrefix}BtnAz1"${disAttr}>АЗ-1 · Сброс стержней</button>
        <span class="lp-scram-note">Падение всех стержней в зону</span>
      </div>`;
  }

  function mountChainLab(container, opts = {}) {
    const idPrefix = opts.idPrefix || 'lp';
    const preset = { ...(CHAIN_PRESETS[opts.presetKey] || CHAIN_PRESETS.default) };
    const mode = opts.mode === 'quest' ? 'quest' : 'standalone';
    let isLocked = Boolean(opts.locked);

    const els = {
      rangeRods: container.querySelector(`#${idPrefix}RangeRods`),
      rangeBoron: container.querySelector(`#${idPrefix}RangeBoron`),
      rangePressure: container.querySelector(`#${idPrefix}RangePressure`),
      outRods: container.querySelector(`#${idPrefix}OutRods`),
      outBoron: container.querySelector(`#${idPrefix}OutBoron`),
      outPressure: container.querySelector(`#${idPrefix}OutPressure`),
      btnAz1: container.querySelector(`#${idPrefix}BtnAz1`),
      btnReset: container.querySelector(`#${idPrefix}ChainReset`),
      regime: container.querySelector(`#${idPrefix}Regime`),
      valKeff: container.querySelector(`#${idPrefix}ValKeff`),
      valKeffSub: container.querySelector(`#${idPrefix}ValKeffSub`),
      valPower: container.querySelector(`#${idPrefix}ValPower`),
      valPowerSub: container.querySelector(`#${idPrefix}ValPowerSub`),
      valTemp: container.querySelector(`#${idPrefix}ValTemp`),
      valTempSub: container.querySelector(`#${idPrefix}ValTempSub`),
      valMargin: container.querySelector(`#${idPrefix}ValMargin`),
      valMarginSub: container.querySelector(`#${idPrefix}ValMarginSub`),
      cardMargin: container.querySelector(`#${idPrefix}CardMargin`),
      svgRods: container.querySelector(`#${idPrefix}SvgRods`),
      svgCoreGlow: container.querySelector(`#${idPrefix}SvgCoreGlow`),
      svgNeutrons: container.querySelector(`#${idPrefix}SvgNeutrons`),
      svgBubbles: container.querySelector(`#${idPrefix}SvgBubbles`),
      svgTurbineRotor: container.querySelector(`#${idPrefix}SvgTurbineRotor`),
      svgP1: container.querySelector(`#${idPrefix}SvgP1`),
      svgThot: container.querySelector(`#${idPrefix}SvgThot`),
      svgTcold: container.querySelector(`#${idPrefix}SvgTcold`),
      svgElec: container.querySelector(`#${idPrefix}SvgElec`)
    };
    if (!els.rangeRods || !els.svgRods) {
      return { destroy: () => {}, setLocked: () => {}, reset: () => {} };
    }

    const reducedMotion = Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

    const simLocal = {
      powerPct: preset.powerPct,
      rodsTarget: preset.rods,
      rodsActual: preset.rods,
      boronTarget: preset.boron,
      boronActual: preset.boron,
      pressureMPa: preset.pressureMPa,
      tOutRaw: preset.tOutRaw,
      scramActive: false,
      m1HoldTime: 0,
      rotorAngle: 0
    };

    const neutrons = Array.from({ length: 16 }, (_, i) => ({
      x: 66 + ((i * 19) % 60),
      y: 145 + ((i * 29) % 72),
      vx: (i % 2 === 0 ? 1 : -1) * (24 + (i % 5) * 6),
      vy: (i % 3 === 0 ? 1 : -1) * (18 + (i % 4) * 5)
    }));
    const bubbles = Array.from({ length: 14 }, (_, i) => ({
      x: 66 + ((i * 17) % 62),
      y: 146 + ((i * 23) % 74),
      speed: 22 + (i % 4) * 8,
      r: 1.8 + (i % 3) * 0.7
    }));

    const buildParticlesDom = () => {
      const nFrag = neutrons.map(() => '<circle cx="80" cy="170" r="2.2" fill="#0EA5E9" stroke="#FFFFFF" stroke-width="0.6"/>').join('');
      const bFrag = bubbles.map((_, idx) => `<circle cx="80" cy="180" r="${bubbles[idx].r}" fill="#FFFFFF" fill-opacity="0.85" stroke="#0284C7" stroke-width="0.8"/>`).join('');
      if (els.svgNeutrons) els.svgNeutrons.innerHTML = nFrag;
      if (els.svgBubbles) els.svgBubbles.innerHTML = bFrag;
    };
    buildParticlesDom();

    const applyControlsDisabledState = () => {
      [els.rangeRods, els.rangeBoron, els.rangePressure, els.btnAz1, els.btnReset].forEach(ctrl => {
        if (!ctrl) return;
        ctrl.disabled = isLocked;
        if (isLocked) ctrl.setAttribute('tabindex', '-1');
        else ctrl.removeAttribute('tabindex');
      });
    };
    applyControlsDisabledState();

    const resetSimToPreset = () => {
      simLocal.powerPct = preset.powerPct;
      simLocal.rodsTarget = preset.rods;
      simLocal.rodsActual = preset.rods;
      simLocal.boronTarget = preset.boron;
      simLocal.boronActual = preset.boron;
      simLocal.pressureMPa = preset.pressureMPa;
      simLocal.tOutRaw = preset.tOutRaw;
      simLocal.scramActive = false;
      simLocal.m1HoldTime = 0;
      els.rangeRods.value = String(preset.rods);
      els.rangeBoron.value = String(preset.boron);
      els.rangePressure.value = String(preset.pressureMPa);
    };

    const onRodsInput = () => {
      if (isLocked) return;
      simLocal.scramActive = false;
      simLocal.rodsTarget = parseFloat(els.rangeRods.value);
    };
    const onBoronInput = () => {
      if (isLocked) return;
      simLocal.boronTarget = parseFloat(els.rangeBoron.value);
    };
    const onPressureInput = () => {
      if (isLocked) return;
      simLocal.pressureMPa = parseFloat(els.rangePressure.value);
    };
    const onAz1 = () => {
      if (isLocked) return;
      simLocal.scramActive = true;
      simLocal.rodsTarget = 0;
      els.rangeRods.value = '0';
      if (window.sound && typeof window.sound.click === 'function') window.sound.click(440);
    };
    const onReset = () => {
      if (isLocked) return;
      resetSimToPreset();
      if (window.sound && typeof window.sound.click === 'function') window.sound.click(600);
    };

    els.rangeRods.addEventListener('input', onRodsInput);
    els.rangeBoron.addEventListener('input', onBoronInput);
    els.rangePressure.addEventListener('input', onPressureInput);
    if (els.btnAz1) els.btnAz1.addEventListener('click', onAz1);
    if (els.btnReset) els.btnReset.addEventListener('click', onReset);

    let rafId = 0;
    let lastTs = performance.now();

    const stepAndDraw = nowTs => {
      const dt = Math.min(0.05, Math.max(0.001, (nowTs - lastTs) / 1000));
      lastTs = nowTs;

      if (simLocal.scramActive) {
        simLocal.rodsActual = Math.max(0, simLocal.rodsActual - (100 / 1.8) * dt);
      } else {
        simLocal.rodsActual += (simLocal.rodsTarget - simLocal.rodsActual) * (1 - Math.exp(-dt / 0.25));
      }
      simLocal.boronActual += (simLocal.boronTarget - simLocal.boronActual) * (1 - Math.exp(-dt / 3.5));

      const tIn = 285.8 + 12.8 * (simLocal.powerPct / 100);
      const tOutTarget = tIn + 31.1 * (simLocal.powerPct / 100);
      simLocal.tOutRaw += (tOutTarget - simLocal.tOutRaw) * (1 - Math.exp(-dt / 1.2));

      const tSat = calcSatTempC(simLocal.pressureMPa);
      const superheat = Math.max(0, simLocal.tOutRaw - tSat);
      const voidPct = clamp(superheat * 1.8, 0, 45);
      const tOutDisplay = Math.min(simLocal.tOutRaw, tSat);
      const marginC = tSat - tOutDisplay;

      const rhoRods = (simLocal.rodsActual - 57.4) * 0.0012;
      const rhoFeedback = -(simLocal.powerPct - 25.0) * 0.00024;
      const rhoBoron = -(simLocal.boronActual - 6.2) * 0.009;
      const rhoVoid = -voidPct * 0.0011;
      const rho = rhoRods + rhoFeedback + rhoBoron + rhoVoid;
      const kEff = clamp(1.0 + rho, 0.85, 1.12);

      const sourceTerm = rho > 0 ? rho * 160 * dt : 0;
      simLocal.powerPct = clamp(simLocal.powerPct + (simLocal.powerPct * rho * 14.0) * dt + sourceTerm, 0.5, 130);

      const thermalMW = simLocal.powerPct * 32.0;
      const elecMW = simLocal.powerPct * 12.0;

      // Проверка миссий (только когда стенд не заблокирован)
      if (!isLocked) {
        if (mode === 'standalone') {
          const st = loadState();
          if (!st.chainMissions.m1) {
            const progM1 = container.querySelector('#lpProg-m1');
            if (simLocal.powerPct >= 90 && simLocal.powerPct <= 108 && kEff >= 0.995 && kEff <= 1.005) {
              simLocal.m1HoldTime += dt;
              if (progM1) progM1.textContent = `Удержание равновесия: ${fmtNum(Math.min(2.0, simLocal.m1HoldTime), 1)} / 2,0 с`;
              if (simLocal.m1HoldTime >= 2.0 && typeof opts.onMissionComplete === 'function') {
                opts.onMissionComplete('m1');
              }
            } else {
              simLocal.m1HoldTime = Math.max(0, simLocal.m1HoldTime - dt * 1.5);
              if (progM1) {
                progM1.textContent = simLocal.powerPct < 90
                  ? `Текущая мощность ${fmtNum(simLocal.powerPct, 0)} % (нужно 90–108 %).`
                  : simLocal.powerPct > 108
                    ? `Мощность ${fmtNum(simLocal.powerPct, 0)} % — выше диапазона 90–108 %.`
                    : `Мощность в норме, выровняйте kэфф до 0,995–1,005 (сейчас ${fmtNum(kEff, 3)}).`;
              }
            }
          }
          if (!st.chainMissions.m2 && simLocal.pressureMPa <= 11.0 && simLocal.powerPct >= 55 && voidPct >= 5 && kEff < 0.992) {
            if (typeof opts.onMissionComplete === 'function') opts.onMissionComplete('m2');
          }
          if (!st.chainMissions.m3 && simLocal.powerPct < 5.0) {
            if (typeof opts.onMissionComplete === 'function') opts.onMissionComplete('m3');
          }
        } else if (mode === 'quest' && opts.missionKey && !opts.isQuestDone?.()) {
          const mKey = opts.missionKey;
          if (mKey === 'm1') {
            if (simLocal.powerPct >= 90 && simLocal.powerPct <= 108 && kEff >= 0.995 && kEff <= 1.005) {
              simLocal.m1HoldTime += dt;
              opts.onProgress?.({
                text: `Удержание равновесия: ${fmtNum(Math.min(2.0, simLocal.m1HoldTime), 1)} / 2,0 с`,
                pct: clamp((simLocal.m1HoldTime / 2.0) * 100, 0, 100)
              });
              if (simLocal.m1HoldTime >= 2.0) opts.onMissionComplete?.('m1');
            } else {
              simLocal.m1HoldTime = Math.max(0, simLocal.m1HoldTime - dt * 1.5);
              const msg = simLocal.powerPct < 90
                ? `Мощность ${fmtNum(simLocal.powerPct, 0)} % — поднимите до 90–108 % стержнями СУЗ.`
                : simLocal.powerPct > 108
                  ? `Мощность ${fmtNum(simLocal.powerPct, 0)} % — опустите стержни, чтобы войти в 90–108 %.`
                  : `Мощность в норме (${fmtNum(simLocal.powerPct, 0)} %), выровняйте kэфф до 0,995–1,005 (сейчас ${fmtNum(kEff, 3)}).`;
              opts.onProgress?.({
                text: msg,
                pct: clamp((simLocal.m1HoldTime / 2.0) * 100, 0, 100)
              });
            }
          } else if (mKey === 'm2') {
            if (simLocal.pressureMPa <= 11.0 && simLocal.powerPct >= 55 && voidPct >= 5 && kEff < 0.992) {
              opts.onMissionComplete?.('m2');
            } else {
              const msg = simLocal.powerPct < 55
                ? `Мощность ${fmtNum(simLocal.powerPct, 0)} % — приподнимите стержни выше 55 %, затем снизьте P₁.`
                : simLocal.pressureMPa > 11.0
                  ? `Сейчас P₁ = ${fmtNum(simLocal.pressureMPa, 1)} МПа (Tнас = ${fmtNum(tSat, 1)} °C) — снизьте P₁ до 11,0 МПа или ниже.`
                  : `Вода закипает (пар ${fmtNum(voidPct, 0)} %), наблюдайте падение kэфф = ${fmtNum(kEff, 3)}.`;
              opts.onProgress?.({ text: msg, pct: simLocal.pressureMPa <= 11.0 ? 60 : clamp(((16.2 - simLocal.pressureMPa) / 5.2) * 55, 0, 55) });
            }
          } else if (mKey === 'm3') {
            if (simLocal.powerPct < 5.0) {
              opts.onMissionComplete?.('m3');
            } else {
              const msg = `Текущая мощность ${fmtNum(simLocal.powerPct, 1)} % — снизьте ниже 5 % (АЗ-1 или бор H₃BO₃).`;
              opts.onProgress?.({ text: msg, pct: clamp(((80 - simLocal.powerPct) / 75) * 90, 0, 90) });
            }
          }
        }
      }

      // Обновление индикаторов и выводов
      if (els.outRods) els.outRods.textContent = `${fmtNum(simLocal.rodsActual, 1)} %`;
      if (els.outBoron) els.outBoron.textContent = `${fmtNum(simLocal.boronTarget, 1)} г/кг (в воде: ${fmtNum(simLocal.boronActual, 1)})`;
      if (els.outPressure) els.outPressure.textContent = `${fmtNum(simLocal.pressureMPa, 1)} МПа`;

      if (els.valKeff) els.valKeff.textContent = fmtNum(kEff, 3);
      if (els.valKeffSub) {
        els.valKeffSub.textContent = kEff > 1.003 ? 'Надкритический (разгон)' : kEff < 0.997 ? 'Подкритический (спад)' : 'Критический (равновесие)';
      }

      if (els.valPower) els.valPower.textContent = `${Math.round(thermalMW)} МВт т.`;
      if (els.valPowerSub) els.valPowerSub.textContent = `${fmtNum(simLocal.powerPct, 1)} % Nном · ${Math.round(elecMW)} МВт э.`;

      if (els.valTemp) els.valTemp.textContent = `${fmtNum(tOutDisplay, 1)} / ${fmtNum(tSat, 1)} °C`;
      if (els.valTempSub) {
        els.valTempSub.textContent = voidPct > 0.5 ? `Кипение в зоне · пар ${fmtNum(voidPct, 0)} %` : 'Однофазная вода 1К';
      }

      if (els.valMargin) {
        els.valMargin.textContent = voidPct > 0.5 ? `0,0 °C (пар ${fmtNum(voidPct, 0)} %)` : `+${fmtNum(marginC, 1)} °C`;
      }
      if (els.valMarginSub) {
        els.valMarginSub.textContent = voidPct > 0.5 ? 'Запас потерян — падает плотность' : (marginC < 10 ? 'Близко к кипению!' : 'Вода не кипит');
      }
      if (els.cardMargin) {
        els.cardMargin.classList.toggle('is-warn', marginC < 10 && voidPct <= 0.5);
        els.cardMargin.classList.toggle('is-alarm', voidPct > 0.5);
      }

      if (els.regime) {
        let label = 'Критический · стабильно';
        let tone = 'ok';
        if (simLocal.scramActive || simLocal.powerPct < 5) {
          label = 'Реактор заглушен';
          tone = 'muted';
        } else if (voidPct > 0.5) {
          label = 'Кипение в зоне · самогашение';
          tone = 'alarm';
        } else if (kEff > 1.004) {
          label = 'Надкритический · рост мощности';
          tone = 'warn';
        } else if (kEff < 0.996) {
          label = 'Подкритический · снижение';
          tone = 'muted';
        }
        els.regime.textContent = label;
        els.regime.dataset.tone = tone;
      }

      // Обновление SVG
      const rodsOffsetY = -(simLocal.rodsActual / 100) * 60;
      els.svgRods.setAttribute('transform', `translate(0, ${rodsOffsetY.toFixed(1)})`);

      if (els.svgCoreGlow) {
        const glowOp = clamp(0.12 + (simLocal.powerPct / 100) * 0.72, 0.08, 0.92);
        els.svgCoreGlow.setAttribute('opacity', glowOp.toFixed(2));
      }
      if (els.svgP1) els.svgP1.textContent = fmtNum(simLocal.pressureMPa, 1);
      if (els.svgThot) els.svgThot.textContent = `${fmtNum(tOutDisplay, 1)}°C`;
      if (els.svgTcold) els.svgTcold.textContent = `${fmtNum(tIn, 1)}°C`;
      if (els.svgElec) els.svgElec.textContent = `${Math.round(elecMW)} МВт`;

      if (els.svgTurbineRotor && !reducedMotion) {
        const rpmFactor = clamp(simLocal.powerPct / 100, 0.05, 1.3);
        simLocal.rotorAngle = (simLocal.rotorAngle + rpmFactor * 260 * dt) % 360;
        els.svgTurbineRotor.setAttribute('transform', `translate(480, 118) rotate(${simLocal.rotorAngle.toFixed(1)})`);
      }

      if (els.svgNeutrons) {
        const activeCount = Math.max(2, Math.round(clamp((simLocal.powerPct / 100) * neutrons.length, 2, neutrons.length)));
        const speedMul = voidPct > 5 ? 1.35 : 0.95;
        const nodes = els.svgNeutrons.children;
        for (let i = 0; i < nodes.length; i += 1) {
          const n = neutrons[i];
          const el = nodes[i];
          const visible = i < activeCount;
          el.setAttribute('visibility', visible ? 'visible' : 'hidden');
          if (!visible) continue;
          if (!reducedMotion) {
            n.x += n.vx * speedMul * dt;
            n.y += n.vy * speedMul * dt;
            if (n.x < 64 || n.x > 130) { n.vx = -n.vx; n.x = clamp(n.x, 64, 130); }
            if (n.y < 142 || n.y > 220) { n.vy = -n.vy; n.y = clamp(n.y, 142, 220); }
            el.setAttribute('cx', n.x.toFixed(1));
            el.setAttribute('cy', n.y.toFixed(1));
          }
        }
      }

      if (els.svgBubbles) {
        const bubbleCount = voidPct > 0.5 ? Math.max(2, Math.round((voidPct / 45) * bubbles.length)) : 0;
        const bNodes = els.svgBubbles.children;
        for (let i = 0; i < bNodes.length; i += 1) {
          const b = bubbles[i];
          const el = bNodes[i];
          const visible = i < bubbleCount;
          el.setAttribute('visibility', visible ? 'visible' : 'hidden');
          if (!visible) continue;
          if (!reducedMotion) {
            b.y -= b.speed * dt;
            if (b.y < 140) b.y = 220;
            el.setAttribute('cx', b.x.toFixed(1));
            el.setAttribute('cy', b.y.toFixed(1));
          }
        }
      }

      rafId = window.requestAnimationFrame(stepAndDraw);
    };

    rafId = window.requestAnimationFrame(stepAndDraw);

    return {
      destroy: () => {
        if (rafId) window.cancelAnimationFrame(rafId);
        els.rangeRods.removeEventListener('input', onRodsInput);
        els.rangeBoron.removeEventListener('input', onBoronInput);
        els.rangePressure.removeEventListener('input', onPressureInput);
        if (els.btnAz1) els.btnAz1.removeEventListener('click', onAz1);
        if (els.btnReset) els.btnReset.removeEventListener('click', onReset);
      },
      setLocked: nextLocked => {
        const wasLocked = isLocked;
        isLocked = Boolean(nextLocked);
        applyControlsDisabledState();
        if (wasLocked && !isLocked) {
          resetSimToPreset();
        }
      },
      reset: () => {
        resetSimToPreset();
      }
    };
  }

  // ===========================================================================
  // 3. СТРАНИЦА ОБУЧЕНИЯ #hub/learn (ВАРИАНТ А + ЦИКЛ PhET)
  // ===========================================================================

  function buildStarterTakeawayMarkup(quest, st) {
    const picked = st.predictions[quest.id];
    const hasPicked = typeof picked === 'number';
    const isMatch = hasPicked && picked === quest.correct;
    const nextIdx = STARTER_QUESTS.findIndex(q => q.id === quest.id) + 1;
    const nextQuest = STARTER_QUESTS[nextIdx] || null;
    const allStarterDone = getStarterDoneCount(st) === STARTER_QUESTS.length;

    const verdictText = isMatch
      ? '✓ Ваш прогноз на шаге 1 подтвердился на опыте!'
      : 'На опыте вышло иначе — физика объясняет это так:';

    const nextBtnHtml = nextQuest
      ? `<button type="button" class="hub-btn hub-btn-primary" data-lp-select-quest="${esc(nextQuest.id)}">Следующий квест: ${esc(nextQuest.num)} →</button>`
      : `<button type="button" class="hub-btn hub-btn-primary" data-lp-learn-track="student">Перейти к треку «Студент: ВВЭР-1200» →</button>`;

    const completeBanner = allStarterDone
      ? `
        <div class="lp-module-finish">
          <strong>Пилотный модуль пройден (4 из 4)!</strong> Вы освоили равновесие k<sub>эфф</sub> = 1, роль давления 16,2 МПа, скорость АЗ-1 и устройство корпуса ВВЭР-1200.
          <div class="lp-complete-actions">
            <button type="button" class="hub-btn hub-btn-secondary" data-hub-subpage="trainer-chain">Открытый стенд k<sub>эфф</sub></button>
            <button type="button" class="hub-btn hub-btn-secondary" data-hub-launch="controls">Открыть пульт БЩУ В-491 →</button>
          </div>
        </div>`
      : '';

    return `
      <div class="lp-takeaway-head">
        <span class="lp-takeaway-verdict ${isMatch ? 'is-match' : 'is-discovery'}">${esc(verdictText)}</span>
        <span class="lp-takeaway-done-pill">Квест ${esc(quest.num)} зачтён ✓</span>
      </div>
      <h3 class="lp-takeaway-title">${esc(quest.takeawayTitle)}</h3>
      <p class="lp-takeaway-text">${esc(quest.takeawayText)}</p>
      <div class="lp-takeaway-actions">
        ${nextBtnHtml}
        <button type="button" class="hub-btn hub-btn-ghost" data-hub-theory="${esc(quest.theoryTab)}">${esc(quest.theoryLabel)}</button>
      </div>
      ${completeBanner}`;
  }

  function buildStarterStageHtml(quest, st) {
    const picked = st.predictions[quest.id];
    const hasPrediction = typeof picked === 'number';
    const isDone = Boolean(st.questDone[quest.id]);
    const missionAlreadyDone = quest.missionKey ? Boolean(st.chainMissions[quest.missionKey]) : false;

    const optionsHtml = quest.options.map((opt, idx) => {
      const isSelected = hasPrediction && picked === idx;
      return `
        <button
          type="button"
          class="lp-predict-opt${isSelected ? ' is-picked' : ''}"
          data-lp-predict="${esc(quest.id)}:${idx}"
          aria-pressed="${isSelected ? 'true' : 'false'}"
        >
          <span class="lp-case-letter">${['А', 'Б', 'В'][idx]}</span>
          <span>${esc(opt)}</span>
        </button>`;
    }).join('');

    let labInnerHtml = '';
    if (quest.labKind === 'chain') {
      const preset = CHAIN_PRESETS[quest.presetKey] || CHAIN_PRESETS.default;
      const claimBtnHtml = missionAlreadyDone && !isDone
        ? `<button type="button" class="hub-btn hub-btn-secondary lp-claim-btn" data-lp-claim-mission="${esc(quest.id)}">Миссия уже выполнена на стенде — открыть вывод →</button>`
        : '';

      labInnerHtml = `
        <div class="lp-goal-banner${isDone ? ' is-done' : ''}" id="lpQuestGoalBanner">
          <div class="lp-goal-copy">
            <strong>Задача эксперимента:</strong>
            <span>${esc(quest.goalText)}</span>
            <span class="lp-goal-live" id="lpQuestGoalLive">${isDone ? 'Практика выполнена ✓ — вывод открыт ниже.' : (hasPrediction ? 'Крутите регуляторы на стенде справа.' : 'Выберите вариант прогноза на шаге 1, чтобы разблокировать стенд.')}</span>
          </div>
          <div class="lp-goal-meter">
            ${claimBtnHtml}
            <div class="lp-goal-progress-track" aria-hidden="true">
              <span class="lp-goal-progress-fill" id="lpQuestGoalFill" style="width: ${isDone ? 100 : 0}%;"></span>
            </div>
          </div>
        </div>
        <div class="lp-lab-grid">
          <div class="lp-panel lp-lab-scheme">
            ${renderChainSchemeMarkup('lpQuest', preset)}
          </div>
          <div class="lp-panel lp-controls-panel lp-lab-controls">
            ${renderChainControlsMarkup('lpQuest', preset, !hasPrediction)}
          </div>
        </div>`;
    } else {
      const disAttr = !hasPrediction ? ' disabled tabindex="-1"' : '';
      const q4BtnsHtml = Q4_CHECK_OPTIONS.map((label, idx) => {
        const solved = Boolean(st.q4CheckSolved);
        const cls = solved && idx === 0 ? 'lp-q4-opt is-correct' : 'lp-q4-opt';
        return `
          <button type="button" class="${cls}" data-lp-q4-check="${idx}"${disAttr}>
            <span class="lp-case-letter">${idx + 1}</span>
            <span>${esc(label)}</span>
          </button>`;
      }).join('');

      labInnerHtml = `
        <div class="lp-q4-card">
          <div class="lp-q4-launch-row">
            <div class="lp-q4-thumb">
              <img src="img/v491.jpg" alt="Энергоблок ВВЭР-1200" decoding="async">
            </div>
            <div class="lp-q4-steps">
              <h3 class="lp-q4-heading">Практика в 3D-сборке ВВЭР-1200</h3>
              <ol class="lp-q4-instructions">
                <li>Нажмите <strong>«Открыть 3D-модель корпуса»</strong> — камера сразу откроет вид реактора.</li>
                <li>На панели 3D включите <strong>«Рентген»</strong>, чтобы увидеть активную зону сквозь сталь.</li>
                <li>Нажмите <strong>«Разобрать»</strong> — слои конструкции разъедутся слева направо.</li>
              </ol>
              <div class="lp-q4-launch-actions">
                <button type="button" class="hub-btn hub-btn-primary" id="lpBtnOpen3dQuest" data-hub-launch="3d"${disAttr}>Открыть 3D-модель корпуса →</button>
                ${st.visited3d ? '<span class="lp-q4-visited">3D-модель открывалась ✓</span>' : ''}
              </div>
            </div>
          </div>

          <div class="lp-q4-check">
            <div class="lp-q4-check-title">Проверка после осмотра: в каком порядке располагаются слои при разборке слева направо?</div>
            <div class="lp-q4-opts" role="group" aria-label="Проверка порядка слоёв 3D-реактора">
              ${q4BtnsHtml}
            </div>
            <div class="lp-q4-feedback" id="lpQ4Feedback" hidden></div>
          </div>
        </div>`;
    }

    const phase1Done = hasPrediction;
    const phase2Active = hasPrediction && !isDone;
    const phase3Done = isDone;

    return `
      <article class="lp-quest-card">
        <header class="lp-quest-head">
          <div class="lp-quest-meta">
            <span class="lp-panel-kicker">Модуль 1 · Урок ${esc(quest.num)}</span>
            <div class="lp-stepper" aria-label="Этапы урока по циклу PhET">
              <span class="lp-step-pill ${phase1Done ? 'is-done' : 'is-active'}">1. Предскажи</span>
              <span class="lp-step-arrow" aria-hidden="true">→</span>
              <span class="lp-step-pill ${phase3Done ? 'is-done' : phase2Active ? 'is-active' : ''}">2. Проверь руками</span>
              <span class="lp-step-arrow" aria-hidden="true">→</span>
              <span class="lp-step-pill ${phase3Done ? 'is-done' : ''}">3. Вывод</span>
            </div>
          </div>
          <h2 class="lp-quest-title">${esc(quest.title)}</h2>
          <p class="lp-quest-summary">${esc(quest.summary)}</p>
        </header>

        <!-- ШАГ 1 · ПРЕДСКАЖИ -->
        <section class="lp-phase lp-phase-predict${hasPrediction ? ' is-answered' : ' is-current'}" aria-labelledby="lpPhasePredictTitle">
          <div class="lp-phase-head">
            <span class="lp-phase-num">1</span>
            <div>
              <h3 class="lp-phase-title" id="lpPhasePredictTitle">Предскажи результат до опыта</h3>
              <p class="lp-phase-hint">${hasPrediction ? 'Гипотеза зафиксирована (можно поменять до выполнения, но верный ответ покажет эксперимент).' : 'Выберите один вариант — это разблокирует практический стенд ниже.'}</p>
            </div>
          </div>
          <p class="lp-predict-q">${esc(quest.predictPrompt)}</p>
          <div class="lp-predict-opts" role="group" aria-label="Выбор гипотезы">
            ${optionsHtml}
          </div>
        </section>

        <!-- ШАГ 2 · ПРОВЕРЬ РУКАМИ -->
        <section class="lp-phase lp-phase-lab${!hasPrediction ? ' is-locked' : isDone ? ' is-completed' : ' is-current'}" id="lpPhaseLab" aria-labelledby="lpPhaseLabTitle">
          <div class="lp-phase-head">
            <span class="lp-phase-num">2</span>
            <div>
              <h3 class="lp-phase-title" id="lpPhaseLabTitle">Проверь руками на живой модели</h3>
              <p class="lp-phase-hint">${!hasPrediction ? 'Стенд откроется сразу после выбора прогноза на шаге 1.' : isDone ? 'Задание выполнено — стенд остаётся открытым для свободных опытов.' : 'Выполните целевое условие ниже, чтобы открыть научный вывод.'}</p>
            </div>
          </div>

          <div class="lp-lab-stage">
            <div class="lp-lab-body" id="lpLabBody">
              ${labInnerHtml}
            </div>
            <div class="lp-lock-overlay" id="lpLockOverlay"${hasPrediction ? ' hidden' : ''}>
              <div class="lp-lock-card">
                <svg class="lp-lock-icon" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <rect x="4" y="11" width="16" height="10" rx="2"/>
                  <path d="M8 11V7a4 4 0 0 1 8 0v4"/>
                </svg>
                <strong>Сначала выберите прогноз на шаге 1</strong>
                <span>Сначала сформулируйте предположение — затем проверьте его руками и сравните с физикой.</span>
              </div>
            </div>
          </div>
        </section>

        <!-- ШАГ 3 · ВЫВОД -->
        <section class="lp-phase lp-phase-takeaway${isDone ? ' is-revealed' : ' is-pending'}" id="lpPhaseTakeaway" aria-labelledby="lpPhaseTakeawayTitle">
          <div class="lp-phase-head">
            <span class="lp-phase-num">3</span>
            <div>
              <h3 class="lp-phase-title" id="lpPhaseTakeawayTitle">Вывод и физика процесса</h3>
            </div>
          </div>
          <div class="lp-takeaway-body" id="lpTakeawayBody">
            ${isDone
              ? buildStarterTakeawayMarkup(quest, st)
              : '<p class="lp-takeaway-locked-msg">Вывод откроется автоматически после того, как вы проверите свою гипотезу на стенде шага 2.</p>'}
          </div>
        </section>
      </article>`;
  }

  function buildStudentStageHtml(stage, st) {
    const kksCasesDone = CASES_V491.filter(c => Boolean(st.kksSolved[c.id])).length;
    const kksCodesDone = KKS_ITEMS.filter(k => Boolean(st.kksSolved[`kks-${k.code}`])).length;

    const factsHtml = stage.facts.map(([k, v]) => `
      <div class="lp-student-fact">
        <dt>${esc(k)}</dt>
        <dd>${esc(v)}</dd>
      </div>`).join('');

    const actionsHtml = stage.actions.map(act => {
      const cls = act.primary ? 'hub-btn hub-btn-primary' : 'hub-btn hub-btn-secondary';
      if (act.subpage) {
        return `<button type="button" class="${cls}" data-hub-subpage="${esc(act.subpage)}">${esc(act.label)}</button>`;
      }
      if (act.theory) {
        return `<button type="button" class="hub-btn hub-btn-ghost" data-hub-theory="${esc(act.theory)}">${esc(act.label)}</button>`;
      }
      const scAttr = act.scenario ? ` data-hub-scenario="${esc(act.scenario)}"` : '';
      return `<button type="button" class="${cls}" data-hub-launch="${esc(act.launch)}"${scAttr}>${esc(act.label)}</button>`;
    }).join('');

    const kksProgressBox = stage.id === 's6'
      ? `
        <div class="lp-student-kks-stat">
          <span>Ваш текущий прогресс в практикуме:</span>
          <strong>Кейсы: ${kksCasesDone} / ${CASES_V491.length}</strong>
          <span>·</span>
          <strong>Коды KKS: ${kksCodesDone} / ${KKS_ITEMS.length}</strong>
        </div>`
      : '';

    return `
      <article class="lp-quest-card lp-student-card">
        <header class="lp-quest-head">
          <div class="lp-quest-meta">
            <span class="lp-panel-kicker">${esc(stage.kicker)}</span>
            <span class="lp-stage-status${stage.ready ? ' is-ready' : ''}">${esc(stage.badge)}</span>
          </div>
          <h2 class="lp-quest-title">${esc(stage.num)} · ${esc(stage.title)}</h2>
          <p class="lp-quest-summary">${esc(stage.lead)}</p>
        </header>

        <section class="lp-student-section">
          <h3 class="lp-student-subhead">Опорные данные проекта В-491</h3>
          <dl class="lp-student-facts">${factsHtml}</dl>
        </section>

        ${kksProgressBox}

        <section class="lp-student-task-box">
          <div class="lp-student-subhead">Практическое задание</div>
          <p>${esc(stage.task)}</p>
          <div class="lp-takeaway-actions">${actionsHtml}</div>
        </section>
      </article>`;
  }

  function renderLearnShellHtml(st) {
    const isStarter = st.track !== 'student';

    if (isStarter) {
      const activeQ = STARTER_QUESTS.find(q => q.id === st.activeStarterQuest) || STARTER_QUESTS[0];
      const doneCount = getStarterDoneCount(st);

      const questNavHtml = STARTER_QUESTS.map(q => {
        const done = Boolean(st.questDone[q.id]);
        const active = q.id === activeQ.id;
        return `
          <button
            type="button"
            class="lp-syllabus-item${active ? ' is-active' : ''}${done ? ' is-done' : ''}"
            data-lp-select-quest="${esc(q.id)}"
            aria-current="${active ? 'step' : 'false'}"
          >
            <span class="lp-syllabus-status" aria-hidden="true">${done ? '✓' : q.num}</span>
            <span class="lp-syllabus-copy">
              <span class="lp-syllabus-name">${esc(q.shortTitle)}</span>
              <span class="lp-syllabus-meta">${done ? 'Пройдено' : q.labKind === '3d' ? '3D-осмотр' : 'Стенд PhET'}</span>
            </span>
          </button>`;
      }).join('');

      const futureHtml = STARTER_FUTURE_MODULES.map(m => `
        <div class="lp-syllabus-future">
          <div class="lp-syllabus-future-head">
            <strong>${esc(m.num)}</strong>
            <span>В планах</span>
          </div>
          <div class="lp-syllabus-future-title">${esc(m.title)}</div>
          <p class="lp-syllabus-future-note">${esc(m.note)}</p>
        </div>`).join('');

      return `
        <aside class="lp-panel lp-syllabus" aria-label="Программа трека «С нуля»">
          <div class="lp-syllabus-module-head">
            <span class="lp-panel-kicker">Пилотный модуль 1 · ${doneCount}/${STARTER_QUESTS.length}</span>
            <h2 class="lp-syllabus-module-title">Как рождается тепло и зачем два контура</h2>
          </div>
          <nav class="lp-syllabus-list" aria-label="Уроки Модуля 1">
            ${questNavHtml}
          </nav>
          <div class="lp-syllabus-divider">Дальнейшие модули</div>
          <div class="lp-syllabus-future-list">
            ${futureHtml}
          </div>
        </aside>
        <section class="lp-quest-stage" aria-live="polite">
          ${buildStarterStageHtml(activeQ, st)}
        </section>`;
    }

    const activeStage = STUDENT_STAGES.find(s => s.id === st.activeStudentStage) || STUDENT_STAGES[0];
    const stageNavHtml = STUDENT_STAGES.map(s => {
      const active = s.id === activeStage.id;
      return `
        <button
          type="button"
          class="lp-syllabus-item${active ? ' is-active' : ''}${s.ready ? ' is-ready-dot' : ''}"
          data-lp-select-stage="${esc(s.id)}"
          aria-current="${active ? 'step' : 'false'}"
        >
          <span class="lp-syllabus-status" aria-hidden="true">${esc(s.num)}</span>
          <span class="lp-syllabus-copy">
            <span class="lp-syllabus-name">${esc(s.title)}</span>
            <span class="lp-syllabus-meta">${esc(s.badge)}</span>
          </span>
        </button>`;
    }).join('');

    return `
      <aside class="lp-panel lp-syllabus" aria-label="Программа трека «Студент: ВВЭР-1200»">
        <div class="lp-syllabus-module-head">
          <span class="lp-panel-kicker">Программа IAEA CLP4NET · 6 ступеней</span>
          <h2 class="lp-syllabus-module-title">Подготовка на двойнике В-491</h2>
        </div>
        <nav class="lp-syllabus-list" aria-label="Ступени инженерного трека">
          ${stageNavHtml}
        </nav>
        <div class="lp-syllabus-student-note">
          Подробные пошаговые квесты для всех 6 ступеней выйдут на 2-м этапе; сейчас работают сценарии БЩУ, паспорт В-491 и Практикум KKS.
        </div>
      </aside>
      <section class="lp-quest-stage" aria-live="polite">
        ${buildStudentStageHtml(activeStage, st)}
      </section>`;
  }

  function renderLearnPageHtml(preferredTrack) {
    const st = loadState();
    if (preferredTrack === 'starter' || preferredTrack === 'student') {
      st.track = preferredTrack;
      saveState(st);
    }

    const isStarter = st.track !== 'student';
    const starterDone = getStarterDoneCount(st);
    const starterTotal = STARTER_QUESTS.length;
    const kksCasesDone = CASES_V491.filter(c => Boolean(st.kksSolved[c.id])).length;
    const kksCodesDone = KKS_ITEMS.filter(k => Boolean(st.kksSolved[`kks-${k.code}`])).length;
    const pct = isStarter
      ? Math.round((starterDone / starterTotal) * 100)
      : Math.round(((kksCasesDone + kksCodesDone) / (CASES_V491.length + KKS_ITEMS.length)) * 100);

    const progLabel = isStarter
      ? `${starterDone} из ${starterTotal} квестов`
      : `Практикум В-491: ${kksCasesDone + kksCodesDone} из ${CASES_V491.length + KKS_ITEMS.length}`;

    return `
      <div class="hub-inner lp-sub-inner">
        <div class="hub-subpage-bar">
          <button type="button" class="hub-btn hub-btn-ghost" data-hub-back>← На главную</button>
          <div class="hub-subpage-actions">
            <button type="button" class="hub-btn hub-btn-secondary" data-hub-subpage="trainer-chain">Свободный стенд k<sub>эфф</sub></button>
            <button type="button" class="hub-btn hub-btn-secondary" data-hub-subpage="trainer-kks">Практикум KKS</button>
            <button type="button" class="hub-btn hub-btn-ghost" data-hub-theory="sources">Теория и источники</button>
          </div>
        </div>

        <header class="hub-sub-hero lp-learn-hero">
          <div class="lp-learn-hero-copy">
            <div class="hub-tag">Учебные программы ReactorLab · Цикл «Предскажи → Проверь руками → Вывод»</div>
            <h1 class="hub-title" tabindex="-1">Обучение на моделях и симуляторе</h1>
            <p class="hub-subtitle">Короткие интерактивные квесты и инженерные маршруты вместо скучных пересказов: выдвигай гипотезу, крути регуляторы и получай физический вывод.</p>
          </div>

          <div class="lp-learn-hero-controls">
            <div class="lp-hero-tabs" role="tablist" aria-label="Выбор трека обучения">
              <button
                type="button"
                class="lp-hero-tab${isStarter ? ' is-active' : ''}"
                role="tab"
                aria-selected="${isStarter ? 'true' : 'false'}"
                data-lp-learn-track="starter"
              >
                <span>С нуля и для школьников</span>
                <span class="lp-hero-tab-badge" id="lpHeroStarterCount">${starterDone}/${starterTotal}</span>
              </button>
              <button
                type="button"
                class="lp-hero-tab${!isStarter ? ' is-active' : ''}"
                role="tab"
                aria-selected="${!isStarter ? 'true' : 'false'}"
                data-lp-learn-track="student"
              >
                <span>Студент: ВВЭР-1200</span>
                <span class="lp-hero-tab-badge">6 ступ.</span>
              </button>
            </div>

            <div class="lp-hero-progress">
              <div class="lp-hero-progress-row">
                <span id="lpLearnProgText">Прогресс: <strong>${esc(progLabel)}</strong></span>
                <button type="button" class="lp-hero-reset" id="lpLearnReset"${(isStarter && starterDone > 0) ? '' : ' hidden'}>Сбросить</button>
              </div>
              <div class="lp-hero-progress-track" aria-hidden="true">
                <span class="lp-hero-progress-fill" id="lpLearnProgFill" style="width: ${pct}%;"></span>
              </div>
            </div>
          </div>
        </header>

        <div class="lp-learn-shell" id="lpLearnShell">
          ${renderLearnShellHtml(st)}
        </div>

        <footer class="lp-roadmap-note">
          <strong>Поэтапное развитие:</strong> программа пополняется шаг за шагом — новые модули для начинающих и подробные квесты трека «Студент: ВВЭР-1200» добавляются в следующих обновлениях.
        </footer>
      </div>`;
  }

  function mountLearnPage(container) {
    const shellEl = container.querySelector('#lpLearnShell');
    if (!shellEl) return () => {};

    let activeLab = null;

    const destroyLab = () => {
      if (activeLab && typeof activeLab.destroy === 'function') {
        activeLab.destroy();
        activeLab = null;
      }
    };

    const syncHeaderMeta = () => {
      const st = loadState();
      const isStarter = st.track !== 'student';
      const starterDone = getStarterDoneCount(st);
      const starterTotal = STARTER_QUESTS.length;
      const kksCasesDone = CASES_V491.filter(c => Boolean(st.kksSolved[c.id])).length;
      const kksCodesDone = KKS_ITEMS.filter(k => Boolean(st.kksSolved[`kks-${k.code}`])).length;
      const pct = isStarter
        ? Math.round((starterDone / starterTotal) * 100)
        : Math.round(((kksCasesDone + kksCodesDone) / (CASES_V491.length + KKS_ITEMS.length)) * 100);

      const starterBadge = container.querySelector('#lpHeroStarterCount');
      if (starterBadge) starterBadge.textContent = `${starterDone}/${starterTotal}`;

      container.querySelectorAll('.lp-hero-tab[data-lp-learn-track]').forEach(btn => {
        const active = btn.dataset.lpLearnTrack === st.track;
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-selected', active ? 'true' : 'false');
      });

      const progText = container.querySelector('#lpLearnProgText');
      if (progText) {
        const label = isStarter
          ? `${starterDone} из ${starterTotal} квестов`
          : `Практикум В-491: ${kksCasesDone + kksCodesDone} из ${CASES_V491.length + KKS_ITEMS.length}`;
        progText.innerHTML = `Прогресс: <strong>${esc(label)}</strong>`;
      }

      const progFill = container.querySelector('#lpLearnProgFill');
      if (progFill) progFill.style.width = `${pct}%`;

      const resetBtn = container.querySelector('#lpLearnReset');
      if (resetBtn) resetBtn.hidden = !(isStarter && starterDone > 0);
    };

    const syncSyllabusItemDom = questId => {
      const st = loadState();
      const done = Boolean(st.questDone[questId]);
      const item = shellEl.querySelector(`[data-lp-select-quest="${questId}"]`);
      if (!item) return;
      item.classList.toggle('is-done', done);
      const stBadge = item.querySelector('.lp-syllabus-status');
      const q = STARTER_QUESTS.find(x => x.id === questId);
      if (stBadge && q) stBadge.textContent = done ? '✓' : q.num;
      const meta = item.querySelector('.lp-syllabus-meta');
      if (meta && q) meta.textContent = done ? 'Пройдено' : q.labKind === '3d' ? '3D-осмотр' : 'Стенд PhET';
      const modHead = shellEl.querySelector('.lp-syllabus-module-head .lp-panel-kicker');
      if (modHead) modHead.textContent = `Пилотный модуль 1 · ${getStarterDoneCount(st)}/${STARTER_QUESTS.length}`;
    };

    const revealQuestTakeawayDom = quest => {
      const st = loadState();
      const phaseLab = shellEl.querySelector('#lpPhaseLab');
      const goalBanner = shellEl.querySelector('#lpQuestGoalBanner');
      const goalLive = shellEl.querySelector('#lpQuestGoalLive');
      const goalFill = shellEl.querySelector('#lpQuestGoalFill');
      const claimBtn = shellEl.querySelector('[data-lp-claim-mission]');
      const takeawaySec = shellEl.querySelector('#lpPhaseTakeaway');
      const takeawayBody = shellEl.querySelector('#lpTakeawayBody');
      const stepPills = shellEl.querySelectorAll('.lp-step-pill');

      if (phaseLab) {
        phaseLab.classList.remove('is-current');
        phaseLab.classList.add('is-completed');
        const hint = phaseLab.querySelector('.lp-phase-hint');
        if (hint) hint.textContent = 'Задание выполнено — стенд остаётся открытым для свободных опытов.';
      }
      if (goalBanner) goalBanner.classList.add('is-done');
      if (goalLive) goalLive.textContent = 'Практика выполнена ✓ — вывод открыт ниже.';
      if (goalFill) goalFill.style.width = '100%';
      if (claimBtn) claimBtn.remove();

      if (takeawaySec) {
        takeawaySec.classList.remove('is-pending');
        takeawaySec.classList.add('is-revealed');
      }
      if (takeawayBody) {
        takeawayBody.innerHTML = buildStarterTakeawayMarkup(quest, st);
      }
      if (stepPills.length >= 3) {
        stepPills[1].classList.remove('is-active');
        stepPills[1].classList.add('is-done');
        stepPills[2].classList.add('is-done');
      }
      syncSyllabusItemDom(quest.id);
      syncHeaderMeta();
    };

    const mountActiveLabIfNeeded = () => {
      destroyLab();
      const st = loadState();
      if (st.track !== 'starter') return;
      const quest = STARTER_QUESTS.find(q => q.id === st.activeStarterQuest) || STARTER_QUESTS[0];
      if (quest.labKind !== 'chain') return;

      const hasPrediction = typeof st.predictions[quest.id] === 'number';
      const goalLiveEl = shellEl.querySelector('#lpQuestGoalLive');
      const goalFillEl = shellEl.querySelector('#lpQuestGoalFill');

      activeLab = mountChainLab(shellEl, {
        idPrefix: 'lpQuest',
        mode: 'quest',
        presetKey: quest.presetKey,
        missionKey: quest.missionKey,
        locked: !hasPrediction,
        isQuestDone: () => Boolean(loadState().questDone[quest.id]),
        onProgress: ({ text, pct }) => {
          if (goalLiveEl) goalLiveEl.textContent = text;
          if (goalFillEl && typeof pct === 'number') goalFillEl.style.width = `${pct.toFixed(0)}%`;
        },
        onMissionComplete: mKey => {
          const nextSt = loadState();
          nextSt.chainMissions[mKey] = true;
          nextSt.questDone[quest.id] = true;
          if (['m1', 'm2', 'm3'].every(k => Boolean(nextSt.chainMissions[k]))) {
            nextSt.done['starter-3'] = true;
            nextSt.done['student-2'] = true;
          }
          saveState(nextSt);
          revealQuestTakeawayDom(quest);
          if (window.sound && typeof window.sound.click === 'function') window.sound.click(760);
        }
      });
    };

    const redrawShell = () => {
      destroyLab();
      const st = loadState();
      shellEl.innerHTML = renderLearnShellHtml(st);
      syncHeaderMeta();
      mountActiveLabIfNeeded();
    };

    const onContainerClick = e => {
      const trackBtn = e.target.closest('[data-lp-learn-track]');
      if (trackBtn && container.contains(trackBtn)) {
        const nextTrack = trackBtn.dataset.lpLearnTrack === 'student' ? 'student' : 'starter';
        const st = loadState();
        if (st.track !== nextTrack) {
          st.track = nextTrack;
          saveState(st);
          if (typeof window.updateUrlHash === 'function') {
            window.updateUrlHash(`#hub/learn/${nextTrack}`, { push: false });
          }
          redrawShell();
          if (window.sound && typeof window.sound.click === 'function') window.sound.click(640);
        }
        return;
      }

      const resetBtn = e.target.closest('#lpLearnReset');
      if (resetBtn && container.contains(resetBtn)) {
        const st = loadState();
        st.predictions = {};
        st.questDone = {};
        st.q4CheckSolved = false;
        st.visited3d = false;
        st.activeStarterQuest = 'q1';
        saveState(st);
        redrawShell();
        if (window.sound && typeof window.sound.click === 'function') window.sound.click(560);
        return;
      }

      const selectQuestBtn = e.target.closest('[data-lp-select-quest]');
      if (selectQuestBtn && container.contains(selectQuestBtn)) {
        const qId = selectQuestBtn.dataset.lpSelectQuest;
        if (STARTER_QUESTS.some(q => q.id === qId)) {
          const st = loadState();
          st.track = 'starter';
          st.activeStarterQuest = qId;
          saveState(st);
          redrawShell();
          if (window.sound && typeof window.sound.click === 'function') window.sound.click(620);
        }
        return;
      }

      const selectStageBtn = e.target.closest('[data-lp-select-stage]');
      if (selectStageBtn && container.contains(selectStageBtn)) {
        const sId = selectStageBtn.dataset.lpSelectStage;
        if (STUDENT_STAGES.some(s => s.id === sId)) {
          const st = loadState();
          st.track = 'student';
          st.activeStudentStage = sId;
          saveState(st);
          redrawShell();
          if (window.sound && typeof window.sound.click === 'function') window.sound.click(620);
        }
        return;
      }

      const predictBtn = e.target.closest('[data-lp-predict]');
      if (predictBtn && shellEl.contains(predictBtn)) {
        const [qId, idxStr] = (predictBtn.dataset.lpPredict || '').split(':');
        const idx = parseInt(idxStr, 10);
        const quest = STARTER_QUESTS.find(q => q.id === qId);
        if (!quest || Number.isNaN(idx)) return;

        const st = loadState();
        const wasLocked = typeof st.predictions[qId] !== 'number';
        st.predictions[qId] = idx;
        saveState(st);

        // Обновляем кнопки прогноза
        shellEl.querySelectorAll(`[data-lp-predict^="${qId}:"]`).forEach((btn, bi) => {
          const picked = bi === idx;
          btn.classList.toggle('is-picked', picked);
          btn.setAttribute('aria-pressed', picked ? 'true' : 'false');
        });

        const predSec = shellEl.querySelector('.lp-phase-predict');
        if (predSec) {
          predSec.classList.remove('is-current');
          predSec.classList.add('is-answered');
          const pHint = predSec.querySelector('.lp-phase-hint');
          if (pHint) pHint.textContent = 'Гипотеза зафиксирована — проверьте её на практике ниже.';
        }

        const labSec = shellEl.querySelector('#lpPhaseLab');
        if (labSec && wasLocked) {
          labSec.classList.remove('is-locked');
          if (!st.questDone[qId]) labSec.classList.add('is-current');
          const lHint = labSec.querySelector('.lp-phase-hint');
          if (lHint && !st.questDone[qId]) {
            lHint.textContent = 'Выполните целевое условие ниже, чтобы открыть научный вывод.';
          }
          const overlay = shellEl.querySelector('#lpLockOverlay');
          if (overlay) overlay.hidden = true;

          const stepPills = shellEl.querySelectorAll('.lp-step-pill');
          if (stepPills.length >= 2) {
            stepPills[0].classList.remove('is-active');
            stepPills[0].classList.add('is-done');
            if (!st.questDone[qId]) stepPills[1].classList.add('is-active');
          }

          if (quest.labKind === 'chain') {
            if (activeLab) activeLab.setLocked(false);
            const goalLive = shellEl.querySelector('#lpQuestGoalLive');
            if (goalLive && !st.questDone[qId]) {
              goalLive.textContent = 'Крутите регуляторы на стенде справа.';
            }
          } else {
            shellEl.querySelectorAll('#lpBtnOpen3dQuest, [data-lp-q4-check]').forEach(ctrl => {
              ctrl.disabled = false;
              ctrl.removeAttribute('tabindex');
            });
          }
        } else if (st.questDone[qId]) {
          // Если вывод уже был открыт, синхронизируем текст вердикта
          const takeawayBody = shellEl.querySelector('#lpTakeawayBody');
          if (takeawayBody) takeawayBody.innerHTML = buildStarterTakeawayMarkup(quest, st);
        }

        if (window.sound && typeof window.sound.click === 'function') window.sound.click(660);
        return;
      }

      const claimBtn = e.target.closest('[data-lp-claim-mission]');
      if (claimBtn && shellEl.contains(claimBtn)) {
        const qId = claimBtn.dataset.lpClaimMission;
        const quest = STARTER_QUESTS.find(q => q.id === qId);
        if (!quest) return;
        const st = loadState();
        st.questDone[qId] = true;
        saveState(st);
        revealQuestTakeawayDom(quest);
        if (window.sound && typeof window.sound.click === 'function') window.sound.click(740);
        return;
      }

      const open3dBtn = e.target.closest('#lpBtnOpen3dQuest');
      if (open3dBtn && shellEl.contains(open3dBtn)) {
        const st = loadState();
        st.visited3d = true;
        saveState(st);
        return;
      }

      const q4Btn = e.target.closest('[data-lp-q4-check]');
      if (q4Btn && shellEl.contains(q4Btn)) {
        const idx = parseInt(q4Btn.dataset.lpQ4Check, 10);
        const quest = STARTER_QUESTS.find(q => q.id === 'q4');
        const fbEl = shellEl.querySelector('#lpQ4Feedback');
        if (!quest || Number.isNaN(idx)) return;

        shellEl.querySelectorAll('[data-lp-q4-check]').forEach((btn, bi) => {
          btn.classList.remove('is-correct', 'is-wrong');
          if (idx === 0 && bi === 0) btn.classList.add('is-correct');
          else if (bi === idx && idx !== 0) btn.classList.add('is-wrong');
        });

        if (idx === 0) {
          const st = loadState();
          st.q4CheckSolved = true;
          st.questDone.q4 = true;
          st.done['starter-5'] = true;
          saveState(st);
          if (fbEl) {
            fbEl.hidden = false;
            fbEl.className = 'lp-q4-feedback is-ok';
            fbEl.textContent = 'Верно! Вывод и подробные размеры слоёв открыты ниже.';
          }
          revealQuestTakeawayDom(quest);
          if (window.sound && typeof window.sound.click === 'function') window.sound.click(760);
        } else {
          if (fbEl) {
            fbEl.hidden = false;
            fbEl.className = 'lp-q4-feedback is-err';
            fbEl.textContent = 'Не совсем так: откройте 3D-модель, нажмите «Разобрать» и посмотрите на 5 слоёв слева направо.';
          }
          if (window.sound && typeof window.sound.click === 'function') window.sound.click(480);
        }
      }
    };

    container.addEventListener('click', onContainerClick);
    mountActiveLabIfNeeded();

    return () => {
      destroyLab();
      container.removeEventListener('click', onContainerClick);
    };
  }

  // ===========================================================================
  // 4. СВОБОДНЫЙ ТРЕНАЖЁР №1: ЦЕПНАЯ РЕАКЦИЯ И ДВА КОНТУРА (#hub/trainer-chain)
  // ===========================================================================

  function renderChainTrainerHtml() {
    const st = loadState();
    const m = st.chainMissions || {};
    const preset = CHAIN_PRESETS.default;

    return `
      <div class="hub-inner lp-sub-inner">
        <div class="hub-subpage-bar">
          <button type="button" class="hub-btn hub-btn-ghost" data-hub-back>← На главную</button>
          <div class="hub-subpage-actions">
            <button type="button" class="hub-btn hub-btn-secondary" data-hub-subpage="learn/starter">← К программе «С нуля»</button>
            <button type="button" class="hub-btn hub-btn-secondary" data-hub-theory="feedbacks">Формулы в «Теории»</button>
            <button type="button" class="hub-btn hub-btn-primary" data-hub-subpage="trainer-kks">Практикум В-491: кейсы и KKS →</button>
          </div>
        </div>

        <header class="hub-sub-hero lp-sub-hero">
          <div class="hub-tag">Свободный стенд · Учебная качественная модель с опорными параметрами В-491</div>
          <h1 class="hub-title" tabindex="-1">Цепная реакция и два контура</h1>
          <p class="hub-subtitle">Покрутите стержни СУЗ, борную кислоту и давление 1-го контура: посмотрите, как удерживается равновесие k<sub>эфф</sub> = 1, зачем реактору 16,2 МПа и почему вода при закипании сама гасит мощность.</p>
        </header>

        <div class="lp-trainer-grid">
          <section class="lp-panel lp-scheme-panel" aria-label="Живая схема энергоблока">
            ${renderChainSchemeMarkup('lp', preset)}
          </section>

          <aside class="lp-trainer-side" aria-label="Пульт управления и задания">
            <section class="lp-panel lp-controls-panel">
              ${renderChainControlsMarkup('lp', preset, false)}
            </section>

            <section class="lp-panel lp-missions-panel" aria-label="Мини-задания тренажёра">
              <div class="lp-panel-head">
                <h2 class="lp-panel-title">Задания тренажёра</h2>
                <span class="lp-mission-counter" id="lpMissionCounter">0 / 3</span>
              </div>

              <ul class="lp-mission-list" role="list">
                <li class="lp-mission-item${m.m1 ? ' is-done' : ''}" id="lpMission-m1">
                  <div class="lp-mission-top">
                    <span class="lp-mission-badge" id="lpBadge-m1">${m.m1 ? 'Выполнено' : 'Задание 1'}</span>
                    <strong class="lp-mission-title">Выведи и стабилизируй 100 %</strong>
                  </div>
                  <p class="lp-mission-desc">Подними мощность в диапазон 90–108 % и верни k<sub>эфф</sub> в 0,995–1,005 на 2 секунды.</p>
                  <p class="lp-mission-progress" id="lpProg-m1">${m.m1 ? MISSION_TEXTS.m1.done : MISSION_TEXTS.m1.wait}</p>
                </li>

                <li class="lp-mission-item${m.m2 ? ' is-done' : ''}" id="lpBadgeWrap-m2">
                  <div class="lp-mission-top">
                    <span class="lp-mission-badge" id="lpBadge-m2">${m.m2 ? 'Выполнено' : 'Задание 2'}</span>
                    <strong class="lp-mission-title">Зачем в реакторе 16,2 МПа?</strong>
                  </div>
                  <p class="lp-mission-desc">На мощности ≥ 55 % опусти давление P₁ ≤ 11,0 МПа, чтобы вода закипела и пузырьки пара сами погасили реакцию (k<sub>эфф</sub> &lt; 0,992).</p>
                  <p class="lp-mission-progress" id="lpProg-m2">${m.m2 ? MISSION_TEXTS.m2.done : MISSION_TEXTS.m2.wait}</p>
                </li>

                <li class="lp-mission-item${m.m3 ? ' is-done' : ''}" id="lpBadgeWrap-m3">
                  <div class="lp-mission-top">
                    <span class="lp-mission-badge" id="lpBadge-m3">${m.m3 ? 'Выполнено' : 'Задание 3'}</span>
                    <strong class="lp-mission-title">Останов реактора (&lt; 5 %)</strong>
                  </div>
                  <p class="lp-mission-desc">Заглуши цепную реакцию до мощности ниже 5 % — кнопкой «АЗ-1» или вводом бора.</p>
                  <p class="lp-mission-progress" id="lpProg-m3">${m.m3 ? MISSION_TEXTS.m3.done : MISSION_TEXTS.m3.wait}</p>
                </li>
              </ul>

              <div class="lp-trainer-complete" id="lpChainComplete" hidden>
                <strong>Тренажёр пройден!</strong> Прогресс синхронизирован с программой обучения.
                <div class="lp-complete-actions">
                  <button type="button" class="hub-btn hub-btn-primary" data-hub-subpage="learn/starter">К программе обучения</button>
                  <button type="button" class="hub-btn hub-btn-secondary" data-hub-launch="controls">Попробовать полный БЩУ В-491 →</button>
                </div>
              </div>
            </section>
          </aside>
        </div>

        <p class="lp-disclaimer">
          <strong>Допущение стенда:</strong> здесь работает наглядная качественная модель одного усреднённого контура, привязанная к номиналам ВВЭР-1200 (16,2 МПа, 298,6 / 329,7 °C, 3200 МВт). Полная 6-групповая кинетика нейтронов, ксенон-135 и срабатывание САОЗ рассчитываются в основном симуляторе В-491.
        </p>
      </div>`;
  }

  function mountChainTrainer(container) {
    const missionCounter = container.querySelector('#lpMissionCounter');
    const completeBanner = container.querySelector('#lpChainComplete');

    const syncMissionDom = () => {
      const st = loadState();
      const m = st.chainMissions || {};
      const doneList = ['m1', 'm2', 'm3'].filter(k => Boolean(m[k]));
      if (missionCounter) missionCounter.textContent = `${doneList.length} / 3`;

      [
        { key: 'm1', itemSel: '#lpMission-m1', badgeSel: '#lpBadge-m1', progSel: '#lpProg-m1' },
        { key: 'm2', itemSel: '#lpBadgeWrap-m2', badgeSel: '#lpBadge-m2', progSel: '#lpProg-m2' },
        { key: 'm3', itemSel: '#lpBadgeWrap-m3', badgeSel: '#lpBadge-m3', progSel: '#lpProg-m3' }
      ].forEach(cfg => {
        const done = Boolean(m[cfg.key]);
        const item = container.querySelector(cfg.itemSel);
        const badge = container.querySelector(cfg.badgeSel);
        const prog = container.querySelector(cfg.progSel);
        if (item) item.classList.toggle('is-done', done);
        if (badge) badge.textContent = done ? 'Выполнено' : MISSION_TEXTS[cfg.key].badge;
        if (prog && done) prog.textContent = MISSION_TEXTS[cfg.key].done;
      });

      if (doneList.length === 3) {
        if (!st.done['starter-3'] || !st.done['student-2']) {
          st.done['starter-3'] = true;
          st.done['student-2'] = true;
          saveState(st);
        }
        if (completeBanner) completeBanner.hidden = false;
      } else if (completeBanner) {
        completeBanner.hidden = true;
      }
    };

    syncMissionDom();

    const lab = mountChainLab(container, {
      idPrefix: 'lp',
      mode: 'standalone',
      presetKey: 'default',
      locked: false,
      onMissionComplete: mKey => {
        const st = loadState();
        if (st.chainMissions[mKey]) return;
        st.chainMissions[mKey] = true;
        saveState(st);
        syncMissionDom();
        if (window.sound && typeof window.sound.click === 'function') window.sound.click(760);
      }
    });

    return () => {
      lab.destroy();
    };
  }

  // ===========================================================================
  // 5. ТРЕНАЖЁР №2: ПРАКТИКУМ В-491 (СИТУАЦИИ И КОДЫ KKS) (#hub/trainer-kks)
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
          : `<button type="button" class="hub-btn hub-btn-secondary" data-hub-launch="${esc(c.action.launch)}"${c.action.scenario ? ` data-hub-scenario="${esc(c.action.scenario)}"` : ''}>${esc(c.action.label)}</button>`)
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
            <button type="button" class="hub-btn hub-btn-secondary" data-hub-subpage="learn/student">← К треку «Студент»</button>
            <button type="button" class="hub-btn hub-btn-secondary" data-hub-subpage="trainer-chain">Тренажёр: цепная реакция</button>
            <button type="button" class="hub-btn hub-btn-primary" data-hub-theory="sources">Теория и источники</button>
          </div>
        </div>

        <header class="hub-sub-hero lp-sub-hero">
          <div class="hub-tag">Практикум по проекту В-491 (ВВЭР-1200) · Подтверждённые данные и KKS</div>
          <h1 class="hub-title" tabindex="-1">Практикум В-491: ситуации и коды KKS</h1>
          <p class="hub-subtitle">Инженерные задачи «Что будет, если…?» с проверкой на симуляторе и тренировка подтверждённых кодов систем АЭС по источникам [КН], [ТЦ] и [Р2].</p>
        </header>

        <div class="lp-prac-bar">
          <div class="lp-prac-tabs" role="tablist" aria-label="Режимы практикума В-491">
            <button type="button" class="lp-prac-tab is-active" role="tab" id="lpPracTabCases" aria-selected="true" aria-controls="lpPracPanelCases" data-lp-prac-tab="cases">
              Ситуации: что будет, если…? <span class="lp-prac-count" id="lpCasesScore">0 / ${CASES_V491.length}</span>
            </button>
            <button type="button" class="lp-prac-tab" role="tab" id="lpPracTabKks" aria-selected="false" aria-controls="lpPracPanelKks" tabindex="-1" data-lp-prac-tab="kks">
              Тренажёр кодов KKS В-491 <span class="lp-prac-count" id="lpKksScore">0 / ${KKS_ITEMS.length}</span>
            </button>
          </div>
          <div class="lp-prac-status" id="lpPracDoneBadge" hidden>Шаг «Практикум В-491» зачтён ✓</div>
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
  // 6. ПУБЛИЧНЫЙ API МОДУЛЯ
  // ===========================================================================

  let activeViewCleanup = null;

  function has(key) {
    return (
      key === 'learn' ||
      key === 'learn/starter' ||
      key === 'learn/student' ||
      key === 'trainer-chain' ||
      key === 'trainer-kks'
    );
  }

  function render(key) {
    if (key === 'learn') return renderLearnPageHtml();
    if (key === 'learn/starter') return renderLearnPageHtml('starter');
    if (key === 'learn/student') return renderLearnPageHtml('student');
    if (key === 'trainer-chain') return renderChainTrainerHtml();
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
    if (pageKey === 'learn' || pageKey === 'learn/starter' || pageKey === 'learn/student' || container.querySelector('#lpLearnShell')) {
      activeViewCleanup = mountLearnPage(container);
    } else if (pageKey === 'trainer-chain' || container.querySelector('#lpRangeRods')) {
      activeViewCleanup = mountChainTrainer(container);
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
