// =============================================================================
// ReactorLab — журнальные хроники («Истории») и страница «О проекте»
// Маршруты:
//   - history        (История атома: фундаментальная наука, архивные фото)
//   - peaceful-atom  (История мирного атома: АЭС, ВВЭР, флот, медицина, космос)
//   - about          (О проекте ReactorLab — спокойная заметка, ссылка в подвале)
//   - site-history   (алиас на about, чтобы старые закладки не давали 404)
// =============================================================================
(function () {
  'use strict';

  function esc(s) {
    return String(s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  // Кнопка-обёртка архивных снимков для открытия в нативном <dialog>-лайтбоксе
  function renderZoomImg(cfg) {
    const cls = ['story-zoom-btn', cfg.btnClass || ''].filter(Boolean).join(' ');
    const imgCls = cfg.imgClass || '';
    const styleAttr = cfg.imgStyle ? ` style="${esc(cfg.imgStyle)}"` : '';
    const wAttr = cfg.width ? ` width="${cfg.width}"` : '';
    const hAttr = cfg.height ? ` height="${cfg.height}"` : '';
    const wideAttr = cfg.wide ? ' data-zoom-wide="1"' : '';
    const zoomCaption = cfg.zoomCaption || cfg.alt;
    return `
      <button
        type="button"
        class="${cls}"
        data-story-zoom
        data-zoom-src="${esc(cfg.src)}"
        data-zoom-alt="${esc(cfg.alt)}"
        data-zoom-caption="${esc(zoomCaption)}"${wideAttr}
        aria-label="Увеличить изображение: ${esc(cfg.alt)}"
      >
        <img src="${esc(cfg.src)}" alt="${esc(cfg.alt)}" class="${esc(imgCls)}"${styleAttr}${wAttr}${hAttr}>
        <span class="story-zoom-badge" aria-hidden="true">Увеличить</span>
      </button>`;
  }

  // --- Интерактивный музейный экспонат для «Шести образов атома» (реальные фото/гравюры) ---

  function renderExhibitTabsWidget(groupId, ariaLabel, items) {
    const tabsHtml = items.map((item, idx) => `
      <button
        type="button"
        class="story-tab"
        role="tab"
        id="st-tab-${esc(groupId)}-${esc(item.id)}"
        aria-selected="${idx === 0 ? 'true' : 'false'}"
        tabindex="${idx === 0 ? '0' : '-1'}"
        data-story-tab-group="${esc(groupId)}"
        data-story-tab-target="st-panel-${esc(groupId)}-${esc(item.id)}"
      >${esc(item.tab)}</button>`).join('');

    const panelsHtml = items.map((item, idx) => {
      const stageTheme = item.stageTheme || 'dark';
      const imgClass = item.fit === 'contain' ? 'story-exhibit-img story-exhibit-img--contain' : 'story-exhibit-img';
      const imgStyle = item.pos ? `object-position: ${item.pos};` : '';
      return `
        <div
          role="tabpanel"
          id="st-panel-${esc(groupId)}-${esc(item.id)}"
          aria-labelledby="st-tab-${esc(groupId)}-${esc(item.id)}"
          tabindex="${idx === 0 ? '0' : '-1'}"
          ${idx === 0 ? '' : 'hidden="until-found"'}
        >
          <div class="story-exhibit-card">
            <figure class="story-exhibit-figure">
              <div class="story-exhibit-stage story-exhibit-stage--${esc(stageTheme)}">
                ${renderZoomImg({
                  src: item.img,
                  alt: item.alt,
                  zoomCaption: item.caption,
                  imgClass,
                  imgStyle,
                  width: 640,
                  height: 480
                })}
              </div>
              <figcaption class="story-exhibit-cap">${esc(item.caption)}</figcaption>
            </figure>
            <div class="story-exhibit-copy">
              <div class="story-exhibit-meta">
                <span class="story-exhibit-year">${esc(item.year)}</span>
                <span class="story-exhibit-author">${esc(item.author)}</span>
              </div>
              <h3 class="story-exhibit-title">${esc(item.title)}</h3>
              ${item.paragraphs.map(p => `<p class="story-exhibit-p">${p}</p>`).join('')}
              <p class="story-exhibit-ref"><strong>${esc(item.refLabel)}:</strong> ${esc(item.refText)}</p>
            </div>
          </div>
        </div>`;
    }).join('');

    return `
      <div class="story-tabs-box" data-story-tabs="${esc(groupId)}">
        <div class="story-tablist" role="tablist" aria-label="${esc(ariaLabel)}">${tabsHtml}</div>
        <div class="story-tab-panels">${panelsHtml}</div>
        <div class="story-tab-pager">
          <button type="button" class="story-tab-pager-btn" data-story-tab-prev disabled>← Назад</button>
          <span class="story-tab-counter" data-story-tab-counter>1 / ${items.length}</span>
          <button type="button" class="story-tab-pager-btn" data-story-tab-next${items.length > 1 ? '' : ' disabled'}>Далее →</button>
        </div>
      </div>`;
  }

  // --- Данные хроник ---

  const STORIES = {
    history: {
      rubric: 'Хроника 01 / 02 · Фундаментальная физика',
      kicker: 'V в. до н. э. — 2012 · Фундаментальная наука',
      title: 'История атома: от догадки Демокрита до кварков',
      lead: 'Как за две с половиной тысячи лет догадка о неделимой частице превратилась в точную науку о ядре, квантовых полях и элементарных частицах. Реальные эксперименты, портреты первооткрывателей и архивные снимки.',
      heroVisual: {
        type: 'photo',
        src: 'img/history/solvay_1927.jpg',
        alt: 'Участники Пятого Сольвеевского конгресса в Брюсселе, 1927 год',
        caption: 'Пятый Сольвеевский конгресс, Брюссель, октябрь 1927 г. На одном снимке — Альберт Эйнштейн, Мария Кюри, Нильс Бор, Макс Планк, Эрвин Шрёдингер, Вернер Гейзенберг, Поль Дирак и Вольфганг Паули. Общественное достояние.'
      },
      chapters: [
        { id: 'at-ch1', nav: '01 · От философии к весу' },
        { id: 'at-ch2', nav: '02 · Шесть образов атома' },
        { id: 'at-ch3', nav: '03 · Взлом ядра (1896–1938)' },
        { id: 'at-ch4', nav: '04 · Цепная реакция (1942–1946)' },
        { id: 'at-ch5', nav: '05 · Кварки и БАК' }
      ],
      renderBody: () => {
        const founders = [
          {
            name: 'Демокрит',
            dates: 'ок. 460–370 до н. э.',
            img: 'img/history/democritus.jpg',
            pos: 'center 15%',
            alt: 'Античный мраморный бюст Демокрита',
            caption: 'Античный бюст Демокрита из собрания Национального археологического музея Неаполя (общественное достояние).',
            role: 'Предположил, что вещество нельзя делить бесконечно — в пределе остаётся неделимая частица atomos.'
          },
          {
            name: 'Джон Дальтон',
            dates: '1766–1844',
            img: 'img/history/dalton.jpg',
            pos: 'center 15%',
            alt: 'Портрет Джона Дальтона работы Чарльза Тёрнера',
            caption: 'Джон Дальтон. Портрет работы Чарльза Тёрнера (общественное достояние).',
            role: 'Составил первую таблицу относительных атомных весов (1808) и объяснил кратные пропорции в химии.'
          },
          {
            name: 'Дмитрий Менделеев',
            dates: '1834–1907',
            img: 'img/history/mendeleev.jpg',
            pos: 'center 14%',
            alt: 'Фотопортрет Дмитрия Ивановича Менделеева',
            caption: 'Дмитрий Иванович Менделеев в рабочем кабинете, 1897 г. (общественное достояние).',
            role: 'Сформулировал Периодический закон (6 марта 1869 г.) и точно предсказал свойства ещё не открытых галлия, скандия и германия.'
          }
        ];

        const atomModels = [
          {
            id: 'dalton',
            tab: '1808 · Дальтон',
            year: '1808',
            author: 'Джон Дальтон',
            title: 'Неделимый шар и таблица атомных весов',
            img: 'img/history/dalton_1808_plate.jpg',
            alt: 'Оригинальная таблица символов элементов из книги Джона Дальтона 1808 года',
            caption: 'Оригинальный лист атомных символов из трактата Дж. Дальтона «A New System of Chemical Philosophy» (1808). Общественное достояние.',
            fit: 'contain',
            stageTheme: 'paper',
            paragraphs: [
              'Дальтон описал атом как твёрдый, неделимый шар с постоянной массой для каждого химического элемента. Приняв массу атома водорода за единицу, он показал, почему в химических реакциях вещества соединяются в простых целочисленных отношениях.',
              'Почти столетие эта картина верой и правдой служила химии, пока в конце XIX века опыты с электрическими разрядами в газах и оптическими спектрами не показали: внутри атома скрыты заряженные частицы и сложная структура.'
            ],
            refLabel: 'Опорная работа',
            refText: 'J. Dalton, «A New System of Chemical Philosophy», Манчестер, 1808.'
          },
          {
            id: 'thomson',
            tab: '1904 · Томсон',
            year: '1904',
            author: 'Джозеф Джон Томсон',
            title: 'Электроны в положительной сфере',
            img: 'img/history/thomson_crt.jpg',
            alt: 'Джозеф Джон Томсон за установкой с катодно-лучевой трубкой',
            caption: 'Дж. Дж. Томсон с катодно-лучевой трубкой в Кавендишской лаборатории (CC BY-SA 2.0).',
            fit: 'cover',
            stageTheme: 'dark',
            pos: 'center 25%',
            paragraphs: [
              'В 1897 году в опытах с катодными лучами Томсон открыл электрон — первую субатомную частицу, почти в две тысячи раз легче атома водорода. Стало ясно, что атом не монолитен: если из него вылетают отрицательные заряды, внутри должен быть и компенсирующий положительный заряд.',
              'В 1904 году Томсон предположил, что положительный заряд равномерно «размазан» по объёму атома, а лёгкие электроны распределены внутри него. Всего через пять лет опыты с золотой фольгой опровергли эту равномерность.'
            ],
            refLabel: 'Ключевой эксперимент',
            refText: 'Измерение отношения заряда к массе (e/m) катодных лучей, Кембридж, 1897.'
          },
          {
            id: 'rutherford',
            tab: '1911 · Резерфорд',
            year: '1911',
            author: 'Эрнест Резерфорд',
            title: 'Ядерная (планетарная) модель',
            img: 'img/history/rutherford_lab.jpg',
            alt: 'Лаборатория Эрнеста Резерфорда начала XX века',
            caption: 'Лаборатория Эрнеста Резерфорда в начале XX века (архив, CC BY-SA 2.0).',
            fit: 'cover',
            stageTheme: 'dark',
            pos: 'center center',
            paragraphs: [
              'Под руководством Резерфорда Ханс Гейгер и Эрнест Марсден направили пучок альфа-частиц на тончайшую золотую фольгу. Подавляющее большинство частиц пролетело насквозь, но редкие экземпляры (примерно одна из восьми тысяч) отскакивали почти в обратном направлении.',
              'Единственное объяснение заключалось в том, что почти вся масса атома и весь положительный заряд сжаты в крошечном плотном ядре. Однако классическая электродинамика немедленно привела модель в тупик: вращающийся с ускорением электрон должен за доли наносекунды излучить всю энергию и рухнуть на ядро.'
            ],
            refLabel: 'Ключевой эксперимент',
            refText: 'Рассеяние альфа-частиц на золотой фольге (Гейгер и Марсден, Манчестер, 1909–1911).'
          },
          {
            id: 'bohr',
            tab: '1913 · Бор',
            year: '1913',
            author: 'Нильс Бор',
            title: 'Квантовые стационарные орбиты',
            img: 'img/history/bohr.jpg',
            alt: 'Портрет Нильса Бора',
            caption: 'Нильс Бор, лауреат Нобелевской премии по физике 1922 года (общественное достояние).',
            fit: 'contain',
            stageTheme: 'dark',
            pos: 'center 15%',
            paragraphs: [
              'В 1913 году датский физик Нильс Бор соединил ядерную модель Резерфорда с идеей квантов Планка и Эйнштейна. Он постулировал, что электрон может двигаться лишь по строго разрешённым стационарным орбитам, не излучая энергии, а фотон с энергией <em>hν</em> испускается или поглощается только при скачке с одного уровня на другой.',
              'Модель с поразительной точностью воспроизвела спектр атома водорода и объяснила формулу Бальмера, но спасовала перед многоэлектронными атомами, интенсивностью спектральных линий и природой химической связи.'
            ],
            refLabel: 'Опорная работа',
            refText: 'N. Bohr, «On the Constitution of Atoms and Molecules», Philosophical Magazine, 1913.'
          },
          {
            id: 'schrodinger',
            tab: '1926 · Шрёдингер',
            year: '1926',
            author: 'Эрвин Шрёдингер и Вернер Гейзенберг',
            title: 'Квантовая механика и электронные орбитали',
            img: 'img/history/hydrogen_orbitals.png',
            alt: 'Рассчитанные распределения вероятности электрона в атоме водорода',
            caption: 'Сечения плотности вероятности |ψ|² для состояний электрона в атоме водорода (квантовые числа n, l, m). Общественное достояние.',
            fit: 'contain',
            stageTheme: 'black',
            paragraphs: [
              'В 1925–1926 годах Вернер Гейзенберг (матричная механика) и Эрвин Шрёдингер (волновое уравнение) отказались от самого понятия классической траектории электрона. Состояние частицы в атоме описывается волновой функцией <em>ψ</em>, а величина <em>|ψ|²</em> задаёт плотность вероятности обнаружить электрон в данной точке пространства.',
              'Вместо плоских колец возникли объёмные орбитали разной симметрии — они естественно объяснили всю структуру таблицы Менделеева, направленность химических связей и спектры сложных атомов.'
            ],
            refLabel: 'Опорные работы',
            refText: 'W. Heisenberg (1925), E. Schrödinger «Quantisierung als Eigenwertproblem» (1926).'
          },
          {
            id: 'quarks',
            tab: '1964 · Кварки',
            year: '1964–2012',
            author: 'М. Гелл-Манн, Дж. Цвейг и коллаборации ЦЕРН',
            title: 'Кварковая структура нуклонов и Стандартная модель',
            img: 'img/history/cms_higgs_event.jpg',
            alt: 'Реконструкция столкновения протонов в детекторе CMS на Большом адронном коллайдере',
            caption: 'Реконструкция столкновения протонов в детекторе CMS (ЦЕРН): треки частиц при регистрации кандидата на распад бозона Хиггса (CC BY-SA 3.0).',
            fit: 'contain',
            stageTheme: 'black',
            paragraphs: [
              'Эксперименты на ускорителях частиц показали, что протоны и нейтроны сами обладают внутренней структурой. В 1964 году Мюррей Гелл-Манн и Джордж Цвейг независимо предложили кварковую модель: протон сложен из кварков <em>uud</em>, нейтрон — из <em>udd</em>, а связывают их переносчики сильного поля — глюоны.',
              'Вместе с лептонами, переносчиками электрослабого взаимодействия и открытым в 2012 году бозоном Хиггса эта схема образует Стандартную модель — самую точную из проверенных теорий микромира.'
            ],
            refLabel: 'Экспериментальное подтверждение',
            refText: 'Глубоконеупругое рассеяние на SLAC (1968); открытие бозона Хиггса ATLAS/CMS, ЦЕРН (4 июля 2012).'
          }
        ];

        const pioneers = [
          {
            year: '1896',
            name: 'Анри Беккерель',
            dates: '1852–1908',
            img: 'img/history/becquerel.jpg',
            pos: 'center 15%',
            alt: 'Фотопортрет Анри Беккереля работы Поля Надара',
            caption: 'Анри Беккерель, портрет работы Поля Надара (общественное достояние).',
            text: 'Обнаружил самопроизвольное проникающее излучение солей урана, засвечивавшее завёрнутые в чёрную бумагу фотопластинки в полной темноте — без всякой внешней подсветки.'
          },
          {
            year: '1897',
            name: 'Джозеф Дж. Томсон',
            dates: '1856–1940',
            img: 'img/history/thomson.jpg',
            pos: 'center 14%',
            alt: 'Портрет Джозефа Джона Томсона',
            caption: 'Джозеф Джон Томсон, лауреат Нобелевской премии 1906 года (общественное достояние).',
            text: 'Отклонив катодные лучи в электрическом и магнитном полях, открыл электрон и доказал, что атом состоит из более мелких заряженных частиц.'
          },
          {
            year: '1898',
            name: 'Мария и Пьер Кюри',
            dates: '1867–1934 / 1859–1906',
            img: 'img/history/curie.jpg',
            pos: 'center 20%',
            alt: 'Пьер Кюри и Мария Склодовская-Кюри, около 1903 года',
            caption: 'Пьер Кюри и Мария Склодовская-Кюри, около 1903 г. (общественное достояние).',
            text: 'Ввели сам термин «радиоактивность», переработали тонны урановой смолки и выделили два новых элемента — полоний и радий, показав, что излучение принадлежит самим атомам.'
          },
          {
            year: '1900',
            name: 'Макс Планк',
            dates: '1858–1947',
            img: 'img/history/planck.jpg',
            pos: 'center 15%',
            alt: 'Фотопортрет Макса Планка, 1933 год',
            caption: 'Макс Планк, 1933 г. (общественное достояние).',
            text: 'Решая задачу теплового излучения абсолютно чёрного тела, предположил, что энергия излучается дискретными порциями — квантами, пропорциональными частоте.'
          },
          {
            year: '1905',
            name: 'Альберт Эйнштейн',
            dates: '1879–1955',
            img: 'img/history/einstein.jpg',
            pos: 'center 14%',
            alt: 'Фотопортрет Альберта Эйнштейна, 1921 год',
            caption: 'Альберт Эйнштейн, фото Фердинанда Шмутцера, 1921 г. (общественное достояние).',
            text: 'Объяснил фотоэффект с помощью световых квантов (фотонов) и вывел соотношение E = mc², показав, какую колоссальную энергию скрывает дефект массы атомного ядра.'
          },
          {
            year: '1911',
            name: 'Эрнест Резерфорд',
            dates: '1871–1937',
            img: 'img/history/rutherford.jpg',
            pos: 'center 14%',
            alt: 'Фотопортрет Эрнеста Резерфорда',
            caption: 'Эрнест Резерфорд, архив Библиотеки Конгресса США (общественное достояние).',
            text: 'По результатам опытов Гейгера и Марсдена доказал существование плотного положительного ядра, а в 1919 году впервые осуществил искусственное превращение азота в кислород.'
          },
          {
            year: '1932',
            name: 'Джеймс Чедвик',
            dates: '1891–1974',
            img: 'img/history/chadwick.jpg',
            pos: 'center 14%',
            alt: 'Портрет Джеймса Чедвика',
            caption: 'Джеймс Чедвик, первооткрыватель нейтрона, Нобелевская премия 1935 г.',
            text: 'Открыл нейтрон — частицу с массой, близкой к протону, но без электрического заряда. Не испытывая кулоновского отталкивания, нейтрон стал ключом к проникновению в тяжёлые ядра.'
          },
          {
            year: '1938',
            name: 'Отто Ган и Лизе Мейтнер',
            dates: '1879–1968 / 1878–1968',
            img: 'img/history/hahn_meitner.jpg',
            pos: 'center 16%',
            alt: 'Отто Ган и Лизе Мейтнер в химической лаборатории в Берлине, 1912 год',
            caption: 'Отто Ган и Лизе Мейтнер в своей берлинской лаборатории, 1912 г. (общественное достояние).',
            text: 'Отто Ган и Фриц Штрассман химически обнаружили барий после облучения урана нейтронами; Лизе Мейтнер и Отто Фриш дали физическое объяснение деления ядра с выходом около 200 МэВ на акт.'
          }
        ];

        return `
          <section class="story-chapter" id="at-ch1">
            <div class="story-ch-head">
              <span class="story-ch-kicker">Глава 01 · V в. до н. э. — 1869</span>
              <h2 class="story-ch-title">От философской догадки к периодическому закону</h2>
            </div>

            <div class="story-prose-stack">
              <p class="story-prose">В V веке до нашей эры древнегреческий философ Демокрит предположил, что любой кусок вещества нельзя дробить до бесконечности: рано или поздно останется предельная неделимая частица — <em>atomos</em>. Более двух тысячелетий эта мысль оставалась чистой натурфилософией, не подкреплённой ни весами, ни измерениями.</p>
              <p class="story-prose">На твёрдую почву эксперимента атом встал в 1808 году, когда английский химик и метеоролог Джон Дальтон опубликовал трактат «Новая система химической философии». Дальтон перевёл атомизм на язык чисел: составил первую таблицу относительных атомных весов и показал, что химические элементы соединяются строго целыми порциями.</p>
              <p class="story-prose">Спустя шесть десятилетий Дмитрий Менделеев свёл разрозненные сведения о шестидесяти с лишним элементах в единый закон: 6 марта 1869 года Русскому химическому обществу была представлена Периодическая система. Менделеев оставил в ней пустые клетки для ещё не открытых галлия, скандия и германия и заранее вычислил их свойства — природа подтвердила прогноз с поразительной точностью.</p>
            </div>

            <div class="story-portrait-trio">
              ${founders.map(f => `
                <figure class="story-portrait-card">
                  <div class="story-portrait-frame">
                    ${renderZoomImg({
                      src: f.img,
                      alt: f.alt,
                      zoomCaption: f.caption,
                      imgClass: 'story-portrait-img',
                      imgStyle: `object-position: ${f.pos};`,
                      width: 400,
                      height: 500
                    })}
                  </div>
                  <figcaption class="story-portrait-body">
                    <div class="story-portrait-name">${esc(f.name)}</div>
                    <div class="story-portrait-dates">${esc(f.dates)}</div>
                    <p class="story-portrait-role">${esc(f.role)}</p>
                  </figcaption>
                </figure>`).join('')}
            </div>

            <figure class="story-exhibit-strip">
              <div class="story-exhibit-strip-media">
                ${renderZoomImg({
                  src: 'img/history/stm_gold_atoms.jpg',
                  alt: 'Изображение отдельных атомов золота Au(100), полученное на сканирующем туннельном микроскопе',
                  zoomCaption: 'Атомарное разрешение поверхности кристалла золота Au(100) на сканирующем туннельном микроскопе (СТМ). Каждый светлый гребень — ряды отдельных атомов (общественное достояние).',
                  imgClass: 'story-strip-img',
                  width: 500,
                  height: 480
                })}
              </div>
              <figcaption class="story-exhibit-strip-copy">
                <span class="story-strip-kicker">Прямое наблюдение · Масштаб ~10⁻¹⁰ м</span>
                <h3 class="story-card-title">Как выглядят настоящие атомы под туннельным микроскопом</h3>
                <p class="story-card-text">На этом реальном снимке сканирующего туннельного микроскопа видны ряды отдельных атомов золота на поверхности кристалла Au(100). То, о чём Демокрит и Дальтон могли только догадываться, в конце XX века удалось зарегистрировать напрямую.</p>
                <p class="story-card-text">Характерный радиус атома — порядка 10⁻¹⁰ м, а радиус ядра внутри него в сто тысяч раз меньше (~10⁻¹⁵ м), хотя в ядре сосредоточено более 99,9 % всей массы. Если увеличить ядро до горошины, внешняя граница электронного облака окажется размером с крупный футбольный стадион.</p>
              </figcaption>
            </figure>
          </section>

          <section class="story-chapter" id="at-ch2">
            <div class="story-ch-head">
              <span class="story-ch-kicker">Глава 02 · 1808 — 1964</span>
              <h2 class="story-ch-title">Как менялся образ атома: шесть этапов</h2>
            </div>
            <p class="story-prose">За полтора столетия представление о внутреннем устройстве атома перестраивалось шесть раз — каждый новый эксперимент вскрывал границы прежней картины. Выберите этап ниже или переключайте вкладки стрелками на клавиатуре; любое изображение можно увеличить кликом.</p>
            ${renderExhibitTabsWidget('atomModels', 'Этапы развития моделей атома', atomModels)}
          </section>

          <section class="story-chapter" id="at-ch3">
            <div class="story-ch-head">
              <span class="story-ch-kicker">Глава 03 · 1896 — 1938</span>
              <h2 class="story-ch-title">Взлом ядра: лучи, нейтрон и открытие деления</h2>
            </div>

            <figure class="story-quote">
              <blockquote>«Это было едва ли не самым невероятным событием в моей жизни — почти таким же невероятным, как если бы вы выстрелили 15-дюймовым снарядом по листку папиросной бумаги, а снаряд отскочил назад и ударил вас».</blockquote>
              <figcaption>Эрнест Резерфорд о рассеянии альфа-частиц на золотой фольге (1909–1911), из лекции <cite>Forty Years of Physics</cite> (Кембридж, 1936)</figcaption>
            </figure>

            <ol class="story-people-grid" role="list">
              ${pioneers.map(p => `
                <li class="story-person-card">
                  <div class="story-person-photo">
                    ${renderZoomImg({
                      src: p.img,
                      alt: p.alt,
                      zoomCaption: p.caption,
                      imgClass: 'story-person-img',
                      imgStyle: `object-position: ${p.pos};`,
                      width: 220,
                      height: 280
                    })}
                  </div>
                  <div class="story-person-body">
                    <div class="story-person-head">
                      <span class="story-person-year">${esc(p.year)}</span>
                      <span class="story-person-dates">${esc(p.dates)}</span>
                    </div>
                    <h3 class="story-card-title">${esc(p.name)}</h3>
                    <p class="story-card-text">${esc(p.text)}</p>
                  </div>
                </li>`).join('')}
            </ol>

            <div class="story-subhead">Следы невидимого: документальные снимки</div>
            <div class="story-media-grid">
              <figure class="story-media-card">
                <div class="story-media-photo story-media-photo--dark">
                  ${renderZoomImg({
                    src: 'img/history/becquerel_plate.jpg',
                    alt: 'Оригинальная фотопластинка Анри Беккереля 1896 года с тенью металлического креста',
                    zoomCaption: 'Оригинальная фотопластинка Анри Беккереля (1896): соли урана засветили эмульсию в полной темноте сквозь чёрную бумагу, оставив чёткую тень металлического мальтийского креста (общественное достояние).',
                    imgClass: 'story-media-img story-media-img--contain',
                    width: 492,
                    height: 397
                  })}
                </div>
                <figcaption class="story-media-body">
                  <span class="story-media-caption">1896 · Париж · Архив Беккереля</span>
                  <h3 class="story-card-title">Фотопластинка с тенью мальтийского креста</h3>
                  <p class="story-card-text">Соли двойного сульфата уранила и калия, лежавшие в ящике стола поверх обёрнутой фотопластинки, засветили её в полной темноте. Медный крест между кристаллом и эмульсией поглотил часть излучения и оставил резкий белый силуэт.</p>
                </figcaption>
              </figure>

              <figure class="story-media-card">
                <div class="story-media-photo story-media-photo--dark">
                  ${renderZoomImg({
                    src: 'img/history/cloud_chamber_alpha.jpg',
                    alt: 'Реальные треки альфа-частиц в камере Вильсона',
                    zoomCaption: 'Треки альфа-частиц от источника америция-241 в камере Вильсона с парами изопропанола (CC BY-SA 4.0).',
                    imgClass: 'story-media-img',
                    width: 960,
                    height: 540
                  })}
                </div>
                <figcaption class="story-media-body">
                  <span class="story-media-caption">Камера Вильсона · Ионизационные треки</span>
                  <h3 class="story-card-title">Прямые следы альфа-частиц</h3>
                  <p class="story-card-text">Переохлаждённый пар конденсируется вдоль пути заряженной частицы, делая микромир зримым. Каждая короткая яркая полоса на снимке — след одного ядра гелия-4, вылетевшего при распаде америция-241.</p>
                </figcaption>
              </figure>
            </div>
          </section>

          <section class="story-chapter" id="at-ch4">
            <div class="story-ch-head">
              <span class="story-ch-kicker">Глава 04 · 1942 — 1946</span>
              <h2 class="story-ch-title">Первая управляемая цепная реакция</h2>
            </div>
            <p class="story-prose">Уже в 1939–1940 годах расчёты показали: при делении ядра ²³⁵U вылетают два-три вторичных нейтрона, способные вызвать новые акты деления. Чтобы реакция шла спокойно и управляемо, быстрые нейтроны замедляют графитом или водой, а избыток нейтронов поглощают кадмиевыми и борными стержнями.</p>

            <div class="story-media-grid">
              <figure class="story-media-card">
                <div class="story-media-photo">
                  ${renderZoomImg({
                    src: 'img/history/cp1_chicago.jpg',
                    alt: 'Реконструкция первого ядерного реактора Chicago Pile-1 под трибунами стадиона Стэгг-Филд, 1942 год',
                    zoomCaption: 'Chicago Pile-1 под западными трибунами стадиона Стэгг-Филд, Чикаго, 2 декабря 1942 г. Историческая иллюстрация из архива Министерства энергетики США (общественное достояние).',
                    imgClass: 'story-media-img',
                    width: 960,
                    height: 753
                  })}
                </div>
                <figcaption class="story-media-body">
                  <div class="story-reactor-lead">
                    <div class="story-mini-portrait">
                      ${renderZoomImg({
                        src: 'img/history/fermi.jpg',
                        alt: 'Портрет Энрико Ферми',
                        zoomCaption: 'Энрико Ферми (1901–1954), руководитель пуска Chicago Pile-1 (архив США, общественное достояние).',
                        imgClass: 'story-mini-portrait-img',
                        imgStyle: 'object-position: center 15%;',
                        width: 88,
                        height: 108
                      })}
                    </div>
                    <div>
                      <span class="story-media-caption">2 декабря 1942 · Чикаго, США</span>
                      <h3 class="story-card-title">Chicago Pile-1 · Энрико Ферми</h3>
                    </div>
                  </div>
                  <p class="story-card-text">Под трибунами стадиона Стэгг-Филд группа Энрико Ферми сложила решётку из графитовых блоков и природного урана. Плавное извлечение кадмиевого стержня впервые в истории вывело реактор в самоподдерживающееся критическое состояние — в первом пуске мощность составила около 0,5 Вт.</p>
                </figcaption>
              </figure>

              <figure class="story-media-card">
                <div class="story-media-photo">
                  ${renderZoomImg({
                    src: 'img/history/f1_control_panel.jpg',
                    alt: 'Архивная фотография пульта управления первого советского ядерного реактора Ф-1',
                    zoomCaption: 'Пульт управления первого в СССР и Евразии ядерного реактора Ф-1, НИЦ «Курчатовский институт» (архив РИА Новости, CC BY-SA 3.0).',
                    imgClass: 'story-media-img',
                    width: 960,
                    height: 644
                  })}
                </div>
                <figcaption class="story-media-body">
                  <div class="story-reactor-lead">
                    <div class="story-mini-portrait">
                      ${renderZoomImg({
                        src: 'img/history/kurchatov.png',
                        alt: 'Портрет Игоря Васильевича Курчатова',
                        zoomCaption: 'Игорь Васильевич Курчатов (1903–1960), научный руководитель пуска реактора Ф-1 (общественное достояние).',
                        imgClass: 'story-mini-portrait-img',
                        imgStyle: 'object-position: center 14%;',
                        width: 88,
                        height: 108
                      })}
                    </div>
                    <div>
                      <span class="story-media-caption">25 декабря 1946 · Москва, СССР</span>
                      <h3 class="story-card-title">Реактор Ф-1 · Игорь Курчатов</h3>
                    </div>
                  </div>
                  <p class="story-card-text">В Лаборатории № 2 АН СССР (ныне НИЦ «Курчатовский институт») в шарообразной уран-графитовой кладке диаметром 6 м под руководством Игоря Курчатова осуществлена первая управляемая цепная реакция в СССР и Евразии. На Ф-1 отработали нейтронную физику и методы дозиметрии, ставшие базой для гражданской реакторной школы.</p>
                </figcaption>
              </figure>
            </div>
          </section>

          <section class="story-chapter" id="at-ch5">
            <div class="story-ch-head">
              <span class="story-ch-kicker">Глава 05 · 1964 — 2012</span>
              <h2 class="story-ch-title">Глубже ядра: кварки и Большой адронный коллайдер</h2>
            </div>

            <div class="story-prose-stack">
              <p class="story-prose">На достижении критичности фундаментальный поиск не закончился: ускорители частиц высокой энергии позволили заглянуть внутрь самих протонов и нейтронов. В 1964 году Мюррей Гелл-Манн и Джордж Цвейг предложили кварковую модель, согласно которой каждый нуклон собран из трёх кварков, удерживаемых переносчиками сильного взаимодействия — глюонами.</p>
              <p class="story-prose">В том же 1964 году Роберт Браут, Франсуа Энглер и Питер Хиггс описали механизм, благодаря которому элементарные частицы обретают массу. К началу 1970-х эти открытия сложились в Стандартную модель — единое квантовое описание электромагнитного, слабого и сильного взаимодействий.</p>
              <p class="story-prose">Последнее предсказанное звено теории искали почти полвека. 4 июля 2012 года коллаборации ATLAS и CMS на Большом адронном коллайдере в ЦЕРН объявили об открытии бозона Хиггса массой около 125 ГэВ, замкнув современную картину строения материи.</p>
            </div>

            <div class="story-lhc-pair">
              <figure class="story-media-card">
                <div class="story-media-photo">
                  ${renderZoomImg({
                    src: 'img/history/cms_detector.jpg',
                    alt: 'Детектор CMS на Большом адронном коллайдере в ЦЕРН',
                    zoomCaption: 'Компактный мюонный соленоид (CMS) на Большом адронном коллайдере, ЦЕРН, Женева (CC BY-SA 4.0).',
                    imgClass: 'story-media-img',
                    width: 960,
                    height: 640
                  })}
                </div>
                <figcaption class="story-media-body">
                  <span class="story-media-caption">ЦЕРН · Женева · Коллаборация CMS</span>
                  <h3 class="story-card-title">Детектор CMS на Большом адронном коллайдере</h3>
                  <p class="story-card-text">Цилиндрическая установка массой 14 000 тонн со сверхпроводящим магнитом фиксирует миллионы столкновений встречных пучков протонов в секунду — именно здесь и на соседнем детекторе ATLAS был зарегистрирован бозон Хиггса.</p>
                </figcaption>
              </figure>

              <figure class="story-portrait-card story-portrait-card--side">
                <div class="story-portrait-frame story-portrait-frame--sq">
                  ${renderZoomImg({
                    src: 'img/history/gell_mann.png',
                    alt: 'Портрет Мюррея Гелл-Манна, 1965 год',
                    zoomCaption: 'Мюррей Гелл-Манн в 1965 году, через год после публикации кварковой модели (общественное достояние).',
                    imgClass: 'story-portrait-img',
                    imgStyle: 'object-position: center 15%;',
                    width: 400,
                    height: 400
                  })}
                </div>
                <figcaption class="story-portrait-body">
                  <div class="story-portrait-name">Мюррей Гелл-Манн</div>
                  <div class="story-portrait-dates">1929–2019 · Нобелевская премия 1969 г.</div>
                  <p class="story-portrait-role">Ввёл в физику кварки: протон состоит из двух верхних и одного нижнего кварка (uud), нейтрон — из одного верхнего и двух нижних (udd), а сильное взаимодействие переносят глюоны.</p>
                </figcaption>
              </figure>
            </div>

            <div class="story-sources">
              <h3 class="story-card-title">Источники и архив снимков</h3>
              <ul class="story-sources-list">
                <li>Архив Нобелевских лекций (Nobel Prize): Томсон (1906), Резерфорд (1908), Планк (1918), Эйнштейн (1921), Бор (1922), Чедвик (1935), Ферми (1938), Ган (1944), Гелл-Манн (1969).</li>
                <li>ЦЕРН (CERN): история Стандартной модели, детектор CMS и открытие бозона Хиггса (ATLAS / CMS, 4 июля 2012 г.).</li>
                <li>Поваров В. П., Асмолов В. Г., Украинцев В. Ф. и др. «Атомные электростанции с реакторами типа ВВЭР/PWR» (НИЯУ МИФИ, 2025) [КН], глава 1.</li>
                <li>Фотографии и гравюры: открытые архивы Wikimedia Commons (общественное достояние, CC BY-SA 2.0/3.0/4.0), Библиотека Конгресса США, Министерство энергетики США (US DOE), архив РИА Новости.</li>
              </ul>
            </div>
          </section>
        `;
      },
      nextStory: { key: 'peaceful-atom', kicker: 'Следующая хроника', title: 'История мирного атома: АЭС, флот, медицина и будущее' }
    },

    'peaceful-atom': {
      rubric: 'Хроника 02 / 02 · Гражданские технологии',
      kicker: '1953 — 2026 · Энергетика, флот, медицина и синтез',
      title: 'История мирного атома: от 5 МВт Обнинска до поколения III+',
      lead: 'Как за семь десятилетий управляемое деление вышло из закрытых научных стен в энергетику, арктический ледокольный флот, ядерную медицину и международные проекты, а уроки крупных аварий изменили архитектуру безопасности современных станций.',
      heroVisual: {
        type: 'photo',
        src: 'img/v491.jpg',
        alt: 'Энергоблоки ВВЭР-1200 поколения III+ Ленинградской АЭС-2',
        caption: 'Энергоблоки ВВЭР-1200 (проект В-491) поколения III+ на Ленинградской АЭС-2 — итог семидесятилетней эволюции гражданской ядерной энергетики от первых 5 МВт в Обнинске.'
      },
      chapters: [
        { id: 'pa-ch1', nav: '01 · Рождение мирного атома' },
        { id: 'pa-ch2', nav: '02 · Поколения и дерево ВВЭР' },
        { id: 'pa-ch3', nav: '03 · Три урока безопасности' },
        { id: 'pa-ch4', nav: '04 · Медицина, космос, синтез' },
        { id: 'pa-ch5', nav: '05 · Мирный атом сегодня' }
      ],
      renderBody: () => {
        const earlyMilestones = [
          {
            img: 'img/peaceful/geneva_1955.jpg',
            pos: 'center 20%',
            alt: 'Президент Первой Женевской конференции ООН по мирному использованию атомной энергии Хоми Баба с делегатами, 1955 год',
            zoomCaption: 'Первая международная конференция ООН по мирному использованию атомной энергии, Женева, август 1955 г. В центре — председатель конференции Хоми Баба. Архив МАГАТЭ (CC BY-SA 2.0).',
            caption: '1953–1955 · ООН и Женева',
            title: '«Атом для мира» и Первая Женевская конференция',
            text: 'После речи Дуайта Эйзенхауэра в ООН 8 декабря 1953 года и рассекречивания части ядерных данных в августе 1955 года в Женеве собрались физики из десятков стран. Советская делегация представила подробный доклад об опыте работы Обнинской АЭС, а 29 июля 1957 года вступил в силу Устав МАГАТЭ.'
          },
          {
            img: 'img/peaceful/calder_hall_1956.jpg',
            pos: 'center center',
            alt: 'АЭС Колдер-Холл в Великобритании с четырьмя градирнями и газографитовыми реакторами Magnox',
            zoomCaption: 'АЭС Колдер-Холл (Камбрия, Великобритания) — первая промышленная атомная электростанция с газоохлаждаемыми графитовыми реакторами Magnox, 1956 г. Общественное достояние.',
            caption: '1956 · Великобритания · Magnox',
            title: 'Колдер-Холл: промышленное тепло и ток',
            text: 'В 1956 году в Великобритании заработала станция Колдер-Холл на базе газоохлаждаемых уран-графитовых реакторов Magnox. Из-за отсутствия вдали от городов крупных рек британская школа в первых сериях сделала ставку на углекислый газ в роли теплоносителя.'
          },
          {
            img: 'img/peaceful/shippingport_1957.jpg',
            pos: 'center 25%',
            alt: 'Монтаж корпуса водо-водяного реактора на АЭС Шиппингпорт в Пенсильвании, октябрь 1956 года',
            zoomCaption: 'Установка корпуса водо-водяного реактора под давлением на площадке АЭС Шиппингпорт (Пенсильвания, США), 10 октября 1956 г. Архив Министерства энергетики США (общественное достояние).',
            caption: '1957 · США · Первый энергетический PWR',
            title: 'Шиппингпорт: старт легководного направления',
            text: 'В декабре 1957 года в Пенсильвании дала ток АЭС Шиппингпорт электрической мощностью 60 МВт. Она подтвердила надёжность корпусного реактора с обычной водой под давлением в коммерческой сети и дала старт широкому семейству PWR.'
          },
          {
            img: 'img/peaceful/icebreaker_lenin.jpg',
            pos: 'center center',
            alt: 'Атомный ледокол «Ленин» у причала в Мурманске',
            zoomCaption: 'Первый в мире гражданский надводный корабль с ядерной энергетической установкой — атомный ледокол «Ленин» (введён в строй в 1959 г.). Снимок в Мурманске (CC BY-SA 4.0).',
            caption: '1959 · СССР · Арктический флот',
            title: 'Атомный ледокол «Ленин»',
            text: 'Введённый в строй в 1959 году ледокол «Ленин» сначала нёс три водо-водяных реактора ОК-150, а после модернизации — два ОК-900. Почти тридцатилетняя проводка караванов по Северному морскому пути отработала судовую реакторную школу для современных ледоколов.'
          }
        ];

        const reactorGens = [
          {
            id: 'gen1',
            tab: 'Поколение I · 1954–1970',
            year: '1954–1970',
            author: 'АМ-1, Колдер-Холл, Шиппингпорт, ВВЭР-210 / В-3М',
            title: 'Первые опытные энергетические реакторы',
            img: 'img/peaceful/gen1_nvaes1.jpg',
            alt: 'Энергоблоки № 1 и № 2 Нововоронежской АЭС с реакторами ВВЭР-210 и ВВЭР-365',
            caption: 'Энергоблоки № 1 (ВВЭР-210, 1964) и № 2 (ВВЭР-365, 1969) Нововоронежской АЭС — колыбель отечественного водо-водяного направления (архив Wikimedia Commons, Attribution).',
            fit: 'cover',
            stageTheme: 'dark',
            pos: 'center center',
            paragraphs: [
              'В первое поколение вошли ранние прототипы с разными теплоносителями — от уран-графитовой обнинской установки АМ-1 и британской Magnox до первых водо-водяных блоков: американского Шиппингпорта и советских ВВЭР-210 (В-1, 1964) и ВВЭР-365 (В-3М, 1969) на Нововоронежской АЭС.',
              'На этих станциях отрабатывали герметичные корпуса, циркониевые оболочки твэлов и двухконтурный цикл. Уже на ВВЭР-365 диаметр твэлов уменьшили с 10,2 до 9,1 мм и в марте 1970 года впервые перешли к борному регулированию мощности в теплоносителе первого контура.'
            ],
            refLabel: 'Веха ВВЭР',
            refText: '23 декабря 1969 г. — критичность В-3М (ВВЭР-365); 7 марта 1970 г. — переход на борное регулирование ([КН] с. 47–49).'
          },
          {
            id: 'gen2',
            tab: 'Поколение II · 1970–1990-е',
            year: '1970–1990-е',
            author: 'Серийные PWR/BWR, CANDU, ВВЭР-440, первые ВВЭР-1000',
            title: 'Серийная коммерческая атомная энергетика',
            img: 'img/peaceful/vver440_loviisa.jpg',
            alt: 'Два энергоблока АЭС Ловииса в Финляндии с реакторами ВВЭР-440 проекта В-213',
            caption: 'АЭС «Ловииса» (Финляндия) с реакторами ВВЭР-440 проекта В-213 (пущен в 1977 г.) — первый советский проект с защитным контейнментом (CC BY-SA 4.0).',
            fit: 'cover',
            stageTheme: 'dark',
            pos: 'center center',
            paragraphs: [
              'Энергоблоки второго поколения строились серийно до конца 1990-х годов и десятилетиями несли базовую нагрузку энергосистем. В линейке ВВЭР основой стали шестипетлевые ВВЭР-440 тепловой мощностью 1375 МВт при давлении 12,0 МПа: здесь появились сферическая крышка и выделенный блок защитных труб.',
              'При создании проекта В-213 для финской АЭС «Ловииса» (блок № 1 пущен в 1977 году) корпус реактора дополнили патрубками САОЗ, внедрили три активных канала впрыска, четыре пассивные гидроёмкости ГЕ-1 и защитную оболочку с ледовым конденсатором.'
            ],
            refLabel: 'Площадки серии В-213',
            refText: 'Ловииса (Финляндия), Кольская АЭС (бл. 3, 4), Пакш (Венгрия), Дукованы (Чехия), Моховце и Богунице (Словакия) ([КН] с. 55–57).'
          },
          {
            id: 'gen3',
            tab: 'Поколение III · 1990–2000-е',
            year: '1990–2000-е',
            author: 'ВВЭР-1000 (В-320, В-392, В-412, В-428), ABWR',
            title: 'Четырёхпетлевые блоки повышенной безопасности',
            img: 'img/peaceful/vver1000_balakovo.jpg',
            alt: 'Балаковская АЭС с четырьмя энергоблоками ВВЭР-1000 проекта В-320',
            caption: 'Энергоблоки Балаковской АЭС с серийными реакторами ВВЭР-1000 (проект В-320) и цилиндрическими предварительно напряжёнными гермооболочками (CC BY-SA 3.0).',
            fit: 'cover',
            stageTheme: 'dark',
            pos: 'center center',
            paragraphs: [
              'Переход к гигаваттному классу начался с головного В-187 на 5-м блоке НВАЭС (1980) и серийного В-320 (3000 МВт тепловой мощности, 15,7 МПа, 163 ТВС). Число петель сократили с шести до четырёх, а реактор укрыли предварительно напряжённой железобетонной гермооболочкой.',
              'В проектах поколения III (В-392, В-412 для Куданкулама, В-428 для Тяньваня) усилили независимое канальное резервирование, внедрили шаговые приводы ШЭМ-3, пассивные рекомбинаторы водорода и первые подходы к локализации расплава активной зоны.'
            ],
            refLabel: 'Опорные данные',
            refText: 'Тепловая мощность ВВЭР-1000 — 3000 МВт, 4 петли, 163 шестигранные ТВС, твэл ∅9,1 мм ([КН] с. 59–72).'
          },
          {
            id: 'gen3p',
            tab: 'Поколение III+ · с 2017 г.',
            year: 'с 2017–2018',
            author: 'ВВЭР-1200 (В-392М, В-491), AP1000, EPR-1600',
            title: 'Пассивный теплоотвод, двойная ГО и ловушка расплава',
            img: 'img/peaceful/vver1200_nvaes2.jpg',
            alt: 'Сооружение защитных оболочек энергоблоков № 1 и № 2 Нововоронежской АЭС-2 с реакторами ВВЭР-1200',
            caption: 'Сооружение двойных защитных оболочек Нововоронежской АЭС-2 — первой в мире площадки с действующим энергоблоком поколения III+ (ВВЭР-1200, 2017 г., CC BY-SA 3.0).',
            fit: 'cover',
            stageTheme: 'dark',
            pos: 'center center',
            paragraphs: [
              'В проектах АЭС-2006 (В-392М на НВАЭС-2 — первый в мире пущенный блок III+ в 2017 году; В-491 на ЛАЭС-2 в 2018 году и БелАЭС) к четырёхканальным активным системам добавили развитый эшелон пассивной защиты, работающей без электричества и участия оператора.',
              'Двойная герметичная оболочка выдерживает внутреннее аварийное давление и внешние удары, системы пассивного отвода тепла (СПОТ) снимают остаточное энерговыделение через естественную циркуляцию, а под корпусом установлена ловушка расплава (УЛР). Ресурс основного оборудования доведён до 60 лет.'
            ],
            refLabel: 'На ReactorLab',
            refText: 'Действующий симулятор платформы воспроизводит проект ВВЭР-1200 (В-491): 3200 МВт тепл., 16,2 МПа, ЛАЭС-2 ([КН] с. 34, 168–185).'
          },
          {
            id: 'gen4',
            tab: 'Поколение IV · Быстрые и АСММ',
            year: 'работа и развитие',
            author: 'БН-800, БН-1200, БРЕСТ-ОД-300, РИТМ-200',
            title: 'Быстрые нейтроны, замкнутый цикл и малые станции',
            img: 'img/bn800.jpg',
            alt: 'Реакторный зал энергоблока № 4 Белоярской АЭС с быстрым натриевым реактором БН-800',
            caption: 'Реакторный зал быстрого натриевого энергоблока БН-800 на Белоярской АЭС — действующий промышленный шаг к замкнутому ядерному топливному циклу.',
            fit: 'cover',
            stageTheme: 'dark',
            pos: 'center center',
            paragraphs: [
              'В тепловых реакторах используется менее одного процента природного урана — в основном редкий изотоп ²³⁵U. Быстрые реакторы (линейка БН с натриевым теплоносителем, свинцовый БРЕСТ-ОД-300) вовлекают в энергетику сырьевой ²³⁸U и позволяют перерабатывать долгоживущие актиниды в замкнутом цикле.',
              'Отдельная ветвь поколения III+/IV — атомные станции малой мощности на базе судовых реакторов РИТМ-200 и плавучих энергоблоков, дающие тепло и электроэнергию удалённым арктическим и горнодобывающим районам без протяжённых ЛЭП.'
            ],
            refLabel: 'Ориентиры',
            refText: 'Белоярская АЭС (БН-600, БН-800 на МОКС-топливе), Международный форум GIF, [КН] приложение 2.'
          }
        ];

        const vverRows = [
          { gen: 'Поколение I', period: '1964–1970', projects: 'ВВЭР-210 (В-1), ВВЭР-70 (В-2), ВВЭР-365 (В-3М)', sites: 'НВАЭС бл. 1–2, АЭС «Райнсберг»', shifts: 'Отработка двухконтурной схемы с водой под давлением; на В-3М (1970) впервые введено борное регулирование.' },
          { gen: 'Поколение II', period: 'с 1971', projects: 'ВВЭР-440 (В-179, В-230, В-213)', sites: 'НВАЭС бл. 3–4, Кольская АЭС, Ловииса, Пакш', shifts: '1375 МВт тепл., 12,0 МПа, 6 петель, сферическая крышка, БЗТ; в В-213 добавлены САОЗ, ГЕ-1 и контейнмент.' },
          { gen: 'Поколение III', period: 'с 1980', projects: 'ВВЭР-1000 (В-187, В-320, В-392, В-412, В-428)', sites: 'НВАЭС бл. 5, Балаковская, Калининская, Куданкулам', shifts: '3000 МВт тепл., 15,7 МПа, переход на 4 петли, 163 ТВС, предварительно напряжённая гермооболочка, ШЭМ-3.' },
          { gen: 'Поколение III+', period: 'с 2017–2018', projects: 'ВВЭР-1200 (В-392М, В-491), ВВЭР-ТОИ (В-510)', sites: 'НВАЭС-2 (2017), ЛАЭС-2 (2018, В-491), БелАЭС', shifts: '3200 МВт тепл., 16,2 МПа, двойная ГО, пассивные СПОТ и ГЕ, рекомбинаторы водорода и УЛР; ресурс 60 лет.' },
          { gen: 'Поколение IV и АСММ', period: 'работа / опыт', projects: 'БН-600/800, БРЕСТ-ОД-300, КЛТ-40С, РИТМ-200', sites: 'Белоярская АЭС, ПАТЭС «Академик Ломоносов»', shifts: 'Вовлечение ²³⁸U в замкнутый топливный цикл, жидкометаллические теплоносители и компактные станции малой мощности.' }
        ];

        const safetyLessons = [
          {
            img: 'img/peaceful/tmi_1979.jpg',
            pos: 'center center',
            alt: 'Атомная электростанция Три-Майл-Айленд в штате Пенсильвания',
            zoomCaption: 'АЭС Три-Майл-Айленд (Пенсильвания, США). Архивное аэрофото из открытой базы правительства США (общественное достояние).',
            meta: '1979 · Три-Майл-Айленд · США · PWR',
            title: 'Индикация, арматура и действия персонала',
            p1: 'На втором блоке АЭС Три-Майл-Айленд заклинивший в открытом положении предохранительный клапан компенсатора давления и противоречивые сигналы на блочном щите ввели операторов в заблуждение. Персонал преждевременно отключил подачу воды САОЗ, что привело к оголению и частичному расплавлению зоны.',
            p2: 'Прочная герметичная оболочка удержала продукты деления внутри здания. После аварии отрасль пересмотрела эргономику пультов управления, ввела полномасштабные тренажёры, симптомно-ориентированные аварийные инструкции и отдельные руководства по управлению тяжёлыми авариями (SAMG).'
          },
          {
            img: 'img/peaceful/chernobyl_nsc.jpg',
            pos: 'center center',
            alt: 'Новый безопасный конфайнмент над четвёртым энергоблоком Чернобыльской АЭС',
            zoomCaption: 'Арка Нового безопасного конфайнмента над четвёртым энергоблоком Чернобыльской АЭС, август 2016 г. (CC BY-SA 4.0).',
            meta: '1986 · Чернобыльская АЭС · СССР · РБМК-1000',
            title: 'Физика активной зоны и культура безопасности',
            p1: 'Сочетание конструктивных недостатков реактора (положительный паровой эффект реактивности и концевой эффект вытеснителей стержней СУЗ), грубых нарушений регламента при испытании выбега турбогенератора и отсутствия герметичного контейнмента привело к разрушению реактора блока № 4.',
            p2: 'Ответом стала модернизация всех действующих РБМК для снижения парового коэффициента и ускорения АЗ, становление независимого надзора и принятие доктрины МАГАТЭ «культура безопасности» (INSAG-4), а также международных конвенций о раннем оповещении и помощи.'
          },
          {
            img: 'img/peaceful/fukushima_2011.jpg',
            pos: 'center 25%',
            alt: 'Эксперты МАГАТЭ у повреждённых энергоблоков АЭС Фукусима-1',
            zoomCaption: 'Осмотр площадки АЭС «Фукусима-1» специалистами МАГАТЭ после землетрясения и цунами 11 марта 2011 г. (CC BY-SA 2.0).',
            meta: '2011 · Фукусима-1 · Япония · BWR',
            title: 'Стихия и длительное полное обесточивание',
            p1: 'Реакторы АЭС «Фукусима-1» штатно заглушились при землетрясении магнитудой 9,0, однако последовавшее цунами высотой около 15 м затопило резервные дизель-генераторы и распределительные устройства. Длительная потеря электроснабжения остановила отвод остаточного тепла и привела к пароциркониевой реакции и взрывам водорода.',
            p2: 'Постфукусимские стресс-тесты закрепили приоритет пассивных систем отвода тепла без переменного тока (СПОТ), пассивных каталитических рекомбинаторов водорода, фильтруемых сбросов и передвижных дизель-насосных комплексов (см. [КН] с. 34).'
          }
        ];

        const beyondGrid = [
          {
            img: 'img/pillar_medicine.jpg',
            pos: 'center 30%',
            alt: 'Комплекс протонной лучевой терапии в центре ядерной медицины',
            zoomCaption: 'Гантри-установка протонной лучевой терапии для прицельного облучения опухолей (из локальной медиатеки ReactorLab).',
            caption: 'Ядерная медицина и изотопы',
            title: 'Диагностика, терапия и стерилизация',
            text: 'Радиоизотоп технеций-99m (получаемый в генераторах из молибдена-99) лежит в основе десятков миллионов диагностических исследований ежегодно. Изотопы кобальт-60 и йод-131, а также медицинские ускорители протонов позволяют точно воздействовать на опухоли и стерилизовать медицинские инструменты.'
          },
          {
            img: 'img/peaceful/bn350_aktau.jpg',
            pos: 'center center',
            alt: 'Энергокомбинат с быстрым реактором БН-350 и опреснительными установками в Шевченко (Актау), Казахстан',
            zoomCaption: 'Быстрый натриевый реактор БН-350 и испарительные дистилляционные установки в г. Шевченко (ныне Актау, Казахстан), 1970-е гг. Общественное достояние.',
            caption: '1973–1999 · Актау, Казахстан · БН-350',
            title: 'Опреснение Каспия и первый промышленный быстрый реактор',
            text: 'Запущенный в 1973 году на полуострове Мангышлак быстрый натриевый реактор БН-350 стал первым в мире промышленным энергоблоком на быстрых нейтронах. Наряду с выработкой электроэнергии он выдавал пар на мощные испарительные батареи, обеспечивая целый город и промышленность пресной водой из Каспийского моря.'
          },
          {
            img: 'img/peaceful/voyager_rtg.jpg',
            pos: 'center center',
            alt: 'Космический аппарат Вояджер с радиоизотопным термоэлектрическим генератором на выносной штанге',
            zoomCaption: 'Аппарат программы «Вояджер» (NASA/JPL): на выносной штанге слева видны три цилиндра РИТЭГ на плутонии-238 (общественное достояние).',
            caption: 'С 1977 г. · NASA · РИТЭГ на ²³⁸Pu',
            title: 'Энергия дальнего космоса',
            text: 'За орбитой Юпитера солнечный свет ослабевает в десятки раз, поэтому межпланетные станции «Вояджер-1», «Вояджер-2», «Кассини», марсоходы Curiosity и Perseverance питаются от радиоизотопных термоэлектрических генераторов. Тепло α-распада плутония-238 напрямую преобразуется в ток без единой движущейся детали.'
          },
          {
            img: 'img/peaceful/tokamak_t1.jpg',
            pos: 'center center',
            alt: 'Тороидальная установка Т-1 в Курчатовском институте — первый в мире токамак',
            zoomCaption: 'Установка Т-1 в Институте атомной энергии им. И. В. Курчатова (1958) — первый в мире токамак с тороидальной магнитной камерой (общественное достояние).',
            caption: '1958–1968 · Курчатовский институт · Т-1 и Т-3',
            title: 'Рождение токамаков и магнитного удержания',
            text: 'Идею магнитной термоизоляции плазмы в торе выдвинули И. Е. Тамм и А. Д. Сахаров (1950). В 1958 году заработал первый токамак Т-1, а в 1968 году команда Л. А. Арцимовича получила на установке Т-3 электронную температуру свыше 10 млн градусов — после подтверждения британскими лазерными измерениями токамак стал главным мировым типом термоядерных установок.'
          },
          {
            img: 'img/peaceful/iter_site.jpg',
            pos: 'center center',
            alt: 'Строительная площадка международного экспериментального термоядерного реактора ИТЭР во Франции',
            zoomCaption: 'Международный проект ИТЭР в Кадараше (Франция): вид на строительную площадку комплекса токамака, 2018 г. (CC BY 2.0, ITER Organization).',
            caption: 'Соглашение 2006 г. · Кадараш, Франция · ИТЭР',
            title: 'ИТЭР: международный синтез в масштабе электростанции',
            text: 'В международном проекте ИТЭР участвуют семь партнёров, включая Россию, Евросоюз, Китай, Индию, США, Японию и Республику Корея. Сверхпроводящий токамак проектируется для получения десятикратного энергетического выхода дейтерий-тритиевой реакции (500 МВт термоядерной мощности при 50 МВт нагрева).'
          },
          {
            img: 'img/ktm.jpg',
            pos: 'center center',
            alt: 'Казахстанский материаловедческий токамак КТМ в Национальном ядерном центре в Курчатове',
            zoomCaption: 'Казахстанский материаловедческий токамак КТМ в г. Курчатове (Национальный ядерный центр Республики Казахстан).',
            caption: 'Казахстан · НЯЦ РК · Токамак КТМ',
            title: 'Испытания материалов для будущих реакторов синтеза',
            text: 'В Национальном ядерном центре в городе Курчатове работает казахстанский материаловедческий токамак КТМ. Его основная инженерная задача — испытывать конструкционные материалы первой стенки и дивертора в условиях экстремальных тепловых и плазменных нагрузок, аналогичных промышленным реакторам синтеза.'
          }
        ];

        return `
          <section class="story-chapter" id="pa-ch1">
            <div class="story-ch-head">
              <span class="story-ch-kicker">Глава 01 · 1953 — 1959</span>
              <h2 class="story-ch-title">Атом выходит из секретности: Обнинск, Женева и флот</h2>
            </div>

            <div class="story-prose-stack">
              <p class="story-prose">В первые послевоенные годы ядерные реакторы служили почти исключительно наработке оружейных материалов и держались под жёстким грифом секретности. Рубежный поворот к гражданской энергетике произошёл в середине 1950-х, когда физикам и конструкторам удалось состыковать управляемый ядерный котёл со штатной паровой турбиной электросети.</p>
              <p class="story-prose">26 июня 1954 года в Обнинске уран-графитовый реактор АМ-1 («Атом Мирный») выдал пар на турбогенератор и подключился к сети Мосэнерго, а в августе 1955 года Первая Женевская конференция ООН впервые открыла международный научный обмен. Следом к выработке энергии подключились промышленные газографитовые блоки в Великобритании, легководный PWR в США и атомный ледокольный флот в Арктике.</p>
            </div>

            <figure class="story-exhibit-strip">
              <div class="story-exhibit-strip-media">
                ${renderZoomImg({
                  src: 'img/peaceful/obninsk_am1.jpg',
                  alt: 'Историческое здание первой в мире атомной электростанции в Обнинске',
                  zoomCaption: 'Здание первой в мире атомной электростанции в Обнинске (Калужская область), реактор АМ-1 электрической мощностью 5 МВт, 1954 г. (CC BY-SA 2.0).',
                  imgClass: 'story-strip-img',
                  width: 640,
                  height: 434
                })}
              </div>
              <figcaption class="story-exhibit-strip-copy">
                <span class="story-strip-kicker">26–27 июня 1954 · Обнинск · Реактор АМ-1</span>
                <h3 class="story-card-title">Первая в мире атомная электростанция (5 МВт эл.)</h3>
                <p class="story-card-text">Канальный уран-графитовый реактор с водяным теплоносителем под давлением включал 128 топливных сборок под научным руководством Д. И. Блохинцева. 9 мая 1954 года в 19:07 при загрузке 61 канала реактор достиг критичности, а 26 июня в 17:30 пар был переведён на турбину и генератор синхронизировали с сетью Мосэнерго ([КН] с. 31–33).</p>
                <p class="story-card-text">На следующий день, 27 июня 1954 года, станция вошла в историю как первая АЭС, начавшая промышленную подачу электроэнергии потребителям, а впоследствии почти полвека служила базой для испытаний и наработки изотопов.</p>
              </figcaption>
            </figure>

            <figure class="story-quote">
              <blockquote>«С лёгким паром!»</blockquote>
              <figcaption>Поздравление Игоря Курчатова и Анатолия Александрова участникам пуска Обнинской АЭС в момент подачи ядерного пара на турбину, <cite>26 июня 1954 года</cite></figcaption>
            </figure>

            <div class="story-media-grid">
              ${earlyMilestones.map(m => `
                <figure class="story-media-card">
                  <div class="story-media-photo">
                    ${renderZoomImg({
                      src: m.img,
                      alt: m.alt,
                      zoomCaption: m.zoomCaption,
                      imgClass: 'story-media-img',
                      imgStyle: `object-position: ${m.pos};`,
                      width: 640,
                      height: 400
                    })}
                  </div>
                  <figcaption class="story-media-body">
                    <span class="story-media-caption">${esc(m.caption)}</span>
                    <h3 class="story-card-title">${esc(m.title)}</h3>
                    <p class="story-card-text">${esc(m.text)}</p>
                  </figcaption>
                </figure>`).join('')}
            </div>
          </section>

          <section class="story-chapter" id="pa-ch2">
            <div class="story-ch-head">
              <span class="story-ch-kicker">Глава 02 · 1964 — 2026</span>
              <h2 class="story-ch-title">Поколения энергоблоков и генеалогическое дерево ВВЭР</h2>
            </div>

            <div class="story-prose-stack">
              <p class="story-prose">Технология водо-водяных энергетических реакторов выросла из судовой установки ВМ-А для атомных подводных лодок (1952, научный руководитель А. П. Александров, главный конструктор Н. А. Доллежаль). В 1954 году физик С. М. Фейнберг предложил перенести компактную двухконтурную схему на большую энергетику, и с 1955 года ОКБ «Гидропресс» приступило к разработке проекта ВЭС-2 — будущего ВВЭР ([КН] с. 38–40).</p>
              <p class="story-prose">Обычная лёгкая вода под давлением выполняет здесь сразу две роли: замедляет нейтроны до тепловых энергий и отводит тепло в парогенераторы. Переключайте вкладки ниже, чтобы проследить путь отрасли от первых блоков к поколению III+ и быстрым реакторам.</p>
            </div>

            ${renderExhibitTabsWidget('reactorGens', 'Поколения атомных электростанций', reactorGens)}

            <figure class="story-map-plate">
              <div class="story-map-bar">
                <div class="story-map-bar-copy">
                  <span class="story-map-bar-kicker">Оригинальная схема [КН] · Стр. 39 · Повёрнута на 90°</span>
                  <h3 class="story-map-bar-title">Рис. 1.7 · Этапы развития технологии ВВЭР (генеалогическое древо)</h3>
                </div>
                <button
                  type="button"
                  class="hub-btn hub-btn-secondary story-map-expand"
                  data-story-zoom
                  data-zoom-src="img/peaceful/vver_tree_fig17.png"
                  data-zoom-alt="Рис. 1.7. Этапы развития технологии ВВЭР (генеалогическое древо), повёрнута горизонтально"
                  data-zoom-caption="Рис. 1.7 «Этапы развития технологии ВВЭР (генеалогическое древо)» из учебника В. П. Поварова, В. Г. Асмолова, В. Ф. Украинцева, С. В. Яурова, А. В. Юдина (НИЯУ МИФИ, 2025, с. 39, © Яуров С.В.)."
                  data-zoom-wide="1"
                >Увеличить схему</button>
              </div>

              <div class="story-map-stage">
                <button
                  type="button"
                  class="story-map-zoom-btn"
                  data-story-zoom
                  data-zoom-src="img/peaceful/vver_tree_fig17.png"
                  data-zoom-alt="Рис. 1.7. Этапы развития технологии ВВЭР (генеалогическое древо), повёрнута горизонтально"
                  data-zoom-caption="Рис. 1.7 «Этапы развития технологии ВВЭР (генеалогическое древо)» из учебника В. П. Поварова, В. Г. Асмолова, В. Ф. Украинцева, С. В. Яурова, А. В. Юдина (НИЯУ МИФИ, 2025, с. 39, © Яуров С.В.)."
                  data-zoom-wide="1"
                  aria-label="Увеличить схему Рис. 1.7: Этапы развития технологии ВВЭР"
                >
                  <img
                    src="img/peaceful/vver_tree_fig17.png"
                    alt="Рис. 1.7. Этапы развития технологии ВВЭР (генеалогическое древо) из учебника НИЯУ МИФИ"
                    class="story-map-img"
                    width="2168"
                    height="1476"
                  >
                </button>

                <button
                  type="button"
                  class="story-map-hotspot"
                  id="storyVver491Trigger"
                  popovertarget="storyVver491Popover"
                  aria-label="ВВЭР-1200 / В-491 (ЛАЭС-2, Белорусская АЭС) — учебный симулятор базовых принципов на ReactorLab. Нажмите, чтобы открыть карточку и перейти в симулятор"
                >
                  <span class="story-map-tag">● Работает на ReactorLab</span>
                </button>

                <div id="storyVver491Popover" popover="auto" class="story-map-popover">
                  <span class="story-map-pop-kicker">Учебный симулятор базовых принципов</span>
                  <h4 class="story-map-pop-title">ВВЭР-1200 · проект В-491 (поколение III+)</h4>
                  <p class="story-map-pop-sites">Опорные станции на схеме: Ленинградская АЭС-2 (бл. 1, 2) и Белорусская АЭС (бл. 1, 2).</p>
                  <p class="story-map-pop-specs">3200 МВт тепл. · 16,2 МПа · 163 ТВС-2М · двойная ГО, СПОТ, ГЕ-1 и ловушка расплава (УЛР).</p>
                  <div class="story-map-pop-actions">
                    <button type="button" class="hub-btn hub-btn-primary" data-hub-launch="systems" data-story-close-popover="storyVver491Popover">Открыть симулятор</button>
                    <button type="button" class="hub-btn hub-btn-secondary" data-hub-launch="reactor" data-story-close-popover="storyVver491Popover">Паспорт В-491</button>
                  </div>
                </div>
              </div>

              <figcaption class="story-map-caption">
                Подлинная схема из книги [КН] (Поваров В. П., Асмолов В. Г., Украинцев В. Ф., Яуров С. В., Юдин А. В. «Атомные электростанции с реакторами типа ВВЭР/PWR», НИЯУ МИФИ, 2025, с. 39; знак авторского права в левом нижнем углу — <strong>© Яуров С.В.</strong>), повёрнута на 90° для чтения без наклона. Нажмите на выделенный узел <strong>ВВЭР-1200 / В-491</strong>, чтобы перейти к учебному симулятору реактора на сайте, или кликните в любую область чертежа для крупного просмотра.
              </figcaption>
            </figure>

            <div class="story-band-box">
              <div class="story-band-title">Конструктивные отличия школы ВВЭР от зарубежных PWR ([КН] с. 36–38)</div>
              <ul class="story-band-list" role="list">
                <li class="story-band-item"><strong>Цельнокованые обечайки</strong><span>Корпус сваривается только из кольцевых кованых заготовок без продольных швов, а его габариты позволяют доставку по железной дороге.</span></li>
                <li class="story-band-item"><strong>Шестигранные ТВС</strong><span>Вместо квадратных сборок PWR в ВВЭР применяются шестигранные кассеты, а также горизонтальные парогенераторы с большим запасом воды.</span></li>
                <li class="story-band-item"><strong>Чистое днище корпуса</strong><span>Ниже активной зоны нет отверстий и врезок, а все приводы СУЗ и каналы контроля заведены сверху через сферическую крышку.</span></li>
                <li class="story-band-item"><strong>Разделение патрубков</strong><span>Входные и выходные патрубки разнесены по двум раздельным ярусам обечаек с отштампованными горловинами и выемными ВКУ.</span></li>
              </ul>
            </div>

            <div class="story-table-wrap" tabindex="0" role="region" aria-labelledby="vver-gen-table-cap">
              <table class="story-table">
                <caption id="vver-gen-table-cap">Эволюция поколений водо-водяных реакторов и перспективы поколения IV</caption>
                <thead>
                  <tr>
                    <th scope="col">Поколение</th>
                    <th scope="col">Период</th>
                    <th scope="col">Ключевые проекты</th>
                    <th scope="col">Опорные площадки</th>
                    <th scope="col">Главные технические сдвиги</th>
                  </tr>
                </thead>
                <tbody>
                  ${vverRows.map(r => `
                    <tr>
                      <th scope="row">${esc(r.gen)}</th>
                      <td class="story-mono">${esc(r.period)}</td>
                      <td class="story-proj">${esc(r.projects)}</td>
                      <td>${esc(r.sites)}</td>
                      <td>${esc(r.shifts)}</td>
                    </tr>`).join('')}
                </tbody>
              </table>
            </div>
          </section>

          <section class="story-chapter" id="pa-ch3">
            <div class="story-ch-head">
              <span class="story-ch-kicker">Глава 03 · 1979 — 2011</span>
              <h2 class="story-ch-title">Три поворотных урока безопасности</h2>
            </div>

            <p class="story-prose">Архитектура безопасности современных АЭС складывалась под прямым воздействием трёх крупнейших аварий — на станциях Три-Майл-Айленд, Чернобыльской АЭС и Фукусима-1 ([КН] с. 35, 71). Каждая из них вскрыла уязвимость конкретного звена: интерфейса оператора, нейтронно-физической устойчивости с регламентной дисциплиной и стойкости к длительному обесточиванию при стихийных бедствиях.</p>

            <div class="story-lesson-grid">
              ${safetyLessons.map(item => `
                <article class="story-lesson-card">
                  <div class="story-lesson-photo">
                    ${renderZoomImg({
                      src: item.img,
                      alt: item.alt,
                      zoomCaption: item.zoomCaption,
                      imgClass: 'story-lesson-img',
                      imgStyle: `object-position: ${item.pos};`,
                      width: 640,
                      height: 400
                    })}
                  </div>
                  <div class="story-lesson-body">
                    <span class="story-lesson-meta">${esc(item.meta)}</span>
                    <h3 class="story-card-title">${esc(item.title)}</h3>
                    <p class="story-card-text">${esc(item.p1)}</p>
                    <p class="story-card-text">${esc(item.p2)}</p>
                  </div>
                </article>`).join('')}
            </div>

            <div class="story-band-box">
              <div class="story-band-title">Пять уровней глубокоэшелонированной защиты (МАГАТЭ INSAG-10)</div>
              <ul class="story-band-list" role="list">
                <li class="story-band-item"><strong>Уровень 1</strong><span>Предотвращение нарушений за счёт запасов прочности, качества металла и консервативного проектирования.</span></li>
                <li class="story-band-item"><strong>Уровень 2</strong><span>Контроль, отрицательные обратные связи и раннее предупреждение отклонений от номинала.</span></li>
                <li class="story-band-item"><strong>Уровень 3</strong><span>Проектные системы безопасности (АЗ, САОЗ ВД/НД, пассивные гидроёмкости ГЕ-1).</span></li>
                <li class="story-band-item"><strong>Уровень 4</strong><span>Управление запроектными авариями (СПОТ, рекомбинаторы водорода, УЛР, двойная ГО).</span></li>
                <li class="story-band-item"><strong>Уровень 5</strong><span>Аварийное планирование за пределами площадки и защита населения.</span></li>
              </ul>
            </div>
          </section>

          <section class="story-chapter" id="pa-ch4">
            <div class="story-ch-head">
              <span class="story-ch-kicker">Глава 04 · За пределами электросетей</span>
              <h2 class="story-ch-title">Медицина, опреснение, дальний космос и термоядерный синтез</h2>
            </div>

            <p class="story-prose">Мирный атом никогда не ограничивался только генераторами на электростанциях. Изотопы и тепло ядерных установок работают в онкологических клиниках, опресняли морскую воду на побережье Каспия, снабжают энергией аппараты в межзвёздном пространстве и ведут к освоению управляемого термоядерного синтеза.</p>

            <div class="story-media-grid">
              ${beyondGrid.map(b => `
                <figure class="story-media-card">
                  <div class="story-media-photo">
                    ${renderZoomImg({
                      src: b.img,
                      alt: b.alt,
                      zoomCaption: b.zoomCaption,
                      imgClass: 'story-media-img',
                      imgStyle: `object-position: ${b.pos};`,
                      width: 640,
                      height: 400
                    })}
                  </div>
                  <figcaption class="story-media-body">
                    <span class="story-media-caption">${esc(b.caption)}</span>
                    <h3 class="story-card-title">${esc(b.title)}</h3>
                    <p class="story-card-text">${esc(b.text)}</p>
                  </figcaption>
                </figure>`).join('')}
            </div>
          </section>

          <section class="story-chapter" id="pa-ch5">
            <div class="story-ch-head">
              <span class="story-ch-kicker">Глава 05 · Настоящее и международные гарантии</span>
              <h2 class="story-ch-title">Мирный атом сегодня и инфраструктура нераспространения</h2>
            </div>

            <div class="story-prose-stack">
              <p class="story-prose">По данным системы МАГАТЭ PRIS (<em>Reference Data Series No.&nbsp;2</em>, издание 2026&nbsp;г., на 31.12.2025), в 31 стране мира действует 413 энергетических реакторов, обеспечивая стабильную базовую генерацию без выбросов парниковых газов при работе. Параллельно с гигаваттными блоками поколения III+ сооружаются новые станции в Азии, Европе и на Ближнем Востоке и развиваются атомные станции малой мощности (АСММ).</p>
              <p class="story-prose">Существенное место в глобальной инфраструктуре мирного атома занимает Казахстан. С 1949 года Ульбинский металлургический завод (УМЗ) в Усть-Каменогорске производит компоненты ядерного топлива, с 1967 года в Институте ядерной физики под Алматы работает исследовательский реактор ВВР-К, а НАК «Казатомпром» (с 1997 г.) остаётся мировым лидером по добыче природного урана.</p>
              <p class="story-prose">В 2017–2019 годах на площадке УМЗ в Усть-Каменогорске был создан и заполнен Банк низкообогащённого урана МАГАТЭ (резерв 90 тонн гексафторида урана UF₆) — международный механизм гарантированных поставок для государств с мирными ядерными программами, позволяющий получать топливо для АЭС без развёртывания собственных обогатительных мощностей.</p>
            </div>

            <div class="story-media-grid">
              <figure class="story-media-card">
                <div class="story-media-photo">
                  ${renderZoomImg({
                    src: 'img/peaceful/iaea_vienna.jpg',
                    alt: 'Венский международный центр — штаб-квартира МАГАТЭ в Вене',
                    zoomCaption: 'Венский международный центр на Дунае — штаб-квартира Международного агентства по атомной энергии (МАГАТЭ), учреждённого в 1957 г. (CC0).',
                    imgClass: 'story-media-img',
                    width: 640,
                    height: 426
                  })}
                </div>
                <figcaption class="story-media-body">
                  <span class="story-media-caption">Вена, Австрия · С 1957 года</span>
                  <h3 class="story-card-title">Штаб-квартира МАГАТЭ</h3>
                  <p class="story-card-text">Международное агентство по атомной энергии объединяет систему гарантий нераспространения, стандарты ядерной безопасности и открытую базу эксплуатации реакторов PRIS, по которой отслеживается развитие мировой отрасли.</p>
                </figcaption>
              </figure>

              <figure class="story-media-card">
                <div class="story-media-photo">
                  ${renderZoomImg({
                    src: 'img/peaceful/iaea_leu_bank.jpg',
                    alt: 'Контейнеры с низкообогащённым ураном в хранилище Банка НОУ МАГАТЭ на Ульбинском металлургическом заводе',
                    zoomCaption: 'Хранилище Банка низкообогащённого урана МАГАТЭ на территории Ульбинского металлургического завода (Усть-Каменогорск, Казахстан, CC BY 2.0).',
                    imgClass: 'story-media-img',
                    imgStyle: 'object-position: center 20%;',
                    width: 640,
                    height: 426
                  })}
                </div>
                <figcaption class="story-media-body">
                  <span class="story-media-caption">Усть-Каменогорск, Казахстан · УМЗ · 2017–2019</span>
                  <h3 class="story-card-title">Банк низкообогащённого урана МАГАТЭ</h3>
                  <p class="story-card-text">Специализированное хранилище на 90 т UF₆ с обогащением до 4,95 % по ²³⁵U выступает страховым резервом последней очереди для государств-членов МАГАТЭ на случай сбоя коммерческих поставок топлива.</p>
                </figcaption>
              </figure>
            </div>

            <div class="story-sources">
              <h3 class="story-card-title">Источники и архив снимков</h3>
              <ul class="story-sources-list">
                <li>Поваров В. П., Асмолов В. Г., Украинцев В. Ф., Яуров С. В., Юдин А. В. «Атомные электростанции с реакторами типа ВВЭР/PWR. Анализ, тенденции, перспективы» (НИЯУ МИФИ, 2025) [КН], глава 1 (с. 31–72, генеалогическое древо с. 39 © Яуров С.В.) и раздел 2.2 (с. 168–185).</li>
                <li>МАГАТЭ: база данных PRIS (2026), документы INSAG-4 / INSAG-10, материалы по Банку НОУ в Усть-Каменогорске.</li>
                <li>Госкорпорация «Росатом» и ОКБ «Гидропресс», АО «НАК «Казатомпром», АО «УМЗ», РГП ИЯФ РК, НЯЦ РК (токамак КТМ), ITER Organization, NASA / JPL (программа «Вояджер»).</li>
                <li>Фотографии: открытые архивы Wikimedia Commons (Общественное достояние, CC0, CC BY 2.0/4.0, CC BY-SA 2.0/3.0/4.0, Attribution), архив МАГАТЭ, архив РИА Новости, Министерство энергетики США (US DOE) и медиатека проекта.</li>
              </ul>
            </div>
          </section>
        `;
      },
      nextStory: { key: 'history', kicker: 'Связанная хроника', title: 'История атома: от догадки Демокрита до кварков' }
    }
  };

  // --- Полноширинная страница «Об авторе» (#hub/about и алиас #hub/site-history) ---

  function renderAboutPage() {
    return `
      <div class="about-shell">
        <div class="story-topbar">
          <button type="button" class="hub-btn hub-btn-ghost" data-hub-back>← На главную</button>
        </div>

        <header class="about-header">
          <h1 class="about-title" tabindex="-1">Об авторе и проекте</h1>
          <p class="about-byline">Қасымхан Темірлан Ғаниұлы · 11 класс, KAIS School, Алматы</p>
          <div class="about-links">
            <a class="hub-btn hub-btn-ghost about-link-btn" href="https://github.com/tima0011/vver-1200-simulator" target="_blank" rel="noopener noreferrer">GitHub проекта ↗</a>
            <a class="hub-btn hub-btn-ghost about-link-btn" href="https://t.me/reactor_lab_kz" target="_blank" rel="noopener noreferrer">Telegram-канал ↗</a>
            <button type="button" class="hub-btn hub-btn-ghost about-link-btn" data-hub-theory="verification">Верификация и автотесты →</button>
          </div>
        </header>

        <div class="about-grid">
          <section class="about-card">
            <h2 class="about-card-title">Зачем сделан ReactorLab</h2>
            <p class="about-p">У проекта две главные цели. Первая — чтобы любой школьник или студент мог разобраться в атомной инженерии без лишнего барьера. На практике часто не хватает наглядных материалов или мешает языковой барьер: хочется, чтобы каждый мог спокойно пройти путь от устройства атома и истории отрасли до учебной модели энергоблока ВВЭР-1200 и проверить физику руками.</p>
            <p class="about-p">Вторая цель связана с Казахстаном. Память о Чернобыле до сих пор вызывает тревогу вокруг слова «АЭС» — многим кажется, что любая станция устроена так же, как РБМК-1000 в 1986&nbsp;году. ReactorLab сделан не ради лозунгов, а ради ясности: когда видно, как работают физические обратные связи, многоэшелонированные барьеры и системы безопасности блоков поколения III+, страх уступает место пониманию.</p>

            <ol class="about-steps about-steps--3" role="list">
              <li class="about-step">
                <span class="about-step-tag">Сейчас</span>
                <p class="about-step-text">Отладка модели ВВЭР-1200 (В-491), базовый курс с нуля, открытый код и 14 автотестов физики.</p>
              </li>
              <li class="about-step">
                <span class="about-step-tag">Ближайший шаг</span>
                <p class="about-step-text">Сделать платформу полезной для школ и вузов города и Казахстана; добавить казахский и английский языки (RU / KK / EN) и студенческий практикум.</p>
              </li>
              <li class="about-step">
                <span class="about-step-tag">В перспективе</span>
                <p class="about-step-text">Учебные модели установок ИЯФ РК (ВВР-К и критический стенд) и открытый ресурс для аудитории за пределами страны.</p>
              </li>
            </ol>
          </section>

          <div class="about-stack">
            <section class="about-card">
              <h2 class="about-card-title">Кто делает сайт</h2>
              <p class="about-p">Меня зовут Қасымхан Темірлан Ғаниұлы, я учусь в 11 классе KAIS School в Алматы.</p>
              <p class="about-p">В физику я попал почти случайно: раньше в планах был спорт, пока в 8-м классе не оказался на сборах при РФМШ. Там впервые стало по-настоящему интересно разбираться, как устроены физические процессы, а к старшим классам пришлось серьёзно наверстать школьную математику с нуля. Выбирая направление для поступления, я колебался между космонавтикой и атомной инженерией — в итоге выбрал атомную энергетику, потому что здесь вижу конкретные и важные задачи для Казахстана.</p>
              <p class="about-p">Веб-разработку начал осваивать сам после первого онлайн-хакатона: тогда стало понятно, что рабочие проекты можно собирать с нуля, не дожидаясь готовых шаблонов. После пары небольших сайтов появилась идея ReactorLab — объединить код с будущей профессией и сделать наглядный учебный инструмент, которого самому не хватало в начале пути.</p>
            </section>

            <section class="about-card">
              <h2 class="about-card-title">Открытость и проверка модели</h2>
              <p class="about-p">ReactorLab — учебный симулятор базовых принципов, а не расчётный инженерный код. Параметры ВВЭР-1200 (В-491), маркировка сред по ГОСТ 14202-69 и 3D-геометрия сверены с учебником НИЯУ МИФИ [КН] и документацией, а все оценочные коэффициенты и допущения явно помечены знаком ◇.</p>
              <p class="about-p">Первичная экспертиза расчётной модели, обзоров и каталога вузов проведена в профильной лаборатории ИЯФ РК (декабрь 2026&nbsp;г.); замечания учтены в версии 6.1.0. Исходный код, перечень упрощений и автоматические проверки открыты на GitHub и во вкладке «Верификация».</p>
              <div class="about-card-actions">
                <a class="about-inline-link" href="https://github.com/tima0011/vver-1200-simulator" target="_blank" rel="noopener noreferrer">Исходный код на GitHub ↗</a>
                <button type="button" class="about-inline-link" data-hub-theory="verification">Открыть вкладку «Верификация» →</button>
              </div>
            </section>
          </div>
        </div>

        <footer class="about-footer-nav">
          <button type="button" class="hub-btn hub-btn-ghost" data-hub-back>← Вернуться на главную</button>
        </footer>
      </div>`;
  }

  // --- Сборка страницы хроники ---

  function renderStoryHtml(key) {
    if (key === 'about' || key === 'site-history') {
      return renderAboutPage();
    }
    const story = STORIES[key];
    if (!story) return '';

    const heroCapHtml = story.heroVisual.caption
      ? `<figcaption class="story-hero-caption">${esc(story.heroVisual.caption)}</figcaption>`
      : '';

    const heroVisualHtml = `
      <figure class="story-hero-art">
        <div class="story-hero-visual story-hero-visual--photo">
          ${renderZoomImg({
            src: story.heroVisual.src,
            alt: story.heroVisual.alt,
            zoomCaption: story.heroVisual.zoomCaption || story.heroVisual.caption || '',
            imgClass: 'story-hero-img',
            imgStyle: story.heroVisual.pos ? `object-position: ${story.heroVisual.pos};` : '',
            width: 640,
            height: 440
          })}
        </div>
        ${heroCapHtml}
      </figure>`;

    const tocHtml = story.chapters.map((ch, idx) => `
      <button
        type="button"
        class="story-toc-btn${idx === 0 ? ' is-active' : ''}"
        data-story-toc="${esc(ch.id)}"
        aria-current="${idx === 0 ? 'true' : 'false'}"
      >${esc(ch.nav)}</button>`).join('');

    const nextHtml = story.nextStory
      ? `<div class="story-next-card">
          <div>
            <span class="story-next-kicker">${esc(story.nextStory.kicker)}</span>
            <button type="button" class="story-next-btn" data-hub-subpage="${esc(story.nextStory.key)}">${esc(story.nextStory.title)}</button>
          </div>
          <span class="story-next-arrow" aria-hidden="true">→</span>
        </div>`
      : '';

    return `
      <div class="story-shell">
        <div class="story-topbar">
          <button type="button" class="hub-btn hub-btn-ghost" data-hub-back>← На главную</button>
          <span class="story-topbar-rubric">${esc(story.rubric)}</span>
        </div>

        <header class="story-masthead">
          <div class="story-mast-copy">
            <div class="story-kicker">${esc(story.kicker)}</div>
            <h1 class="story-title" tabindex="-1">${esc(story.title)}</h1>
            <p class="story-lead">${esc(story.lead)}</p>
          </div>
          ${heroVisualHtml}
        </header>

        <div class="story-mobile-sticky" aria-label="Навигация по главам">
          <div class="story-sticky-progress" aria-hidden="true">
            <div class="story-progress-fill" data-story-progress></div>
          </div>
          <div class="story-sticky-bar">
            <span class="story-sticky-cur" data-story-current-label>${esc(story.chapters[0]?.nav || story.title)}</span>
            <span class="story-sticky-pct" data-story-pct>0%</span>
            <button type="button" class="story-sticky-toc-btn" aria-expanded="false">Главы ▾</button>
          </div>
          <div class="story-sticky-drawer" hidden>
            <div class="story-sticky-list">${tocHtml}</div>
            <button type="button" class="story-sticky-top-btn" data-story-top>↑ В начало статьи</button>
          </div>
        </div>

        <div class="story-layout">
          <aside class="story-rail" aria-label="Содержание раздела">
            <div class="story-toc-card">
              <div class="story-toc-head">
                <span>Содержание</span>
                <span class="story-progress-pct" data-story-pct>0%</span>
              </div>
              <div class="story-progress-track" aria-hidden="true">
                <div class="story-progress-fill" data-story-progress></div>
              </div>
              <nav class="story-toc-nav" aria-label="Главы раздела">
                ${tocHtml}
              </nav>
            </div>
          </aside>

          <div class="story-main">
            ${story.renderBody()}
            <footer class="story-end-nav">
              <button type="button" class="hub-btn hub-btn-ghost" data-hub-back>← Вернуться на главную</button>
              ${nextHtml}
            </footer>
          </div>
        </div>
      </div>`;
  }

  // --- Нативный <dialog>-лайтбокс для просмотра архивных изображений ---

  function ensureLightboxDialog() {
    let dialog = document.getElementById('storyLightboxDialog');
    if (dialog) return dialog;

    dialog = document.createElement('dialog');
    dialog.id = 'storyLightboxDialog';
    dialog.className = 'story-lightbox';
    dialog.setAttribute('closedby', 'any');
    dialog.setAttribute('aria-labelledby', 'storyLightboxCaption');
    dialog.innerHTML = `
      <div class="story-lightbox-inner">
        <div class="story-lightbox-bar">
          <span class="story-lightbox-hint">Нажмите Esc или кликните вне снимка, чтобы закрыть</span>
          <div class="story-lightbox-actions">
            <button type="button" class="story-lightbox-zoom-btn" id="storyLightboxZoom" aria-pressed="false">2× масштаб</button>
            <form method="dialog">
              <button type="submit" class="story-lightbox-close" aria-label="Закрыть просмотр">✕</button>
            </form>
          </div>
        </div>
        <figure class="story-lightbox-figure">
          <img id="storyLightboxImg" class="story-lightbox-img" src="" alt="">
          <figcaption id="storyLightboxCaption" class="story-lightbox-caption"></figcaption>
        </figure>
      </div>`;

    document.body.appendChild(dialog);

    const zoomBtn = dialog.querySelector('#storyLightboxZoom');
    if (zoomBtn) {
      zoomBtn.addEventListener('click', () => {
        const nextZoomed = !dialog.classList.contains('is-zoomed');
        dialog.classList.toggle('is-zoomed', nextZoomed);
        zoomBtn.setAttribute('aria-pressed', nextZoomed ? 'true' : 'false');
        zoomBtn.textContent = nextZoomed ? '1× вписать' : '2× масштаб';
      });
    }

    // Fallback для браузеров без нативной поддержки closedby="any"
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
      const opener = dialog._returnFocusEl;
      dialog._returnFocusEl = null;
      if (opener && typeof opener.focus === 'function' && document.contains(opener)) {
        opener.focus();
      }
    });

    return dialog;
  }

  function openLightbox(triggerBtn) {
    const src = triggerBtn.dataset.zoomSrc;
    if (!src) return;
    const dialog = ensureLightboxDialog();
    const imgEl = dialog.querySelector('#storyLightboxImg');
    const capEl = dialog.querySelector('#storyLightboxCaption');
    dialog.classList.toggle('story-lightbox--wide', triggerBtn.dataset.zoomWide === '1');
    dialog.classList.remove('is-zoomed');
    const zoomBtn = dialog.querySelector('#storyLightboxZoom');
    if (zoomBtn) {
      zoomBtn.setAttribute('aria-pressed', 'false');
      zoomBtn.textContent = '2× масштаб';
    }
    if (imgEl) {
      imgEl.src = src;
      imgEl.alt = triggerBtn.dataset.zoomAlt || '';
    }
    if (capEl) {
      capEl.textContent = triggerBtn.dataset.zoomCaption || triggerBtn.dataset.zoomAlt || '';
    }
    dialog._returnFocusEl = triggerBtn;
    if (typeof dialog.showModal === 'function' && !dialog.open) {
      dialog.showModal();
    }
  }

  // --- Интерактивность: вкладки, лайтбокс, поповер схемы, scrollspy и прогресс чтения ---

  let activeCleanup = null;

  function closeOpenPopovers(rootEl) {
    if (!rootEl) return;
    rootEl.querySelectorAll('[popover]').forEach(pop => {
      if (typeof pop.hidePopover === 'function') {
        try {
          if (pop.matches && pop.matches(':popover-open')) pop.hidePopover();
        } catch (_err) {}
      }
    });
  }

  function unmount() {
    if (typeof activeCleanup === 'function') {
      activeCleanup();
      activeCleanup = null;
    }
    closeOpenPopovers(document);
    const lb = document.getElementById('storyLightboxDialog');
    if (lb && lb.open) lb.close();
  }

  function mount(container, scrollRoot) {
    unmount();
    if (!container) return;

    const scroller = scrollRoot || container;
    const cleanups = [];

    // 1. Вкладки (role="tablist" + клавиатура + beforematch + мобильный пейджер)
    container.querySelectorAll('[data-story-tabs]').forEach(box => {
      const tabList = box.querySelector('.story-tablist');
      const tabs = Array.from(box.querySelectorAll('[role="tab"]'));
      const panels = Array.from(box.querySelectorAll('[role="tabpanel"]'));
      const prevBtn = box.querySelector('[data-story-tab-prev]');
      const nextBtn = box.querySelector('[data-story-tab-next]');
      const counterEl = box.querySelector('[data-story-tab-counter]');

      const selectTab = (tabBtn, moveFocus) => {
        if (!tabBtn) return;
        const targetId = tabBtn.dataset.storyTabTarget;
        const idx = tabs.indexOf(tabBtn);
        tabs.forEach(t => {
          const isSel = t === tabBtn;
          t.setAttribute('aria-selected', isSel ? 'true' : 'false');
          t.setAttribute('tabindex', isSel ? '0' : '-1');
        });
        panels.forEach(p => {
          const isMatch = p.id === targetId;
          if (isMatch) {
            p.removeAttribute('hidden');
            p.setAttribute('tabindex', '0');
          } else {
            p.setAttribute('hidden', 'until-found');
            p.setAttribute('tabindex', '-1');
          }
        });
        if (prevBtn) prevBtn.disabled = idx <= 0;
        if (nextBtn) nextBtn.disabled = idx < 0 || idx >= tabs.length - 1;
        if (counterEl && idx >= 0) counterEl.textContent = `${idx + 1} / ${tabs.length}`;
        if (tabList && tabList.scrollWidth > tabList.clientWidth + 4) {
          const targetLeft = tabBtn.offsetLeft - (tabList.clientWidth - tabBtn.offsetWidth) / 2;
          tabList.scrollLeft = Math.max(0, targetLeft);
        }
        if (moveFocus) tabBtn.focus();
      };

      const stepTab = (delta) => {
        const cur = tabs.findIndex(t => t.getAttribute('aria-selected') === 'true');
        const next = Math.max(0, Math.min(tabs.length - 1, (cur < 0 ? 0 : cur) + delta));
        if (next !== cur && tabs[next]) {
          selectTab(tabs[next], false);
          if (window.sound && typeof window.sound.click === 'function') window.sound.click(640);
        }
      };

      if (prevBtn) {
        const onPrev = () => stepTab(-1);
        prevBtn.addEventListener('click', onPrev);
        cleanups.push(() => prevBtn.removeEventListener('click', onPrev));
      }
      if (nextBtn) {
        const onNext = () => stepTab(1);
        nextBtn.addEventListener('click', onNext);
        cleanups.push(() => nextBtn.removeEventListener('click', onNext));
      }

      tabs.forEach((tab, idx) => {
        const onClick = () => {
          selectTab(tab, false);
          if (window.sound && typeof window.sound.click === 'function') window.sound.click(640);
        };
        const onKeydown = e => {
          let nextIdx = -1;
          if (e.key === 'ArrowRight') nextIdx = (idx + 1) % tabs.length;
          else if (e.key === 'ArrowLeft') nextIdx = (idx - 1 + tabs.length) % tabs.length;
          else if (e.key === 'Home') nextIdx = 0;
          else if (e.key === 'End') nextIdx = tabs.length - 1;
          if (nextIdx >= 0) {
            e.preventDefault();
            selectTab(tabs[nextIdx], true);
          }
        };
        tab.addEventListener('click', onClick);
        tab.addEventListener('keydown', onKeydown);
        cleanups.push(() => {
          tab.removeEventListener('click', onClick);
          tab.removeEventListener('keydown', onKeydown);
        });
      });

      panels.forEach(panel => {
        const onBeforeMatch = () => {
          const ownerTab = tabs.find(t => t.dataset.storyTabTarget === panel.id);
          if (ownerTab) selectTab(ownerTab, false);
        };
        panel.addEventListener('beforematch', onBeforeMatch);
        cleanups.push(() => panel.removeEventListener('beforematch', onBeforeMatch));
      });
    });

    // 2. Лайтбокс для увеличения архивных изображений и закрытие поповеров схемы перед переходом
    const onZoomClick = e => {
      const btn = e.target.closest('[data-story-zoom]');
      if (!btn || !container.contains(btn)) return;
      openLightbox(btn);
      if (window.sound && typeof window.sound.click === 'function') window.sound.click(660);
    };
    const onPopoverAction = e => {
      const actionBtn = e.target.closest('[data-story-close-popover]');
      if (!actionBtn || !container.contains(actionBtn)) return;
      const pop = document.getElementById(actionBtn.dataset.storyClosePopover);
      if (!pop) return;
      pop.classList.remove('is-open-fallback');
      if (typeof pop.hidePopover === 'function') {
        try {
          if (pop.matches && pop.matches(':popover-open')) pop.hidePopover();
        } catch (_err) {}
      }
    };
    const vverPin = container.querySelector('#storyVver491Trigger');
    const vverPop = container.querySelector('#storyVver491Popover');
    const supportsNativePopover = Boolean(
      vverPop
      && typeof vverPop.showPopover === 'function'
      && (!window.CSS || !CSS.supports || CSS.supports('selector(:popover-open)'))
    );
    if (vverPin && vverPop && !supportsNativePopover) {
      const closeFallbackPop = (restoreFocus = false) => {
        if (!vverPop.classList.contains('is-open-fallback')) return;
        vverPop.classList.remove('is-open-fallback');
        vverPin.setAttribute('aria-expanded', 'false');
        if (restoreFocus) vverPin.focus();
      };
      const toggleFallback = (e) => {
        e.preventDefault();
        e.stopPropagation();
        const nextOpen = !vverPop.classList.contains('is-open-fallback');
        vverPop.classList.toggle('is-open-fallback', nextOpen);
        vverPin.setAttribute('aria-expanded', nextOpen ? 'true' : 'false');
      };
      const onDocClickPop = (e) => {
        if (!vverPop.classList.contains('is-open-fallback')) return;
        if (vverPop.contains(e.target) || vverPin.contains(e.target)) return;
        closeFallbackPop(false);
      };
      const onDocKeyPop = (e) => {
        if (e.key === 'Escape') closeFallbackPop(true);
      };
      vverPin.addEventListener('click', toggleFallback);
      document.addEventListener('click', onDocClickPop);
      document.addEventListener('keydown', onDocKeyPop);
      cleanups.push(() => {
        vverPin.removeEventListener('click', toggleFallback);
        document.removeEventListener('click', onDocClickPop);
        document.removeEventListener('keydown', onDocKeyPop);
      });
    }
    container.addEventListener('click', onPopoverAction, { capture: true });
    container.addEventListener('click', onZoomClick);
    cleanups.push(() => {
      container.removeEventListener('click', onPopoverAction, { capture: true });
      container.removeEventListener('click', onZoomClick);
    });

    // 2.5. Подписи столбцов для карточной вёрстки таблиц на мобильных экранах
    container.querySelectorAll('.story-table').forEach(tbl => {
      const headers = Array.from(tbl.querySelectorAll('thead th')).map(th => th.textContent.trim());
      tbl.querySelectorAll('tbody tr').forEach(tr => {
        Array.from(tr.children).forEach((cell, idx) => {
          if ((cell.tagName === 'TD' || cell.tagName === 'TH') && headers[idx] && !cell.hasAttribute('data-label')) {
            cell.setAttribute('data-label', headers[idx]);
          }
        });
      });
    });

    // 3. Оглавление, липкая панель чтения, прогресс и scrollspy
    const chapters = Array.from(container.querySelectorAll('.story-chapter'));
    const tocButtons = Array.from(container.querySelectorAll('.story-toc-btn'));
    const progressEls = Array.from(container.querySelectorAll('[data-story-progress]'));
    const pctEls = Array.from(container.querySelectorAll('[data-story-pct]'));
    const curLabelEl = container.querySelector('[data-story-current-label]');
    const railEl = container.querySelector('.story-rail');
    const stickyBar = container.querySelector('.story-mobile-sticky');
    const stickyToggle = container.querySelector('.story-sticky-toc-btn');
    const stickyDrawer = container.querySelector('.story-sticky-drawer');
    const stickyTopBtn = container.querySelector('[data-story-top]');

    const setStickyDrawerOpen = open => {
      if (!stickyToggle || !stickyDrawer) return;
      stickyDrawer.hidden = !open;
      stickyToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      stickyToggle.textContent = open ? 'Закрыть ✕' : 'Главы ▾';
    };

    if (stickyToggle && stickyDrawer) {
      const onToggle = () => setStickyDrawerOpen(stickyDrawer.hidden);
      const onDocClick = e => {
        if (!stickyDrawer.hidden && stickyBar && !stickyBar.contains(e.target)) {
          setStickyDrawerOpen(false);
        }
      };
      const onEsc = e => {
        if (e.key === 'Escape' && !stickyDrawer.hidden) setStickyDrawerOpen(false);
      };
      stickyToggle.addEventListener('click', onToggle);
      document.addEventListener('click', onDocClick);
      document.addEventListener('keydown', onEsc);
      cleanups.push(() => {
        stickyToggle.removeEventListener('click', onToggle);
        document.removeEventListener('click', onDocClick);
        document.removeEventListener('keydown', onEsc);
      });
    }

    if (stickyTopBtn) {
      const onTop = () => {
        setStickyDrawerOpen(false);
        const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        scroller.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
      };
      stickyTopBtn.addEventListener('click', onTop);
      cleanups.push(() => stickyTopBtn.removeEventListener('click', onTop));
    }

    const setActiveChapter = chapterId => {
      let activeLabel = '';
      tocButtons.forEach(btn => {
        const active = btn.dataset.storyToc === chapterId;
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-current', active ? 'true' : 'false');
        if (active && !activeLabel) activeLabel = btn.textContent.trim();
      });
      if (curLabelEl && activeLabel) curLabelEl.textContent = activeLabel;
    };

    tocButtons.forEach(btn => {
      const onClick = () => {
        setStickyDrawerOpen(false);
        const target = document.getElementById(btn.dataset.storyToc);
        if (target) {
          const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
          target.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
          setActiveChapter(target.id);
        }
        if (window.sound && typeof window.sound.click === 'function') window.sound.click(620);
      };
      btn.addEventListener('click', onClick);
      cleanups.push(() => btn.removeEventListener('click', onClick));
    });

    if (chapters.length) {
      const syncScrollState = () => {
        const maxScroll = Math.max(0, scroller.scrollHeight - scroller.clientHeight);
        const ratio = maxScroll > 0 ? Math.max(0, Math.min(1, scroller.scrollTop / maxScroll)) : 1;
        const pctText = `${Math.round(ratio * 100)}%`;
        progressEls.forEach(el => el.style.setProperty('--story-progress', ratio.toFixed(4)));
        pctEls.forEach(el => { el.textContent = pctText; });

        if (stickyBar && railEl) {
          const scrollerTop = scroller.getBoundingClientRect().top;
          stickyBar.style.top = `${Math.max(0, Math.round(scrollerTop))}px`;
          const stuck = railEl.getBoundingClientRect().bottom <= scrollerTop + 8;
          stickyBar.classList.toggle('is-stuck', stuck);
          if (!stuck) setStickyDrawerOpen(false);
        }

        if (maxScroll > 0 && scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 24) {
          setActiveChapter(chapters[chapters.length - 1].id);
          return;
        }
        const rootTop = scroller.getBoundingClientRect().top;
        let currentId = chapters[0].id;
        for (const ch of chapters) {
          if (ch.getBoundingClientRect().top - rootTop <= 150) {
            currentId = ch.id;
          }
        }
        setActiveChapter(currentId);
      };

      scroller.addEventListener('scroll', syncScrollState, { passive: true });
      window.addEventListener('resize', syncScrollState, { passive: true });
      cleanups.push(() => {
        scroller.removeEventListener('scroll', syncScrollState);
        window.removeEventListener('resize', syncScrollState);
      });

      if ('IntersectionObserver' in window) {
        const observer = new IntersectionObserver(() => {
          syncScrollState();
        }, { root: scroller, threshold: [0, 0.25] });
        chapters.forEach(ch => observer.observe(ch));
        cleanups.push(() => observer.disconnect());
      }

      syncScrollState();
    }

    activeCleanup = () => {
      cleanups.forEach(fn => fn());
    };
  }

  window.REACTOR_STORIES = {
    has: key => key === 'about' || key === 'site-history' || Boolean(key && Object.prototype.hasOwnProperty.call(STORIES, key)),
    register: (key, def) => {
      if (key && def) STORIES[key] = def;
    },
    ui: {
      esc,
      renderZoomImg,
      renderExhibitTabsWidget
    },
    render: renderStoryHtml,
    mount,
    unmount
  };
})();
