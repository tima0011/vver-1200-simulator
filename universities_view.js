/* ==========================================================================
   universities_view.js — Каталог «Профильные вузы» (#hub/universities)
   Подключается после intro_rooms.js и до hub_view.js.
   ========================================================================== */
(() => {
  'use strict';

  const DIR_META = {
    fission: { label: 'Ядерная энергетика', short: 'АЭС и реакторы' },
    fusion: { label: 'Термоядерный синтез', short: 'Синтез и плазма' },
    accelerator: { label: 'Ускорители и мегасайенс', short: 'Ускорители' },
    medicine: { label: 'Ядерная медицина', short: 'Ядерная медицина' }
  };

  const REGION_META = {
    ru: 'Россия',
    eu: 'Европа',
    us: 'США',
    asia: 'Азия'
  };

  const KZ_BASES = [
    { name: 'ИЯФ РК', note: 'ВВР-К 6 МВт, У-150М, ДЦ-60' },
    { name: 'НЯЦ РК', note: 'КТМ, ИВГ.1М, ИГР' },
    { name: 'АО «УМЗ»', note: 'таблетки UO₂, ТВС, Банк НОУ МАГАТЭ' }
  ];

  const KZ_UNIS = [
    {
      id: 'kaznu',
      name: 'КазНУ им. аль-Фараби',
      country: 'Казахстан',
      city: 'Алматы',
      dept: 'Физико-технический факультет · кафедра теоретической и ядерной физики',
      dirs: ['fission', 'accelerator', 'medicine'],
      langs: 'KK / RU / EN',
      desc: 'Подготовка физиков-ядерщиков и инженеров по реакторной физике, радиационному материаловедению и ядерным технологиям.',
      facility: 'ИЯФ РК (п. Алатау): исследовательский реактор ВВР-К (6 МВт), изохронный циклотрон У-150М',
      url: 'https://kaznu.kz',
      photoAlt: 'Главное здание КазНУ имени аль-Фараби в Алматы',
      zoomCaption: 'КазНУ им. аль-Фараби (Алматы).'
    },
    {
      id: 'mephi_almaty',
      name: 'Алматинский филиал НИЯУ МИФИ',
      country: 'Казахстан',
      city: 'Алматы',
      dept: 'Открыт в 2022 г. на базе ФТФ КазНУ · «Ядерные физика и технологии»',
      dirs: ['fission', 'accelerator'],
      langs: 'RU / KK',
      desc: 'Совместная программа НИЯУ МИФИ и КазНУ: эксплуатация ЯЭУ, ядерная физика и технологии, защищённые вычисления.',
      facility: 'Совместные лабораторные практикумы НИЯУ МИФИ и ИЯФ РК на реакторе ВВР-К (6 МВт)',
      url: 'https://almaty.mephi.ru',
      photoAlt: 'Исследовательский ядерный реактор ВВР-К Института ядерной физики РК',
      zoomCaption: 'Исследовательский реактор ВВР-К в ИЯФ РК — базовая площадка практикумов филиала НИЯУ МИФИ.'
    },
    {
      id: 'enu',
      name: 'ЕНУ им. Л. Н. Гумилёва',
      country: 'Казахстан',
      city: 'Астана',
      dept: 'ФТФ · Международная кафедра ядерной физики, новых материалов и технологий',
      dirs: ['fission', 'accelerator', 'medicine'],
      langs: 'KK / RU / EN',
      desc: 'Подготовка в связке с ОИЯИ (Дубна) и Астанинским филиалом ИЯФ РК: ядерная спектроскопия, материалы и трековые мембраны.',
      facility: 'Ускоритель тяжёлых ионов ДЦ-60 (Астанинский филиал ИЯФ РК), базовые лаборатории ОИЯИ',
      url: 'https://enu.kz',
      photoAlt: 'Главный учебный корпус ЕНУ имени Л. Н. Гумилёва в Астане',
      zoomCaption: 'ЕНУ им. Л. Н. Гумилёва (Астана).'
    },
    {
      id: 'ektu',
      name: 'ВКТУ им. Д. Серикбаева',
      country: 'Казахстан',
      city: 'Усть-Каменогорск',
      dept: 'Школа технологий атомной и традиционной энергетики',
      dirs: ['fission', 'fusion'],
      langs: 'KK / RU',
      desc: 'Инженерная подготовка для ядерно-топливного цикла, теплоэнергетики и материаловедения реакторных установок.',
      facility: 'АО «УМЗ» (таблетки UO₂ и ТВС, Банк НОУ МАГАТЭ) и НЯЦ РК (Курчатов: токамак КТМ, реакторы ИВГ.1М / ИГР)',
      url: 'https://ektu.kz',
      photoAlt: 'Учебный корпус ВКТУ имени Д. Серикбаева в Усть-Каменогорске',
      zoomCaption: 'ВКТУ им. Д. Серикбаева (Усть-Каменогорск).'
    }
  ];

  const WORLD_UNIS = [
    {
      id: 'mephi',
      name: 'НИЯУ МИФИ',
      country: 'Россия',
      city: 'Москва',
      region: 'ru',
      dept: 'ИЯФиТ · Институт лазерных и плазменных технологий (ЛаПлаз)',
      dirs: ['fission', 'fusion', 'accelerator', 'medicine'],
      langs: 'RU / EN',
      desc: 'Полный спектр ядерных программ: физика реакторов ВВЭР и быстрых систем, термоядерная плазма, ускорители и медицинская физика.',
      facility: 'Исследовательский реактор ИРТ МИФИ, учебный токамак МИФИСТ-0, центр ядерной медицины',
      url: 'https://inphe.mephi.ru',
      keywords: 'mephi мифи ияфит лаплаз ирт ввэр москва',
      photoAlt: 'Главный корпус НИЯУ МИФИ в Москве',
      zoomCaption: 'НИЯУ МИФИ (Москва).'
    },
    {
      id: 'tpu',
      name: 'Томский политехнический университет (ТПУ)',
      country: 'Россия',
      city: 'Томск',
      region: 'ru',
      dept: 'Инженерная школа ядерных технологий',
      dirs: ['fission', 'accelerator', 'medicine'],
      langs: 'RU / EN',
      desc: 'Один из немногих вузов мира с собственным действующим исследовательским реактором; подготовка по АЭС, изотопам и лучевым технологиям.',
      facility: 'Действующий вузовский исследовательский реактор ИРТ-Т (6 МВт), комплексы бетатронов и радиофармацевтики',
      url: 'https://reactor.tpu.ru',
      keywords: 'tpu тпу томск ирт-т бетатрон изотопы',
      photoAlt: 'Главный корпус Томского политехнического университета',
      zoomCaption: 'Томский политехнический университет (Томск).'
    },
    {
      id: 'nsu',
      name: 'Новосибирский государственный университет (НГУ)',
      country: 'Россия',
      city: 'Новосибирск',
      region: 'ru',
      dept: 'Физический факультет · базовые кафедры ИЯФ СО РАН',
      dirs: ['fusion', 'accelerator', 'medicine'],
      langs: 'RU / EN',
      desc: 'Кафедры физического факультета работают прямо в институтах Академгородка: коллайдеры, синхротронное излучение, плазменные ловушки и БНЗТ.',
      facility: 'ИЯФ им. Г. И. Будкера СО РАН: коллайдеры ВЭПП, синхротрон СКИФ, открытые ловушки, ускоритель БНЗТ',
      url: 'https://www.nsu.ru',
      keywords: 'nsu нгу ияф будкера скиф вэпп бнзт академгородок',
      photoAlt: 'Новый главный корпус Новосибирского государственного университета',
      zoomCaption: 'НГУ, Академгородок (Новосибирск).'
    },
    {
      id: 'mpei',
      name: 'НИУ «МЭИ»',
      country: 'Россия',
      city: 'Москва',
      region: 'ru',
      dept: 'Институт тепловой и атомной энергетики (ИТАЭ)',
      dirs: ['fission'],
      langs: 'RU / EN',
      desc: 'Подготовка инженеров по теплогидравлике АЭС, водно-химическим режимам, паровым турбинам и эксплуатации блоков ВВЭР.',
      facility: 'Учебные стенды теплогидравлики контуров АЭС и полномасштабные тренажёры БЩУ ВВЭР',
      url: 'https://mpei.ru/Structure/Universe/tanpe/Pages/default.aspx',
      keywords: 'mpei мэи итаэ лефортово теплогидравлика ввэр турбина',
      photoAlt: 'Главный корпус НИУ МЭИ в Москве',
      zoomCaption: 'НИУ «МЭИ», ИТАЭ (Москва).'
    },
    {
      id: 'bmstu',
      name: 'МГТУ им. Н. Э. Баумана',
      country: 'Россия',
      city: 'Москва',
      region: 'ru',
      dept: 'Факультет «Энергомашиностроение» · кафедра Э7 «Ядерные реакторы и установки»',
      dirs: ['fission', 'fusion'],
      langs: 'RU',
      desc: 'Конструирование ядерных реакторов и парогенераторов, расчёты прочности корпусов и энергоустановок термоядерных комплексов.',
      facility: 'Конструкторские и теплофизические стенды кафедры Э7 (специальность «Ядерные реакторы и материалы»)',
      url: 'https://bmstu.ru',
      keywords: 'bmstu бауманка э7 энергомашиностроение конструирование реакторов',
      photoAlt: 'Главное здание МГТУ имени Н. Э. Баумана в Москве',
      zoomCaption: 'МГТУ им. Н. Э. Баумана (Москва).'
    },
    {
      id: 'mit',
      name: 'MIT — Massachusetts Institute of Technology',
      country: 'США',
      city: 'Кембридж',
      region: 'us',
      dept: 'Dept. of Nuclear Science and Engineering (NSE)',
      dirs: ['fission', 'fusion', 'medicine'],
      langs: 'EN',
      desc: 'Реакторная физика, численное моделирование, компактные высокопольные токамаки и радиационные технологии.',
      facility: 'Исследовательский реактор MITR-II (6 МВт) и Plasma Science & Fusion Center (проект SPARC)',
      url: 'https://nse.mit.edu/',
      keywords: 'mit nse mitr sparc fusion usa cambridge',
      photoAlt: 'Большой купол MIT в Кембридже',
      zoomCaption: 'MIT, Great Dome (Кембридж, США).'
    },
    {
      id: 'umich',
      name: 'University of Michigan',
      country: 'США',
      city: 'Энн-Арбор',
      region: 'us',
      dept: 'Dept. of Nuclear Engineering and Radiological Sciences (NERS)',
      dirs: ['fission', 'fusion', 'medicine'],
      langs: 'EN',
      desc: 'Крупный исследовательский департамент по физике реакторов, радиационным детекторам, плазме и медицинской визуализации.',
      facility: 'Лаборатории ионного облучения материалов, плазмы высокой плотности и ядерных измерений',
      url: 'https://ners.engin.umich.edu/',
      keywords: 'michigan ners ann arbor радиационные измерения плазма',
      photoAlt: 'Корпус Angell Hall Мичиганского университета',
      zoomCaption: 'University of Michigan (Энн-Арбор, США).'
    },
    {
      id: 'berkeley',
      name: 'UC Berkeley',
      country: 'США',
      city: 'Беркли',
      region: 'us',
      dept: 'Dept. of Nuclear Engineering',
      dirs: ['fission', 'accelerator', 'medicine'],
      langs: 'EN',
      desc: 'Реакторы поколения IV, ядерная химия, ускорительная физика и вопросы ядерного нераспространения.',
      facility: 'Национальная лаборатория им. Лоуренса в Беркли (LBNL), источники синхротронного излучения ALS',
      url: 'https://nuc.berkeley.edu/',
      keywords: 'berkeley uc lbnl als генерация 4 радиохимия',
      photoAlt: 'Кампус Калифорнийского университета в Беркли',
      zoomCaption: 'UC Berkeley (Беркли, США).'
    },
    {
      id: 'tamu',
      name: 'Texas A&M University',
      country: 'США',
      city: 'Колледж-Стейшн',
      region: 'us',
      dept: 'Dept. of Nuclear Engineering',
      dirs: ['fission', 'medicine'],
      langs: 'EN',
      desc: 'Крупная инженерная программа с упором на теплогидравлику, радиационную защиту и подготовку лицензированных операторов.',
      facility: 'Два собственных исследовательских реактора на площадке кампуса: TRIGA (NSCR) и AGN-201M',
      url: 'https://engineering.tamu.edu/nuclear',
      keywords: 'texas a&m tamu triga agn201m радиационная защита',
      photoAlt: 'Академическое здание Техасского университета A&M',
      zoomCaption: 'Texas A&M University (Колледж-Стейшн, США).'
    },
    {
      id: 'ethz',
      name: 'ETH Zürich',
      country: 'Швейцария',
      city: 'Цюрих',
      region: 'eu',
      dept: 'Joint MSc in Nuclear Engineering (совместно с EPFL и PSI)',
      dirs: ['fission', 'accelerator', 'medicine'],
      langs: 'EN',
      desc: 'Совместная англоязычная магистратура швейцарских политехов: семестр в Цюрихе, семестр в Лозанне и практика на установках PSI.',
      facility: 'Институт Пауля Шеррера (PSI): центр протонной терапии, синхротрон SLS, нейтронный источник SINQ',
      url: 'https://master-nuclear.ethz.ch/',
      keywords: 'eth zurich psi sinq sls цюрих протонная терапия',
      photoAlt: 'Главное здание ETH Zürich в Цюрихе',
      zoomCaption: 'ETH Zürich (Швейцария).'
    },
    {
      id: 'epfl',
      name: 'EPFL',
      country: 'Швейцария',
      city: 'Лозанна',
      region: 'eu',
      dept: 'Master in Nuclear Engineering · Swiss Plasma Center (SPC)',
      dirs: ['fusion', 'fission'],
      langs: 'EN / FR',
      desc: 'Исследования физики плазмы и магнитного удержания наряду с реакторной инженерией и теплогидравликой.',
      facility: 'Действующий токамак переменного сечения TCV в Лозанне и исследовательская инфраструктура PSI',
      url: 'https://www.epfl.ch/education/master/programmes/nuclear-engineering/',
      keywords: 'epfl spc tcv токамак плазма лозанна швейцария',
      photoAlt: 'Кампус EPFL на берегу Женевского озера в Лозанне',
      zoomCaption: 'EPFL (Лозанна, Швейцария).'
    },
    {
      id: 'tudelft',
      name: 'TU Delft',
      country: 'Нидерланды',
      city: 'Делфт',
      region: 'eu',
      dept: 'Reactor Institute Delft (RID)',
      dirs: ['fission', 'medicine'],
      langs: 'EN',
      desc: 'Университетский центр радиационных наук: солевые реакторы, нейтронное рассеяние и наработка медицинских изотопов.',
      facility: 'Исследовательский реактор высшего образования HOR (2,3 МВт тепловых)',
      url: 'https://www.tudelft.nl/en/tnw/about-faculties/radiation-science-technology/reactor-institute-delft',
      keywords: 'delft tudelft rid hor реактор изотопы солевой msr',
      photoAlt: 'Библиотека TU Delft в Нидерландах',
      zoomCaption: 'TU Delft (Делфт, Нидерланды).'
    },
    {
      id: 'parissaclay',
      name: 'Université Paris-Saclay / INSTN',
      country: 'Франция',
      city: 'Париж-Сакле',
      region: 'eu',
      dept: 'Master in Nuclear Energy (совместно с INSTN / CEA)',
      dirs: ['fission', 'fusion', 'accelerator', 'medicine'],
      langs: 'EN / FR',
      desc: 'Международная магистратура на базе Комиссариата по атомной энергии (CEA) — кадры для флота PWR, топливного цикла и ITER.',
      facility: 'Научный кластер CEA Сакле, источник синхротронного излучения SOLEIL, учебные стенды INSTN',
      url: 'https://www.universite-paris-saclay.fr/en/education/master/nuclear-energy',
      keywords: 'paris-saclay saclay instn cea soleil iter pwr франция',
      photoAlt: 'Кампус Université Paris-Saclay во Франции',
      zoomCaption: 'Université Paris-Saclay (Франция).'
    },
    {
      id: 'kit',
      name: 'KIT — Karlsruhe Institute of Technology',
      country: 'Германия',
      city: 'Карлсруэ',
      region: 'eu',
      dept: 'Институт ядерных технологий и энергетики · TLK',
      dirs: ['fission', 'fusion', 'accelerator'],
      langs: 'DE / EN',
      desc: 'Безопасность ядерных реакторов, жидкометаллические теплоносители, тритиевый топливный цикл и радиационное материаловедение.',
      facility: 'Тритиевая лаборатория TLK (партнёр ITER), синхротрон KARA, комплексы материалов',
      url: 'https://www.tlk.kit.edu/',
      keywords: 'kit карлсруэ tlk тритий iter kara синхротрон германия',
      photoAlt: 'Главный корпус Технологического института Карлсруэ',
      zoomCaption: 'KIT (Карлсруэ, Германия).'
    },
    {
      id: 'tum',
      name: 'TU München (TUM)',
      country: 'Германия',
      city: 'Мюнхен',
      region: 'eu',
      dept: 'Школа естественных наук · нейтронный центр Гархинг',
      dirs: ['fission', 'accelerator', 'medicine'],
      langs: 'DE / EN',
      desc: 'Исследования на интенсивных пучках нейтронов, радиофармацевтика, ядерное приборостроение и медицинская физика.',
      facility: 'Исследовательский реактор / нейтронный источник FRM II (20 МВт) в Гархинге',
      url: 'https://www.frm2.tum.de/',
      keywords: 'tum мюнхен garching гархинг frm2 нейтронный источник',
      photoAlt: 'Нейтронный центр FRM II в кампусе Гархинг TUM',
      zoomCaption: 'Кампус Гархинг TUM, нейтронный источник FRM II (Германия).'
    },
    {
      id: 'manchester',
      name: 'University of Manchester',
      country: 'Великобритания',
      city: 'Манчестер',
      region: 'eu',
      dept: 'Dalton Nuclear Institute',
      dirs: ['fission', 'medicine'],
      langs: 'EN',
      desc: 'Реакторные материалы, вывод энергоблоков из эксплуатации, обращение с РАО и радиохимический анализ.',
      facility: 'Dalton Cumbrian Facility (ускорительный и радиационно-химический комплекс близ Селлафилда)',
      url: 'https://www.dalton.manchester.ac.uk/',
      keywords: 'manchester dalton uk великобритания материаловедение рао',
      photoAlt: 'Главный комплекс Манчестерского университета Whitworth Hall',
      zoomCaption: 'University of Manchester (Великобритания).'
    },
    {
      id: 'tsinghua',
      name: 'Tsinghua University',
      country: 'Китай',
      city: 'Пекин',
      region: 'asia',
      dept: 'Institute of Nuclear and New Energy Technology (INET)',
      dirs: ['fission', 'fusion'],
      langs: 'ZH / EN',
      desc: 'Разработчик коммерческого высокотемпературного газоохлаждаемого реактора HTR-PM; программы по реакторной физике и синтезу.',
      facility: 'База испытаний реактора HTR-10 / HTR-PM (поколение IV), учебные реакторы и плазменные стенды',
      url: 'https://www.inet.tsinghua.edu.cn/ineten/',
      keywords: 'tsinghua цинхуа inet htr-pm пекин китай',
      photoAlt: 'Кампус Университета Цинхуа в Пекине',
      zoomCaption: 'Tsinghua University (Пекин, Китай).'
    },
    {
      id: 'sjtu',
      name: 'Shanghai Jiao Tong University (SJTU)',
      country: 'Китай',
      city: 'Шанхай',
      region: 'asia',
      dept: 'School of Nuclear Science and Engineering',
      dirs: ['fission', 'accelerator'],
      langs: 'ZH / EN',
      desc: 'Теплогидравлика и безопасность серийных реакторов с водой под давлением, пассивные системы отвода тепла и ускорители.',
      facility: 'Высокопараметрические теплогидравлические петли для отработки PWR (HPR1000 / CAP1400)',
      url: 'http://nsse.sjtu.edu.cn',
      keywords: 'sjtu шанхай hpr1000 cap1400 pwr теплогидравлика',
      photoAlt: 'Ворота кампуса Шанхайского университета Цзяо Тун',
      zoomCaption: 'Shanghai Jiao Tong University (Шанхай, Китай).'
    },
    {
      id: 'kaist',
      name: 'KAIST',
      country: 'Южная Корея',
      city: 'Тэджон',
      region: 'asia',
      dept: 'Dept. of Nuclear and Quantum Engineering (NQE)',
      dirs: ['fission', 'fusion', 'medicine'],
      langs: 'EN / KO',
      desc: 'Проектирование реакторов APR1400 и малых модульных блоков SMART, сверхпроводящие магниты и физика плазмы.',
      facility: 'Совместные исследования с токамаком KSTAR и институтом KAERI в Тэджоне',
      url: 'https://nuclear.kaist.ac.kr/',
      keywords: 'kaist nqe kstar apr1400 kaeri корея тэджон',
      photoAlt: 'Исследовательский корпус кампуса KAIST в Тэджоне',
      zoomCaption: 'KAIST (Тэджон, Южная Корея).'
    },
    {
      id: 'utokyo',
      name: 'The University of Tokyo',
      country: 'Япония',
      city: 'Токио',
      region: 'asia',
      dept: 'Dept. of Nuclear Engineering and Management',
      dirs: ['fission', 'fusion', 'accelerator', 'medicine'],
      langs: 'JA / EN',
      desc: 'Системный анализ безопасности АЭС, нейтронная физика, материалы термоядерных установок и радиационные технологии.',
      facility: 'Совместные научные программы на протонном комплексе J-PARC и токамаке JT-60SA',
      url: 'https://www.n.t.u-tokyo.ac.jp/',
      keywords: 'tokyo utokyo j-parc jt-60sa япония токио',
      photoAlt: 'Аудитория Ясуда в Токийском университете',
      zoomCaption: 'The University of Tokyo (Токио, Япония).'
    }
  ];

  const ALL_UNIS = [...KZ_UNIS, ...WORLD_UNIS];

  let activeCleanup = null;

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function renderUniCard(u, isWorld) {
    const loc = `${u.country} · ${u.city}`;
    const photoSrc = `img/universities/photos/${u.id}.jpg`;
    const logoSrc = `img/universities/logos/${u.id}.png`;
    const dirsHtml = u.dirs.map(d => {
      const dm = DIR_META[d];
      return dm ? `<span class="uni-dir-tag uni-dir-tag--${esc(d)}">${esc(dm.short)}</span>` : '';
    }).join('');

    const dataAttrs = isWorld
      ? ` data-uni-world-card="${esc(u.id)}" data-region="${esc(u.region)}" data-dirs="${esc(u.dirs.join(','))}"`
      : '';

    return `
      <article class="uni-card"${dataAttrs}>
        <div class="uni-card-media">
          <button
            type="button"
            class="uni-photo-btn"
            data-uni-zoom
            data-zoom-src="${esc(photoSrc)}"
            data-zoom-alt="${esc(u.photoAlt)}"
            data-zoom-caption="${esc(u.zoomCaption)}"
            aria-label="Увеличить фотографию: ${esc(u.name)}"
          >
            <img class="uni-photo-img" src="${esc(photoSrc)}" alt="${esc(u.photoAlt)}" width="480" height="300">
            <span class="uni-loc-pill">${esc(loc)}</span>
            <span class="uni-zoom-badge" aria-hidden="true">Увеличить</span>
          </button>
        </div>
        <div class="uni-card-body">
          <div class="uni-card-brand-bar">
            <div class="uni-logo-box">
              <img class="uni-logo-img" src="${esc(logoSrc)}" alt="" width="48" height="48">
            </div>
            <span class="uni-lang-pill">${esc(u.langs)}</span>
          </div>
          <h3 class="uni-card-title">${esc(u.name)}</h3>
          <div class="uni-card-dept">${esc(u.dept)}</div>
          <div class="uni-dir-row">${dirsHtml}</div>
          <p class="uni-card-desc">${esc(u.desc)}</p>
          <div class="uni-facility"><strong>База:</strong> ${esc(u.facility)}</div>
          <div class="uni-card-footer">
            <a class="uni-ext-link" href="${esc(u.url)}" target="_blank" rel="noopener noreferrer">Официальный сайт ↗</a>
          </div>
        </div>
      </article>`;
  }

  function render() {
    const kzBasesHtml = KZ_BASES.map(b => `
      <span class="uni-base-pill"><strong>${esc(b.name)}</strong> · ${esc(b.note)}</span>`).join('');

    const kzCardsHtml = KZ_UNIS.map(u => renderUniCard(u, false)).join('');
    const worldCardsHtml = WORLD_UNIS.map(u => renderUniCard(u, true)).join('');

    const dirButtons = [
      { id: 'all', label: 'Все направления' },
      { id: 'fission', label: 'Ядерная энергетика' },
      { id: 'fusion', label: 'Термоядерный синтез' },
      { id: 'accelerator', label: 'Ускорители и мегасайенс' },
      { id: 'medicine', label: 'Ядерная медицина' }
    ].map((btn, idx) => `
      <button type="button" class="uni-filter-btn" data-filter-dir="${esc(btn.id)}" aria-pressed="${idx === 0 ? 'true' : 'false'}">${esc(btn.label)}</button>`).join('');

    const regButtons = [
      { id: 'all', label: 'Все регионы' },
      { id: 'ru', label: 'Россия' },
      { id: 'eu', label: 'Европа' },
      { id: 'us', label: 'США' },
      { id: 'asia', label: 'Азия' }
    ].map((btn, idx) => `
      <button type="button" class="uni-filter-btn" data-filter-region="${esc(btn.id)}" aria-pressed="${idx === 0 ? 'true' : 'false'}">${esc(btn.label)}</button>`).join('');

    return `
      <div class="uni-shell">
        <div class="uni-topbar">
          <button type="button" class="hub-btn hub-btn-ghost" data-hub-back>← На главную</button>
        </div>

        <header class="uni-head">
          <div class="uni-head-copy">
            <h1 class="uni-title" tabindex="-1">Профильные вузы</h1>
            <p class="uni-lead">4 университета Казахстана и 20 ведущих ядерных школ мира — с базами практики и официальными сайтами.</p>
          </div>
          <nav class="uni-jump-bar" aria-label="Разделы каталога">
            <button type="button" class="uni-jump-btn" data-uni-jump="uniKzSection">Казахстан · 4</button>
            <button type="button" class="uni-jump-btn" data-uni-jump="uniWorldSection">Мировой топ · 20</button>
          </nav>
        </header>

        <section class="uni-kz-section" id="uniKzSection" aria-labelledby="uniKzHeading">
          <div class="uni-kz-head-row">
            <h2 class="uni-sec-title" id="uniKzHeading">Казахстан</h2>
            <div class="uni-kz-bases" aria-label="Экспериментальные базы Казахстана">
              ${kzBasesHtml}
            </div>
          </div>

          <div class="uni-grid uni-grid--kz">
            ${kzCardsHtml}
          </div>
        </section>

        <section class="uni-world-section" id="uniWorldSection" aria-labelledby="uniWorldHeading">
          <h2 class="uni-sec-title" id="uniWorldHeading">Топ-20 вузов мира</h2>

          <div class="uni-controls">
            <div class="uni-filter-groups">
              <div class="uni-filter-group" role="group" aria-label="Фильтр по направлению">
                <span class="uni-filter-label">Направление</span>
                <div class="uni-filter-pills">${dirButtons}</div>
              </div>
              <div class="uni-filter-group" role="group" aria-label="Фильтр по региону">
                <span class="uni-filter-label">Регион</span>
                <div class="uni-filter-pills">${regButtons}</div>
              </div>
            </div>
            <p class="uni-filter-hint"><strong>Важно для абитуриентов:</strong> на 1-й курс обычно поступают на общую «Ядерную физику и технологии» или «Физику» (отдельно с бакалавриата чаще выделяют только АЭС и реакторы). Узкое деление на термоядерный синтез, ускорители и ядерную медицину, как правило, начинается на старших курсах по кафедрам и в магистратуре.</p>
            <div class="uni-search-row">
              <div class="uni-search-box">
                <label class="uni-sr-only" for="uniSearchInput">Поиск по названию, городу, кафедре или установке</label>
                <input id="uniSearchInput" class="uni-search-input" type="search" placeholder="Поиск: МИФИ, MIT, ИРТ-Т, КТМ, Delft, синтез..." autocomplete="off">
              </div>
              <button type="button" class="uni-reset-btn" data-uni-reset hidden>Сбросить фильтры</button>
              <div class="uni-count" id="uniCount" role="status" aria-live="polite">Показано: 20 из 20</div>
            </div>
          </div>

          <div class="uni-grid uni-grid--world" id="uniWorldGrid">
            ${worldCardsHtml}
          </div>

          <div class="uni-empty" id="uniEmptyState" hidden>
            <h3 class="uni-empty-title">Подходящих вузов не найдено</h3>
            <p class="uni-empty-text">Снимите часть фильтров по региону или направлению либо очистите поисковый запрос.</p>
            <button type="button" class="hub-btn hub-btn-secondary" data-uni-reset>Показать все 20 вузов</button>
          </div>
        </section>

        <section class="uni-guide" aria-labelledby="uniGuideHeading">
          <h2 class="uni-sec-title" id="uniGuideHeading">На что смотреть при выборе вуза</h2>
          <div class="uni-guide-grid">
            <article class="uni-guide-card">
              <span class="uni-guide-num">01 · База практики</span>
              <h3 class="uni-guide-title">Есть ли живая установка</h3>
              <p class="uni-guide-text">Профильная кафедра опирается на действующий реактор, стенд, токамак или ускоритель. Проверяйте, где студенты проходят практикум.</p>
            </article>
            <article class="uni-guide-card">
              <span class="uni-guide-num">02 · Бакалавриат</span>
              <h3 class="uni-guide-title">Сильная общая физика</h3>
              <p class="uni-guide-text">В термоядерный синтез, ускорители и ядерную медицину чаще идут после сильного бакалавриата по физике или ядерным технологиям — через профильную кафедру и магистратуру.</p>
            </article>
            <article class="uni-guide-card">
              <span class="uni-guide-num">03 · Стажировки</span>
              <h3 class="uni-guide-title">Школы МАГАТЭ, ОИЯИ и CERN</h3>
              <p class="uni-guide-text">Сильные кафедры регулярно направляют студентов в международные лаборатории и летние школы — это прямой вход в научные проекты.</p>
            </article>
            <article class="uni-guide-card">
              <span class="uni-guide-num">04 · Языки</span>
              <h3 class="uni-guide-title">Английский в магистратуре</h3>
              <p class="uni-guide-text">В Европе и Азии большинство магистерских программ (ETH, EPFL, TU Delft, Paris-Saclay, KAIST) идут на английском даже при национальном бакалавриате.</p>
            </article>
          </div>
        </section>

        <p class="uni-footnote">Проходные баллы, гранты и стоимость обучения меняются ежегодно — актуальные условия приёма проверяйте на официальных сайтах вузов.</p>

        <nav class="uni-end-nav" aria-label="Навигация по разделам">
          <button type="button" class="hub-btn hub-btn-ghost" data-hub-back>← Вернуться на главную</button>
          <div class="uni-next-card">
            <div>
              <span class="uni-next-kicker">Направление 01 · Ядерная энергетика</span>
              <button type="button" class="uni-next-btn" data-hub-subpage="fission">Ядерная энергетика и типы реакторов</button>
            </div>
            <span class="uni-next-arrow" aria-hidden="true">→</span>
          </div>
        </nav>
      </div>`;
  }

  function ensureLightbox() {
    let dialog = document.getElementById('uniLightboxDialog');
    if (dialog) return dialog;

    dialog = document.createElement('dialog');
    dialog.id = 'uniLightboxDialog';
    dialog.className = 'uni-lightbox';
    dialog.setAttribute('closedby', 'any');
    dialog.setAttribute('aria-labelledby', 'uniLightboxCaption');
    dialog.innerHTML = `
      <div class="uni-lightbox-inner">
        <div class="uni-lightbox-bar">
          <span class="uni-lightbox-hint" id="uniLightboxHint">Кампус / исследовательская установка · Esc для закрытия</span>
          <button type="button" class="uni-lightbox-close" aria-label="Закрыть изображение">×</button>
        </div>
        <figure class="uni-lightbox-figure">
          <img class="uni-lightbox-img" id="uniLightboxImg" src="" alt="">
          <figcaption class="uni-lightbox-caption" id="uniLightboxCaption"></figcaption>
        </figure>
      </div>`;
    document.body.appendChild(dialog);

    const closeBtn = dialog.querySelector('.uni-lightbox-close');
    if (closeBtn) {
      closeBtn.addEventListener('click', () => dialog.close());
    }
    dialog.addEventListener('click', e => {
      if (e.target === dialog) dialog.close();
    });
    dialog.addEventListener('close', () => {
      const opener = dialog._openerEl;
      dialog._openerEl = null;
      if (opener && opener.isConnected && typeof opener.focus === 'function') {
        opener.focus();
      }
    });

    return dialog;
  }

  function mount(root) {
    if (typeof activeCleanup === 'function') {
      activeCleanup();
      activeCleanup = null;
    }
    const container = root || document.getElementById('tab-hub');
    if (!container) return;

    const searchInput = container.querySelector('#uniSearchInput');
    const countEl = container.querySelector('#uniCount');
    const emptyEl = container.querySelector('#uniEmptyState');
    const gridEl = container.querySelector('#uniWorldGrid');
    const worldCards = Array.from(container.querySelectorAll('[data-uni-world-card]'));
    const dirBtns = Array.from(container.querySelectorAll('[data-filter-dir]'));
    const regBtns = Array.from(container.querySelectorAll('[data-filter-region]'));
    const resetBtns = Array.from(container.querySelectorAll('[data-uni-reset]'));
    const topResetBtn = container.querySelector('.uni-controls [data-uni-reset]');
    const jumpBtns = Array.from(container.querySelectorAll('[data-uni-jump]'));

    const state = { dir: 'all', region: 'all', q: '' };
    const cleanups = [];

    const searchIndex = new Map();
    WORLD_UNIS.forEach(u => {
      const dirLabels = u.dirs.map(d => (DIR_META[d] ? `${DIR_META[d].label} ${DIR_META[d].short}` : '')).join(' ');
      const blob = [
        u.name,
        u.country,
        u.city,
        REGION_META[u.region] || '',
        u.dept,
        u.desc,
        u.facility,
        dirLabels,
        u.keywords || ''
      ].join(' ').toLowerCase();
      searchIndex.set(u.id, blob);
    });

    function applyFilters() {
      const q = state.q.trim().toLowerCase();
      const tokens = q ? q.split(/\s+/).filter(Boolean) : [];
      let visible = 0;

      worldCards.forEach(card => {
        const id = card.getAttribute('data-uni-world-card');
        const region = card.getAttribute('data-region') || '';
        const dirs = (card.getAttribute('data-dirs') || '').split(',');
        const matchesDir = state.dir === 'all' || dirs.includes(state.dir);
        const matchesReg = state.region === 'all' || region === state.region;
        const blob = searchIndex.get(id) || '';
        const matchesQ = tokens.length === 0 || tokens.every(tok => blob.includes(tok));
        const show = matchesDir && matchesReg && matchesQ;
        card.hidden = !show;
        if (show) visible += 1;
      });

      const isFiltered = state.dir !== 'all' || state.region !== 'all' || tokens.length > 0;
      if (countEl) {
        countEl.textContent = isFiltered
          ? `Найдено: ${visible} из ${worldCards.length}`
          : `Показано: ${visible} из ${worldCards.length}`;
      }
      if (topResetBtn) topResetBtn.hidden = !isFiltered;
      if (gridEl) gridEl.hidden = visible === 0;
      if (emptyEl) emptyEl.hidden = visible > 0;
    }

    function syncPressed(btns, attr, activeVal) {
      btns.forEach(b => {
        b.setAttribute('aria-pressed', b.getAttribute(attr) === activeVal ? 'true' : 'false');
      });
    }

    function resetAll() {
      state.dir = 'all';
      state.region = 'all';
      state.q = '';
      if (searchInput) searchInput.value = '';
      syncPressed(dirBtns, 'data-filter-dir', 'all');
      syncPressed(regBtns, 'data-filter-region', 'all');
      applyFilters();
    }

    jumpBtns.forEach(btn => {
      const onJump = () => {
        const targetId = btn.getAttribute('data-uni-jump');
        const targetEl = targetId ? container.querySelector(`#${targetId}`) : null;
        if (targetEl) {
          const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
          const top = targetEl.getBoundingClientRect().top - container.getBoundingClientRect().top + container.scrollTop - 16;
          container.scrollTo({ top: Math.max(0, top), behavior: reduced ? 'auto' : 'smooth' });
        }
        if (window.sound && typeof window.sound.click === 'function') window.sound.click(640);
      };
      btn.addEventListener('click', onJump);
      cleanups.push(() => btn.removeEventListener('click', onJump));
    });

    dirBtns.forEach(btn => {
      const onClick = () => {
        state.dir = btn.getAttribute('data-filter-dir') || 'all';
        syncPressed(dirBtns, 'data-filter-dir', state.dir);
        applyFilters();
        if (window.sound && typeof window.sound.click === 'function') window.sound.click(640);
      };
      btn.addEventListener('click', onClick);
      cleanups.push(() => btn.removeEventListener('click', onClick));
    });

    regBtns.forEach(btn => {
      const onClick = () => {
        state.region = btn.getAttribute('data-filter-region') || 'all';
        syncPressed(regBtns, 'data-filter-region', state.region);
        applyFilters();
        if (window.sound && typeof window.sound.click === 'function') window.sound.click(640);
      };
      btn.addEventListener('click', onClick);
      cleanups.push(() => btn.removeEventListener('click', onClick));
    });

    if (searchInput) {
      const onInput = () => {
        state.q = searchInput.value || '';
        applyFilters();
      };
      searchInput.addEventListener('input', onInput);
      cleanups.push(() => searchInput.removeEventListener('input', onInput));
    }

    resetBtns.forEach(btn => {
      const onReset = () => {
        resetAll();
        if (searchInput) searchInput.focus();
        if (window.sound && typeof window.sound.click === 'function') window.sound.click(600);
      };
      btn.addEventListener('click', onReset);
      cleanups.push(() => btn.removeEventListener('click', onReset));
    });

    const onZoomClick = e => {
      const zoomBtn = e.target.closest('[data-uni-zoom]');
      if (!zoomBtn || !container.contains(zoomBtn)) return;
      const dlg = ensureLightbox();
      const imgEl = dlg.querySelector('#uniLightboxImg');
      const capEl = dlg.querySelector('#uniLightboxCaption');
      const hintEl = dlg.querySelector('#uniLightboxHint');
      const src = zoomBtn.dataset.zoomSrc || '';
      const alt = zoomBtn.dataset.zoomAlt || '';
      const caption = zoomBtn.dataset.zoomCaption || alt;
      if (imgEl) {
        imgEl.src = src;
        imgEl.alt = alt;
      }
      if (capEl) capEl.textContent = caption;
      if (hintEl) hintEl.textContent = alt || 'Кампус университета';
      dlg._openerEl = zoomBtn;
      if (typeof dlg.showModal === 'function' && !dlg.open) dlg.showModal();
      const closeBtn = dlg.querySelector('.uni-lightbox-close');
      if (closeBtn) closeBtn.focus();
      if (window.sound && typeof window.sound.click === 'function') window.sound.click(660);
    };
    container.addEventListener('click', onZoomClick);
    cleanups.push(() => container.removeEventListener('click', onZoomClick));

    applyFilters();

    activeCleanup = () => {
      cleanups.forEach(fn => fn());
      const dlg = document.getElementById('uniLightboxDialog');
      if (dlg && dlg.open) dlg.close();
    };
  }

  function unmount() {
    if (typeof activeCleanup === 'function') {
      activeCleanup();
      activeCleanup = null;
    }
  }

  window.REACTOR_UNIVERSITIES = {
    has: key => key === 'universities',
    render,
    mount,
    unmount,
    count: ALL_UNIS.length
  };
})();
