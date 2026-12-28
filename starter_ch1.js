/* ==========================================================================
   ReactorLab — Мир 1 («С нуля: атом и АЭС»), эталонная Глава 01:
   «Что такое ядерная энергия?»
   Ориентир: whatisnuclear.com/nuclear-energy + живые модели прямо в тексте
   (Ciechanowski / Mechanical Watch), без формул (формулы — в Главе 03):
     1) Сравнение плотности энергии 1 кг (честный масштаб / лог. шкала ×10)
     2) Canvas-симуляция деления ²³⁵U / ²³⁸U (медленный / быстрый нейтрон)
     3) Встроенный 3D-виджет vver1200_fuel_rod.glb (старт 1:1 с батарейкой AA
        и градуированной линейкой 0–150 мм, без перехвата wheel)
   Подключается перед learning_view.js.
   ========================================================================== */
(() => {
  'use strict';

  // Фиксированные справочные константы для сравнения ровно 1 кг топлива.
  // Эквивалент длины задан относительно тепловой энергии 1 кг угля (24 МДж/кг = 1 мм).
  const FUELS = [
    {
      id: 'wood',
      shortLabel: 'Дрова',
      name: 'Дрова сухие (1 кг)',
      mjPerKg: 16,
      efficiency: 0.35,
      kwhPerKg: 1.56,
      color: '#92400E',
      barColor: '#B45309',
      lengthMm: 16 / 24, // ~0.67 мм
      ratioLabel: 'в 1,5 раза меньше угля',
      sourceNote: 'Теплотворность сухой древесины ~16 МДж/кг, КПД ~35 %.'
    },
    {
      id: 'coal',
      shortLabel: 'Уголь',
      name: 'Каменный уголь (1 кг)',
      mjPerKg: 24,
      efficiency: 0.38,
      kwhPerKg: 2.53,
      color: '#334155',
      barColor: '#475569',
      lengthMm: 1.0,
      ratioLabel: 'эталон (1×)',
      sourceNote: 'Теплотворность ~24 МДж/кг, КПД угольной ТЭС ~38 %.'
    },
    {
      id: 'oil',
      shortLabel: 'Нефть',
      name: 'Нефть / бензин (1 кг)',
      mjPerKg: 44,
      efficiency: 0.40,
      kwhPerKg: 4.89,
      color: '#1E293B',
      barColor: '#0F172A',
      lengthMm: 44 / 24, // ~1.83 мм
      ratioLabel: 'в 1,8 раза больше угля',
      sourceNote: 'Теплотворность ~44 МДж/кг, КПД ~40 %.'
    },
    {
      id: 'vver',
      shortLabel: 'ВВЭР-1200 (U)',
      name: 'Топливо ВВЭР-1200 (1 кг U)',
      mjPerKg: 4320000,
      efficiency: 0.375,
      kwhPerKg: 450000,
      color: '#1D547E',
      barColor: '#0284C7',
      lengthMm: 4320000 / 24, // 180 000 мм = 180 м
      ratioLabel: 'в 180 000 раз больше угля',
      sourceNote: 'Выгорание ~50 МВт·сут/кг U (≈ 4,32 млн МДж/кг U), КПД ВВЭР-1200 = 1200 / 3200 = 37,5 %.'
    },
    {
      id: 'u235',
      shortLabel: 'Чистый ²³⁵U',
      name: 'Чистый ²³⁵U (1 кг, 100 % деление)',
      mjPerKg: 82000000,
      efficiency: 0.375,
      kwhPerKg: 8540000,
      color: '#0E7490',
      barColor: '#0891B2',
      lengthMm: 82000000 / 24, // ~3 416 667 мм = 3,42 км
      ratioLabel: 'в 3,4 млн раз больше угля',
      sourceNote: 'Теоретический предел полного деления (~82 млн МДж/кг) — ориентир для замкнутого цикла.'
    }
  ];

  const FUEL_MAP = Object.fromEntries(FUELS.map(f => [f.id, f]));

  const LOADS = {
    flat: { id: 'flat', label: 'Квартира (3000 кВт·ч/год)' },
    bulb: { id: 'bulb', label: 'Лампа 100 Вт' },
    ev: { id: 'ev', label: 'Электромобиль (18 кВт·ч/100 км)' }
  };

  function fmtRu(val, dec = 1) {
    if (!Number.isFinite(val)) return '—';
    const fixed = val.toFixed(dec);
    const parts = fixed.split('.');
    parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, '\u00A0');
    return parts.length > 1 ? `${parts[0]},${parts[1]}` : parts[0];
  }

  function fmtInt(val) {
    if (!Number.isFinite(val)) return '—';
    return String(Math.round(val)).replace(/\B(?=(\d{3})+(?!\d))/g, '\u00A0');
  }

  function ruPlural(n, one, few, many) {
    const r = Math.abs(Math.round(n));
    const m10 = r % 10;
    const m100 = r % 100;
    if (m10 === 1 && m100 !== 11) return one;
    if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return few;
    return many;
  }

  function formatLoadDuration(kwh, loadId) {
    if (loadId === 'ev') {
      const km = (kwh / 18) * 100;
      if (km >= 1000000) {
        const mln = km / 1000000;
        const orbits = Math.round(km / 40075);
        return `≈ ${fmtRu(mln, mln >= 10 ? 0 : 1)} млн км (≈ ${fmtInt(orbits)} витков Земли)`;
      }
      if (km >= 1000) return `≈ ${fmtInt(km)} км`;
      return `≈ ${fmtRu(km, km < 10 ? 1 : 0)} км`;
    }
    const powerKw = loadId === 'bulb' ? 0.1 : 3000 / 8760;
    const hours = kwh / powerKw;
    if (hours < 72) {
      return `≈ ${fmtRu(hours, hours < 10 ? 1 : 0)} ч`;
    }
    const days = hours / 24;
    if (days < 400) {
      const d = Math.round(days);
      return `≈ ${fmtInt(d)} ${ruPlural(d, 'день', 'дня', 'дней')}`;
    }
    const years = hours / 8760;
    const yRounded = years >= 1000 ? Math.round(years / 10) * 10 : Math.round(years);
    return `≈ ${fmtInt(yRounded)} ${ruPlural(yRounded, 'год', 'года', 'лет')}`;
  }

  function formatMj(mj) {
    if (mj >= 1000000) return `${fmtRu(mj / 1000000, mj >= 10000000 ? 0 : 2)} млн МДж`;
    return `${fmtInt(mj)} МДж`;
  }

  function formatKwh(kwh) {
    if (kwh >= 1000000) return `${fmtRu(kwh / 1000000, 2)} млн кВт·ч э.`;
    if (kwh >= 1000) return `${fmtInt(kwh)} кВт·ч э.`;
    return `${fmtRu(kwh, 2)} кВт·ч э.`;
  }

  function roundRectCompat(ctx, x, y, w, h, r) {
    if (typeof ctx.roundRect === 'function') {
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, r);
      return;
    }
    const rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.lineTo(x + w - rr, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
    ctx.lineTo(x + w, y + h - rr);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
    ctx.lineTo(x + rr, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
    ctx.lineTo(x, y + rr);
    ctx.quadraticCurveTo(x, y, x + rr, y);
    ctx.closePath();
  }

  function renderHtml() {
    return `
      <div class="mw-shell">
        <div class="mw-topbar">
          <button type="button" class="hub-btn hub-btn-ghost" data-hub-subpage="learn/starter">← К программе курса</button>
          <span class="mw-progress-label">Глава 01 из 10</span>
        </div>

        <article class="mw-article">
          <header class="mw-header">
            <span class="mw-kicker">Раздел I · Основы ядерной энергии</span>
            <h1 class="mw-title" tabindex="-1">Что такое ядерная энергия?</h1>
            <p class="mw-lead">Ядерная энергия — это энергия, запасённая не в топливе как химическом веществе, а в самой сердцевине атома. Один этот факт — плотность энергии в миллионы раз выше угля и нефти — объясняет почти всё: и крошечный размер топлива, и отсутствие дыма, и компактные отходы, и жёсткие требования к безопасности.</p>
            <div class="mw-meta-strip">~8 мин чтения · 3 живые модели · без формул (формулы и E = Δm·c² — в главе 03)</div>
          </header>

          <!-- РАЗДЕЛ 1 -->
          <section class="mw-section" aria-labelledby="mwSec1">
            <h2 class="mw-h2" id="mwSec1">1. Откуда вообще берётся энергия — и при чём здесь атомное ядро</h2>
            <p class="mw-p">Почти вся энергия, которой мы пользуемся каждый день, сводится к перестройке связей между частицами. Когда горит костёр, уголь в топке ТЭС или бензин в двигателе машины, перестраиваются только <strong>внешние электронные оболочки</strong> атомов. Сами ядра при этом не меняются: один акт химической реакции отдаёт лишь около <strong>4 эВ</strong> (электронвольт).</p>
            <p class="mw-p">Внутри крошечного ядра атома действуют совсем другие силы — <em>сильное взаимодействие</em>. Оно скрепляет протоны и нейтроны настолько прочно, что разорвать или пересобрать ядро в миллионы раз энергетичнее любой химической реакции. Когда одно тяжёлое ядро урана-235 делится пополам, выделяется около <strong>200 МэВ</strong> — примерно в <strong>50 миллионов раз больше</strong>, чем при сгорании одного атома углерода.</p>
            <p class="mw-p">Освободить энергию ядра можно двумя путями. Первый — <strong>деление</strong> тяжёлых ядер (например, урана-235): именно на этом работают все сегодняшние АЭС, включая ВВЭР-1200. Второй — <strong>термоядерный синтез</strong> лёгких ядер, как на Солнце; его учатся удерживать на установках вроде ИТЭР, и к нему мы вернёмся в главе 09.</p>
            <p class="mw-p">Ключевая мысль, без которой остальной разговор об АЭС теряет смысл: из одной лишь колоссальной <strong>плотности энергии</strong> автоматически следуют и главные преимущества атомной энергетики (микроскопический расход топлива, чистый воздух, компактные отходы), и её особенности (необходимость надёжной защиты, дорогостоящее строительство, строгий контроль).</p>
          </section>

          <!-- РАЗДЕЛ 2 · ПЛОТНОСТЬ ЭНЕРГИИ 1 КГ -->
          <section class="mw-section" aria-labelledby="mwSec2">
            <h2 class="mw-h2" id="mwSec2">2. Сколько энергии в одном килограмме: честный масштаб</h2>
            <p class="mw-p">Фразу «одна таблетка урана заменяет вагон угля» слышал почти каждый. Проблема таких сравнений в том, что на экране маленькую таблетку и куб угля часто рисуют примерно одного размера — мозг не считывает разницу в сотни тысяч раз, и факт превращается в пустой лозунг.</p>
            <p class="mw-p">Сравнивать честнее, если взять <strong>ровно один килограмм</strong> каждого топлива и перевести энергию в понятную длину. Представь, что энергия 1 кг каменного угля — это отрезок длиной всего <strong>1 миллиметр</strong> (примерно толщина монеты). Попереключай топливо и масштаб ниже.</p>

            <div class="mw-widget" id="mwDensityWidget">
              <div class="mw-density-top">
                <div class="mw-seg-tabs" role="tablist" aria-label="Режим шкалы сравнения">
                  <button type="button" class="mw-seg-tab is-active" role="tab" aria-selected="true" data-mw-dmode="linear">Честный масштаб (уголь = 1 мм)</button>
                  <button type="button" class="mw-seg-tab" role="tab" aria-selected="false" data-mw-dmode="log">Все 5 топлив · шкала ×10</button>
                </div>
              </div>

              <div class="mw-widget-canvas-wrap">
                <canvas class="mw-canvas" id="mwDensityCanvas" aria-label="Честное сравнение плотности энергии 1 кг топлива"></canvas>
              </div>

              <div class="mw-density-readouts">
                <div class="mw-density-stat mw-density-stat--coal">
                  <span class="mw-density-stat-label">1 кг каменного угля (эталон)</span>
                  <strong class="mw-density-stat-val" id="mwCoalLoadVal">≈ 7,4 ч</strong>
                  <span class="mw-density-stat-sub" id="mwCoalMeta">24 МДж тепла → 2,53 кВт·ч э. (КПД 38 %)</span>
                </div>
                <div class="mw-density-stat mw-density-stat--pick">
                  <span class="mw-density-stat-label" id="mwPickLabel">1 кг урана ВВЭР-1200</span>
                  <strong class="mw-density-stat-val" id="mwPickLoadVal">≈ 150 лет</strong>
                  <span class="mw-density-stat-sub" id="mwPickMeta">4,32 млн МДж тепла → 450 000 кВт·ч э. (КПД 37,5 %)</span>
                </div>
              </div>

              <div class="mw-widget-controls">
                <div class="mw-ctrl-group">
                  <span class="mw-ctrl-label">Выбери топливо (масса всегда ровно 1 кг)</span>
                  <div class="mw-btn-row" role="group" aria-label="Выбор топлива для сравнения">
                    <button type="button" class="mw-chip" data-mw-fuel="wood">Дрова</button>
                    <button type="button" class="mw-chip" data-mw-fuel="coal">Уголь</button>
                    <button type="button" class="mw-chip" data-mw-fuel="oil">Нефть</button>
                    <button type="button" class="mw-chip is-active" data-mw-fuel="vver">ВВЭР-1200 (U)</button>
                    <button type="button" class="mw-chip" data-mw-fuel="u235">Чистый ²³⁵U</button>
                  </div>
                </div>

                <div class="mw-ctrl-group">
                  <span class="mw-ctrl-label">На что потратим эту электроэнергию?</span>
                  <div class="mw-btn-row" role="group" aria-label="Выбор бытовой нагрузки">
                    <button type="button" class="mw-chip is-active" data-mw-load="flat">Квартира (3000 кВт·ч/год)</button>
                    <button type="button" class="mw-chip" data-mw-load="bulb">Лампа 100 Вт</button>
                    <button type="button" class="mw-chip" data-mw-load="ev">Электромобиль</button>
                  </div>
                </div>

                <p class="mw-note" id="mwDensityNote">Допущения оценки: КПД угольной ТЭС ~38 %, ВВЭР-1200 — 37,5 % (1200 / 3200 МВт), выгорание ~50 МВт·сут/кг U; электромобиль 18 кВт·ч/100 км. Длина шкалы строго пропорциональна тепловой энергии относительно 1 кг угля (24 МДж = 1 мм).</p>
              </div>
            </div>

            <p class="mw-p">Почему у «Топлива ВВЭР-1200» и «Чистого ²³⁵U» числа отличаются почти в 20 раз? В современном легководном реакторе обогащение по делящемуся урану-235 составляет всего 4–5 %, и за кампанию расходуется лишь около 5 % массы загруженного урана (а с учётом добычи и хвостов обогащения — примерно 1 % природного урана). Быстрые реакторы замкнутого цикла, о которых пойдёт речь в главе 08, позволяют вовлечь в работу и остальной уран-238 — приблизившись к теоретическому пределу в 82 млн МДж/кг.</p>
          </section>

          <!-- РАЗДЕЛ 3 · ДЕЛЕНИЕ ЯДРА -->
          <section class="mw-section" aria-labelledby="mwSec3">
            <h2 class="mw-h2" id="mwSec3">3. Как деление ядра превращает уран в тепло</h2>
            <p class="mw-p">Внутри ядра урана 92 положительных протона постоянно отталкиваются друг от друга. Удерживает их вместе только короткодействующее сильное взаимодействие со 143 нейтронами (у урана-235) или со 146 нейтронами (у урана-238). Эта конструкция огромна и еле держит равновесие.</p>
            <p class="mw-p">Чтобы расколоть ядро, нужен снаряд без электрического заряда — <strong>нейтрон</strong>. Протон или электрон оттолкнулись бы от оболочки или заряда ядра, а нейтрон спокойно проходит прямо внутрь. Когда ядро <strong>²³⁵U</strong> поглощает медленный нейтрон, оно мгновенно переходит в возбуждённое состояние, вытягивается как дрожащая капля воды и разрывается на два более лёгких осколка и 2–3 новых нейтрона.</p>
            <p class="mw-p"><strong>Откуда именно берётся тепло?</strong> Почти 80–85 % всей энергии уходит в скорость разлетающихся осколков. Они пролетают всего доли миллиметра сквозь твёрдую керамику таблетки, сталкиваются с соседними атомами и заставляют кристаллическую решётку колебаться быстрее. На уровне макромира эти микроскопические колебания мы и называем нагревом. Всё остальное в АЭС — обычная тепловая электростанция: вода забирает тепло, рождает пар, пар крутит турбину.</p>
            <p class="mw-p">В природном уране лишь <strong>0,72 %</strong> делящегося ²³⁵U, а остальные 99,28 % — это ²³⁸U. Кроме того, новорождённые нейтроны вылетают слишком быстрыми — чтобы они увереннее делили ²³⁵U, в ВВЭР их тормозит обычная вода (она здесь сразу и <em>теплоноситель</em>, и <em>замедлитель</em>). Для работы станции долю ²³⁵U поднимают до <strong>4–5 %</strong>. Для ядерного же заряда требуется свыше 90 % высокообогащённого урана или оружейного плутония — поэтому топливо АЭС физически не может взорваться как бомба.</p>
            <p class="mw-p">Проверь сам, как реагируют разные изотопы на медленный и быстрый нейтрон.</p>

            <div class="mw-widget" id="mwFissionWidget">
              <div class="mw-widget-canvas-wrap">
                <canvas class="mw-canvas" id="mwFissionCanvas" aria-label="Интерактивная модель попадания нейтрона в ядро урана-235 и урана-238"></canvas>
              </div>
              <div class="mw-widget-controls">
                <div class="mw-fission-grid">
                  <div class="mw-ctrl-group">
                    <span class="mw-ctrl-label">Изотоп урана</span>
                    <div class="mw-btn-row" role="group" aria-label="Выбор изотопа урана">
                      <button type="button" class="mw-chip is-active" data-mw-iso="235">²³⁵U (0,72 % — делится)</button>
                      <button type="button" class="mw-chip" data-mw-iso="238">²³⁸U (99,28 % — не делится)</button>
                    </div>
                  </div>
                  <div class="mw-ctrl-group">
                    <span class="mw-ctrl-label">Скорость нейтрона</span>
                    <div class="mw-btn-row" role="group" aria-label="Выбор скорости нейтрона">
                      <button type="button" class="mw-chip is-active" data-mw-speed="slow">Медленный (тепловой)</button>
                      <button type="button" class="mw-chip" data-mw-speed="fast">Быстрый</button>
                    </div>
                  </div>
                </div>
                <div class="mw-fission-actions">
                  <button type="button" class="hub-btn hub-btn-primary" id="mwFireNeutronBtn">Пустить нейтрон</button>
                  <button type="button" class="hub-btn hub-btn-ghost" id="mwResetNucleusBtn">Сброс</button>
                  <span class="mw-fission-status" id="mwFissionStatus" role="status">Выбрано: ²³⁵U и медленный нейтрон. Нажмите «Пустить нейтрон».</span>
                </div>
              </div>
            </div>
          </section>

          <!-- РАЗДЕЛ 4 · РЕАЛЬНЫЙ РАЗМЕР 3D -->
          <section class="mw-section" aria-labelledby="mwSec4">
            <h2 class="mw-h2" id="mwSec4">4. Как выглядит настоящее топливо ВВЭР-1200 в реальном размере</h2>
            <p class="mw-p">В кино и мультфильмах ядерное топливо любят рисовать как зелёную светящуюся жидкость. В действительности это твёрдая, очень плотная тёмно-серая керамика — спечённый <strong>диоксид урана (UO₂)</strong> с плотностью 10,4–10,7 г/см³ и температурой плавления около 2800 °C. Свежую таблетку до загрузки в реактор спокойно держат в руке в перчатке: природный и слабообогащённый уран излучает слабо.</p>
            <p class="mw-p">В российском реакторе ВВЭР-1200 одна таблетка имеет диаметр <strong>7,6 мм</strong>, высоту около <strong>11 мм</strong>, центральное отверстие Ø 1,2 мм (оно снижает температуру в центре керамики и собирает газы деления) и массу примерно <strong>5 г</strong> (около 4,4 г чистого урана). За кампанию она вырабатывает около 2000 кВт·ч электроэнергии — как восемь месяцев работы квартиры или ~800 кг сожжённого угля. (В западных реакторах PWR таблетка чуть толще и весит ~7 г — поэтому в англоязычных роликах говорят про «тонну угля».)</p>
            <p class="mw-p">Сотни таблеток складывают столбиком (3,73 м) внутрь герметичной трубки из циркониевого сплава <strong>Э-110</strong> длиной 4,031 м и толщиной стенки 0,685 мм — это <strong>твэл</strong>. 312 твэлов собирают в шестигранную кассету <strong>ТВС-2М</strong>, а 163 такие кассеты (50 856 трубок, ~87 т UO₂) образуют активную зону мощностью <strong>3200 МВт</strong> тепла и работают 12–18 месяцев между перегрузками.</p>
            <p class="mw-p">Сцена ниже сразу открыта в реальном масштабе <strong>1:1</strong> — сравни таблетку UO₂ с обычной пальчиковой батарейкой AA и линейкой 0–150 мм, затем переключись на срез оболочки Э-110 или весь твэл.</p>

            <div class="mw-widget mw-widget--3d" id="mwFuel3dWidget">
              <div class="mw-3d-stage" id="mwFuel3dCanvasWrap">
                <div class="mw-3d-overlay-hint">Потяните мышкой, чтобы повернуть 3D-модель</div>
                <div class="mw-3d-loading" id="mwFuel3dLoading">Загрузка 3D-модели твэла (vver1200_fuel_rod.glb)…</div>
              </div>

              <div class="mw-3d-dims" aria-label="Реальные габариты">
                <div class="mw-3d-dim">
                  <span class="mw-3d-dim-label">Таблетка UO₂ (1:1)</span>
                  <strong class="mw-3d-dim-val">Ø 7,6 × ~11 мм · ≈ 5 г</strong>
                </div>
                <div class="mw-3d-dim">
                  <span class="mw-3d-dim-label">Батарейка AA</span>
                  <strong class="mw-3d-dim-val">Ø 14,5 × 50,5 мм (в 2× толще, в 4,6× длиннее)</strong>
                </div>
                <div class="mw-3d-dim">
                  <span class="mw-3d-dim-label">Твэл ВВЭР-1200</span>
                  <strong class="mw-3d-dim-val">Ø 9,1 мм · длина 4,031 м</strong>
                </div>
              </div>

              <div class="mw-widget-controls">
                <div class="mw-3d-bar">
                  <div class="mw-btn-row" role="group" aria-label="Ракурсы 3D-модели твэла">
                    <button type="button" class="mw-chip is-active" data-mw-cam="pellet">1:1 с батарейкой AA</button>
                    <button type="button" class="mw-chip" data-mw-cam="cut">Срез оболочки Э-110</button>
                    <button type="button" class="mw-chip" data-mw-cam="all">Весь твэл и таблетка ×3</button>
                  </div>
                  <label class="mw-toggle-label">
                    <input type="checkbox" id="mwRodScaleToggle" checked>
                    <span>Батарейка AA и линейка 0–150 мм</span>
                  </label>
                </div>

                <div class="mw-range-row">
                  <label class="mw-ctrl-label" for="mwRodSlideRange">Выдвинуть таблетки UO₂ из оболочки</label>
                  <output class="mw-ctrl-out" id="mwRodSlideOut" for="mwRodSlideRange">0 %</output>
                </div>
                <input type="range" class="mw-range" id="mwRodSlideRange" min="0" max="100" step="1" value="0">

                <div class="mw-3d-footer">
                  <p class="mw-note" id="mwRodCaption">Крупный план 1:1: таблетка UO₂ (Ø 7,6 × ~11 мм ◇) почти в два раза тоньше и в 4,6 раза короче обычной батарейки AA (Ø 14,5 × 50,5 мм).</p>
                  <button type="button" class="mw-inline-link" data-hub-launch="core" data-hub-core-sub="fuelrod">Открыть полную 3D-сцену активной зоны →</button>
                </div>
              </div>
            </div>
          </section>

          <!-- РАЗДЕЛ 5 · КЛИМАТ И ОТХОДЫ -->
          <section class="mw-section" aria-labelledby="mwSec5">
            <h2 class="mw-h2" id="mwSec5">5. Воздух, климат и отходы: две стороны высокой плотности энергии</h2>
            <p class="mw-p">Частый вопрос: «Если станция ничего не сжигает, зачем из гигантских башен-градирен валит белый дым?» Это не дым и не радиоактивный пар, а обычный чистый водяной пар <strong>третьего</strong>, внешнего контура охлаждения — он даже не касается воды внутри реактора. Во время работы АЭС вообще не выбрасывает CO₂, сажу, оксиды серы и азота.</p>
            <p class="mw-p">Если же честно посчитать весь жизненный цикл — добычу урана, обогащение, бетон, сталь, стройку и вывод блока из эксплуатации, — по сводке Межправительственной группы экспертов по изменению климата (IPCC AR5) медиана АЭС составляет <strong>12 г CO₂-экв/кВт·ч</strong> (по более новой оценке UNECE 2021 — 5,1–6,4 г). Это на одном уровне с ветром и в десятки раз ниже газа (490 г) и угля (820 г). При этом АЭС работает круглосуточно независимо от ветра и облаков и занимает крошечную площадь по сравнению с солнечными и ветровыми полями той же мощности.</p>
            <p class="mw-p">Обратная сторона плотности энергии — <strong>отработанное ядерное топливо (ОЯТ)</strong>. Его физический объём поразительно мал: если бы вся электроэнергия в жизни одного человека пришла только от АЭС, объём его высокоактивных отходов уместился бы в банку 0,33 л — и 100 % этих отходов твёрдые и герметично изолированы, а не растворены в воздухе, которым мы дышим.</p>
            <p class="mw-p">Но говорить, что «проблемы отходов не существует», тоже нечестно. После выгрузки из реактора ОЯТ остаётся сильно радиоактивным и продолжает выделять остаточное тепло: первые годы сборки охлаждаются в глубоком бассейне выдержки, потом их убирают в сухие герметичные контейнеры. Долгоживущие изотопы требуют надёжной изоляции на сотни и тысячи лет — при этом около <strong>95 % массы ОЯТ</strong> составляет всё ещё неизрасходованный уран-238 и примерно 1 % плутоний, которые можно перерабатывать в свежее топливо (подробно — в главах 07 и 08).</p>

            <div class="mw-facts-grid" aria-label="Справочные факты">
              <div class="mw-fact-card">
                <span class="mw-fact-label">Углеродный след (IPCC AR5)</span>
                <strong class="mw-fact-val">12 г CO₂/кВт·ч</strong>
                <span class="mw-fact-sub">против 490 г у газа и 820 г у угля; на самой станции выбросов 0</span>
              </div>
              <div class="mw-fact-card">
                <span class="mw-fact-label">Выигрыш по массе топлива</span>
                <strong class="mw-fact-val">~180 000×</strong>
                <span class="mw-fact-sub">1 кг урана в ВВЭР-1200 даёт столько же электричества, сколько ~180 т угля</span>
              </div>
              <div class="mw-fact-card">
                <span class="mw-fact-label">Одна загрузка ВВЭР-1200</span>
                <strong class="mw-fact-val">~87 т UO₂</strong>
                <span class="mw-fact-sub">163 кассеты ТВС-2М · 3200 МВт тепла · 12–18 мес. работы</span>
              </div>
            </div>
          </section>

          <!-- РАЗДЕЛ 6 · ЧЕСТНО О МИНУСАХ -->
          <section class="mw-section" aria-labelledby="mwSec6">
            <h2 class="mw-h2" id="mwSec6">6. Честно о минусах: почему мир ещё не перешёл полностью на АЭС</h2>
            <p class="mw-p">Если у атомной энергетики такая высокая плотность энергии, ровная выработка 24/7 и минимальные выбросы, почему на неё приходится лишь около десятой части мировой генерации? У технологии есть четыре вполне реальных ограничения — без понимания их разговор превратился бы в рекламу.</p>

            <div class="mw-limits-grid">
              <article class="mw-limit-card">
                <h3 class="mw-limit-title">1. Дорогая и долгая стройка</h3>
                <p class="mw-limit-text">Атомное топливо стоит недорого, но сам энергоблок требует миллиардов долларов на старте и 6–10 лет строительства. Значительная часть цены — двойная железобетонная гермооболочка, 4-кратное резервирование систем безопасности и жёсткие проверки каждого сварного шва.</p>
              </article>
              <article class="mw-limit-card">
                <h3 class="mw-limit-title">2. ОЯТ и политические споры</h3>
                <p class="mw-limit-text">Инженерно задача хранения решена: сухие контейнеры, переработка и глубинное геологическое хранилище (как «Онкало» в Финляндии). Но договориться о площадке на тысячи лет вперёд политически и общественно оказывается гораздо сложнее, чем построить саму станцию.</p>
              </article>
              <article class="mw-limit-card">
                <h3 class="mw-limit-title">3. Цена редких аварий и страх</h3>
                <p class="mw-limit-text">Крупные аварии (Чернобыль в 1986-м и Фукусима-1 в 2011-м) случаются крайне редко, но их последствия тяжёлые и надолго формируют общественное мнение. Современные блоки поколения 3+ вроде ВВЭР-1200 проектировались именно по этим урокам: пассивный отвод тепла без электричества и ловушка расплава под реактором.</p>
              </article>
              <article class="mw-limit-card">
                <h3 class="mw-limit-title">4. Технологии двойного назначения</h3>
                <p class="mw-limit-text">Сами таблетки для АЭС физически не взрываются как бомба, но заводы обогащения урана и радиохимической переработки ОЯТ при желании можно перенастроить под оружейные материалы. Поэтому вся мировая отрасль находится под постоянными инспекциями и контролем МАГАТЭ.</p>
              </article>
            </div>

            <p class="mw-p">Теперь у тебя есть общая картина: откуда в ядре берётся энергия, как мало топлива нужно, как выглядит настоящая таблетка UO₂ и с какими компромиссами приходится считаться. В следующей главе мы заглянем внутрь самого энергоблока и разберём, как устроен настоящий реактор ВВЭР-1200 — от корпуса под давлением 160 атмосфер до турбины и градирни.</p>
          </section>

          <!-- ФИНАЛ ГЛАВЫ -->
          <footer class="mw-chapter-end">
            <div class="mw-video-card">
              <span class="mw-video-kicker">Если хочется посмотреть видео по теме</span>
              <a class="mw-video-link" href="https://www.youtube.com/watch?v=KvjJ2VfyBbM&t=177s" target="_blank" rel="noopener noreferrer">
                <span class="mw-video-title">How a Nuclear Power Plant Generates Electricity From Atoms</span>
                <span class="mw-video-meta">YouTube · англ., от 2:57 ↗</span>
              </a>
            </div>
            <div class="mw-end-nav">
              <button type="button" class="hub-btn hub-btn-ghost" data-hub-subpage="learn/starter">← К программе курса</button>
              <span class="mw-end-next">Далее: Глава 02 · Как устроен ядерный реактор (ВВЭР-1200) (в разработке)</span>
            </div>
          </footer>
        </article>
      </div>`;
  }

  // ===========================================================================
  // ИНТЕРАКТИВ 1: ПЛОТНОСТЬ ЭНЕРГИИ 1 КГ (ЧЕСТНЫЙ МАСШТАБ / ШКАЛА ×10)
  // ===========================================================================
  function mountDensityWidget(container) {
    const canvas = container.querySelector('#mwDensityCanvas');
    const coalLoadEl = container.querySelector('#mwCoalLoadVal');
    const coalMetaEl = container.querySelector('#mwCoalMeta');
    const pickLabelEl = container.querySelector('#mwPickLabel');
    const pickLoadEl = container.querySelector('#mwPickLoadVal');
    const pickMetaEl = container.querySelector('#mwPickMeta');
    const noteEl = container.querySelector('#mwDensityNote');
    const modeBtns = Array.from(container.querySelectorAll('[data-mw-dmode]'));
    const fuelBtns = Array.from(container.querySelectorAll('[data-mw-fuel]'));
    const loadBtns = Array.from(container.querySelectorAll('[data-mw-load]'));
    if (!canvas) return () => {};

    const ctx = canvas.getContext('2d');
    if (!ctx) return () => {};

    const coal = FUEL_MAP.coal;
    let mode = 'linear'; // 'linear' | 'log'
    let fuelId = 'vver';
    let loadId = 'flat';

    function drawLinearMode(w, h, fuel) {
      const compact = w < 500;
      const padL = compact ? 18 : 28;
      const padR = compact ? 18 : 28;
      const plotW = w - padL - padR;

      // Верхний заголовок-контекст
      ctx.fillStyle = '#08131F';
      ctx.font = `700 ${compact ? 12 : 13.5}px Inter, sans-serif`;
      ctx.textAlign = 'left';
      const titleMap = {
        wood: 'Линейка 0–5 мм: 1 кг дров против 1 кг угля (уголь = 1 мм)',
        coal: 'Линейка 0–5 мм: эталон — 1 кг каменного угля = 1 мм',
        oil: 'Линейка 0–5 мм: 1 кг нефти против 1 кг угля (уголь = 1 мм)',
        vver: compact
          ? '1 кг урана ВВЭР-1200 = 180 м (уголь = 1 мм)'
          : 'Честная шкала длины: если 1 кг угля = 1 мм, то 1 кг урана ВВЭР-1200 = 180 метров',
        u235: compact
          ? '1 кг чистого ²³⁵U = 3,42 км (уголь = 1 мм)'
          : 'Честная шкала длины: если 1 кг угля = 1 мм, то 1 кг чистого ²³⁵U = 3,42 километра'
      };
      ctx.fillText(titleMap[fuel.id] || titleMap.vver, padL, 28);

      ctx.fillStyle = '#526679';
      ctx.font = `${compact ? 11 : 12}px Inter, sans-serif`;
      const subText = (fuel.id === 'wood' || fuel.id === 'coal' || fuel.id === 'oil')
        ? (compact
          ? 'Оба топлива рядом на линейке 0–5 мм.'
          : 'Оба топлива умещаются рядом на одной миллиметровой линейке (1 мм ≈ толщина монеты).')
        : (fuel.id === 'vver'
          ? (compact
            ? '≈ 2 футбольных поля · 180 000× длиннее угля.'
            : 'Это почти два футбольных поля подряд — в 180 000 раз длиннее миллиметровой полоски угля.')
          : (compact
            ? '≈ 40 мин пешком · 3,4 млн× длиннее 1 мм.'
            : 'Это 40 минут быстрым шагом пешком — в 3,4 миллиона раз длиннее 1 мм угля.'));
      ctx.fillText(subText, padL, 48);

      if (fuel.id === 'wood' || fuel.id === 'coal' || fuel.id === 'oil') {
        // Крупная миллиметровая линейка 0..5 мм
        const scaleY = 128;
        const barH = 26;
        const pxPerMm = plotW / 5;

        // Полоска эталона угля (вверху)
        const coalY = 76;
        ctx.fillStyle = '#475569';
        roundRectCompat(ctx, padL, coalY, Math.max(4, coal.lengthMm * pxPerMm), barH, 3);
        ctx.fill();
        ctx.fillStyle = '#08131F';
        ctx.font = `700 ${compact ? 11 : 12}px "JetBrains Mono", monospace`;
        ctx.fillText('1 кг угля = 1,0 мм (толщина монеты)', padL + coal.lengthMm * pxPerMm + 10, coalY + 17);

        // Полоска выбранного топлива
        const pickY = 114;
        ctx.fillStyle = fuel.barColor;
        const pickW = Math.max(4, fuel.lengthMm * pxPerMm);
        roundRectCompat(ctx, padL, pickY, pickW, barH, 3);
        ctx.fill();
        ctx.fillStyle = fuel.color;
        ctx.font = `700 ${compact ? 11 : 12}px "JetBrains Mono", monospace`;
        const shortDesc = fuel.id === 'coal'
          ? 'выбран сам эталон'
          : `1 кг (${fuel.shortLabel.toLowerCase()}) = ${fmtRu(fuel.lengthMm, 1)} мм`;
        ctx.fillText(shortDesc, padL + pickW + 10, pickY + 17);

        // Ось-линейка 0..5 мм
        const axisY = scaleY + 34;
        ctx.strokeStyle = '#64748B';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(padL, axisY);
        ctx.lineTo(padL + plotW, axisY);
        ctx.stroke();

        ctx.fillStyle = '#475569';
        ctx.font = '600 11px "JetBrains Mono", monospace';
        for (let mm = 0; mm <= 5; mm += 1) {
          const x = padL + mm * pxPerMm;
          ctx.beginPath();
          ctx.moveTo(x, axisY - 8);
          ctx.lineTo(x, axisY + 4);
          ctx.stroke();
          ctx.textAlign = mm === 0 ? 'left' : (mm === 5 ? 'right' : 'center');
          ctx.fillText(`${mm} мм`, x, axisY + 19);
          // Мелкие деления по 0.5 мм
          if (mm < 5) {
            const xHalf = x + pxPerMm * 0.5;
            ctx.beginPath();
            ctx.moveTo(xHalf, axisY - 4);
            ctx.lineTo(xHalf, axisY);
            ctx.stroke();
          }
        }
        return;
      }

      if (fuel.id === 'vver') {
        // 180 м: почти два футбольных поля по 100 м
        const maxM = 200;
        const barY = 104;
        const barH = 38;
        const pxPerM = plotW / maxM;
        const fieldW = 100 * pxPerM;
        const uW = 180 * pxPerM;

        // Фон: 2 футбольных поля (ориентир 0..100..200 м)
        ctx.fillStyle = 'rgba(22, 163, 74, 0.08)';
        ctx.strokeStyle = 'rgba(22, 163, 74, 0.42)';
        ctx.lineWidth = 1;
        for (let i = 0; i < 2; i += 1) {
          const fx = padL + i * fieldW;
          ctx.fillRect(fx, barY - 12, fieldW, barH + 24);
          ctx.strokeRect(fx, barY - 12, fieldW, barH + 24);
          // Центральная линия поля
          ctx.beginPath();
          ctx.moveTo(fx + fieldW * 0.5, barY - 12);
          ctx.lineTo(fx + fieldW * 0.5, barY + barH + 12);
          ctx.stroke();
          ctx.fillStyle = '#15803D';
          ctx.font = `600 ${compact ? 10 : 11}px Inter, sans-serif`;
          ctx.textAlign = 'center';
          ctx.fillText(`Поле ${i + 1} (100 м)`, fx + fieldW * 0.5, barY - 18);
          ctx.fillStyle = 'rgba(22, 163, 74, 0.08)';
        }

        // Полоса ВВЭР-1200 (180 м)
        const g = ctx.createLinearGradient(padL, barY, padL + uW, barY);
        g.addColorStop(0, '#1D547E');
        g.addColorStop(1, '#0284C7');
        ctx.fillStyle = g;
        roundRectCompat(ctx, padL, barY, uW, barH, 5);
        ctx.fill();

        ctx.fillStyle = '#FFFFFF';
        ctx.font = `700 ${compact ? 11.5 : 13}px "JetBrains Mono", monospace`;
        ctx.textAlign = 'center';
        ctx.fillText('180 м · 1 кг урана ВВЭР-1200', padL + uW * 0.5, barY + barH * 0.5 + 4.5);

        // Тончайшая честная метка угля у 0 м (1 мм на 200 м = 0.000005 ширины — рисуем риской 1.5 px!)
        ctx.strokeStyle = '#DC2626';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(padL, barY - 16);
        ctx.lineTo(padL, barY + barH + 22);
        ctx.stroke();

        // Ось и выноска угля
        const axisY = barY + barH + 28;
        ctx.strokeStyle = '#64748B';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(padL, axisY);
        ctx.lineTo(padL + plotW, axisY);
        ctx.stroke();

        ctx.fillStyle = '#475569';
        ctx.font = '600 10.5px "JetBrains Mono", monospace';
        const vverTicks = compact ? [0, 50, 100, 150, 200] : [0, 50, 100, 150, 180, 200];
        vverTicks.forEach(m => {
          const x = padL + m * pxPerM;
          ctx.beginPath();
          ctx.moveTo(x, axisY - 5);
          ctx.lineTo(x, axisY + 4);
          ctx.stroke();
          ctx.textAlign = m === 0 ? 'left' : (m === 200 ? 'right' : 'center');
          ctx.fillText(`${m} м`, x, axisY + 17);
        });

        // Красная подпись угля слева
        ctx.fillStyle = '#B91C1C';
        ctx.font = `700 ${compact ? 11 : 12}px Inter, sans-serif`;
        ctx.textAlign = 'left';
        ctx.fillText(
          compact
            ? '← 1 кг угля = 1 мм (тоньше этой линии)'
            : '← Здесь на старте 1 кг угля = 1 мм (на экране в 500 раз тоньше одного пикселя!)',
          padL + 6,
          axisY + 38
        );
        return;
      }

      // Чистый ²³⁵U: 3,42 км прогулки
      const maxKm = 3.5;
      const barY = 104;
      const barH = 38;
      const pxPerKm = plotW / maxKm;
      const uW = (82000000 / 24 / 1000000) * pxPerKm; // 3.4167 км

      // Фон-трасса
      ctx.fillStyle = 'rgba(8, 145, 178, 0.08)';
      ctx.fillRect(padL, barY - 10, plotW, barH + 20);
      ctx.strokeStyle = 'rgba(8, 145, 178, 0.35)';
      ctx.lineWidth = 1;
      ctx.strokeRect(padL, barY - 10, plotW, barH + 20);

      // Полоса 3,42 км
      const g = ctx.createLinearGradient(padL, barY, padL + uW, barY);
      g.addColorStop(0, '#0E7490');
      g.addColorStop(1, '#06B6D4');
      ctx.fillStyle = g;
      roundRectCompat(ctx, padL, barY, uW, barH, 5);
      ctx.fill();

      ctx.fillStyle = '#FFFFFF';
      ctx.font = `700 ${compact ? 11.5 : 13}px "JetBrains Mono", monospace`;
      ctx.textAlign = 'center';
      ctx.fillText(
        compact ? '3,42 км · 1 кг чистого ²³⁵U' : '3,42 км · 1 кг чистого ²³⁵U (≈ 40 мин пешком)',
        padL + uW * 0.5,
        barY + barH * 0.5 + 4.5
      );

      // Красная метка угля у старта 0 км
      ctx.strokeStyle = '#DC2626';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(padL, barY - 16);
      ctx.lineTo(padL, barY + barH + 22);
      ctx.stroke();

      const axisY = barY + barH + 28;
      ctx.strokeStyle = '#64748B';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(padL, axisY);
      ctx.lineTo(padL + plotW, axisY);
      ctx.stroke();

      ctx.fillStyle = '#475569';
      ctx.font = '600 10.5px "JetBrains Mono", monospace';
      [0, 1, 2, 3, 3.42].forEach(km => {
        const x = padL + km * pxPerKm;
        ctx.beginPath();
        ctx.moveTo(x, axisY - 5);
        ctx.lineTo(x, axisY + 4);
        ctx.stroke();
        ctx.textAlign = km === 0 ? 'left' : (km > 3.2 ? 'right' : 'center');
        ctx.fillText(km === 3.42 ? '3,42 км' : `${km} км`, x, axisY + 17);
      });

      ctx.fillStyle = '#B91C1C';
      ctx.font = `700 ${compact ? 11 : 12}px Inter, sans-serif`;
      ctx.textAlign = 'left';
      ctx.fillText(
        compact
          ? '← 1 кг угля = 1 мм (тоньше пикселя!)'
          : '← Здесь на старте 1 кг угля = 1 мм (в 10 000 раз тоньше одного пикселя на экране!)',
        padL + 6,
        axisY + 38
      );
    }

    function drawLogMode(w, h, activeFuelId) {
      const compact = w < 520;
      const padL = compact ? 16 : 24;
      const labelW = compact ? 104 : 148;
      const padR = compact ? 16 : 24;
      const chartX = padL + labelW;
      const chartW = Math.max(120, w - chartX - padR);
      const topY = 58;
      const rowH = compact ? 32 : 34;

      ctx.fillStyle = '#08131F';
      ctx.font = `700 ${compact ? 12 : 13.5}px Inter, sans-serif`;
      ctx.textAlign = 'left';
      ctx.fillText(
        compact
          ? '5 топлив · каждое деление ×10'
          : 'Все 5 топлив на одной шкале · каждое деление ×10',
        padL,
        26
      );
      ctx.fillStyle = '#526679';
      ctx.font = `${compact ? 10.5 : 11.5}px Inter, sans-serif`;
      ctx.fillText(
        compact
          ? 'Теплота 1 кг (МДж/кг, шкала 10¹…10⁸)'
          : 'Тепловая энергия в 1 кг (МДж/кг, логарифмическая шкала 10¹ … 10⁸)',
        padL,
        43
      );

      const minExp = 1; // 10^1 = 10
      const maxExp = 8; // 10^8 = 100 млн
      const expLabels = compact
        ? ['10', '10²', '10³', '10⁴', '10⁵', '10⁶', '10⁷', '10⁸']
        : ['10', '100', '1 тыс.', '10 тыс.', '100 тыс.', '1 млн', '10 млн', '100 млн'];

      // Вертикальная сетка декад
      const gridBottom = topY + FUELS.length * rowH + 4;
      ctx.font = `600 ${compact ? 9 : 10}px "JetBrains Mono", monospace`;
      for (let e = minExp; e <= maxExp; e += 1) {
        const frac = (e - minExp) / (maxExp - minExp);
        const x = chartX + frac * chartW;
        ctx.strokeStyle = e === minExp ? '#94A3B8' : '#E2E8F0';
        ctx.lineWidth = e === minExp ? 1.4 : 1;
        ctx.beginPath();
        ctx.moveTo(x, topY - 4);
        ctx.lineTo(x, gridBottom);
        ctx.stroke();

        ctx.fillStyle = '#64748B';
        ctx.textAlign = e === maxExp ? 'right' : (e === minExp ? 'left' : 'center');
        ctx.fillText(expLabels[e - minExp], x, gridBottom + 15);
      }

      // Строки 5 топлив
      FUELS.forEach((f, idx) => {
        const ry = topY + idx * rowH;
        const isSel = f.id === activeFuelId;
        if (isSel) {
          ctx.fillStyle = 'rgba(29, 84, 126, 0.08)';
          roundRectCompat(ctx, padL - 6, ry + 1, w - padL * 2 + 12, rowH - 4, 5);
          ctx.fill();
        }

        // Название слева
        ctx.fillStyle = isSel ? '#08131F' : '#334155';
        ctx.font = `${isSel ? '700' : '600'} ${compact ? 11 : 12.5}px Inter, sans-serif`;
        ctx.textAlign = 'left';
        ctx.fillText(f.shortLabel, padL, ry + rowH * 0.5 + 3);

        // Полоска (логарифм)
        const exp = Math.log10(f.mjPerKg);
        const frac = Math.max(0.02, Math.min(1, (exp - minExp) / (maxExp - minExp)));
        const bw = frac * chartW;
        const bh = compact ? 16 : 18;
        const by = ry + (rowH - 4 - bh) * 0.5;
        ctx.fillStyle = isSel ? f.barColor : (f.id === 'vver' || f.id === 'u235' ? '#3898C4' : '#64748B');
        roundRectCompat(ctx, chartX, by, bw, bh, 3);
        ctx.fill();

        // Подпись значения
        const valText = f.mjPerKg >= 1000000
          ? `${fmtRu(f.mjPerKg / 1000000, f.mjPerKg >= 10000000 ? 0 : 1)} млн МДж`
          : `${f.mjPerKg} МДж`;
        ctx.font = `700 ${compact ? 10 : 11}px "JetBrains Mono", monospace`;
        if (bw < chartW - 86) {
          ctx.fillStyle = isSel ? '#08131F' : '#475569';
          ctx.textAlign = 'left';
          ctx.fillText(valText, chartX + bw + 7, by + bh * 0.5 + 4);
        } else {
          ctx.fillStyle = '#FFFFFF';
          ctx.textAlign = 'right';
          ctx.fillText(valText, chartX + bw - 8, by + bh * 0.5 + 4);
        }
      });

      // Подпись про «внимание, не линейная»
      ctx.fillStyle = '#64748B';
      ctx.font = `600 ${compact ? 10 : 10.5}px Inter, sans-serif`;
      ctx.textAlign = 'left';
      ctx.fillText(
        compact
          ? '⚠ Лог. шкала сжимает 6 порядков (1 000 000×).'
          : '⚠ Лог. шкала сжимает гигантскую разницу: между 10 и 10 млн — шесть порядков (1 000 000×).',
        padL,
        h - 10
      );
    }

    function draw() {
      const rect = canvas.getBoundingClientRect();
      const w = Math.max(290, Math.round(rect.width || 700));
      const h = mode === 'log' ? 276 : (w < 500 ? 228 : 224);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      ctx.fillStyle = '#F8FAFC';
      ctx.fillRect(0, 0, w, h);

      const fuel = FUEL_MAP[fuelId] || FUEL_MAP.vver;
      if (mode === 'log') drawLogMode(w, h, fuel.id);
      else drawLinearMode(w, h, fuel);
    }

    function updateUi() {
      const fuel = FUEL_MAP[fuelId] || FUEL_MAP.vver;
      if (coalLoadEl) coalLoadEl.textContent = formatLoadDuration(coal.kwhPerKg, loadId);
      if (coalMetaEl) coalMetaEl.textContent = `${formatMj(coal.mjPerKg)} тепла → ${formatKwh(coal.kwhPerKg)} (КПД 38 %)`;
      if (pickLabelEl) pickLabelEl.textContent = fuel.name;
      if (pickLoadEl) pickLoadEl.textContent = formatLoadDuration(fuel.kwhPerKg, loadId);
      if (pickMetaEl) {
        const effPct = fmtRu(fuel.efficiency * 100, fuel.efficiency === 0.375 ? 1 : 0);
        pickMetaEl.textContent = `${formatMj(fuel.mjPerKg)} тепла → ${formatKwh(fuel.kwhPerKg)} (КПД ${effPct} %)`;
      }
      if (noteEl) {
        noteEl.textContent = `${fuel.sourceNote} Разница с 1 кг угля: ${fuel.ratioLabel}. Электромобиль — 18 кВт·ч/100 км; квартира — 3000 кВт·ч/год.`;
      }

      modeBtns.forEach(b => {
        const active = b.dataset.mwDmode === mode;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-selected', active ? 'true' : 'false');
      });
      fuelBtns.forEach(b => b.classList.toggle('is-active', b.dataset.mwFuel === fuelId));
      loadBtns.forEach(b => b.classList.toggle('is-active', b.dataset.mwLoad === loadId));
      draw();
    }

    const onClick = e => {
      const mBtn = e.target.closest('[data-mw-dmode]');
      if (mBtn && container.contains(mBtn)) {
        mode = mBtn.dataset.mwDmode === 'log' ? 'log' : 'linear';
        updateUi();
        if (window.sound && typeof window.sound.click === 'function') window.sound.click(620);
        return;
      }
      const fBtn = e.target.closest('[data-mw-fuel]');
      if (fBtn && container.contains(fBtn)) {
        if (FUEL_MAP[fBtn.dataset.mwFuel]) fuelId = fBtn.dataset.mwFuel;
        updateUi();
        if (window.sound && typeof window.sound.click === 'function') window.sound.click(640);
        return;
      }
      const lBtn = e.target.closest('[data-mw-load]');
      if (lBtn && container.contains(lBtn)) {
        if (LOADS[lBtn.dataset.mwLoad]) loadId = lBtn.dataset.mwLoad;
        updateUi();
        if (window.sound && typeof window.sound.click === 'function') window.sound.click(600);
      }
    };

    container.addEventListener('click', onClick);
    const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(draw) : null;
    if (ro) ro.observe(canvas);
    updateUi();

    return () => {
      container.removeEventListener('click', onClick);
      if (ro) ro.disconnect();
    };
  }

  // ===========================================================================
  // ИНТЕРАКТИВ 2: CANVAS-СИМУЛЯЦИЯ ДЕЛЕНИЯ ²³⁵U / ²³⁸U
  // ===========================================================================
  function mountFissionWidget(container) {
    const canvas = container.querySelector('#mwFissionCanvas');
    const fireBtn = container.querySelector('#mwFireNeutronBtn');
    const resetBtn = container.querySelector('#mwResetNucleusBtn');
    const statusEl = container.querySelector('#mwFissionStatus');
    const isoBtns = Array.from(container.querySelectorAll('[data-mw-iso]'));
    const speedBtns = Array.from(container.querySelectorAll('[data-mw-speed]'));
    if (!canvas) return () => {};

    const ctx = canvas.getContext('2d');
    if (!ctx) return () => {};

    const reducedMotion = Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

    const buildCluster = (count, radius, seedShift = 0) => {
      const arr = [];
      for (let i = 0; i < count; i += 1) {
        const layer = Math.sqrt((i + 0.5) / count);
        const angle = i * 2.39996 + seedShift;
        arr.push({
          ox: Math.cos(angle) * radius * layer,
          oy: Math.sin(angle) * radius * layer,
          isProton: (i + seedShift) % 5 < 2,
          phase: i * 0.7
        });
      }
      return arr;
    };

    const bigCluster = buildCluster(38, 42, 0);
    const fragBa = buildCluster(21, 29, 1);
    const fragKr = buildCluster(16, 24, 3);

    const state = {
      iso: '235',
      speed: 'slow',
      phase: 'idle',
      t: 0,
      neutronX: 0,
      neutronY: 0,
      outNeutrons: [],
      sep: 0
    };

    let width = 700;
    let height = 270;
    let rafId = 0;
    let lastTs = performance.now();
    let destroyed = false;

    function syncPromptStatus() {
      if (!statusEl) return;
      if (state.phase === 'idle') {
        const isoTxt = state.iso === '235' ? '²³⁵U' : '²³⁸U';
        const spTxt = state.speed === 'slow' ? 'медленный (тепловой)' : 'быстрый';
        statusEl.textContent = `Выбрано: ${isoTxt} и ${spTxt} нейтрон. Нажмите «Пустить нейтрон».`;
        statusEl.dataset.tone = 'idle';
      } else if (state.phase === 'split') {
        statusEl.textContent = 'Деление! ≈ 200 МэВ — как ~50 000 000 атомов сгоревшего угля + 3 новых нейтрона.';
        statusEl.dataset.tone = 'ok';
      } else if (state.phase === 'missed') {
        statusEl.textContent = state.iso === '235'
          ? 'Быстрый нейтрон пролетел мимо: без замедления водой вероятность деления ²³⁵U в сотни раз ниже.'
          : 'Быстрый нейтрон пролетел мимо: ²³⁸U почти не делится (порог деления выше ~1 МэВ).';
        statusEl.dataset.tone = 'warn';
      } else if (state.phase === 'captured') {
        statusEl.textContent = 'Нейтрон поглощён → ²³⁹U, но деления нет. Вот зачем природный уран обогащают с 0,72 % до 4–5 % по ²³⁵U.';
        statusEl.dataset.tone = 'muted';
      }
    }

    function resetSim() {
      state.phase = 'idle';
      state.t = 0;
      state.sep = 0;
      state.outNeutrons = [];
      state.neutronX = 76;
      state.neutronY = height * 0.5;
      syncPromptStatus();
    }

    function fire() {
      resetSim();
      const willSplit = state.iso === '235' && state.speed === 'slow';
      const willCapture = state.iso === '238' && state.speed === 'slow';
      if (reducedMotion) {
        if (willSplit) {
          state.phase = 'split';
          state.sep = 96;
          state.outNeutrons = [
            { x: width * 0.5 + 120, y: height * 0.25 },
            { x: width * 0.5 + 150, y: height * 0.52 },
            { x: width * 0.5 + 110, y: height * 0.78 }
          ];
        } else if (willCapture) {
          state.phase = 'captured';
        } else {
          state.phase = 'missed';
          state.neutronX = width - 70;
        }
        syncPromptStatus();
        return;
      }
      state.phase = 'flying';
      state.t = 0;
      state.neutronX = 68;
      state.neutronY = height * 0.5;
      if (statusEl) {
        statusEl.textContent = 'Нейтрон летит к ядру…';
        statusEl.dataset.tone = 'idle';
      }
    }

    function drawNucleon(x, y, r, isProton) {
      const grad = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.15, x, y, r);
      if (isProton) {
        grad.addColorStop(0, '#FCA5A5');
        grad.addColorStop(0.55, '#DC2626');
        grad.addColorStop(1, '#7F1D1D');
      } else {
        grad.addColorStop(0, '#CBD5E1');
        grad.addColorStop(0.55, '#475569');
        grad.addColorStop(1, '#1E293B');
      }
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    function drawNeutronParticle(x, y, r, speedFast) {
      ctx.save();
      if (speedFast) {
        ctx.strokeStyle = 'rgba(2, 132, 199, 0.35)';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(x - 36, y);
        ctx.lineTo(x, y);
        ctx.stroke();
      }
      const g = ctx.createRadialGradient(x - 2, y - 2, 1, x, y, r);
      g.addColorStop(0, '#E0F2FE');
      g.addColorStop(0.6, '#0284C7');
      g.addColorStop(1, '#0C4A6E');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.restore();
    }

    function resize() {
      const rect = canvas.getBoundingClientRect();
      width = Math.max(300, Math.round(rect.width || 700));
      height = width < 480 ? 250 : 270;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function stepAndDraw(nowTs) {
      if (destroyed) return;
      const dt = Math.min(0.05, Math.max(0.001, (nowTs - lastTs) / 1000));
      lastTs = nowTs;
      const cx = width * 0.56;
      const cy = height * 0.5;
      const timeSec = nowTs / 1000;

      if (state.phase === 'flying') {
        const vx = state.speed === 'fast' ? 430 : 185;
        state.neutronX += vx * dt;
        state.neutronY = cy + (state.speed === 'fast' ? -24 : 0);
        if (state.speed === 'fast' && state.neutronX > width - 48) {
          state.phase = 'missed';
          syncPromptStatus();
        } else if (state.speed === 'slow' && state.neutronX >= cx - 34) {
          state.t = 0;
          if (state.iso === '235') {
            state.phase = 'wobble';
            if (statusEl) statusEl.textContent = 'Захват! Образуется нестабильное ядро ²³⁶U*…';
          } else {
            state.phase = 'captured';
            syncPromptStatus();
          }
        }
      } else if (state.phase === 'wobble') {
        state.t += dt;
        if (state.t > 0.72) {
          state.phase = 'split';
          state.t = 0;
          state.sep = 28;
          state.outNeutrons = [
            { x: cx, y: cy, vx: 155, vy: -95 },
            { x: cx, y: cy, vx: 195, vy: 8 },
            { x: cx, y: cy, vx: 145, vy: 102 }
          ];
          syncPromptStatus();
        }
      } else if (state.phase === 'split') {
        state.t += dt;
        state.sep = Math.min(Math.min(115, width * 0.21), state.sep + 140 * dt);
        state.outNeutrons.forEach(n => {
          if (typeof n.vx === 'number') {
            n.x += n.vx * dt;
            n.y += n.vy * dt;
          }
        });
      } else if (state.phase === 'captured') {
        state.t += dt;
      }

      ctx.fillStyle = '#F8FAFC';
      ctx.fillRect(0, 0, width, height);

      ctx.fillStyle = '#DC2626';
      ctx.beginPath(); ctx.arc(20, 18.5, 4.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#64748B';
      ctx.font = '700 11px "JetBrains Mono", monospace';
      ctx.textAlign = 'left';
      ctx.fillText('протон (p⁺)', 30, 22);
      ctx.fillStyle = '#475569';
      ctx.beginPath(); ctx.arc(132, 18.5, 4.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#64748B';
      ctx.fillText('нейтрон (n)', 142, 22);

      if (state.phase === 'missed') {
        ctx.save();
        ctx.strokeStyle = 'rgba(2, 132, 199, 0.35)';
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 5]);
        ctx.beginPath();
        ctx.moveTo(64, cy - 24);
        ctx.lineTo(width - 42, cy - 24);
        ctx.stroke();
        ctx.restore();
      }

      if (state.phase === 'split') {
        if (state.t < 1.2) {
          const alpha = Math.max(0, 1 - state.t / 1.2);
          ctx.save();
          ctx.strokeStyle = `rgba(217, 119, 6, ${0.65 * alpha})`;
          ctx.fillStyle = `rgba(251, 191, 36, ${0.18 * alpha})`;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(cx, cy, 24 + state.t * 145, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }
        ctx.fillStyle = '#B45309';
        ctx.font = '700 13px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText('≈ 200 МэВ', cx, cy - 58);
        ctx.fillStyle = '#64748B';
        ctx.font = '600 11px Inter, sans-serif';
        ctx.fillText('1 акт ≈ 50 млн атомов угля', cx, cy - 41);

        const lx = cx - state.sep;
        const rx = cx + state.sep;
        fragBa.forEach(p => drawNucleon(lx + p.ox, cy - 6 + p.oy, 7.5, p.isProton));
        fragKr.forEach(p => drawNucleon(rx + p.ox, cy + 8 + p.oy, 7.5, p.isProton));

        ctx.fillStyle = '#08131F';
        ctx.font = '700 12px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText('¹⁴¹Ba', lx, cy + 46);
        ctx.fillText('⁹²Kr', rx, cy + 46);

        state.outNeutrons.forEach(n => {
          if (n.x > 10 && n.x < width - 10 && n.y > 10 && n.y < height - 10) {
            drawNeutronParticle(n.x, n.y, 6, false);
          }
        });
      } else {
        const stretchX = state.phase === 'wobble' ? 1 + Math.sin(state.t * 14) * 0.22 + state.t * 0.48 : 1;
        const stretchY = state.phase === 'wobble' ? 1 / Math.max(0.85, stretchX) : 1;
        const pulse = state.phase === 'captured' ? 1 + Math.sin(state.t * 10) * 0.08 * Math.exp(-state.t * 1.4) : 1;
        const jitter = reducedMotion ? 0 : 1.1;

        bigCluster.forEach(p => {
          const jx = Math.sin(timeSec * 3.1 + p.phase) * jitter;
          const jy = Math.cos(timeSec * 2.7 + p.phase) * jitter;
          drawNucleon(cx + p.ox * stretchX * pulse + jx, cy + p.oy * stretchY * pulse + jy, 8.2, p.isProton);
        });

        ctx.fillStyle = '#08131F';
        ctx.font = '700 13px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        const label = state.phase === 'wobble'
          ? '²³⁶U* (нестабильно)'
          : (state.phase === 'captured' ? '²³⁹U (без деления)' : (state.iso === '235' ? '²³⁵U' : '²³⁸U'));
        ctx.fillText(label, cx, cy + 68);
      }

      if (state.phase === 'idle') {
        const idleY = cy + (state.speed === 'fast' ? -24 : 0);
        drawNeutronParticle(68, idleY, 7, state.speed === 'fast');
        ctx.fillStyle = '#0369A1';
        ctx.font = '700 11px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(state.speed === 'fast' ? 'n (быстр.)' : 'n (медл.)', 68, idleY + 24);
      } else if (state.phase === 'flying') {
        drawNeutronParticle(state.neutronX, state.neutronY, 7, state.speed === 'fast');
      }

      rafId = window.requestAnimationFrame(stepAndDraw);
    }

    const onIsoClick = e => {
      const btn = e.target.closest('[data-mw-iso]');
      if (!btn || !container.contains(btn)) return;
      state.iso = btn.dataset.mwIso === '238' ? '238' : '235';
      isoBtns.forEach(b => b.classList.toggle('is-active', b.dataset.mwIso === state.iso));
      resetSim();
      if (window.sound && typeof window.sound.click === 'function') window.sound.click(620);
    };

    const onSpeedClick = e => {
      const btn = e.target.closest('[data-mw-speed]');
      if (!btn || !container.contains(btn)) return;
      state.speed = btn.dataset.mwSpeed === 'fast' ? 'fast' : 'slow';
      speedBtns.forEach(b => b.classList.toggle('is-active', b.dataset.mwSpeed === state.speed));
      resetSim();
      if (window.sound && typeof window.sound.click === 'function') window.sound.click(620);
    };

    const onFire = () => {
      fire();
      if (window.sound && typeof window.sound.click === 'function') window.sound.click(700);
    };
    const onReset = () => {
      resetSim();
      if (window.sound && typeof window.sound.click === 'function') window.sound.click(540);
    };

    resize();
    resetSim();
    rafId = window.requestAnimationFrame(stepAndDraw);

    const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(resize) : null;
    if (ro) ro.observe(canvas);
    container.addEventListener('click', onIsoClick);
    container.addEventListener('click', onSpeedClick);
    if (fireBtn) fireBtn.addEventListener('click', onFire);
    if (resetBtn) resetBtn.addEventListener('click', onReset);

    return () => {
      destroyed = true;
      if (rafId) window.cancelAnimationFrame(rafId);
      if (ro) ro.disconnect();
      container.removeEventListener('click', onIsoClick);
      container.removeEventListener('click', onSpeedClick);
      if (fireBtn) fireBtn.removeEventListener('click', onFire);
      if (resetBtn) resetBtn.removeEventListener('click', onReset);
    };
  }

  // ===========================================================================
  // ИНТЕРАКТИВ 3: ВСТРОЕННЫЙ 3D-ВИДЖЕТ vver1200_fuel_rod.glb (СТАРТ 1:1 С AA)
  // ===========================================================================
  function makeScaleSprite(text, scaleW, scaleH, accent = false, canvasW = 256) {
    const cv = document.createElement('canvas');
    cv.width = canvasW;
    cv.height = 64;
    const ctx = cv.getContext('2d');
    ctx.fillStyle = accent ? 'rgba(14, 165, 233, 0.24)' : 'rgba(11, 22, 36, 0.84)';
    ctx.strokeStyle = accent ? 'rgba(56, 189, 248, 0.9)' : 'rgba(148, 163, 184, 0.65)';
    ctx.lineWidth = 3;
    roundRectCompat(ctx, 10, 8, canvasW - 20, 48, 10);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = accent ? '#E0F2FE' : '#F1F5F9';
    ctx.font = '700 26px "JetBrains Mono", "Inter", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, canvasW * 0.5, 33);
    const tex = new THREE.CanvasTexture(cv);
    tex.encoding = THREE.sRGBEncoding;
    const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
    const sp = new THREE.Sprite(mat);
    sp.scale.set(scaleW, scaleH, 1);
    sp.renderOrder = 10;
    return sp;
  }

  function decorateMmRuler(parent) {
    if (!parent || parent.userData.rulerDecorated) return;
    parent.userData.rulerDecorated = true;
    const cv = document.createElement('canvas');
    cv.width = 1540;
    cv.height = 96;
    const ctx = cv.getContext('2d');
    ctx.fillStyle = '#E2E8F0';
    ctx.fillRect(0, 0, cv.width, cv.height);
    ctx.strokeStyle = '#64748B';
    ctx.lineWidth = 3;
    ctx.strokeRect(1.5, 1.5, cv.width - 3, cv.height - 3);
    const pxPerMm = 1500 / 150;
    ctx.strokeStyle = '#0F172A';
    ctx.fillStyle = '#0F172A';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    for (let mm = 0; mm <= 150; mm += 1) {
      const px = 20 + mm * pxPerMm;
      const is5cm = mm % 50 === 0;
      const isCm = mm % 10 === 0;
      const is5mm = mm % 5 === 0;
      const th = is5cm ? 46 : (isCm ? 34 : (is5mm ? 24 : 14));
      ctx.lineWidth = is5cm ? 4 : (isCm ? 3 : 1.5);
      ctx.beginPath();
      ctx.moveTo(px, 2);
      ctx.lineTo(px, 2 + th);
      ctx.stroke();
      if (isCm) {
        ctx.font = is5cm ? '700 30px "JetBrains Mono", monospace' : '600 22px "JetBrains Mono", monospace';
        let label = `${mm}`;
        let tx = px;
        if (mm === 0) {
          ctx.textAlign = 'left';
          label = '0 мм';
          tx = 18;
        } else if (mm === 150) {
          ctx.textAlign = 'right';
          label = '150';
          tx = cv.width - 16;
        } else {
          ctx.textAlign = 'center';
        }
        ctx.fillText(label, tx, cv.height - 8);
      }
    }
    const tex = new THREE.CanvasTexture(cv);
    tex.encoding = THREE.sRGBEncoding;
    tex.anisotropy = 4;
    const plane = new THREE.Mesh(
      new THREE.PlaneGeometry(15.4, 0.62),
      new THREE.MeshBasicMaterial({ map: tex })
    );
    // Передняя грань линейки: centre (0, 0.50, 0.15), depth 0.14 → Z = 0.22
    plane.position.set(0.0, 0.50, 0.228);
    parent.add(plane);
  }

  function mountFuel3d(container) {
    const wrap = container.querySelector('#mwFuel3dCanvasWrap');
    const loadingEl = container.querySelector('#mwFuel3dLoading');
    const slideRange = container.querySelector('#mwRodSlideRange');
    const slideOut = container.querySelector('#mwRodSlideOut');
    const scaleToggle = container.querySelector('#mwRodScaleToggle');
    const captionEl = container.querySelector('#mwRodCaption');
    const camBtns = Array.from(container.querySelectorAll('[data-mw-cam]'));
    if (!wrap) return () => {};

    const showFallback = msg => {
      if (loadingEl) loadingEl.remove();
      const fb = document.createElement('div');
      fb.className = 'mw-3d-fallback';
      fb.innerHTML = `<img src="img/why/uranium_pellet.jpg" alt="Таблетка диоксида урана UO₂"><span>${msg}</span>`;
      wrap.appendChild(fb);
      if (captionEl) captionEl.textContent = msg;
    };

    if (typeof window.THREE === 'undefined' || typeof THREE.GLTFLoader === 'undefined') {
      showFallback('Интерактивный 3D-просмотр недоступен — показан снимок реальной таблетки UO₂.');
      return () => {};
    }

    let renderer = null;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'default' });
    } catch (_err) {
      showFallback('WebGL недоступен в этом браузере — показан снимок реальной таблетки UO₂.');
      return () => {};
    }

    const initRect = wrap.getBoundingClientRect();
    const initW = Math.max(280, Math.round(initRect.width || 700));
    const initH = Math.max(260, Math.round(initRect.height || 360));
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(initW, initH);
    renderer.outputEncoding = THREE.sRGBEncoding;
    if (typeof THREE.ACESFilmicToneMapping !== 'undefined') {
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.08;
    }
    renderer.shadowMap.enabled = true;
    renderer.domElement.className = 'mw-3d-canvas';
    wrap.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, initW / initH, 0.1, 200);

    // Студийная карта отражений
    const envScene = new THREE.Scene();
    envScene.background = new THREE.Color(0x1c232d);
    const addStrip = (color, x, z, w, h, rotY) => {
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(w, h),
        new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide })
      );
      m.position.set(x, 0, z);
      m.rotation.y = rotY;
      envScene.add(m);
    };
    addStrip(0xffffff, -7, 2, 2.4, 16, Math.PI / 2);
    addStrip(0xdfe8f2, 7, -2, 2.4, 16, -Math.PI / 2);
    addStrip(0x8fa3b8, 0, -8, 10, 4, 0);
    const topStrip = new THREE.Mesh(
      new THREE.PlaneGeometry(6, 6),
      new THREE.MeshBasicMaterial({ color: 0xa7b8ca, side: THREE.DoubleSide })
    );
    topStrip.position.y = 7;
    topStrip.rotation.x = Math.PI / 2;
    envScene.add(topStrip);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const pmremRT = pmrem.fromScene(envScene, 0.03);
    scene.environment = pmremRT.texture;
    pmrem.dispose();
    envScene.traverse(obj => {
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) obj.material.dispose();
    });

    const hemi = new THREE.HemisphereLight(0xdbeafe, 0x1e293b, 0.78);
    scene.add(hemi);
    const keyLight = new THREE.DirectionalLight(0xffffff, 1.25);
    keyLight.position.set(10, 14, 12);
    scene.add(keyLight);
    const rimLight = new THREE.DirectionalLight(0x93c5fd, 0.9);
    rimLight.position.set(-10, 6, -8);
    scene.add(rimLight);

    // Сферическая орбитальная камера (wheel НЕ перехватывается — страница скроллится свободно)
    const camState = {
      target: new THREE.Vector3(-1.75, 1.85, 0.15),
      goalTarget: new THREE.Vector3(-1.75, 1.85, 0.15),
      theta: 0.10,
      phi: 1.44,
      radius: 8.8,
      goalTheta: 0.10,
      goalPhi: 1.44,
      goalRadius: 8.8
    };

    const applyCam = () => {
      const sinPhi = Math.sin(camState.phi);
      camera.position.set(
        camState.target.x + camState.radius * sinPhi * Math.sin(camState.theta),
        camState.target.y + camState.radius * Math.cos(camState.phi),
        camState.target.z + camState.radius * sinPhi * Math.cos(camState.theta)
      );
      camera.lookAt(camState.target);
    };
    applyCam();

    let model = null;
    let rodSlideObj = null;
    let rodScaleObj = null;
    let aaLbl = null;
    let pelLbl = null;
    let heroLbl = null;
    let breakBadge = null;
    let slideBasePos = null;
    let slideFrac = 0;
    let slideTargetFrac = 0;
    let currentCamPreset = 'pellet';
    let destroyed = false;
    let rafId = 0;
    let draco = null;

    const CAPTIONS = {
      pellet: 'Крупный план 1:1: таблетка UO₂ (Ø 7,6 × ~11 мм ◇) почти в два раза тоньше и в 4,6 раза короче обычной батарейки AA (Ø 14,5 × 50,5 мм).',
      cut: 'Циркониевая оболочка Э-110 (стенка 0,685 мм) герметично удерживает продукты деления. Между таблеткой и стенкой остаётся микрозазор с гелием.',
      all: 'Твэл длиной 4,031 м показан в макро-разрезе 100× с условным разрывом средней части (~3,88 м); справа — увеличенная таблетка UO₂ ×3.'
    };

    function syncLabelVisibility(kind) {
      if (aaLbl) aaLbl.visible = kind !== 'cut';
      if (pelLbl) pelLbl.visible = kind !== 'cut';
      if (heroLbl) heroLbl.visible = kind === 'all';
      if (breakBadge) breakBadge.visible = kind !== 'pellet';
    }

    function focusPreset(kind, options = {}) {
      const { instant = false, autoSlide = true } = options;
      currentCamPreset = kind;
      const aspect = Math.max(0.8, camera.aspect || initW / initH);

      if (kind === 'pellet') {
        if (scaleToggle && !scaleToggle.checked) {
          scaleToggle.checked = true;
          if (rodScaleObj) rodScaleObj.visible = true;
        }
        if (aspect < 1.35) {
          camState.goalTarget.set(-1.55, 1.95, 0.15);
          camState.goalTheta = 0.08;
          camState.goalPhi = 1.44;
          camState.goalRadius = 11.4;
        } else {
          camState.goalTarget.set(-2.15, 1.85, 0.15);
          camState.goalTheta = 0.08;
          camState.goalPhi = 1.44;
          camState.goalRadius = 8.6;
        }
      } else if (kind === 'cut') {
        if (autoSlide && slideTargetFrac < 0.35 && slideRange) {
          slideTargetFrac = 0.65;
          slideRange.value = '65';
          if (slideOut) slideOut.textContent = '65 %';
        }
        camState.goalTarget.set(0.35, 5.75, 0.60);
        camState.goalTheta = 0.42;
        camState.goalPhi = 1.32;
        camState.goalRadius = 7.6 * Math.max(1, 1.55 / aspect);
      } else {
        camState.goalTarget.set(0.4, 3.45, 0.0);
        camState.goalTheta = 0.08;
        camState.goalPhi = 1.48;
        camState.goalRadius = 19.8 * Math.max(1, 1.45 / aspect);
      }

      syncLabelVisibility(kind);

      if (instant) {
        camState.target.copy(camState.goalTarget);
        camState.theta = camState.goalTheta;
        camState.phi = camState.goalPhi;
        camState.radius = camState.goalRadius;
        applyCam();
      }

      camBtns.forEach(btn => btn.classList.toggle('is-active', btn.dataset.mwCam === kind));
      if (captionEl && CAPTIONS[kind]) captionEl.textContent = CAPTIONS[kind];
    }

    const loader = new THREE.GLTFLoader();
    if (typeof THREE.DRACOLoader !== 'undefined') {
      draco = new THREE.DRACOLoader();
      draco.setDecoderPath('./vendor/three/draco/gltf/');
      loader.setDRACOLoader(draco);
    }

    loader.load(
      './vver1200_fuel_rod.glb',
      gltf => {
        if (draco) { draco.dispose(); draco = null; }
        if (destroyed) return;
        model = gltf.scene;
        model.traverse(c => {
          if (!c.isMesh) return;
          c.castShadow = true;
          c.receiveShadow = true;
          if (c.material) c.material.envMapIntensity = 0.96;
        });
        rodSlideObj = model.getObjectByName('Rod_Pellets_Slide') || null;
        rodScaleObj = model.getObjectByName('Rod_Scale_Ref') || null;
        if (rodSlideObj) slideBasePos = rodSlideObj.position.clone();

        if (rodScaleObj) {
          decorateMmRuler(rodScaleObj);
          aaLbl = makeScaleSprite('Батарейка AA · 50,5 мм', 3.05, 0.44, false, 440);
          aaLbl.position.set(-3.10, 3.45, 0.25);
          rodScaleObj.add(aaLbl);

          pelLbl = makeScaleSprite('UO₂ 1:1 · Ø7,6×11 мм', 2.95, 0.44, true, 420);
          pelLbl.position.set(0.85, 3.32, 0.25);
          rodScaleObj.add(pelLbl);

          if (scaleToggle) rodScaleObj.visible = scaleToggle.checked;
        }

        heroLbl = makeScaleSprite('Таблетка ×3 (разрез)', 2.90, 0.42, false, 400);
        heroLbl.position.set(4.40, 4.65, 0.40);
        model.add(heroLbl);

        breakBadge = makeScaleSprite('// разрыв ~3,88 м · L = 4,031 м', 3.40, 0.42, true, 560);
        breakBadge.position.set(-0.75, 6.95, 0.12);
        model.add(breakBadge);

        scene.add(model);
        if (loadingEl) loadingEl.remove();
        focusPreset('pellet', { instant: true });
      },
      undefined,
      () => {
        if (draco) { draco.dispose(); draco = null; }
        if (!destroyed) showFallback('Не удалось загрузить 3D-модель — показан снимок реальной таблетки UO₂.');
      }
    );

    let isDragging = false;
    let lastX = 0;
    let lastY = 0;
    const onPointerDown = e => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      isDragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
      try { renderer.domElement.setPointerCapture(e.pointerId); } catch (_err) {}
      renderer.domElement.classList.add('is-dragging');
    };
    const onPointerMove = e => {
      if (!isDragging) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      camState.goalTheta -= dx * 0.0085;
      camState.goalPhi = Math.max(0.35, Math.min(Math.PI - 0.35, camState.goalPhi - dy * 0.0075));
    };
    const onPointerUp = e => {
      if (!isDragging) return;
      isDragging = false;
      try { renderer.domElement.releasePointerCapture(e.pointerId); } catch (_err) {}
      renderer.domElement.classList.remove('is-dragging');
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('pointercancel', onPointerUp);

    const onSlideInput = () => {
      const pct = parseFloat(slideRange.value) || 0;
      slideTargetFrac = pct / 100;
      if (slideOut) slideOut.textContent = `${Math.round(pct)} %`;
      if (currentCamPreset === 'pellet' && pct > 0) {
        focusPreset('cut', { autoSlide: false });
      }
    };
    const onScaleToggle = () => {
      if (rodScaleObj) rodScaleObj.visible = Boolean(scaleToggle.checked);
    };
    const onCamClick = e => {
      const btn = e.target.closest('[data-mw-cam]');
      if (!btn || !container.contains(btn)) return;
      focusPreset(btn.dataset.mwCam);
      if (window.sound && typeof window.sound.click === 'function') window.sound.click(620);
    };

    if (slideRange) slideRange.addEventListener('input', onSlideInput);
    if (scaleToggle) scaleToggle.addEventListener('change', onScaleToggle);
    container.addEventListener('click', onCamClick);

    const resize = () => {
      if (destroyed) return;
      const rect = wrap.getBoundingClientRect();
      const w = Math.max(240, Math.round(rect.width || initW));
      const h = Math.max(240, Math.round(rect.height || initH));
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(resize) : null;
    if (ro) ro.observe(wrap);

    const animate = () => {
      if (destroyed) return;
      camState.target.lerp(camState.goalTarget, 0.12);
      camState.theta += (camState.goalTheta - camState.theta) * 0.14;
      camState.phi += (camState.goalPhi - camState.phi) * 0.14;
      camState.radius += (camState.goalRadius - camState.radius) * 0.12;
      applyCam();

      if (rodSlideObj && slideBasePos) {
        slideFrac += (slideTargetFrac - slideFrac) * 0.14;
        rodSlideObj.position.set(
          slideBasePos.x,
          slideBasePos.y,
          slideBasePos.z + 2.15 * slideFrac
        );
      }
      renderer.render(scene, camera);
      rafId = window.requestAnimationFrame(animate);
    };
    rafId = window.requestAnimationFrame(animate);

    return () => {
      destroyed = true;
      if (rafId) window.cancelAnimationFrame(rafId);
      if (draco) { draco.dispose(); draco = null; }
      if (ro) ro.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('pointercancel', onPointerUp);
      if (slideRange) slideRange.removeEventListener('input', onSlideInput);
      if (scaleToggle) scaleToggle.removeEventListener('change', onScaleToggle);
      container.removeEventListener('click', onCamClick);

      scene.traverse(obj => {
        if (obj.geometry && typeof obj.geometry.dispose === 'function') obj.geometry.dispose();
        if (obj.material) {
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          mats.forEach(m => {
            ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'envMap', 'emissiveMap'].forEach(k => {
              if (m[k] && typeof m[k].dispose === 'function') m[k].dispose();
            });
            if (typeof m.dispose === 'function') m.dispose();
          });
        }
      });
      if (pmremRT) pmremRT.dispose();
      renderer.dispose();
      try { renderer.forceContextLoss(); } catch (_err) {}
      if (renderer.domElement && renderer.domElement.parentNode === wrap) {
        wrap.removeChild(renderer.domElement);
      }
    };
  }

  function mount(container) {
    if (!container) return () => {};
    const cleanups = [
      mountDensityWidget(container),
      mountFissionWidget(container),
      mountFuel3d(container)
    ];
    return () => {
      cleanups.forEach(fn => {
        if (typeof fn === 'function') fn();
      });
    };
  }

  window.REACTOR_STARTER_CH1 = {
    renderHtml,
    mount
  };
})();
