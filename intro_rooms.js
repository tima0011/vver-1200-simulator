/* intro_rooms.js — Раздел «01 · С чего начать»: «Почему атомная энергетика развивается сейчас»
 * Подключается после stories_view.js и до hub_view.js; регистрирует комнату через window.REACTOR_STORIES.register.
 */
(() => {
  'use strict';

  const stories = window.REACTOR_STORIES;
  if (!stories || typeof stories.register !== 'function' || !stories.ui) return;

  const { renderZoomImg } = stories.ui;

  stories.register('why-nuclear', {
    rubric: '01 · С чего начать',
    kicker: 'Энергосистема, климат и новая стройка',
    title: 'Почему атомная энергетика развивается сейчас',
    lead: 'К середине 2020-х годов мир упёрся в два одновременных требования к энергосистемам: резко сократить выбросы и при этом удерживать круглосуточное питание промышленности и дата-центров ИИ. Атомная генерация оказалась в точке пересечения обеих задач — при всех её высоких стартовых затратах и жёстких сроках строительства.',
    heroVisual: {
      type: 'photo',
      src: 'img/why/hero_modern_npp.jpg',
      alt: 'Панорама площадки Калининской АЭС с четырьмя энергоблоками ВВЭР-1000, градирнями и прудом-охладителем',
      caption: 'Калининская АЭС (Тверская область): четыре энергоблока ВВЭР-1000 суммарной мощностью 4 ГВт работают в базовом режиме круглый год. Фото: IAEA Imagebank, CC BY-SA 2.0',
      zoomCaption: 'Калининская АЭС — вид с высоты на машзалы, градирни и озеро-охладитель Удомля (IAEA Imagebank, 2013, CC BY-SA 2.0).'
    },
    stats: [
      {
        val: '12 г CO₂/кВт·ч',
        label: 'медиана IPCC AR5 по циклу (ЕЭК ООН: 5,1–6,4 г)'
      },
      {
        val: '81–91 %',
        label: 'КИУМ в мире (IAEA PRIS) и по парку США (EIA 2025)'
      },
      {
        val: '≈ 1 т угля',
        label: 'эквивалент одной таблетки диоксида урана (~7 г)'
      },
      {
        val: '>75 блоков',
        label: 'строятся в мире (IAEA PRIS 2026) · 38 стран COP28'
      }
    ],
    chapters: [
      { id: 'why-ch1', nav: '01 · Физика плотности' },
      { id: 'why-ch2', nav: '02 · База 24/7 и частота' },
      { id: 'why-ch3', nav: '03 · Климат и площадь' },
      { id: 'why-ch4', nav: '04 · ИИ, стройка, Казахстан' },
      { id: 'why-ch5', nav: '05 · Цена и ограничения' }
    ],
    renderBody: () => `
      <section class="story-chapter" id="why-ch1">
        <div class="story-ch-head">
          <span class="story-ch-kicker">Глава 01 · Физика плотности</span>
          <h2 class="story-ch-title">7 граммов урана вместо эшелонов угля</h2>
        </div>

        <div class="story-prose-stack">
          <p class="story-prose story-dropcap">Вся причина существования атомной энергетики сводится к масштабу энергий внутри вещества. При сжигании угля, газа или мазута перестраиваются внешние электронные оболочки молекул — выделяются считаные электронвольты на один акт реакции. При делении ядра урана-235 нейтроном разрываются силы сильного ядерного взаимодействия, и один акт реакции отдаёт около 200 мегаэлектронвольт — на порядки больше химического горения.</p>
          <p class="story-prose">В расчёте на килограмм чистого делящегося материала это даёт разницу в миллионы раз: полное деление 1&nbsp;кг урана-235 выделяет порядка 24&nbsp;млн&nbsp;кВт·ч тепловой энергии против примерно 8&nbsp;кВт·ч/кг у каменного угля и 12&nbsp;кВт·ч/кг у нефти. В коммерческом легководном реакторе используется не чистый уран-235, а низкообогащённое топливо (~4,5&nbsp;%), которое вырабатывает около 360&nbsp;000&nbsp;кВт·ч уже чистой электроэнергии с каждого килограмма. На практике это означает, что активная зона крупного блока ВВЭР-1200 целиком умещается в 163 тепловыделяющих сборках (ТВС-2М) и держит номинальную мощность годами от перегрузки до перегрузки.</p>
        </div>

        <figure class="story-exhibit-strip">
          <div class="story-exhibit-strip-media">
            ${renderZoomImg({
              src: 'img/why/uranium_pellet.jpg',
              alt: 'Демонстрационный купол с урановыми топливными таблетками UO2 диаметром около одного сантиметра в информационном центре АЭС Грайфсвальд',
              zoomCaption: 'Керамические топливные таблетки диоксида урана (UO₂) в экспозиции инфоцентра АЭС Грайфсвальд (Siarhei Besarab, CC BY-SA 4.0).',
              imgClass: 'story-strip-img',
              width: 640,
              height: 360
            })}
          </div>
          <figcaption class="story-exhibit-strip-copy">
            <span class="story-strip-kicker">Экспонат · Диоксид урана (UO₂) · ~7 г</span>
            <h3 class="story-card-title">Топливная таблетка на ладони</h3>
            <p class="story-card-text">Маленький тёмно-серый керамический цилиндр из спечённого диоксида урана (<code>UO₂</code>) имеет массу около 7 граммов и высоту около сантиметра. Сотни таких таблеток укладываются в герметичную циркониевую трубку твэла, а пучок трубок образует топливную кассету.</p>
            <p class="story-card-text">Из-за высокой концентрации энергии станция не зависит от ежедневного подвоза эшелонов топлива: годовой запас горючего для гигаваттного энергоблока занимает один небольшой зал свежего топлива и не требует открытых угольных складов или магистральных газопроводов высокого давления.</p>
          </figcaption>
        </figure>

        <div class="story-compare-grid" aria-label="Энергетический эквивалент одной урановой таблетки по оценкам WNA и NEI">
          <article class="story-compare-card story-compare-card--accent">
            <span class="story-compare-eyebrow">Ядерное топливо</span>
            <div class="story-compare-val">~7 г UO₂</div>
            <div class="story-compare-title">1 топливная таблетка</div>
            <p class="story-compare-note">Стандартный цилиндр диоксида урана ~1 см; свежее топливо безопасно держится в руке в перчатке.</p>
          </article>
          <article class="story-compare-card">
            <span class="story-compare-eyebrow">Уголь</span>
            <div class="story-compare-val">≈ 1 000 кг</div>
            <div class="story-compare-title">1 метрическая тонна</div>
            <p class="story-compare-note">Около 12 средних железнодорожных вагонов в сутки только на один гигаваттный угольный блок.</p>
          </article>
          <article class="story-compare-card">
            <span class="story-compare-eyebrow">Природный газ</span>
            <div class="story-compare-val">≈ 480 м³</div>
            <div class="story-compare-title">Магистральный объём</div>
            <p class="story-compare-note">Требует непрерывной прокачки по трубопроводам высокого давления и сезонных ПХГ.</p>
          </article>
          <article class="story-compare-card">
            <span class="story-compare-eyebrow">Нефть / мазут</span>
            <div class="story-compare-val">≈ 3,5 барр.</div>
            <div class="story-compare-title">Более полутонны топлива</div>
            <p class="story-compare-note">Сотни литров жидкого углеводородного топлива с сопутствующим выбросом оксидов серы и азота.</p>
          </article>
        </div>
      </section>

      <section class="story-chapter" id="why-ch2">
        <div class="story-ch-head">
          <span class="story-ch-kicker">Глава 02 · Устойчивость энергосистемы</span>
          <h2 class="story-ch-title">Базовая нагрузка 24/7 и частота сети</h2>
        </div>

        <div class="story-prose-stack">
          <p class="story-prose story-dropcap">В электрической сети производство и потребление обязаны совпадать в каждую секунду — иначе уходит частота 50&nbsp;Гц (или 60&nbsp;Гц в Северной Америке) и автоматика отключает потребителей каскадом. Чтобы сеть не жила одними батареями, в ней должен работать базовый источник, который держит ровный график днём и ночью, в январский антициклон и в июльский штиль.</p>
          <p class="story-prose">Мерой такой надёжности служит коэффициент использования установленной мощности (КИУМ) — отношение реально выработанной энергии за год к теоретическому максимуму, если бы станция работала на 100&nbsp;% мощности все 8760 часов. По годовой статистике Управления энергетической информации США (US EIA, 2025) атомный парк выдержал КИУМ 91,1&nbsp;% (в 2024 году — 92,7&nbsp;%), причём в среднем по миру в базе МАГАТЭ PRIS этот показатель держится около 81&nbsp;%, а лучшие водо-водяные блоки стабильно переходят планку 90&nbsp;%. Массивные роторы паровых турбин АЭС к тому же привносят в сеть естественную вращательную инерцию, сглаживая мгновенные скачки нагрузки до того, как сработает автоматика.</p>
        </div>

        <div class="story-chart-card">
          <div class="story-chart-head">
            <h3 class="story-chart-title">Коэффициент использования мощности по типам генерации (US EIA, 2025)</h3>
            <span class="story-chart-unit">Шкала: 0–100 % годового времени</span>
          </div>
          <ul class="story-bar-list">
            <li class="story-bar-row story-bar-row--accent">
              <div class="story-bar-label-col">
                <span class="story-bar-name">Атомная энергетика (АЭС)</span>
                <span class="story-bar-sub">Среднемировой по IAEA PRIS — ~81 %</span>
              </div>
              <div class="story-bar-track" aria-hidden="true">
                <span class="story-bar-fill" style="--bar-pct: 91.1%;"></span>
              </div>
              <span class="story-bar-val">91,1 %</span>
            </li>
            <li class="story-bar-row story-bar-row--renew">
              <div class="story-bar-label-col">
                <span class="story-bar-name">Геотермальная энергия</span>
                <span class="story-bar-sub">Базовая работа на геотермальном паре</span>
              </div>
              <div class="story-bar-track" aria-hidden="true">
                <span class="story-bar-fill" style="--bar-pct: 65.9%;"></span>
              </div>
              <span class="story-bar-val">65,9 %</span>
            </li>
            <li class="story-bar-row story-bar-row--fossil">
              <div class="story-bar-label-col">
                <span class="story-bar-name">Природный газ (ПГУ / CC)</span>
                <span class="story-bar-sub">Работает в полупиковом и базовом режимах</span>
              </div>
              <div class="story-bar-track" aria-hidden="true">
                <span class="story-bar-fill" style="--bar-pct: 58.4%;"></span>
              </div>
              <span class="story-bar-val">58,4 %</span>
            </li>
            <li class="story-bar-row story-bar-row--renew">
              <div class="story-bar-label-col">
                <span class="story-bar-name">Ветровая энергетика</span>
                <span class="story-bar-sub">Зависит от ветрового потенциала площадки</span>
              </div>
              <div class="story-bar-track" aria-hidden="true">
                <span class="story-bar-fill" style="--bar-pct: 34.2%;"></span>
              </div>
              <span class="story-bar-val">34,2 %</span>
            </li>
            <li class="story-bar-row story-bar-row--renew">
              <div class="story-bar-label-col">
                <span class="story-bar-name">Солнечная фотовольтаика (PV)</span>
                <span class="story-bar-sub">Дневной пик и нулевая выработка ночью</span>
              </div>
              <div class="story-bar-track" aria-hidden="true">
                <span class="story-bar-fill" style="--bar-pct: 24.4%;"></span>
              </div>
              <span class="story-bar-val">24,4 %</span>
            </li>
          </ul>
          <p class="story-chart-note">Солнечные и ветровые станции дают самую дешёвую энергию в благоприятный час, но не закрывают многодневные безветренные паузы и зимние вечера. Для выравнивания системы гигаватт погодозависимых ВИЭ требует либо газовой подстраховки, либо мощного базового фундамента из ГЭС и АЭС.</p>
        </div>

        <div class="story-media-grid">
          <figure class="story-media-card">
            <div class="story-media-photo">
              ${renderZoomImg({
                src: 'img/why/grid_substation.jpg',
                alt: 'Открытое распределительное устройство высоковольтной электрической подстанции и опоры ЛЭП зимой',
                zoomCaption: 'Открытое распределительное устройство высоковольтной подстанции (Даугавпилс, Черепово, CC BY 3.0).',
                imgClass: 'story-media-img',
                width: 640,
                height: 426
              })}
            </div>
            <figcaption class="story-media-body">
              <span class="story-media-caption">Магистральная сеть · 330–750 кВ</span>
              <h3 class="story-card-title">Выдача мощности и инерция сети</h3>
              <p class="story-card-text">Магистральные ЛЭП рассчитываются под предсказуемый суточный переток. АЭС удерживает номинал и вращательный момент роторов в те часы, когда пики солнца и ветра проседают.</p>
            </figcaption>
          </figure>
          <figure class="story-media-card">
            <div class="story-media-photo">
              ${renderZoomImg({
                src: 'img/why/winter_npp_grid.jpg',
                alt: 'Билибинская атомная электростанция в окружении заснеженных сопок Чукотки в апреле',
                zoomCaption: 'Билибинская АЭС среди заснеженных сопок Чукотки, апрель 2016 г. (Maxinvestigator, CC BY-SA 4.0).',
                imgClass: 'story-media-img',
                width: 640,
                height: 480
              })}
            </div>
            <figcaption class="story-media-body">
              <span class="story-media-caption">Заполярный узел · Билибино</span>
              <h3 class="story-card-title">Зимний пик без завоза мазута</h3>
              <p class="story-card-text">Билибинская АЭС десятилетиями снабжала электричеством и теплом изолированный горнопромышленный район Чукотки при морозах ниже –40&nbsp;°C без зависимости от северного завоза угля.</p>
            </figcaption>
          </figure>
        </div>
      </section>

      <section class="story-chapter" id="why-ch3">
        <div class="story-ch-head">
          <span class="story-ch-kicker">Глава 03 · Климат и землепользование</span>
          <h2 class="story-ch-title">Углеродный след и площадь отчуждаемой земли</h2>
        </div>

        <div class="story-prose-stack">
          <p class="story-prose story-dropcap">На градирнях АЭС поднимается обычный водяной пар из третьего контура охлаждения — парниковых газов при самом делении урана нет. Полный углеродный след (LCA) всё равно не равен нулю: сюда закладываются добыча и обогащение урана, производство бетона и стали при стройке, транспортировка топлива и будущий вывод блока из эксплуатации.</p>
          <p class="story-prose">Даже с учётом всей этой цепочки атомная энергетика стоит в одном ряду с ветром как один из самых низкоуглеродных источников электроэнергии. По сводке Межправительственной группы экспертов по изменению климата (IPCC AR5) медианные выбросы АЭС составляют 12&nbsp;г CO₂-экв/кВт·ч против 490&nbsp;г у парогазовых ТЭС и 820&nbsp;г у угольной генерации. Более свежая оценка Европейской экономической комиссии ООН (UNECE, 2021) на современных технологиях даёт для АЭС ещё ниже — 5,1–6,4&nbsp;г CO₂-экв/кВт·ч.</p>
        </div>

        <div class="story-chart-card">
          <div class="story-chart-head">
            <h3 class="story-chart-title">Полный углеродный след жизненного цикла (IPCC AR5, медианы)</h3>
            <span class="story-chart-unit">г CO₂-экв на 1 кВт·ч</span>
          </div>
          <ul class="story-bar-list">
            <li class="story-bar-row story-bar-row--fossil">
              <div class="story-bar-label-col">
                <span class="story-bar-name">Угольная генерация</span>
                <span class="story-bar-sub">IPCC: 740–910 · UNECE 2021: 751–1095</span>
              </div>
              <div class="story-bar-track" aria-hidden="true">
                <span class="story-bar-fill" style="--bar-pct: 100%;"></span>
              </div>
              <span class="story-bar-val">820 г</span>
            </li>
            <li class="story-bar-row story-bar-row--fossil">
              <div class="story-bar-label-col">
                <span class="story-bar-name">Природный газ (ПГУ / NGCC)</span>
                <span class="story-bar-sub">IPCC: 410–650 · UNECE 2021: 403–513</span>
              </div>
              <div class="story-bar-track" aria-hidden="true">
                <span class="story-bar-fill" style="--bar-pct: 59.8%;"></span>
              </div>
              <span class="story-bar-val">490 г</span>
            </li>
            <li class="story-bar-row story-bar-row--renew">
              <div class="story-bar-label-col">
                <span class="story-bar-name">Солнечная промышленная (PV)</span>
                <span class="story-bar-sub">IPCC: 18–180 · UNECE 2021: 36,7</span>
              </div>
              <div class="story-bar-track" aria-hidden="true">
                <span class="story-bar-fill" style="--bar-pct: 5.5%;"></span>
              </div>
              <span class="story-bar-val">45 г</span>
            </li>
            <li class="story-bar-row story-bar-row--accent">
              <div class="story-bar-label-col">
                <span class="story-bar-name">Атомная энергетика (АЭС)</span>
                <span class="story-bar-sub">IPCC: 3,7–110 · UNECE 2021: 5,1–6,4</span>
              </div>
              <div class="story-bar-track" aria-hidden="true">
                <span class="story-bar-fill" style="--bar-pct: 1.5%;"></span>
              </div>
              <span class="story-bar-val">12 г</span>
            </li>
            <li class="story-bar-row story-bar-row--renew">
              <div class="story-bar-label-col">
                <span class="story-bar-name">Ветер на суше</span>
                <span class="story-bar-sub">IPCC: 7,0–56 · UNECE 2021: 12,4 (шельф 14,2)</span>
              </div>
              <div class="story-bar-track" aria-hidden="true">
                <span class="story-bar-fill" style="--bar-pct: 1.3%;"></span>
              </div>
              <span class="story-bar-val">11 г</span>
            </li>
          </ul>
          <p class="story-chart-note">Шкала линейная относительно 820&nbsp;г CO₂-экв/кВт·ч: по объёму выбросов на единицу выработанной энергии АЭС и ветропарки уступают углю почти в 70&nbsp;раз, а парогазовым станциям — примерно в 40&nbsp;раз.</p>
        </div>

        <div class="story-band-box">
          <h3 class="story-card-title">Сколько территории занимает один мегаватт-час</h3>
          <p class="story-card-text">Неочевидный плюс концентрации энергии в активной зоне — минимальное изъятие земли у природы и сельского хозяйства. В докладе UNECE (2021) прямое землепользование атомной станции с учётом полного цикла оценено в <strong>0,3&nbsp;м²/МВт·ч</strong> — в 40–60&nbsp;раз меньше, чем у промышленных наземных солнечных полей (<strong>12,6&nbsp;м²/МВт·ч</strong> для тонкоплёночных панелей CdTe и <strong>19,2&nbsp;м²/МВт·ч</strong> для кремниевых).</p>
          <p class="story-card-text">Для ветропарков в сводке UNECE единого глобального среднего нет: общая площадь разброса башен велика из-за аэродинамических расстояний между турбинами, однако землю между мачтами можно спокойно отдавать под пастбища и пашни. Площадка же четырёхблочной АЭС мощностью почти 5&nbsp;ГВт компактно умещается в пределах нескольких квадратных километров промышленной зоны.</p>
        </div>
      </section>

      <section class="story-chapter" id="why-ch4">
        <div class="story-ch-head">
          <span class="story-ch-kicker">Глава 04 · 2024–2035 гг.</span>
          <h2 class="story-ch-title">Дата-центры ИИ, мировая стройка и Казахстан</h2>
        </div>

        <div class="story-prose-stack">
          <p class="story-prose story-dropcap">В 2020-е годы к классической индустрии и электрификации транспорта добавился новый крупный потребитель базовой мощности — центры обработки данных и кластеры обучения ИИ. По оценке Международного энергетического агентства (IEA, 2025–2026), в 2025 году дата-центры мира потребили около 485&nbsp;ТВт·ч электроэнергии (~1,5&nbsp;% глобального спроса), причём к 2030 году эта цифра должна удвоиться примерно до 950&nbsp;ТВт·ч (~3&nbsp;% мирового потребления). Узкий сегмент ИИ-вычислений за один 2025 год вырос почти на 50&nbsp;% и к 2030 году может утроиться — а серверному кластеру на сотни мегаватт питание нужно 24 часа в сутки без погодных провалов.</p>
          <p class="story-prose">Одновременно на климатическом саммите COP28 и в последующих присоединениях к нему уже 38 стран поддержали цель утроить мировые мощности атомной энергетики к 2050 году. По данным базы МАГАТЭ PRIS (2026), в мире действует 419 реакторов в 31 стране (~381&nbsp;ГВт нетто), а ещё около 76–79 энергоблоков суммарной мощностью ~78–80&nbsp;ГВт строятся в 16–17 странах — от серийных гигаваттных ВВЭР-1200 и HPR1000 до плавучих и наземных малых модульных станций (ММР).</p>
          <p class="story-prose">К строительству готовится и Казахстан — крупнейший в мире производитель природного урана, который до сих пор не имел коммерческой АЭС. На общенациональном референдуме 6 октября 2024 года проект поддержали 71,12&nbsp;% голосовавших при явке 63,66&nbsp;%. Площадкой выбран посёлок Улькен на юго-западном берегу озера Балхаш; в 2025 году лидером международного консорциума для первой станции (~2,4&nbsp;ГВт, два блока) был определён «Росатом», с августа 2025 года на берегу идут инженерно-геологические изыскания, выход на полномасштабное строительство намечен с 2027 года, а пуск первого блока ориентировочно планируется на 2034–2035 годы — при параллельной проработке второй АЭС с китайской CNNC в рамках долгосрочной стратегии не менее трёх станций к 2050 году.</p>
        </div>

        <div class="story-media-grid">
          <figure class="story-media-card">
            <div class="story-media-photo">
              ${renderZoomImg({
                src: 'img/why/datacenter_ai.jpg',
                alt: 'Ряды высокоплотных серверных стоек внутри современного центра обработки данных',
                zoomCaption: 'Машинный зал современного центра обработки данных (BalticServers, CC BY-SA 3.0).',
                imgClass: 'story-media-img',
                width: 640,
                height: 425
              })}
            </div>
            <figcaption class="story-media-body">
              <span class="story-media-caption">IEA 2025–2030 · Новый спрос</span>
              <h3 class="story-card-title">Кластеры ИИ и ЦОД на 24/7</h3>
              <p class="story-card-text">Мировые дата-центры вышли на ~485&nbsp;ТВт·ч в 2025&nbsp;г. и идут к ~950&nbsp;ТВт·ч к 2030&nbsp;г. (IEA) — для питания гигаваттных вычислительных кампусов нужна круглосуточная генерация.</p>
            </figcaption>
          </figure>
          <figure class="story-media-card">
            <div class="story-media-photo">
              ${renderZoomImg({
                src: 'img/why/akkuyu_build.jpg',
                alt: 'Строительная площадка четырёхблочной АЭС Аккую на побережье Средиземного моря в Турции',
                zoomCaption: 'Строительство четырёх энергоблоков ВВЭР-1200 на АЭС «Аккую», Турция (АО «Аккую Нуклеар», CC BY 4.0).',
                imgClass: 'story-media-img',
                width: 640,
                height: 434
              })}
            </div>
            <figcaption class="story-media-body">
              <span class="story-media-caption">Турция · 4 × ВВЭР-1200 (В-509)</span>
              <h3 class="story-card-title">Серийная стройка на АЭС «Аккую»</h3>
              <p class="story-card-text">Крупнейшая в мире одновременная стройка четырёх блоков поколения 3+ на одной площадке для первой атомной электростанции Турции.</p>
            </figcaption>
          </figure>
          <figure class="story-media-card">
            <div class="story-media-photo">
              ${renderZoomImg({
                src: 'img/why/lomonosov_smr.jpg',
                alt: 'Плавучая атомная теплоэлектростанция Академик Ломоносов с буксирами перед отправкой в Арктику',
                zoomCaption: 'ПАТЭС «Академик Ломоносов» на базе двух реакторов КЛТ-40С (Grumbler eburg, CC BY-SA 4.0).',
                imgClass: 'story-media-img',
                width: 640,
                height: 332
              })}
            </div>
            <figcaption class="story-media-body">
              <span class="story-media-caption">Арктика · Малые модульные реакторы</span>
              <h3 class="story-card-title">ПАТЭС «Академик Ломоносов» и ММР</h3>
              <p class="story-card-text">Действующая плавучая станция в Певеке, модульный ACP100 (Китай) и наземные проекты РИТМ-200Н открывают атом для удалённых и промышленных узлов.</p>
            </figcaption>
          </figure>
          <figure class="story-media-card">
            <div class="story-media-photo">
              ${renderZoomImg({
                src: 'img/why/balkhash_site.jpg',
                alt: 'Скалистый берег озера Балхаш в районе села Мынарал неподалёку от площадки Улькен',
                zoomCaption: 'Западное побережье озера Балхаш у села Мынарал (CC0). Недалеко расположена площадка Улькен первой АЭС Казахстана.',
                imgClass: 'story-media-img',
                width: 640,
                height: 360
              })}
            </div>
            <figcaption class="story-media-body">
              <span class="story-media-caption">Казахстан · Референдум 71,12 % · Улькен</span>
              <h3 class="story-card-title">Площадка на озере Балхаш</h3>
              <p class="story-card-text">С августа 2025&nbsp;г. на берегу Балхаша идут изыскания под консорциум с «Росатомом» (~2,4&nbsp;ГВт); полномасштабная стройка — с 2027&nbsp;г., первый блок — ориентировочно в 2034–2035&nbsp;гг.</p>
            </figcaption>
          </figure>
        </div>

        <div class="story-table-wrap" tabindex="0" role="region" aria-labelledby="why-build-table-cap">
          <table class="story-table">
            <caption id="why-build-table-cap">Ключевые программы строительства новых атомных энергоблоков (IAEA PRIS / национальные программы, 2025–2026)</caption>
            <thead>
              <tr>
                <th scope="col">Страна</th>
                <th scope="col">Масштаб / статус</th>
                <th scope="col">Ключевые проекты и реакторы</th>
                <th scope="col">Профиль программы</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><strong>Китай</strong></td>
                <td>~35 блоков в стройке</td>
                <td>HPR1000 (Hualong One), CAP1000, малый модульный ACP100 (Linglong One)</td>
                <td>Крупнейшая в мире серийная программа строительства, опора на собственные стандарты и цепочку поставок.</td>
              </tr>
              <tr>
                <td><strong>Россия</strong></td>
                <td>Активное сооружение + экспорт</td>
                <td>ВВЭР-ТОИ (Курская АЭС-2), БРЕСТ-ОД-300, плавучие и наземные ММР РИТМ-200Н</td>
                <td>Лидер по зарубежному портфелю заказов; параллельное развитие ВВЭР-1200, замкнутого цикла и ММР.</td>
              </tr>
              <tr>
                <td><strong>Индия</strong></td>
                <td>6–8 блоков в стройке</td>
                <td>Отечественные PHWR-700, ВВЭР-1000 на площадке АЭС «Куданкулам»</td>
                <td>Масштабирование собственной серии тяжёловодных блоков и международная кооперация.</td>
              </tr>
              <tr>
                <td><strong>Турция и Египет</strong></td>
                <td>По 4 блока в стройке</td>
                <td>АЭС «Аккую» (ВВЭР-1200 В-509), АЭС «Эль-Дабаа» (4×ВВЭР-1200)</td>
                <td>Первые атомные станции в истории обеих стран по контрактам серийного сооружения.</td>
              </tr>
              <tr>
                <td><strong>Казахстан</strong></td>
                <td>Изыскания с VIII.2025</td>
                <td>Площадка Улькен (оз. Балхаш), консорциум с «Росатомом» (~2,4&nbsp;ГВт); план 2-й АЭС (CNNC)</td>
                <td>Старт полномасштабной стройки с 2027&nbsp;г., ввод первого блока ориентировочно в 2034–2035&nbsp;гг.</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section class="story-chapter" id="why-ch5">
        <div class="story-ch-head">
          <span class="story-ch-kicker">Глава 05 · Честные ограничения</span>
          <h2 class="story-ch-title">Цена, отходы и реальные барьеры</h2>
        </div>

        <div class="story-prose-stack">
          <p class="story-prose story-dropcap">Называть атомную энергетику идеальной было бы нечестно. Главные барьеры на пути новых АЭС сегодня лежат даже не в физике активной зоны, а в экономике капитала, длительности лицензирования, политике обращения с отработанным топливом и умении сохранять серийную культуру строительства между редкими проектами.</p>
          <p class="story-prose">Прежде чем выбирать технологический путь, инженеры и энергопланировщики взвешивают четыре реальных ограничения отрасли — ниже разобрано, как с каждым из них работают современные проекты поколения 3+ и 4.</p>
        </div>

        <div class="story-media-grid">
          <figure class="story-media-card">
            <div class="story-media-photo">
              ${renderZoomImg({
                src: 'img/why/dry_casks.jpg',
                alt: 'Ряд вертикальных бетонно-стальных контейнеров сухого хранения ОЯТ и перегрузочный кран',
                zoomCaption: 'Контейнеры сухого хранения отработанного ядерного топлива на бетонной площадке (US NRC / Sandia, CC BY 2.0).',
                imgClass: 'story-media-img',
                width: 640,
                height: 480
              })}
            </div>
            <figcaption class="story-media-body">
              <span class="story-media-caption">Временная изоляция · США / Мир</span>
              <h3 class="story-card-title">Сухое контейнерное хранение ОЯТ</h3>
              <p class="story-card-text">Пассивное воздушное охлаждение отработавших сборок в герметичных стальных пеналах внутри массивной бетонной защиты без движущихся частей.</p>
            </figcaption>
          </figure>
          <figure class="story-media-card">
            <div class="story-media-photo">
              ${renderZoomImg({
                src: 'img/why/onkalo_repo.jpg',
                alt: 'Глубокий подземный тоннель в гранитной скале геологического хранилища Онкало в Финляндии',
                zoomCaption: 'Подземная выработка в гранитном массиве финского хранилища Онкало на глубине более 400 м (Kallerna, CC BY-SA 4.0).',
                imgClass: 'story-media-img',
                width: 640,
                height: 401
              })}
            </div>
            <figcaption class="story-media-body">
              <span class="story-media-caption">Олкилуото, Финляндия · 400–430 м</span>
              <h3 class="story-card-title">Геологическое хранилище «Онкало»</h3>
              <p class="story-card-text">Первый в мире промышленный подземный комплекс окончательной изоляции ОЯТ в кристаллических породах гранитного щита (Posiva).</p>
            </figcaption>
          </figure>
        </div>

        <div class="story-accordion" aria-label="Ключевые ограничения атомной энергетики и инженерные ответы">
          <details class="story-acc-item" open>
            <summary class="story-acc-summary">
              <span class="story-acc-title">Капитальные затраты и срывы сроков в единичных стройках</span>
              <span class="story-acc-tag">Экономика стройки</span>
            </summary>
            <div class="story-acc-body">
              <p>У АЭС высокая доля стартового капитала (<code>CAPEX</code>) в цене киловатт-часа: бетон, защитная оболочка, турбинное оборудование и многолетняя стройка оплачиваются до первого пуска, тогда как стоимость самого уранового топлива в себестоимости невелика.</p>
              <p>В странах, потерявших темп непрерывной стройки (например, первые новые блоки FOAK в Европе и США), стоимость и сроки кратно вырастали из-за доработки проектов на площадке и нехватки опытных сварщиков и монтажников. Серийное строительство на отработанных чертежах (Китай, Южная Корея, серийные площадки ВВЭР-1200) удерживает сроки в 5–7 лет и делает проценты по кредиту главным рычагом удешевления киловатт-часа.</p>
            </div>
          </details>

          <details class="story-acc-item">
            <summary class="story-acc-summary">
              <span class="story-acc-title">Отработанное ядерное топливо (ОЯТ) и радиоактивные отходы</span>
              <span class="story-acc-tag">Ядерный цикл</span>
            </summary>
            <div class="story-acc-body">
              <p>В отличие от золы и дыма тепловых станций, весь объём высокоактивного ОЯТ компактно изолирован в герметичных металлических чехлах. После 3–5 лет выдержки в приреакторном бассейне сборки переносят в пассивные сухие железобетонные контейнеры без движущихся частей и внешнего питания.</p>
              <p>Для окончательного решения существуют два промышленных пути: либо глубокое геологическое захоронение — как в финском комплексе «Онкало» (Posiva) с основными туннелями на глубине 400–430&nbsp;м в древнем гранитном щите (скважины 8,4&nbsp;м под медные капсулы, общая глубина комплекса ~450–455&nbsp;м), — либо радиохимическая переработка и возврат урана и плутония в замкнутый цикл через реакторы на быстрых нейтронах.</p>
            </div>
          </details>

          <details class="story-acc-item">
            <summary class="story-acc-summary">
              <span class="story-acc-title">Радиационная безопасность и общественное доверие</span>
              <span class="story-acc-tag">Поколение 3+</span>
            </summary>
            <div class="story-acc-body">
              <p>Аварии в Три-Майл-Айленде, Чернобыле и Фукусиме на десятилетия закрепили страх перед потерей теплоотвода и выходом активности. Современные проекты поколения 3+ (включая ВВЭР-1200 проекта В-491) проектируются под тяжёлые запроектные сценарии с полным длительным обесточиванием станции.</p>
              <p>Четыре независимых канала активных систем дополнены пассивными контурами, работающими на физике гравитации, давления и естественной конвекции (гидроёмкости САОЗ, система пассивного отвода тепла от парогенераторов, двухслойная железобетонная защитная оболочка и устройство локализации расплава под корпусом реактора).</p>
            </div>
          </details>

          <details class="story-acc-item">
            <summary class="story-acc-summary">
              <span class="story-acc-title">Запасы урана, водное охлаждение и тёплый климат</span>
              <span class="story-acc-tag">Ресурсы и экология</span>
            </summary>
            <div class="story-acc-body">
              <p>По оценкам двухгодичной «Красной книги» МАГАТЭ и АЯЭ ОЭСР (IAEA/NEA Red Book), разведанных традиционных ресурсов урана в мире (свыше 8&nbsp;млн тонн в категории до $260/кгU; ведущие страны по запасам — Австралия, Казахстан и Канада) при нынешнем темпе потребления хватает не менее чем на 85–100+ лет даже в открытом топливном цикле. Замкнутый цикл с быстрыми реакторами расширяет сырьевую базу на тысячи лет.</p>
              <p>Другое практическое ограничение — отвод сбросного тепла конденсатора (примерно двух третей тепловой мощности блока). У открытых морей и полноводных рек используется прямоток или градирни, а на засушливых и континентальных площадках вроде Балхаша инженерные изыскания заранее проверяют водный баланс, температуру воды в летний пик и схему оборотного охлаждения с градирнями.</p>
            </div>
          </details>
        </div>

        <div class="story-sources">
          <h3 class="story-card-title">Источники и верификация данных</h3>
          <ul class="story-sources-list">
            <li><strong>IPCC AR5 (WGIII, Annex III)</strong> — медианные значения полного углеродного следа технологий генерации (г&nbsp;CO₂-экв/кВт·ч).</li>
            <li><strong>UNECE (2021)</strong> — оценка жизненного цикла электроэнергии: выбросы 5,1–6,4&nbsp;г CO₂-экв/кВт·ч и землепользование 0,3&nbsp;м²/МВт·ч для АЭС против СЭС.</li>
            <li><strong>US EIA (2025) и IAEA PRIS (2026)</strong> — статистика КИУМ по парку электростанций США (91,1&nbsp;%), глобальный КИУМ АЭС (~81&nbsp;%), число действующих (419) и строящихся (~76–79) реакторов.</li>
            <li><strong>IEA (2025–2026), WNA и IAEA/NEA Red Book</strong> — прогнозы электропотребления дата-центров ИИ (~485 → ~950&nbsp;ТВт·ч к 2030&nbsp;г.), эквиваленты таблетки UO₂ и оценка запасов урана (85–100+ лет).</li>
            <li><strong>Официальные материалы по Казахстану и Финляндии (Posiva)</strong> — итоги референдума 06.10.2024 (71,12&nbsp;%), площадка Улькен и начало изысканий 08.2025; геометрия туннелей хранилища «Онкало» (400–430&nbsp;м).</li>
            <li><strong>Проектные материалы ВВЭР-1200 ([КН])</strong> — загрузка активной зоны 163 ТВС-2М и архитектура пассивных систем безопасности поколения 3+.</li>
          </ul>
        </div>
      </section>
    `,
    nextStory: {
      key: 'basics',
      kicker: 'Следующий шаг · Раздел 01',
      title: 'Как устроен реактор и электростанция — с самого нуля',
      lead: 'От тепловыделяющих таблеток к парогенератору, турбине, градирне и трём независимым контурам: понятный мост к физике деления и 3D-симулятору.'
    }
  });
})();
